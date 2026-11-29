"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "../lib/firebase/client";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";
import { Container } from "../components/ui/container";

function AccountPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"login" | "register">(() => searchParams.get("mode") === "login" ? "login" : "register");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseAuth || !firestore) { setMessage("Firebase غير مهيأ. تحقق من متغيرات البيئة."); return; }
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const displayName = String(form.get("displayName") || "").trim();
    setBusy(true); setMessage("");
    try {
      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
        if (displayName) await updateProfile(credential.user, { displayName });
        await setDoc(doc(firestore, "users", credential.user.uid), {
          uid: credential.user.uid, displayName, email: credential.user.email,
          phone: "", city: "", role: "customer", active: true,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      } else {
        const credential = await signInWithEmailAndPassword(firebaseAuth, email, password);
        const profile = await getDoc(doc(firestore, "users", credential.user.uid));
        if (!profile.exists() || profile.data().role !== "customer" || profile.data().active !== true) {
          await firebaseAuth.signOut();
          throw new Error("هذا الحساب غير مسجل كعميل نشط. استخدم مسار مقدم الخدمة أو تواصل مع الإدارة.");
        }
      }
      router.replace("/account/dashboard");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر إتمام العملية.");
    } finally { setBusy(false); }
  }
  return <>
    <SiteHeader />
    <main className="account-page">
      <Container>
        <section className="account-card">
          <p className="eyebrow">حساب العميل</p>
          <h1>{mode === "register" ? "أنشئ حسابك في مناسبات" : "تسجيل الدخول"}</h1>
          <p>استخدم حسابك لمتابعة طلبات المناسبات والتواصل مع مقدمي الخدمات.</p>
          <form onSubmit={submit}>
            {mode === "register" && <label>الاسم الكامل<input name="displayName" required autoComplete="name" /></label>}
            <label>البريد الإلكتروني<input name="email" type="email" required autoComplete="email" /></label>
            <label>كلمة المرور<input name="password" type="password" required minLength={6} autoComplete={mode === "register" ? "new-password" : "current-password"} /></label>
            {message && <p role="alert" className="account-message">{message}</p>}
            <button type="submit" disabled={busy}>{busy ? "جارٍ التنفيذ..." : mode === "register" ? "إنشاء الحساب" : "دخول"}</button>
          </form>
          <button className="account-mode-switch" type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setMessage(""); }}>
            {mode === "register" ? "لديك حساب؟ تسجيل الدخول" : "ليس لديك حساب؟ إنشاء حساب"}
          </button>
          <Link href="/provider/register">التسجيل كمقدم خدمة</Link>
        </section>
      </Container>
    </main>
    <SiteFooter />
  </>;
}

export default function AccountPage() {
  return <Suspense fallback={<main className="account-page" />}><AccountPageContent /></Suspense>;
}
