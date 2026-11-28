"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { categories, cities, formatPrice, type MarketplaceService } from "../lib/demo-services";
import { getPublishedServices } from "../lib/firebase/marketplace";
import { Container } from "../components/ui/container";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";

export function ExploreClient() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("الكل");
  const [city, setCity] = useState("كل المدن");
  const [sort, setSort] = useState("recommended");
  const [maxPrice, setMaxPrice] = useState("all");
  const [favorites, setFavorites] = useState<string[]>([]);\n  const [services, setServices] = useState<MarketplaceService[]>([]);\n  const [loading, setLoading] = useState(true);\n  const [loadError, setLoadError] = useState("");\n\n  useEffect(() => {\n    let active = true;\n    getPublishedServices().then((rows) => {\n      if (!active) return;\n      const mapped = rows.map((row) => {\n        const pricing = Array.isArray(row.pricingOptions) ? row.pricingOptions : [];\n        const first = pricing[0] || {};\n        return {\n          slug: String(row.slug || row.id), title: String(row.title || ""),\n          category: String(row.category || row.categoryId || ""),\n          provider: String(row.providerName || "مقدم خدمة معتمد"), city: String(row.city || ""),\n          rating: Number(row.rating || 0), reviews: Number(row.reviews || 0),\n          startingPrice: Number(first.price || 0), priceUnit: String(first.unit || "طلب"),\n          description: String(row.description || ""), icon: "✦", accent: "sand",\n          tags: Array.isArray(row.tags) ? row.tags.map(String) : [],\n          pricing: pricing.map((item: {label?:string;unit?:string;price?:number}, index: number) => ({\n            id: String(index), label: String(item.label || "سعر"), unit: String(item.unit || "طلب"),\n            price: Number(item.price || 0), note: "",\n          })),\n        } as MarketplaceService;\n      }).filter((row) => row.title);\n      setServices(mapped); setLoading(false);\n    }).catch((error: unknown) => {\n      if (!active) return;\n      setLoadError(error instanceof Error ? error.message : "تعذر تحميل الخدمات.");\n      setLoading(false);\n    });\n    return () => { active = false; };\n  }, []);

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

  function toggleFavorite(slug: string) {
    setFavorites((current) => current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current, slug]);
  }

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
              <div className="filter-group">
                <h3>التصنيف</h3>
                {categories.map((item) => (
                  <button type="button" key={item} className={category === item ? "filter-choice active" : "filter-choice"} onClick={() => setCategory(item)}>
                    <span>{item}</span><span>{item === "الكل" ? services.length : services.filter((service) => service.category === item).length}</span>
                  </button>
                ))}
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
                <div><h2>الخدمات المتاحة</h2><p>{loading ? "جارٍ تحميل الخدمات المعتمدة..." : `تم العثور على ${filtered.length} خدمة منشورة`}</p></div>
                <span className="results-badge">{favorites.length} مفضلة</span>
              </div>
              {loading ? <div className="empty-results"><h3>جارٍ تحميل الخدمات...</h3></div> : loadError ? <div className="empty-results"><h3>تعذر تحميل الخدمات</h3><p>{loadError}</p></div> : filtered.length ? (
                <div className="service-grid">
                  {filtered.map((service) => (
                    <article className="service-card" key={service.slug}>
                      <div className={`service-art service-art-${service.accent}`}>
                        <span className="service-art-icon" aria-hidden="true">{service.icon}</span>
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
              <p className="demo-disclaimer">تُعرض هنا الخدمات التي اعتمدتها الإدارة ونشرتها فقط. الأسعار والتقييمات تظهر بحسب البيانات المسجلة لكل خدمة.</p>
            </section>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
