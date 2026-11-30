import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

type ResponseStatus = "accepted" | "rejected" | "revision_requested";

export async function POST(request: Request, context: { params: Promise<{ quotationId: string }> }) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول بحساب عميل." }, { status: 401 });
    const { quotationId } = await context.params;
    if (!quotationId || quotationId.includes("/")) return NextResponse.json({ error: "رقم عرض السعر غير صالح." }, { status: 400 });

    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "customer" || profile.data()?.active !== true) {
      return NextResponse.json({ error: "يجب استخدام حساب عميل نشط للرد على عرض السعر." }, { status: 403 });
    }

    const body = await request.json() as { status?: ResponseStatus; customerNotes?: string };
    const status = body.status;
    const customerNotes = String(body.customerNotes || "").trim();
    if (!["accepted", "rejected", "revision_requested"].includes(String(status))) {
      return NextResponse.json({ error: "حالة الرد على عرض السعر غير صالحة." }, { status: 400 });
    }
    if (status === "revision_requested" && (!customerNotes || customerNotes.length > 2000)) {
      return NextResponse.json({ error: "اكتب تفاصيل التعديل المطلوبة بحد أقصى 2000 حرف." }, { status: 400 });
    }

    const quotationRef = db.doc("quotations/" + quotationId);
    await db.runTransaction(async (transaction) => {
      const quotationSnapshot = await transaction.get(quotationRef);
      if (!quotationSnapshot.exists) throw new Error("QUOTATION_NOT_FOUND");
      const quotation = quotationSnapshot.data()!;
      if (quotation.customerUid !== caller.uid) throw new Error("FORBIDDEN");
      if (quotation.status !== "sent") throw new Error("QUOTATION_ALREADY_RESPONDED");

      const orderId = String(quotation.orderId || "");
      if (!orderId || orderId.includes("/")) throw new Error("ORDER_NOT_FOUND");
      const orderRef = db.doc("orders/" + orderId);
      const orderSnapshot = await transaction.get(orderRef);
      if (!orderSnapshot.exists) throw new Error("ORDER_NOT_FOUND");
      const order = orderSnapshot.data()!;
      if (order.customerUid !== caller.uid || order.providerUid !== quotation.providerUid || order.providerId !== quotation.providerId) throw new Error("FORBIDDEN");

      if (!["new", "pending"].includes(String(order.status || ""))) throw new Error("ORDER_NOT_READY");
      if (status === "revision_requested") {
        transaction.update(quotationRef, { status, customerNotes, updatedAt: FieldValue.serverTimestamp() });
        const noticeRef = db.collection("notifications").doc();
        transaction.create(noticeRef, { recipientUid: String(quotation.providerUid), title: "طلب تعديل عرض السعر", message: "طلب العميل تعديلاً على عرض السعر: " + customerNotes.slice(0, 160), type: "quotation_response", quotationId, orderId: String(quotation.orderId || ""), isRead: false, createdAt: FieldValue.serverTimestamp() });
        return;
      }
      const lockIds = Array.isArray(order.bookingLockIds) ? order.bookingLockIds as string[] : [];
      if (lockIds.length < 1 || lockIds.length > 200 || lockIds.some((id) => typeof id !== "string" || !id || id.includes("/"))) throw new Error("INVALID_BOOKING_LOCKS");
      const lockRefs = lockIds.map((id) => db.doc("bookingSlotLocks/" + id));
      const slotId = String(order.bookingSlotId || "");
      if (!slotId || slotId.includes("/")) throw new Error("BOOKING_NOT_ACTIVE");
      const slotRef = db.doc("bookingSlots/" + slotId);
      const lockSnapshots = await Promise.all(lockRefs.map((ref) => transaction.get(ref)));
      const slotSnapshot = await transaction.get(slotRef);
      if (status === "accepted") {
        if (!slotSnapshot.exists || slotSnapshot.data()?.orderId !== orderId || slotSnapshot.data()?.providerId !== order.providerId || !["new", "pending"].includes(String(slotSnapshot.data()?.status || ""))) throw new Error("BOOKING_NOT_ACTIVE");
        if (lockSnapshots.some((snapshot) => !snapshot.exists || snapshot.data()?.orderId !== orderId || snapshot.data()?.providerId !== order.providerId || !["new", "pending"].includes(String(snapshot.data()?.status || "")))) throw new Error("BOOKING_NOT_ACTIVE");
      }

      transaction.update(quotationRef, { status, updatedAt: FieldValue.serverTimestamp() });
      const noticeRef = db.collection("notifications").doc();
      transaction.create(noticeRef, { recipientUid: String(quotation.providerUid), title: status === "accepted" ? "تم قبول عرض السعر" : "تم رفض عرض السعر", message: status === "accepted" ? "قبل العميل عرض السعر وتم تأكيد الطلب داخلياً دون تحصيل إلكتروني." : "رفض العميل عرض السعر.", type: "quotation_response", quotationId, orderId, isRead: false, createdAt: FieldValue.serverTimestamp() });
      if (status === "accepted") {
        transaction.update(orderRef, { status: "confirmed", acceptedQuotationId: quotationId, updatedAt: FieldValue.serverTimestamp() });
        transaction.update(slotRef, { status: "confirmed", updatedAt: FieldValue.serverTimestamp() });
        lockSnapshots.forEach((snapshot, index) => transaction.update(lockRefs[index], { status: "confirmed", updatedAt: FieldValue.serverTimestamp() }));
      }
    });

    return NextResponse.json({ ok: true, status, orderStatus: status === "accepted" ? "confirmed" : undefined });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "QUOTATION_NOT_FOUND" || code === "ORDER_NOT_FOUND" ? 404
      : code === "FORBIDDEN" ? 403
      : code === "QUOTATION_ALREADY_RESPONDED" || code === "ORDER_NOT_READY" || code === "BOOKING_NOT_ACTIVE" ? 409
      : 500;
    const message = code === "QUOTATION_NOT_FOUND" ? "عرض السعر غير موجود."
      : code === "ORDER_NOT_FOUND" ? "الطلب المرتبط بعرض السعر غير موجود."
      : code === "FORBIDDEN" ? "غير مصرح لك بالرد على هذا العرض."
      : code === "QUOTATION_ALREADY_RESPONDED" ? "تم الرد على عرض السعر مسبقاً."
      : code === "ORDER_NOT_READY" ? "لم يعد الطلب في حالة تسمح بقبول عرض السعر." : code === "BOOKING_NOT_ACTIVE" ? "تعذر تأكيد العرض لأن أقفال الموعد لم تعد نشطة. راجع الطلب واختر موعداً متاحاً."
      : "تعذر تسجيل ردك على عرض السعر.";
    return NextResponse.json({ error: message }, { status });
  }
}
