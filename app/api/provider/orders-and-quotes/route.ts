import { NextResponse } from "next/server";
import { getAdminServices } from "../../../lib/firebase/admin-server";

function serialize(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (value && typeof value === "object" && "toDate" in value && typeof (value as { toDate?: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate().toISOString();
  }
  if (Array.isArray(value)) return value.map(serialize);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, serialize(item)]));
  }
  return value;
}

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const token = (request.headers.get("authorization") || "").replace(/^Bearer /, "").trim();
    if (!token) return NextResponse.json({ error: "يلزم تسجيل الدخول." }, { status: 401 });
    const { auth, db } = getAdminServices();
    const caller = await auth.verifyIdToken(token);
    const profile = await db.doc("users/" + caller.uid).get();
    if (!profile.exists || profile.data()?.role !== "provider" || profile.data()?.active !== true) {
      return NextResponse.json({ error: "الحساب غير نشط أو ليس حساب مقدم خدمة." }, { status: 403 });
    }

    const providers = await db.collection("providers").where("ownerUid", "==", caller.uid).get();
    const provider = providers.docs.find(item => item.data().status === "approved" && item.data().active === true);
    if (!provider) return NextResponse.json({ error: "لا يوجد ملف مقدم خدمة معتمد مرتبط بهذا الحساب." }, { status: 404 });

    const [orders, quotations] = await Promise.all([
      db.collection("orders").where("providerId", "==", provider.id).get(),
      db.collection("quotations").where("providerUid", "==", caller.uid).get(),
    ]);
    const orderRows = orders.docs.map(item => {
      const data = serialize(item.data()) as Record<string, unknown>;
      return { id: item.id, ...data };
    });
    const quoteRows = quotations.docs.map(item => {
      const data = serialize(item.data()) as Record<string, unknown>;
      return { id: item.id, ...data };
    });
    const newestFirst = (left: Record<string, unknown>, right: Record<string, unknown>) =>
      new Date(String(right.createdAt || 0)).getTime() - new Date(String(left.createdAt || 0)).getTime();
    orderRows.sort(newestFirst);
    quoteRows.sort(newestFirst);
    return NextResponse.json({
      providerId: provider.id,
      verified: provider.data().verificationStatus === "verified" && provider.data().isVerified === true,
      orders: orderRows,
      quotations: quoteRows,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    const status = message.toLowerCase().includes("token") ? 401 : 500;
    return NextResponse.json({ error: status === 401 ? "انتهت جلسة الدخول. سجّل الدخول مجدداً." : "تعذر تحميل الطلبات وعروض الأسعار حالياً." }, { status });
  }
}
