import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

export async function POST(request: Request, context: { params: Promise<{ conversationId: string }> }) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { conversationId } = await context.params;
    if (!conversationId || conversationId.includes("/")) return NextResponse.json({ error: "رقم المحادثة غير صالح." }, { status: 400 });
    const body = await request.json() as { text?: string };
    const text = String(body.text || "").trim();
    if (!text || text.length > 5000) return NextResponse.json({ error: "اكتب رسالة لا تتجاوز 5000 حرف." }, { status: 400 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.active !== true || !["customer", "provider"].includes(String(profile.data()?.role))) return NextResponse.json({ error: "الحساب غير مؤهل للمراسلة." }, { status: 403 });
    const conversationRef = db.doc("conversations/" + conversationId);
    const messageRef = conversationRef.collection("messages").doc();
    const notificationRef = db.collection("notifications").doc();
    let recipientUid = "";
    await db.runTransaction(async tx => {
      const conversationSnap = await tx.get(conversationRef);
      if (!conversationSnap.exists) throw new Error("CONVERSATION_NOT_FOUND");
      const conversation = conversationSnap.data()!;
      const participants = Array.isArray(conversation.participantUids) ? conversation.participantUids.map(String) : [];
      if (!participants.includes(caller.uid) || participants.length !== 2) throw new Error("FORBIDDEN");
      recipientUid = participants.find(uid => uid !== caller.uid) || "";
      if (!recipientUid) throw new Error("FORBIDDEN");
      const orderSnap = await tx.get(db.doc("orders/" + String(conversation.orderId || "")));
      if (!orderSnap.exists) throw new Error("CONVERSATION_NOT_FOUND");
      const order = orderSnap.data()!;
      const role = String(profile.data()?.role);
      if ((role === "customer" && order.customerUid !== caller.uid) || (role === "provider" && order.providerUid !== caller.uid)) throw new Error("FORBIDDEN");
      if (role === "provider") {
        const providerSnap = await tx.get(db.doc("providers/" + String(order.providerId || "")));
        if (!providerSnap.exists || providerSnap.data()?.ownerUid !== caller.uid || providerSnap.data()?.status !== "approved" || providerSnap.data()?.active !== true || providerSnap.data()?.verificationStatus !== "verified" || providerSnap.data()?.isVerified !== true) throw new Error("PROVIDER_NOT_VERIFIED");
      }
      const preview = text.length > 180 ? text.slice(0, 177) + "..." : text;
      tx.create(messageRef, { senderUid: caller.uid, text, type: "text", attachmentUrl: null, createdAt: FieldValue.serverTimestamp() });
      tx.update(conversationRef, { lastMessage: preview, lastMessageAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(), ["unreadBy." + recipientUid]: FieldValue.increment(1) });
      tx.create(notificationRef, { recipientUid, title: "رسالة جديدة", message: preview, type: "message", conversationId, orderId: String(conversation.orderId || ""), isRead: false, createdAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, messageId: messageRef.id }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "CONVERSATION_NOT_FOUND" ? 404 : ["FORBIDDEN", "PROVIDER_NOT_VERIFIED"].includes(code) ? 403 : 500;
    const message = code === "CONVERSATION_NOT_FOUND" ? "المحادثة غير موجودة." : code === "FORBIDDEN" ? "غير مصرح لك بإرسال رسالة في هذه المحادثة." : code === "PROVIDER_NOT_VERIFIED" ? "لا يمكن لمقدم الخدمة المراسلة قبل اعتماد حسابه." : "تعذر إرسال الرسالة.";
    return NextResponse.json({ error: message }, { status });
  }
}
