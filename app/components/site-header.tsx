import { ButtonLink } from "./ui/button-link";
import { Container } from "./ui/container";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Container className="header-inner">
        <a className="brand" href="/" aria-label="مناسبات - الرئيسية">
          <span className="brand-mark" aria-hidden="true">م</span>
          <span>مناسبات</span>
        </a>

        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <a href="/#categories">التصنيفات</a>
          <a href="/#how-it-works">كيف تعمل المنصة</a>
          <a href="/#providers">مقدمو الخدمات</a>
        </nav>

        <div className="header-actions">
          <ButtonLink href="/#providers" variant="outline" className="header-provider-link">
            سجّل كمقدم خدمة
          </ButtonLink>
          <ButtonLink href="/explore">استكشف الخدمات</ButtonLink>
        </div>
      </Container>
    </header>
  );
}
