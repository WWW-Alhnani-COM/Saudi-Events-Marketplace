"use client";

import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { firebaseAuth } from "../lib/firebase/client";
import Link from "next/link";
import { categories, cities, formatPrice } from "../lib/demo-services";
import { createProviderService, getProviderWorkspaceData, registerProvider, updateProviderOrderStatus } from "../lib/firebase/marketplace";

type Service = { id: string; title: string; category: string; kind: string; city: string; status: string; pricing: { label: string; unit: string; price: number }[] };
type RequestItem = { id: string; customer: string; event: string; date: string; city: string; status: string; amount: string };

const nav = [
  ["/provider/dashboard", "الرئيسية", "⌂"], ["/provider/services", "الخدمات والمنتجات", "▦"], ["/provider/services/new", "إضافة خدمة", "+"], ["/provider/requests", "الطلبات والعروض", "▤"], ["/provider/subscription", "الاشتراك", "◇"], ["/provider/support", "الدعم والشكاوى", "؟"],
];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="provider-field"><span>{label}</span>{children}</label>;
}
function PageTitle({ eyebrow, title, desc, action }: { eyebrow: string; title: string; desc: string; action?: React.ReactNode }) {
  return <div className="provider-page-title"><div><small>{eyebrow}</small><h1>{title}</h1><p>{desc}</p></div>{action}</div>;
}

