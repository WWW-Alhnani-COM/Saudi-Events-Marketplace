"use client";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseAuth } from "../../lib/firebase/client";
import { ProviderStandaloneChrome } from "../provider-standalone-chrome";

type Row = Record<string, unknown> & { id: string };
type Finance = { entries: Row[]; payouts: Row[]; earned: number; reserved: number; available: number; demoMode: boolean };
const money=(v:unknown)=>Number(v||0).toLocaleString("ar-SA",{minimumFractionDigits:2,maximumFractionDigits:2})+" ر.س";
const statusLabel:Record<string,string>={pending_demo:"بانتظار المراجعة",approved_demo:"مقبول تجريبياً",rejected_demo:"مرفوض تجريبياً"};

export default function ProviderFinancePage(){
 const router=useRouter();const [data,setData]=useState<Finance>({entries:[],payouts:[],earned:0,reserved:0,available:0,demoMode:true});
 const [amount,setAmount]=useState("");const [note,setNote]=useState("");const [busy,setBusy]=useState(false);const [message,setMessage]=useState("");
 useEffect(()=>{const auth=firebaseAuth;if(!auth)return;return onAuthStateChanged(auth,user=>{if(!user){router.replace("/provider/login");return;}void user.getIdToken().then(token=>fetch("/api/provider/finance",{headers:{Authorization:"Bearer "+token}})).then(async response=>{const result=await response.json();if(!response.ok)throw new Error(result.error||"تعذر تحميل السجل المالي.");return result as Finance;}).then(result=>setData(result)).catch(e=>setMessage(e instanceof Error?e.message:"تعذر تحميل السجل المالي."));});},[router]);
 const call=useCallback(async(method:"GET"|"POST",body?:Record<string,unknown>)=>{const user=firebaseAuth?.currentUser;if(!user)throw new Error("سجّل الدخول للمتابعة.");const token=await user.getIdToken();const response=await fetch("/api/provider/finance",{method,headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});const result=await response.json();if(!response.ok)throw new Error(result.error||"تعذر تنفيذ العملية.");return result;},[]);
 async function submit(e:FormEvent){e.preventDefault();setBusy(true);setMessage("");try{await call("POST",{amount:Number(amount),note});setAmount("");setNote("");setMessage("تم إرسال طلب السحب التجريبي للمراجعة. لم يتم تحويل أي أموال.");setData(await call("GET") as Finance);}catch(e){setMessage(e instanceof Error?e.message:"تعذر إرسال الطلب.");}finally{setBusy(false);}}
 return <ProviderStandaloneChrome page="finance"><main dir="rtl" className="provider-standalone-page provider-finance-page">
  <header style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:12,flexWrap:"wrap"}}><div><small>مساحة مقدم الخدمة</small><h1>المستحقات والسجل المالي</h1><p>عرض تجريبي داخلي للمبالغ المسجلة من الطلبات المكتملة.</p></div><Link href="/provider/dashboard">العودة إلى لوحة مقدم الخدمة</Link></header>
  <div role="note" style={{padding:16,border:"1px solid #d9a441",borderRadius:12,margin:"18px 0"}}><strong>تنبيه: نظام مالي تجريبي</strong><p>لا توجد بوابة دفع مرتبطة ولا تحويلات مالية فعلية. طلب السحب هنا يرسل طلب مراجعة داخلياً فقط.</p></div>
  {message&&<p role="status">{message}</p>}
  <section style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:12}}>
   {[["إجمالي المستحقات",data.earned],["طلبات محجوزة للمراجعة",data.reserved],["الرصيد التجريبي المتاح",data.available]].map(([label,value])=><article key={String(label)} style={{padding:18,border:"1px solid #ddd",borderRadius:12}}><small>{label}</small><h2>{money(value)}</h2></article>)}
  </section>
  <section style={{padding:18,border:"1px solid #ddd",borderRadius:12,marginTop:18}}><h2>طلب سحب تجريبي</h2><form onSubmit={submit} style={{display:"grid",gap:12,maxWidth:520}}><label>المبلغ بالريال<input type="number" min="0.01" max={data.available} step="0.01" required value={amount} onChange={e=>setAmount(e.target.value)} /></label><label>ملاحظات (اختياري)<textarea maxLength={1000} value={note} onChange={e=>setNote(e.target.value)}/></label><button disabled={busy||data.available<=0}>{busy?"جارٍ الإرسال...":"إرسال طلب السحب للمراجعة"}</button></form></section>
  <section style={{padding:18,border:"1px solid #ddd",borderRadius:12,marginTop:18}}><h2>طلبات السحب</h2>{data.payouts.map(p=><article key={p.id} style={{padding:"12px 0",borderBottom:"1px solid #eee"}}><strong>{money(p.amount)}</strong> · {statusLabel[String(p.status)]||String(p.status)}<small style={{display:"block"}}>{String(p.notice||"لا يوجد تحويل فعلي.")}</small></article>)}{!data.payouts.length&&<p>لا توجد طلبات سحب.</p>}</section>
  <section style={{padding:18,border:"1px solid #ddd",borderRadius:12,marginTop:18}}><h2>السجل المالي للطلبات المكتملة</h2><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr><th>الطلب</th><th>الإجمالي</th><th>العمولة</th><th>صافي المستحق</th><th>حالة السجل</th></tr></thead><tbody>{data.entries.map(x=><tr key={x.id}><td>{String(x.orderId||x.id)}</td><td>{money(x.grossAmount)}</td><td>{money(x.commissionAmount)}</td><td>{money(x.providerNetAmount)}</td><td>مسجل تجريبياً</td></tr>)}{!data.entries.length&&<tr><td colSpan={5}>لا توجد مستحقات مسجلة بعد.</td></tr>}</tbody></table></div></section>
 </main></ProviderStandaloneChrome>;
}
