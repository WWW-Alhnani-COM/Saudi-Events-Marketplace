"use client";

import { useEffect, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import Link from "next/link";
import { collection, getDocs, query, where } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";
import { ProviderStandaloneChrome } from "../provider-standalone-chrome";

type Slot = { start: string; end: string };

export function AvailabilityManager() {
  const [providerId, setProviderId] = useState("");
  const [date, setDate] = useState(() => { const today = new Date(); return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`; });
  const [isAvailable, setIsAvailable] = useState(true);
  const [slots, setSlots] = useState<Slot[]>([{ start: "09:00", end: "17:00" }]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const auth = firebaseAuth;
    const db = firestore;
    if (!auth || !db) return;
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) { if (active) { setProviderId(""); setMessage("سجّل الدخول بحساب مقدم الخدمة للوصول إلى إدارة المواعيد."); } return; }
      try {
        const result = await getDocs(query(collection(db, "providers"), where("ownerUid", "==", user.uid)));
        if (!active) return;
        if (result.empty) { setProviderId(""); setMessage("لم يتم العثور على ملف مقدم الخدمة."); }
        else setProviderId(result.docs[0].id);
      } catch { if (active) setMessage("تعذر تحميل ملف مقدم الخدمة."); }
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadDay() {
      if (!providerId || !date) return;
      try {
        const response = await fetch("/api/provider/availability?providerId=" + encodeURIComponent(providerId) + "&date=" + encodeURIComponent(date));
        const result = await response.json() as { isAvailable?: boolean; timeSlots?: Slot[]; configured?: boolean; error?: string };
        if (!response.ok) throw new Error(result.error || "تعذر تحميل التوافر.");
        if (!active) return;
        setIsAvailable(result.isAvailable !== false);
        setSlots(result.configured && result.timeSlots?.length ? result.timeSlots : [{ start: "09:00", end: "17:00" }]);
      } catch (error) {
        if (active) setMessage(error instanceof Error ? error.message : "تعذر تحميل التوافر.");
      }
    }
    void loadDay();
    return () => { active = false; };
  }, [providerId, date]);

  async function save() {
    const user = firebaseAuth?.currentUser;
    if (!user || !providerId) { setMessage("يلزم تسجيل الدخول بحساب مقدم خدمة موثّق."); return; }
    setBusy(true); setMessage("");
    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/provider/availability", {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
        body: JSON.stringify({ date, isAvailable, timeSlots: slots, note }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "تعذر حفظ التوافر.");
      setMessage("تم حفظ توافر هذا اليوم.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر حفظ التوافر.");
    } finally { setBusy(false); }
  }

  return <ProviderStandaloneChrome page="availability">
    <main className="container provider-standalone-page" dir="rtl" style={{ maxWidth: 920, paddingTop: 24, paddingBottom: 40 }}>
      <div style={{ marginBottom: 24 }}>
        <Link href="/provider/dashboard">مساحة مقدم الخدمة</Link>
        <h1 style={{ margin: "14px 0 8px" }}>إدارة المواعيد والتوافر</h1>
        <p>حدد الأيام المتاحة والفترات الزمنية التي يمكن للعملاء إرسال طلبات الحجز خلالها.</p>
      </div>
      <section className="provider-panel" style={{ display: "grid", gap: 18 }}>
        <label>التاريخ<input type="date" value={date} onChange={event => setDate(event.target.value)} /></label>
        <label className="provider-availability-toggle">
          <input className="provider-availability-checkbox" type="checkbox" checked={isAvailable} onChange={event => setIsAvailable(event.currentTarget.checked)} aria-label="اليوم متاح لاستقبال الحجوزات" />
          اليوم متاح لاستقبال الحجوزات
        </label>
        {isAvailable && <div style={{ display: "grid", gap: 12 }}>
          <strong>الفترات الزمنية المتاحة</strong>
          {slots.map((slot, index) => <div key={index} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10, alignItems: "end" }}>
            <label>من<input type="time" value={slot.start} onChange={event => setSlots(current => current.map((item, i) => i === index ? { ...item, start: event.target.value } : item))} /></label>
            <label>إلى<input type="time" value={slot.end} onChange={event => setSlots(current => current.map((item, i) => i === index ? { ...item, end: event.target.value } : item))} /></label>
            <button type="button" className="button button-outline" onClick={() => setSlots(current => current.filter((_, i) => i !== index))}>حذف</button>
          </div>)}
          <button type="button" className="button button-outline" onClick={() => setSlots(current => [...current, { start: "09:00", end: "17:00" }])}>إضافة فترة زمنية</button>
        </div>}
        <label>ملاحظة داخلية (اختيارية)<textarea maxLength={300} value={note} onChange={event => setNote(event.target.value)} placeholder="مثال: الحجوزات المسائية فقط..." /></label>
        <button type="button" className="button button-primary" disabled={busy || !providerId} onClick={() => void save()}>{busy ? "جارٍ الحفظ..." : "حفظ التوافر"}</button>
        {message && <p role="status">{message}</p>}
      </section>
      <p style={{ marginTop: 16, color: "var(--muted, #667085)" }}>يتم التحقق من التوافر عند إنشاء الطلب على الخادم. لا يعني تحديد الفترة وجود حجز مؤكد أو عملية دفع.</p>
    </main>
  </ProviderStandaloneChrome>;
}
