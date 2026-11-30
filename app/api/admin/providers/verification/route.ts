import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { requireAdmin } from "../../../../lib/firebase/admin-server";

export async function POST(request: Request) {
  try {
    const { app, db, caller } = await requireAdmin(request);
    const body = await request.json() as { uid?: string; decision?: string; reason?: string };
    const uid = String(body.uid || "").trim();
    const decision = String(body.decision || "");
    const reason = String(body.reason || "").trim();
    if (!uid || !["verified", "rejected"].includes(decision)) {
      return NextResponse.json({ error: "بيانات إجراء التوثيق غير مكتملة." }, { status: 400 });
    }
    const applicationRef = db.doc("providerApplications/" + uid);
    const providerRef = db.doc("providers/" + uid);
    const userRef = db.doc("users/" + uid);
    const [application, provider, user] = await Promise.all([applicationRef.get(), providerRef.get(), userRef.get()]);
    if ((!application.exists && !provider.exists) || !user.exists || user.data()?.role !== "provider") {
      return NextResponse.json({ error: "لم يتم العثور على حساب مقدم الخدمة المطلوب." }, { status: 404 });
    }
    const appData = application.data() || provider.data() || {};
    const docs = Array.isArray(appData.documents) ? appData.documents as Array<Record<string, unknown>> : [];
    const legacyDocumentExists = typeof appData.documentUrl === "string" && appData.documentUrl.length > 0;
    const initialDocumentPath = String(appData.documentStoragePath || "");
    let storedDocumentExists = false;
    if (decision === "verified" && (docs.length || initialDocumentPath)) {
      const bucketName = process.env.FIREBASE_STORAGE_BUCKET || process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;
      if (!bucketName) return NextResponse.json({ error: "لم يتم إعداد مخزن الوثائق." }, { status: 503 });
      const bucket = getStorage(app).bucket(bucketName);
      for (const document of [...docs, ...(initialDocumentPath ? [{ storagePath: initialDocumentPath }] : [])]) {
        const path = String(document.storagePath || "");
        if (!path.startsWith("provider-applications/" + uid + "/") || path.includes("..")) continue;
        const [exists] = await bucket.file(path).exists();
        if (exists) { storedDocumentExists = true; break; }
      }
    }
    if (decision === "verified" && !storedDocumentExists && !legacyDocumentExists) {
      return NextResponse.json({ error: "لا يمكن توثيق الحساب قبل رفع وثيقة موجودة فعلياً في مخزن الملفات." }, { status: 400 });
    }
    const now = FieldValue.serverTimestamp();
    const batch = db.batch();
    batch.set(applicationRef, {
      ownerUid: uid,
      displayName: String(appData.displayName || ""),
      email: String(appData.email || user.data()?.email || ""),
      businessName: String(appData.businessName || provider.data()?.businessName || ""),
      documents: docs.map(document => ({ ...document, status: decision === "verified" ? (document.status === "pending" ? "approved" : document.status) : "rejected" })),
      documentUrl: String(appData.documentUrl || ""),
      verificationStatus: decision,
      documentStatus: decision === "verified" ? "approved" : "rejected",
      verificationReason: decision === "rejected" ? reason : "",
      verifiedAt: decision === "verified" ? now : null,
      verifiedBy: caller.uid,
      updatedAt: now,
    }, { merge: true });
    batch.set(providerRef, {
      ownerUid: uid,
      status: "approved",
      active: true,
      verificationStatus: decision,
      isVerified: decision === "verified",
      verificationReason: decision === "rejected" ? reason : "",
      verifiedAt: decision === "verified" ? now : null,
      verifiedBy: caller.uid,
      updatedAt: now,
    }, { merge: true });
    if (decision === "verified") batch.update(userRef, { role: "provider", active: true, updatedAt: now });
    batch.set(db.collection("notifications").doc(), {
      recipientUid: uid,
      title: decision === "verified" ? "تم توثيق حسابك" : "تحتاج وثائق حسابك إلى مراجعة",
      message: decision === "verified" ? "تم اعتماد وثائقك وتفعيل إمكانات مقدم الخدمة." : (reason || "يرجى مراجعة الوثائق ورفع مستندات صحيحة ومقروءة ثم إعادة المحاولة."),
      type: "provider_verification",
      isRead: false,
      createdAt: now,
    });
    await batch.commit();
    return NextResponse.json({ ok: true, uid, verificationStatus: decision });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code.includes("not configured") ? 503 : 400;
    const message = code === "AUTH_REQUIRED" ? "يلزم تسجيل الدخول." : code === "ADMIN_REQUIRED" ? "لا تملك صلاحية تنفيذ التوثيق." : error instanceof Error ? error.message : "تعذر تنفيذ إجراء التوثيق.";
    return NextResponse.json({ error: message }, { status });
  }
}
