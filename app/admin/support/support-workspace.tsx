"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminChrome } from "../admin-chrome";
import { collection, doc, getDocs, onSnapshot, orderBy, query } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";

type Ticket = {id:string;subject?:string;category?:string;status?:string;createdAt?:unknown;ownerUid?:string;ownerRole?:string;conversationId?:string;orderId?:string;complaintType?:string;description?:string;attachmentUrl?:string};
type Message = {id:string;text?:string;senderUid?:string;type?:string;attachmentUrl?:string;createdAt?:unknown};
type Reply = {id:string;text?:string;senderUid?:string;senderRole?:string;createdAt?:{toDate?:()=>Date}};
type EventRow = {id:string;type?:string;fromStatus?:string;toStatus?:string;actorUid?:string;createdAt?:{toDate?:()=>Date}};

export function AdminSupportWorkspace() {
 const [tickets,setTickets]=useState<Ticket[]>([]);
 const [selected,setSelected]=useState<Ticket|null>(null);
 const [messages,setMessages]=useState<Message[]>([]);
 const [replies,setReplies]=useState<Reply[]>([]);
 const [events,setEvents]=useState<EventRow[]>([]);
 const [messagesConversationId,setMessagesConversationId]=useState("");
 const [replyText,setReplyText]=useState("");
 const [error,setError]=useState(firestore ? "" : "الخدمة غير مهيأة.");
 const [loading,setLoading]=useState(Boolean(firestore));
 const [busy,setBusy]=useState(false);
 useEffect(()=>{
  if(!firestore)return;
  return onSnapshot(query(collection(firestore,"supportTickets"),orderBy("createdAt","desc")),(snap)=>{
   setTickets(snap.docs.map(d=>({id:d.id,...d.data()} as Ticket)));setLoading(false);
  },e=>{setError("تعذر قراءة بلاغات الدعم: "+e.message);setLoading(false);});
 },[]);
 useEffect(()=>{
  if(!firestore||!selected)return;
  const repliesStop=onSnapshot(query(collection(firestore,"supportTickets",selected.id,"replies"),orderBy("createdAt","asc")),snap=>setReplies(snap.docs.map(d=>({id:d.id,...d.data()} as Reply))),e=>setError("تعذر تحميل ردود البلاغ: "+e.message));
  const eventsStop=onSnapshot(query(collection(firestore,"supportTicketEvents"),orderBy("createdAt","desc")),snap=>setEvents(snap.docs.map(d=>({id:d.id,...d.data()} as EventRow)).filter(x=>(x as EventRow & {ticketId?:string}).ticketId===selected.id)),e=>setError("تعذر تحميل سجل الأحداث: "+e.message));
  let active=true;
  if(selected.conversationId)getDocs(query(collection(firestore,"conversations",selected.conversationId,"messages"),orderBy("createdAt","asc")))
   .then(snap=>{if(active){setMessages(snap.docs.map(d=>({id:d.id,...d.data()} as Message)));setMessagesConversationId(selected.conversationId!);}})
   .catch(e=>{if(active)setError("تعذر تحميل المحادثة: "+e.message);});
  else {setMessages([]);setMessagesConversationId("");}
  return()=>{active=false;repliesStop();eventsStop();};
 },[selected?.id,selected?.conversationId]);
 const visibleMessages = selected?.conversationId === messagesConversationId ? messages : [];
 async function adminRequest(method:"PATCH"|"POST",body:Record<string,string>){
  const user=firebaseAuth?.currentUser;if(!user||!selected)throw new Error("انتهت جلسة الإدارة. سجل الدخول مجدداً.");
  const token=await user.getIdToken();
  const response=await fetch("/api/admin/support/"+encodeURIComponent(selected.id),{method,headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify(body)});
  const result=await response.json() as {error?:string};
  if(!response.ok)throw new Error(result.error||"تعذر تنفيذ الإجراء.");
 }
 async function setStatus(status:string){
  if(!selected)return;setBusy(true);setError("");
  try{await adminRequest("PATCH",{status});setSelected({...selected,status});}
  catch(e){setError(e instanceof Error?e.message:"تعذر تحديث البلاغ.");}
  finally{setBusy(false);}
 }
 async function sendReply(event:FormEvent){
  event.preventDefault();if(!replyText.trim()||busy)return;setBusy(true);setError("");
  try{await adminRequest("POST",{text:replyText.trim()});setReplyText("");if(selected.status==="new")setSelected({...selected,status:"in_progress"});}
  catch(e){setError(e instanceof Error?e.message:"تعذر إرسال الرد.");}
  finally{setBusy(false);}
 }
 const statusNames:Record<string,string>={new:"جديد",in_progress:"قيد المعالجة",resolved:"تم الحل",closed:"مغلق"};
 return <AdminChrome page="support"><main className="ops-page" dir="rtl">
  <header className="ops-header"><div><small>إدارة المنصة / خدمة العملاء</small><h1>الدعم والشكاوى</h1><p>مراجعة البلاغات، الرد عليها، وتوثيق تغييرات حالتها.</p></div></header>
  {error&&<div className="ops-warning" role="alert">{error}</div>}
  <div className="support-layout"><section className="ops-panel"><div className="ops-panel-head"><h2>البلاغات الواردة</h2><span>{tickets.length} بلاغ</span></div>{loading?<p className="ops-info">جارٍ التحميل...</p>:tickets.length===0?<p className="ops-info">لا توجد بلاغات بعد.</p>:tickets.map(t=><button key={t.id} className={"support-ticket "+(selected?.id===t.id?"selected":"")} onClick={()=>setSelected(t)}><strong>{t.subject||"بلاغ بدون عنوان"}</strong><small>{t.category||"عام"} · {t.ownerRole||"مستخدم"} · {t.id}</small><span>{statusNames[String(t.status||"new")]||t.status}</span></button>)}</section>
  <section className="ops-panel support-detail"><div className="ops-panel-head"><h2>تفاصيل البلاغ والمحادثة</h2>{selected&&<select aria-label="حالة البلاغ" disabled={busy||selected.status==="closed"} value={selected.status||"new"} onChange={e=>void setStatus(e.target.value)}><option value="new" disabled={selected.status!=="new"}>جديد</option><option value="in_progress" disabled={!["new","resolved"].includes(selected.status||"new")}>قيد المعالجة</option><option value="resolved" disabled={selected.status!=="in_progress"}>تم الحل</option><option value="closed" disabled={selected.status==="closed"}>مغلق</option></select>}</div>{!selected?<p className="ops-info">اختر بلاغاً لعرض التفاصيل والرد عليه.</p>:<><h3>{selected.subject||"بلاغ دعم"}</h3><p>{selected.description||"لا يوجد وصف إضافي."}</p><p className="support-meta">مقدم البلاغ: {selected.ownerUid||"غير متاح"} · نوع الحساب: {selected.ownerRole||"غير محدد"}</p>{selected.orderId&&<p className="support-meta">الطلب المرتبط: {selected.orderId} · نوع الشكوى: {selected.complaintType||"عام"}</p>}{selected.attachmentUrl&&<a href={selected.attachmentUrl} target="_blank" rel="noreferrer">فتح الصورة المرفقة</a>}
  <h3>ردود فريق الدعم</h3><div className="support-messages">{replies.length?replies.map(r=><article key={r.id} className="support-message"><small>{r.senderRole==="admin"?"الإدارة":"صاحب البلاغ"}</small><p>{r.text}</p></article>):<p className="ops-info">لا توجد ردود بعد.</p>}</div>
  <form className="customer-support-form" onSubmit={sendReply}><label>إرسال رد إلى صاحب البلاغ<textarea required maxLength={3000} rows={3} value={replyText} onChange={e=>setReplyText(e.target.value)} /></label><button disabled={busy||selected.status==="closed"||!replyText.trim()}>{busy?"جارٍ التنفيذ...":"إرسال الرد"}</button></form>
  <h3>سجل التغييرات</h3><div className="support-messages">{events.length?events.map(ev=><article key={ev.id} className="support-message"><small>{ev.type==="status_changed"?"تغيير حالة":"إضافة رد"} · {ev.actorUid||"الإدارة"}</small><p>{ev.fromStatus?statusNames[ev.fromStatus]||ev.fromStatus:""}{ev.toStatus?" ← "+(statusNames[ev.toStatus]||ev.toStatus):""}</p></article>):<p className="ops-info">لا توجد أحداث مسجلة بعد.</p>}</div>
  {selected.conversationId&&<><h3>رسائل المحادثة المرتبطة</h3><div className="support-messages">{visibleMessages.map(m=><article key={m.id} className="support-message"><small>{m.senderUid||"مشارك"} · {m.type||"text"}</small>{m.text&&<p>{m.text}</p>}{m.attachmentUrl&&<a href={m.attachmentUrl} target="_blank" rel="noreferrer">عرض المرفق</a>}</article>)}</div></>}
  </>}</section></div>
  <p className="ops-footnote">تُحفظ ردود الإدارة وسجل تغييرات الحالة عبر API خادمي، ولا يمكن تعديلها مباشرة من المتصفح.</p>
 </main></AdminChrome>;
}
