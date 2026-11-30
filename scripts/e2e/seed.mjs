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
    active: true,
    createdAt: Timestamp.now(),
    updatedAt: Timestamp.now(),
  }, { merge: true });
}

await db.doc("providers/e2e-provider-record").set({
  ownerUid: "e2e-provider",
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
  status: "published",
  active: true,
  ratingSum: 0,
  ratingCount: 0,
  rating: 0,
}, { merge: true });

await db.doc("notifications/e2e-customer-notification").set({
  recipientUid: "e2e-customer",
  title: "إشعار اختبار",
  message: "إشعار تجريبي داخلي",
  type: "e2e",
  isRead: false,
  createdAt: Timestamp.now(),
}, { merge: true });

console.log("Seeded isolated Firebase Auth and Firestore emulator data.");
