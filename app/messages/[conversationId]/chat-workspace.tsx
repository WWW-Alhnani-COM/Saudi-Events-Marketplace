"use client";
import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { onAuthStateChanged } from "firebase/auth";
import { collection, doc, getDoc, onSnapshot, orderBy, query } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";
import { ProviderStandaloneChrome } from "../../provider/provider-standalone-chrome";
import { SiteHeader } from "../../components/site-header";

type Msg = { id: string; senderUid?: string; text?: string; createdAt?: { toDate?: () => Date } };
export function ChatWorkspace({ conversationId }: { conversationId: string }) {
  const [uid, setUid] = useState("");
  const [accountRole, setAccountRole] = useState("");
  const [allowed, setAllowed] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [textValue, setTextValue] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!firebaseAuth) return;
    return onAuthStateChanged(firebaseAuth, user => setUid(user?.uid || ""));
  }, []);
  useEffect(() => {
    if (!uid || !firestore) return;
    void getDoc(doc(firestore, "users", uid)).then(snapshot => setAccountRole(snapshot.exists() ? String(snapshot.data().role || "") : "")).catch(() => setAccountRole(""));
  }, [uid]);
  useEffect(() => {
    if (!uid || !firestore) return;
    return onSnapshot(doc(firestore, "conversations", conversationId), snap => {
      if (!snap.exists()) { setAllowed(false); setError("المحادثة غير موجودة."); return; }
      const participants = snap.data().participantUids as string[];
      const permitted = Array.isArray(participants) && participants.includes(uid);
      setAllowed(permitted);
      setError(permitted ? "" : "ليس لديك صلاحية الوصول لهذه المحادثة.");
    }, () => setError("تعذر التحقق من صلاحية المحادثة."));
  }, [uid, conversationId]);
  useEffect(() => {
    if (!uid || !allowed) return;
    const user = firebaseAuth?.currentUser;
    if (!user) return;
    void user.getIdToken().then(token => fetch("/api/conversations/" + encodeURIComponent(conversationId) + "/read", { method: "POST", headers: { Authorization: "Bearer " + token } }));
  }, [uid, allowed, conversationId]);
  useEffect(() => {
    if (!uid || !allowed || !firestore) return;
    return onSnapshot(query(collection(firestore, "conversations", conversationId, "messages"), orderBy("createdAt", "asc")), snap => setMessages(snap.docs.map(d => ({ id: d.id, ...d.data() } as Msg))), () => setError("تعذر تحميل الرسائل."));
  }, [uid, allowed, conversationId]);
  async function send(event: FormEvent) {
    event.preventDefault();
    const user = firebaseAuth?.currentUser;
    const body = textValue.trim();
    if (!user || !body || busy) return;
    setBusy(true); setError("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/conversations/" + encodeURIComponent(conversationId) + "/messages", {
        method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ text: body }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر إرسال الرسالة.");
      setTextValue("");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "تعذر إرسال الرسالة."); }
    finally { setBusy(false); }
  }
  const content = <main className="ops-page" dir="rtl">
    <header className="ops-header"><div><small>مراسلات المنصة</small><h1>محادثة الطلب</h1><p>رقم الطلب: {conversationId}</p></div><Link href="/account/dashboard?section=orders">العودة للطلبات</Link></header>
    <section className="ops-panel">{error && <p role="alert">{error}</p>}{!allowed ? <p>جارٍ التحقق من صلاحية المحادثة...</p> : <>
      <div className="chat-messages" aria-live="polite">{messages.map(message => <article key={message.id} className="team-member"><strong>{message.senderUid === uid ? "أنت" : "الطرف الآخر"}</strong><p>{message.text}</p><small>{message.createdAt?.toDate?.().toLocaleString("ar-SA") || ""}</small></article>)}</div>
      <form className="customer-support-form" onSubmit={send}><label>رسالتك<textarea required maxLength={5000} value={textValue} onChange={event => setTextValue(event.target.value)} /></label><button disabled={busy || !textValue.trim()}>{busy ? "جارٍ الإرسال..." : "إرسال الرسالة"}</button></form>
    </>}</section>
  </main>;
  if (accountRole === "provider") return <ProviderStandaloneChrome page="messages">{content}</ProviderStandaloneChrome>;
  if (accountRole !== "provider") return <><SiteHeader /><div className="customer-chat-content">{content}</div><nav className="customer-bottom-nav customer-chat-bottom-nav" aria-label="تنقل حساب العميل"><Link href="/account/dashboard?section=overview"><span aria-hidden="true">⌂</span><small>الرئيسية</small></Link><Link href="/account/dashboard?section=services"><span aria-hidden="true">⌕</span><small>الخدمات</small></Link><Link href="/account/dashboard?section=providers"><span aria-hidden="true">✦</span><small>المقدمون</small></Link><Link href="/account/dashboard?section=cart"><span aria-hidden="true">▣</span><small>السلة</small></Link><Link className="active" href="/account/dashboard?section=more"><span aria-hidden="true">▦</span><small>المزيد</small></Link></nav></>;
  return content;
}
