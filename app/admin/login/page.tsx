"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { sendPasswordResetEmail, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { firebaseAuth, firestore, isFirebaseConfigured } from "../../lib/firebase/client";

export default function AdminLoginPage() {
  const router = useRouter();
  const [notice] = useState(() => {
    if (typeof window === "undefined") return "";
    const reason = new URLSearchParams(window.location.search).get("reason");
    return reason === "forbidden" ? "الحساب المسجل لا يملك صلاحية المدير."
      : reason === "configuration" ? "يلزم إكمال إعداد متغيرات الخدمة قبل تسجيل الدخول."
      : reason === "verification" ? "تعذر التحقق من ملف المدير في قاعدة البيانات." : "";
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!isFirebaseConfigured || !firebaseAuth || !firestore) {
      setError("إعداد الخدمة غير مكتمل. أضف متغيرات NEXT_PUBLIC_FIREBASE في إعدادات بيئة النشر ثم أعد النشر.");
      return;
    }

    setLoading(true);
    try {
      if (resetMode) {
        await sendPasswordResetEmail(firebaseAuth, email.trim());
        setSuccess("إذا كان البريد مسجلاً، فستصلك رسالة تتضمن رابط إعادة تعيين كلمة المرور. تحقق من مجلد الرسائل غير المرغوب فيها أيضاً.");
        return;
      }

      const credential = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
      const profile = await getDoc(doc(firestore, "users", credential.user.uid));
      const data = profile.data();

      if (!profile.exists() || !["admin", "admin_staff"].includes(data?.role) || data?.active !== true) {
        await signOut(firebaseAuth);
        setError("هذا الحساب لا يملك صلاحية إدارة المنصة.");
        return;
      }

      router.replace("/admin/dashboard");
    } catch (cause) {
      const code = typeof cause === "object" && cause !== null && "code" in cause
        ? String((cause as { code: unknown }).code)
        : "";

      if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        setError("البريد الإلكتروني أو كلمة المرور غير صحيحة.");
      } else if (code === "auth/too-many-requests") {
        setError("تم إيقاف المحاولات مؤقتاً لكثرة المحاولات. حاول لاحقاً.");
      } else if (code === "auth/invalid-email") {
        setError("صيغة البريد الإلكتروني غير صحيحة.");
      } else {
        setError("تعذر إتمام العملية. تحقق من إعداد الخدمة وقواعد قاعدة البيانات.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <main dir="rtl" style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 20, background: "#F8F6F0", color: "#252B29", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "100%", maxWidth: 420, padding: 28, border: "1px solid #E9E5DC", borderRadius: 20, background: "#fff", boxShadow: "0 18px 50px rgba(18,60,53,.08)" }}>
        <div style={{ width: 48, height: 48, display: "grid", placeItems: "center", borderRadius: 14, background: "#123C35", color: "#D5B982", fontSize: 24, fontWeight: 700, marginBottom: 18 }}>م</div>
        <p style={{ margin: "0 0 8px", color: "#8A7650", fontSize: 13 }}>مناسبات · الإدارة</p>
        <h1 style={{ margin: "0 0 8px", fontSize: 25 }}>{resetMode ? "استعادة كلمة مرور الإدارة" : "تسجيل دخول المدير"}</h1>
        <p style={{ margin: "0 0 24px", color: "#68716D", lineHeight: 1.8, fontSize: 14 }}>{resetMode ? "أدخل بريد حساب الإدارة لإرسال رابط إعادة تعيين كلمة المرور." : "سجّل الدخول بحساب المدير المعتمد في الخدمة."}</p>

        {notice ? <p role="status" style={{ padding: 12, borderRadius: 10, background: "#F8F6F0", color: "#765B27", fontSize: 13, lineHeight: 1.7 }}>{notice}</p> : null}
        {error ? <p role="alert" style={{ padding: 12, borderRadius: 10, background: "#FFF1EF", color: "#A33427", fontSize: 13, lineHeight: 1.7 }}>{error}</p> : null}
        {success ? <p role="status" style={{ padding: 12, borderRadius: 10, background: "#EDF7F0", color: "#245B39", fontSize: 13, lineHeight: 1.7 }}>{success}</p> : null}

        <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
          <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
            البريد الإلكتروني
            <input type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="admin@example.com" style={{ width: "100%", boxSizing: "border-box", padding: "13px 14px", border: "1px solid #D8DCD8", borderRadius: 10, background: "#fff", color: "#252B29", fontSize: 15 }} />
          </label>
          {!resetMode && <label style={{ display: "grid", gap: 7, fontSize: 14, fontWeight: 600 }}>
            كلمة المرور
            <input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} placeholder="أدخل كلمة المرور" style={{ width: "100%", boxSizing: "border-box", padding: "13px 14px", border: "1px solid #D8DCD8", borderRadius: 10, background: "#fff", color: "#252B29", fontSize: 15 }} />
          </label>}
          <button type="submit" disabled={loading} style={{ marginTop: 6, padding: 14, border: 0, borderRadius: 10, background: loading ? "#78908A" : "#123C35", color: "#fff", fontSize: 15, fontWeight: 700, cursor: loading ? "wait" : "pointer" }}>
            {loading ? "جارٍ التنفيذ..." : resetMode ? "إرسال رابط الاستعادة" : "تسجيل الدخول"}
          </button>
        </form>
        <button type="button" onClick={() => { setResetMode((value) => !value); setError(""); setSuccess(""); }} style={{ marginTop: 16, padding: 0, border: 0, background: "transparent", color: "#123C35", fontSize: 13, cursor: "pointer" }}>
          {resetMode ? "العودة إلى تسجيل الدخول" : "نسيت كلمة المرور؟"}
        </button>
        {!resetMode && <p style={{ margin: "18px 0 0", color: "#858D89", fontSize: 12, lineHeight: 1.7 }}>الوصول محصور بالحساب الذي يحمل role = admin أو admin_staff و active = true في قاعدة البيانات.</p>}
      </section>
    </main>
  );
}
