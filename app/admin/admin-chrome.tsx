"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { firebaseAuth } from "../lib/firebase/client";

const items = [
  ["/admin/dashboard","نظرة عامة","⌂"],
  ["/admin/providers","مقدمو الخدمات","♙"],
  ["/admin/verifications","توثيق مقدمي الخدمات","✓"],
  ["/admin/customers","العملاء","♧"],
  ["/admin/categories","التصنيفات","▦"],
  ["/admin/subscriptions","الاشتراكات","◇"],
  ["/admin/orders","الطلبات والحجوزات","▤"],
  ["/admin/services","مراجعة الخدمات","▦"],
  ["/admin/content","المحتوى والإعلانات","▣"],
  ["/admin/notifications","الإشعارات","♢"],
  ["/admin/team","إدارة المشرفين","♙"],
  ["/admin/operations","مركز الأداء والتتبع","◉"],
  ["/admin/finance","الإدارة المالية التجريبية","ر.س"],
  ["/admin/support","الدعم والشكاوى","♡"],
  ["/admin/reviews","مراجعة التقييمات","★"],
  ["/admin/audit","سجل التدقيق","≡"],
] as const;

export function AdminChrome({ page, children }: { page: string; children: ReactNode }) {
  const [mobileOpen,setMobileOpen]=useState(false);
  const [collapsed,setCollapsed]=useState(false);
  const router=useRouter();
  async function logout(){
    if(!firebaseAuth)return;
    try{await signOut(firebaseAuth);router.replace("/admin/login");}
    catch{window.alert("تعذر تسجيل الخروج حالياً. حاول مرة أخرى.");}
  }
  const active=page==="dashboard"?"/admin/dashboard":"/admin/"+page;

  return <div className="admin-shell" dir="rtl">
    <aside className={"admin-sidebar "+(collapsed?"is-collapsed ":"")+(mobileOpen?"is-mobile-open":"")}>
      <div className="admin-sidebar-brand">
        <Link href="/" className="brand admin-sidebar-wordmark"><span className="brand-mark">✳</span>{!collapsed&&<span><strong>SAUDI EVENTS</strong><small>DASHBOARD</small></span>}</Link>
        <button type="button" className="admin-sidebar-collapse" onClick={()=>setCollapsed(v=>!v)} aria-label={collapsed?"توسيع القائمة":"طي القائمة"}>{collapsed?"⇤":"⇥"}</button>
        <button type="button" className="admin-sidebar-close" onClick={()=>setMobileOpen(false)} aria-label="إغلاق القائمة">×</button>
      </div>
      {!collapsed&&<div className="admin-sidebar-caption">القائمة الرئيسية</div>}
      <nav aria-label="قائمة لوحة الإدارة">{items.map(([href,label,icon])=><Link key={href} href={href} title={collapsed?label:undefined} aria-current={active===href?"page":undefined} className={active===href?"active":""} onClick={()=>setMobileOpen(false)}><span aria-hidden="true">{icon}</span>{!collapsed&&label}</Link>)}</nav>
      <div className="admin-sidebar-bottom">
        <div className="admin-sidebar-account"><span className="admin-online-dot"/>{!collapsed&&<span>مدير النظام<small>SAUDI EVENTS</small></span>}</div>
        {!collapsed&&<Link href="/" onClick={()=>setMobileOpen(false)} className="admin-sidebar-home">العودة إلى الموقع <span>↗</span></Link>}
      </div>
    </aside>
    {mobileOpen&&<button type="button" className="admin-sidebar-backdrop" onClick={()=>setMobileOpen(false)} aria-label="إغلاق القائمة الجانبية"/>}
    <section className={"admin-main "+(collapsed?"is-collapsed":"")}>
      <header className="admin-topbar">
        <div className="admin-topbar-heading"><button type="button" className="admin-menu-trigger" onClick={()=>{setCollapsed(false);setMobileOpen(true)}} aria-label="فتح القائمة">☰</button></div>
        <Link href="/admin/dashboard" className="admin-header-brand" aria-label="Saudi Events Dashboard"><span className="brand-mark">✳</span><span><strong>DASHBOARD</strong><small>SAUDI EVENTS</small></span></Link>
        <div className="admin-topbar-actions"><span className="admin-demo-label">بيانات تشغيلية</span><button type="button" className="admin-topbar-logout" onClick={()=>void logout()}><span aria-hidden="true">↪</span> تسجيل الخروج</button></div>
      </header>
      <div className="admin-content admin-shared-content">{children}</div>
    </section>
  </div>;
}
