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
type LoginAccountType = "customer" | "provider";

function AccountPageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<AccountMode>(() => searchParams.get("mode") === "login" ? "login" : "register");
  const [accountType, setAccountType] = useState<LoginAccountType>(() => searchParams.get("type") === "provider" ? "provider" : "customer");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [email, setEmail] = useState("");

  function selectAccountType(type: LoginAccountType) {
    setAccountType(type);
    setMode("login");
    setMessage("");
    router.replace(`/account?mode=login&type=${type}`, { scroll: false });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!firebaseAuth || !firestore) {
      setMessage("الخدمة غير مهيأة. تحقق من متغيرات البيئة.");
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
        const data = profile.exists() ? profile.data() : null;
        const validRole = accountType === "customer"
          ? data?.role === "customer"
          : data?.role === "provider" || data?.role === "provider_pending";
        if (!data || !validRole || data.active !== true) {
          await firebaseAuth.signOut();
          throw new Error(accountType === "customer"
            ? "هذا الحساب غير مسجل كعميل نشط. اختر تبويب مقدم الخدمة إذا كان حسابك مخصصاً لتقديم الخدمات."
            : "هذا الحساب غير مسجل كمقدم خدمة نشط. تحقق من بيانات الحساب أو تواصل مع الإدارة.");
        }
      }
      router.replace(accountType === "provider" && mode === "login" ? "/provider/dashboard" : "/account/dashboard");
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
      setMessage(error instanceof Error && !code ? error.message : known[code] || "تعذر إتمام العملية. تحقق من إعداد الخدمة وحاول مجدداً.");
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "register" ? "أنشئ حسابك في مناسبات"
    : mode === "reset" ? "استعادة كلمة المرور" : "تسجيل الدخول";
  const isProviderLogin = accountType === "provider" && mode !== "register";

  return <>
    <SiteHeader />
    <main className="account-page">
      <Container>
        <section className="account-card">
          {mode !== "register" && <div className="account-type-tabs" role="tablist" aria-label="نوع الحساب">
            <button type="button" role="tab" aria-selected={accountType === "customer"} className={accountType === "customer" ? "active" : ""} onClick={() => selectAccountType("customer")}>
              <span aria-hidden="true">♙</span><span>حساب العميل</span>
            </button>
            <button type="button" role="tab" aria-selected={accountType === "provider"} className={accountType === "provider" ? "active" : ""} onClick={() => selectAccountType("provider")}>
              <span aria-hidden="true">▣</span><span>حساب مقدم الخدمة</span>
            </button>
          </div>}
          <p className="eyebrow">{mode === "register" ? "حساب العميل" : accountType === "provider" ? "مساحة مقدم الخدمة" : "حساب العميل"}</p>
          <h1>{title}</h1>
          <p>{mode === "reset"
            ? "أدخل البريد الإلكتروني المرتبط بحسابك لإرسال رابط آمن لإعادة تعيين كلمة المرور."
            : mode === "register"
              ? "أنشئ حسابك لمتابعة طلبات المناسبات والتواصل مع مقدمي الخدمات."
              : isProviderLogin
                ? "سجّل الدخول لإدارة خدماتك وطلباتك واشتراكك."
                : "استخدم حسابك لمتابعة طلبات المناسبات والتواصل مع مقدمي الخدمات."}</p>
          <form onSubmit={submit}>
            {mode === "register" && <label>الاسم الكامل<input name="displayName" required autoComplete="name" /></label>}
            <label>البريد الإلكتروني<input name="email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
            {mode !== "reset" && <label>كلمة المرور<input name="password" type="password" required minLength={6} autoComplete={mode === "register" ? "new-password" : "current-password"} /></label>}
            {message && <p role="status" className="account-message">{message}</p>}
            <button type="submit" disabled={busy}>{busy ? "جارٍ التنفيذ..." : mode === "register" ? "إنشاء الحساب" : mode === "reset" ? "إرسال رابط الاستعادة" : "تسجيل الدخول"}</button>
          </form>
          <div className="account-mode-switch">
            {mode === "login" && <button className="account-text-link" type="button" onClick={() => { setMode("reset"); setMessage(""); }}>نسيت كلمة المرور؟</button>}
            {mode === "reset"
              ? <button className="account-text-link account-back-link" type="button" onClick={() => { setMode("login"); setMessage(""); }}>العودة إلى تسجيل الدخول</button>
              : mode === "register"
                ? <button className="account-text-link" type="button" onClick={() => { setMode("login"); setAccountType("customer"); setMessage(""); router.replace("/account?mode=login&type=customer", { scroll: false }); }}>لديك حساب؟ تسجيل الدخول</button>
                : accountType === "customer"
                  ? <button className="account-text-link" type="button" onClick={() => { setMode("register"); setMessage(""); }}>ليس لديك حساب؟ إنشاء حساب</button>
                  : <Link className="account-text-link" href="/provider/register">ليس لديك حساب مقدم خدمة؟ إنشاء حساب</Link>}
          </div>
          {mode !== "register" && accountType === "customer" && <Link className="account-provider-link" href="/provider/register">التسجيل كمقدم خدمة</Link>}
          {mode === "register" && <Link className="account-provider-link" href="/provider/register">إنشاء حساب مقدم خدمة</Link>}
        </section>
      </Container>
    </main>
    <SiteFooter />
  </>;
}

export default function AccountPage() {
  return <Suspense fallback={<main className="account-page" />}><AccountPageContent /></Suspense>;
}
