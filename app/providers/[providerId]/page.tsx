"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { collection, getDocs, query, where, doc, getDoc, orderBy } from "firebase/firestore";
import { firestore } from "../../lib/firebase/client";

type PortfolioItem = { title: string; imageUrl: string; mediaType?: "image" | "video"; durationSeconds?: number };
type PublicProfile = {
  providerId: string; isPublic: boolean; businessName: string; description?: string; logoUrl?: string;
  city?: string; serviceAreas?: string[]; categories?: string[]; workingHours?: string;
  website?: string; socialLinks?: Record<string, string>; portfolio?: PortfolioItem[];
};
type PublicMedia = { url: string; storagePath?: string; fileId?: string; mediaType?: "image" | "video"; durationSeconds?: number };
type PublicItem = {
  id: string; title: string; description?: string; slug?: string; city?: string; price?: number;
  pricingOptions?: { price?: number; unit?: string }[]; imageUrl?: string; images?: PublicMedia[];
  media?: PublicMedia[];
};
type PublicReview = {
  id: string; rating?: number; comment?: string; providerReply?: string;
  createdAt?: { toDate?: () => Date };
};

export default function PublicProviderProfilePage() {
  const params = useParams<{ providerId: string }>();
  const providerId = String(params.providerId || "");
  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [services, setServices] = useState<PublicItem[]>([]);
  const [products, setProducts] = useState<PublicItem[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    async function load() {
      if (!firestore || !providerId) {
        setLoading(false);
        setError("تعذر تحديد ملف مقدم الخدمة.");
        return;
      }
      try {
        const snap = await getDoc(doc(firestore, "publicProviderProfiles", providerId));
        if (!snap.exists() || snap.data().isPublic !== true) {
          if (alive) { setProfile(null); setLoading(false); }
          return;
        }
        const data = { providerId: snap.id, ...snap.data() } as PublicProfile;
        const [serviceSnap, productSnap, reviewSnap] = await Promise.all([
          getDocs(query(collection(firestore, "services"), where("providerId", "==", providerId), where("status", "==", "published"), where("active", "==", true))),
          getDocs(query(collection(firestore, "providerProducts"), where("providerId", "==", providerId), where("status", "==", "published"), where("active", "==", true))),
          getDocs(query(collection(firestore, "reviews"), where("providerId", "==", providerId), where("status", "==", "approved"), orderBy("createdAt", "desc"))),
        ]);
        if (!alive) return;
        setProfile(data);
        setServices(serviceSnap.docs.map(item => ({ id: item.id, ...item.data() } as PublicItem)).filter(item => item.title));
        setProducts(productSnap.docs.map(item => ({ id: item.id, ...item.data() } as PublicItem)).filter(item => item.title));
        setReviews(reviewSnap.docs.map(item => ({ id: item.id, ...item.data() } as PublicReview)));
      } catch (cause) {
        if (alive) setError(cause instanceof Error ? cause.message : "تعذر تحميل الملف العام.");
      } finally {
        if (alive) setLoading(false);
      }
    }
    void load();
    return () => { alive = false; };
  }, [providerId]);

  const average = useMemo(() => reviews.length
    ? reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length
    : 0, [reviews]);
  const money = (value: number) => new Intl.NumberFormat("ar-SA", { style: "currency", currency: "SAR", maximumFractionDigits: 0 }).format(value);
  const socialLinks = Object.entries(profile?.socialLinks || {}).filter(([, url]) => typeof url === "string" && /^https?:\/\//.test(url));

  if (loading) return <main className="public-provider-page" dir="rtl"><p>جارٍ تحميل الملف التجاري...</p></main>;
  if (error) return <main className="public-provider-page" dir="rtl"><p role="alert">تعذر تحميل الملف التجاري: {error}</p><Link href="/explore?view=providers">استكشاف مقدمي الخدمات</Link></main>;
  if (!profile) return <main className="public-provider-page" dir="rtl"><h1>الملف التجاري غير متاح</h1><p>قد يكون مقدم الخدمة لم ينشر ملفه العام بعد.</p><Link href="/explore?view=providers">استكشاف مقدمي الخدمات</Link></main>;

  return (
    <main className="public-provider-page" dir="rtl">
      <nav className="public-provider-breadcrumb"><Link href="/">الرئيسية</Link><span>/</span><Link href="/explore?view=providers">مقدمو الخدمات</Link><span>/</span><span>{profile.businessName}</span></nav>
      <header className="public-provider-hero public-provider-hero-rich">
        <div className="public-provider-brand">
          {profile.logoUrl ? <img src={profile.logoUrl} alt={profile.businessName} /> : <span>{profile.businessName?.slice(0, 1) || "م"}</span>}
          <div><small>الملف التجاري لمقدم الخدمة</small><h1>{profile.businessName}</h1><p>{[profile.city, ...(profile.serviceAreas || [])].filter(Boolean).filter((value, index, all) => all.indexOf(value) === index).join(" · ")}</p></div>
        </div>
        <div className="public-provider-hero-stats">
          <span><strong>{services.length}</strong> خدمة</span>
          <span><strong>{products.length}</strong> منتج</span>
          <span><strong>{average.toFixed(1)}</strong> ★ ({reviews.length} تقييم)</span>
        </div>
        {profile.website && <a href={profile.website} target="_blank" rel="noreferrer">الموقع الإلكتروني ↗</a>}
      </header>

      {profile.description && <section className="public-provider-section"><h2>نبذة عن النشاط</h2><p>{profile.description}</p></section>}
      {!!profile.categories?.length && <section className="public-provider-section"><h2>التخصصات والأقسام</h2><div className="public-provider-tags">{profile.categories.map(item => <span key={item}>{item}</span>)}</div></section>}
      {!!profile.workingHours && <section className="public-provider-section"><h2>ساعات العمل</h2><p>{profile.workingHours}</p></section>}
      {!!socialLinks.length && <section className="public-provider-section"><h2>حسابات التواصل</h2><div className="public-provider-social">{socialLinks.map(([name, url]) => <a key={name} href={url} target="_blank" rel="noreferrer">{name}</a>)}</div></section>}

      {!!profile.portfolio?.length && <section className="public-provider-section"><div className="public-provider-section-heading"><h2>معرض الأعمال</h2><span>{profile.portfolio.length} عناصر</span></div><div className="public-provider-portfolio">{profile.portfolio.map((item, index) => <article key={item.imageUrl || index}>{item.mediaType === "video" ? <video src={item.imageUrl} controls preload="metadata"/> : <img src={item.imageUrl} alt={item.title || "عمل من المعرض"} loading="lazy"/>}<p>{item.title}</p></article>)}</div></section>}

      <section className="public-provider-section">
        <div className="public-provider-section-heading"><h2>الخدمات المنشورة</h2><span>{services.length} خدمة</span></div>
        {services.length ? <div className="public-provider-grid">{services.map(item => {
          const media = item.media || [];
          const image = media.find(entry => entry.mediaType !== "video")?.url || item.imageUrl;
          const video = media.find(entry => entry.mediaType === "video")?.url;
          return <article className="public-provider-item-card" key={item.id}>
            {image ? <img src={image} alt={item.title} loading="lazy"/> : video ? <video src={video} controls preload="metadata"/> : <div className="public-provider-item-placeholder">خدمة</div>}
            <div><h3>{item.title}</h3><p>{item.description || item.city || ""}</p><strong>{item.pricingOptions?.[0]?.price ? money(Number(item.pricingOptions[0].price)) : "اطلب عرض سعر"}</strong>{item.slug && <Link href={"/services/" + item.slug}>عرض تفاصيل الخدمة ←</Link>}</div>
          </article>;
        })}</div> : <p>لا توجد خدمات منشورة حالياً.</p>}
      </section>

      <section className="public-provider-section">
        <div className="public-provider-section-heading"><h2>المنتجات</h2><span>{products.length} منتج</span></div>
        {products.length ? <div className="public-provider-grid">{products.map(item => <article className="public-provider-item-card" key={item.id}>
          {item.imageUrl ? <img src={item.imageUrl} alt={item.title} loading="lazy"/> : item.images?.[0]?.url ? <img src={item.images[0].url} alt={item.title} loading="lazy"/> : <div className="public-provider-item-placeholder">منتج</div>}
          <div><h3>{item.title}</h3><p>{item.description || ""}</p>{typeof item.price === "number" && <strong>{money(item.price)}</strong>}</div>
        </article>)}</div> : <p>لا توجد منتجات منشورة حالياً.</p>}
      </section>

      <section className="public-provider-section">
        <div className="public-provider-section-heading"><h2>التقييمات وآراء العملاء</h2><span>{reviews.length} مراجعة</span></div>
        {reviews.length ? <><div className="public-provider-rating-summary"><strong>{average.toFixed(1)} / 5</strong><span>★</span><small>بناءً على {reviews.length} تقييماً منشوراً</small></div><div className="public-provider-reviews">{reviews.map(review => <article key={review.id}>
          <div className="public-provider-review-rating">{"★".repeat(Math.max(0, Math.min(5, Number(review.rating || 0))))}<span>{"☆".repeat(Math.max(0, 5 - Math.min(5, Number(review.rating || 0))))}</span></div>
          <p>{review.comment || "لم يضف العميل تعليقاً."}</p>
          {review.providerReply && <blockquote><strong>رد مقدم الخدمة</strong><p>{review.providerReply}</p></blockquote>}
          <small>{review.createdAt?.toDate?.().toLocaleDateString("ar-SA") || ""}</small>
        </article>)}</div></> : <p>لا توجد تقييمات منشورة لهذا النشاط حتى الآن.</p>}
      </section>
      <footer className="public-provider-footer">تُعرض هنا المعلومات والتقييمات التي تم اعتمادها واختيار مقدم الخدمة نشرها فقط.</footer>
    </main>
  );
}
