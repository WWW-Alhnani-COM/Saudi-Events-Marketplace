"use client";

import { useEffect, useMemo, useState } from "react";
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
  const [repeatFrom, setRepeatFrom] = useState(date);
  const [repeatTo, setRepeatTo] = useState(date);
  const [weekdays, setWeekdays] = useState<number[]>([0,1,2,3,4,5,6]);
  const [rangeBusy, setRangeBusy] = useState(false);
  const [rangeMessage, setRangeMessage] = useState("");
  const [year, month] = date.split("-").map(Number);
  const calendarCells = useMemo(() => {
    const offset = new Date(year, month - 1, 1).getDay();
    const count = new Date(year, month, 0).getDate();
    return [...Array(offset).fill(null), ...Array.from({ length: count }, (_, index) => index + 1)];
  }, [year, month]);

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

  function validateSchedule(): string | null {
    if (!isAvailable) return null;
    if (!slots.length) return "أضف فترة زمنية واحدة على الأقل أو اجعل اليوم غير متاح.";
    const normalized = slots.map(slot => ({ start: slot.start, end: slot.end }));
    if (normalized.some(slot => !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.start) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(slot.end) || slot.start >= slot.end)) {
      return "تحقق من أوقات البداية والنهاية لكل فترة؛ يجب أن تكون النهاية بعد البداية.";
    }
    normalized.sort((a, b) => a.start.localeCompare(b.start));
    for (let index = 1; index < normalized.length; index++) {
      if (normalized[index].start < normalized[index - 1].end) return "الفترات الزمنية متداخلة. عدّلها بحيث لا تتداخل.";
    }
    return null;
  }

  async function applyRange() {
    const user = firebaseAuth?.currentUser;
    if (!user || !providerId) { setRangeMessage("يلزم تسجيل الدخول بحساب مقدم خدمة موثّق."); return; }
    const start = new Date(repeatFrom + "T12:00:00");
    const end = new Date(repeatTo + "T12:00:00");
    const days = Math.floor((end.getTime() - start.getTime()) / 86400000) + 1;
    if (!Number.isFinite(days) || days < 1 || days > 90 || !weekdays.length) { setRangeMessage("اختر نطاقاً صحيحاً لا يتجاوز 90 يوماً وحدد أيام الأسبوع."); return; }
    const scheduleError = validateSchedule();
    if (scheduleError) { setRangeMessage(scheduleError); return; }
    setRangeBusy(true); setRangeMessage("");
    try {
      const token = await user.getIdToken();
      const dates: string[] = [];
      for (let i = 0; i < days; i++) {
        const current = new Date(start); current.setDate(start.getDate() + i);
        if (weekdays.includes(current.getDay())) dates.push(`${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,"0")}-${String(current.getDate()).padStart(2,"0")}`);
      }
      if (!dates.length) throw new Error("لا توجد أيام مطابقة ضمن النطاق.");
      const results = await Promise.allSettled(dates.map(async targetDate => {
        const response = await fetch("/api/provider/availability", {
          method: "PUT", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
          body: JSON.stringify({ date: targetDate, isAvailable, timeSlots: slots, note }),
        });
        const result = await response.json() as { error?: string };
        if (!response.ok) throw new Error(result.error || "تعذر حفظ أحد الأيام.");
        return targetDate;
      }));
      const succeeded = results.filter(result => result.status === "fulfilled").length;
      const failed = results.length - succeeded;
      setRangeMessage(failed ? `تم حفظ ${succeeded} من ${results.length} يوماً، وتعذر حفظ ${failed}. راجع التواريخ وأعد المحاولة للأيام غير المحفوظة.` : `تم تطبيق الجدول على ${succeeded} يوماً. هذا تطبيق للتواريخ المحددة وليس قاعدة تكرار تلقائية للمستقبل.`);
    } catch (error) { setRangeMessage(error instanceof Error ? error.message : "تعذر تطبيق الجدول."); }
    finally { setRangeBusy(false); }
  }

  async function save() {
    const user = firebaseAuth?.currentUser;
    if (!user || !providerId) { setMessage("يلزم تسجيل الدخول بحساب مقدم خدمة موثّق."); return; }
    const scheduleError = validateSchedule();
    if (scheduleError) { setMessage(scheduleError); return; }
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
        <div>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}><h2>التقويم الشهري</h2><div style={{display:"flex",alignItems:"center",gap:8}}><button type="button" className="button button-outline" aria-label="الشهر السابق" onClick={() => { const previous = new Date(year, month - 2, 1); setDate(`${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}-01`); }}>السابق</button><strong>{new Date(year, month - 1, 1).toLocaleDateString("ar-SA", { month: "long", year: "numeric" })}</strong><button type="button" className="button button-outline" aria-label="الشهر التالي" onClick={() => { const next = new Date(year, month, 1); setDate(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-01`); }}>التالي</button></div></div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7,minmax(0,1fr))", gap: 6, textAlign: "center" }}>
            {["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map(day => <strong key={day} style={{ fontSize: 12 }}>{day}</strong>)}
            {calendarCells.map((day, index) => day === null
              ? <span key={"empty-"+index} />
              : <button key={day} type="button" aria-pressed={date === `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`} onClick={() => setDate(`${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}`)} style={{ minHeight: 40, borderRadius: 9, border: date === `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}` ? "2px solid var(--primary, #0f766e)" : "1px solid var(--border, #ddd)", background: date === `${year}-${String(month).padStart(2,"0")}-${String(day).padStart(2,"0")}` ? "var(--surface-muted, #eef6f5)" : "transparent" }}>{day}</button>)}
          </div>
        </div>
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
        <div style={{ borderTop: "1px solid var(--border, #ddd)", paddingTop: 18, display: "grid", gap: 12 }}>
          <h2>تطبيق جدول على نطاق من الأيام</h2>
          <p>انسخ نفس ساعات التوافر إلى أيام الأسبوع المختارة خلال فترة لا تتجاوز 90 يوماً.</p>
          <div className="provider-form-grid">
            <label>من تاريخ<input type="date" value={repeatFrom} onChange={e => setRepeatFrom(e.target.value)} /></label>
            <label>إلى تاريخ<input type="date" min={repeatFrom} value={repeatTo} onChange={e => setRepeatTo(e.target.value)} /></label>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {["الأحد","الإثنين","الثلاثاء","الأربعاء","الخميس","الجمعة","السبت"].map((label,index) => <label key={label} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}><input type="checkbox" checked={weekdays.includes(index)} onChange={e => setWeekdays(current => e.target.checked ? [...current,index] : current.filter(day => day !== index))} />{label}</label>)}
          </div>
          <button type="button" className="button button-outline" disabled={rangeBusy || !providerId} onClick={() => void applyRange()}>{rangeBusy ? "جارٍ تطبيق الجدول..." : "تطبيق الجدول على الأيام المحددة"}</button>
          {rangeMessage && <p role="status">{rangeMessage}</p>}
        </div>
      </section>
      <p style={{ marginTop: 16, color: "var(--muted, #667085)" }}>يتم التحقق من التوافر عند إنشاء الطلب على الخادم. لا يعني تحديد الفترة وجود حجز مؤكد أو عملية دفع.</p>
    </main>
  </ProviderStandaloneChrome>;
}
