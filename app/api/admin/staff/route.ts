import { NextResponse } from "next/server";
import { cert, getApps, initializeApp, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, FieldValue } from "firebase-admin/firestore";

function adminApp() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
  const serviceAccount = JSON.parse(raw) as ServiceAccount;
  return getApps()[0] ?? initializeApp({ credential: cert({ ...serviceAccount, privateKey: serviceAccount.privateKey?.replace(/\\n/g, "\n") }) });
}

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    const app = adminApp();
    const auth = getAuth(app);
    const db = getFirestore(app);
    const caller = await auth.verifyIdToken(token);
    const callerProfile = await db.doc("users/" + caller.uid).get();
    if (!callerProfile.exists || callerProfile.data()?.role !== "admin" || callerProfile.data()?.active !== true) {
      return NextResponse.json({ error: "Only the primary administrator can create staff accounts." }, { status: 403 });
    }
    const body = await request.json() as { email?: string; name?: string; password?: string; permissions?: string[] };
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const password = String(body.password || "");
    if (!email || !name || password.length < 12) return NextResponse.json({ error: "Provide a valid name, email, and password of at least 12 characters." }, { status: 400 });
    const requestedPermissions = Array.isArray(body.permissions) ? body.permissions.map(String) : [];
    const allowedPermissions = new Set(["orders.manage", "finance.manage"]);
    if (requestedPermissions.some((permission) => !allowedPermissions.has(permission))) return NextResponse.json({ error: "One or more staff permissions are not supported." }, { status: 400 });
    const permissions = [...new Set(requestedPermissions)];
    const user = await auth.createUser({ email, displayName: name, password, emailVerified: false, disabled: false });
    try {
      await db.doc("users/" + user.uid).set({
        uid: user.uid, displayName: name, email, phone: "", city: "",
        role: "admin_staff", permissions, active: true, createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(), createdBy: caller.uid,
      });
    } catch (error) {
      await auth.deleteUser(user.uid);
      throw error;
    }
    return NextResponse.json({ ok: true, uid: user.uid }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error.";
    const status = message.includes("not configured") ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
