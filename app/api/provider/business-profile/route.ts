import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../lib/firebase/admin-server";

type Body = {
  businessName?: string; displayName?: string; description?: string; phone?: string;
  whatsapp?: string; email?: string; city?: string; serviceAreas?: string[];
  website?: string; categories?: string[]; socialLinks?: Record<string, string>;
  logoUrl?: string; workingHours?: string; portfolio?: Array<Record<string, unknown>>;
};

const isString = (value: unknown, max: number) => typeof value === "string" && value.length <= max;
const validUrl = (value: string) => {
  if (!value) return true;
  try { const url = new URL(value); return url.protocol === "https:" || url.protocol === "http:"; }
  catch { return false; }
};

export async function GET(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "").trim();
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const account = await db.doc("users/" + caller.uid).get();
    if (!account.exists || !["provider", "provider_pending"].includes(String(account.data()?.role)) || account.data()?.active !== true) {
      return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    }
    const snapshot = await db.collection("providers").where("ownerUid", "==", caller.uid).get();
    const selected = snapshot.docs.find(item => item.data().status === "approved" && item.data().active === true) || snapshot.docs[0];
    if (!selected) return NextResponse.json({ error: "لم يتم العثور على ملف مقدم الخدمة." }, { status: 404 });
    return NextResponse.json({ provider: { id: selected.id, ...selected.data() } }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code.toLowerCase().includes("token") ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "تعذر تحميل الملف التجاري حالياً." }, { status });
  }
}

export async function PATCH(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "").trim();
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || !["provider", "provider_pending"].includes(String(profile.data()?.role)) || profile.data()?.active !== true) {
      return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    }

    const body = await request.json() as Body;
    const businessName = String(body.businessName || "").trim();
    if (!businessName || businessName.length > 120) return NextResponse.json({ error: "اسم النشاط مطلوب وبحد أقصى 120 حرفاً." }, { status: 400 });
    const strings = [body.displayName, body.description, body.phone, body.whatsapp, body.email, body.city, body.website, body.logoUrl, body.workingHours];
    const limits = [120, 3000, 30, 30, 254, 100, 2048, 2048, 300];
    if (strings.some((value, index) => !isString(value ?? "", limits[index]))) return NextResponse.json({ error: "تحقق من أطوال بيانات الملف التجاري." }, { status: 400 });

    const serviceAreas = Array.isArray(body.serviceAreas) ? [...new Set(body.serviceAreas.map(String).map(v => v.trim()).filter(Boolean))].slice(0, 50) : [];
    const categories = Array.isArray(body.categories) ? [...new Set(body.categories.map(String).map(v => v.trim()).filter(Boolean))].slice(0, 50) : [];
    const socialLinks = body.socialLinks && typeof body.socialLinks === "object" ? body.socialLinks : {};
    const portfolio = Array.isArray(body.portfolio) ? body.portfolio : [];
    if (portfolio.length > 8) return NextResponse.json({ error: "الحد الأقصى لمعرض الأعمال 8 عناصر." }, { status: 400 });
    if (!validUrl(String(body.website || "")) || Object.values(socialLinks).some(value => typeof value !== "string" || !validUrl(value))) {
      return NextResponse.json({ error: "تأكد من صحة روابط الموقع والتواصل الاجتماعي." }, { status: 400 });
    }

    const providers = await db.collection("providers").where("ownerUid", "==", caller.uid).get();
    const providerDoc = providers.docs.find(item => item.data().status === "approved" && item.data().active === true) || providers.docs[0];
    if (!providerDoc) return NextResponse.json({ error: "لم يتم العثور على ملف مقدم الخدمة." }, { status: 404 });

    const providerRef = db.doc("providers/" + providerDoc.id);
    const publicRef = db.doc("publicProviderProfiles/" + providerDoc.id);
    const update = {
      businessName, displayName: String(body.displayName || "").trim(),
      description: String(body.description || "").trim(), phone: String(body.phone || "").trim(),
      whatsapp: String(body.whatsapp || "").trim(), email: String(body.email || "").trim(),
      city: String(body.city || "").trim(), serviceAreas, website: String(body.website || "").trim(),
      categories, socialLinks, logoUrl: String(body.logoUrl || "").trim(),
      workingHours: String(body.workingHours || "").trim(), portfolio,
      updatedAt: FieldValue.serverTimestamp(),
    };

    await db.runTransaction(async transaction => {
      const latest = await transaction.get(providerRef);
      if (!latest.exists || latest.data()?.ownerUid !== caller.uid) throw new Error("PROVIDER_OWNERSHIP");
      const current = latest.data() || {};
      const isPublic = current.status === "approved" && current.active === true
        && current.verificationStatus === "verified" && current.isVerified === true;
      transaction.update(providerRef, update);
      transaction.set(publicRef, {
        ownerUid: caller.uid, providerId: providerDoc.id, isPublic, businessName,
        description: update.description, logoUrl: update.logoUrl, city: update.city,
        serviceAreas, categories, workingHours: update.workingHours, website: update.website,
        socialLinks, portfolio, updatedAt: FieldValue.serverTimestamp(),
      });
    });

    return NextResponse.json({ ok: true, message: "تم حفظ بيانات الملف التجاري." });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    if (code === "PROVIDER_OWNERSHIP") return NextResponse.json({ error: "لا تملك صلاحية تعديل هذا الملف التجاري." }, { status: 403 });
    const status = code.toLowerCase().includes("token") ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "تعذر حفظ بيانات الملف التجاري حالياً." }, { status });
  }
}
