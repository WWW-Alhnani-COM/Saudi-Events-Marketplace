import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices, requireAdmin } from "../../../lib/firebase/admin-server";

export async function POST(request: Request) {
  let createdUid = "";
  try {
    const { auth, db, caller } = await requireAdmin(request);
    const body = await request.json() as {
      email?: string; password?: string; displayName?: string; phone?: string;
      businessName?: string; city?: string; accountType?: string;
      commercialRegisterNumber?: string; plan?: string; durationMonths?: number; price?: number;
    };
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const displayName = String(body.displayName || "").trim();
    const businessName = String(body.businessName || "").trim();
    const phone = String(body.phone || "").trim();
    const city = String(body.city || "").trim();
    const accountType = body.accountType === "business" ? "business" : "individual";
    const plan = String(body.plan || "أساسي").trim();
    const durationMonths = Number(body.durationMonths || 1);
    const price = Number(body.price || 0);
    if (!email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8 || !displayName || !businessName || !city || !plan || !Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 36 || !Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "تحقق من الاسم والبريد وكلمة المرور وبيانات النشاط والاشتراك." }, { status: 400 });
    }
    const user = await auth.createUser({ email, password, displayName, emailVerified: false, disabled: false });
    createdUid = user.uid;
    const now = FieldValue.serverTimestamp();
    const subscriptionRef = db.collection("subscriptions").doc();
    const batch = db.batch();
    batch.set(db.doc("users/" + user.uid), {
      uid: user.uid, displayName, email, phone, city, role: "provider", active: true,
      createdBy: caller.uid, createdAt: now, updatedAt: now,
    });
    batch.set(db.doc("providerApplications/" + user.uid), {
      ownerUid: user.uid, accountType, businessName,
      commercialRegisterNumber: String(body.commercialRegisterNumber || "").trim(),
      displayName, email, phone, city, categories: [], businessType: "", description: "",
      documentStatus: "not_uploaded", documentUrl: "", logoUrl: "", documents: [],
      status: "approved", verificationStatus: "pending",
      createdBy: caller.uid, createdAt: now, updatedAt: now,
    });
    batch.set(db.doc("providers/" + user.uid), {
      ownerUid: user.uid, accountType, businessName, displayName, email, phone, city,
      commercialRegisterNumber: String(body.commercialRegisterNumber || "").trim(),
      categories: [], status: "approved", active: true,
      verificationStatus: "pending", isVerified: false,
      createdAt: now, updatedAt: now,
    });
    batch.set(subscriptionRef, {
      ownerUid: user.uid, ownerEmail: email, providerName: businessName,
      plan, durationMonths, price, currency: "SAR", status: "pending_payment",
      createdBy: caller.uid, createdAt: now, updatedAt: now,
    });
    await batch.commit();
    return NextResponse.json({ ok: true, uid: user.uid, email, subscriptionId: subscriptionRef.id }, { status: 201 });
  } catch (error) {
    if (createdUid) {
      try { await getAdminServices().auth.deleteUser(createdUid); } catch { /* rollback is best-effort */ }
    }
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code.includes("not configured") ? 503 : 400;
    const message = code === "AUTH_REQUIRED" ? "يلزم تسجيل الدخول." : code === "ADMIN_REQUIRED" ? "لا تملك صلاحية إنشاء حساب مقدم خدمة." : error instanceof Error ? error.message : "تعذر إنشاء الحساب والاشتراك.";
    return NextResponse.json({ error: message }, { status });
  }
}
