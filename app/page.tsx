import Link from "next/link";
import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";

const image = {
  hero: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1800&q=85",
  halls: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=900&q=82",
  catering: "https://images.unsplash.com/photo-1515003197210-e0cd7184f8b5?auto=format&fit=crop&w=900&q=82",
  decor: "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=900&q=82",
  photo: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=82",
  flowers: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=900&q=82",
  conference: "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?auto=format&fit=crop&w=900&q=82",
};

const categories = [
  { title: "القاعات والاستراحات", description: "أماكن استقبال ضيوفك", photo: image.halls, href: "/account/dashboard/services?category=venues" },
  { title: "الضيافة والبوفيهات", description: "قوائم طعام وباقات متنوعة", photo: image.catering, href: "/account/dashboard/services?category=catering" },
  { title: "الديكور والكوشة", description: "تنسيق وتجهيز تفاصيل المكان", photo: image.decor, href: "/account/dashboard/services?category=decoration" },
  { title: "التصوير والفيديو", description: "توثيق لحظات مناسبتك", photo: image.photo, href: "/account/dashboard/services?category=photography" },
  { title: "الورد والهدايا", description: "تنسيقات وتوزيعات مميزة", photo: image.flowers, href: "/account/dashboard/services?category=gifts" },
  { title: "المؤتمرات والفعاليات", description: "حلول للفعاليات بمختلف أحجامها", photo: image.conference, href: "/account/dashboard/services?category=events" },
];

const providers = [
  { name: "قاعة ليالي الرياض", category: "القاعات والاستراحات", city: "الرياض", price: "12,000", unit: "لليلة", photo: image.halls, tag: "قاعات ومناسبات", href: "/account/dashboard/services" },
  { name: "بوفيه مذاق الضيافة", category: "الضيافة والبوفيهات", city: "جدة", price: "85", unit: "للفرد", photo: image.catering, tag: "بوفيهات وضيافة", href: "/account/dashboard/services" },
  { name: "فريم للتصوير والفعاليات", category: "التصوير والفيديو", city: "مكة المكرمة", price: "900", unit: "للساعة", photo: image.photo, tag: "تصوير وإنتاج", href: "/account/dashboard/services" },
  { name: "لمسة تنسيق", category: "الديكور والكوشة", city: "الدمام", price: "حسب الطلب", unit: "", photo: image.decor, tag: "ديكور وتنسيق", href: "/account/dashboard/services" },
];

