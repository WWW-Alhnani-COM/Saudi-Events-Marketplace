import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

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
      const role = String(profile.data()?.role || "");
      const isCustomer = order.customerUid === caller.uid && role === "customer";
      const isProvider = order.providerUid === caller.uid && role === "provider";
      if (!isCustomer && !isProvider && !["admin", "admin_staff"].includes(role)) throw new Error("FORBIDDEN");
      const customerTransitions = ["new", "pending"].includes(String(order.status)) && nextStatus === "cancelled";
      const providerTransitions = isProvider && ["pending", "accepted", "rejected", "in_progress", "completed"].includes(nextStatus);
      const adminTransition = ["pending", "accepted", "confirmed", "rejected", "in_progress", "completed", "cancelled"].includes(nextStatus);
      if (!(isCustomer ? customerTransitions : isProvider ? providerTransitions : adminTransition)) throw new Error("INVALID_TRANSITION");
      if (isProvider) {
        const provider = await transaction.get(db.doc("providers/" + String(order.providerId || "")));
        if (!provider.exists || provider.data()?.ownerUid !== caller.uid || provider.data()?.status !== "approved" || provider.data()?.active !== true || provider.data()?.verificationStatus !== "verified" || provider.data()?.isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
      }
      const lockIds = Array.isArray(order.bookingLockIds) ? order.bookingLockIds as string[] : [];\n      const lockRefs = lockIds.map((id) => db.doc("bookingSlotLocks/" + id));\n      const lockSnapshots = await Promise.all(lockRefs.map((ref) => transaction.get(ref)));\n      lockSnapshots.forEach((snap, index) => { if (snap.exists) transaction.update(lockRefs[index], { status: nextStatus, updatedAt: FieldValue.serverTimestamp() }); });\n      const slotId = String(order.bookingSlotId || "");
      if (slotId) {
        const slotRef = db.doc("bookingSlots/" + slotId);
        const slot = await transaction.get(slotRef);
        if (slot.exists) transaction.update(slotRef, { status: nextStatus, updatedAt: FieldValue.serverTimestamp() });
      }
      transaction.update(orderRef, { status: nextStatus, updatedAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "ORDER_NOT_FOUND" ? 404 : code === "FORBIDDEN" || code === "PROVIDER_NOT_VERIFIED" ? 403 : code === "INVALID_TRANSITION" ? 409 : 500;
    const message = code === "ORDER_NOT_FOUND" ? "الطلب غير موجود." : code === "FORBIDDEN" ? "غير مصرح لك بتحديث هذا الطلب." : code === "PROVIDER_NOT_VERIFIED" ? "يجب توثيق حساب مقدم الخدمة." : code === "INVALID_TRANSITION" ? "لا يسمح بالانتقال إلى حالة الطلب المطلوبة." : "تعذر تحديث حالة الطلب.";
    return NextResponse.json({ error: message }, { status });
  }
}
