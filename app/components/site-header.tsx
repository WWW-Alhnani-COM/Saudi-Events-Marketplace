"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {onAuthStateChanged} from "firebase/auth";
import {collection,doc,getDoc,onSnapshot,query,where} from "firebase/firestore";
import {firebaseAuth,firestore} from "../lib/firebase/client";
import {ButtonLink} from "./ui/button-link";
import {Container} from "./ui/container";
export function SiteHeader(){
 const [name,setName]=useState("");const [photo,setPhoto]=useState("");const [href,setHref]=useState("/account");const [cartCount,setCartCount]=useState(0);const [customer,setCustomer]=useState(false);
 useEffect(()=>{if(!firebaseAuth||!firestore)return;const db=firestore;let stopCart:(()=>void)|undefined;
 const stop=onAuthStateChanged(firebaseAuth,async user=>{stopCart?.();stopCart=undefined;if(!user){setName("");setPhoto("");setHref("/account");setCartCount(0);setCustomer(false);return;}
 try{const snap=await getDoc(doc(db,"users",user.uid));const d=snap.exists()?snap.data():{};const role=String(d.role||"");const active=d.active===true;
 setName(String(d.displayName||user.displayName||user.email?.split("@")[0]||"حسابي"));setPhoto(String(d.photoURL||d.photoUrl||d.avatarUrl||user.photoURL||""));setCustomer(role==="customer"&&active);
 setHref(role==="customer"&&active?"/account/dashboard":["provider","provider_pending"].includes(role)&&active?"/provider/dashboard":role==="admin"&&active?"/admin/dashboard":"/account");
 if(role==="customer"&&active)stopCart=onSnapshot(query(collection(db,"customerCart"),where("ownerUid","==",user.uid)),s=>setCartCount(s.size));else setCartCount(0);
 }catch{setName(user.displayName||user.email?.split("@")[0]||"حسابي");setPhoto(user.photoURL||"");setHref("/account");setCustomer(false);setCartCount(0);}
 });return()=>{stop();stopCart?.();};},[]);
 return <header className="site-header se-site-header"><Container className="header-inner">
 <Link className="brand se-brand" href="/" aria-label="Saudi Events - الرئيسية"><span className="brand-mark se-brand-mark" aria-hidden="true">✳</span><span className="se-brand-wordmark"><strong>SAUDI EVENTS</strong><small>EVERY EVENT. ONE DESTINATION.</small></span></Link>
 <nav className="main-nav" aria-label="التنقل الرئيسي"><Link href="/">الرئيسية</Link><Link href="/account/dashboard/services" className="main-nav-discovery">الخدمات ومقدمو الخدمات</Link><Link href="/#how-it-works">كيف تعمل المنصة</Link></nav>
 <div className="header-actions"><ButtonLink href="/provider/register" variant="outline" className="header-provider-link">انضم كمقدم خدمة</ButtonLink>
 {name?<><Link className="header-account-link" href={href} aria-label="الانتقال إلى مساحة الحساب"><span className="header-account-avatar" aria-hidden="true">{photo?<span style={{backgroundImage:"url("+photo+")"}}/>:name.trim().slice(0,1)}</span><span className="header-account-copy"><small>مساحة الحساب</small><strong>{name}</strong></span></Link>{customer&&<Link className="header-cart-link" href="/account/dashboard?section=cart" aria-label={"سلة التسوق، "+cartCount+" عناصر"}>🛒<span>السلة</span>{cartCount>0&&<i>{cartCount}</i>}</Link>}</>:<ButtonLink href="/account?mode=login&type=customer" variant="outline">تسجيل الدخول</ButtonLink>}
 </div></Container></header>;
}
