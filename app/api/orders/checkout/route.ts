import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../lib/firebase/admin-server";
import { getBookingLockIds, isValidEventDate } from "../../../lib/booking-rules.mjs";

type CartEntry = { id: string; data: Record<string, unknown> };
type ServiceEntry = { cart: CartEntry; service: Record<string, unknown>; provider: Record<string, unknown>; providerId: string; serviceId: string; quantity: number; unitPrice: number; total: number; pricingLabel: string; unit: string };

const activeBookingStatuses = ["new", "pending", "accepted", "confirmed", "in_progress"];
const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function POST(request: Request) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول بحساب عميل." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profileRef = db.doc("users/" + caller.uid);
    const profile = await profileRef.get();
    if (!profile.exists || profile.data()?.role !== "customer" || profile.data()?.active !== true) {
      return NextResponse.json({ error: "يجب استخدام حساب عميل نشط لإرسال الطلب." }, { status: 403 });
    }

    const body = await request.json() as { customerName?: string; eventDate?: string; eventTime?: string; city?: string; venue?: string; guestCount?: number; notes?: string };
    const customerName = String(body.customerName || "").trim();
    const eventDate = String(body.eventDate || "").trim();
    const eventTime = String(body.eventTime || "").trim();
    const city = String(body.city || "").trim();
    const venue = String(body.venue || "").trim();
    const notes = String(body.notes || "").trim();
    const guestCount = Number(body.guestCount || 1);
    if (!customerName || customerName.length > 120 || !isValidEventDate(eventDate) || !timePattern.test(eventTime) || !city || city.length > 100 || venue.length > 300 || notes.length > 4000 || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 100000) {
      return NextResponse.json({ error: "تحقق من اسم العميل وتاريخ ووقت المناسبة والمدينة وبقية البيانات." }, { status: 400 });
    }

    const cartSnapshot = await db.collection("customerCart").where("ownerUid", "==", caller.uid).get();
    if (cartSnapshot.empty) return NextResponse.json({ error: "السلة فارغة. أضف خدمة واحدة على الأقل." }, { status: 400 });
    if (cartSnapshot.size > 30) return NextResponse.json({ error: "الحد الأقصى للطلب الواحد هو 30 خدمة. أزل بعض العناصر ثم أعد المحاولة." }, { status: 400 });

    const cartEntries: CartEntry[] = cartSnapshot.docs.map((item) => ({ id: item.id, data: item.data() }));
    const serviceIds = [...new Set(cartEntries.map((item) => String(item.data.serviceId || "").trim()).filter(Boolean))];
    if (cartEntries.some((item) => {
      const serviceId = String(item.data.serviceId || "").trim();
      return !serviceId || serviceId.length > 180 || serviceId.includes("/");
    })) return NextResponse.json({ error: "توجد عناصر قديمة أو غير مكتملة في السلة. احذفها وأعد إضافة الخدمات المنشورة." }, { status: 409 });

    const serviceRefs = serviceIds.map((id) => db.doc("services/" + id));
    const serviceSnapshots = await db.getAll(...serviceRefs);
    const servicesById = new Map(serviceSnapshots.map((snap) => [snap.id, snap]));
    const providerIds = [...new Set(serviceSnapshots.map((snap) => String(snap.data()?.providerId || "")).filter(Boolean))];
    const providerRefs = providerIds.map((id) => db.doc("providers/" + id));
    const providerSnapshots = await db.getAll(...providerRefs);
    const providersById = new Map(providerSnapshots.map((snap) => [snap.id, snap]));

    const entries: ServiceEntry[] = [];
    for (const cart of cartEntries) {
      const serviceId = String(cart.data.serviceId);
      const serviceSnap = servicesById.get(serviceId);
      if (!serviceSnap?.exists) throw new Error("SERVICE_NOT_FOUND");
      const service = serviceSnap.data()!;
      if (service.status !== "published" || service.active !== true) throw new Error("SERVICE_NOT_PUBLISHED");
      const providerId = String(service.providerId || "");
      const providerSnap = providersById.get(providerId);
      if (!providerSnap?.exists) throw new Error("PROVIDER_NOT_FOUND");
      const provider = providerSnap.data()!;
      if (provider.ownerUid !== service.ownerUid || provider.status !== "approved" || provider.active !== true || provider.verificationStatus !== "verified" || provider.isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
      const customizations = cart.data.customizations && typeof cart.data.customizations === "object" ? cart.data.customizations as Record<string, unknown> : {};
      const optionDefinitions = Array.isArray(service.options) ? service.options as { id?: string; type?: string; required?: boolean; choices?: string[]; min?: number; max?: number }[] : [];
      const allowedOptionIds = new Set(optionDefinitions.map((option) => String(option.id || "")));
      if (Object.keys(customizations).some((key) => !allowedOptionIds.has(key))) throw new Error("INVALID_CUSTOMIZATION");
      for (const option of optionDefinitions) {
        const key = String(option.id || "");
        const value = customizations[key];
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
      const options = Array.isArray(service.pricingOptions) ? service.pricingOptions as { id?: string; label?: string; unit?: string; price?: number }[] : [];
      const optionId = String(cart.data.pricingOptionId || "");
      const optionIndex = /^\d+$/.test(optionId) ? Number(optionId) : options.findIndex((option) => String(option.id || "") === optionId);
      const option = options[optionIndex];
      if (!option || !Number.isFinite(Number(option.price)) || Number(option.price) < 0) throw new Error("INVALID_PRICING");
      const quantity = Number(cart.data.quantity || 1);
      const minimum = Number(service.minimumQuantity || 0);
      const maximum = Number(service.maximumQuantity || 0);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000 || (minimum > 0 && quantity < minimum) || (maximum > 0 && quantity > maximum)) throw new Error("INVALID_QUANTITY");
      const unitPrice = Number(option.price);
      const total = unitPrice * quantity;
      if (!Number.isFinite(total) || total > 1000000000) throw new Error("INVALID_TOTAL");
      entries.push({ cart, service, provider, providerId, serviceId, quantity, unitPrice, total, pricingLabel: String(option.label || "الخيار الأساسي"), unit: String(option.unit || "خدمة") });
    }

    const grouped = new Map<string, ServiceEntry[]>();
    for (const entry of entries) grouped.set(entry.providerId, [...(grouped.get(entry.providerId) || []), entry]);
    if (grouped.size > 10) return NextResponse.json({ error: "يمكن تقسيم السلة إلى 10 مقدمي خدمات كحد أقصى في الطلب الواحد." }, { status: 400 });

    const orderRefs = [...grouped.keys()].map(() => db.collection("orders").doc());
    const durationMinutesByProvider = [...grouped.values()].map((providerEntries) => {
      const durations = providerEntries.map((entry) => Number(entry.service.durationMinutes ?? 60));
      if (durations.some((duration) => !Number.isInteger(duration) || duration < 5 || duration > 720)) throw new Error("INVALID_DURATION");
      return Math.max(...durations);
    });
    const lockIdsByProvider = [...grouped.entries()].map(([providerId], providerIndex) =>
      getBookingLockIds(providerId, eventDate, eventTime, durationMinutesByProvider[providerIndex])
    );
    const lockRefsByProvider = lockIdsByProvider.map((ids) => ids.map((id) => db.collection("bookingSlotLocks").doc(id)));
    const slotRefs = [...grouped.keys()].map((providerId) => {
      const slotId = (providerId + "_" + eventDate + "_" + eventTime.replace(":", "-")).replace(/[^a-zA-Z0-9_-]/g, "_");
      return db.collection("bookingSlots").doc(slotId);
    });
    const availabilityRefs = [...grouped.keys()].map((providerId) => db.collection("providerAvailability").doc(providerId + "_" + eventDate));
    const cartRefs = cartEntries.map((entry) => db.collection("customerCart").doc(entry.id));
    const estimatedWriteCount = lockRefsByProvider.reduce((sum, refs) => sum + refs.length, 0) + orderRefs.length + slotRefs.length + cartRefs.length + serviceIds.length;
    if (estimatedWriteCount > 450) throw new Error("CHECKOUT_TOO_LARGE");
    const serviceRefMap = new Map(serviceIds.map((id) => [id, db.doc("services/" + id)]));

    await db.runTransaction(async (transaction) => {
      const reads = await Promise.all([
        ...cartRefs.map((ref) => transaction.get(ref)),
        ...[...serviceRefMap.values()].map((ref) => transaction.get(ref)),
        ...providerIds.map((id) => transaction.get(db.doc("providers/" + id))),
        ...availabilityRefs.map((ref) => transaction.get(ref)),
        ...slotRefs.map((ref) => transaction.get(ref)),
        ...lockRefsByProvider.flat().map((ref) => transaction.get(ref)),
      ]);
      let cursor = 0;
      const currentCart = reads.slice(cursor, cursor += cartRefs.length);
      const currentServices = reads.slice(cursor, cursor += serviceRefMap.size);
      const currentProviders = reads.slice(cursor, cursor += providerIds.length);
      const availabilitySnapshots = reads.slice(cursor, cursor += availabilityRefs.length);
      const slotSnapshots = reads.slice(cursor, cursor += slotRefs.length);
      const lockSnapshots = reads.slice(cursor, cursor += lockRefsByProvider.reduce((sum, refs) => sum + refs.length, 0));
      if (currentCart.some((snap, index) => { const current = snap.data(); const previous = cartEntries[index].data; return !snap.exists || current?.ownerUid !== caller.uid || current?.serviceId !== previous.serviceId || current?.serviceSlug !== previous.serviceSlug || current?.serviceTitle !== previous.serviceTitle || current?.providerUid !== previous.providerUid || current?.quantity !== previous.quantity || current?.pricingOptionId !== previous.pricingOptionId || current?.unitPrice !== previous.unitPrice || current?.unit !== previous.unit || current?.pricingLabel !== previous.pricingLabel || current?.estimatedTotal !== previous.estimatedTotal || current?.customizationNotes !== previous.customizationNotes || current?.city !== previous.city || current?.eventDate !== previous.eventDate || current?.guestCount !== previous.guestCount || JSON.stringify(current?.customizations || {}) !== JSON.stringify(previous.customizations || {}); })) throw new Error("CART_CHANGED");
      if (currentServices.some((snap) => !snap.exists || snap.data()?.status !== "published" || snap.data()?.active !== true)) throw new Error("SERVICE_NOT_PUBLISHED");
      if (currentProviders.some((snap) => !snap.exists || snap.data()?.status !== "approved" || snap.data()?.active !== true || snap.data()?.verificationStatus !== "verified" || snap.data()?.isVerified !== true)) throw new Error("PROVIDER_NOT_VERIFIED");
      const serviceById = new Map(currentServices.map((snap) => [snap.id, snap.data()!]));
      const providerById = new Map(currentProviders.map((snap) => [snap.id, snap.data()!]));
      if (entries.some((entry) => providerById.get(entry.providerId)?.ownerUid !== serviceById.get(entry.serviceId)?.ownerUid)) throw new Error("PROVIDER_NOT_VERIFIED");
      if (entries.some((entry) => {
        const fresh = serviceById.get(entry.serviceId);
        return !fresh || fresh.providerId !== entry.providerId
          || JSON.stringify(fresh.pricingOptions || []) !== JSON.stringify(entry.service.pricingOptions || [])
          || JSON.stringify(fresh.options || []) !== JSON.stringify(entry.service.options || [])
          || Number(fresh.durationMinutes || 60) !== Number(entry.service.durationMinutes || 60);
      })) throw new Error("SERVICE_CHANGED");

      availabilitySnapshots.forEach((snap, availabilityIndex) => {
        if (!snap.exists) throw new Error("DATE_UNAVAILABLE");
        const availability = snap.data()!;
        if (availability.isAvailable !== true) throw new Error("DATE_UNAVAILABLE");
        const slots = Array.isArray(availability.timeSlots) ? availability.timeSlots as { start?: string; end?: string }[] : [];
        const startMinute = Number(eventTime.slice(0, 2)) * 60 + Number(eventTime.slice(3, 5));
        const endMinute = startMinute + durationMinutesByProvider[availabilityIndex];
        const endTime = String(Math.floor(endMinute / 60)).padStart(2, "0") + ":" + String(endMinute % 60).padStart(2, "0");
        if (!slots.length || !slots.some((slot) => String(slot.start || "") <= eventTime && String(slot.end || "") >= endTime)) throw new Error("TIME_UNAVAILABLE");
      });
      if (slotSnapshots.some((snap) => snap.exists && activeBookingStatuses.includes(String(snap.data()?.status || ""))) || lockSnapshots.some((snap) => snap.exists && activeBookingStatuses.includes(String(snap.data()?.status || "")))) throw new Error("SLOT_ALREADY_BOOKED");

      let index = 0;
      for (const [providerId, providerEntries] of grouped) {
        const first = providerEntries[0];
        const orderRef = orderRefs[index];
        const slotRef = slotRefs[index];
        const items = providerEntries.map((entry) => ({
          serviceId: entry.serviceId,
          serviceTitle: String(entry.service.title || "خدمة مناسبات"),
          pricingLabel: entry.pricingLabel,
          unit: entry.unit,
          quantity: entry.quantity,
          unitPrice: entry.unitPrice,
          total: entry.total,
          customizationNotes: String(entry.cart.data.customizationNotes || ""), customizations: entry.cart.data.customizations || {}, customizationLabels: Object.fromEntries((Array.isArray(entry.service.options) ? entry.service.options as { id?: string; label?: string }[] : []).map((option) => [String(option.id || ""), String(option.label || option.id || "خيار")])),
        }));
        const subtotal = items.reduce((sum, item) => sum + item.total, 0);
        transaction.create(orderRef, {
          customerUid: caller.uid, customerName, providerId, providerUid: String(first.service.ownerUid),
          providerName: String(first.service.providerName || first.provider.businessName || first.provider.displayName || "مقدم خدمة"),
          serviceId: first.serviceId, serviceTitle: items.map((item) => item.serviceTitle).join("، "),
          serviceIds: providerEntries.map((entry) => entry.serviceId), items,
          bookingSlotId: slotRef.id, bookingLockIds: lockIdsByProvider[index], durationMinutes: durationMinutesByProvider[index], eventType: String(first.service.category || "مناسبة"),
          eventDate, eventTime, city, venue, guestCount, notes, subtotal, estimatedTotal: subtotal,
          status: "new", source: "customer_cart", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
        });
        transaction.set(slotRef, { providerId, customerUid: caller.uid, orderId: orderRef.id, eventDate, eventTime, durationMinutes: Math.max(5, ...providerEntries.map((entry) => Number(entry.service.durationMinutes || 60))), status: "new", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        for (const lockRef of lockRefsByProvider[index]) transaction.set(lockRef, { providerId, customerUid: caller.uid, orderId: orderRef.id, eventDate, eventTime, durationMinutes: Math.max(5, ...providerEntries.map((entry) => Number(entry.service.durationMinutes || 60))), status: "new", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
        index += 1;
      }
      for (const ref of cartRefs) transaction.delete(ref);
      for (const id of serviceIds) transaction.update(serviceRefMap.get(id)!, { popularityCount: FieldValue.increment(1), updatedAt: FieldValue.serverTimestamp() });
    });

    return NextResponse.json({ ok: true, orders: orderRefs.map((ref) => ({ orderId: ref.id })) , providerCount: grouped.size }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "SERVICE_NOT_FOUND" || code === "PROVIDER_NOT_FOUND" ? 404
      : ["SERVICE_NOT_PUBLISHED", "PROVIDER_NOT_VERIFIED", "CART_CHANGED", "SERVICE_CHANGED", "SLOT_ALREADY_BOOKED", "DATE_UNAVAILABLE", "TIME_UNAVAILABLE"].includes(code) ? 409
      : ["INVALID_PRICING", "INVALID_QUANTITY", "INVALID_TOTAL", "INVALID_CUSTOMIZATION", "INVALID_DURATION", "INVALID_EVENT_TIME", "CHECKOUT_TOO_LARGE"].includes(code) ? 400
      : code.includes("not configured") ? 503 : 500;
    const message = code === "SERVICE_NOT_FOUND" ? "إحدى الخدمات لم تعد موجودة."
      : code === "SERVICE_NOT_PUBLISHED" ? "إحدى الخدمات لم تعد منشورة. حدّث السلة ثم حاول مجدداً."
      : code === "PROVIDER_NOT_FOUND" || code === "PROVIDER_NOT_VERIFIED" ? "أحد مقدمي الخدمات غير معتمد أو غير موثّق حالياً."
      : code === "INVALID_PRICING" ? "خيار تسعير إحدى الخدمات لم يعد صالحاً. أعد اختيار الخدمة."
      : code === "INVALID_QUANTITY" ? "كمية إحدى الخدمات خارج الحدود المسموح بها."
      : code === "INVALID_TOTAL" ? "تعذر التحقق من إجمالي إحدى الخدمات."
      : code === "INVALID_CUSTOMIZATION" ? "تخصيصات إحدى الخدمات غير مكتملة أو تحتوي قيماً غير مسموحة."
      : code === "INVALID_DURATION" ? "مدة إحدى الخدمات غير صالحة."
      : code === "INVALID_EVENT_TIME" ? "موعد انتهاء إحدى الخدمات يتجاوز نهاية اليوم."
      : code === "CHECKOUT_TOO_LARGE" ? "السلة تحتوي حجوزات كثيرة أو طويلة. أرسلها على دفعات أصغر حتى نتمكن من حجز المواعيد بأمان."
      : code === "SLOT_ALREADY_BOOKED" ? "الموعد غير متاح لأحد مقدمي الخدمات. اختر وقتاً آخر."
      : code === "DATE_UNAVAILABLE" ? "أحد مقدمي الخدمات غير متاح في التاريخ المحدد."
      : code === "TIME_UNAVAILABLE" ? "الوقت المحدد خارج أوقات التوافر لأحد مقدمي الخدمات."
      : code === "CART_CHANGED" ? "تغيرت السلة أثناء إرسال الطلب. حدّث الصفحة ثم حاول مجدداً."
      : code === "SERVICE_CHANGED" ? "تغيرت بيانات الخدمة أو تسعيرها أثناء الإرسال. أعد تحميل الصفحة وحاول مجدداً."
      : "تعذر إرسال الطلبات حالياً.";
    return NextResponse.json({ error: message }, { status });
  }
}
