import { NextResponse } from "next/server";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

export async function GET(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "");
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "customer" || profile.data()?.active !== true) return NextResponse.json({ error: "حساب العميل غير نشط." }, { status: 403 });
    const [invoices, entries] = await Promise.all([
      db.collection("invoices").where("customerUid", "==", caller.uid).limit(300).get(),
      db.collection("financialEntries").where("customerUid", "==", caller.uid).limit(300).get(),
    ]);
    return NextResponse.json({
      invoices: invoices.docs.map(d => ({ id: d.id, ...d.data() })),
      entries: entries.docs.map(d => ({ id: d.id, ...d.data() })),
      paymentStatus: "not_connected", demoMode: true,
      notice: "لا توجد بوابة دفع مرتبطة. جميع الفواتير والسجلات المعروضة تجريبية ولا تمثل عمليات سداد فعلية.",
    });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل السجل المالي للعميل." }, { status: 401 });
  }
}
