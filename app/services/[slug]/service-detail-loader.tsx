"use client";

import { useEffect, useState } from "react";
import type { MarketplaceService } from "../../lib/demo-services";
import { getPublishedServices } from "../../lib/firebase/marketplace";
import { ServiceDetailClient } from "./service-detail-client";

type LiveService = MarketplaceService & { id: string; providerId: string };

export function ServiceDetailLoader({ slug }: { slug: string }) {
  const [service, setService] = useState<LiveService | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getPublishedServices().then((rows) => {
      if (!active) return;
      const row = rows.find((item) => String(item.slug ?? item.id) === slug);
      if (!row) {
        setService(null);
        setLoading(false);
        return;
      }
      const pricing = Array.isArray(row.pricingOptions) ? row.pricingOptions : [];
      setService({
        id: String(row.id),
        slug: String(row.slug ?? row.id),
        title: String(row.title ?? ""),
        category: String(row.category ?? row.categoryId ?? ""),
        provider: String(row.providerName ?? "مقدم خدمة معتمد"),
        providerId: String(row.providerId ?? ""),
        city: String(row.city ?? ""),
        rating: Number(row.rating ?? 0),
        reviews: Number(row.reviews ?? 0),
        startingPrice: Number(pricing[0]?.price ?? 0),
        priceUnit: String(pricing[0]?.unit ?? "طلب"),
        description: String(row.description ?? ""),
        icon: "✦",
        accent: "sand",
        tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
        pricing: pricing.map((item: { label?: string; unit?: string; price?: number }, index: number) => ({
          id: String(index),
          label: String(item.label ?? "سعر"),
          unit: String(item.unit ?? "طلب"),
          price: Number(item.price ?? 0),
          note: "",
        })),
      });
      setLoading(false);
    }).catch((cause: unknown) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : "تعذر تحميل تفاصيل الخدمة.");
      setLoading(false);
    });
    return () => { active = false; };
  }, [slug]);

  if (loading) return <main className="detail-page" dir="rtl"><p>جارٍ تحميل تفاصيل الخدمة...</p></main>;
  if (error) return <main className="detail-page" dir="rtl"><p role="alert">{error}</p></main>;
  if (!service) return <main className="detail-page" dir="rtl"><p>الخدمة غير موجودة أو لم تعد منشورة.</p></main>;
  return <ServiceDetailClient service={service} />;
}
