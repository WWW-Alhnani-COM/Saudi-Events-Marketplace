import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

type Body = {
  action?: "update" | "pause" | "delete";
  serviceId?: string;
  data?: Record<string, unknown>;
};

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "").trim();
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) {
      return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    }

    const body = await request.json() as Body;
    const serviceId = String(body.serviceId || "").trim();
    if (!serviceId || serviceId.length > 180) return NextResponse.json({ error: "معرّف الخدمة غير صالح." }, { status: 400 });
    const providers = await db.collection("providers").where("ownerUid", "==", caller.uid).get();
    const provider = providers.docs.find(item => item.data().status === "approved" && item.data().active === true
      && item.data().verificationStatus === "verified" && item.data().isVerified === true);
    if (!provider) return NextResponse.json({ error: "يلزم اعتماد الحساب وإكمال التوثيق لتنفيذ هذا الإجراء." }, { status: 403 });

    const serviceRef = db.doc("services/" + serviceId);
    const service = await serviceRef.get();
    if (!service.exists || service.data()?.ownerUid !== caller.uid || service.data()?.providerId !== provider.id) {
      return NextResponse.json({ error: "الخدمة غير موجودة أو لا تملك صلاحية إدارتها." }, { status: 404 });
    }
    const current = service.data() || {};

    if (body.action === "pause") {
      if (current.status !== "published") return NextResponse.json({ error: "يمكن إيقاف الخدمات المنشورة فقط." }, { status: 400 });
      await serviceRef.update({ providerPaused: current.providerPaused !== true, updatedAt: FieldValue.serverTimestamp() });
      return NextResponse.json({ ok: true, paused: current.providerPaused !== true });
    }

    if (body.action === "delete") {
      if (current.status === "published") return NextResponse.json({ error: "لا يمكن حذف خدمة منشورة؛ أوقف ظهورها أو اطلب من الإدارة إزالتها." }, { status: 409 });
      await serviceRef.delete();
      return NextResponse.json({ ok: true });
    }

    if (body.action !== "update") return NextResponse.json({ error: "نوع الإجراء غير مدعوم." }, { status: 400 });
    const data = body.data || {};
    const title = String(data.title || "").trim();
    const pricing = Array.isArray(data.pricingOptions) ? data.pricingOptions : [];
    const areas = Array.isArray(data.serviceAreas) ? data.serviceAreas.map(String).map(value => value.trim()).filter(Boolean) : [];
    const media = Array.isArray(data.media) ? data.media : [];
    const min = data.minimumQuantity === null ? null : Number(data.minimumQuantity);
    const max = data.maximumQuantity === null ? null : Number(data.maximumQuantity);
    const validMedia = media.every((raw: unknown) => {
      if (!raw || typeof raw !== "object" || Array.isArray(raw)) return false;
      const item = raw as Record<string, unknown>;
      if (typeof item.url !== "string" || typeof item.storagePath !== "string") return false;
      try {
        const url = new URL(item.url);
        if (url.protocol !== "https:" || !["ik.imagekit.io", "firebasestorage.googleapis.com"].includes(url.hostname)) return false;
      } catch { return false; }
      const mediaType = item.mediaType === "video" ? "video" : "image";
      return mediaType !== "video" || item.durationSeconds == null || (Number.isFinite(Number(item.durationSeconds)) && Number(item.durationSeconds) > 0 && Number(item.durationSeconds) <= 30);
    });
    if (!title || title.length > 120 || pricing.length > 30 || media.length > 8 || !validMedia || areas.length > 50
      || (min !== null && (!Number.isInteger(min) || min < 0))
      || (max !== null && (!Number.isInteger(max) || max < 0))
      || (min !== null && max !== null && max < min)) {
      return NextResponse.json({ error: "تحقق من اسم الخدمة والكميات والأسعار والوسائط. يجب أن تكون روابط الوسائط صالحة ومدد الفيديو لا تتجاوز 30 ثانية." }, { status: 400 });
    }
    if (pricing.some((item: Record<string, unknown>) => !String(item.label || "").trim()
      || !String(item.unit || "").trim() || !Number.isFinite(Number(item.price)) || Number(item.price) < 0)) {
      return NextResponse.json({ error: "أدخل اسماً ووحدة وسعراً صحيحاً لكل خيار تسعير." }, { status: 400 });
    }

    await serviceRef.update({
      title, slug: String(data.slug || title.toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, "-").replace(/^-|-$/g, "")),
      description: String(data.description || "").slice(0, 4000), city: String(data.city || "").trim(),
      duration: String(data.duration || "").slice(0, 120), minimumQuantity: min, maximumQuantity: max,
      serviceAreas: areas, pricingOptions: pricing, media, updatedAt: FieldValue.serverTimestamp(),
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message.toLowerCase().includes("token") ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "تعذر تحديث الخدمة حالياً." }, { status });
  }
}
