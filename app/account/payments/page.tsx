"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseAuth } from "../../lib/firebase/client";

type Row = Record<string, unknown> & { id: string };
type Finance = { invoices: Row[]; entries: Row[]; paymentStatus: string; notice: string };
const money = (value: unknown) => Number(value || 0).toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ر.س";

function PaymentNavIcon({ name }: { name: string }) {
  const paths: Record<string, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
    favorites: <><path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6.2a4.8 4.8 0 0 1 8.8 2.6Z"/></>,
    services: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5M8 10.8h5.6M10.8 8v5.6"/></>,
    providers: <><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2.2"/><path d="M5.5 17c.7-2.2 2-3.3 3.5-3.3s2.8 1.1 3.5 3.3M15 9h3M15 13h3"/></>,
    cart: <><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.2a2 2 0 0 0 1.9-1.4L21 8H6"/><circle cx="10" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/></>,
    more: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  };
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.more}</svg>;
}

export default function CustomerPaymentsPage() {
  const router = useRouter();
  const [uid, setUid] = useState("");
  const [displayName, setDisplayName] = useState("العميل");
  const [data, setData] = useState<Finance>({ invoices: [], entries: [], paymentStatus: "not_connected", notice: "" });
  const [message, setMessage] = useState("");

  useEffect(() => {
    const auth = firebaseAuth;
    if (!auth) return;
    return onAuthStateChanged(auth, user => {
      if (!user) { router.replace("/account?mode=login&type=customer"); return; }
      setUid(user.uid);
      setDisplayName(user.displayName || "العميل");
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

  return <div className="customer-workspace customer-payments-workspace" dir="rtl">
    <section className="customer-main">
      <header className="customer-topbar">
        <div><small>SAUDI EVENTS / مساحة العميل</small><h1>المدفوعات والفواتير</h1></div>
        <div className="customer-top-actions">
          <span className="customer-secure-label">مرحباً، {displayName}</span>
          <button className="customer-favorites-shortcut" type="button" onClick={() => router.push("/account/dashboard?section=favorites")} aria-label="فتح المفضلة" title="المفضلة"><PaymentNavIcon name="more"/></button>
          <button className="customer-notifications" type="button" onClick={() => router.push("/account/dashboard?section=notifications")} aria-label="فتح الإشعارات" title="الإشعارات"><svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg></button>
        </div>
      </header>
      <main className="customer-content customer-payments-content">
        <header className="customer-payments-heading"><div><span className="customer-kicker">ملخصك المالي</span><h2>المدفوعات والفواتير</h2><p>راجع الفواتير التجريبية والسجل المالي المرتبط بطلباتك.</p></div><button type="button" onClick={() => router.push("/account/dashboard?section=more")}>العودة إلى المزيد</button></header>
        <div className="customer-payment-demo-notice" role="note"><strong>الدفع الإلكتروني غير متاح حالياً</strong><p>{data.notice || "لم يتم ربط المنصة ببوابات الدفع الإلكتروني المعتمدة. جميع السجلات تجريبية ولا تمثل عمليات سداد فعلية."}</p></div>
        {message && <p className="customer-message" role="alert">{message}</p>}
        <section className="customer-panel customer-payment-section"><div className="customer-panel-head"><div><span className="customer-kicker">المستندات</span><h2>الفواتير التجريبية</h2></div><span className="customer-count">{data.invoices.length} فاتورة</span></div><div className="customer-payment-table-wrap"><table className="customer-payment-table"><thead><tr><th>رقم المستند</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>{data.invoices.map(item => <tr key={item.id}><td>{String(item.invoiceNumber || item.id)}</td><td>{money(item.grossAmount)}</td><td><span className="customer-payment-status-tag">مسودة تجريبية · غير مدفوع</span></td></tr>)}{!data.invoices.length && <tr><td colSpan={3}>لا توجد فواتير تجريبية مرتبطة بطلبات مكتملة حتى الآن.</td></tr>}</tbody></table></div></section>
        <section className="customer-panel customer-payment-section"><div className="customer-panel-head"><div><span className="customer-kicker">الحركة المالية</span><h2>سجل الطلبات المالي</h2></div><span className="customer-count">{data.entries.length} سجل</span></div>{data.entries.length ? data.entries.map(item => <article className="customer-payment-entry" key={item.id}><div><strong>{String(item.description || "طلب خدمة")}</strong><small>رقم الطلب: {String(item.orderId || item.id)}</small></div><div><strong>{money(item.grossAmount)}</strong><small>حالة الدفع: غير مرتبط ببوابة دفع</small></div></article>) : <p className="customer-discovery-empty">لا توجد سجلات مالية بعد.</p>}</section>
      </main>
    </section>
    <nav className="customer-bottom-nav customer-payments-bottom-nav" aria-label="تنقل حساب العميل">
      <button type="button" onClick={() => router.push("/account/dashboard")}><PaymentNavIcon name="home"/><small>الرئيسية</small></button>
      <button type="button" onClick={() => router.push("/account/dashboard/services")}><PaymentNavIcon name="services"/><small>الخدمات</small></button>
      <button type="button" onClick={() => router.push("/account/dashboard/providers")}><PaymentNavIcon name="providers"/><small>المقدمون</small></button>
      <button type="button" onClick={() => router.push("/account/dashboard?section=cart")}><PaymentNavIcon name="cart"/><small>السلة</small></button>
      <button type="button" className="active" aria-current="page" onClick={() => router.push("/account/dashboard?section=more")}><PaymentNavIcon name="more"/><small>المزيد</small></button>
    </nav>
  </div>;
}
