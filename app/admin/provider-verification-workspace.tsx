"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { collection, getDocs, limit, query } from "firebase/firestore";
import { AdminChrome } from "./admin-chrome";
import { firebaseAuth, firestore } from "../lib/firebase/client";

type VerificationDocument = { type?: string; label?: string; url?: string; storagePath?: string; fileName?: string; status?: string };
type ProviderVerification = {
  uid: string; name: string; email: string; phone: string; city: string;
  businessName: string; accountType: string; status: string; documents: VerificationDocument[];
  legacyDocumentUrl: string; reason: string; verificationMode: string;
};
const labels: Record<string,string> = {
  pending: "بانتظار التوثيق", pending_manual_review: "بانتظار التوثيق",
  verified: "موثّق تجريبياً", rejected: "يحتاج إلى استكمال الوثائق", not_uploaded: "لم تُرفع وثائق",
};
const documentTypes: Record<string,string> = {
  commercial_register: "السجل التجاري", freelance_certificate: "وثيقة العمل الحر",
  national_id: "إثبات الهوية", other: "وثيقة أخرى",
};

export function ProviderVerificationWorkspace() {
  const [rows,setRows] = useState<ProviderVerification[]>([]);
  const [search,setSearch] = useState("");
  const [status,setStatus] = useState("all");
  const [loading,setLoading] = useState(true);
  const [busyUid,setBusyUid] = useState("");
  const [error,setError] = useState("");
  const [notice,setNotice] = useState("");

  const load = useCallback(async () => {
    if (!firestore) { setError("تعذر الاتصال بالخدمة حالياً."); setLoading(false); return; }
    setLoading(true); setError("");
    try {
      const [applications,providers] = await Promise.all([
        getDocs(query(collection(firestore,"providerApplications"),limit(500))),
        getDocs(query(collection(firestore,"providers"),limit(500))),
      ]);
      const providerMap = new Map(providers.docs.map(item => [String(item.data().ownerUid || item.id),item.data()]));
      const mapped = applications.docs.filter(item => { const app = item.data(); const uid = String(app.ownerUid || item.id); const provider = providerMap.get(uid); return app.status === "approved" || provider?.status === "approved"; }).map(item => {
        const app = item.data();
        const uid = String(app.ownerUid || item.id);
        const provider: Record<string, unknown> = providerMap.get(uid) || {};
        const rawDocs = Array.isArray(app.documents) ? app.documents as VerificationDocument[] : [];
        const applicationDocs = rawDocs.length ? rawDocs : (typeof app.documentStoragePath === "string" && app.documentStoragePath ? [{ type: "commercial_register", label: "وثيقة النشاط", storagePath: app.documentStoragePath }] : []);
        return {
          uid, name: String(app.displayName || provider.displayName || "مقدم خدمة"),
          email: String(app.email || provider.email || ""), phone: String(app.phone || provider.phone || ""),
          city: String(app.city || provider.city || ""), businessName: String(app.businessName || provider.businessName || ""),
          accountType: String(app.accountType || provider.accountType || "individual"),
          status: (() => { const current = String(app.verificationStatus || provider.verificationStatus || "pending"); const hasDocs = applicationDocs.length > 0 || Boolean(app.documentUrl || provider.documentUrl); return current === "pending" && !hasDocs ? "not_uploaded" : current; })(),
          documents: applicationDocs, legacyDocumentUrl: String(app.documentUrl || provider.documentUrl || ""),
          reason: String(app.verificationReason || provider.verificationReason || ""),
          verificationMode: String(app.verificationMode || provider.verificationMode || ""),
        } satisfies ProviderVerification;
      });
      const knownUids = new Set(mapped.map(row => row.uid));
      const providerOnly = providers.docs.filter(item => !knownUids.has(String(item.data().ownerUid || item.id))).map(item => {
        const data = item.data();
        return {
          uid: String(data.ownerUid || item.id), name: String(data.displayName || "مقدم خدمة"),
          email: String(data.email || ""), phone: String(data.phone || ""), city: String(data.city || ""),
          businessName: String(data.businessName || ""), accountType: String(data.accountType || "individual"),
          status: (() => { const docs = Array.isArray(data.documents) ? data.documents as VerificationDocument[] : (typeof data.documentStoragePath === "string" && data.documentStoragePath ? [{ type: "commercial_register", label: "وثيقة النشاط", storagePath: data.documentStoragePath }] : []); const current = String(data.verificationStatus || "pending"); return current === "pending" && !docs.length && !data.documentUrl ? "not_uploaded" : current; })(),
          documents: Array.isArray(data.documents) ? data.documents as VerificationDocument[] : (typeof data.documentStoragePath === "string" && data.documentStoragePath ? [{ type: "commercial_register", label: "وثيقة النشاط", storagePath: data.documentStoragePath }] : []),
          legacyDocumentUrl: String(data.documentUrl || ""), reason: String(data.verificationReason || ""), verificationMode: String(data.verificationMode || ""),
        } satisfies ProviderVerification;
      });
      setRows([...mapped,...providerOnly].sort((a,b) => (a.status === "verified" ? 1 : 0) - (b.status === "verified" ? 1 : 0)));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "تعذر تحميل طلبات التوثيق.");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => { void load(); },0); return () => window.clearTimeout(timer); },[load]);

  const filtered = useMemo(() => rows.filter(row => {
    const term = [row.name,row.businessName,row.email,row.phone,row.city,row.uid].join(" ").toLowerCase();
    return term.includes(search.toLowerCase()) && (status === "all" || (status === "pending" ? row.status !== "verified" : row.status === status));
  }),[rows,search,status]);

  async function openDocument(row: ProviderVerification, document: VerificationDocument) {
    if (document.url) { window.open(document.url,"_blank","noopener,noreferrer"); return; }
    if (!document.storagePath || !firebaseAuth?.currentUser) { setError("تعذر العثور على مسار الوثيقة."); return; }
    const preview = window.open("about:blank","_blank");
    if (!preview) { setError("اسمح بفتح النوافذ المنبثقة لعرض الوثائق."); return; }
    try {
      const token = await firebaseAuth.currentUser.getIdToken();
      const response = await fetch("/api/admin/providers/document-url",{
        method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({uid:row.uid,storagePath:document.storagePath}),
      });
      const result = await response.json() as {url?:string;error?:string};
      if (!response.ok || !result.url) throw new Error(result.error || "تعذر إنشاء رابط آمن للوثيقة.");
      preview.location.href = result.url;
    } catch (cause) { preview.close(); setError(cause instanceof Error ? cause.message : "تعذر فتح الوثيقة."); }
  }

  async function act(row: ProviderVerification, decision: "verified" | "rejected") {
    if (!firebaseAuth?.currentUser) { setError("انتهت جلسة الإدارة؛ سجّل الدخول مجدداً."); return; }
    let reason = "";
    if (decision === "verified") {
      const hasDocs = row.documents.length > 0 || Boolean(row.legacyDocumentUrl);
      const confirmation = hasDocs
        ? "هل تؤكد اعتماد الحساب يدوياً ضمن المرحلة التجريبية؟ هذا لا يمثل تحققاً حكومياً من السجل التجاري أو الهوية."
        : "لم يرفع مقدم الخدمة أي مستندات. هل تريد اعتماد الحساب تجريبياً من الإدارة؟ لن يعتبر ذلك تحققاً حكومياً من السجل التجاري أو الهوية.";
      if (!window.confirm(confirmation)) return;
    } else {
      reason = window.prompt("سبب رفض الوثائق أو المطلوب استكماله:","يرجى رفع وثيقة واضحة وسارية.") || "";
      if (!reason.trim()) return;
    }
    setBusyUid(row.uid); setError(""); setNotice("");
    try {
      const token = await firebaseAuth.currentUser.getIdToken();
      const response = await fetch("/api/admin/providers/verification",{
        method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
        body:JSON.stringify({uid:row.uid,decision,reason}),
      });
      const result = await response.json() as {error?:string};
      if (!response.ok) throw new Error(result.error || "تعذر تنفيذ إجراء التوثيق.");
      setNotice(decision === "verified" ? "تم اعتماد الحساب تجريبياً وتفعيل إمكانات مقدم الخدمة. لم يتم التحقق حكومياً من السجل التجاري أو الهوية." : "تم تسجيل الملاحظات وإعادة الحساب لاستكمال الوثائق.");
      await load();
    } catch (cause) { setError(cause instanceof Error ? cause.message : "تعذر تنفيذ الإجراء."); }
    finally { setBusyUid(""); }
  }

  return <AdminChrome page="verifications"><main className="ops-page admin-verification-page" dir="rtl">
    <header className="ops-header"><div><small>إدارة الحسابات / التحقق من الهوية والنشاط</small><h1>توثيق مقدمي الخدمات</h1><p>مراجعة الوثائق المقدمة واعتماد الحسابات يدوياً.</p></div><button type="button" className="ops-refresh-button" disabled={loading} onClick={() => void load()}>{loading ? "جارٍ التحديث…" : "تحديث القائمة"}</button></header>
    <aside className="verification-manual-note"><strong>آلية الاعتماد الحالية – تجريبية</strong><p>يمكن للإدارة اعتماد حساب مقدم الخدمة حتى عند عدم رفع مستندات، لأغراض اختبار المنصة فقط. تظهر الحالة على أنها «موثّق تجريبياً»، ولا تعني التحقق من السجل التجاري أو الهوية الوطنية لدى الجهات الحكومية. تكامل التحقق الرسمي غير مفعّل حالياً وسيتم بحثه بعد انتهاء التجربة.</p></aside>
    {error && <div className="admin-alert"><strong>تعذر إكمال العملية</strong><span>{error}</span></div>}
    {notice && <div className="admin-alert soft"><strong>تم تحديث الحالة</strong><span>{notice}</span></div>}
    <section className="verification-filters">
      <input value={search} onChange={event => setSearch(event.target.value)} placeholder="ابحث باسم مقدم الخدمة أو البريد أو النشاط أو المدينة"/>
      <select value={status} onChange={event => setStatus(event.target.value)}><option value="all">جميع الحسابات</option><option value="pending">بانتظار التوثيق</option><option value="verified">موثّق</option><option value="rejected">يحتاج إلى استكمال</option><option value="not_uploaded">لم تُرفع وثائق</option></select>
      <span>الحسابات: {filtered.length}</span>
    </section>
    {loading ? <section className="admin-panel"><p>جارٍ تحميل حسابات مقدمي الخدمات...</p></section> :
      <section className="admin-panel"><div className="admin-table-wrap"><table className="admin-table verification-table">
        <thead><tr><th>مقدم الخدمة</th><th>بيانات النشاط</th><th>الوثائق المرفوعة</th><th>حالة التوثيق</th><th>إجراء التوثيق</th></tr></thead>
        <tbody>{filtered.map(row => <tr key={row.uid}>
          <td><b>{row.name}</b><small>{row.email}</small><small>{row.phone}</small><small>UID: {row.uid}</small></td>
          <td>{row.businessName || "—"}<small>{row.accountType === "business" ? "شركة / مؤسسة" : "فرد مستقل"} · {row.city || "—"}</small></td>
          <td><div className="verification-documents">
            {row.documents.map((doc,index) => <button key={index} type="button" className="verification-document-button" onClick={() => void openDocument(row,doc)}>{doc.label || documentTypes[String(doc.type)] || "وثيقة مرفوعة"} ↗</button>)}
            {row.legacyDocumentUrl && <a href={row.legacyDocumentUrl} target="_blank" rel="noreferrer">وثيقة النشاط السابقة ↗</a>}
            {!row.documents.length && !row.legacyDocumentUrl && <span>لم يرفع مستندات بعد</span>}
          </div></td>
          <td><span className={"admin-status "+(row.status === "verified" ? "good" : row.status === "rejected" ? "bad" : "wait")}>{labels[row.status] || "بانتظار المراجعة"}</span>{row.reason && <small className="verification-reason">{row.reason}</small>}</td>
          <td><div className="admin-row-actions verification-actions">
            {row.status !== "verified" ? <><button className="admin-primary" disabled={busyUid === row.uid} onClick={() => void act(row,"verified")}>{busyUid === row.uid ? "جارٍ التنفيذ…" : "اعتماد التوثيق"}</button><button className="admin-secondary" disabled={busyUid === row.uid} onClick={() => void act(row,"rejected")}>إعادة لاستكمال الوثائق</button></> : <span className="verification-complete">تم التوثيق</span>}
          </div></td>
        </tr>)}{filtered.length === 0 && <tr><td colSpan={5} className="admin-empty-state">لا توجد حسابات مطابقة للبحث.</td></tr>}</tbody>
      </table></div></section>}
  </main></AdminChrome>;
}
