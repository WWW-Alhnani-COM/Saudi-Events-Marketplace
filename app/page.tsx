import Link from "next/link";
import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import { ButtonLink } from "./components/ui/button-link";
import { CategoryCard } from "./components/ui/category-card";
import { Container } from "./components/ui/container";
import { Eyebrow } from "./components/ui/eyebrow";
import { SectionHeading } from "./components/ui/section-heading";

const categories = [
  { icon: "🏛️", title: "القاعات والاستراحات", description: "قاعات الأفراح والاستراحات ومواقع إقامة الفعاليات." },
  { icon: "🍽️", title: "الضيافة والبوفيهات", description: "الوجبات والبوفيهات والحلويات والمشروبات." },
  { icon: "🌿", title: "التنسيق والديكور", description: "الكوش والورود وتجهيز الطاولات والديكورات." },
  { icon: "📸", title: "التصوير والإنتاج", description: "التصوير الفوتوغرافي والفيديو وتغطية الفعاليات." },
  { icon: "🎤", title: "الصوتيات والترفيه", description: "الصوت والإضاءة والفرق والفقرات الترفيهية." },
  { icon: "🎁", title: "الهدايا والتوزيعات", description: "الهدايا وبطاقات الدعوة وتوزيعات المناسبات." },
];

const featured = [
  { icon: "🏛️", title: "قاعة ليالي الرياض", category: "القاعات والاستراحات", price: "12,000", unit: "لليلة", slug: "royal-hall-riyadh" },
  { icon: "🍽️", title: "بوفيه مذاق الضيافة", category: "الضيافة والبوفيهات", price: "85", unit: "للفرد", slug: "garden-buffet-jeddah" },
  { icon: "📸", title: "فريم للتصوير والفعاليات", category: "التصوير والإنتاج", price: "900", unit: "للساعة", slug: "frame-studio-makkah" },
];

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <Container className="hero-grid">
            <div>
              <Eyebrow>كل تفاصيل مناسبتك في مكان واحد</Eyebrow>
              <h1>خطّط لمناسبتك،<br />واترك <span>التفاصيل علينا</span></h1>
              <p className="hero-copy">اكتشف مقدمي خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في المملكة العربية السعودية. قارن الخيارات، اطلب عروض الأسعار، وتواصل مع مقدمي الخدمات بسهولة.</p>
              <div className="hero-actions"><ButtonLink href="/explore">استكشف الخدمات</ButtonLink><ButtonLink href="#how-it-works" variant="outline">تعرّف على المنصة</ButtonLink></div>
              <div className="home-trust-points"><span>✓ تصنيفات متنوعة</span><span>✓ خيارات تسعير مرنة</span><span>✓ مقدمو خدمات في مدن متعددة</span></div>
            </div>
            <div className="hero-visual" aria-label="عرض توضيحي لمنصة مناسبات">
              <div className="visual-card"><small>منصة واحدة، خيارات متعددة</small><h3>مناسبتك تبدأ من هنا</h3><p className="hero-copy">قاعات، ضيافة، تنسيق، تصوير، وتجهيزات لجميع أنواع المناسبات.</p><div className="visual-tags"><span>زواج وخطوبة</span><span>تخرج واحتفالات</span><span>مؤتمرات ومعارض</span></div></div>
            </div>
          </Container>
        </section>
        <section className="section" id="categories"><Container>
          <SectionHeading title="اكتشف الخدمات حسب احتياجك" description="انتقل بين تصنيفات متنوعة لتصل إلى الخدمة المناسبة لمناسبتك." />
          <div className="category-grid">{categories.map((category) => <CategoryCard key={category.title} {...category} />)}</div>
          <div className="home-section-action"><ButtonLink href="/explore" variant="outline">عرض جميع الخدمات</ButtonLink></div>
        </Container></section>
        <section className="section featured-section"><Container>
          <SectionHeading title="خيارات مقترحة لاستكشافها" description="نماذج توضيحية لطريقة عرض الخدمات ومقدميها والأسعار." />
          <div className="featured-grid">{featured.map((item) => <article className="featured-card" key={item.slug}><div className="featured-icon">{item.icon}</div><span>{item.category}</span><h3>{item.title}</h3><div className="featured-bottom"><strong>يبدأ من {item.price} ر.س <small>/ {item.unit}</small></strong><Link href={`/services/${item.slug}`}>عرض التفاصيل ←</Link></div></article>)}</div>
          <div className="home-section-action"><ButtonLink href="/explore">استكشف كل الخيارات</ButtonLink></div>
        </Container></section>
        <section className="section" id="how-it-works"><Container>
          <SectionHeading title="من البحث إلى الاتفاق" description="تصفح الخدمات، حدد طريقة التسعير والكمية، ثم أرسل تفاصيل مناسبتك لمقدم الخدمة." />
          <div className="steps-grid"><article><span>01</span><h3>اكتشف</h3><p>ابحث حسب الخدمة والمدينة والتكلفة المناسبة.</p></article><article><span>02</span><h3>قارن</h3><p>راجع تفاصيل الخدمة وخيارات الأسعار والكميات.</p></article><article><span>03</span><h3>اطلب عرضاً</h3><p>أدخل تفاصيل مناسبتك وأرسل طلب عرض السعر.</p></article></div>
        </Container></section>
        <section className="section" id="providers"><Container>
          <SectionHeading title="هل تقدم خدمات للمناسبات؟" description="أنشئ ملف نشاطك واعرض خدماتك ومنتجاتك للعملاء بعد مراجعة واعتماد حسابك."><div className="hero-actions"><ButtonLink href="#provider-registration">تعرّف على الانضمام كمقدم خدمة</ButtonLink></div></SectionHeading>
        </Container></section>
      </main>
      <SiteFooter />
    </>
  );
}
