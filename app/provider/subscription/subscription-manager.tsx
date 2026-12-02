"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {onAuthStateChanged} from "firebase/auth";
import {collection,onSnapshot,orderBy,query,where} from "firebase/firestore";
import {firebaseAuth,firestore} from "../../lib/firebase/client";
import {ProviderStandaloneChrome} from "../provider-standalone-chrome";
type Subscription={id:string;plan?:string;price?:number;durationMonths?:number;status?:string;startAt?:{toDate?:()=>Date};endAt?:{toDate?:()=>Date};createdAt?:{toDate?:()=>Date};ownerUid:string};
const date=(v:Subscription["startAt"])=>v?.toDate?.().toLocaleDateString("ar-SA")||"—";
const statuses:Record<string,string>={pending_payment:"بانتظار الدفع",active:"نشط",expired:"منتهي",cancelled:"ملغي",rejected:"مرفوض"};
export default function ProviderSubscriptionManager(){
 const [uid,setUid]=useState("");const [items,setItems]=useState<Subscription[]>([]);const [message,setMessage]=useState("");
 useEffect(()=>{if(!firebaseAuth)return;return onAuthStateChanged(firebaseAuth,user=>{if(!user){setUid("");return;}setUid(user.uid);});},[]);
 useEffect(()=>{if(!uid||!firestore)return;return onSnapshot(query(collection(firestore,"subscriptions"),where("ownerUid","==",uid),orderBy("createdAt","desc")),s=>setItems(s.docs.map(d=>({id:d.id,...d.data()} as Subscription))),()=>setMessage("تعذر تحميل سجل الاشتراكات. تحقق من صلاحيات القراءة والفهرس."));},[uid]);
 const active=items.find(x=>x.status==="active");
 return <ProviderStandaloneChrome page="subscription"><main className="provider-standalone-page" dir="rtl" style={{maxWidth:1050,margin:"0 auto",padding:"24px 20px 48px"}}><header><small>الخطة والخدمات المتاحة</small><h1>الاشتراكات</h1><p>راجع حالة اشتراك نشاطك وسجل الاشتراكات السابقة.</p></header>
 <aside role="note" style={{padding:16,border:"1px solid #d9a441",borderRadius:12,margin:"16px 0"}}><strong>تنبيه بخصوص الدفع</strong><p>لا توجد بوابة دفع إلكتروني مرتبطة حالياً. أي حالة دفع أو تفعيل تظهر هنا تُدار يدوياً من الإدارة، ولا يتم تحصيل الأموال عبر هذه الصفحة.</p></aside>
 {message&&<p role="status">{message}</p>}
 <section className="provider-stat-grid"><article><small>الحالة الحالية</small><strong>{active?"نشط":items[0]?statuses[items[0].status||""]||items[0].status:"لا يوجد اشتراك"}</strong></article><article><small>الخطة الحالية</small><strong>{active?.plan||"—"}</strong></article><article><small>نهاية الاشتراك</small><strong>{active?date(active.endAt):"—"}</strong></article><article><small>عدد الاشتراكات المسجلة</small><strong>{items.length}</strong></article></section>
 <section className="provider-panel" style={{marginTop:18}}><h2>سجل الاشتراكات</h2><div className="provider-table-wrap"><table className="provider-table"><thead><tr><th>الخطة</th><th>المدة</th><th>السعر</th><th>الحالة</th><th>تاريخ الإنشاء</th><th>بداية الاشتراك</th><th>النهاية</th></tr></thead><tbody>{items.map(item=><tr key={item.id}><td>{item.plan||"—"}</td><td>{Number(item.durationMonths||0)} شهر</td><td>{Number(item.price||0).toLocaleString("ar-SA")} ر.س</td><td>{statuses[item.status||""]||item.status||"—"}</td><td>{date(item.createdAt)}</td><td>{date(item.startAt)}</td><td>{date(item.endAt)}</td></tr>)}{!items.length&&<tr><td colSpan={7}>لا توجد اشتراكات مسجلة لهذا الحساب.</td></tr>}</tbody></table></div></section>
 <section className="provider-panel" style={{marginTop:18}}><h2>طلب اشتراك أو تجديد</h2><p>لا تُنشأ خطة أو قيمة سعرية تلقائياً؛ تواصل مع الإدارة لتحديد الخطة والمدة والسعر المناسبين قبل إصدار الاشتراك.</p><Link className="button button-primary" href="/provider/support">التواصل مع الإدارة بشأن الاشتراك</Link></section>
 </main></ProviderStandaloneChrome>;
}
