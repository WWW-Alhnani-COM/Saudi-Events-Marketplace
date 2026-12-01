"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";

type Row = Record<string, unknown> & { id: string };
type Finance = { invoices: Row[]; entries: Row[]; paymentStatus: string; notice: string };
const money = (value: unknown) => Number(value || 0).toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ر.س";

const customerLinks = [
  { href: "/account/dashboard", label: "الرئيسية", icon: "⌂" },
  { href: "/account/dashboard/services", label: "الخدمات", icon: "◇" },
  { href: "/account/dashboard/providers", label: "مقدمو الخدمات", icon: "♧" },
  { href: "/account/dashboard?section=orders", label: "طلباتي", icon: "▤" },
  { href: "/account/dashboard?section=cart", label: "السلة", icon: "▱" },
  { href: "/account/dashboard?section=more", label: "المزيد", icon: "⋯" },
];

export default function CustomerPaymentsPage() {
  const router = useRouter();
  const [uid, setUid] = useState("");
  const [displayName, setDisplayName] = useState("العميل");
  const [data, setData] = useState<Finance>({ invoices: [], entries: [], paymentStatus: "not_connected", notice: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    const auth = firebaseAuth;
    if (!auth) return;
    return onAuthStateChanged(auth, async user => {
      if (!user) { router.replace("/account?mode=login&type=customer"); return; }
      setUid(user.uid);
      setDisplayName(user.displayName || user.email?.split("@")[0] || "العميل");
      if (firestore) {
        try {
          const profile = await getDoc(doc(firestore, "users", user.uid));
          if (profile.exists() && profile.data().role === "customer" && profile.data().active === true) {
            setDisplayName(String(profile.data().displayName || user.displayName || user.email?.split("@")[0] || "العميل"));
          } else {
            router.replace("/account?mode=login&type=customer");
          }
        } catch { /* Keep the authenticated display name if profile lookup is temporarily unavailable. */ }
      }
    });
  }, [router]);

  useEffect(() => {
    if (!uid) return;
    void (async () => {
      try {
        const user = firebaseAuth?.currentUser;
        if (!user) return;
        const token = await user.getIdToken();
        const response = await fetch("/api/customer/finance", { headers: { Authorization: "Bearer " + token } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "تعذر تحميل البيانات.");
        setData(result as Finance);
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "تعذر تحميل السجل المالي.");
      }
    })();
  }, [uid]);

  const bottomLinks = customerLinks.filter(link => ["الرئيسية", "الخدمات", "مقدمو الخدمات", "السلة", "المزيد"].includes(link.label));

  return <main className="customer-workspace customer-payments-workspace" dir="rtl">
    <aside className="customer-sidebar">
      <Link href="/" className="brand"><span className="brand-mark">✳</span><span>SAUDI EVENTS</span></Link>
      <div className="customer-profile"><span className="customer-avatar">{displayName.slice(0, 1) || "ع"}</span><div><b>{displayName}</b><small>حساب العميل</small></div></div>
      <nav aria-label="قائمة حساب العميل">
        {customerLinks.map(link => <Link key={link.href} href={link.href} className={link.label === "المزيد" ? "active" : ""}><span aria-hidden="true">{link.icon}</span>{link.label}</Link>)}
        <Link href="/account/dashboard?section=favorites"><span aria-hidden="true">♡</span>المفضلة</Link>
        <Link href="/account/dashboard?section=notifications"><span aria-hidden="true">♧</span>الإشعارات</Link>
        <Link href="/account/payments" className="active"><span aria-hidden="true">ر.س</span>المدفوعات والفواتير</Link>
      </nav>
      <div className="customer-sidebar-foot"><button className="customer-logout" onClick={async () => { if (firebaseAuth) await signOut(firebaseAuth); router.replace("/account?mode=login&type=customer"); }}>تسجيل الخروج</button></div>
    </aside>
    <section className="customer-main">
      <header className="customer-topbar">
        <div><small>SAUDI EVENTS / مساحة العميل</small><h1>المدفوعات والفواتير</h1></div>
        <div className="customer-top-actions">
          <span className="customer-secure-label">حسابك الشخصي</span>
          <Link className="customer-payments-header-link" href="/account/dashboard?section=favorites" aria-label="فتح المفضلة">♡</Link>
          <Link className="customer-payments-header-link" href="/account/dashboard?section=notifications" aria-label="فتح الإشعارات">♧</Link>
        </div>
      </header>
      <div className="customer-content customer-payments-content">
        <section className="customer-welcome customer-payments-welcome"><div><span className="customer-kicker">السجل المالي لحسابك</span><h2>المدفوعات والفواتير</h2><p>راجع المستندات والسجلات المالية المرتبطة بطلباتك من مكان واحد.</p></div><Link href="/account/dashboard">العودة إلى مساحة العميل <span>←</span></Link></section>
        <div className="customer-payment-demo-note" role="note"><strong>الدفع الإلكتروني غير متاح حالياً</strong><p>{data.notice || "لم يتم ربط المنصة ببوابات الدفع الإلكتروني المعتمدة. جميع السجلات تجريبية ولا تمثل عمليات سداد فعلية."}</p></div>
        {message && <p className="customer-message" role="alert">{message}</p>}
        <section className="customer-panel customer-payment-table-panel"><div className="customer-panel-head"><div><span className="customer-kicker">المستندات المالية</span><h2>الفواتير التجريبية</h2></div><span className="customer-count">{data.invoices.length} فاتورة</span></div>
          <div className="customer-payment-table-wrap"><table className="customer-payment-table"><thead><tr><th>رقم المستند</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>{data.invoices.map(invoice => <tr key={invoice.id}><td>{String(invoice.invoiceNumber || invoice.id)}</td><td>{money(invoice.grossAmount)}</td><td><span className="customer-payment-demo-status">مسودة تجريبية · غير مدفوع</span></td></tr>)}{!data.invoices.length && <tr><td colSpan={3}>لا توجد فواتير تجريبية مرتبطة بطلبات مكتملة حتى الآن.</td></tr>}</tbody></table></div>
        </section>
        <section className="customer-panel customer-payment-entries"><div className="customer-panel-head"><div><span className="customer-kicker">تفاصيل التعاملات</span><h2>سجل الطلبات المالي</h2></div><span className="customer-count">{data.entries.length} سجل</span></div>
          {data.entries.map(entry => <article key={entry.id} className="customer-payment-entry"><div><strong>{String(entry.description || "طلب خدمة")}</strong><small>رقم الطلب: {String(entry.orderId || entry.id)}</small></div><div><b>{money(entry.grossAmount)}</b><small>حالة الدفع: غير مرتبط ببوابة دفع</small></div></article>)}
          {!data.entries.length && <p className="customer-discovery-empty">لا توجد سجلات مالية بعد.</p>}
        </section>
      </div>
      <nav className="customer-bottom-nav" aria-label="تنقل حساب العميل">
        {bottomLinks.map(link => <Link key={link.href} className={link.label === "المزيد" ? "active customer-mobile-nav-link" : "customer-mobile-nav-link"} href={link.href}><span aria-hidden="true">{link.icon}</span><small>{link.label}</small></Link>)}
      </nav>
    </section>
  </main>;
}
