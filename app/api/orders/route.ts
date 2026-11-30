import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../lib/firebase/admin-server";
import { getBookingLockIds, isValidEventDate } from "../../lib/booking-rules.mjs";

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول بحساب عميل." }, { status: 401 });

    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "customer" || profile.data()?.active !== true) {
      return NextResponse.json({ error: "يجب استخدام حساب عميل نشط لإرسال الطلب." }, { status: 403 });
    }

    const body = await request.json() as {
      serviceId?: string; pricingIndex?: number; quantity?: number; eventDate?: string;
      eventTime?: string; city?: string; venue?: string; guestCount?: number; notes?: string; customerName?: string; customizations?: Record<string, unknown>;
    };
    const serviceId = String(body.serviceId || "").trim();
    const pricingIndex = Number(body.pricingIndex);
    const quantity = Number(body.quantity);
    const city = String(body.city || "").trim();
    const eventDate = String(body.eventDate || "").trim();
    const eventTime = String(body.eventTime || "").trim();
    const venue = String(body.venue || "").trim();
    const customerName = String(body.customerName || "").trim();
    const notes = String(body.notes || "").trim();
    const guestCount = Number(body.guestCount || 1);
    const customizations = body.customizations && typeof body.customizations === "object" ? body.customizations : {};
    if (!serviceId || serviceId.length > 180 || serviceId.includes("/") || !Number.isInteger(pricingIndex) || !Number.isInteger(quantity) || quantity < 1 || quantity > 100000 || !city || city.length > 100 || !isValidEventDate(eventDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(eventTime) || !customerName || customerName.length > 120 || venue.length > 300 || notes.length > 4000 || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100000) {
      return NextResponse.json({ error: "تحقق من اسم العميل وبيانات الطلب والكمية والمدينة." }, { status: 400 });
    }

    const serviceRef = db.doc("services/" + serviceId);
    const orderRef = db.collection("orders").doc();
    let createdOrderId = "";
    await db.runTransaction(async (transaction) => {
      const serviceSnapshot = await transaction.get(serviceRef);
      if (!serviceSnapshot.exists) throw new Error("SERVICE_NOT_FOUND");
      const service = serviceSnapshot.data()!;
      if (service.status !== "published" || service.active !== true) throw new Error("SERVICE_NOT_PUBLISHED");
      const providerId = String(service.providerId || "");
      if (!providerId) throw new Error("PROVIDER_NOT_FOUND");
      const providerRef = db.doc("providers/" + providerId);
      const providerSnapshot = await transaction.get(providerRef);
      if (!providerSnapshot.exists) throw new Error("PROVIDER_NOT_FOUND");
      const provider = providerSnapshot.data()!;
      if (provider.ownerUid !== service.ownerUid || provider.status !== "approved" || provider.active !== true || provider.verificationStatus !== "verified" || provider.isVerified !== true) {
        throw new Error("PROVIDER_NOT_VERIFIED");
      }
      const slotId = (providerId + "_" + eventDate + "_" + eventTime.replace(":", "-")).replace(/[^a-zA-Z0-9_-]/g, "_");
      const slotRef = db.collection("bookingSlots").doc(slotId);
      const durationMinutes = service.durationMinutes == null ? 60 : Number(service.durationMinutes);
      if (!Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 720) throw new Error("INVALID_DURATION");
      const lockIds = getBookingLockIds(providerId, eventDate, eventTime, durationMinutes);
      const startMinute = Number(eventTime.slice(0, 2)) * 60 + Number(eventTime.slice(3, 5));
      const endMinute = startMinute + durationMinutes;
      const lockRefs = lockIds.map((id) => db.collection("bookingSlotLocks").doc(id));
      const availabilityRef = db.collection("providerAvailability").doc(providerId + "_" + eventDate);
      const slotSnapshot = await transaction.get(slotRef);
      const lockSnapshots = await Promise.all(lockRefs.map((ref) => transaction.get(ref)));
      const availabilitySnapshot = await transaction.get(availabilityRef);
      const activeStatuses = ["new", "pending", "accepted", "confirmed", "in_progress"];
      if ((slotSnapshot.exists && activeStatuses.includes(String(slotSnapshot.data()?.status || ""))) || lockSnapshots.some((snap) => snap.exists && activeStatuses.includes(String(snap.data()?.status || "")))) throw new Error("SLOT_ALREADY_BOOKED");
      if (!availabilitySnapshot.exists) throw new Error("DATE_UNAVAILABLE");
      {
        const availability = availabilitySnapshot.data()!;
        if (availability.isAvailable !== true) throw new Error("DATE_UNAVAILABLE");
        const slots = Array.isArray(availability.timeSlots) ? availability.timeSlots as {start?:string;end?:string}[] : [];
        const endTime = String(Math.floor(endMinute / 60)).padStart(2, "0") + ":" + String(endMinute % 60).padStart(2, "0");
        if (!slots.length || !slots.some((slot) => String(slot.start || "") <= eventTime && String(slot.end || "") >= endTime)) throw new Error("TIME_UNAVAILABLE");
      }
      const optionDefinitions = Array.isArray(service.options) ? service.options as {id?:string;label?:string;type?:string;required?:boolean;choices?:string[];min?:number;max?:number}[] : [];
      const allowedOptionIds = new Set(optionDefinitions.map((option) => String(option.id || "")));
      if (Object.keys(customizations).some((key) => !allowedOptionIds.has(key))) throw new Error("INVALID_CUSTOMIZATION");
      for (const option of optionDefinitions) {
        const value = customizations[String(option.id || "")];
        if (option.required === true && (value === undefined || value === null || String(value).trim() === "")) throw new Error("INVALID_CUSTOMIZATION");
        if (value === undefined || value === null || String(value) === "") continue;
        if (option.type === "select" && (!Array.isArray(option.choices) || !option.choices.includes(String(value)))) throw new Error("INVALID_CUSTOMIZATION");
        if (option.type === "boolean" && !["true", "false"].includes(String(value))) throw new Error("INVALID_CUSTOMIZATION");
        if (option.type === "number") {
          const numeric = Number(value);
          if (!Number.isFinite(numeric) || (typeof option.min === "number" && numeric < option.min) || (typeof option.max === "number" && numeric > option.max)) throw new Error("INVALID_CUSTOMIZATION");
        }
        if (option.type === "text" && String(value).length > 500) throw new Error("INVALID_CUSTOMIZATION");
      }
      const customizationLabels = Object.fromEntries(optionDefinitions.map((option) => [String(option.id || ""), String(option.label || option.id || "خيار")]));
      const pricingOptions = Array.isArray(service.pricingOptions) ? service.pricingOptions as {label?:string;unit?:string;price?:number}[] : [];
      const selected = pricingOptions[pricingIndex];
      if (!selected || !Number.isFinite(Number(selected.price)) || Number(selected.price) < 0) throw new Error("INVALID_PRICING");
      const minimum = Number(service.minimumQuantity || 0);
      const maximum = Number(service.maximumQuantity || 0);
      if ((minimum > 0 && quantity < minimum) || (maximum > 0 && quantity > maximum)) throw new Error("INVALID_QUANTITY");
      const unitPrice = Number(selected.price);
      const total = unitPrice * quantity;
      if (!Number.isFinite(total) || total > 1000000000) throw new Error("INVALID_TOTAL");
      transaction.create(orderRef, {
        bookingSlotId: slotId,
        bookingLockIds: lockIds,
        durationMinutes,
        customerUid: caller.uid,
        customerName,
        providerId,
        providerUid: String(service.ownerUid),
        serviceId,
        serviceTitle: String(service.title || "خدمة مناسبات"),
        providerName: String(service.providerName || provider.businessName || provider.displayName || "مقدم خدمة"),
        eventType: String(service.category || service.title || "مناسبة"),
        eventDate,
        eventTime,
        city,
        venue,
        guestCount,
        items: [{ serviceTitle: String(service.title || "خدمة مناسبات"), pricingLabel: String(selected.label || ""), unit: String(selected.unit || ""), quantity, unitPrice, total, customizations, customizationLabels }],
        notes,
        status: "new",
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      transaction.set(slotRef, { serviceId, providerId, customerUid: caller.uid, orderId: orderRef.id, eventDate, eventTime, durationMinutes, status: "new", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      for (const lockRef of lockRefs) transaction.set(lockRef, { providerId, customerUid: caller.uid, orderId: orderRef.id, eventDate, eventTime, durationMinutes, status: "new", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      transaction.update(serviceRef, {
        popularityCount: FieldValue.increment(1),
        updatedAt: FieldValue.serverTimestamp(),
      });
      createdOrderId = orderRef.id;
    });

    return NextResponse.json({ ok: true, orderId: createdOrderId }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "SERVICE_NOT_FOUND" || code === "PROVIDER_NOT_FOUND" ? 404
      : code === "SERVICE_NOT_PUBLISHED" || code === "PROVIDER_NOT_VERIFIED" ? 409
      : ["INVALID_PRICING", "INVALID_QUANTITY", "INVALID_TOTAL", "INVALID_CUSTOMIZATION", "INVALID_DURATION", "INVALID_EVENT_TIME"].includes(code) ? 400
      : code === "SLOT_ALREADY_BOOKED" || code === "DATE_UNAVAILABLE" || code === "TIME_UNAVAILABLE" ? 409
      : code.includes("not configured") ? 503 : 500;
    const message = code === "SERVICE_NOT_FOUND" ? "الخدمة غير موجودة."
      : code === "SERVICE_NOT_PUBLISHED" ? "الخدمة لم تعد متاحة."
      : code === "PROVIDER_NOT_FOUND" ? "ملف مقدم الخدمة غير موجود."
      : code === "PROVIDER_NOT_VERIFIED" ? "حساب مقدم الخدمة غير موثّق حالياً."
      : code === "INVALID_PRICING" ? "خيار التسعير غير صالح."
      : code === "INVALID_QUANTITY" ? "الكمية خارج الحدود المسموح بها."
      : code === "INVALID_TOTAL" ? "إجمالي الطلب غير صالح."
      : code === "INVALID_CUSTOMIZATION" ? "تحقق من خيارات تخصيص الخدمة المطلوبة."
      : code === "INVALID_DURATION" ? "مدة الخدمة يجب أن تكون بين 5 و720 دقيقة."
      : code === "INVALID_EVENT_TIME" ? "موعد انتهاء الخدمة يتجاوز نهاية اليوم. اختر وقت بداية أبكر."
      : code === "SLOT_ALREADY_BOOKED" ? "هذا الموعد محجوز بالفعل. اختر موعداً آخر."
      : code === "DATE_UNAVAILABLE" ? "مقدم الخدمة غير متاح في هذا التاريخ."
      : code === "TIME_UNAVAILABLE" ? "الوقت المحدد خارج أوقات التوافر المسجلة لمقدم الخدمة."
      : error instanceof Error && error.message.includes("not configured") ? "خدمة الطلبات غير مهيأة على الخادم."
      : "تعذر إنشاء الطلب حالياً.";
    return NextResponse.json({ error: message }, { status });
  }
}
