"use client";
import {useEffect,useState,type FormEvent} from "react";
import Link from "next/link";
import {onAuthStateChanged} from "firebase/auth";
import {addDoc,collection,doc,onSnapshot,orderBy,query,serverTimestamp,updateDoc} from "firebase/firestore";
import {firebaseAuth,firestore} from "../../lib/firebase/client";
type Msg={id:string;senderUid?:string;text?:string;createdAt?:unknown};
export function ChatWorkspace({conversationId}:{conversationId:string}){
 const[uid,setUid]=useState("");const[allowed,setAllowed]=useState(false);const[messages,setMessages]=useState<Msg[]>([]);const[textValue,setTextValue]=useState("");const[error,setError]=useState("");const[busy,setBusy]=useState(false);
 useEffect(()=>{if(!firebaseAuth)return;return onAuthStateChanged(firebaseAuth,u=>setUid(u?.uid||""));},[]);
 useEffect(()=>{if(!uid||!firestore)return;const c=doc(firestore,"conversations",conversationId);return onSnapshot(c,s=>{if(!s.exists()){setAllowed(false);setError("المحادثة غير موجودة.");return;}const participants=s.data().participantUids as string[];setAllowed(Array.isArray(participants)&&participants.includes(uid));if(!participants.includes(uid))setError("ليس لديك صلاحية الوصول لهذه المحادثة.");},e=>setError(e.message));},[uid,conversationId]);
 useEffect(()=>{if(!uid||!allowed||!firestore)return;return onSnapshot(query(collection(firestore,"conversations",conversationId,"messages"),orderBy("createdAt","asc")),s=>setMessages(s.docs.map(d=>({id:d.id,...d.data()} as Msg))),e=>setError(e.message));},[uid,allowed,conversationId]);
 async function send(e:FormEvent){e.preventDefault();if(!firestore||!uid||!textValue.trim())return;setBusy(true);try{const body=textValue.trim();await addDoc(collection(firestore,"conversations",conversationId,"messages"),{senderUid:uid,text:body,type:"text",attachmentUrl:null,createdAt:serverTimestamp()});await updateDoc(doc(firestore,"conversations",conversationId),{lastMessage:body,lastMessageAt:serverTimestamp(),updatedAt:serverTimestamp()});setTextValue("");}catch(x){setError(x instanceof Error?x.message:"تعذر إرسال الرسالة.");}finally{setBusy(false);}}
 return <main className="ops-page" dir="rtl"><header className="ops-header"><div><small>مراسلات المنصة</small><h1>محادثة الطلب</h1><p>رقم الطلب: {conversationId}</p></div><Link href="/account/dashboard?section=orders">العودة للطلبات</Link></header><section className="ops-panel">{error&&<p role="alert">{error}</p>}{!allowed?<p>جارٍ التحقق من صلاحية المحادثة...</p>:<><div className="chat-messages">{messages.map(m=><article key={m.id} className="team-member"><strong>{m.senderUid===uid?"أنت":"الطرف الآخر"}</strong><p>{m.text}</p></article>)}</div><form className="customer-support-form" onSubmit={send}><label>رسالتك<textarea required maxLength={5000} value={textValue} onChange={e=>setTextValue(e.target.value)}/></label><button disabled={busy||!textValue.trim()}>{busy?"جارٍ الإرسال...":"إرسال الرسالة"}</button></form></>}</section></main>;
}
