"use client";

import Link from "next/link";

export default function ProviderError({error,reset}:{error:Error&{digest?:string};reset:()=>void}){
 return <main className="provider-content provider-route-error" dir="rtl">
  <section className="provider-panel provider-route-error-card" role="alert">
   <h1 style={{margin:"0 0 10px",fontSize:"1.35rem"}}>تعذر تحميل هذا القسم</h1>
   <p style={{color:"var(--muted,#66756d)",lineHeight:1.8}}>حدث خطأ أثناء عرض الصفحة. يمكنك إعادة المحاولة أو العودة إلى لوحة مقدم الخدمة.</p>
   {error.digest&&<small style={{display:"block",marginBottom:14,color:"var(--muted,#66756d)"}}>رمز الخطأ: {error.digest}</small>}
   <div className="provider-form-actions">
    <button className="provider-primary-btn" type="button" onClick={()=>reset()}>إعادة المحاولة</button>
    <Link className="provider-primary-btn compact" href="/provider/dashboard">العودة للوحة التحكم</Link>
   </div>
  </section>
 </main>;
}
