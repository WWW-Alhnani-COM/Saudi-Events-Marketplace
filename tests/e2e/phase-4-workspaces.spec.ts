import { test, expect, type Page } from "@playwright/test";

const accounts = {
  customer: { email: "customer.e2e@example.test", password: "E2eCustomer!2026" },
  provider: { email: "provider.e2e@example.test", password: "E2eProvider!2026" },
  admin: { email: "admin.e2e@example.test", password: "E2eAdmin!2026" },
};

async function signIn(page: Page, path: string, email: string, password: string) {
  await page.goto(path);
  await page.getByLabel("البريد الإلكتروني").fill(email);
  await page.getByLabel("كلمة المرور").fill(password);
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
}

test.describe("Phase 4 - role workspaces (Firebase Emulator)", () => {
  test("customer workspace exposes customer areas and profile settings", async ({ page }) => {
    await signIn(page, "/account?mode=login&type=customer", accounts.customer.email, accounts.customer.password);
    await expect(page).toHaveURL(/account\/dashboard/);
    await expect(page.getByRole("navigation", { name: "قائمة حساب العميل" })).toBeVisible();
    await expect(page.getByRole("button", { name: /طلباتي/ })).toBeVisible();
    await expect(page.getByRole("button", { name: /المفضلة/ })).toBeVisible();
    await page.goto("/account/dashboard?section=settings");
    await expect(page.getByRole("heading", { name: "إعدادات الحساب" })).toBeVisible();
    await expect(page.getByRole("button", { name: "حفظ التغييرات" })).toBeVisible();
    await page.goto("/account/payments");
    await expect(page.getByText("الدفع الإلكتروني غير متاح حالياً")).toBeVisible();
  });

  test("verified provider workspace exposes all operational shortcuts", async ({ page }) => {
    await signIn(page, "/provider/login", accounts.provider.email, accounts.provider.password);
    await expect(page).toHaveURL(/provider\/dashboard/);
    await expect(page.getByRole("heading", { name: "لوحة مقدم الخدمة" })).toBeVisible();
    for (const label of ["متابعة الطلبات والعروض", "إدارة المواعيد والتوافر", "إدارة الخدمات", "محادثات العملاء", "الإشعارات", "المستحقات التجريبية", "الشكاوى والنزاعات", "الملف والتوثيق"]) {
      await expect(page.getByRole("link", { name: label })).toBeVisible();
    }
  });

  test("administrator workspace exposes management shortcuts and finance boundaries", async ({ page }) => {
    await signIn(page, "/admin/login", accounts.admin.email, accounts.admin.password);
    await expect(page).toHaveURL(/admin\/dashboard/);
    await expect(page.getByRole("heading", { name: "لوحة الإدارة" })).toBeVisible();
    for (const label of ["الطلبات والحجوزات", "مراجعة الخدمات", "المستخدمون وفريق الإدارة", "التقييمات", "الشكاوى والدعم", "السجلات المالية التجريبية", "سجل التدقيق"]) {
      await expect(page.getByRole("link", { name: label })).toBeVisible();
    }
    await page.goto("/admin/finance");
    await expect(page.getByRole("heading", { name: "الإدارة المالية التجريبية" })).toBeVisible();
  });
});
