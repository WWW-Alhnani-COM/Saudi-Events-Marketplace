"use client";

import { useEffect, useState } from "react";
import { AdminChrome } from "../admin-chrome";
import { collection, doc, getDocs, onSnapshot, orderBy, query, updateDoc } from "firebase/firestore";
import { firestore } from "../../lib/firebase/client";

type Ticket = {id:string;subject?:string;category?:string;status?:string;createdAt?:unknown;ownerUid?:string;ownerRole?:string;conversationId?:string;orderId?:string;complaintType?:string;description?:string;attachmentUrl?:string};
type Message = {id:string;text?:string;senderUid?:string;type?:string;attachmentUrl?:string;createdAt?:unknown};
export function AdminSupportWorkspace() {
 const [tickets,setTickets]=useState<Ticket[]>([]);
 const [selected,setSelected]=useState<Ticket|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [messagesConversationId,setMessagesConversationId]=useState("");
 const [error,setError]=useState(firestore ? "" : "الخدمة غير مهيأ.");
 const [loading,setLoading]=useState(Boolean(firestore));
 useEffect(()=>{
  if(!firestore)return;
  return onSnapshot(query(collection(firestore,"supportTickets"),orderBy("createdAt","desc")),(snap)=>{
   setTickets(snap.docs.map(d=>({id:d.id,...d.data()} as Ticket)));setLoading(false);
  },e=>{setError("تعذر قراءة بلاغات الدعم: "+e.message);setLoading(false);});
 },[]);
 useEffect(()=>{
  if(!firestore||!selected?.conversationId)return;
  let active=true;
  getDocs(query(collection(firestore,"conversations",selected.conversationId,"messages"),orderBy("createdAt","asc")))
   .then(snap=>{if(active){setMessages(snap.docs.map(d=>({id:d.id,...d.data()} as Message)));setMessagesConversationId(selected.conversationId!);}})
   .catch(e=>{if(active)setError("تعذر تحميل المحادثة: "+e.message);});
  return()=>{active=false;};
 },[selected?.conversationId]);
 const visibleMessages = selected?.conversationId === messagesConversationId ? messages : [];
 async function setStatus(ticket:Ticket,status:string){
  if(!firestore)return;
  try{await updateDoc(doc(firestore,"supportTickets",ticket.id),{status,updatedAt:new Date()});}
  catch(e){setError(e instanceof Error?e.message:"تعذر تحديث البلاغ.");}
 }
 return <AdminChrome page="support"><main className="ops-page" dir="rtl">
  <header className="ops-header"><div><small>إدارة المنصة / خدمة العملاء</small><h1>الدعم والشكاوى</h1><p>مراجعة البلاغات وربطها بالمحادثات المرتبطة بها.</p></div></header>
  {error&&<div className="ops-warning">{error}</div>}
  <div className="support-layout"><section className="ops-panel"><div className="ops-panel-head"><h2>البلاغات الواردة</h2><span>{tickets.length} بلاغ</span></div>{loading?<p className="ops-info">جارٍ التحميل...</p>:tickets.length===0?<p className="ops-info">لا توجد بلاغات بعد. ستظهر البلاغات التي تُنشأ في مجموعة supportTickets هنا.</p>:tickets.map(t=><button key={t.id} className={"support-ticket "+(selected?.id===t.id?"selected":"")} onClick={()=>setSelected(t)}><strong>{t.subject||"بلاغ بدون عنوان"}</strong><small>{t.category||"عام"} · {t.ownerRole||"مستخدم"} · {t.id}</small><span>{t.status||"جديد"}</span></button>)}</section>
  <section className="ops-panel support-detail"><div className="ops-panel-head"><h2>تفاصيل البلاغ والمحادثة</h2>{selected&&<select aria-label="حالة البلاغ" value={selected.status||"new"} onChange={e=>{const status=e.target.value;setSelected({...selected,status});void setStatus(selected,status);}}><option value="new">جديد</option><option value="in_progress">قيد المعالجة</option><option value="resolved">تم الحل</option><option value="closed">مغلق</option></select>}</div>{!selected?<p className="ops-info">اختر بلاغاً لعرض التفاصيل والمحادثة المرتبطة به.</p>:<><h3>{selected.subject||"بلاغ دعم"}</h3><p>{selected.description||"لا يوجد وصف إضافي."}</p><p className="support-meta">مقدم البلاغ: {selected.ownerUid||"غير متاح"} · نوع الحساب: {selected.ownerRole||"غير محدد"}</p>{selected.orderId&&<p className="support-meta">الطلب المرتبط: {selected.orderId} · نوع الشكوى: {selected.complaintType||"عام"}</p>}{selected.attachmentUrl&&<a href={selected.attachmentUrl} target="_blank" rel="noreferrer">فتح الصورة المرفقة</a>}<div className="support-messages">{visibleMessages.length===0?<p className="ops-info">لا توجد رسائل متاحة أو لم يُربط البلاغ بمحادثة.</p>:visibleMessages.map(m=><article key={m.id} className="support-message"><small>{m.senderUid||"مشارك"} · {m.type||"text"}</small>{m.text&&<p>{m.text}</p>}{m.attachmentUrl&&<a href={m.attachmentUrl} target="_blank" rel="noreferrer">عرض المرفق</a>}</article>)}</div></>}</section></div>
  <p className="ops-footnote">الوصول إلى المحادثات يخضع لقواعد قاعدة البيانات. لا تُعرض المحادثات الخاصة إلا للمشرف المصرّح له، ولا يعمل رفع الصور حتى إعداد خدمة الملفات وقواعده.</p>
 </main></AdminChrome>;
}
