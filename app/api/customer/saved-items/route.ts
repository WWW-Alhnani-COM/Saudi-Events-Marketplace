import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../lib/firebase/admin-server";

export const dynamic = "force-dynamic";

type Body = {
  action?: "favorite_toggle" | "cart_add";
  serviceId?: string;
  quantity?: number;
  pricingOptionId?: string;
  city?: string;
  eventDate?: string;
  guestCount?: number;
  customizationNotes?: string;
  customizations?: Record<string, unknown>;
};

async function getCustomer(request: Request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) throw Object.assign(new Error("يلزم تسجيل الدخول بحساب عميل."), { status: 401 });
  const { auth, db } = getAdminServices();
  const caller = await auth.verifyIdToken(token);
  const account = await db.doc("users/" + caller.uid).get();
  if (!account.exists || account.data()?.role !== "customer" || account.data()?.active !== true) {
    throw Object.assign(new Error("هذه الميزة متاحة لحساب العميل النشط فقط."), { status: 403 });
  }
  return { db, uid: caller.uid };
}

function safeText(value: unknown, max = 300) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function getPublishedService(db: ReturnType<typeof getAdminServices>["db"], serviceId: string) {
  if (!serviceId || serviceId.length > 180 || serviceId.includes("/")) {
    throw Object.assign(new Error("معرّف الخدمة غير صالح."), { status: 400 });
  }
  const ref = db.doc("services/" + serviceId);
  const snapshot = await ref.get();
  if (!snapshot.exists) throw Object.assign(new Error("الخدمة غير موجودة."), { status: 404 });
  const service = snapshot.data()!;
  if (service.status !== "published" || service.active !== true || service.providerPaused === true) {
    throw Object.assign(new Error("الخدمة غير متاحة حالياً."), { status: 409 });
  }
  return { ref, service };
}

