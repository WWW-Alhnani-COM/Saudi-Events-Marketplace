import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../../../lib/firebase/admin-server";

export async function POST(request: Request, context: { params: Promise<{ notificationId: string }> }) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { notificationId } = await context.params;
    if (!notificationId || notificationId.includes("/")) return NextResponse.json({ error: "معرّف الإشعار غير صالح." }, { status: 400 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const ref = db.doc("notifications/" + notificationId);
    await db.runTransaction(async tx => {
      const snap = await tx.get(ref);
      if (!snap.exists) throw new Error("NOT_FOUND");
      if (snap.data()?.recipientUid !== caller.uid) throw new Error("FORBIDDEN");
      if (snap.data()?.isRead !== true) tx.update(ref, { isRead: true, readAt: FieldValue.serverTimestamp() });
    });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: code === "NOT_FOUND" ? "الإشعار غير موجود." : code === "FORBIDDEN" ? "غير مصرح لك." : "تعذر تحديث الإشعار." }, { status: code === "NOT_FOUND" ? 404 : code === "FORBIDDEN" ? 403 : 500 });
  }
}
