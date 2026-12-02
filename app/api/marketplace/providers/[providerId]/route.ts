import { NextResponse } from "next/server";
import { getAdminServices } from "../../../../lib/firebase/admin-server";

export const dynamic = "force-dynamic";

type DocumentData = Record<string, unknown>;

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function publicMedia(value: unknown) {
  if (!value || typeof value !== "object") return [];
  return (Array.isArray(value) ? value : []).slice(0, 8).flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const item = entry as DocumentData;
    const url = text(item.url);
    if (!/^https?:\/\//i.test(url)) return [];
    return [{
      url,
      mediaType: item.mediaType === "video" ? "video" : "image",
      ...(typeof item.durationSeconds === "number" ? { durationSeconds: item.durationSeconds } : {}),
    }];
  });
}

function isoDate(value: unknown): string | undefined {
  if (!value || typeof value !== "object" || !("toDate" in value)) return undefined;
  try {
    const date = (value as { toDate: () => Date }).toDate();
    return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  } catch {
    return undefined;
  }
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ providerId: string }> },
) {
  try {
    const { providerId } = await context.params;
    if (!providerId || providerId.length > 150 || providerId.includes("/")) {
      return NextResponse.json({ error: "معرّف مقدم الخدمة غير صالح." }, { status: 400 });
    }

    const { db } = getAdminServices();
    const profileSnapshot = await db.doc("publicProviderProfiles/" + providerId).get();
    if (!profileSnapshot.exists || profileSnapshot.data()?.isPublic !== true) {
      return NextResponse.json({ error: "الملف التجاري غير متاح للعامة." }, { status: 404 });
    }

    const profile = profileSnapshot.data() as DocumentData;
    const [serviceSnapshot, productSnapshot, reviewSnapshot] = await Promise.all([
      db.collection("services").where("providerId", "==", providerId).get(),
      db.collection("providerProducts").where("providerId", "==", providerId).get(),
      db.collection("reviews").where("providerId", "==", providerId).get(),
    ]);

    const services = serviceSnapshot.docs.flatMap((document) => {
      const item = document.data();
      if (item.status !== "published" || item.active !== true || item.providerPaused === true) return [];
      const media = publicMedia(item.media);
      return [{
        id: document.id,
        title: text(item.title),
        description: text(item.description),
        slug: text(item.slug),
        city: text(item.city),
        pricingOptions: Array.isArray(item.pricingOptions)
          ? item.pricingOptions.slice(0, 20).map((option) => {
              const value = option && typeof option === "object" ? option as DocumentData : {};
              return { price: typeof value.price === "number" ? value.price : undefined, unit: text(value.unit) };
            })
          : [],
        imageUrl: /^https?:\/\//i.test(text(item.imageUrl)) ? text(item.imageUrl) : "",
        media,
      }];
    }).filter((item) => item.title);

    const products = productSnapshot.docs.flatMap((document) => {
      const item = document.data();
      if (item.status !== "published" || item.active !== true || item.providerPaused === true) return [];
      const images = publicMedia(item.images);
      return [{
        id: document.id,
        title: text(item.title),
        description: text(item.description),
        price: typeof item.price === "number" ? item.price : undefined,
        imageUrl: /^https?:\/\//i.test(text(item.imageUrl)) ? text(item.imageUrl) : "",
        images,
      }];
    }).filter((item) => item.title);

    const reviews = reviewSnapshot.docs.flatMap((document) => {
      const item = document.data();
      if (item.status !== "approved") return [];
      return [{
        id: document.id,
        rating: typeof item.rating === "number" ? item.rating : undefined,
        comment: text(item.comment),
        providerReply: text(item.providerReply),
        createdAt: isoDate(item.createdAt),
      }];
    }).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

    const socialLinks = profile.socialLinks && typeof profile.socialLinks === "object" && !Array.isArray(profile.socialLinks)
      ? Object.fromEntries(Object.entries(profile.socialLinks as Record<string, unknown>)
          .filter(([, value]) => typeof value === "string" && /^https?:\/\//i.test(value)))
      : {};

    const publicProfile = {
      providerId,
      isPublic: true,
      businessName: text(profile.businessName),
      description: text(profile.description),
      logoUrl: /^https?:\/\//i.test(text(profile.logoUrl)) ? text(profile.logoUrl) : "",
      city: text(profile.city),
      serviceAreas: Array.isArray(profile.serviceAreas) ? profile.serviceAreas.filter((value): value is string => typeof value === "string").slice(0, 50) : [],
      categories: Array.isArray(profile.categories) ? profile.categories.filter((value): value is string => typeof value === "string").slice(0, 50) : [],
      workingHours: text(profile.workingHours),
      website: /^https?:\/\//i.test(text(profile.website)) ? text(profile.website) : "",
      socialLinks,
      portfolio: (Array.isArray(profile.portfolio) ? profile.portfolio : []).slice(0, 8).flatMap((entry) => {
        if (!entry || typeof entry !== "object") return [];
        const item = entry as DocumentData;
        const imageUrl = text(item.imageUrl);
        if (!/^https?:\\/\\//i.test(imageUrl)) return [];
        return [{
          title: text(item.title),
          imageUrl,
          mediaType: item.mediaType === "video" ? "video" : "image",
          ...(typeof item.durationSeconds === "number" ? { durationSeconds: item.durationSeconds } : {}),
        }];
      }),
    };

    return NextResponse.json(
      { profile: publicProfile, services, products, reviews },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "تعذر تحميل الملف التجاري حالياً." }, { status: 503 });
  }
}
