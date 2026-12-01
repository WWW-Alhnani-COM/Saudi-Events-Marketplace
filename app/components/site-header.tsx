"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { firebaseAuth, firestore } from "../lib/firebase/client";
import { ButtonLink } from "./ui/button-link";
import { Container } from "./ui/container";
export function SiteHeader() {
 const [accountName,setAccountName]=useState(""); const [accountHref,setAccountHref]=useState("/account");
 const [accountPhoto,setAccountPhoto]=useState(""); const [isCustomer,setIsCustomer]=useState(false); const [cartCount,setCartCount]=useState(0);
 useEffect(()=>{if(!firebaseAuth||!firestore)return;const db=firestore;let stopCart:(()=>void)|undefined;
 const stopAuth=onAuthStateChanged(firebaseAuth,async user=>{stopCart?.();stopCart=undefined;
  if(!user){setAccountName("");setAccountPhoto("");setAccountHref("/account");setIsCustomer(false);setCartCount(0);return;}
  try{const snap=await getDoc(doc(db,"users",user.uid));const data=snap.exists()?snap.data():{};const role=String(data.role||"");const active=data.active===true;
   const name=String(data.displayName||user.displayName||user.email?.split("@")[0]||"حسابي");
   setAccountName(name);setAccountPhoto(String(data.photoURL||data.photoUrl||data.avatarUrl||user.photoURL||""));
   setIsCustomer(role==="customer"&&active);
   setAccountHref(role==="customer"&&active?"/account/dashboard":["provider","provider_pending"].includes(role)&&active?"/provider/dashboard":role==="admin"&&active?"/admin/dashboard":"/account");
   if(role==="customer"&&active)stopCart=onSnapshot(query(collection(db,"customerCart"),where("ownerUid","==",user.uid)),s=>setCartCount(s.size));else setCartCount(0);
  }catch{setAccountName(user.displayName||user.email?.split("@")[0]||"حسابي");setAccountPhoto(user.photoURL||"");setAccountHref("/account");setIsCustomer(false);setCartCount(0);}
 });return()=>{stopAuth();stopCart?.();};},[]);
 return <header className="site-header se-site-header"><Container className="header-inner">
  <Link className="brand se-brand" href="/" aria-label="Saudi Events - الرئيسية"><span className="brand-mark se-brand-mark" aria-hidden="true">✳</span><span className="se-brand-wordmark"><strong>SAUDI EVENTS</strong><small>EVERY EVENT. ONE DESTINATION.</small></span></Link>
  <nav className="main-nav" aria-label="التنقل الرئيسي"><Link href="/">الرئيسية</Link><Link href="/account/dashboard/services" className="main-nav-discovery">الخدمات ومقدمو الخدمات</Link><Link href="/#how-it-works">كيف تعمل المنصة</Link></nav>
  <div className="header-actions"><ButtonLink href="/provider/register" variant="outline" className="header-provider-link">انضم كمقدم خدمة</ButtonLink>
   {accountName?<><Link className="header-account-link" href={accountHref} aria-label="الانتقال إلى مساحة الحساب"><span className="header-account-avatar" aria-hidden="true">{accountPhoto?<span style={{backgroundImage:"url("+accountPhoto+")"}}/>:accountName.trim().slice(0,1)}</span><span className="header-account-copy"><small>مساحة الحساب</small><strong>{accountName}</strong></span></Link>
   {isCustomer&&<Link className="header-cart-link" href="/account/dashboard?section=cart" aria-label={"سلة التسوق، "+cartCount+" عناصر"}>🛒<span>السلة</span>{cartCount>0&&<i>{cartCount}</i>}</Link>}</>:<ButtonLink href="/account?mode=login&type=customer" variant="outline">تسجيل الدخول</ButtonLink>}
  </div></Container></header>;
}