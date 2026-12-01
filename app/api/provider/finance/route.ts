import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getAdminServices } from "../../../lib/firebase/admin-server";

export async function GET(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    const providerSnapshot = await db.collection("providers").where("ownerUid", "==", caller.uid).limit(1).get();
    const provider = providerSnapshot.docs[0]?.data();
    if (!provider || provider.status !== "approved" || provider.active !== true || provider.verificationStatus !== "verified" || provider.isVerified !== true) return NextResponse.json({ error: "يجب أن يكون حساب مقدم الخدمة معتمداً وموثقاً لعرض المستحقات التجريبية." }, { status: 403 });
    const [entries, payouts] = await Promise.all([
      db.collection("financialEntries").where("providerUid", "==", caller.uid).get(),
      db.collection("payoutRequests").where("providerUid", "==", caller.uid).get(),
    ]);
    const rows: Array<Record<string, unknown> & { id: string }> = entries.docs.map(d => ({ id: d.id, ...d.data() }));
    const requests: Array<Record<string, unknown> & { id: string }> = payouts.docs.map(d => ({ id: d.id, ...d.data() }));
    const earned = rows.reduce((sum, row) => sum + Number(row.providerNetAmount || 0), 0);
    const reserved = requests.filter(r => ["pending_demo", "approved_demo"].includes(String(r.status))).reduce((sum, row) => sum + Number(row.amount || 0), 0);
    return NextResponse.json({ entries: rows, payouts: requests, earned, reserved, available: Math.max(0, Math.round((earned - reserved) * 100) / 100), demoMode: true });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل السجل المالي." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    const providerSnapshot = await db.collection("providers").where("ownerUid", "==", caller.uid).limit(1).get();
    const provider = providerSnapshot.docs[0]?.data();
    if (!provider || provider.status !== "approved" || provider.active !== true || provider.verificationStatus !== "verified" || provider.isVerified !== true) {
      return NextResponse.json({ error: "يجب أن يكون حساب مقدم الخدمة معتمداً ونشطاً وموثقاً لطلب المستحقات." }, { status: 403 });
    }
    const body = await request.json() as { amount?: number; note?: string };
    const amount = Math.round(Number(body.amount) * 100) / 100;
    const note = String(body.note || "").trim();
    if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) return NextResponse.json({ error: "أدخل مبلغاً صالحاً لطلب السحب." }, { status: 400 });
    if (note.length > 1000) return NextResponse.json({ error: "الملاحظات أطول من الحد المسموح." }, { status: 400 });
    const entryQuery = db.collection("financialEntries").where("providerUid", "==", caller.uid);
    const payoutQuery = db.collection("payoutRequests").where("providerUid", "==", caller.uid);
    const payoutRef = db.collection("payoutRequests").doc();
    const auditRef = db.collection("financeAuditLogs").doc();
    await db.runTransaction(async tx => {
      const [entries, payouts] = await Promise.all([tx.get(entryQuery), tx.get(payoutQuery)]);
      const earned = entries.docs.reduce((sum, d) => sum + Number(d.data().providerNetAmount || 0), 0);
      const reserved = payouts.docs.filter(d => ["pending_demo", "approved_demo"].includes(String(d.data().status))).reduce((sum, d) => sum + Number(d.data().amount || 0), 0);
      const available = Math.round((earned - reserved) * 100) / 100;
      if (amount > available || available <= 0) throw new Error("INSUFFICIENT_BALANCE");
      tx.create(payoutRef, {
        providerUid: caller.uid, providerName: String(provider.businessName || provider.displayName || profile.data()?.displayName || caller.name || ""), amount, currency: "SAR", note,
        status: "pending_demo", createdAt: FieldValue.serverTimestamp(),
        demoMode: true, transferStatus: "not_connected",
        notice: "طلب سحب تجريبي للمراجعة فقط؛ لا يتم تحويل أموال حقيقية.",
      });
      tx.create(auditRef, {
        actorUid: caller.uid, action: "finance.payout_requested", entity: "payoutRequests",
        entityId: payoutRef.id, details: { amount }, createdAt: FieldValue.serverTimestamp(), demoMode: true,
      });
    });
    return NextResponse.json({ ok: true, payoutId: payoutRef.id, status: "pending_demo" }, { status: 201 });
  } catch (error) {
    const code = error instanceof Error ? error.message : "";
    return NextResponse.json({ error: code === "INSUFFICIENT_BALANCE" ? "المبلغ يتجاوز الرصيد التجريبي المتاح." : "تعذر إنشاء طلب السحب التجريبي." }, { status: code === "INSUFFICIENT_BALANCE" ? 409 : code.includes("not configured") ? 503 : code.toLowerCase().includes("token") ? 401 : 500 });
  }
}
