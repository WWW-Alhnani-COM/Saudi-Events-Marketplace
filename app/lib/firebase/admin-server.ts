import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

export function getAdminServices() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
  const serviceAccount = JSON.parse(raw) as ServiceAccount;
  const app = getApps()[0] ?? initializeApp({
    credential: cert({
      ...serviceAccount,
      privateKey: serviceAccount.privateKey?.replace(/\\\\n/g, "\\n"),
    }),
  });
  return { app, auth: getAuth(app), db: getFirestore(app) };
}

export async function requireAdmin(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) throw new Error("AUTH_REQUIRED");
  const { auth, db } = getAdminServices();
  const caller = await auth.verifyIdToken(token);
  const profile = await db.doc("users/" + caller.uid).get();
  if (!profile.exists || !["admin", "admin_staff"].includes(String(profile.data()?.role)) || profile.data()?.active !== true) {
    throw new Error("ADMIN_REQUIRED");
  }
  return { ...getAdminServices(), caller };
}
