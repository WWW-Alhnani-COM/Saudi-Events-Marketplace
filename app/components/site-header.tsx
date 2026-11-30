"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { firebaseAuth, firestore } from "../lib/firebase/client";
import { ButtonLink } from "./ui/button-link";
import { Container } from "./ui/container";

export function SiteHeader() {
  const [customerName, setCustomerName] = useState("");
  const [cartCount, setCartCount] = useState(0);
  useEffect(() => {
    if (!firebaseAuth || !firestore) return;
    const db = firestore;
    let stopCart: (() => void) | undefined;
    const stopAuth = onAuthStateChanged(firebaseAuth, async (user) => {
      stopCart?.(); stopCart = undefined;
      if (!user) { setCustomerName(""); setCartCount(0); return; }
      try {
        const profile = await getDoc(doc(db, "users", user.uid));
        if (!profile.exists() || profile.data().role !== "customer" || profile.data().active !== true) {
          setCustomerName(""); setCartCount(0); return;
        }
        setCustomerName(String(profile.data().displayName || user.displayName || user.email?.split("@")[0] || "حسابي"));
        stopCart = onSnapshot(query(collection(db, "customerCart"), where("ownerUid", "==", user.uid)), (snapshot) => setCartCount(snapshot.size));
      } catch { setCustomerName(user.displayName || "حسابي"); }
    });
    return () => { stopAuth(); stopCart?.(); };
  }, []);
  return (
    <header className="site-header se-site-header">
      <Container className="header-inner">
        <Link className="brand se-brand" href="/" aria-label="Saudi Events - الرئيسية">
          <span className="brand-mark se-brand-mark" aria-hidden="true">✳</span>
          <span className="se-brand-wordmark"><strong>SAUDI EVENTS</strong><small>EVERY EVENT. ONE DESTINATION.</small></span>
        </Link>
        <nav className="main-nav" aria-label="التنقل الرئيسي">
          <Link href="/">الرئيسية</Link><Link href="/account/dashboard/services" className="main-nav-discovery">الخدمات ومقدمو الخدمات</Link><Link href="/#how-it-works">كيف تعمل المنصة</Link>
        </nav>
        <div className="header-actions">
          <ButtonLink href="/provider/register" variant="outline" className="header-provider-link">انضم كمقدم خدمة</ButtonLink>
          {customerName ? <>
            <Link className="header-customer-link" href="/account/dashboard">مرحباً، {customerName}</Link>
            <Link className="header-cart-link" href="/account/dashboard?section=cart" aria-label={"سلة التسوق، " + cartCount + " عناصر"}>🛒<span>السلة</span>{cartCount > 0 && <i>{cartCount}</i>}</Link>
          </> : <ButtonLink href="/account?mode=login&type=customer" variant="outline">تسجيل الدخول</ButtonLink>}
        </div>
      </Container>
    </header>
  );
}
