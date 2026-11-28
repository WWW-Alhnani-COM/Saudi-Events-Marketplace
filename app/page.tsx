import { SiteFooter } from "./components/site-footer";
import { SiteHeader } from "./components/site-header";
import { ButtonLink } from "./components/ui/button-link";
import { CategoryCard } from "./components/ui/category-card";
import { Container } from "./components/ui/container";
import { Eyebrow } from "./components/ui/eyebrow";
import { SectionHeading } from "./components/ui/section-heading";

const categories = [
  {
    icon: "🏛️",
    title: "القاعات والاستراحات",
    description: "قاعات الأفراح والاستراحات ومواقع إقامة الفعاليات.",
  },
  {
    icon: "🍽️",
    title: "الضيافة والبوفيهات",
    description: "الوجبات والبوفيهات والحلويات والمشروبات.",
  },
  {
    icon: "🌿",
    title: "التنسيق والديكور",
    description: "الكوش والورود وتجهيز الطاولات والديكورات.",
  },
  {
    icon: "📸",
    title: "التصوير والإنتاج",
    description: "التصوير الفوتوغرافي والفيديو وتغطية الفعاليات.",
  },
  {
    icon: "🎤",
    title: "الصوتيات والترفيه",
    description: "الصوت والإضاءة والفرق والفقرات الترفيهية.",
  },
  {
    icon: "🎁",
    title: "الهدايا والتوزيعات",
    description: "الهدايا وبطاقات الدعوة وتوزيعات المناسبات.",
  },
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
              <h1>
                خطّط لمناسبتك،
                <br />
                واترك <span>التفاصيل علينا</span>
              </h1>
              <p className="hero-copy">
                اكتشف مقدمي خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في
                المملكة العربية السعودية. قارن الخيارات، اطلب عروض الأسعار،
                وتواصل مع مقدمي الخدمات بسهولة.
              </p>
              <div className="hero-actions">
                <ButtonLink href="#categories">ابدأ استكشاف الخدمات</ButtonLink>
                <ButtonLink href="#how-it-works" variant="outline">
                  تعرّف على المنصة
                </ButtonLink>
              </div>
            </div>

            <div className="hero-visual" aria-label="بطاقة توضيحية للمنصة">
              <div className="visual-card">
                <small>منصة واحدة، خيارات متعددة</small>
                <h3>مناسبتك تبدأ من هنا</h3>
                <p className="hero-copy">
                  قاعات، ضيافة، تنسيق، تصوير، وتجهيزات لجميع أنواع المناسبات.
                </p>
                <div className="visual-tags">
                  <span>زواج وخطوبة</span>
                  <span>تخرج واحتفالات</span>
                  <span>مؤتمرات ومعارض</span>
                </div>
              </div>
            </div>
          </Container>
        </section>

        <section className="section" id="categories">
          <Container>
            <SectionHeading
              title="اكتشف الخدمات حسب احتياجك"
              description="مجموعة من التصنيفات لتصل إلى الخدمة المناسبة لمناسبتك."
            />
            <div className="category-grid">
              {categories.map((category) => (
                <CategoryCard key={category.title} {...category} />
              ))}
            </div>
          </Container>
        </section>

        <section className="section" id="how-it-works">
          <Container>
            <SectionHeading
              title="من البحث إلى الاتفاق"
              description="تصفح الخدمات، أرسل تفاصيل مناسبتك، واستقبل عروض الأسعار من مقدمي الخدمات."
            />
          </Container>
        </section>

        <section className="section" id="providers">
          <Container>
            <SectionHeading
              title="هل تقدم خدمات للمناسبات؟"
              description="أنشئ ملف نشاطك واعرض خدماتك ومنتجاتك للعملاء بعد مراجعة واعتماد حسابك."
            >
              <div className="hero-actions">
                <ButtonLink href="#provider-registration">
                  تعرّف على التسجيل كمقدم خدمة
                </ButtonLink>
              </div>
            </SectionHeading>
          </Container>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
