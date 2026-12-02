import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, Timestamp } from "firebase-admin/firestore";

const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "demo-saudi-events";
const app = getApps()[0] || initializeApp({ projectId });
const auth = getAuth(app);
const db = getFirestore(app);

const accounts = [
  { uid: "e2e-customer", email: "customer.e2e@example.test", password: "E2eCustomer!2026", role: "customer" },
  { uid: "e2e-provider", email: "provider.e2e@example.test", password: "E2eProvider!2026", role: "provider" },
  { uid: "e2e-admin", email: "admin.e2e@example.test", password: "E2eAdmin!2026", role: "admin" },
  { uid: "e2e-outsider", email: "outsider.e2e@example.test", password: "E2eOutsider!2026", role: "customer" },
  { uid: "e2e-finance-staff", email: "finance.staff.e2e@example.test", password: "E2eFinanceStaff!2026", role: "admin_staff", permissions: ["finance.manage"] },
  { uid: "e2e-basic-staff", email: "basic.staff.e2e@example.test", password: "E2eBasicStaff!2026", role: "admin_staff", permissions: ["orders.manage"] },
];

for (const account of accounts) {
  try {
    await auth.createUser({
      uid: account.uid,
      email: account.email,
      password: account.password,
      emailVerified: true,
      displayName: "E2E " + account.role,
    });
  } catch (error) {
    if (error?.code !== "auth/uid-already-exists" && error?.code !== "auth/email-already-exists") throw error;
    await auth.updateUser(account.uid, { password: account.password, emailVerified: true });
  }
  await db.doc("users/" + account.uid).set({
    uid: account.uid,
    email: account.email,
    displayName: "E2E " + account.role,
    role: account.role,
    ...(account.permissions ? { permissions: account.permissions } : {}),
    active: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  }, { merge: true });
}

await db.doc("providers/e2e-provider-record").set({
  ownerUid: "e2e-provider",
  businessName: "نشاط مقدم الخدمة التجريبي",
  displayName: "مقدم الخدمة التجريبي",
  phone: "+966500000000",
  status: "approved",
  active: true,
  verificationStatus: "verified",
  isVerified: true,
  ratingSum: 0,
  ratingCount: 0,
  rating: 0,
}, { merge: true });

const baseOrder = {
  customerUid: "e2e-customer",
  providerUid: "e2e-provider",
  providerId: "e2e-provider-record",
  serviceId: "e2e-service",
  items: [{ serviceId: "e2e-service", serviceTitle: "خدمة اختبار المرحلة الثانية" }],
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
};
await db.doc("orders/e2e-order-pending").set({ ...baseOrder, status: "confirmed" }, { merge: true });
await db.doc("orders/e2e-order-completed").set({ ...baseOrder, status: "completed" }, { merge: true });
await db.doc("orders/e2e-order-ui-completed").set({ ...baseOrder, status: "completed" }, { merge: true });
await db.doc("services/e2e-service").set({
  ownerUid: "e2e-provider",
  providerId: "e2e-provider-record",
  title: "خدمة اختبار مقدم الخدمة",
  slug: "provider-e2e-service",
  description: "وصف خدمة اختبار مقدم الخدمة",
  city: "الرياض",
  duration: "ساعة",
  minimumQuantity: 1,
  maximumQuantity: 100,
  serviceAreas: ["الرياض"],
  pricingOptions: [{ id: "basic", label: "أساسي", unit: "طلب", price: 100 }],
  status: "published",
  active: true,
  createdAt: Timestamp.now(),
  ratingSum: 0,
  ratingCount: 0,
  rating: 0,
}, { merge: true });

await db.doc("providerProducts/e2e-legacy-product").set({
  ownerUid: "e2e-provider",
  providerId: "e2e-provider-record",
  providerName: "نشاط مقدم الخدمة التجريبي",
  title: "منتج قديم لا يحتوي حالة الإيقاف",
  description: "سجل اختبار توافق المنتجات القديمة",
  sku: "E2E-LEGACY-001",
  category: "مستلزمات المناسبات",
  price: 75,
  stock: 6,
  variants: [],
  status: "pending",
  active: false,
  createdAt: Timestamp.now(),
  updatedAt: Timestamp.now(),
}, { merge: true });

await db.doc("notifications/e2e-customer-notification").set({
  recipientUid: "e2e-customer",
  title: "إشعار اختبار",
  message: "إشعار تجريبي داخلي",
  type: "e2e",
  isRead: false,
  createdAt: Timestamp.now(),
}, { merge: true });


const acceptedQuoteId = "finance-accepted-quote";
await db.doc("quotations/" + acceptedQuoteId).set({
  orderId: "finance-order-000",
  customerUid: "e2e-customer",
  providerUid: "e2e-provider",
  providerId: "e2e-provider-record",
  subtotal: 1500,
  discount: 0,
  total: 1500,
  status: "accepted",
  createdAt: Timestamp.now(),
});

for (let index = 0; index <= 100; index++) {
  const orderId = "finance-order-" + String(index).padStart(3, "0");
  await db.doc("orders/" + orderId).set({
    ...baseOrder,
    status: "completed",
    serviceTitle: "خدمة مالية تجريبية",
    acceptedQuotationId: index === 0 ? acceptedQuoteId : null,
    items: [{ serviceTitle: "خدمة مالية تجريبية", quantity: 1, unitPrice: 1000, total: 1000 }],
  }, { merge: true });
}

console.log("Seeded isolated Firebase Auth and Firestore emulator data.");
