import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../lib/firebase/admin-server";

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) return NextResponse.json({ error: "يلزم حساب مقدم خدمة نشط." }, { status: 403 });
    const body = await request.json() as { orderId?: string; total?: number; notes?: string };
    const orderId = String(body.orderId || "").trim();
    const total = Number(body.total);
    const notes = String(body.notes || "").trim();
    if (!orderId || orderId.includes("/") || !Number.isFinite(total) || total <= 0 || total > 1000000000 || notes.length > 2000) return NextResponse.json({ error: "بيانات عرض السعر غير صالحة." }, { status: 400 });
    const orderRef = db.doc("orders/" + orderId);
    const quotationRef = db.collection("quotations").doc();
    const notificationRef = db.collection("notifications").doc();
    await db.runTransaction(async tx => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("ORDER_NOT_FOUND");
      const order = orderSnap.data()!;
      if (order.providerUid !== caller.uid) throw new Error("FORBIDDEN");
      if (!["new", "pending"].includes(String(order.status || ""))) throw new Error("ORDER_NOT_READY");
      const providerRef = db.doc("providers/" + String(order.providerId || ""));
      const providerSnap = await tx.get(providerRef);
      if (!providerSnap.exists || providerSnap.data()?.ownerUid !== caller.uid || providerSnap.data()?.status !== "approved" || providerSnap.data()?.active !== true || providerSnap.data()?.verificationStatus !== "verified" || providerSnap.data()?.isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
      tx.create(quotationRef, { orderId, customerUid: String(order.customerUid), providerId: String(order.providerId), providerUid: caller.uid, items: [{ label: String(order.eventType || order.serviceTitle || "خدمة مناسبات"), quantity: 1, unitPrice: total, total }], subtotal: total, discount: 0, total, notes, validUntil: null, status: "sent", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      tx.create(notificationRef, { recipientUid: String(order.customerUid), title: "وصلك عرض سعر جديد", message: "راجع عرض السعر المرسل من مقدم الخدمة.", type: "quotation", quotationId: quotationRef.id, isRead: false, createdAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, quotationId: quotationRef.id }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "ORDER_NOT_FOUND" ? 404 : ["FORBIDDEN", "PROVIDER_NOT_VERIFIED"].includes(code) ? 403 : code === "ORDER_NOT_READY" ? 409 : 500;
    const message = code === "ORDER_NOT_FOUND" ? "الطلب غير موجود." : code === "FORBIDDEN" ? "لا يمكنك إرسال عرض على طلب لا يخص حسابك." : code === "PROVIDER_NOT_VERIFIED" ? "يجب اعتماد مقدم الخدمة قبل إرسال العروض." : code === "ORDER_NOT_READY" ? "حالة الطلب لا تسمح بإرسال عرض سعر." : "تعذر إرسال عرض السعر.";
    return NextResponse.json({ error: message }, { status });
  }
}
