import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

function getAdminApp() {
  const existing = getApps()[0];
  if (existing) return existing;

  // Emulator mode deliberately avoids production service-account credentials.
  // The Firebase Admin SDK routes requests to local emulators via the standard
  // FIRESTORE_EMULATOR_HOST and FIREBASE_AUTH_EMULATOR_HOST variables.
  if (process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    return initializeApp({
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || process.env.GCLOUD_PROJECT || "demo-saudi-events",
    });
  }

  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
  const serviceAccount = JSON.parse(raw) as ServiceAccount;
  return initializeApp({
    credential: cert({
      ...serviceAccount,
      privateKey: serviceAccount.privateKey?.replace(/\\n/g, "\n"),
    }),
  });
}

export function getAdminServices() {
  const app = getAdminApp();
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