const eventTypes = ["الزواج والخطوبة", "حفلات التخرج", "أعياد الميلاد", "المؤتمرات والمعارض"];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main className="se-home">
        <section className="se-hero" style={{ backgroundImage: `linear-gradient(180deg, rgba(8,25,22,.58) 0%, rgba(12,39,34,.22) 44%, rgba(8,25,22,.52) 100%), linear-gradient(90deg, rgba(18,60,53,.54), rgba(18,60,53,.18) 58%, rgba(18,60,53,.36)), url(${image.hero})` }}>
          <div className="se-hero-content">
            <span className="se-kicker">SAUDI EVENTS · EVERY EVENT. ONE DESTINATION.</span>
            <h1>كل تفاصيل مناسبتك<br /><em>تبدأ من هنا</em></h1>
            <p>اكتشف الخدمات، قارن الخيارات، وتواصل مع مقدمي خدمات المناسبات والفعاليات في المملكة.</p>
            <form className="se-search" action="/account/dashboard/services" method="get">
              <label><span>ما الخدمة التي تبحث عنها؟</span><input name="q" placeholder="قاعة، بوفيه، تصوير، ديكور..." /></label>
              <label><span>المدينة</span><select name="city" defaultValue=""><option value="">كل المدن</option><option>الرياض</option><option>جدة</option><option>مكة المكرمة</option><option>الدمام</option><option>المدينة المنورة</option></select></label>
              <label><span>نوع المناسبة</span><select name="event" defaultValue=""><option value="">كل المناسبات</option>{eventTypes.map((item) => <option key={item}>{item}</option>)}</select></label>
              <button type="submit">ابحث الآن <span aria-hidden="true">←</span></button>
            </form>
            <div className="se-hero-tags"><span>قاعات</span><span>ضيافة</span><span>تصوير</span><span>ديكور</span><span>فعاليات</span></div>
          </div>
          <div className="se-hero-caption"><span className="se-caption-line" /> <span>مساحة واحدة لكل أفكارك ومناسباتك</span></div>
        </section>

        <section className="se-section se-categories" id="categories">
          <div className="se-section-heading">
            <div><span className="se-overline">اكتشف ما تحتاجه</span><h2>تصفح الخدمات حسب التصنيف</h2><p>كل ما تحتاجه لمناسبتك، من التفاصيل الصغيرة إلى التجهيزات الكاملة.</p></div>
            <Link href="/account/dashboard/services" className="se-text-link">جميع التصنيفات <span>←</span></Link>
          </div>
          <div className="se-category-grid">
            {categories.map((category, index) => <Link className="se-category-card" href={category.href} key={category.title}>
              <div className="se-category-image" style={{ backgroundImage: `url(${category.photo})` }}><span className="se-category-number">0{index + 1}</span></div>
              <div className="se-category-info"><div><h3>{category.title}</h3><p>{category.description}</p></div><span className="se-arrow">↗</span></div>
            </Link>)}
          </div>
        </section>

        <section className="se-section se-providers" id="providers">
          <div className="se-section-heading">
            <div><span className="se-overline">اختيارات متنوعة</span><h2>مقدمو خدمات يستحقون الاكتشاف</h2><p>عرض مختلط يجمع تخصصات مختلفة لتصل إلى خياراتك بسرعة.</p></div>
            <Link href="/account/dashboard/services" className="se-text-link">استكشف الجميع <span>←</span></Link>
          </div>
          <div className="se-filter-chips"><Link href="/account/dashboard/services">الكل</Link><Link href="/account/dashboard/services?category=venues">القاعات</Link><Link href="/account/dashboard/services?category=catering">الضيافة</Link><Link href="/account/dashboard/services?category=photography">التصوير</Link><Link href="/account/dashboard/services?category=decoration">الديكور</Link><Link href="/account/dashboard/services?category=events">الفعاليات</Link></div>
          <div className="se-provider-grid">
            {providers.map((provider) => <article className="se-provider-card" key={provider.name}>
              <Link href={provider.href} className="se-provider-photo" style={{ backgroundImage: `url(${provider.photo})` }} aria-label={`استكشف ${provider.name}`}><span>{provider.tag}</span></Link>
              <div className="se-provider-content"><div className="se-provider-meta"><span>{provider.category}</span><span><i /> {provider.city}</span></div><h3>{provider.name}</h3><div className="se-provider-bottom"><p>{provider.price === "حسب الطلب" ? "التسعير" : "يبدأ من"} <strong>{provider.price}{provider.price !== "حسب الطلب" ? " ر.س" : ""}</strong>{provider.unit ? <small> / {provider.unit}</small> : null}</p><Link href={provider.href}>عرض الملف <span>←</span></Link></div></div>
            </article>)}
          </div>
          <p className="se-demo-note">الأسماء والأسعار الظاهرة أمثلة توضيحية للعرض، وتُستبدل بمقدمي الخدمات المعتمدين عند توفرهم.</p>
        </section>

        <section className="se-event-band">
          <div className="se-event-copy"><span className="se-overline">لكل مناسبة حكاية</span><h2>مهما كان نوع مناسبتك،<br />ابدأ من المكان الصحيح</h2><p>من حفلات الزواج والتخرج إلى المؤتمرات والمعارض، اكتشف الخدمات المناسبة لاحتياجك.</p><Link href="/account/dashboard/services" className="se-light-button">اكتشف الخدمات <span>←</span></Link></div>
          <div className="se-event-list">{eventTypes.map((item, index) => <Link href={`/account/dashboard/services?event=${encodeURIComponent(item)}`} key={item}><span>0{index + 1}</span><strong>{item}</strong><b>↗</b></Link>)}</div>
        </section>

        <section className="se-section se-how" id="how-it-works">
          <div className="se-section-heading se-centered-heading"><div><span className="se-overline">خطوات واضحة</span><h2>من البحث إلى الاتفاق</h2><p>رحلة بسيطة تساعدك على الوصول إلى الخدمة المناسبة.</p></div></div>
          <div className="se-steps">
            <article><span>01</span><div className="se-step-icon">⌕</div><h3>ابحث واكتشف</h3><p>حدد الخدمة والمدينة ونوع المناسبة.</p></article>
            <article><span>02</span><div className="se-step-icon">◇</div><h3>قارن الخيارات</h3><p>استعرض التفاصيل والأسعار ووحدات التسعير.</p></article>
            <article><span>03</span><div className="se-step-icon">▤</div><h3>أرسل طلبك</h3><p>شارك التاريخ والعدد واحتياجات مناسبتك.</p></article>
            <article><span>04</span><div className="se-step-icon">↗</div><h3>تواصل واتفق</h3><p>ناقش التفاصيل وعروض الأسعار مع مقدم الخدمة.</p></article>
          </div>
        </section>

        <section className="se-provider-cta" id="join-provider">
          <div><span className="se-overline">هل تقدم خدمات للمناسبات؟</span><h2>اجعل خدماتك أقرب إلى عملائك</h2><p>أنشئ ملفك التجاري، أضف خدماتك ومنتجاتك، واستقبل طلبات العملاء بعد مراجعة واعتماد حسابك.</p></div>
          <Link href="/provider/register" className="se-cta-button">انضم كمقدم خدمة <span>←</span></Link>
          <span className="se-cta-watermark">SE</span>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
