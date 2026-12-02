import { test, expect, type Page } from "@playwright/test";
import { getApps, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const adminApp = getApps()[0] || initializeApp({
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-saudi-events",
});
const adminDb = getFirestore(adminApp);

const provider = {
  email: "provider.e2e@example.test",
  password: "E2eProvider!2026",
  uid: "e2e-provider",
};

async function signInProvider(page: Page) {
  await page.goto("/provider/login");
  await page.getByLabel("البريد الإلكتروني").fill(provider.email);
  await page.getByLabel("كلمة المرور").fill(provider.password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/provider\/dashboard/);
}

test.describe("Provider workspace - Firebase Emulator", () => {
  test("provider dashboard, business profile, service/product management and account settings work end to end", async ({ page }) => {
    await signInProvider(page);

    await expect(page.getByRole("heading", { name: "لوحة مقدم الخدمة" })).toBeVisible();
    await expect(page.getByText("المنتجات المنشورة")).toBeVisible();
    await expect(page.getByRole("link", { name: "إدارة المنتجات" }).first()).toBeVisible();

    await page.goto("/provider/business-profile");
    await expect(page.getByRole("heading", { name: "الملف التجاري" })).toBeVisible();
    await page.getByLabel("اسم النشاط التجاري").fill("نشاط مقدم الخدمة بعد التحديث");
    await page.getByLabel("رقم الهاتف").fill("+966500000111");
    await page.getByRole("button", { name: "حفظ بيانات الملف التجاري" }).click();
    await expect(page.getByText("تم حفظ بيانات الملف التجاري.")).toBeVisible();
    await expect.poll(async () => (await adminDb.doc("providers/e2e-provider-record").get()).data()?.businessName)
      .toBe("نشاط مقدم الخدمة بعد التحديث");

    await page.goto("/provider/services");
    const serviceRow = page.locator("tr").filter({ hasText: "خدمة اختبار مقدم الخدمة" });
    await expect(serviceRow).toBeVisible();
    await serviceRow.getByRole("button", { name: "تعديل" }).click();
    await page.getByLabel("اسم الخدمة").fill("خدمة مقدم الخدمة بعد التحديث");
    await page.getByRole("button", { name: "حفظ التعديلات" }).click();
    await expect(page.getByText("تم تحديث الخدمة. إذا كانت منشورة فستظل خاضعة لحالة النشر الحالية.")).toBeVisible();
    await expect.poll(async () => (await adminDb.doc("services/e2e-service").get()).data()?.title)
      .toBe("خدمة مقدم الخدمة بعد التحديث");

    await page.goto("/provider/products");
    const legacyProductRow = page.locator("tr").filter({ hasText: "منتج قديم لا يحتوي حالة الإيقاف" });
    await expect(legacyProductRow).toBeVisible();
    await legacyProductRow.getByRole("button", { name: "تعديل" }).click();
    await page.getByLabel("اسم المنتج").fill("منتج قديم بعد التحديث");
    await page.getByRole("button", { name: "حفظ التعديلات" }).click();
    await expect(page.getByText("تم تحديث بيانات المنتج.")).toBeVisible();
    await expect.poll(async () => (await adminDb.doc("providerProducts/e2e-legacy-product").get()).data()?.title)
      .toBe("منتج قديم بعد التحديث");
    const migratedProduct = await adminDb.doc("providerProducts/e2e-legacy-product").get();
    expect(migratedProduct.data()?.providerPaused).toBe(false);

    await page.goto("/provider/settings");
    await expect(page.getByRole("heading", { name: "إعدادات الحساب" })).toBeVisible();
    const phone = page.getByLabel("رقم الهاتف");
    await phone.fill("not-a-phone");
    await page.getByRole("button", { name: "حفظ بيانات الحساب" }).click();
    await expect(page.getByText(/تحقق من رقم الهاتف/)).toBeVisible();

    await phone.fill("+966500000222");
    await page.getByRole("button", { name: "حفظ بيانات الحساب" }).click();
    await expect(page.getByText("تم تحديث بيانات الحساب.")).toBeVisible();
    await expect.poll(async () => (await adminDb.doc("users/e2e-provider").get()).data()?.phone)
      .toBe("+966500000222");

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole("navigation", { name: "تنقل مقدم الخدمة" })).toBeVisible();
  });
});
