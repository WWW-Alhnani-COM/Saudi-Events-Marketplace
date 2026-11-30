import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireAdmin } from "../../../../lib/firebase/admin-server";

const transitions: Record<string, string[]> = {
  new: ["in_progress", "closed"],
  in_progress: ["resolved", "closed"],
  resolved: ["in_progress", "closed"],
  closed: [],
};

export async function PATCH(request: Request, context: { params: Promise<{ ticketId: string }> }) {
  try {
    const { db, caller } = await requireAdmin(request);
    const { ticketId } = await context.params;
    if (!ticketId || ticketId.includes("/")) return NextResponse.json({ error: "معرّف البلاغ غير صالح." }, { status: 400 });
    const body = await request.json() as { status?: string; internalNote?: string };
    const nextStatus = String(body.status || "");
    const internalNote = String(body.internalNote || "").trim();
    if (!Object.prototype.hasOwnProperty.call(transitions, nextStatus) || internalNote.length > 2000) {
      return NextResponse.json({ error: "حالة البلاغ أو الملاحظة غير صالحة." }, { status: 400 });
    }
    const ticketRef = db.doc("supportTickets/" + ticketId);
    const eventRef = db.collection("supportTicketEvents").doc();
    const noticeRef = db.collection("notifications").doc();
    await db.runTransaction(async tx => {
      const ticketSnap = await tx.get(ticketRef);
      if (!ticketSnap.exists) throw new Error("TICKET_NOT_FOUND");
      const ticket = ticketSnap.data()!;
      const previousStatus = String(ticket.status || "new");
      if (previousStatus === nextStatus) throw new Error("STATUS_UNCHANGED");
      if (!transitions[previousStatus]?.includes(nextStatus)) throw new Error("INVALID_TRANSITION");
      const update: Record<string, unknown> = { status: nextStatus, updatedAt: FieldValue.serverTimestamp(), lastStatusChangedBy: caller.uid };
      tx.update(ticketRef, update);
      tx.create(eventRef, { ticketId, actorUid: caller.uid, actorRole: "admin", type: "status_changed", fromStatus: previousStatus, toStatus: nextStatus, internalNote: internalNote || null, createdAt: FieldValue.serverTimestamp() });
      tx.create(noticeRef, { recipientUid: String(ticket.ownerUid), title: "تحديث شكواك", message: "تم تحديث حالة البلاغ إلى: " + nextStatus, type: "complaint_status", supportTicketId: ticketId, isRead: false, createdAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, status: nextStatus });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code === "TICKET_NOT_FOUND" ? 404 : ["STATUS_UNCHANGED", "INVALID_TRANSITION"].includes(code) ? 409 : 500;
    const message = code === "TICKET_NOT_FOUND" ? "البلاغ غير موجود." : code === "STATUS_UNCHANGED" ? "البلاغ بالفعل في هذه الحالة." : code === "INVALID_TRANSITION" ? "لا يسمح بالانتقال من الحالة الحالية إلى الحالة المطلوبة." : status === 403 ? "غير مصرح لك بإدارة البلاغات." : "تعذر تحديث البلاغ.";
    return NextResponse.json({ error: message }, { status });
  }
}

export async function POST(request: Request, context: { params: Promise<{ ticketId: string }> }) {
  try {
    const { db, caller } = await requireAdmin(request);
    const { ticketId } = await context.params;
    if (!ticketId || ticketId.includes("/")) return NextResponse.json({ error: "معرّف البلاغ غير صالح." }, { status: 400 });
    const body = await request.json() as { text?: string };
    const text = String(body.text || "").trim();
    if (!text || text.length > 3000) return NextResponse.json({ error: "اكتب رداً من 1 إلى 3000 حرف." }, { status: 400 });
    const ticketRef = db.doc("supportTickets/" + ticketId);
    const replyRef = ticketRef.collection("replies").doc();
    const eventRef = db.collection("supportTicketEvents").doc();
    const noticeRef = db.collection("notifications").doc();
    await db.runTransaction(async tx => {
      const ticketSnap = await tx.get(ticketRef);
      if (!ticketSnap.exists) throw new Error("TICKET_NOT_FOUND");
      const ticket = ticketSnap.data()!;
      if (ticket.status === "closed") throw new Error("TICKET_CLOSED");
      const nextStatus = ticket.status === "new" ? "in_progress" : String(ticket.status || "in_progress");
      tx.create(replyRef, { ticketId, senderUid: caller.uid, senderRole: "admin", text, createdAt: FieldValue.serverTimestamp() });
      tx.update(ticketRef, { status: nextStatus, lastReplyAt: FieldValue.serverTimestamp(), lastReplyPreview: text.slice(0, 180), updatedAt: FieldValue.serverTimestamp() });
      tx.create(eventRef, { ticketId, actorUid: caller.uid, actorRole: "admin", type: "reply_added", replyId: replyRef.id, createdAt: FieldValue.serverTimestamp() });
      if (ticket.status === "new") {
        const statusEventRef = db.collection("supportTicketEvents").doc();
        tx.create(statusEventRef, { ticketId, actorUid: caller.uid, actorRole: "admin", type: "status_changed", fromStatus: "new", toStatus: "in_progress", reason: "first_admin_reply", createdAt: FieldValue.serverTimestamp() });
      }
      tx.create(noticeRef, { recipientUid: String(ticket.ownerUid), title: "رد جديد من فريق الدعم", message: text.slice(0, 180), type: "complaint_reply", supportTicketId: ticketId, isRead: false, createdAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true, replyId: replyRef.id }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : code === "TICKET_NOT_FOUND" ? 404 : code === "TICKET_CLOSED" ? 409 : 500;
    const message = code === "TICKET_NOT_FOUND" ? "البلاغ غير موجود." : code === "TICKET_CLOSED" ? "لا يمكن الرد على بلاغ مغلق." : status === 403 ? "غير مصرح لك بإدارة البلاغات." : "تعذر إرسال الرد.";
    return NextResponse.json({ error: message }, { status });
  }
}
