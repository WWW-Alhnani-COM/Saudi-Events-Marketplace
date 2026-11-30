import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../lib/firebase/admin-server";

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول بحساب العميل." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "customer" || profile.data()?.active !== true) return NextResponse.json({ error: "يجب استخدام حساب عميل نشط." }, { status: 403 });
    const body = await request.json() as { orderId?: string; rating?: number; comment?: string };
    const orderId = String(body.orderId || "").trim();
    const rating = Number(body.rating);
    const comment = String(body.comment || "").trim();
    if (!orderId || orderId.includes("/") || !Number.isInteger(rating) || rating < 1 || rating > 5 || comment.length > 2000) return NextResponse.json({ error: "بيانات التقييم غير صالحة." }, { status: 400 });
    const priorReviews = await db.collection("reviews").where("orderId", "==", orderId).limit(1).get();
    if (!priorReviews.empty) throw new Error("REVIEW_EXISTS");
    const orderRef = db.doc("orders/" + orderId);
    const reviewRef = db.doc("reviews/" + orderId);
    await db.runTransaction(async tx => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("ORDER_NOT_FOUND");
      const order = orderSnap.data()!;
      if (order.customerUid !== caller.uid) throw new Error("FORBIDDEN");
      if (order.status !== "completed") throw new Error("ORDER_NOT_COMPLETED");
      const existing = await tx.get(reviewRef);
      if (existing.exists) throw new Error("REVIEW_EXISTS");
      tx.create(reviewRef, { customerUid: caller.uid, providerId: String(order.providerId || ""), providerUid: String(order.providerUid || ""), serviceId: String(order.items?.[0]?.serviceId || order.serviceId || ""), orderId, rating, comment, status: "pending", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
      const noticeRef = db.collection("notifications").doc();
      tx.create(noticeRef, { recipientUid: String(order.providerUid || ""), title: "تقييم جديد قيد المراجعة", message: "أرسل العميل تقييماً بعد إتمام الطلب.", type: "review_submitted", orderId, isRead: false, createdAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, status: "pending" }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "ORDER_NOT_FOUND" ? 404 : code === "FORBIDDEN" ? 403 : ["ORDER_NOT_COMPLETED", "REVIEW_EXISTS"].includes(code) ? 409 : 500;
    const message = code === "ORDER_NOT_FOUND" ? "الطلب غير موجود." : code === "FORBIDDEN" ? "لا يمكنك تقييم طلب لا يخص حسابك." : code === "ORDER_NOT_COMPLETED" ? "يمكن التقييم بعد إتمام الطلب فقط." : code === "REVIEW_EXISTS" ? "سبق إرسال تقييم لهذا الطلب." : "تعذر إرسال التقييم.";
    return NextResponse.json({ error: message }, { status });
  }
}
