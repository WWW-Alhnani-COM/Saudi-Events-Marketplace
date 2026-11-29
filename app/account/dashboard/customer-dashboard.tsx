"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { addDoc, collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, where } from "firebase/firestore";
import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { firebaseAuth, firestore, firebaseStorage } from "../../lib/firebase/client";

type Row={id:string;status?:string;createdAt?:unknown;[key:string]:unknown};
const nav=[["overview","الرئيسية","⌂"],["orders","طلباتي","▤"],["cart","السلة","🛒"],["favorites","المفضلة","♡"],["support","الدعم والشكاوى","؟"],["settings","الإعدادات","⚙"]];
export default function CustomerDashboard() {
 const router=useRouter();
 const [uid,setUid]=useState("");const [displayName,setDisplayName]=useState("العميل");const [active,setActive]=useState("overview");
 const [orders,setOrders]=useState<Row[]>([]);const [notices,setNotices]=useState<Row[]>([]);
 const [favorites,setFavorites]=useState<string[]>([]);const [cart,setCart]=useState<string[]>([]);
 const [subject,setSubject]=useState("");const [description,setDescription]=useState("");const [conversationId,setConversationId]=useState("");const [attachment,setAttachment]=useState<File|null>(null);
 const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate browser-only saved lists after mount.
 useEffect(()=>{try{setFavorites(JSON.parse(localStorage.getItem("se-favorites")||"[]"));setCart(JSON.parse(localStorage.getItem("se-cart")||"[]"));}catch{}},[]);
 useEffect(()=>{const auth=firebaseAuth;const db=firestore;if(!auth||!db){router.replace("/account");return;}
  return onAuthStateChanged(auth,async user=>{if(!user){router.replace("/account");return;}setUid(user.uid);setDisplayName(user.displayName||"العميل");
   const profile=await getDoc(doc(db,"users",user.uid));
   if(!profile.exists()||profile.data().role!=="customer"||profile.data().active!==true){await signOut(auth);router.replace("/account");}
  });
 },[router]);
 useEffect(()=>{if(!uid||!firestore)return;
  const stopOrders=onSnapshot(query(collection(firestore,"orders"),where("customerUid","==",uid),orderBy("createdAt","desc")),s=>setOrders(s.docs.map(d=>({id:d.id,...d.data()} as Row))),()=>setMessage("تعذر تحميل الطلبات. تحقق من فهارس وقواعد Firestore."));
  const stopNotices=onSnapshot(query(collection(firestore,"notifications"),where("recipientUid","==",uid),orderBy("createdAt","desc")),s=>setNotices(s.docs.map(d=>({id:d.id,...d.data()} as Row))),()=>setMessage("تعذر تحميل الإشعارات."));
  return()=>{stopOrders();stopNotices();};
 },[uid]);
 useEffect(()=>{localStorage.setItem("se-favorites",JSON.stringify(favorites));},[favorites]);
 useEffect(()=>{localStorage.setItem("se-cart",JSON.stringify(cart));},[cart]);
 async function submitSupport(e:FormEvent<HTMLFormElement>){e.preventDefault();if(!firestore||!uid)return;setBusy(true);setMessage("");
  try{let attachmentUrl:string|null=null;
   if(attachment){if(!firebaseStorage)throw new Error("رفع الصور غير مهيأ. تحقق من إعداد Firebase Storage.");if(attachment.size>5*1024*1024)throw new Error("حجم الصورة يجب ألا يتجاوز 5 ميجابايت.");if(!attachment.type.startsWith("image/"))throw new Error("المرفق يجب أن يكون صورة.");const safeName=attachment.name.replace(/[^a-zA-Z0-9._-]/g,"_");const fileRef=ref(firebaseStorage,"support-attachments/"+uid+"/"+Date.now()+"-"+safeName);await uploadBytes(fileRef,attachment,{contentType:attachment.type});attachmentUrl=await getDownloadURL(fileRef);}
   await addDoc(collection(firestore,"supportTickets"),{ownerUid:uid,ownerRole:"customer",subject:subject.trim(),category:"customer_support",description:description.trim(),conversationId:conversationId.trim()||null,attachmentUrl,status:"new",createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
   setSubject("");setDescription("");setConversationId("");setAttachment(null);setMessage("تم إرسال طلب الدعم بنجاح.");setActive("support");
  }catch(err){setMessage(err instanceof Error?err.message:"تعذر إرسال الطلب.");}finally{setBusy(false);}
 }
 const unread=notices.filter(n=>n.isRead!==true).length;
 const latest=useMemo(()=>orders.slice(0,4),[orders]);
 return <main className="customer-workspace" dir="rtl">
  <aside className="customer-sidebar"><Link href="/" className="brand"><span className="brand-mark">✳</span><span>SAUDI EVENTS</span></Link><div className="customer-profile"><b>{displayName}</b><small>حساب العميل</small></div><nav>{nav.map(([key,label,icon])=><button key={key} className={active===key?"active":""} onClick={()=>setActive(key)}><span>{icon}</span>{label}{key==="orders"&&<i>{orders.length}</i>}{key==="favorites"&&<i>{favorites.length}</i>}</button>)}</nav><button className="customer-logout" onClick={async()=>{if(firebaseAuth)await signOut(firebaseAuth);router.replace("/account");}}>تسجيل الخروج</button></aside>
  <section className="customer-main"><header className="customer-topbar"><div><small>مساحة العميل</small><h1>مرحباً، {displayName}</h1></div><button className="customer-notifications" onClick={()=>setActive("notifications")} aria-label="الإشعارات">♢<i>{unread}</i></button></header>
   <div className="customer-content">
    {active==="overview"&&<><div className="customer-welcome"><div><small>حسابك في مناسبات</small><h2>كل تفاصيل مناسبتك في مكان واحد</h2><p>تابع طلباتك وتواصل مع مقدمي الخدمات واحفظ الخيارات التي تهمك.</p></div><Link href="/explore">اكتشف الخدمات ←</Link></div><div className="customer-stats"><article><small>الطلبات</small><b>{orders.length}</b></article><article><small>المفضلة</small><b>{favorites.length}</b></article><article><small>السلة</small><b>{cart.length}</b></article><article><small>إشعارات غير مقروءة</small><b>{unread}</b></article></div><section className="customer-panel"><div className="customer-panel-head"><h2>أحدث الطلبات</h2><button onClick={()=>setActive("orders")}>عرض الكل</button></div>{latest.length?latest.map(o=><div className="customer-row" key={o.id}><div><b>{String(o.eventType||o.serviceTitle||"طلب مناسبة")}</b><small>رقم الطلب: {o.id}</small></div><span>{String(o.status||"قيد المراجعة")}</span></div>):<p className="customer-empty">لا توجد طلبات بعد. ابدأ باكتشاف الخدمات المناسبة لمناسبتك.</p>}</section></>}
    {active==="orders"&&<section className="customer-panel"><h2>طلباتي وتتبع الطلبات</h2>{orders.length?orders.map(o=><article className="customer-row" key={o.id}><div><b>{String(o.eventType||o.serviceTitle||"طلب مناسبة")}</b><small>{o.id} · {String(o.city||"")}</small></div><span>{String(o.status||"قيد المراجعة")}</span></article>):<p className="customer-empty">لا توجد طلبات مرتبطة بحسابك حالياً.</p>}</section>}
    {active==="cart"&&<section className="customer-panel"><h2>السلة</h2><p className="customer-empty">{cart.length?"عدد العناصر المحفوظة في السلة: "+cart.length:"سلتك فارغة حالياً."}</p><Link href="/explore">تصفح الخدمات</Link></section>}
    {active==="favorites"&&<section className="customer-panel"><h2>المفضلة</h2><p className="customer-empty">{favorites.length?"لديك "+favorites.length+" عنصر محفوظ على هذا الجهاز.":"لم تضف خدمات إلى المفضلة بعد."}</p><Link href="/explore">اكتشف الخدمات</Link></section>}
    {active==="notifications"&&<section className="customer-panel"><h2>الإشعارات</h2>{notices.length?notices.map(n=><div className="customer-row" key={n.id}><b>{String(n.title||n.message||"إشعار")}</b><span>{n.isRead===true?"مقروء":"جديد"}</span></div>):<p className="customer-empty">لا توجد إشعارات حالياً.</p>}</section>}
    {active==="support"&&<section className="customer-panel"><h2>الدعم والشكاوى</h2><p>أرسل طلباً للدعم، ويمكنك ربطه بمحادثة قائمة لمراجعتها من الإدارة.</p><form className="customer-support-form" onSubmit={submitSupport}><label>عنوان الطلب<input required maxLength={160} value={subject} onChange={e=>setSubject(e.target.value)}/></label><label>التصنيف<select><option>مشكلة في طلب</option><option>شكوى على مقدم خدمة</option><option>بلاغ عن محادثة</option><option>مشكلة تقنية</option><option>أخرى</option></select></label><label>رقم المحادثة (اختياري)<input value={conversationId} onChange={e=>setConversationId(e.target.value)} placeholder="معرّف المحادثة"/></label><label>التفاصيل<textarea required maxLength={4000} rows={4} value={description} onChange={e=>setDescription(e.target.value)}/></label><label>صورة من المحادثة (اختياري)<input type="file" accept="image/*" onChange={e=>setAttachment(e.target.files?.[0]||null)}/></label><button disabled={busy}>{busy?"جارٍ الإرسال...":"إرسال طلب الدعم"}</button></form></section>}
    {active==="settings"&&<section className="customer-panel"><h2>إعدادات الحساب</h2><p className="customer-empty">تتم إدارة بيانات الحساب الأساسية من ملف المستخدم المرتبط بحساب Firebase.</p><button className="customer-secondary" onClick={async()=>{if(firebaseAuth)await signOut(firebaseAuth);router.replace("/account");}}>تسجيل الخروج</button></section>}
    {message&&<p className="customer-message" role="status">{message}</p>}
   </div>
   <nav className="customer-bottom-nav">{nav.map(([key,label,icon])=><button key={key} className={active===key?"active":""} onClick={()=>setActive(key)}><span>{icon}</span><small>{label}</small></button>)}</nav>
  </section>
 </main>;
}
