import { NextResponse } from "next/server";
import { getAdminServices } from "../../../lib/firebase/admin-server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { db } = getAdminServices();
    const snapshot = await db.collection("publicProviderProfiles")
      .where("isPublic", "==", true)
      .get();
    const providers = snapshot.docs.map(document => {
      const data = document.data();
      return {
        id: document.id,
        ownerUid: String(data.ownerUid || ""),
        providerId: String(data.providerId || document.id),
        isPublic: data.isPublic === true,
        businessName: String(data.businessName || ""),
        description: String(data.description || ""),
        logoUrl: String(data.logoUrl || ""),
        city: String(data.city || ""),
        serviceAreas: Array.isArray(data.serviceAreas) ? data.serviceAreas.filter((value): value is string => typeof value === "string") : [],
        categories: Array.isArray(data.categories) ? data.categories.filter((value): value is string => typeof value === "string") : [],
        workingHours: String(data.workingHours || ""),
        website: String(data.website || ""),
        socialLinks: data.socialLinks && typeof data.socialLinks === "object" && !Array.isArray(data.socialLinks) ? data.socialLinks : {},
        portfolio: Array.isArray(data.portfolio) ? data.portfolio.slice(0, 8) : [],
      };
    }).filter(provider => provider.providerId && provider.businessName);
    return NextResponse.json({ providers }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "تعذر تحميل مقدمي الخدمات حالياً." }, { status: 503 });
  }
}
