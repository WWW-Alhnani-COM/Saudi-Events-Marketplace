import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../lib/firebase/admin-server";

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) return NextResponse.json({ error: "يلزم حساب مقدم خدمة نشط." }, { status: 403 });
    const body = await request.json() as { orderId?: string; total?: number; discount?: number; items?: Array<{ label?: string; description?: string; quantity?: number; unitPrice?: number }>; notes?: string; validUntil?: string | null };
    const orderId = String(body.orderId || "").trim();
    const notes = String(body.notes || "").trim();
    const rawItems = Array.isArray(body.items) ? body.items : [];
    const items = rawItems.map(item => {
      const quantity = Number(item.quantity);
      const unitPrice = Math.round(Number(item.unitPrice) * 100) / 100;
      return { label: String(item.label || "").trim(), description: String(item.description || "").trim(), quantity, unitPrice, total: Math.round(quantity * unitPrice * 100) / 100 };
    });
    const subtotal = items.length ? Math.round(items.reduce((sum, item) => sum + item.total, 0) * 100) / 100 : Math.round(Number(body.total) * 100) / 100;
    const discount = Math.round(Number(body.discount || 0) * 100) / 100;
    const total = Math.round((subtotal - discount) * 100) / 100;
    const validUntil = body.validUntil ? new Date(/^\\d{4}-\\d{2}-\\d{2}$/.test(body.validUntil) ? body.validUntil + "T23:59:59.999Z" : body.validUntil) : null;
    if (!orderId || orderId.includes("/") || notes.length > 2000 || !Number.isFinite(subtotal) || subtotal <= 0 || subtotal > 1000000000 || !Number.isFinite(discount) || discount < 0 || discount > subtotal || total <= 0 || items.length > 30 || items.some(item => !item.label || item.label.length > 160 || item.description.length > 500 || !Number.isFinite(item.quantity) || item.quantity <= 0 || item.quantity > 10000 || !Number.isFinite(item.unitPrice) || item.unitPrice < 0) || (validUntil && (Number.isNaN(validUntil.getTime()) || validUntil.getTime() <= Date.now()))) return NextResponse.json({ error: "تحقق من بنود العرض والكميات والأسعار والخصم وصلاحية العرض." }, { status: 400 });
    const quotationItems = items.length ? items : [{ label: "عرض سعر إجمالي", description: "", quantity: 1, unitPrice: total, total }];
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
      tx.create(quotationRef, { orderId, customerUid: String(order.customerUid), providerId: String(order.providerId), providerUid: caller.uid, items: quotationItems, subtotal, discount, total, notes, validUntil, status: "sent", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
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
