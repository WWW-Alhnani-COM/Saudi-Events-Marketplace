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
};

async function idToken(account: { email: string; password: string }) {
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: account.email, password: account.password, returnSecureToken: true }),
    },
  );
  if (!response.ok) throw new Error("Firebase Auth Emulator sign-in failed: " + await response.text());
  return (await response.json()).idToken as string;
}

async function api(request: APIRequestContext, path: string, token: string, method: "GET" | "POST" | "PATCH" = "POST", data?: unknown) {
  return request.fetch(path, {
    method,
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    data,
  });
}

async function signInCustomer(page: Page) {
  await page.goto("/account?mode=login&type=customer");
  await page.getByLabel("البريد الإلكتروني").fill(accounts.customer.email);
  await page.getByLabel("كلمة المرور").fill(accounts.customer.password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/account\/dashboard/);
}

test.describe("Phase 2 - communication and engagement (Firebase Emulator)", () => {
  test("customer and provider can open an order conversation and exchange messages", async ({ request }) => {
    const customerToken = await idToken(accounts.customer);
    const providerToken = await idToken(accounts.provider);

    const opened = await api(request, "/api/conversations", customerToken, "POST", { orderId: "e2e-order-pending" });
    expect([200, 201]).toContain(opened.status());
    const conversation = await opened.json();
    expect(conversation.conversationId).toBe("e2e-order-pending");
    expect(typeof conversation.created).toBe("boolean");
    if (opened.status() === 201) expect(conversation.created).toBe(true);
    if (opened.status() === 200) expect(conversation.created).toBe(false);

    const sent = await api(request, "/api/conversations/e2e-order-pending/messages", customerToken, "POST", { text: "رسالة اختبار من العميل" });
    expect(sent.status()).toBe(201);

    const read = await api(request, "/api/conversations/e2e-order-pending/read", providerToken, "POST");
    expect(read.status()).toBe(200);
    const providerReply = await api(request, "/api/conversations/e2e-order-pending/messages", providerToken, "POST", { text: "تم استلام رسالتك" });
    expect(providerReply.status()).toBe(201);

    const messages = await adminDb.collection("conversations/e2e-order-pending/messages").get();
    expect(messages.size).toBeGreaterThanOrEqual(2);
    const messageNotifications = await adminDb.collection("notifications")
      .where("type", "==", "message")
      .where("conversationId", "==", "e2e-order-pending")
      .get();
    expect(messageNotifications.size).toBeGreaterThanOrEqual(2);
  });

  test("conversation endpoints reject unauthenticated and unrelated users", async ({ request }) => {
    const outsiderToken = await idToken(accounts.outsider);
    const noAuth = await request.post("/api/conversations/e2e-order-pending/messages", { data: { text: "محاولة غير مصرح بها" } });
    expect(noAuth.status()).toBe(401);

    const forbidden = await api(request, "/api/conversations/e2e-order-pending/messages", outsiderToken, "POST", { text: "محاولة غير مصرح بها" });
    expect(forbidden.status()).toBe(403);
  });

  test("reviews are accepted only after completion and cannot be duplicated", async ({ request }) => {
    const customerToken = await idToken(accounts.customer);
    const pending = await api(request, "/api/reviews", customerToken, "POST", {
      orderId: "e2e-order-pending", rating: 5, comment: "تقييم قبل الإتمام",
    });
    expect(pending.status()).toBe(409);

    const created = await api(request, "/api/reviews", customerToken, "POST", {
      orderId: "e2e-order-completed", rating: 5, comment: "اختبار تقييم بعد إتمام الطلب",
    });
    expect(created.status()).toBe(201);
    expect((await created.json()).status).toBe("pending");

    const duplicate = await api(request, "/api/reviews", customerToken, "POST", {
      orderId: "e2e-order-completed", rating: 4, comment: "تقييم مكرر",
    });
    expect(duplicate.status()).toBe(409);

    const adminToken = await idToken(accounts.admin);
    const moderated = await api(request, "/api/admin/reviews/e2e-order-completed", adminToken, "PATCH", { status: "approved" });
    expect(moderated.status()).toBe(200);
    const provider = await adminDb.doc("providers/e2e-provider-record").get();
    expect(provider.data()?.ratingCount).toBe(1);
    expect(provider.data()?.rating).toBe(5);
  });

  test("customer can submit a complaint and admin can reply and update its status", async ({ request }) => {
    const customerToken = await idToken(accounts.customer);
    const submitted = await api(request, "/api/support", customerToken, "POST", {
      orderId: "e2e-order-pending",
      subject: "شكوى اختبار المرحلة الثانية",
      category: "service_quality",
      description: "هذه شكوى تجريبية للتحقق من دورة المتابعة والردود.",
    });
    expect(submitted.status()).toBe(201);
    const { ticketId } = await submitted.json();

    const adminToken = await idToken(accounts.admin);
    const reply = await api(request, "/api/admin/support/" + ticketId, adminToken, "POST", {
      text: "تم استلام الشكوى وهي قيد المراجعة.",
    });
    expect(reply.status()).toBe(201);

    const status = await api(request, "/api/admin/support/" + ticketId, adminToken, "PATCH", {
      status: "resolved",
      internalNote: "تم التحقق ضمن اختبار E2E.",
    });
    expect(status.status()).toBe(200);
    const ticket = await adminDb.doc("supportTickets/" + ticketId).get();
    expect(ticket.data()?.status).toBe("resolved");
    const replies = await adminDb.collection("supportTickets/" + ticketId + "/replies").get();
    expect(replies.size).toBe(1);
    const events = await adminDb.collection("supportTicketEvents").where("ticketId", "==", ticketId).get();
    expect(events.size).toBeGreaterThanOrEqual(2);
  });

  test("notification read endpoint enforces recipient ownership", async ({ request }) => {
    const customerToken = await idToken(accounts.customer);
    const outsiderToken = await idToken(accounts.outsider);

    const forbidden = await api(request, "/api/notifications/e2e-customer-notification/read", outsiderToken);
    expect(forbidden.status()).toBe(403);

    const read = await api(request, "/api/notifications/e2e-customer-notification/read", customerToken);
    expect(read.status()).toBe(200);
    const notification = await adminDb.doc("notifications/e2e-customer-notification").get();
    expect(notification.data()?.isRead).toBe(true);
    expect(notification.data()?.readAt).toBeTruthy();
  });

  test("customer can sign in and open the communication, review and complaint screens", async ({ page }) => {
    await signInCustomer(page);

    await page.goto("/messages/e2e-order-pending");
    await expect(page.getByRole("heading", { name: "محادثة الطلب" })).toBeVisible();
    await page.getByLabel("رسالتك").fill("رسالة أُرسلت من واجهة المتصفح");
    await page.getByRole("button", { name: "إرسال الرسالة" }).click();
    await expect(page.getByText("رسالة أُرسلت من واجهة المتصفح")).toBeVisible();

    await page.goto("/account/reviews");
    await expect(page.getByRole("heading", { name: "تقييماتي" })).toBeVisible();
    const reviewOrder = page.locator(".team-member").filter({ hasText: "e2e-order-ui-completed" });
    await expect(reviewOrder).toBeVisible();
    await reviewOrder.getByRole("button", { name: "إرسال التقييم" }).click();
    await expect(page.getByText("تم إرسال تقييمك، وهو بانتظار مراجعة الإدارة قبل نشره.")).toBeVisible();

    await page.goto("/account/complaints");
    await expect(page.getByRole("heading", { name: "الشكاوى والنزاعات" })).toBeVisible();
    await page.getByLabel("عنوان الشكوى").fill("شكوى من واجهة المتصفح");
    await page.getByLabel("تفاصيل الشكوى").fill("تفاصيل شكوى تجريبية أُنشئت من واجهة المستخدم للتحقق من دورة المتابعة.");
    await page.getByRole("button", { name: "تقديم الشكوى" }).click();
    await expect(page.getByText("تم تسجيل الشكوى وإضافتها إلى سجل المتابعة.")).toBeVisible();

    await page.goto("/admin/login");
    await page.getByLabel("البريد الإلكتروني").fill(accounts.admin.email);
    await page.getByLabel("كلمة المرور").fill(accounts.admin.password);
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
    await expect(page).toHaveURL(/admin\/dashboard/);

    await page.goto("/admin/reviews");
    const pendingReview = page.locator(".team-member").filter({ hasText: "e2e-order-ui-completed" });
    await expect(pendingReview).toBeVisible();
    await pendingReview.getByRole("button", { name: "اعتماد" }).click();
    await expect(page.getByText("تم اعتماد التقييم وتحديث متوسط التقييم.")).toBeVisible();

    await page.goto("/admin/support");
    const ticket = page.getByRole("button", { name: /شكوى من واجهة المتصفح/ });
    await expect(ticket).toBeVisible();
    await ticket.click();
    await page.getByLabel("إرسال رد إلى صاحب البلاغ").fill("رد الإدارة التجريبي من واجهة المستخدم.");
    await page.getByRole("button", { name: "إرسال الرد" }).click();
    await expect(page.getByText("رد الإدارة التجريبي من واجهة المستخدم.")).toBeVisible();
  });
});
