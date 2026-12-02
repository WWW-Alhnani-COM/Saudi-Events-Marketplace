import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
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
      documentStatus: decision === "verified" ? (docs.length || legacyDocumentExists ? "approved" : "not_uploaded") : "rejected",
      verificationMode: decision === "verified" ? "manual_demo" : "manual_review",
      verificationNote: decision === "verified" ? "اعتماد تجريبي من إدارة المنصة؛ لم يتم التحقق من السجل التجاري أو الهوية عبر الجهات الحكومية." : "",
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
      verificationMode: decision === "verified" ? "manual_demo" : "manual_review",
      verificationNote: decision === "verified" ? "اعتماد تجريبي من إدارة المنصة؛ لم يتم التحقق من السجل التجاري أو الهوية عبر الجهات الحكومية." : "",
      documentStatus: decision === "verified" ? (docs.length || legacyDocumentExists ? "approved" : "not_uploaded") : "rejected",
      verificationReason: decision === "rejected" ? reason : "",
      verifiedAt: decision === "verified" ? now : null,
      verifiedBy: caller.uid,
      updatedAt: now,
    }, { merge: true });

    // Publish only sanitized business fields; never copy private contact or verification data.
    const providerData = provider.data() || {};
    const profileSource = { ...providerData, ...(application.data() || {}) };
    const businessName = String(profileSource.businessName || "").trim().slice(0, 120);
    const publicCategories = Array.isArray(profileSource.categories)
      ? [...new Set(profileSource.categories.filter((value): value is string => typeof value === "string").map(value => value.trim()).filter(Boolean))].slice(0, 50)
      : [];
    const publicServiceAreas = Array.isArray(profileSource.serviceAreas)
      ? [...new Set(profileSource.serviceAreas.filter((value): value is string => typeof value === "string").map(value => value.trim()).filter(Boolean))].slice(0, 50)
      : [];
    const publicSocialLinks = profileSource.socialLinks && typeof profileSource.socialLinks === "object" && !Array.isArray(profileSource.socialLinks)
      ? Object.fromEntries(Object.entries(profileSource.socialLinks as Record<string, unknown>).filter((entry): entry is [string, string] => typeof entry[1] === "string").slice(0, 12))
      : {};
    const publicPortfolio = Array.isArray(profileSource.portfolio)
      ? profileSource.portfolio.filter(item => item && typeof item === "object" && !Array.isArray(item)).slice(0, 8)
      : [];
    batch.set(db.doc("publicProviderProfiles/" + uid), {
      ownerUid: uid,
      providerId: uid,
      isPublic: decision === "verified" && Boolean(businessName),
      businessName,
      description: String(profileSource.description || "").slice(0, 3000),
      logoUrl: String(profileSource.logoUrl || ""),
      city: String(profileSource.city || "").slice(0, 100),
      serviceAreas: publicServiceAreas,
      categories: publicCategories,
      workingHours: String(profileSource.workingHours || "").slice(0, 300),
      website: String(profileSource.website || ""),
      socialLinks: publicSocialLinks,
      portfolio: publicPortfolio,
      updatedAt: now,
    }, { merge: true });

    if (decision === "verified") batch.update(userRef, { role: "provider", active: true, updatedAt: now });
    batch.set(db.collection("notifications").doc(), {
      recipientUid: uid,
      title: decision === "verified" ? "تم اعتماد حسابك تجريبياً" : "تحتاج وثائق حسابك إلى مراجعة",
      message: decision === "verified" ? (docs.length || legacyDocumentExists ? "اعتمدت الإدارة حسابك يدوياً ضمن المرحلة التجريبية. هذا لا يمثل تحققاً حكومياً من السجل التجاري أو الهوية." : "اعتمدت الإدارة حسابك يدوياً دون مستندات ضمن المرحلة التجريبية. لم يتم التحقق حكومياً من السجل التجاري أو الهوية، وسيتم استكمال ذلك بعد ربط الخدمات الرسمية.") : (reason || "يرجى مراجعة الوثائق ورفع مستندات صحيحة ومقروءة ثم إعادة المحاولة."),
      type: "provider_verification",
      isRead: false,
      createdAt: now,
    });
    await batch.commit();
    return NextResponse.json({ ok: true, uid, verificationStatus: decision, publicProfilePublished: decision === "verified" && Boolean(String((application.data() || provider.data() || {}).businessName || provider.data()?.businessName || "").trim()) });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code.includes("not configured") ? 503 : 400;
    const message = code === "AUTH_REQUIRED" ? "يلزم تسجيل الدخول." : code === "ADMIN_REQUIRED" ? "لا تملك صلاحية تنفيذ التوثيق." : error instanceof Error ? error.message : "تعذر تنفيذ إجراء التوثيق.";
    return NextResponse.json({ error: message }, { status });
  }
}
