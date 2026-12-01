"use client";

import {useState,type ReactNode} from "react";
import Link from "next/link";

const primary=[["/provider/dashboard","الرئيسية","home"],["/provider/requests","الطلبات","orders"],["/provider/services","الخدمات","services"],["/provider/messages","المحادثات","messages"]] as const;
const more=[["/provider/availability","المواعيد والتوافر"],["/provider/finance","المستحقات والسجل المالي"],["/provider/profile","الملف والوثائق"],["/provider/subscription","الاشتراك"],["/provider/notifications","الإشعارات"],["/provider/complaints","الشكاوى والنزاعات"],["/provider/support","الدعم"],["/provider/services/new","إضافة خدمة"]] as const;
function Icon({name}:{name:string}){const shapes:Record<string,ReactNode>={home:<><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,orders:<><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></>,services:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/></>,messages:<><path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.5-4A8.3 8.3 0 0 1 3 12c0-4.7 4-8.5 9-8.5s9 3.3 9 8Z"/><path d="M8 12h8M8 15h5"/></>,more:<><circle cx="5" cy="6" r="1"/><circle cx="12" cy="6" r="1"/><circle cx="19" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="18" r="1"/><circle cx="12" cy="18" r="1"/><circle cx="19" cy="18" r="1"/></>}</Record<string,ReactNode>;return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]||shapes.more}</svg>}
export function ProviderStandaloneChrome({page,children}:{page:string;children:ReactNode}){
 const [moreOpen,setMoreOpen]=useState(false);
 const title=page==="availability"?"إدارة المواعيد والتوافر":page==="notifications"?"الإشعارات":"الدعم والشكاوى";
 return <div className="provider-shell provider-standalone-shell" dir="rtl">
  <header className="provider-topbar"><div><small>SAUDI EVENTS / مساحة مقدم الخدمة</small><strong>{title}</strong></div><div className="provider-top-actions"><Link href="/provider/dashboard">لوحة مقدم الخدمة</Link><Link href="/provider/messages">محادثاتي</Link></div></header>
  <div className="provider-standalone-content">{children}</div>
  <nav className="provider-bottom-nav" aria-label="تنقل مقدم الخدمة">
   {primary.map(([href,label,icon])=><Link key={href} href={href} className={page===href.split("/").at(-1)?"active":""}><Icon name={icon}/><small>{label}</small></Link>)}
   <button type="button" className={moreOpen||!["dashboard","requests","services","messages"].includes(page)?"active":""} aria-expanded={moreOpen} onClick={()=>setMoreOpen(value=>!value)}><Icon name="more"/><small>المزيد</small></button>
   {moreOpen&&<div className="provider-more-menu" role="menu">{more.map(([href,label])=><Link key={href} role="menuitem" href={href} onClick={()=>setMoreOpen(false)}>{label}<span aria-hidden="true">‹</span></Link>)}</div>}
  </nav>
 </div>;
}
