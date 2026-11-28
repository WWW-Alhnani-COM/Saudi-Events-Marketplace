import Link from "next/link";
import { Container } from "./ui/container";

export function SiteFooter() {
  return (
    <footer className="site-footer se-site-footer">
      <Container className="se-footer-grid">
        <div><Link className="se-footer-brand" href="/">SAUDI EVENTS</Link><p>كل تفاصيل مناسبتك في مكان واحد.</p><small>EVERY EVENT. ONE DESTINATION.</small></div>
        <div><strong>استكشف</strong><Link href="/explore">جميع الخدمات</Link><Link href="/#categories">التصنيفات</Link><Link href="/#providers">مقدمو الخدمات</Link></div>
        <div><strong>انضم إلينا</strong><Link href="/provider/register">سجّل كمقدم خدمة</Link><Link href="/account">حساب العميل</Link><Link href="/#how-it-works">كيف تعمل المنصة</Link></div>
        <div><strong>Saudi Events</strong><span>منصة تجمع خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في المملكة العربية السعودية.</span></div>
      </Container>
      <Container className="se-footer-bottom"><span>© {new Date().getFullYear()} Saudi Events</span><span>منصة المناسبات والفعاليات</span></Container>
    </footer>
  );
}
