import Link from "next/link";
import { ButtonLink } from "./ui/button-link";
import { Container } from "./ui/container";

export function SiteHeader() {
  return (
    <header className="site-header se-site-header">
      <Container className="header-inner">
        <Link className="brand se-brand" href="/" aria-label="Saudi Events - الرئيسية">
          <span className="brand-mark se-brand-mark" aria-hidden="true">✳</span>
          <span className="se-brand-wordmark"><strong>SAUDI EVENTS</strong><small>EVERY EVENT. ONE DESTINATION.</small></span>
        </Link>
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <Link href="/">الرئيسية</Link><Link href="/account/dashboard/services" className="main-nav-discovery">الخدمات ومقدمو الخدمات</Link><Link href="/#how-it-works">كيف تعمل المنصة</Link>
        </nav>
        <div className="header-actions">
          <ButtonLink href="/provider/register" variant="outline" className="header-provider-link">انضم كمقدم خدمة</ButtonLink>
          <ButtonLink href="/account?mode=login&type=customer" variant="outline">تسجيل الدخول</ButtonLink>
        </div>
      </Container>
    </header>
  );
}
