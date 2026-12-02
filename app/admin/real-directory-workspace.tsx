"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { collection, doc, getDocs, limit, query, serverTimestamp, where, writeBatch, addDoc } from "firebase/firestore";
import { AdminChrome } from "./admin-chrome";
import { firebaseAuth, firestore } from "../lib/firebase/client";

type Row = Record<string, unknown> & { id: string };
type ProviderRow = { id: string; uid: string; name: string; owner: string; commercialRegisterNumber: string; documentUrl: string; hasDocuments: boolean; logoUrl: string; description: string; email: string; phone: string; city: string; categories: string[]; categoryAssignments: {categoryId:string;categoryName:string;subcategoryIds:string[]}[]; accountType: string; status: string; createdAt: string; serviceCount: number; source: string };
type CustomerRow = { id: string; name: string; email: string; phone: string; city: string; createdAt: string; active: boolean };
type LeadRow = { id: string; companyName: string; city: string; category: string; website: string; publicPhone: string; publicEmail: string; sourceUrl: string; sourceName: string; status: string; verificationStatus: string; createdAt: string };

function text(value: unknown, fallback = "—") { return typeof value === "string" && value.trim() ? value.trim() : fallback; }
function dateLabel(value: unknown) {
  if (!value) return "—";
  try {
    const date = typeof value === "object" && value !== null && "toDate" in value && typeof value.toDate === "function"
      ? value.toDate() as Date
      : new Date(value as string | number);
    return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("ar-SA", { dateStyle: "medium" }).format(date);
  } catch { return "—"; }
}
function statusLabel(value: string) {
  const labels: Record<string, string> = { pending: "بانتظار المراجعة", approved: "معتمد", rejected: "مرفوض", prospect: "مرشح تجاري", contacted: "تم التواصل", claim_pending: "بانتظار إثبات الملكية", verified: "موثّق", suspended: "موقوف" };
  return labels[value] || value || "غير محدد";
}
function Status({ value }: { value: string }) {
  const tone = ["approved", "verified"].includes(value) ? "good" : ["rejected", "suspended"].includes(value) ? "bad" : "wait";
  return <span className={"admin-status " + tone}>{statusLabel(value)}</span>;
}
function Stat({ label, value }: { label: string; value: number }) {
  return <article className="dashboard-stat-card"><small>{label}</small><b className="dashboard-stat-value">{value.toLocaleString("ar-SA")}</b></article>;
}

