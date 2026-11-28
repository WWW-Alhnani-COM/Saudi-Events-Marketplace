import Link from "next/link";
import { ButtonLink } from "./ui/button-link";
import { Container } from "./ui/container";

export function SiteHeader() {
  return (
    <header className="site-header">
      <Container className="header-inner">
        <Link className="brand" href="/" aria-label="مناسبات - الرئيسية">
          <span className="brand-mark" aria-hidden="true">م</span>
          <span>مناسبات</span>
        </Link>
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <Link href="/#categories">التصنيفات</Link>
          <Link href="/#how-it-works">كيف تعمل المنصة</Link>
          <Link href="/#providers">مقدمو الخدمات</Link>
        </nav>
        <div className="header-actions">
          <ButtonLink href="/provider/register" variant="outline" className="header-provider-link">سجّل كمقدم خدمة</ButtonLink>
          <ButtonLink href="/account" variant="outline">حساب العميل</ButtonLink>
          <ButtonLink href="/explore">استكشف الخدمات</ButtonLink>
        </div>
      </Container>
    </header>
  );
}
