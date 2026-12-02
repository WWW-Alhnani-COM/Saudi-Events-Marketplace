"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs, onSnapshot, query as firestoreQuery, where } from "firebase/firestore";
import Link from "next/link";
import { categories, cities, formatPrice, type MarketplaceService } from "../lib/demo-services";
import { getPublishedServices } from "../lib/firebase/marketplace";
import { firebaseAuth, firestore } from "../lib/firebase/client";
import { Container } from "../components/ui/container";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";

type PublicProviderProfile = { id: string; providerId: string; isPublic: boolean; businessName: string; description?: string; logoUrl?: string; city?: string; categories?: string[]; serviceAreas?: string[] };

export function ExploreClient() {
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"services" | "providers">("services");
  const [category, setCategory] = useState("الكل");
  const [city, setCity] = useState("كل المدن");
  const [sort, setSort] = useState("recommended");
  const [maxPrice, setMaxPrice] = useState("all");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [customerUid, setCustomerUid] = useState("");
  const [favoriteDocs, setFavoriteDocs] = useState<Record<string, string>>({});
  const [services, setServices] = useState<MarketplaceService[]>([]);
  const [providerProfiles, setProviderProfiles] = useState<PublicProviderProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const nextView = params.get("view") === "providers" ? "providers" : "services";
    const providerName = params.get("provider");
    queueMicrotask(() => {
      setView(nextView);
      if (providerName) setQuery(providerName);
    });
  }, []);

  useEffect(() => {
    const auth = firebaseAuth;
    const db = firestore;
    if (!auth) {
      try {
        const saved = JSON.parse(localStorage.getItem("se-favorites") || "[]");
        const next = Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : [];
        queueMicrotask(() => setFavorites(next));
      } catch {
        queueMicrotask(() => setFavorites([]));
      }
      return;
    }

    let stopFavorites = () => {};
    const stopAuth = onAuthStateChanged(auth, (user) => {
      stopFavorites();
      stopFavorites = () => {};
      if (!user) {
        setCustomerUid("");
        setFavoriteDocs({});
        try {
          const saved = JSON.parse(localStorage.getItem("se-favorites") || "[]");
          setFavorites(Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : []);
        } catch {
          setFavorites([]);
        }
        return;
      }

      setCustomerUid(user.uid);
      if (!db) return;
      const favoritesQuery = firestoreQuery(
        collection(db, "customerFavorites"),
        where("ownerUid", "==", user.uid),
      );
      stopFavorites = onSnapshot(favoritesQuery, (snapshot) => {
        const nextFavorites: string[] = [];
        const nextDocs: Record<string, string> = {};
        snapshot.docs.forEach((item) => {
          const slug = item.data().serviceSlug;
          if (typeof slug === "string" && slug) {
            nextFavorites.push(slug);
            nextDocs[slug] = item.id;
          }
        });
        setFavorites(nextFavorites);
        setFavoriteDocs(nextDocs);
      }, () => setLoadError("تعذر تحميل المفضلة من حسابك."));
    });

    return () => {
      stopAuth();
      stopFavorites();
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadPublishedData() {
      try {
        const [rows, profileSnapshot] = await Promise.all([
          getPublishedServices(),
          firestore
            ? getDocs(firestoreQuery(collection(firestore, "publicProviderProfiles"), where("isPublic", "==", true)))
            : Promise.resolve(null),
        ]);
        if (!active) return;
        const mapped = rows.map((row) => {
          const pricing = Array.isArray(row.pricingOptions) ? row.pricingOptions : [];
          const first = pricing[0] || {};
          const media = Array.isArray(row.media) ? row.media as Array<{url?:string;mediaType?:string}> : [];
          return {
            id: String(row.id || ""), slug: String(row.slug || row.id), title: String(row.title || ""),
            providerId: String(row.providerId || ""),
            category: String(row.category || row.categoryId || ""),
            provider: String(row.providerName || "مقدم خدمة معتمد"), city: String(row.city || ""),
            rating: Number(row.rating || 0), reviews: Number(row.reviews || 0),
            startingPrice: Number(first.price || 0), priceUnit: String(first.unit || "طلب"),
            description: String(row.description || ""), icon: "✦", accent: "sand",
            imageUrl: String(media.find(item => item.mediaType !== "video")?.url || row.imageUrl || ""),
            videoUrl: String(media.find(item => item.mediaType === "video")?.url || ""),
            tags: Array.isArray(row.tags) ? row.tags.map(String) : [],
            pricing: pricing.map((item: {label?:string;unit?:string;price?:number}, index: number) => ({
              id: String(index), label: String(item.label || "سعر"), unit: String(item.unit || "طلب"),
              price: Number(item.price || 0), note: "",
            })),
          } as MarketplaceService;
        }).filter((row) => row.title);
        const profiles = profileSnapshot
          ? profileSnapshot.docs.map(item => ({ id: item.id, ...item.data() } as PublicProviderProfile))
              .filter(item => item.isPublic === true && item.providerId && item.businessName)
          : [];
        setServices(mapped);
        setProviderProfiles(profiles);
        setLoading(false);
      } catch (error: unknown) {
        if (!active) return;
        setLoadError(error instanceof Error ? error.message : "تعذر تحميل الخدمات ومقدمي الخدمات.");
        setLoading(false);
      }
    }
    void loadPublishedData();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("ar");
    const result = services.filter((service) => {
      const matchesQuery = !normalized || [service.title, service.provider, service.category, service.city, ...service.tags]
        .some((value) => value.toLocaleLowerCase("ar").includes(normalized));
      const matchesCategory = category === "الكل" || service.category === category;
      const matchesCity = city === "كل المدن" || service.city === city;
      const matchesPrice = maxPrice === "all" || service.startingPrice <= Number(maxPrice);
      return matchesQuery && matchesCategory && matchesCity && matchesPrice;
    });

    if (sort === "price-low") result.sort((a, b) => a.startingPrice - b.startingPrice);
    if (sort === "price-high") result.sort((a, b) => b.startingPrice - a.startingPrice);
    if (sort === "rating") result.sort((a, b) => b.rating - a.rating);
    return result;
  }, [query, category, city, sort, maxPrice, services]);

  const providerCards = useMemo(() => {
    type ProviderCard = { id: string; name: string; city: string; logoUrl: string; description: string; serviceAreas: string[]; services: MarketplaceService[]; categories: Set<string> };
    const grouped = new Map<string, ProviderCard>();
    providerProfiles.forEach(profile => {
      const id = profile.providerId || profile.id;
      grouped.set(id, {
        id, name: profile.businessName, city: profile.city || "",
        logoUrl: profile.logoUrl || "", description: profile.description || "", serviceAreas: profile.serviceAreas || [],
        services: [], categories: new Set((profile.categories || []).filter(Boolean)),
      });
    });
    services.forEach(service => {
      const id = (service as MarketplaceService & { providerId?: string }).providerId || "";
      const existing = grouped.get(id);
      if (!existing) return;
      existing.services.push(service);
      if (service.category) existing.categories.add(service.category);
      if (!existing.city && service.city) existing.city = service.city;
    });
    const normalized = query.trim().toLocaleLowerCase("ar");
    return Array.from(grouped.values())
      .filter(provider => {
        const matchesQuery = !normalized || [provider.name, provider.city, provider.description, ...provider.categories]
          .some(value => value.toLocaleLowerCase("ar").includes(normalized));
        const matchesCity = city === "كل المدن" || provider.city === city || (provider as ProviderCard & {serviceAreas?:string[]}).serviceAreas?.includes(city);
        const matchesCategory = category === "الكل" || provider.categories.has(category);
        return matchesQuery && matchesCity && matchesCategory;
      })
      .sort((a, b) => b.services.length - a.services.length);
  }, [providerProfiles, services, query, city, category]);

  async function toggleFavorite(slug: string) {
    const isSaved = favorites.includes(slug);
    if (customerUid && firebaseAuth?.currentUser) {
      try {
        const selected = services.find(item => item.slug === slug) as (MarketplaceService & { id?: string }) | undefined;
        if (!selected?.id) throw new Error("تعذر تحديد الخدمة لإضافتها إلى المفضلة.");
        const token = await firebaseAuth.currentUser.getIdToken();
        const response = await fetch("/api/customer/saved-items", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ action: "favorite_toggle", serviceId: selected.id }),
        });
        const result = await response.json() as { error?: string; isFavorite?: boolean };
        if (!response.ok) throw new Error(result.error || "تعذر حفظ المفضلة.");
        setFavorites(current => result.isFavorite
          ? (current.includes(slug) ? current : [...current, slug])
          : current.filter(item => item !== slug));
      } catch (error) {
        setLoadError(error instanceof Error ? error.message : "تعذر حفظ المفضلة في حسابك.");
      }
      return;
    }
    setFavorites(current => current.includes(slug) ? current.filter(item => item !== slug) : [...current, slug]);
  }

  useEffect(() => {
    if (!customerUid) localStorage.setItem("se-favorites", JSON.stringify(favorites));
  }, [favorites, customerUid]);

  return (
    <>
      <SiteHeader />
      <main className="explore-page">
        <section className="explore-intro">
          <Container>
            <div className="breadcrumb"><Link href="/">الرئيسية</Link><span>/</span><span>استكشاف الخدمات</span></div>
            <p className="eyebrow">اكتشف الخيارات المناسبة لمناسبتك</p>
            <h1>ابحث عن الخدمة التي <span>تكمل مناسبتك</span></h1>
            <p className="explore-lead">استعرض مقدمي الخدمات وقارن الأسعار والمدن وخيارات التسعير، ثم افتح صفحة الخدمة لمعرفة التفاصيل.</p>
            <div className="explore-view-switch" role="tablist" aria-label="نوع الاستكشاف">
              <button type="button" role="tab" aria-selected={view === "services"} className={view === "services" ? "active" : ""} onClick={() => setView("services")}>استكشاف الخدمات</button>
              <button type="button" role="tab" aria-selected={view === "providers"} className={view === "providers" ? "active" : ""} onClick={() => setView("providers")}>مقدمو الخدمات</button>
            </div>
            <div className="search-panel">
              <label className="search-field">
                <span aria-hidden="true">⌕</span>
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن قاعة، بوفيه، تصوير..." aria-label="ابحث عن خدمة أو مقدم خدمة" />
              </label>
              <label className="filter-field">
                <span>المدينة</span>
                <select value={city} onChange={(event) => setCity(event.target.value)}>
                  {cities.map((item) => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="filter-field">
                <span>ترتيب النتائج</span>
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="recommended">الأقرب لاحتياجي</option>
                  <option value="rating">الأعلى تقييماً</option>
                  <option value="price-low">السعر: الأقل أولاً</option>
                  <option value="price-high">السعر: الأعلى أولاً</option>
                </select>
              </label>
            </div>
          </Container>
        </section>

        <Container>
          <div className="explore-layout">
            <aside className="filter-sidebar">
              <div className="filter-heading"><h2>تصفية النتائج</h2><button type="button" onClick={() => { setQuery(""); setCategory("الكل"); setCity("كل المدن"); setSort("recommended"); setMaxPrice("all"); }}>إعادة ضبط</button></div>
              <div className="filter-group filter-category-group">
                <h3>التصنيف</h3>
                <div className="filter-options">
                  {categories.map((item) => (
                    <button type="button" key={item} className={category === item ? "filter-choice active" : "filter-choice"} onClick={() => setCategory(item)}>
                      <span>{item}</span><span>{item === "الكل" ? services.length : services.filter((service) => service.category === item).length}</span>
                    </button>
                  ))}
                </div>
              </div>
              <div className="filter-group">
                <h3>السعر الابتدائي</h3>
                <label className="select-label" htmlFor="price-filter">الحد الأعلى</label>
                <select id="price-filter" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value)}>
                  <option value="all">بدون حد</option>
                  <option value="100">حتى 100 ر.س</option>
                  <option value="1000">حتى 1,000 ر.س</option>
                  <option value="3000">حتى 3,000 ر.س</option>
                  <option value="8000">حتى 8,000 ر.س</option>
                  <option value="15000">حتى 15,000 ر.س</option>
                </select>
                <p className="filter-hint">الأسعار المعروضة استرشادية وتجريبية لغرض عرض النموذج.</p>
              </div>
              <div className="filter-note"><strong>هل تقدم خدمات؟</strong><p>يمكنك عرض نشاطك وخدماتك للعملاء بعد التسجيل ومراجعة الحساب.</p><Link href="/#providers">تعرف على الانضمام ←</Link></div>
            </aside>

            <section className="results-section" aria-live="polite">
              <div className="results-heading">
                <div><h2>{view === "services" ? "الخدمات المتاحة" : "مقدمو الخدمات"}</h2><p>{loading ? "جارٍ تحميل البيانات المنشورة..." : view === "services" ? `تم العثور على ${filtered.length} خدمة منشورة` : `تم العثور على ${providerCards.length} ملف مقدم خدمة منشور`}</p></div>
                <span className="results-badge">{favorites.length} مفضلة</span>
              </div>
              {loading ? <div className="empty-results page-loading-state" role="status"><span className="loading-spinner" aria-hidden="true"/><span>جارٍ تحميل الخدمات ومقدمي الخدمات...</span></div> : loadError ? <div className="empty-results"><h3>تعذر تحميل البيانات</h3><p>{loadError}</p></div> : view === "providers" ? (
                providerCards.length ? <div className="provider-discovery-grid">
                  {providerCards.map((provider) => (
                    <Link className="provider-discovery-card provider-discovery-card-rich" key={provider.id} href={`/providers/${encodeURIComponent(provider.id)}`}>
                      <div className="provider-discovery-cover">
                        {provider.logoUrl ? <img src={provider.logoUrl} alt={provider.name} loading="lazy" /> : <span className="provider-discovery-mark" aria-hidden="true">{provider.name.slice(0, 1) || "م"}</span>}
                        <span className="provider-discovery-open">عرض الملف الشخصي ←</span>
                      </div>
                      <div className="provider-discovery-copy">
                        <span className="provider-discovery-caption">ملف مقدم خدمة</span>
                        <h3>{provider.name}</h3>
                        <p>{provider.city || "المدينة غير محددة"}</p>
                        {provider.description && <p className="provider-discovery-description">{provider.description}</p>}
                        <div className="provider-discovery-meta">
                          <span>{provider.services.length} خدمة منشورة</span>
                          <span>{provider.categories.size} تخصص</span>
                        </div>
                        <div className="provider-discovery-tags">{Array.from(provider.categories).slice(0, 4).map((item) => <span key={item}>{item}</span>)}</div>
                        {!!provider.services.length && <div className="provider-discovery-media">{provider.services.slice(0, 3).map(service => {
                          const media = service as MarketplaceService & {imageUrl?:string;videoUrl?:string};
                          return media.imageUrl ? <img key={service.slug} src={media.imageUrl} alt={service.title} loading="lazy"/> : media.videoUrl ? <video key={service.slug} src={media.videoUrl} muted playsInline preload="metadata"/> : null;
                        })}</div>}
                      </div>
                    </Link>
                  ))}
                </div> : <div className="empty-results"><span>♧</span><h3>لا يوجد مقدمو خدمات منشورون حالياً</h3><p>ستظهر هنا ملفات مقدمي الخدمات التي تم نشرها واعتمادها على المنصة.</p><button type="button" className="button button-primary" onClick={() => { setView("services"); setQuery(""); setCity("كل المدن"); }}>استكشاف الخدمات</button></div>
              ) : filtered.length ? (
                <div className="service-grid">
                  {filtered.map((service) => (
                    <article className="service-card" key={service.slug}>
                      <div className={`service-art service-art-${service.accent}`}>
                        {(service as MarketplaceService & {imageUrl?:string}).imageUrl
                          ? <img className="service-card-image" src={(service as MarketplaceService & {imageUrl?:string}).imageUrl} alt={service.title} loading="lazy"/>
                          : (service as MarketplaceService & {videoUrl?:string}).videoUrl
                            ? <video className="service-card-image" src={(service as MarketplaceService & {videoUrl?:string}).videoUrl} controls preload="metadata"/>
                            : <span className="service-art-icon" aria-hidden="true">{service.icon}</span>}
                        <span className="service-category">{service.category}</span>
                        <button type="button" className={favorites.includes(service.slug) ? "favorite-button selected" : "favorite-button"} onClick={() => toggleFavorite(service.slug)} aria-label={favorites.includes(service.slug) ? "إزالة من المفضلة" : "إضافة إلى المفضلة"}>{favorites.includes(service.slug) ? "♥" : "♡"}</button>
                      </div>
                      <div className="service-card-body">
                        <div className="service-meta"><span>★ {service.rating.toFixed(1)} <small>({service.reviews})</small></span><span>{service.city}</span></div>
                        <h3><Link href={`/services/${service.slug}`}>{service.title}</Link></h3>
                        <p className="provider-name">{service.provider}</p>
                        <div className="service-card-bottom">
                          <div><small>يبدأ من</small><strong>{formatPrice(service.startingPrice)} <small>ر.س / {service.priceUnit}</small></strong></div>
                          <Link className="text-link" href={`/services/${service.slug}`}>التفاصيل <span aria-hidden="true">←</span></Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <div className="empty-results"><span>⌕</span><h3>لم نعثر على نتائج مطابقة</h3><p>جرّب تغيير كلمة البحث أو توسيع خيارات التصفية.</p><button type="button" className="button button-primary" onClick={() => { setQuery(""); setCategory("الكل"); setCity("كل المدن"); setMaxPrice("all"); }}>عرض كل الخدمات</button></div>
              )}
              <p className="demo-disclaimer">{view === "providers" ? "يعرض هذا القسم الملفات التجارية العامة التي نشرها مقدمو الخدمات المعتمدون، مع الخدمات المنشورة المرتبطة بكل حساب." : "تُعرض هنا الخدمات التي اعتمدتها الإدارة ونشرتها فقط. الأسعار والتقييمات تظهر بحسب البيانات المسجلة لكل خدمة."}</p>
            </section>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