export async function GET(request: Request) {
  try {
    const { db, uid } = await getCustomer(request);
    const serviceId = safeText(new URL(request.url).searchParams.get("serviceId"), 180);
    if (!serviceId) return NextResponse.json({ error: "معرّف الخدمة مطلوب." }, { status: 400 });
    const { service } = await getPublishedService(db, serviceId);
    const favorites = await db.collection("customerFavorites").where("ownerUid", "==", uid).get();
    const isFavorite = favorites.docs.some((item) => item.data().serviceId === serviceId || item.data().serviceSlug === service.slug);
    return NextResponse.json({ isFavorite }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const rawStatus = Number((error as { status?: number })?.status) || 500;
    const message = error instanceof Error ? error.message : "تعذر تحميل حالة المفضلة.";
    const status = rawStatus === 500 && /token|auth/i.test(message) ? 401 : rawStatus;
    return NextResponse.json({ error: status === 500 ? "تعذر تنفيذ العملية حالياً." : message }, { status });
  }
}

export async function POST(request: Request) {
  try {
    const { db, uid } = await getCustomer(request);
    const body = await request.json() as Body;
    const { action } = body;
    const { serviceId } = body;
    const { ref: serviceRef, service } = await getPublishedService(db, safeText(serviceId, 180));

    if (action === "favorite_toggle") {
      const favorites = await db.collection("customerFavorites").where("ownerUid", "==", uid).get();
      const matching = favorites.docs.filter((item) => {
        const data = item.data();
        return data.serviceId === serviceRef.id || data.serviceSlug === service.slug;
      });
      if (matching.length) {
        const batch = db.batch();
        matching.forEach((item) => batch.delete(item.ref));
        await batch.commit();
        return NextResponse.json({ isFavorite: false, message: "أزيلت الخدمة من المفضلة." });
      }
      await db.collection("customerFavorites").add({
        ownerUid: uid,
        serviceSlug: safeText(service.slug, 240) || serviceRef.id,
        serviceId: serviceRef.id,
        serviceTitle: safeText(service.title, 180),
        providerName: safeText(service.providerName, 180),
        serviceImageUrl: safeText(service.imageUrl, 2048),
        createdAt: FieldValue.serverTimestamp(),
      });
      return NextResponse.json({ isFavorite: true, message: "أضيفت الخدمة إلى المفضلة." }, { status: 201 });
    }

    if (action !== "cart_add") {
      return NextResponse.json({ error: "نوع العملية غير صالح." }, { status: 400 });
    }

    const quantity = Number(body.quantity);
    const pricingOptionId = safeText(body.pricingOptionId, 30);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000 || !/^\d+$/.test(pricingOptionId)) {
      return NextResponse.json({ error: "تحقق من خيار التسعير والكمية." }, { status: 400 });
    }
    const pricingOptions = Array.isArray(service.pricingOptions) ? service.pricingOptions as Array<{label?:unknown;unit?:unknown;price?:unknown}> : [];
    const selected = pricingOptions[Number(pricingOptionId)];
    if (!selected || !Number.isFinite(Number(selected.price)) || Number(selected.price) < 0) {
      return NextResponse.json({ error: "خيار التسعير لم يعد متاحاً." }, { status: 409 });
    }
    const unitPrice = Number(selected.price);
    const estimatedTotal = unitPrice * quantity;
    if (!Number.isFinite(estimatedTotal) || estimatedTotal > 1000000000) {
      return NextResponse.json({ error: "قيمة الإجمالي غير صالحة." }, { status: 400 });
    }

    const city = safeText(body.city, 100) || safeText(service.city, 100);
    const eventDate = safeText(body.eventDate, 10);
    const guestCount = Number(body.guestCount || 1);
    const customizationNotes = safeText(body.customizationNotes, 2000);
    const customizations = body.customizations && typeof body.customizations === "object" && !Array.isArray(body.customizations)
      ? Object.fromEntries(Object.entries(body.customizations).slice(0, 30).map(([key, value]) => [safeText(key, 80), safeText(value, 300)]))
      : {};
    if (!city || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100000 || (eventDate && !/^\d{4}-\d{2}-\d{2}$/.test(eventDate))) {
      return NextResponse.json({ error: "تحقق من المدينة وتاريخ المناسبة وعدد الضيوف." }, { status: 400 });
    }

    const cartQuery = await db.collection("customerCart").where("ownerUid", "==", uid).get();
    const existing = cartQuery.docs.find((item) => item.data().serviceId === serviceRef.id && String(item.data().pricingOptionId) === pricingOptionId);
    const base = {
      ownerUid: uid,
      serviceId: serviceRef.id,
      serviceSlug: safeText(service.slug, 240) || serviceRef.id,
      serviceTitle: safeText(service.title, 180),
      providerUid: safeText(service.ownerUid, 180),
      providerName: safeText(service.providerName, 180),
      city,
      pricingOptionId,
      pricingLabel: safeText(selected.label, 120) || "الخيار الأساسي",
      unit: safeText(selected.unit, 60) || "خدمة",
      unitPrice,
      eventDate,
      guestCount,
      customizationNotes,
      customizations,
      serviceImageUrl: safeText(service.imageUrl, 2048),
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (existing) {
      const oldQuantity = Number(existing.data().quantity || 0);
      const mergedQuantity = Math.min(1000, Math.max(0, oldQuantity) + quantity);
      await existing.ref.update({
        ...base,
        quantity: mergedQuantity,
        estimatedTotal: unitPrice * mergedQuantity,
      });
    } else {
      await db.collection("customerCart").add({
        ...base,
        quantity,
        estimatedTotal,
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({ ok: true, message: "تمت إضافة الخدمة إلى سلة التسوق بحسابك." }, { status: 201 });
  } catch (error) {
    const rawStatus = Number((error as { status?: number })?.status) || 500;
    const message = error instanceof Error ? error.message : "تعذرت إضافة الخدمة.";
    const status = rawStatus === 500 && /token|auth/i.test(message) ? 401 : rawStatus;
    return NextResponse.json({ error: status === 500 ? "تعذر تنفيذ العملية حالياً. حاول مرة أخرى." : message }, { status });
  }
}
