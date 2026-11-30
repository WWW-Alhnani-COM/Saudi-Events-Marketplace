"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {onAuthStateChanged} from "firebase/auth";
import {collection,onSnapshot,query,where} from "firebase/firestore";
import {firebaseAuth,firestore} from "../lib/firebase/client";
type Conversation={id:string;orderId?:string;lastMessage?:string;lastMessageAt?:{toDate?:()=>Date};updatedAt?:{toDate?:()=>Date};participantUids?:string[];unreadBy?:Record<string,number>};
export function ConversationInbox({backHref}:{backHref:string}){
 const [uid,setUid]=useState("");const [rows,setRows]=useState<Conversation[]>([]);const [error,setError]=useState("");
 useEffect(()=>{if(!firebaseAuth)return;return onAuthStateChanged(firebaseAuth,u=>setUid(u?.uid||""));},[]);
 useEffect(()=>{if(!uid||!firestore)return;return onSnapshot(query(collection(firestore,"conversations"),where("participantUids","array-contains",uid)),s=>setRows(s.docs.map(d=>({id:d.id,...d.data()} as Conversation)).sort((a,b)=>(b.updatedAt?.toDate?.().getTime()||0)-(a.updatedAt?.toDate?.().getTime()||0))),()=>setError("تعذر تحميل المحادثات."));},[uid]);
 return <main className="ops-page" dir="rtl"><header className="ops-header"><div><small>التواصل الداخلي</small><h1>محادثاتي</h1><p>المحادثات المرتبطة بطلباتك فقط.</p></div><Link href={backHref}>العودة إلى المساحة</Link></header><section className="ops-panel">{error&&<p role="alert">{error}</p>}{rows.length?rows.map(row=><article className="team-member" key={row.id}><div><strong>طلب رقم {row.orderId||row.id}</strong><small>{row.lastMessage||"لم يتم إرسال رسائل بعد."}</small><small>{row.lastMessageAt?.toDate?.().toLocaleString("ar-SA")||""}</small><small>{Number(row.unreadBy?.[uid]||0)>0?"رسائل غير مقروءة: "+Number(row.unreadBy?.[uid]):"لا توجد رسائل غير مقروءة"}</small></div><Link href={"/messages/"+row.id}>فتح المحادثة</Link></article>):<p>لا توجد محادثات حالياً. يمكنك بدء المراسلة من تفاصيل طلباتك.</p>}</section></main>;
}
