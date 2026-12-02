"use client";

import Link from "next/link";

export default function ProviderError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 const permissionIssue=/missing or insufficient permissions|permission-denied/i.test(error.message||"");
 return <main className="provider-content" dir="rtl" style={{minHeight:"60vh",display:"grid",placeItems:"center"}}>
  <section className="provider-panel" role="alert" style={{width:"min(100%,560px)",textAlign:"center"}}>
   <h1 style={{margin:"0 0 10px",fontSize:"1.35rem"}}>تعذر تحميل هذا القسم</h1>
   <p style={{color:"var(--muted,#66756d)",lineHeight:1.8}}>{permissionIssue?"تعذر الوصول إلى بعض بيانات هذا القسم. تحقق من صلاحية حساب مقدم الخدمة وارتباط السجلات بالنشاط، ثم أعد المحاولة.":"حدث خطأ أثناء عرض الصفحة. يمكنك إعادة المحاولة أو العودة إلى لوحة مقدم الخدمة."}</p>
   {error.digest&&<small style={{display:"block",marginBottom:14,color:"var(--muted,#66756d)"}}>رمز الخطأ: {error.digest}</small>}
   <div style={{display:"flex",justifyContent:"center",gap:10,flexWrap:"wrap"}}>
    <button className="provider-primary-btn" type="button" onClick={()=>reset()}>إعادة المحاولة</button>
    <Link className="provider-primary-btn compact" href="/provider/dashboard">العودة للوحة التحكم</Link>
   </div>
  </section>
 </main>;
}