export function RealDirectoryWorkspace({ page }: { page: "providers" | "customers" }) {
  const [providers, setProviders] = useState<ProviderRow[]>([]);
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [tab, setTab] = useState<"accounts" | "directory">("accounts");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [leadOpen, setLeadOpen] = useState(false);

  const loadData = useCallback(async () => {
    if (!firestore) { setError("الخدمة غير متاحة حالياً؛ تعذر تحميل السجلات."); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const db = firestore;
      if (page === "customers") {
        const snapshot = await getDocs(query(collection(db, "users"), where("role", "==", "customer"), limit(300)));
        setCustomers(snapshot.docs.map((item) => {
          const data = item.data();
          return { id: item.id, name: text(data.displayName, "عميل دون اسم"), email: text(data.email), phone: text(data.phone), city: text(data.city), createdAt: dateLabel(data.createdAt), active: data.active === true };
        }));
      } else {
        const [applications, providerDocs, serviceDocs, leadDocs] = await Promise.all([
          getDocs(query(collection(db, "providerApplications"), limit(300))),
          getDocs(query(collection(db, "providers"), limit(300))),
          getDocs(query(collection(db, "services"), limit(1000))),
          getDocs(query(collection(db, "providerDirectoryLeads"), limit(300))),
        ]);
        const serviceCounts = new Map<string, number>();
        serviceDocs.docs.forEach((item) => {
          const data = item.data();
          const key = text(data.ownerUid, text(data.providerId, ""));
          if (key) serviceCounts.set(key, (serviceCounts.get(key) || 0) + 1);
        });
        const providerByOwner = new Map<string, Row>();
        providerDocs.docs.forEach((item) => {
          const data = item.data();
          const ownerUid = text(data.ownerUid, item.id);
          providerByOwner.set(ownerUid, { id: item.id, ...data });
        });
        const applicationRows: ProviderRow[] = applications.docs.map((item) => {
          const data = item.data();
          const uid = text(data.ownerUid, item.id);
          const approved = providerByOwner.get(uid);
          return {
            id: item.id, uid,
            name: text(data.businessName, text(approved?.businessName, text(data.displayName, "نشاط دون اسم"))),
            commercialRegisterNumber: text(data.commercialRegisterNumber, text(approved?.commercialRegisterNumber, "")), documentUrl: text(data.documentUrl, text(approved?.documentUrl, "")), hasDocuments: Boolean(data.documentUrl || data.documentStoragePath || (Array.isArray(data.documents) && data.documents.length) || approved?.documentUrl || approved?.documentStoragePath || (Array.isArray(approved?.documents) && approved.documents.length)), logoUrl: text(data.logoUrl, text(approved?.logoUrl, "")), description: text(data.description, text(approved?.description, "")), owner: text(data.displayName), email: text(data.email), phone: text(data.phone),
            city: text(data.city), categories: Array.isArray(data.categories) ? data.categories.filter((x): x is string => typeof x === "string") : [], categoryAssignments: Array.isArray(data.categoryAssignments) ? data.categoryAssignments as ProviderRow["categoryAssignments"] : [],
            accountType: text(data.accountType) === "business" ? "شركة / مؤسسة" : "فرد مستقل",
            status: text(approved?.status, text(data.status, "pending")),
            createdAt: dateLabel(data.createdAt), serviceCount: serviceCounts.get(uid) || 0,
            source: "طلب تسجيل داخل المنصة",
          };
        });
        const known = new Set(applicationRows.map((item) => item.uid));
        const existingRows: ProviderRow[] = providerDocs.docs.filter((item) => !known.has(text(item.data().ownerUid, item.id))).map((item) => {
          const data = item.data(); const uid = text(data.ownerUid, item.id);
          return {
            id: item.id, uid, name: text(data.businessName, text(data.displayName, "مقدم خدمة")),
            commercialRegisterNumber: text(data.commercialRegisterNumber, ""), documentUrl: text(data.documentUrl, ""), hasDocuments: Boolean(data.documentUrl || data.documentStoragePath || (Array.isArray(data.documents) && data.documents.length)), logoUrl: text(data.logoUrl, ""), description: text(data.description, ""), owner: text(data.displayName), email: text(data.email), phone: text(data.phone),
            city: text(data.city), categories: Array.isArray(data.categories) ? data.categories.filter((x): x is string => typeof x === "string") : [], categoryAssignments: Array.isArray(data.categoryAssignments) ? data.categoryAssignments as ProviderRow["categoryAssignments"] : [],
            accountType: text(data.accountType) === "business" ? "شركة / مؤسسة" : "فرد مستقل",
            status: text(data.status, "approved"), createdAt: dateLabel(data.createdAt),
            serviceCount: serviceCounts.get(uid) || 0, source: "ملف مقدم خدمة معتمد",
          };
        });
        setProviders([...applicationRows, ...existingRows]);
        setLeads(leadDocs.docs.map((item) => {
          const data = item.data();
          return {
            id: item.id, companyName: text(data.companyName), city: text(data.city), category: text(data.category),
            website: text(data.website, ""), publicPhone: text(data.publicPhone, ""), publicEmail: text(data.publicEmail, ""),
            sourceUrl: text(data.sourceUrl, ""), sourceName: text(data.sourceName, ""),
            status: text(data.status, "prospect"), verificationStatus: text(data.verificationStatus, "unverified"),
            createdAt: dateLabel(data.createdAt),
          };
        }));
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحميل البيانات من قاعدة البيانات. تحقق من صلاحيات الإدارة وقواعد قاعدة البيانات.");
    } finally { setLoading(false); }
  }, [page]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const filteredProviders = useMemo(() => providers.filter((item) => {
    const haystack = [item.name, item.owner, item.email, item.phone, item.city, item.categories.join(" "), item.uid].join(" ").toLowerCase();
    return haystack.includes(search.toLowerCase()) && (status === "all" || item.status === status);
  }), [providers, search, status]);
  const filteredCustomers = useMemo(() => customers.filter((item) => {
    const haystack = [item.name, item.email, item.phone, item.city, item.id].join(" ").toLowerCase();
    return haystack.includes(search.toLowerCase()) && (status === "all" || (status === "active" ? item.active : !item.active));
  }), [customers, search, status]);
  const filteredLeads = useMemo(() => leads.filter((item) => {
    const haystack = [item.companyName, item.city, item.category, item.sourceName].join(" ").toLowerCase();
    return haystack.includes(search.toLowerCase()) && (status === "all" || item.status === status);
  }), [leads, search, status]);

  async function updateApplication(provider: ProviderRow, nextStatus: "approved" | "rejected") {
    if (!firestore || !firebaseAuth?.currentUser) return;
    if (nextStatus === "approved" && !window.confirm("تأكيد اعتماد مقدم الخدمة؟ لن يتم اعتماد الوثائق تلقائياً؛ تأكد من مراجعة الإثباتات أولاً.")) return;
    setBusyId(provider.id); setError(""); setNotice("");
    try {
      const db = firestore; const batch = writeBatch(db);
      batch.update(doc(db, "providerApplications", provider.id), { status: nextStatus, reviewedAt: serverTimestamp(), updatedAt: serverTimestamp(), reviewedBy: firebaseAuth.currentUser.uid });
      if (nextStatus === "approved") {
        batch.set(doc(db, "providers", provider.uid), {
          ownerUid: provider.uid, businessName: provider.name, displayName: provider.owner,
          commercialRegisterNumber: provider.commercialRegisterNumber,
          email: provider.email, phone: provider.phone, city: provider.city,
          categories: provider.categories, categoryAssignments: provider.categoryAssignments, categoryKeys: provider.categoryAssignments.flatMap(item => item.subcategoryIds.map(id => item.categoryId + ":" + id)), categoryIds: provider.categoryAssignments.flatMap(item => [item.categoryId, ...item.subcategoryIds]), accountType: provider.accountType === "شركة / مؤسسة" ? "business" : "individual",
          description: String(provider.description || ""), logoUrl: String(provider.logoUrl || ""),
          status: "approved", active: true, verificationStatus: "pending_manual_review",
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        }, { merge: true });
        batch.update(doc(db, "users", provider.uid), { role: "provider", updatedAt: serverTimestamp() });
      }
      await batch.commit();
      const currentUser = firebaseAuth?.currentUser;
      if (nextStatus === "approved" && currentUser) {
        const token = await currentUser.getIdToken();
        const response = await fetch("/api/admin/notifications", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ recipientUid: provider.uid, title: "تم اعتماد حساب مقدم الخدمة", message: "تم اعتماد طلب انضمامك. يمكنك الآن إضافة خدماتك وإدارتها." }) });
        if (!response.ok) setNotice("تم اعتماد حساب مقدم الخدمة، لكن تعذر إرسال إشعار الاعتماد.");
        else setNotice("تم اعتماد حساب مقدم الخدمة وإنشاء ملفه في قاعدة البيانات. حالة التحقق التجاري تبقى بحاجة إلى مراجعة مستقلة.");
      } else {
        setNotice("تم رفض طلب الانضمام وتحديث حالته في قاعدة البيانات.");
      }
      await loadData();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحديث طلب مقدم الخدمة.");
    } finally { setBusyId(""); }
  }

  async function createLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    if (!firestore || !firebaseAuth?.currentUser) return;
    const form = new FormData(formElement);
    const companyName = String(form.get("companyName") || "").trim();
    const sourceUrl = String(form.get("sourceUrl") || "").trim();
    if (!companyName || !sourceUrl) { setError("اسم المنشأة ورابط المصدر مطلوبان."); return; }
    try {
      await addDoc(collection(firestore, "providerDirectoryLeads"), {
        companyName, city: String(form.get("city") || "").trim(),
        category: String(form.get("category") || "").trim(),
        website: String(form.get("website") || "").trim(),
        publicPhone: String(form.get("publicPhone") || "").trim(),
        publicEmail: String(form.get("publicEmail") || "").trim(),
        sourceUrl, sourceName: String(form.get("sourceName") || "").trim(),
        sourceCheckedAt: serverTimestamp(), status: "prospect", verificationStatus: "unverified",
        createdByUid: firebaseAuth.currentUser.uid, createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });
      setNotice("تم حفظ المنشأة كمرشح تجاري موثق المصدر، ولم تُنشر كمقدم خدمة ولم تُمنح شارة التحقق.");
      setLeadOpen(false); formElement.reset(); await loadData();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر حفظ المنشأة."); }
  }

  async function updateLeadStatus(lead: LeadRow, nextStatus: string) {
    if (!firestore) return;
    setBusyId(lead.id); setError("");
    try {
      const { updateDoc } = await import("firebase/firestore");
      await updateDoc(doc(firestore, "providerDirectoryLeads", lead.id), { status: nextStatus, updatedAt: serverTimestamp() });
      await loadData();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تحديث سجل المنشأة."); }
    finally { setBusyId(""); }
  }

  const title = page === "providers" ? "إدارة مقدمي الخدمات" : "إدارة العملاء";
  return <AdminChrome page={page}><div className="admin-title"><div><small>إدارة الحسابات</small><h1>{title}</h1><p>{page === "providers" ? "طلبات الانضمام الفعلية، مع دليل منشآت تجارية بمصادر قابلة للمراجعة." : "حسابات العملاء التي أنشئت فعلياً داخل المنصة؛ لا توجد سجلات عملاء افتراضية."}</p></div>{page === "providers" && <a className="admin-secondary admin-verification-shortcut" href="/admin/verifications">إدارة التوثيق</a>}<button className="admin-secondary" type="button" onClick={() => void loadData()}>تحديث البيانات ↻</button></div>
    {error && <div className="admin-alert"><strong>تعذر إكمال العملية</strong><span>{error}</span></div>}
    {notice && <div className="admin-alert soft"><strong>تم تحديث البيانات</strong><span>{notice}</span></div>}
    {page === "providers" ? <>
      <div className="dashboard-stat-grid"><Stat label="حسابات مقدمي الخدمات" value={providers.length}/><Stat label="بانتظار المراجعة" value={providers.filter(x=>x.status==="pending").length}/><Stat label="حسابات معتمدة" value={providers.filter(x=>x.status==="approved").length}/><Stat label="منشآت في الدليل" value={leads.length}/></div>
      <div className="admin-toolbar"><button className={tab==="accounts"?"admin-primary":"admin-secondary"} onClick={()=>{setTab("accounts");setStatus("all");}}>حسابات مقدمي الخدمات</button><button className={tab==="directory"?"admin-primary":"admin-secondary"} onClick={()=>{setTab("directory");setStatus("all");}}>دليل المنشآت التجارية</button></div>
      <div className="admin-toolbar admin-filter-bar"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="بحث بالاسم أو المدينة أو التصنيف أو وسيلة التواصل..." aria-label="بحث"/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">كل الحالات</option>{(tab==="accounts"?["pending","approved","rejected"]:["prospect","contacted","claim_pending","rejected"]).map(x=><option key={x} value={x}>{statusLabel(x)}</option>)}</select><span>النتائج: {tab==="accounts"?filteredProviders.length:filteredLeads.length}</span>{tab==="directory"&&<button className="admin-primary" onClick={()=>setLeadOpen(x=>!x)}>+ إضافة منشأة من مصدر عام</button>}</div>
      {leadOpen&&tab==="directory"&&<section className="admin-panel"><h2>إضافة منشأة تجارية من السوق السعودي</h2><p className="admin-footnote">أدخل بيانات النشاط التجاري المنشورة للعامة فقط، وسجّل رابط المصدر. لا تضف بيانات شخصية خاصة أو أرقاماً غير منشورة.</p><form className="admin-inline-form" onSubmit={createLead}><label className="admin-field"><span>اسم المنشأة *</span><input name="companyName" required/></label><label className="admin-field"><span>المدينة</span><input name="city" placeholder="الرياض"/></label><label className="admin-field"><span>التصنيف</span><input name="category" placeholder="القاعات والضيافة..."/></label><label className="admin-field"><span>الموقع الإلكتروني</span><input name="website" type="url" placeholder="https://"/></label><label className="admin-field"><span>هاتف تجاري منشور</span><input name="publicPhone" type="tel"/></label><label className="admin-field"><span>بريد تجاري منشور</span><input name="publicEmail" type="email"/></label><label className="admin-field"><span>اسم المصدر</span><input name="sourceName" placeholder="الموقع الرسمي / وزارة التجارة"/></label><label className="admin-field"><span>رابط المصدر *</span><input name="sourceUrl" type="url" required placeholder="https://"/></label><button className="admin-primary" type="submit">حفظ كمرشح غير موثّق</button></form></section>}
      {loading?<section className="admin-panel"><p>جارٍ تحميل البيانات...</p></section>:tab==="accounts"?<section className="admin-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>النشاط / المالك</th><th>نوع الحساب</th><th>رقم السجل التجاري</th><th>وثائق التحقق</th><th>التصنيفات</th><th>المدينة</th><th>التواصل</th><th>الخدمات</th><th>الحالة</th><th>الإجراء</th></tr></thead><tbody>{filteredProviders.map(p=><tr key={p.id}><td><b>{p.name}</b><small>{p.owner} · {p.uid}</small></td><td>{p.accountType}</td><td>{p.commercialRegisterNumber || "غير مقدم"}</td><td>{p.documentUrl ? <a href={p.documentUrl} target="_blank" rel="noreferrer">فتح وثيقة النشاط</a> : p.hasDocuments ? <a href="/admin/verifications">مراجعة الوثائق</a> : "لا توجد وثيقة"}{p.logoUrl && <small><a href={p.logoUrl} target="_blank" rel="noreferrer">عرض الشعار</a></small>}</td><td>{p.categories.join("، ")||"—"}</td><td>{p.city}</td><td>{p.email}<small>{p.phone}</small></td><td>{p.serviceCount}</td><td><Status value={p.status}/><small>{p.createdAt} · {p.source}</small></td><td>{p.status==="pending"?<div className="admin-row-actions"><button disabled={busyId===p.id} onClick={()=>void updateApplication(p,"approved")}>اعتماد</button><button disabled={busyId===p.id} onClick={()=>void updateApplication(p,"rejected")}>رفض</button></div>: "—"}</td></tr>)}{filteredProviders.length===0&&<tr><td colSpan={10} className="admin-empty-state">لا توجد حسابات تطابق البحث. تظهر هنا الحسابات المسجلة فعلياً فقط.</td></tr>}</tbody></table></div><p className="admin-footnote">اعتماد الحساب ينشئ ملف مقدم خدمة في النظام. لا يعني ذلك التحقق من السجل التجاري أو صحة الوثائق؛ التحقق القانوني خطوة منفصلة.</p></section>:<section className="admin-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>المنشأة</th><th>المدينة والتصنيف</th><th>التواصل التجاري المنشور</th><th>المصدر</th><th>تاريخ الإضافة</th><th>حالة المتابعة</th></tr></thead><tbody>{filteredLeads.map(lead=><tr key={lead.id}><td><b>{lead.companyName}</b><small>{lead.website&&<a href={lead.website} target="_blank" rel="noreferrer">الموقع الإلكتروني ↗</a>}</small></td><td>{lead.city}<small>{lead.category}</small></td><td>{lead.publicPhone}<small>{lead.publicEmail}</small></td><td>{lead.sourceName||"مصدر عام"}<small><a href={lead.sourceUrl} target="_blank" rel="noreferrer">فتح المصدر ↗</a></small></td><td>{lead.createdAt}</td><td><Status value={lead.status}/><select disabled={busyId===lead.id} className="admin-status-select" value={lead.status} onChange={e=>void updateLeadStatus(lead,e.target.value)}><option value="prospect">مرشح تجاري</option><option value="contacted">تم التواصل</option><option value="claim_pending">بانتظار إثبات الملكية</option><option value="rejected">مستبعد</option></select><small>التحقق: {statusLabel(lead.verificationStatus)}</small></td></tr>)}{filteredLeads.length===0&&<tr><td colSpan={6} className="admin-empty-state">لا توجد منشآت بعد. أضف منشأة مع رابط مصدر عام موثوق.</td></tr>}</tbody></table></div><p className="admin-footnote">هذه سجلات استقطاب وليست حسابات مقدمي خدمة منشورة. لا تظهر للعميل ولا تحصل على شارة موثّق حتى يثبت صاحب النشاط ملكيته وتراجع الإدارة المستندات.</p></section>}
    </> : <>
      <div className="dashboard-stat-grid"><Stat label="إجمالي العملاء" value={customers.length}/><Stat label="حسابات نشطة" value={customers.filter(x=>x.active).length}/><Stat label="حسابات غير نشطة" value={customers.filter(x=>!x.active).length}/><Stat label="المدن المسجلة" value={new Set(customers.map(x=>x.city).filter(x=>x!=="—")).size}/></div>
      <div className="admin-toolbar admin-filter-bar"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="ابحث باسم العميل أو البريد أو الجوال أو المدينة..." aria-label="بحث العملاء"/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">كل الحالات</option><option value="active">نشط</option><option value="inactive">غير نشط</option></select><span>النتائج: {filteredCustomers.length}</span></div>
      {loading?<section className="admin-panel"><p>جارٍ تحميل حسابات العملاء...</p></section>:<section className="admin-panel"><div className="admin-table-wrap"><table className="admin-table"><thead><tr><th>العميل / UID</th><th>البريد الإلكتروني</th><th>رقم الجوال</th><th>المدينة</th><th>تاريخ التسجيل</th><th>الحالة</th></tr></thead><tbody>{filteredCustomers.map(c=><tr key={c.id}><td><b>{c.name}</b><small>{c.id}</small></td><td>{c.email}</td><td>{c.phone}</td><td>{c.city}</td><td>{c.createdAt}</td><td><Status value={c.active?"approved":"suspended"}/></td></tr>)}{filteredCustomers.length===0&&<tr><td colSpan={6} className="admin-empty-state">لا توجد حسابات عملاء فعلية تطابق البحث. لن تظهر حسابات العرض التجريبي هنا.</td></tr>}</tbody></table></div><p className="admin-footnote">تُعرض الحسابات التي أنشأها المستخدمون فعلياً. لا نعرض بيانات تواصل أو أسماء افتراضية، ولا نعدّل حالة حساب العميل من هذه الشاشة قبل إضافة آلية تعليق آمنة عبر خدمة الإدارة.</p></section>}
    </>}
  </AdminChrome>;
}
