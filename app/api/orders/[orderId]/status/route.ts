import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../lib/firebase/admin-server";
import { canTransitionOrderStatus } from "../../../../lib/booking-rules.mjs";

export async function POST(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const authorization = request.headers.get("authorization") || "";
    const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { orderId } = await context.params;
    if (!orderId || orderId.includes("/")) return NextResponse.json({ error: "رقم الطلب غير صالح." }, { status: 400 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.active !== true) return NextResponse.json({ error: "الحساب غير نشط." }, { status: 403 });
    const body = await request.json() as { status?: string };
    const nextStatus = String(body.status || "");
    const orderRef = db.doc("orders/" + orderId);
    await db.runTransaction(async (transaction) => {
      const orderSnapshot = await transaction.get(orderRef);
      if (!orderSnapshot.exists) throw new Error("ORDER_NOT_FOUND");
      const order = orderSnapshot.data()!;
      const profileData = profile.data()!;
      const role = String(profileData.role || "");
      const staffPermissions = Array.isArray(profileData.permissions) ? profileData.permissions.map(String) : [];
      const canManageOrders = role === "admin" || (role === "admin_staff" && staffPermissions.includes("orders.manage"));
      const isCustomer = order.customerUid === caller.uid && role === "customer";
      const isProvider = order.providerUid === caller.uid && role === "provider";
      if (!isCustomer && !isProvider && !canManageOrders) throw new Error("FORBIDDEN");
      const actor = isCustomer ? "customer" : isProvider ? "provider" : "admin";
      if (!canTransitionOrderStatus(order.status, nextStatus, actor)) throw new Error("INVALID_TRANSITION");
      if (isProvider) {
        const provider = await transaction.get(db.doc("providers/" + String(order.providerId || "")));
        if (!provider.exists || provider.data()?.ownerUid !== caller.uid || provider.data()?.status !== "approved" || provider.data()?.active !== true || provider.data()?.verificationStatus !== "verified" || provider.data()?.isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
      }
      const lockIds = Array.isArray(order.bookingLockIds) ? order.bookingLockIds as string[] : [];
      if (lockIds.length > 200 || lockIds.some((id) => typeof id !== "string" || !id || id.includes("/"))) throw new Error("INVALID_BOOKING_LOCKS");
      const lockRefs = lockIds.map((id) => db.doc("bookingSlotLocks/" + id));
      const lockSnapshots = await Promise.all(lockRefs.map((ref) => transaction.get(ref)));
      const slotId = String(order.bookingSlotId || "");
      const slotRef = slotId && !slotId.includes("/") ? db.doc("bookingSlots/" + slotId) : null;
      const slotSnapshot = slotRef ? await transaction.get(slotRef) : null;
      if (["accepted", "confirmed", "in_progress"].includes(nextStatus)) {
        if (!slotRef || !slotSnapshot?.exists || slotSnapshot.data()?.orderId !== orderId || slotSnapshot.data()?.providerId !== order.providerId || !["new", "pending", "accepted", "confirmed", "in_progress"].includes(String(slotSnapshot.data()?.status || "")) || lockIds.length < 1) throw new Error("BOOKING_NOT_ACTIVE");
        if (lockSnapshots.some((snap) => !snap.exists || snap.data()?.orderId !== orderId || snap.data()?.providerId !== order.providerId || !["new", "pending", "accepted", "confirmed", "in_progress"].includes(String(snap.data()?.status || "")))) throw new Error("BOOKING_NOT_ACTIVE");
      }
      if (slotRef && slotSnapshot?.exists) transaction.update(slotRef, { status: nextStatus, updatedAt: FieldValue.serverTimestamp() });
      lockSnapshots.forEach((snap, index) => { if (snap.exists) transaction.update(lockRefs[index], { status: nextStatus, updatedAt: FieldValue.serverTimestamp() }); });
      transaction.update(orderRef, { status: nextStatus, updatedAt: FieldValue.serverTimestamp() });
      const targets = canManageOrders ? [String(order.customerUid || ""), String(order.providerUid || "")] : [isCustomer ? String(order.providerUid || "") : String(order.customerUid || "")];
      const statusNames: Record<string, string> = { pending: "قيد المراجعة", accepted: "مقبول", confirmed: "مؤكد", in_progress: "قيد التنفيذ", completed: "مكتمل", cancelled: "ملغي", rejected: "مرفوض" };
      for (const recipientUid of [...new Set(targets)].filter(Boolean)) {
        const noticeRef = db.collection("notifications").doc();
        transaction.create(noticeRef, { recipientUid, title: "تحديث حالة الطلب", message: "تم تحديث حالة الطلب إلى: " + (statusNames[nextStatus] || nextStatus), type: "order_status", orderId, isRead: false, createdAt: FieldValue.serverTimestamp() });
      }
    });
    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "ORDER_NOT_FOUND" ? 404 : code === "FORBIDDEN" || code === "PROVIDER_NOT_VERIFIED" ? 403 : code === "INVALID_TRANSITION" || code === "BOOKING_NOT_ACTIVE" || code === "INVALID_BOOKING_LOCKS" ? 409 : 500;
    const message = code === "ORDER_NOT_FOUND" ? "الطلب غير موجود." : code === "FORBIDDEN" ? "غير مصرح لك بتحديث هذا الطلب." : code === "PROVIDER_NOT_VERIFIED" ? "يجب توثيق حساب مقدم الخدمة." : code === "INVALID_TRANSITION" ? "لا يسمح بالانتقال إلى حالة الطلب المطلوبة." : code === "BOOKING_NOT_ACTIVE" ? "لا يمكن تأكيد الطلب أو بدء تنفيذه لأن سجل الحجز أو أقفاله غير نشطة أو غير متطابقة." : code === "INVALID_BOOKING_LOCKS" ? "سجلات أقفال الموعد غير صالحة؛ راجع الحجز قبل المتابعة." : "تعذر تحديث حالة الطلب.";
    return NextResponse.json({ error: message }, { status });
  }
}
