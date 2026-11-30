"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged } from "firebase/auth";
import { firebaseAuth } from "../../lib/firebase/client";
type Row=Record<string,unknown>&{id:string};
type Finance={invoices:Row[];entries:Row[];paymentStatus:string;notice:string};
const money=(v:unknown)=>Number(v||0).toLocaleString("ar-SA",{minimumFractionDigits:2,maximumFractionDigits:2})+" ر.س";
export default function CustomerPaymentsPage(){
 const router=useRouter();
 const [uid,setUid]=useState("");const [data,setData]=useState<Finance>({invoices:[],entries:[],paymentStatus:"not_connected",notice:""});
 const [message,setMessage]=useState("");
 useEffect(()=>{const auth=firebaseAuth;if(!auth)return;return onAuthStateChanged(auth,user=>{if(!user){router.replace("/account?mode=login&type=customer");return;}setUid(user.uid);});},[router]);
 useEffect(()=>{if(!uid)return;void (async()=>{try{const user=firebaseAuth?.currentUser;if(!user)return;const token=await user.getIdToken();const response=await fetch("/api/customer/finance",{headers:{Authorization:"Bearer "+token}});const result=await response.json();if(!response.ok)throw new Error(result.error||"تعذر تحميل البيانات.");setData(result as Finance);}catch(e){setMessage(e instanceof Error?e.message:"تعذر تحميل السجل المالي.");}})();},[uid]);
 return <main dir="rtl" style={{maxWidth:1000,margin:"32px auto",padding:"0 18px"}}><header style={{display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12}}><div><small>مساحة العميل</small><h1>المدفوعات والفواتير</h1></div><Link href="/account/dashboard">العودة إلى مساحة العميل</Link></header>
  <div role="note" style={{padding:16,border:"1px solid #d9a441",borderRadius:12,margin:"18px 0"}}><strong>الدفع الإلكتروني غير متاح حالياً</strong><p>{data.notice||"لم يتم ربط المنصة ببوابات الدفع الإلكتروني المعتمدة. جميع السجلات تجريبية ولا تمثل عمليات سداد فعلية."}</p></div>
  {message&&<p role="alert">{message}</p>}
  <section style={{padding:18,border:"1px solid #ddd",borderRadius:12}}><h2>الفواتير التجريبية</h2><div style={{overflowX:"auto"}}><table style={{width:"100%",borderCollapse:"collapse"}}><thead><tr><th>رقم المستند</th><th>الإجمالي</th><th>الحالة</th></tr></thead><tbody>{data.invoices.map(x=><tr key={x.id}><td>{String(x.invoiceNumber||x.id)}</td><td>{money(x.grossAmount)}</td><td>مسودة تجريبية · غير مدفوع</td></tr>)}{!data.invoices.length&&<tr><td colSpan={3}>لا توجد فواتير تجريبية مرتبطة بطلبات مكتملة حتى الآن.</td></tr>}</tbody></table></div></section>
  <section style={{padding:18,border:"1px solid #ddd",borderRadius:12,marginTop:18}}><h2>سجل الطلبات المالي</h2>{data.entries.map(x=><article key={x.id} style={{padding:"12px 0",borderBottom:"1px solid #eee"}}><strong>{String(x.description||"طلب خدمة")}</strong><small style={{display:"block"}}>رقم الطلب: {String(x.orderId||x.id)} · الإجمالي: {money(x.grossAmount)}</small><small>حالة الدفع: غير مرتبط ببوابة دفع</small></article>)}{!data.entries.length&&<p>لا توجد سجلات مالية بعد.</p>}</section>
 </main>;
}
