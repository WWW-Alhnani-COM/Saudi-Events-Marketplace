import { NextResponse } from "next/server";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const snapshot = await db.collection("services")
      .where("status", "==", "published")
      .where("active", "==", true)
      .get();
    const services = snapshot.docs
      .filter(document => document.data().providerPaused !== true)
      .map(document => ({ id: document.id, ...document.data() }));
    return NextResponse.json({ services }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل الخدمات المنشورة حالياً." }, { status: 503 });
  }
}
