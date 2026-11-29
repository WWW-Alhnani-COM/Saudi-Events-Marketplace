"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { firebaseAuth, firestore } from "../lib/firebase/client";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";
import { Container } from "../components/ui/container";

type AccountMode = "login" | "register" | "reset";

function AccountPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AccountMode>(() => searchParams.get("mode") === "login" ? "login" : "register");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseAuth || !firestore) {
      setMessage("Firebase غير مهيأ. تحقق من متغيرات البيئة.");
      return;
    }

    const form = new FormData(event.currentTarget);
    const submittedEmail = String(form.get("email") || "").trim();
    const password = String(form.get("password") || "");
    const displayName = String(form.get("displayName") || "").trim();
    setEmail(submittedEmail);
    setBusy(true);
    setMessage("");

    try {
      if (mode === "reset") {
        await sendPasswordResetEmail(firebaseAuth, submittedEmail);
        setMessage("إذا كان البريد مسجلاً، فستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور. تحقق أيضاً من البريد غير المرغوب فيه.");
        return;
      }

      if (mode === "register") {
        const credential = await createUserWithEmailAndPassword(firebaseAuth, submittedEmail, password);
        if (displayName) await updateProfile(credential.user, { displayName });
        await setDoc(doc(firestore, "users", credential.user.uid), {
          uid: credential.user.uid,
          displayName,
          email: credential.user.email,
          phone: "",
          city: "",
          role: "customer",
          active: true,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const credential = await signInWithEmailAndPassword(firebaseAuth, submittedEmail, password);
        const profile = await getDoc(doc(firestore, "users", credential.user.uid));
        if (!profile.exists() || profile.data().role !== "customer" || profile.data().active !== true) {
          await firebaseAuth.signOut();
          throw new Error("هذا الحساب غير مسجل كعميل نشط. استخدم مسار مقدم الخدمة أو تواصل مع الإدارة.");
        }
      }
      router.replace("/account/dashboard");
    } catch (error) {
      const code = typeof error === "object" && error !== null && "code" in error
        ? String((error as { code: unknown }).code)
        : "";
      const known: Record<string, string> = {
        "auth/email-already-in-use": "هذا البريد الإلكتروني مسجل بالفعل. سجّل الدخول بدلاً من إنشاء حساب جديد.",
        "auth/invalid-email": "صيغة البريد الإلكتروني غير صحيحة.",
        "auth/weak-password": "كلمة المرور ضعيفة. استخدم كلمة مرور أقوى.",
        "auth/invalid-credential": "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
        "auth/too-many-requests": "تم إيقاف المحاولات مؤقتاً لكثرة المحاولات. حاول لاحقاً.",
        "auth/network-request-failed": "تعذر الاتصال. تحقق من اتصال الإنترنت وحاول مجدداً.",
      };
      setMessage(error instanceof Error && !code ? error.message : known[code] || "تعذر إتمام العملية. تحقق من إعداد Firebase وحاول مجدداً.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "register" ? "أنشئ حسابك في مناسبات"
    : mode === "reset" ? "استعادة كلمة المرور" : "تسجيل الدخول";

  return <>
    <SiteHeader />
    <main className="account-page">
      <Container>
        <section className="account-card">
          <p className="eyebrow">حساب العميل</p>
          <h1>{title}</h1>
          <p>{mode === "reset"
            ? "أدخل البريد الإلكتروني المرتبط بحسابك لإرسال رابط آمن لإعادة تعيين كلمة المرور."
            : "استخدم حسابك لمتابعة طلبات المناسبات والتواصل مع مقدمي الخدمات."}</p>
          <form onSubmit={submit}>
            {mode === "register" && <label>الاسم الكامل<input name="displayName" required autoComplete="name" /></label>}
            <label>البريد الإلكتروني<input name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            {mode !== "reset" && <label>كلمة المرور<input name="password" type="password" required minLength={6} autoComplete={mode === "register" ? "new-password" : "current-password"} /></label>}
            {message && <p role="status" className="account-message">{message}</p>}
            <button type="submit" disabled={busy}>{busy ? "جارٍ التنفيذ..." : mode === "register" ? "إنشاء الحساب" : mode === "reset" ? "إرسال رابط الاستعادة" : "دخول"}</button>
          </form>
          <div className="account-mode-switch">
            {mode === "login" && <button type="button" onClick={() => { setMode("reset"); setMessage(""); }}>نسيت كلمة المرور؟</button>}
            {mode === "reset"
              ? <button type="button" onClick={() => { setMode("login"); setMessage(""); }}>العودة إلى تسجيل الدخول</button>
              : <button type="button" onClick={() => { setMode(mode === "register" ? "login" : "register"); setMessage(""); }}> 
                  {mode === "register" ? "لديك حساب؟ تسجيل الدخول" : "ليس لديك حساب؟ إنشاء حساب"}
                </button>}
          </div>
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
