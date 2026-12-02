"use client";

import type {ReactNode} from "react";
import Link from "next/link";

const sections=[
 ["/provider/dashboard","الرئيسية","home"],
 ["/provider/profile","الوثائق والتوثيق","profile"],
 ["/provider/business-profile","الملف التجاري","profile"],
 ["/provider/analytics","تحليلات النشاط","analytics"],
 ["/provider/services","إدارة الخدمات","services"],
 ["/provider/products","إدارة المنتجات","products"],
 ["/provider/customers","العملاء","customers"],
 ["/provider/reviews","التقييمات والمراجعات","reviews"],
 ["/provider/services/new","إضافة خدمة","new"],
 ["/provider/requests","الطلبات والحجوزات","orders"],
 ["/provider/quotes","عروض الأسعار","quotes"],
 ["/provider/availability","المواعيد والتوافر","calendar"],
 ["/provider/subscription","الاشتراك","subscription"],
 ["/provider/finance","المستحقات والسجل المالي","wallet"],
 ["/provider/messages","المحادثات","messages"],
 ["/provider/notifications","الإشعارات","bell"],
 ["/provider/complaints","الشكاوى والنزاعات","support"],
 ["/provider/support","الدعم","support"],
 ["/provider/settings","إعدادات الحساب","profile"],
] as const;
const primary=sections.filter(([href])=>["/provider/dashboard","/provider/requests","/provider/services","/provider/messages"].includes(href));
function Icon({name}:{name:string}){
 const shapes:Record<string,ReactNode>={
  home:<><path d="m3 10 9-7 9 7"/><path d="M5 9v11h14V9M9 20v-6h6v6"/></>,
  orders:<><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/></>,
  services:<><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M9 4v16"/></>,
  messages:<><path d="M21 11.5a8.5 8.5 0 0 1-9 8.5 9.5 9.5 0 0 1-4-.9L3 21l1.5-4A8.3 8.3 0 0 1 3 12c0-4.7 4-8.5 9-8.5s9 3.3 9 8Z"/><path d="M8 12h8M8 15h5"/></>,
  bell:<><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
  more:<><circle cx="5" cy="6" r="1"/><circle cx="12" cy="6" r="1"/><circle cx="19" cy="6" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="18" r="1"/><circle cx="12" cy="18" r="1"/><circle cx="19" cy="18" r="1"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3"/></>,
  wallet:<><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9h18M16 14h2"/></>,
  profile:<><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
  support:<><circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4.5 1.5c-1.2 1.1-2 1.5-2 3M12 17h.01"/></>,
  new:<><path d="M12 5v14M5 12h14"/></>,
  subscription:<><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/></>,
  products:<><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4.5 7.5 7.5 4 7.5-4M12 12v9"/></>,
  customers:<><circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5"/></>,
  reviews:<><path d="m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/></>,
  analytics:<><path d="M4 19V5M4 19h17"/><path d="m7 15 3-4 3 2 5-7"/></>,
  quotes:<><path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h4"/></>,
 };
 return <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{shapes[name]||shapes.more}</svg>;
}
export function ProviderStandaloneChrome({page,children}:{page:string;children:ReactNode}){
 const title=sections.find(([href])=>href.endsWith("/"+page))?.[1]||"مساحة مقدم الخدمة";
 return <div className="provider-shell provider-standalone-shell" dir="rtl">
  <aside className="provider-sidebar">
   <Link href="/" className="brand se-brand"><span className="brand-mark se-brand-mark" aria-hidden="true">✳</span><span className="se-brand-wordmark"><strong>SAUDI EVENTS</strong><small>EVERY EVENT. ONE DESTINATION.</small></span></Link>
   <div className="provider-profile"><div className="provider-avatar-large">م</div><div><strong>مساحة مقدم الخدمة</strong><small>{title}</small></div></div>
   <nav aria-label="أقسام مقدم الخدمة">{sections.map(([href,label,icon])=><Link key={href} href={href} className={href==="/provider/"+page?"active":""}><Icon name={icon}/><span>{label}</span></Link>)}<Link href="/provider/more" className={page==="more"?"active":""}><Icon name="more"/><span>كل الأقسام</span></Link></nav>
   <div className="provider-sidebar-bottom"><span className="provider-status-dot"/>مساحة مقدم الخدمة<Link href="/provider/dashboard">لوحة مقدم الخدمة</Link></div>
  </aside>
  <section className="provider-main">
   <header className="provider-topbar"><Link href="/" className="brand se-brand" aria-label="Saudi Events - الرئيسية"><span className="brand-mark se-brand-mark" aria-hidden="true">✳</span><span className="se-brand-wordmark"><strong>SAUDI EVENTS</strong><small>EVERY EVENT. ONE DESTINATION.</small></span></Link><div className="provider-top-actions"><Link href="/provider/notifications" className="provider-notification-link" aria-label="فتح الإشعارات" title="الإشعارات"><Icon name="bell"/></Link></div></header>
   <div className="provider-standalone-content">{children}</div>
  </section>
  <nav className="provider-bottom-nav" aria-label="تنقل مقدم الخدمة">
   {primary.map(([href,label,icon])=><Link key={href} href={href} className={href==="/provider/"+page||page==="new"&&href==="/provider/services"?"active":""}><Icon name={icon}/><small>{label==="الرئيسية"?"الرئيسية":label==="الطلبات والحجوزات"?"الطلبات":label.includes("الخدمات")?"الخدمات":"المحادثات"}</small></Link>)}
   <Link href="/provider/more" className={page==="more"||!primary.some(([href])=>href==="/provider/"+page)?"active":""}><Icon name="more"/><small>المزيد</small></Link>
  </nav>
 </div>;
}
