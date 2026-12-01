"use client";

import { useCallback, useEffect, useState } from "react";
import { firebaseAuth } from "../../lib/firebase/client";
import { AdminChrome } from "../admin-chrome";

type FinanceData = {
  config?: { commissionRatePercent?: number | null; commissionRateBps?: number | null; reconcileCursor?: string | null; reconcileRateBps?: number | null };
  entries: Array<Record<string, unknown> & { id: string }>;
  payouts: Array<Record<string, unknown> & { id: string }>;
  invoices: Array<Record<string, unknown> & { id: string }>;
  expenses: Array<Record<string, unknown> & { id: string }>;
  auditLogs: Array<Record<string, unknown> & { id: string }>;
  completedOrders: number;
  completedOrdersMayHaveMore?: boolean;
};
const money = (value: unknown) => Number(value || 0).toLocaleString("ar-SA", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " ر.س";
const payoutLabel: Record<string,string> = { pending_demo: "بانتظار المراجعة", approved_demo: "مقبول تجريبياً", rejected_demo: "مرفوض تجريبياً" };

export function FinanceWorkspace() {
  const [data,setData] = useState<FinanceData>({entries:[],payouts:[],invoices:[],expenses:[],auditLogs:[],completedOrders:0});
  const [rate,setRate] = useState("0");
  const [notice,setNotice] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const [expenseTitle,setExpenseTitle] = useState("");
  const [expenseAmount,setExpenseAmount] = useState("");
  const [expenseCategory,setExpenseCategory] = useState("operations");
  const [expenseNote,setExpenseNote] = useState("");
  const request = useCallback(async (method:"GET"|"POST",body?:Record<string,unknown>) => {
    const user = firebaseAuth?.currentUser;
    if (!user) throw new Error("سجل الدخول بحساب إداري أولاً.");
    const token = await user.getIdToken();
    const response = await fetch("/api/admin/finance",{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "تعذر تنفيذ العملية.");
    return result;
  },[]);
  useEffect(() => {
    let active = true;
    request("GET").then(raw => {
      if (!active) return;
      const result = raw as FinanceData;
      setData(result);
      setRate(String(result.config?.commissionRatePercent ?? 0));
    }).catch(e => {
      if (active) setError(e instanceof Error ? e.message : "تعذر تحميل البيانات المالية.");
    });
    return () => { active = false; };
  }, [request]);
  const grossTotal = data.entries.reduce((sum,row)=>sum+Number(row.grossAmount||0),0);
  const commissionTotal = data.entries.reduce((sum,row)=>sum+Number(row.commissionAmount||0),0);
  const expenseTotal = data.expenses.reduce((sum,row)=>sum+Number(row.amount||0),0);
  const reconciliationInProgress = Boolean(data.config?.reconcileCursor);
  async function act(body:Record<string,unknown>,success:string) {
    setBusy(true);setError("");setNotice("");
    try { await request("POST",body);setNotice(success);const result=await request("GET") as FinanceData;setData(result);setRate(String(result.config?.commissionRatePercent ?? 0)); }
    catch(e) { setError(e instanceof Error?e.message:"تعذر تنفيذ العملية."); }
    finally { setBusy(false); }
  }
  return <AdminChrome page="finance"><main className="ops-page" dir="rtl">
    <header className="ops-header"><div><small>الإدارة / الشؤون المالية</small><h1>الإدارة المالية التجريبية</h1><p>دفتر داخلي للمبالغ والعمولات والفواتير وطلبات السحب. لا توجد عمليات تحصيل أو تحويل أموال حقيقية.</p></div></header>
    <div className="ops-warning" role="note"><strong>وضع تجريبي فقط</strong><p>بوابات الدفع غير مرتبطة. الفواتير مسودات داخلية غير ضريبية، وقرارات السحب لا تنفذ تحويلات مالية.</p></div>
    {error&&<p className="ops-warning" role="alert">{error}</p>}{notice&&<p className="ops-info" role="status">{notice}</p>}
    <section className="ops-panel" style={{marginBottom:20}}>
      <h2>إعداد عمولة المنصة</h2><p>لا تُنشأ مستحقات حتى تحدد نسبة العمولة. يمكن ضبطها بين 0% و50%، وتطبق عند إنشاء السجلات المالية للطلبات المكتملة.</p>
      <form onSubmit={e=>{e.preventDefault();void act({action:"set_commission",commissionRatePercent:Number(rate)},"تم حفظ نسبة العمولة.");}} style={{display:"flex",gap:12,alignItems:"end",flexWrap:"wrap"}}>
        <label>نسبة العمولة (%)<input type="number" min="0" max="50" step="0.01" value={rate} onChange={e=>setRate(e.target.value)} required /></label>
        <button type="submit" disabled={busy}>حفظ النسبة</button>
      </form>
      <p>النسبة الحالية: <strong>{data.config?.commissionRatePercent == null ? "لم تُحدد بعد" : String(data.config.commissionRatePercent)+"%"}</strong></p>
    </section>
    <section className="ops-metrics">
      <article className="ops-metric"><span>طلبات مكتملة قابلة للمراجعة</span><strong>{data.completedOrders}</strong><small>{data.completedOrdersMayHaveMore ? "يعرض أول 500 طلب فقط" : "عدد الطلبات التي ظهرت في الاستعلام"}</small></article>
      <article className="ops-metric"><span>سجلات مالية</span><strong>{data.entries.length}</strong><small>دفتر تجريبي داخلي</small></article>
      <article className="ops-metric"><span>الفواتير التجريبية</span><strong>{data.invoices.length}</strong><small>مسودات غير ضريبية</small></article>
      <article className="ops-metric"><span>طلبات السحب</span><strong>{data.payouts.length}</strong><small>لا يوجد تحويل أموال</small></article>
      <article className="ops-metric"><span>إجمالي قيمة الطلبات المسجلة</span><strong>{money(grossTotal)}</strong><small>طلبات مكتملة فقط</small></article>
      <article className="ops-metric"><span>إيرادات العمولة التجريبية</span><strong>{money(commissionTotal)}</strong><small>ليست أموالاً محصلة</small></article>
      <article className="ops-metric"><span>المصروفات التجريبية</span><strong>{money(expenseTotal)}</strong><small>سجلات داخلية فقط</small></article>
      <article className="ops-metric"><span>صافي العمولة بعد المصروفات</span><strong>{money(commissionTotal-expenseTotal)}</strong><small>مؤشر محاسبي تجريبي</small></article>
    </section>
    <section className="ops-panel" style={{marginTop:20}}>
      <h2>إنشاء السجلات المالية للطلبات المكتملة</h2><p>يعالج الطلبات المكتملة على دفعات من 100 طلب، وينشئ سجلاً مالياً وفاتورة تجريبية لكل طلب لم يسبق تسجيله. لا تتغير حالة الطلب ولا تُسجل عملية دفع. تبقى نسبة العمولة ثابتة طوال دورة المعالجة.</p>
      {reconciliationInProgress&&<p role="status">توجد دفعات سابقة قيد الاستكمال؛ ستتابع العملية من آخر طلب تمت معالجته.</p>}
      <button type="button" disabled={busy||data.completedOrders===0||data.config?.commissionRateBps==null} onClick={()=>void act({action:"reconcile_completed"},"تمت معالجة دفعة الطلبات المكتملة. استكمل الدفعة التالية إذا بقيت طلبات.")}>{busy?"جارٍ التنفيذ...":reconciliationInProgress?"استكمال الدفعة التالية":"بدء معالجة الطلبات المكتملة"}</button>
    </section>
    <section className="ops-panel" style={{marginTop:20}}><h2>تسجيل مصروف تشغيلي تجريبي</h2><p>يُسجل المصروف في الدفتر الداخلي فقط ولا ينفذ دفعاً أو حركة بنكية.</p><form onSubmit={e=>{e.preventDefault();void act({action:"add_expense",title:expenseTitle,amount:Number(expenseAmount),category:expenseCategory,note:expenseNote},"تم تسجيل المصروف التجريبي.");setExpenseTitle("");setExpenseAmount("");setExpenseNote("");}} style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12,alignItems:"end"}}><label>وصف المصروف<input required maxLength={120} value={expenseTitle} onChange={e=>setExpenseTitle(e.target.value)}/></label><label>المبلغ بالريال<input required type="number" min="0.01" step="0.01" value={expenseAmount} onChange={e=>setExpenseAmount(e.target.value)}/></label><label>التصنيف<select value={expenseCategory} onChange={e=>setExpenseCategory(e.target.value)}><option value="operations">تشغيل</option><option value="marketing">تسويق</option><option value="support">دعم</option><option value="other">أخرى</option></select></label><label>ملاحظات<input maxLength={1000} value={expenseNote} onChange={e=>setExpenseNote(e.target.value)}/></label><button disabled={busy}>حفظ المصروف</button></form><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>الوصف</th><th>التصنيف</th><th>المبلغ</th><th>التاريخ</th></tr></thead><tbody>{data.expenses.map(x=><tr key={x.id}><td>{String(x.title||"—")}</td><td>{String(x.category||"—")}</td><td>{money(x.amount)}</td><td>{x.createdAt&&typeof x.createdAt==="object"&&"toDate" in x.createdAt?(x.createdAt as {toDate:()=>Date}).toDate().toLocaleString("ar-SA"):"—"}</td></tr>)}{!data.expenses.length&&<tr><td colSpan={4}>لا توجد مصروفات مسجلة.</td></tr>}</tbody></table></div></section>
    <section className="ops-panel" style={{marginTop:20}}><h2>طلبات السحب التجريبية</h2><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>مقدم الخدمة</th><th>المبلغ</th><th>الحالة</th><th>التاريخ</th><th>الإجراء</th></tr></thead><tbody>
      {data.payouts.map(p=><tr key={p.id}><td>{String(p.providerName||p.providerUid||"—")}</td><td>{money(p.amount)}</td><td>{payoutLabel[String(p.status)]||String(p.status||"—")}</td><td>{p.createdAt&&typeof p.createdAt==="object"&&"toDate" in p.createdAt?(p.createdAt as {toDate:()=>Date}).toDate().toLocaleString("ar-SA"):"—"}</td><td>{p.status==="pending_demo"?<><button disabled={busy} onClick={()=>void act({action:"decide_payout",payoutId:p.id,decision:"approved_demo"},"تم قبول الطلب تجريبياً دون تحويل.")}>قبول تجريبي</button> <button disabled={busy} onClick={()=>void act({action:"decide_payout",payoutId:p.id,decision:"rejected_demo"},"تم رفض الطلب تجريبياً.")}>رفض</button></>:"—"}</td></tr>)}
      {!data.payouts.length&&<tr><td colSpan={5}>لا توجد طلبات سحب.</td></tr>}
    </tbody></table></div></section>
    <section className="ops-panel" style={{marginTop:20}}><h2>الفواتير التجريبية</h2><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>رقم المستند</th><th>الطلب</th><th>العميل</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>{data.invoices.map(x=><tr key={x.id}><td>{String(x.invoiceNumber||x.id)}</td><td>{String(x.orderId||"—")}</td><td>{String(x.customerName||x.customerUid||"—")}</td><td>{money(x.grossAmount)}</td><td>مسودة تجريبية · غير ضريبية</td></tr>)}{!data.invoices.length&&<tr><td colSpan={5}>لا توجد فواتير تجريبية بعد.</td></tr>}</tbody></table></div></section>
    <section className="ops-panel" style={{marginTop:20}}><h2>سجل تدقيق الشؤون المالية</h2><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>الإجراء</th><th>المنفذ</th><th>المعرف المرتبط</th><th>التفاصيل</th><th>التاريخ</th></tr></thead><tbody>{data.auditLogs.map(x=><tr key={x.id}><td>{String(x.action||"—")}</td><td>{String(x.actorUid||"—")}</td><td>{String(x.entityId||"—")}</td><td>{JSON.stringify(x.details||{})}</td><td>{x.createdAt&&typeof x.createdAt==="object"&&"toDate" in x.createdAt?(x.createdAt as {toDate:()=>Date}).toDate().toLocaleString("ar-SA"):"—"}</td></tr>)}{!data.auditLogs.length&&<tr><td colSpan={5}>لا توجد أحداث تدقيق مالية.</td></tr>}</tbody></table></div></section>
    <section className="ops-panel" style={{marginTop:20}}><h2>آخر السجلات المالية</h2><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>رقم الطلب</th><th>مقدم الخدمة</th><th>الإجمالي</th><th>العمولة</th><th>صافي المستحق</th><th>حالة الدفع</th></tr></thead><tbody>
      {data.entries.map(x=><tr key={x.id}><td>{String(x.orderId||x.id)}</td><td>{String(x.providerName||x.providerUid||"—")}</td><td>{money(x.grossAmount)}</td><td>{money(x.commissionAmount)}</td><td>{money(x.providerNetAmount)}</td><td>غير مرتبط</td></tr>)}
      {!data.entries.length&&<tr><td colSpan={6}>لم تُنشأ سجلات مالية بعد.</td></tr>}
    </tbody></table></div></section>
  </main></AdminChrome>;
}