export function ProviderWorkspace({ page }: { page: string }) {
  const [services, setServices] = useState<Service[]>([]);
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [workspaceProfile, setWorkspaceProfile] = useState<{ displayName?: string; businessName?: string; role?: string; status?: string } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");
  const [accountType, setAccountType] = useState("individual");
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["الضيافة والبوفيهات"]);
  const [pricingRows, setPricingRows] = useState([{ label: "السعر الأساسي", unit: "فرد", price: "95" }]);
  const [savedMessage, setSavedMessage] = useState("");
  const [subscription, setSubscription] = useState("yearly");
  const [newService, setNewService] = useState({ title: "", category: "الضيافة والبوفيهات", kind: "خدمة", city: "الرياض" });



  const pending = useMemo(() => services.filter((s) => s.status === "بانتظار المراجعة").length, [services]);
  const isRegister = page === "register";
  useEffect(() => {
    if (isRegister) return;
    if (!firebaseAuth) {
      setWorkspaceError("خدمة تسجيل الدخول غير مهيأة. تحقق من إعداد Firebase.");
      setAuthReady(true);
      return;
    }
    let mounted = true;
    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (!user) {
        if (mounted) {
          setWorkspaceError("يجب تسجيل الدخول بحساب مقدم الخدمة للوصول إلى هذه المساحة.");
          setAuthReady(true);
        }
        return;
      }
      try {
        const data = await getProviderWorkspaceData();
        if (!mounted) return;
        const application = data.profile.application as Record<string, unknown> | null;
        const provider = data.profile.provider as Record<string, unknown> | null;
        setWorkspaceProfile({
          displayName: String(data.profile.displayName ?? ""),
          businessName: String(provider?.businessName ?? application?.businessName ?? ""),
          role: String(data.profile.role ?? ""),
          status: String(provider?.status ?? application?.status ?? "pending"),
        });
        setServices(data.services.map((item) => ({
          id: String(item.id),
          title: String(item.title ?? ""),
          category: String(item.category ?? ""),
          kind: String(item.kind ?? "خدمة"),
          city: String(item.city ?? ""),
          status: item.status === "published" ? "منشور" : item.status === "rejected" ? "مرفوض" : "بانتظار المراجعة",
          pricing: Array.isArray(item.pricingOptions) ? item.pricingOptions.map((option) => ({
            label: String(option.label ?? "تسعير"),
            unit: String(option.unit ?? "طلب"),
            price: Number(option.price ?? 0),
          })) : [],
        })));
        setRequests(data.requests.map((item) => ({
          id: String(item.id),
          customer: "عميل المنصة",
          event: String(item.eventType ?? "مناسبة"),
          date: String(item.eventDate ?? "—"),
          city: String(item.city ?? "—"),
          status: ({
            new: "طلب جديد",
            pending: "قيد المراجعة",
            quoted: "تم إرسال العرض",
            negotiating: "قيد التفاوض",
            accepted: "تم الاتفاق",
            cancelled: "ملغي",
            rejected: "مرفوض",
          } as Record<string, string>)[String(item.status)] ?? String(item.status ?? "طلب جديد"),
          amount: item.total ? formatPrice(Number(item.total)) + " ر.س" : "بانتظار التسعير",
        })));
        setWorkspaceError("");
      } catch (error) {
        if (mounted) setWorkspaceError(error instanceof Error ? error.message : "تعذر تحميل بيانات مقدم الخدمة.");
      } finally {
        if (mounted) setAuthReady(true);
      }
    });
    return () => { mounted = false; unsubscribe(); };
  }, [isRegister]);

  const active = page === "dashboard" ? "/provider/dashboard" : page === "services" ? "/provider/services" : page === "new" ? "/provider/services/new" : page === "requests" ? "/provider/requests" : "/provider/subscription";

  function notify(message: string) {
    setSavedMessage(message);
    window.setTimeout(() => setSavedMessage(""), 3200);
  }
  async function submitProviderRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    if (selectedCategories.length === 0) { notify("اختر تصنيفاً واحداً على الأقل."); return; }
    try {
      await registerProvider({
        displayName: String(form.get("displayName") || ""),
        email: String(form.get("email") || ""),
        password: String(form.get("password") || ""),
        phone: String(form.get("phone") || ""),
        businessName: String(form.get("businessName") || ""),
        commercialRegisterNumber: String(form.get("commercialRegisterNumber") || ""),
        city: String(form.get("city") || ""),
        accountType: accountType as "individual" | "business",
        categories: selectedCategories,
        businessType: String(form.get("businessType") || ""),
        description: String(form.get("description") || ""),
      });
      notify("تم إنشاء الحساب وإرسال طلب الانضمام إلى Firebase. الحساب بانتظار مراجعة الإدارة.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "تعذر إرسال طلب الانضمام. تحقق من إعداد Firebase وقواعد Firestore.");
    }
  }

  async function changeRequestStatus(orderId: string, status: string) {
    try { const storedStatus = ({ "طلب جديد": "new", "تم إرسال العرض": "quoted", "قيد التفاوض": "negotiating", "تم الاتفاق": "accepted", "مرفوض": "rejected", "ملغي": "cancelled" } as Record<string, string>)[status] ?? status; await updateProviderOrderStatus(orderId, storedStatus); setRequests((old) => old.map((item) => item.id === orderId ? { ...item, status } : item)); notify("تم تحديث حالة الطلب في قاعدة البيانات."); }
    catch (error) { notify(error instanceof Error ? error.message : "تعذر تحديث حالة الطلب."); }
  }

  async function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newService.title.trim()) return;
    const pricing = pricingRows.map((p) => ({ label: p.label || "سعر مخصص", unit: p.unit || "طلب", price: Math.max(0, Number(p.price) || 0) }));
    try {
      const ref = await createProviderService({ ...newService, description: "", pricingOptions: pricing });
      const item: Service = { id: ref.id, ...newService, status: "بانتظار المراجعة", pricing };
      setServices((old) => [item, ...old]);
      setNewService({ title: "", category: "الضيافة والبوفيهات", kind: "خدمة", city: "الرياض" });
      setPricingRows([{ label: "السعر الأساسي", unit: "فرد", price: "95" }]);
      notify("تم حفظ الخدمة في Firestore وإرسالها للمراجعة.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "تعذر حفظ الخدمة في Firebase.");
    }
  }

  if (isRegister) return <main className="provider-shell provider-register-shell"><div className="provider-register-top"><Link href="/" className="brand"><span className="brand-mark">م</span><span>مناسبات</span></Link><Link href="/provider/dashboard">لديك حساب؟ لوحة مقدم الخدمة</Link></div><div className="provider-register-wrap"><PageTitle eyebrow="انضم إلى شبكة مقدمي الخدمات" title="أنشئ حساب نشاطك التجاري" desc="ابدأ بتعريف نشاطك وخدماتك، ثم أرسل طلب الانضمام للمراجعة." /><div className="provider-notice"><strong>قبل البدء</strong><span>اختر نوع الحساب المناسب. المستقل لا يُطلب منه سجل تجاري تلقائياً؛ ستظهر له حقول ووثائق تناسب صفته، وتحدد الإدارة متطلبات الاعتماد.</span></div><form className="provider-form-card" onSubmit={submitProviderRegistration}><h2>1. نوع الحساب</h2><div className="provider-type-grid"><button type="button" className={accountType === "individual" ? "provider-type selected" : "provider-type"} onClick={() => setAccountType("individual")}><b>♙</b><strong>فرد مستقل</strong><small>مقدم خدمة يعمل بشكل مستقل</small></button><button type="button" className={accountType === "business" ? "provider-type selected" : "provider-type"} onClick={() => setAccountType("business")}><b>▦</b><strong>شركة أو مؤسسة</strong><small>كيان تجاري أو مؤسسة مسجلة</small></button></div><h2>2. بيانات مقدم الخدمة</h2><div className="provider-form-grid"><Field label="الاسم الكامل"><input required name="displayName" placeholder="الاسم كما في الهوية" /></Field><Field label="رقم الجوال"><input required name="phone" type="tel" placeholder="05xxxxxxxx" /></Field><Field label="البريد الإلكتروني"><input required name="email" type="email" autoComplete="email" placeholder="name@example.com" /></Field><Field label="كلمة المرور"><input required name="password" type="password" minLength={8} autoComplete="new-password" placeholder="8 أحرف على الأقل" /></Field><Field label="اسم النشاط التجاري"><input required name="businessName" placeholder="اسم النشاط الذي سيظهر للعملاء" /></Field><Field label="المدينة الرئيسية"><select name="city">{cities.slice(1).map((city) => <option key={city}>{city}</option>)}</select></Field><Field label="نوع النشاط"><select name="businessType"><option>مقدم خدمات مناسبات</option><option>توريد منتجات</option><option>خدمات وتنظيم فعاليات</option><option>متعدد الأنشطة</option></select></Field>{accountType === "business" ? <><Field label="نوع الكيان"><select><option>مؤسسة</option><option>شركة</option></select></Field><Field label="رقم السجل التجاري"><input required name="commercialRegisterNumber" inputMode="numeric" placeholder="رقم السجل التجاري" /></Field></> : <Field label="صفة مقدم الخدمة"><select><option>مستقل</option><option>حرفي / حرفية</option><option>صاحب نشاط منزلي</option><option>ممارس مهني</option></select></Field>}<Field label="نبذة عن النشاط"><textarea name="description" rows={3} placeholder="اكتب نبذة مختصرة عن خبرتك وخدماتك" /></Field><Field label={accountType === "business" ? "وثيقة السجل التجاري" : "وثيقة إثبات الهوية أو وثيقة ممارسة النشاط"}><small>رفع الوثائق غير متاح حالياً. لا تُدخل أو تختَر مستندات شخصية حتى تفعيل التخزين الآمن.</small></Field><Field label="شعار النشاط (اختياري)"><small>رفع شعار النشاط غير متاح حالياً وسيتم تفعيله مع وحدة التخزين.</small></Field></div><h2>3. تصنيفات الخدمات</h2><p className="provider-muted">يمكنك اختيار أكثر من تصنيف وإضافة خدمات من تصنيفات مختلفة ضمن حساب واحد.</p><div className="provider-category-grid">{categories.slice(1).map((category) => <label key={category}><input type="checkbox" checked={selectedCategories.includes(category)} onChange={(e) => setSelectedCategories((old) => e.target.checked ? [...old, category] : old.filter((x) => x !== category))} />{category}</label>)}</div><h2>4. الاشتراك</h2><div className="provider-plan-preview"><span>اشتراك شهري أو سنوي</span><strong>نفس المزايا والصلاحيات</strong><small>الاختلاف في مدة الاشتراك والسعر فقط. اختيار الاشتراك النهائي متاح في لوحة مقدم الخدمة.</small></div><label className="provider-check"><input required type="checkbox" /> أقر بصحة البيانات وأوافق على شروط استخدام المنصة وسياسة مراجعة الحسابات.</label><button className="provider-primary-btn" type="submit">إنشاء الحساب وإرسال طلب الانضمام</button></form><p className="provider-demo-note">يتم إنشاء الحساب وإرسال بيانات الطلب إلى Firebase. لم يتم تفعيل رفع الوثائق أو الصور؛ لا تختَر ملفات حساسة في هذه المرحلة.</p></div>{savedMessage && <div className="provider-toast">{savedMessage}</div>}</main>;

  if (!authReady) return <main className="provider-shell" dir="rtl"><div className="provider-content">جارٍ تحميل بيانات حساب مقدم الخدمة...</div></main>;
  if (workspaceError) return <main className="provider-shell" dir="rtl"><div className="provider-content"><div className="provider-notice"><strong>تعذر فتح مساحة مقدم الخدمة</strong><span>{workspaceError}</span><Link href="/account?mode=login">تسجيل الدخول</Link> · <Link href="/provider/register">إنشاء حساب مقدم خدمة</Link></div></div></main>;

  return <main className="provider-shell"><aside className="provider-sidebar"><Link href="/" className="brand"><span className="brand-mark">م</span><span>مناسبات</span></Link><div className="provider-profile"><div className="provider-avatar-large">م</div><div><strong>{workspaceProfile?.businessName || workspaceProfile?.displayName || "مقدم الخدمة"}</strong><small>{workspaceProfile?.role === "provider" ? "حساب مقدم خدمة معتمد" : "طلب انضمام قيد المراجعة"}</small></div></div><nav>{nav.map(([href, label, icon]) => <Link key={href} href={href} className={active === href ? "active" : ""}><span>{icon}</span>{label}{href.endsWith("requests") && <i>{requests.length}</i>}</Link>)}</nav><div className="provider-sidebar-bottom"><span className="provider-status-dot" /> حساب تجريبي · بانتظار الاعتماد<Link href="/provider/register">تعديل بيانات التسجيل</Link><Link href="/">العودة إلى واجهة العملاء</Link><button type="button" onClick={()=>firebaseAuth&&signOut(firebaseAuth)}>تسجيل الخروج</button></div></aside><section className="provider-main"><header className="provider-topbar"><div><small>مساحة مقدم الخدمة</small><strong>مرحباً، {workspaceProfile?.businessName || workspaceProfile?.displayName || "مقدم الخدمة"}</strong></div><div className="provider-top-actions"><Link href="/provider/notifications" className="provider-notification-link" aria-label="الإشعارات">♢</Link><span className="provider-demo-pill">{workspaceProfile?.role === "provider" ? "حساب معتمد" : "قيد المراجعة"}</span><Link href="/provider/register">إعدادات الحساب</Link><button type="button" onClick={()=>firebaseAuth&&signOut(firebaseAuth)}>تسجيل الخروج</button></div></header><div className="provider-content">
    {page === "dashboard" && <><PageTitle eyebrow="نظرة عامة" title="لوحة مقدم الخدمة" desc="تابع نشاطك وخدماتك وطلبات العملاء من مكان واحد." action={<Link className="provider-primary-btn compact" href="/provider/services/new">+ إضافة خدمة أو منتج</Link>} /><div className="provider-notice"><strong>{workspaceProfile?.status === "approved" ? "حسابك معتمد" : "حسابك قيد المراجعة"}</strong><span>{workspaceProfile?.status === "approved" ? "يمكنك إدارة خدماتك واستقبال الطلبات وفق حالة كل خدمة." : "يمكنك متابعة طلب الانضمام وتجهيز بيانات نشاطك. لن تظهر الخدمات للعملاء قبل اعتماد الحساب ومراجعة المحتوى."}</span></div><div className="provider-stat-grid"><article><small>الخدمات والمنتجات</small><strong>{services.length}</strong><span>إجمالي العناصر المسجلة</span></article><article><small>طلبات عروض الأسعار</small><strong>{requests.length}</strong><span>طلبات واردة من قاعدة البيانات</span></article><article><small>بانتظار المراجعة</small><strong>{pending + (workspaceProfile?.role === "provider" ? 0 : 1)}</strong><span>حسابك والعناصر المعلقة</span></article><article><small>الاشتراك</small><strong>حسب الاشتراك</strong><span>حالة الاشتراك الفعلية تظهر بعد تفعيل وحدة الاشتراكات</span></article></div><div className="provider-two-col"><section className="provider-panel"><div className="provider-panel-heading"><h2>أحدث الطلبات</h2><Link href="/provider/requests">عرض الكل</Link></div>{requests.slice(0,3).map((r) => <div className="provider-request-row" key={r.id}><div><strong>{r.event}</strong><small>{r.customer} · {r.city}</small></div><div><b>{r.amount}</b><small>{r.status}</small></div></div>)}</section><section className="provider-panel"><div className="provider-panel-heading"><h2>إجراءات سريعة</h2></div><div className="provider-quick-links"><Link href="/provider/services/new">إضافة خدمة أو منتج <span>←</span></Link><Link href="/provider/services">إدارة الخدمات الحالية <span>←</span></Link><Link href="/provider/subscription">إدارة الاشتراك <span>←</span></Link><Link href="/provider/register">استكمال بيانات النشاط <span>←</span></Link></div></section></div><section className="provider-panel"><div className="provider-panel-heading"><h2>خدماتك ومنتجاتك</h2><Link href="/provider/services">إدارة القائمة</Link></div><ServiceTable services={services.slice(0,4)} /></section></>}
    {page === "services" && <><PageTitle eyebrow="كتالوج النشاط" title="الخدمات والمنتجات" desc="أدر كل ما تقدمه من حساب تجاري واحد، حتى لو كان ضمن تصنيفات مختلفة." action={<Link className="provider-primary-btn compact" href="/provider/services/new">+ إضافة عنصر</Link>} /><div className="provider-panel"><div className="provider-panel-heading"><h2>قائمة الخدمات والمنتجات</h2><span>{services.length} عناصر</span></div><ServiceTable services={services} /></div></>}
    {page === "new" && <><PageTitle eyebrow="كتالوج النشاط" title="إضافة خدمة أو منتج" desc="حدد طبيعة ما تقدمه وأضف أكثر من طريقة تسعير تناسب وحدات البيع أو التنفيذ." /><form className="provider-panel provider-new-form" onSubmit={addService}><div className="provider-form-grid"><Field label="اسم الخدمة أو المنتج"><input required value={newService.title} onChange={(e) => setNewService({ ...newService, title: e.target.value })} placeholder="مثال: بوفيه مناسبات فاخر" /></Field><Field label="نوع العنصر"><select value={newService.kind} onChange={(e) => setNewService({ ...newService, kind: e.target.value })}><option>خدمة</option><option>منتج</option></select></Field><Field label="التصنيف"><select value={newService.category} onChange={(e) => setNewService({ ...newService, category: e.target.value })}>{categories.slice(1).map((c) => <option key={c}>{c}</option>)}</select></Field><Field label="المدينة"><select value={newService.city} onChange={(e) => setNewService({ ...newService, city: e.target.value })}>{cities.slice(1).map((c) => <option key={c}>{c}</option>)}</select></Field><Field label="وصف الخدمة"><textarea rows={3} placeholder="التفاصيل والمميزات وما يشمله السعر" /></Field><Field label="صور الخدمة أو المنتج"><small>رفع صور الخدمات غير متاح حالياً؛ لن يتم حفظ أي ملف.</small></Field></div><div className="provider-panel-heading provider-pricing-heading"><div><h2>طرق التسعير</h2><p>أضف تسعيرات متعددة مثل الفرد أو القطعة أو الساعة أو الباقة أو السعر المخصص.</p></div><button type="button" className="provider-secondary-btn" onClick={() => setPricingRows((old) => [...old, { label: "", unit: "طلب", price: "" }])}>+ إضافة طريقة</button></div>{pricingRows.map((row, i) => <div className="provider-pricing-row" key={i}><Field label="اسم التسعير"><input value={row.label} onChange={(e) => setPricingRows((old) => old.map((x,j) => i === j ? { ...x, label: e.target.value } : x))} placeholder="سعر الفرد / باقة 100" /></Field><Field label="وحدة القياس"><select value={row.unit} onChange={(e) => setPricingRows((old) => old.map((x,j) => i === j ? { ...x, unit: e.target.value } : x))}>{["فرد","كيلو","قطعة","ساعة","يوم","متر","طاولة","باقة","طلب مخصص"].map((u) => <option key={u}>{u}</option>)}</select></Field><Field label="السعر بالريال"><input type="number" min="0" value={row.price} onChange={(e) => setPricingRows((old) => old.map((x,j) => i === j ? { ...x, price: e.target.value } : x))} /></Field>{pricingRows.length > 1 && <button type="button" className="provider-remove-row" onClick={() => setPricingRows((old) => old.filter((_,j) => i !== j))}>حذف</button>}</div>)}<div className="provider-form-grid provider-quantity-fields"><Field label="الحد الأدنى للكمية"><input type="number" min="0" placeholder="مثال: 50" /></Field><Field label="الحد الأعلى للكمية (اختياري)"><input type="number" min="0" placeholder="غير محدد" /></Field><Field label="مدة التنفيذ أو التجهيز"><input placeholder="مثال: 3 أيام" /></Field><Field label="خيارات إضافية"><input placeholder="مثال: فريق تقديم، توصيل، تركيب" /></Field></div><div className="provider-form-actions"><button className="provider-primary-btn" type="submit">حفظ وإرسال للمراجعة</button><Link className="provider-secondary-btn" href="/provider/services">إلغاء</Link></div><p className="provider-demo-note">يتم حفظ الخدمة في Firestore بحالة «بانتظار المراجعة» ولا تظهر للعملاء قبل اعتمادها.</p></form></>}
    {page === "requests" && <><PageTitle eyebrow="التواصل مع العملاء" title="الطلبات وعروض الأسعار" desc="راجع تفاصيل الطلبات وحدث الحالة لمتابعة سير التفاوض والاتفاق." /><div className="provider-panel"><div className="provider-panel-heading"><h2>الطلبات الواردة</h2><span>{requests.length} طلبات</span></div><div className="provider-table-wrap"><table className="provider-table"><thead><tr><th>رقم الطلب</th><th>العميل والمناسبة</th><th>التاريخ والموقع</th><th>قيمة العرض</th><th>الحالة</th></tr></thead><tbody>{requests.map((r) => <tr key={r.id}><td><b>{r.id}</b></td><td><strong>{r.customer}</strong><small>{r.event}</small></td><td>{r.date}<small>{r.city}</small></td><td>{r.amount}</td><td><select className="provider-status-select" value={r.status} onChange={(e) => changeRequestStatus(r.id, e.target.value)}>{["طلب جديد","تم إرسال العرض","قيد التفاوض","تم الاتفاق","مرفوض","ملغي"].map((s) => <option key={s}>{s}</option>)}</select></td></tr>)}</tbody></table></div><p className="provider-demo-note">يتم حفظ تحديث الحالة في Firestore. إرسال عروض الأسعار والإشعارات يحتاج استكمال وحدة العروض والإشعارات.</p></div></>}
    {page === "subscription" && <><PageTitle eyebrow="عضوية مقدم الخدمة" title="الاشتراك" desc="اختر مدة الاشتراك المناسبة. جميع المشتركين يحصلون على المزايا والصلاحيات نفسها." /><div className="provider-subscription-card"><div className="provider-subscription-head"><span>عضوية مقدم الخدمة</span><span className="provider-demo-pill">غير مفعّل</span></div><h2>كل أدوات نشاطك في مكان واحد</h2><p>ظهور الخدمات في السوق وإدارة ملف النشاط واستقبال الطلبات والتواصل مع العملاء وإدارة المنتجات والخدمات.</p><div className="provider-benefits"><span>✓ ملف نشاط تجاري</span><span>✓ خدمات ومنتجات متعددة</span><span>✓ تصنيفات متعددة</span><span>✓ إدارة الطلبات والعروض</span><span>✓ محادثات وإشعارات</span><span>✓ إحصائيات النشاط</span></div><div className="provider-plan-grid"><button type="button" className={subscription === "monthly" ? "provider-plan selected" : "provider-plan"} onClick={() => setSubscription("monthly")}><small>اشتراك شهري</small><strong>شهري</strong><span>تجديد كل شهر</span></button><button type="button" className={subscription === "yearly" ? "provider-plan selected" : "provider-plan"} onClick={() => setSubscription("yearly")}><small>اشتراك سنوي</small><strong>سنوي</strong><span>تجديد كل سنة</span></button></div><div className="provider-notice"><strong>نفس المزايا والصلاحيات</strong><span>الاختلاف بين الخيارين في مدة الاشتراك والسعر فقط. لم يتم اعتماد الأسعار النهائية أو ربط بوابة دفع بعد.</span></div><button className="provider-primary-btn" onClick={() => notify("تم اختيار الاشتراك " + (subscription === "yearly" ? "السنوي" : "الشهري") + " في النموذج التجريبي دون تفعيل أو دفع.")}>متابعة الاشتراك {subscription === "yearly" ? "السنوي" : "الشهري"}</button></div></>}
    </div><nav className="provider-bottom-nav">{nav.map(([href,label,icon])=><Link key={href} href={href} className={active===href?"active":""}><span>{icon}</span><small>{label}</small></Link>)}</nav></section>{savedMessage && <div className="provider-toast">{savedMessage}</div>}</main>;
}

function ServiceTable({ services }: { services: Service[] }) {
  return <div className="provider-table-wrap"><table className="provider-table"><thead><tr><th>العنصر</th><th>التصنيف</th><th>المدينة</th><th>طرق التسعير</th><th>الحالة</th></tr></thead><tbody>{services.map((s) => <tr key={s.id}><td><strong>{s.title}</strong><small>{s.kind}</small></td><td>{s.category}</td><td>{s.city}</td><td>{s.pricing.map((p) => p.label + " · " + formatPrice(p.price) + " ر.س").join(" / ")}</td><td><span className={s.status === "بانتظار المراجعة" ? "provider-state pending" : "provider-state"}>{s.status}</span></td></tr>)}</tbody></table>{services.length === 0 && <p className="provider-empty">لا توجد خدمات بعد. أضف أول خدمة أو منتج.</p>}</div>;
}
