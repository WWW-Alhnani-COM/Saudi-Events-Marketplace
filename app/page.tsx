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
      <header className="site-header">
        <div className="container header-inner">
          <a className="brand" href="#" aria-label="مناسبات - الرئيسية">
            <span className="brand-mark">م</span>
            <span>مناسبات</span>
          </a>

          <nav className="main-nav" aria-label="التنقل الرئيسي">
            <a href="#categories">التصنيفات</a>
            <a href="#how-it-works">كيف تعمل المنصة</a>
            <a href="#providers">مقدمو الخدمات</a>
          </nav>

          <div className="header-actions">
            <a className="button button-outline" href="#providers">
              سجّل كمقدم خدمة
            </a>
            <a className="button button-primary" href="#categories">
              استكشف الخدمات
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="container hero-grid">
            <div>
              <span className="eyebrow">كل تفاصيل مناسبتك في مكان واحد</span>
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
                <a className="button button-primary" href="#categories">
                  ابدأ استكشاف الخدمات
                </a>
                <a className="button button-outline" href="#how-it-works">
                  تعرّف على المنصة
                </a>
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
          </div>
        </section>

        <section className="section" id="categories">
          <div className="container">
            <div className="section-heading">
              <h2>اكتشف الخدمات حسب احتياجك</h2>
              <p>مجموعة من التصنيفات لتصل إلى الخدمة المناسبة لمناسبتك.</p>
            </div>

            <div className="category-grid">
              {categories.map((category) => (
                <article className="category-card" key={category.title}>
                  <div className="category-icon" aria-hidden="true">
                    {category.icon}
                  </div>
                  <h3>{category.title}</h3>
                  <p>{category.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="section" id="how-it-works">
          <div className="container section-heading">
            <h2>من البحث إلى الاتفاق</h2>
            <p>
              تصفح الخدمات، أرسل تفاصيل مناسبتك، واستقبل عروض الأسعار من مقدمي
              الخدمات.
            </p>
          </div>
        </section>

        <section className="section" id="providers">
          <div className="container section-heading">
            <h2>هل تقدم خدمات للمناسبات؟</h2>
            <p>
              أنشئ ملف نشاطك واعرض خدماتك ومنتجاتك للعملاء بعد مراجعة واعتماد
              حسابك.
            </p>
            <div className="hero-actions" style={{ justifyContent: "center" }}>
              <a className="button button-primary" href="mailto:hello@example.com">
                انضم كمقدم خدمة
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <span>مناسبات — سوق خدمات الأفراح والفعاليات</span>
          <span>نموذج أولي قيد التطوير</span>
        </div>
      </footer>
    </>
  );
}
