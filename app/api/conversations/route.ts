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
    if (!profile.exists || profile.data()?.active !== true || !["customer", "provider"].includes(String(profile.data()?.role))) {
      return NextResponse.json({ error: "الحساب غير مؤهل للمراسلة." }, { status: 403 });
    }
    const body = await request.json() as { orderId?: string };
    const orderId = String(body.orderId || "").trim();
    if (!orderId || orderId.includes("/") || orderId.length > 150) return NextResponse.json({ error: "رقم الطلب غير صالح." }, { status: 400 });
    const orderRef = db.doc("orders/" + orderId);
    const conversationRef = db.doc("conversations/" + orderId);
    let created = false;
    await db.runTransaction(async tx => {
      const orderSnap = await tx.get(orderRef);
      if (!orderSnap.exists) throw new Error("ORDER_NOT_FOUND");
      const order = orderSnap.data()!;
      const participants = [String(order.customerUid || ""), String(order.providerUid || "")];
      if (!participants.includes(caller.uid) || participants.some(x => !x)) throw new Error("FORBIDDEN");
      const role = String(profile.data()?.role);
      if ((role === "customer" && order.customerUid !== caller.uid) || (role === "provider" && order.providerUid !== caller.uid)) throw new Error("FORBIDDEN");
      if (role === "provider") {
        const provider = await tx.get(db.doc("providers/" + String(order.providerId || "")));
        if (!provider.exists || provider.data()?.ownerUid !== caller.uid || provider.data()?.status !== "approved" || provider.data()?.active !== true || provider.data()?.verificationStatus !== "verified" || provider.data()?.isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
      }
      const current = await tx.get(conversationRef);
      if (current.exists) {
        if (!Array.isArray(current.data()?.participantUids) || participants.some(uid => !current.data()!.participantUids.includes(uid))) throw new Error("CONVERSATION_MISMATCH");
      } else {
        tx.create(conversationRef, { participantUids: participants, orderId, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(), lastMessage: "", lastMessageAt: null, unreadBy: {} });
        created = true;
      }
    });
    return NextResponse.json({ ok: true, conversationId: orderId, created }, { status: created ? 201 : 200 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "ORDER_NOT_FOUND" ? 404 : ["FORBIDDEN", "PROVIDER_NOT_VERIFIED"].includes(code) ? 403 : code === "CONVERSATION_MISMATCH" ? 409 : 500;
    const message = code === "ORDER_NOT_FOUND" ? "الطلب غير موجود." : code === "FORBIDDEN" ? "لا تملك صلاحية مراسلة أطراف هذا الطلب." : code === "PROVIDER_NOT_VERIFIED" ? "يجب اعتماد مقدم الخدمة قبل المراسلة." : code === "CONVERSATION_MISMATCH" ? "بيانات المحادثة لا تطابق أطراف الطلب." : "تعذر فتح المحادثة.";
    return NextResponse.json({ error: message }, { status });
  }
}
