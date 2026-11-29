"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {onAuthStateChanged} from "firebase/auth";
import {collection,onSnapshot,query,where} from "firebase/firestore";
import {firebaseAuth,firestore} from "../../lib/firebase/client";
export default function ProviderNotifications(){const [items,setItems]=useState<{id:string;title?:string;message?:string;isRead?:boolean}[]>([]);const [uid,setUid]=useState("");useEffect(()=>{if(!firebaseAuth)return;return onAuthStateChanged(firebaseAuth,u=>setUid(u?.uid||""));},[]);useEffect(()=>{if(!uid||!firestore)return;return onSnapshot(query(collection(firestore,"notifications"),where("recipientUid","==",uid)),s=>setItems(s.docs.map(d=>({id:d.id,...d.data()} as {id:string;title?:string;message?:string;isRead?:boolean}))));},[uid]);return <main className="provider-support-page" dir="rtl"><header><Link href="/provider/dashboard">مساحة مقدم الخدمة</Link></header><section className="provider-support-card"><h1>الإشعارات</h1>{items.length?items.map(n=><article className="team-member" key={n.id}><div><strong>{n.title||"إشعار من المنصة"}</strong><small>{n.message||""}</small></div><span>{n.isRead?"مقروء":"جديد"}</span></article>):<p>لا توجد إشعارات حالياً.</p>}</section></main>;}
