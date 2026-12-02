import { NextResponse } from "next/server";
import { getAdminServices } from "../../../lib/firebase/admin-server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "").trim();
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول لعرض التحليلات." }, { status: 401 });

    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) {
      return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    }

    const providers = await db.collection("providers").where("ownerUid", "==", caller.uid).get();
    const provider = providers.docs.find((item) => item.data().status === "approved" && item.data().active === true);
    if (!provider) return NextResponse.json({ error: "لا يوجد ملف مقدم خدمة معتمد مرتبط بهذا الحساب." }, { status: 404 });

    const orders = await db.collection("orders").where("providerId", "==", provider.id).get();
    const rows = orders.docs.map((item) => {
      const data = item.data();
      const createdAt = data.createdAt && typeof data.createdAt.toDate === "function"
        ? data.createdAt.toDate().toISOString()
        : null;
      return {
        id: item.id,
        status: typeof data.status === "string" ? data.status : "new",
        eventType: typeof data.eventType === "string" ? data.eventType : "غير محدد",
        createdAt,
        total: Number(data.total || 0),
        estimatedTotal: Number(data.estimatedTotal || 0),
      };
    });

    return NextResponse.json({ providerId: provider.id, orders: rows });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message.toLowerCase().includes("token") ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "تعذر تحميل تحليلات النشاط حالياً." }, { status });
  }
}
