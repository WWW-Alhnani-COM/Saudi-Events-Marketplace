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
    const role = String(profile.data()?.role || "");
    if (!profile.exists || profile.data()?.active !== true || !["customer", "provider", "provider_pending"].includes(role)) return NextResponse.json({ error: "الحساب غير مؤهل لتقديم شكوى." }, { status: 403 });
    const body = await request.json() as { orderId?: string; subject?: string; category?: string; description?: string };
    const orderId = String(body.orderId || "").trim();
    const subject = String(body.subject || "").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "general").trim();
    if (!subject || subject.length > 160 || !description || description.length > 4000 || !["service_quality", "provider_behavior", "customer_behavior", "booking", "payment_demo", "other"].includes(category)) return NextResponse.json({ error: "تحقق من عنوان الشكوى ونوعها وتفاصيلها." }, { status: 400 });
    let providerUid = "";
    if (orderId) {
      if (orderId.includes("/")) return NextResponse.json({ error: "رقم الطلب غير صالح." }, { status: 400 });
      const order = await db.doc("orders/" + orderId).get();
      if (!order.exists) return NextResponse.json({ error: "الطلب المرتبط بالشكوى غير موجود." }, { status: 404 });
      if (![order.data()?.customerUid, order.data()?.providerUid].includes(caller.uid)) return NextResponse.json({ error: "لا يمكنك تقديم شكوى على طلب لا يخص حسابك." }, { status: 403 });
      providerUid = String(order.data()?.providerUid || "");
    }
    const ticketRef = db.collection("supportTickets").doc();
    await ticketRef.create({ ownerUid: caller.uid, ownerRole: role, subject, category: "complaint_" + category, complaintType: category, orderId: orderId || null, providerUid: providerUid || null, description, status: "new", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    try {
      const admins = await db.collection("users").where("role", "in", ["admin", "admin_staff"]).get();
      const batch = db.batch();
      admins.docs.filter(admin => admin.data().active === true).forEach(admin => batch.create(db.collection("notifications").doc(), { recipientUid: admin.id, title: "شكوى جديدة", message: subject, type: "complaint", supportTicketId: ticketRef.id, orderId: orderId || null, isRead: false, createdAt: FieldValue.serverTimestamp() }));
      if (!admins.empty) await batch.commit();
    } catch {
      // The complaint remains saved even if an administrator notification cannot be created.
    }
    return NextResponse.json({ ok: true, ticketId: ticketRef.id }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "تعذر تسجيل الشكوى حالياً." }, { status: 500 });
  }
}
