import { test, expect, type APIRequestContext, type Page } from "@playwright/test";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const adminApp = getApps()[0] || initializeApp({
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-saudi-events",
});
const adminDb = getFirestore(adminApp);

const accounts = {
  customer: { email: "customer.e2e@example.test", password: "E2eCustomer!2026", uid: "e2e-customer" },
  provider: { email: "provider.e2e@example.test", password: "E2eProvider!2026", uid: "e2e-provider" },
  admin: { email: "admin.e2e@example.test", password: "E2eAdmin!2026", uid: "e2e-admin" },
  outsider: { email: "outsider.e2e@example.test", password: "E2eOutsider!2026", uid: "e2e-outsider" },
  financeStaff: { email: "finance.staff.e2e@example.test", password: "E2eFinanceStaff!2026", uid: "e2e-finance-staff" },
  basicStaff: { email: "basic.staff.e2e@example.test", password: "E2eBasicStaff!2026", uid: "e2e-basic-staff" },
};

async function idToken(account: { email: string; password: string }) {
  const response = await fetch("http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: account.email, password: account.password, returnSecureToken: true }),
  });
  if (!response.ok) throw new Error("Firebase Auth Emulator sign-in failed: " + await response.text());
  return (await response.json()).idToken as string;
}

async function api(request: APIRequestContext, path: string, token: string, method: "GET" | "POST" = "POST", data?: unknown) {
  return request.fetch(path, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    ...(data === undefined ? {} : { data }),
  });
}

