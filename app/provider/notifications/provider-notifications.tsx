"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {onAuthStateChanged} from "firebase/auth";
import {collection,onSnapshot,orderBy,query,where} from "firebase/firestore";
import {firebaseAuth,firestore} from "../../lib/firebase/client";\nimport {ProviderStandaloneChrome} from "../provider-standalone-chrome";
type Notice={id:string;title?:string;message?:string;isRead?:boolean;createdAt?:{toDate?:()=>Date};conversationId?:string;orderId?:string};
export default function ProviderNotifications(){
 const [items,setItems]=useState<Notice[]>([]);const [uid,setUid]=useState("");const [message,setMessage]=useState("");
 useEffect(()=>{if(!firebaseAuth)return;return onAuthStateChanged(firebaseAuth,u=>setUid(u?.uid||""));},[]);
 useEffect(()=>{if(!uid||!firestore)return;return onSnapshot(query(collection(firestore,"notifications"),where("recipientUid","==",uid),orderBy("createdAt","desc")),s=>setItems(s.docs.map(d=>({id:d.id,...d.data()} as Notice))),()=>setMessage("تعذر تحميل الإشعارات."));},[uid]);
 async function markRead(item:Notice){const user=firebaseAuth?.currentUser;if(!user||item.isRead)return;try{const token=await user.getIdToken();const response=await fetch("/api/notifications/"+encodeURIComponent(item.id)+"/read",{method:"POST",headers:{Authorization:"Bearer "+token}});if(!response.ok)throw new Error();}catch{setMessage("تعذر تحديث حالة الإشعار.");}}
 return <ProviderStandaloneChrome page="notifications"><main className="provider-support-page provider-standalone-page" dir="rtl"><header><Link href="/provider/dashboard">مساحة مقدم الخدمة</Link></header><section className="provider-support-card"><h1>الإشعارات</h1><p>تحديثات الطلبات والرسائل وعروض الأسعار والتقييمات.</p>{message&&<p role="alert">{message}</p>}{items.length?items.map(n=><article className="team-member" key={n.id}><div><strong>{n.title||"إشعار من المنصة"}</strong><small>{n.message||""}</small><small>{n.createdAt?.toDate?.().toLocaleString("ar-SA")||""}</small>{n.conversationId&&<Link href={"/messages/"+n.conversationId}>فتح المحادثة</Link>}</div>{n.isRead?<span>مقروء</span>:<button type="button" onClick={()=>void markRead(n)}>تحديد كمقروء</button>}</article>):<p>لا توجد إشعارات حالياً.</p>}</section></main></ProviderStandaloneChrome>;
}
