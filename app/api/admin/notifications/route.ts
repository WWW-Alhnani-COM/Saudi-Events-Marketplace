import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { requireAdmin } from "../../../lib/firebase/admin-server";

export async function POST(request: Request) {
  try {
    const { db } = await requireAdmin(request);
    const body = await request.json() as { title?: string; message?: string; recipientUid?: string; all?: boolean };
    const title = String(body.title || "").trim();
    const message = String(body.message || "").trim();
    if (!title || title.length > 160 || !message || message.length > 2000) return NextResponse.json({ error: "عنوان الإشعار ونصه مطلوبان وبحدود الطول المسموح." }, { status: 400 });
    let targets: string[] = [];
    let capped = false;
    if (body.all === true) {
      const users = await db.collection("users").orderBy("__name__").limit(301).get();
      capped = users.size > 300;
      targets = users.docs.slice(0, 300).map(user => user.id);
    } else {
      const uid = String(body.recipientUid || "").trim();
      if (!uid || uid.includes("/")) return NextResponse.json({ error: "أدخل معرّف مستلم صحيحاً أو اختر الإرسال للجميع." }, { status: 400 });
      const user = await db.doc("users/" + uid).get();
      if (!user.exists) return NextResponse.json({ error: "الحساب المستهدف غير موجود." }, { status: 404 });
      targets = [uid];
    }
    if (!targets.length) return NextResponse.json({ error: "لا توجد حسابات مستهدفة." }, { status: 404 });
    for (let offset = 0; offset < targets.length; offset += 450) {
      const batch = db.batch();
      targets.slice(offset, offset + 450).forEach(uid => batch.create(db.collection("notifications").doc(), { recipientUid: uid, title, message, isRead: false, type: "admin", createdAt: FieldValue.serverTimestamp() }));
      await batch.commit();
    }
    return NextResponse.json({ ok: true, count: targets.length, capped });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    const status = code === "AUTH_REQUIRED" ? 401 : code === "ADMIN_REQUIRED" ? 403 : 500;
    return NextResponse.json({ error: status === 403 ? "غير مصرح لك بإرسال الإشعارات." : "تعذر إرسال الإشعارات." }, { status });
  }
}