async function signIn(page: Page, path: string, email: string, password: string) {
  await page.goto(path);
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByLabel("كلمة المرور").fill(password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
}

test.describe("Phase 3 - demo financial workflows (Firebase Emulator)", () => {
  test("admin reconciles completed orders in stable, idempotent batches and creates draft invoices", async ({ request }) => {
    const adminToken = await idToken(accounts.admin);

    const configured = await api(request, "/api/admin/finance", adminToken, "POST", {
      action: "set_commission",
      commissionRatePercent: 10,
    });
    expect(configured.status()).toBe(200);

    const first = await api(request, "/api/admin/finance", adminToken, "POST", { action: "reconcile_completed" });
    expect(first.status()).toBe(200);
    const firstResult = await first.json();
    expect(firstResult.scanned).toBe(100);
    expect(firstResult.created).toBe(98);
    expect(firstResult.missingAmount).toBe(2);
    expect(firstResult.hasMore).toBe(true);

    const changedRate = await api(request, "/api/admin/finance", adminToken, "POST", {
      action: "set_commission",
      commissionRatePercent: 20,
    });
    expect(changedRate.status()).toBe(200);

    const second = await api(request, "/api/admin/finance", adminToken, "POST", { action: "reconcile_completed" });
    expect(second.status()).toBe(200);
    const secondResult = await second.json();
    expect(secondResult.scanned).toBe(3);
    expect(secondResult.created).toBe(3);
    expect(secondResult.hasMore).toBe(false);

    const acceptedEntry = await adminDb.doc("financialEntries/finance-order-000").get();
    expect(acceptedEntry.data()?.grossAmount).toBe(1500);
    expect(acceptedEntry.data()?.commissionRateBps).toBe(1000);
    expect(acceptedEntry.data()?.commissionAmount).toBe(150);
    expect(acceptedEntry.data()?.providerNetAmount).toBe(1350);

    const lastEntry = await adminDb.doc("financialEntries/finance-order-100").get();
    expect(lastEntry.data()?.commissionRateBps).toBe(1000);
    expect(lastEntry.data()?.commissionAmount).toBe(100);

    const invoice = await adminDb.doc("invoices/finance-order-000").get();
    expect(invoice.data()?.status).toBe("draft_demo");
    expect(invoice.data()?.paymentStatus).toBe("not_connected");
    expect(invoice.data()?.taxStatus).toBe("not_a_tax_invoice");

    const order = await adminDb.doc("orders/finance-order-000").get();
    expect(order.data()?.status).toBe("completed");
  });

  test("provider balance and payout requests are ownership-checked and bounded by available demo funds", async ({ request }) => {
    const providerToken = await idToken(accounts.provider);
    const initial = await api(request, "/api/provider/finance", providerToken, "GET");
    expect(initial.status()).toBe(200);
    const balance = await initial.json();
    expect(balance.earned).toBe(91350);
    expect(balance.available).toBe(91350);

    const excessive = await api(request, "/api/provider/finance", providerToken, "POST", { amount: 91350.01 });
    expect(excessive.status()).toBe(409);

    const created = await api(request, "/api/provider/finance", providerToken, "POST", { amount: 500, note: "طلب سحب اختباري" });
    expect(created.status()).toBe(201);
    const payout = await created.json();
    expect(payout.status).toBe("pending_demo");

    const after = await api(request, "/api/provider/finance", providerToken, "GET");
    const afterBalance = await after.json();
    expect(afterBalance.reserved).toBe(500);
    expect(afterBalance.available).toBe(90850);
  });

  test("admin payout decisions are one-time, audited, and never settle real funds", async ({ request }) => {
    const adminToken = await idToken(accounts.admin);
    const payouts = await adminDb.collection("payoutRequests").where("providerUid", "==", accounts.provider.uid).get();
    expect(payouts.size).toBe(1);
    const payoutId = payouts.docs[0].id;

    const approved = await api(request, "/api/admin/finance", adminToken, "POST", {
      action: "decide_payout", payoutId, decision: "approved_demo",
    });
    expect(approved.status()).toBe(200);
    expect((await approved.json()).status).toBe("approved_demo");

    const duplicate = await api(request, "/api/admin/finance", adminToken, "POST", {
      action: "decide_payout", payoutId, decision: "rejected_demo",
    });
    expect(duplicate.status()).toBe(409);

    const saved = await adminDb.doc("payoutRequests/" + payoutId).get();
    expect(saved.data()?.transferStatus).toBe("not_connected");
    expect(saved.data()?.status).toBe("approved_demo");

    const audit = await adminDb.collection("financeAuditLogs").where("entityId", "==", payoutId).get();
    expect(audit.size).toBe(2);
  });

  test("finance staff can access finance while staff without finance permission cannot", async ({ request }) => {
    const financeToken = await idToken(accounts.financeStaff);
    const basicToken = await idToken(accounts.basicStaff);
    const financeAccess = await api(request, "/api/admin/finance", financeToken, "GET");
    expect(financeAccess.status()).toBe(200);
    const denied = await api(request, "/api/admin/finance", basicToken, "GET");
    expect(denied.status()).toBe(403);
  });

  test("customers only see their own invoices and ledger; unrelated accounts see none", async ({ request }) => {
    const customerToken = await idToken(accounts.customer);
    const outsiderToken = await idToken(accounts.outsider);
    const own = await api(request, "/api/customer/finance", customerToken, "GET");
    expect(own.status()).toBe(200);
    const ownData = await own.json();
    expect(ownData.invoices.length).toBe(101);
    expect(ownData.paymentStatus).toBe("not_connected");

    const other = await api(request, "/api/customer/finance", outsiderToken, "GET");
    expect(other.status()).toBe(200);
    const otherData = await other.json();
    expect(otherData.invoices).toHaveLength(0);
    expect(otherData.entries).toHaveLength(0);
  });

  test("customer, provider, and admin finance pages render their demo notices", async ({ page }) => {
    await signIn(page, "/account?mode=login&type=customer", accounts.customer.email, accounts.customer.password);
    await expect(page).toHaveURL(/account\\/dashboard/);
    await page.goto("/account/payments");
    await expect(page.getByRole("main").getByRole("heading", { name: "المدفوعات والفواتير", level: 2 })).toBeVisible();
    await expect(page.getByText("الدفع الإلكتروني غير متاح حالياً")).toBeVisible();

    await signIn(page, "/provider/login", accounts.provider.email, accounts.provider.password);
    await expect(page).toHaveURL(/provider\\/dashboard/);
    await page.goto("/provider/finance");
    await expect(page.getByRole("heading", { name: "المستحقات والسجل المالي" })).toBeVisible();
    await expect(page.getByText("لا توجد بوابة دفع مرتبطة ولا تحويلات مالية فعلية.")).toBeVisible();

    await signIn(page, "/admin/login", accounts.admin.email, accounts.admin.password);
    await expect(page).toHaveURL(/admin\\/dashboard/);
    await page.goto("/admin/finance");
    await expect(page.getByRole("heading", { name: "الإدارة المالية التجريبية" })).toBeVisible();
    await expect(page.getByText("بوابات الدفع غير مرتبطة. الفواتير مسودات داخلية غير ضريبية، وقرارات السحب لا تنفذ تحويلات مالية.")).toBeVisible();
  });
});
