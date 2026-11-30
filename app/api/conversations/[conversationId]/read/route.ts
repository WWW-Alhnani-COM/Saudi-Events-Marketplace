import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

export async function POST(request: Request, context: { params: Promise<{ conversationId: string }> }) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { conversationId } = await context.params;
    if (!conversationId || conversationId.includes("/")) return NextResponse.json({ error: "رقم المحادثة غير صالح." }, { status: 400 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const ref = db.doc("conversations/" + conversationId);
    await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("NOT_FOUND");
      const participants = Array.isArray(snap.data()?.participantUids) ? snap.data()!.participantUids as string[] : [];
      if (!participants.includes(caller.uid)) throw new Error("FORBIDDEN");
      tx.update(ref, { ["unreadBy." + caller.uid]: 0, ["lastReadAt." + caller.uid]: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: code === "NOT_FOUND" ? "المحادثة غير موجودة." : code === "FORBIDDEN" ? "غير مصرح لك." : "تعذر تحديث حالة القراءة." }, { status: code === "NOT_FOUND" ? 404 : code === "FORBIDDEN" ? 403 : 500 });
  }
}
