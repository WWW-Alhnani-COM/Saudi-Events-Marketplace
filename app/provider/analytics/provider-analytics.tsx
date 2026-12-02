"use client";

import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { firebaseAuth } from "../../lib/firebase/client";
import { ProviderStandaloneChrome } from "../provider-standalone-chrome";

type Order = {
  id: string;
  status?: string;
  eventType?: string;
  createdAt?: string | null;
  total?: number;
  estimatedTotal?: number;
};

type AnalyticsResponse = { orders?: Order[]; error?: string };
const statusNames: Record<string, string> = {
  new: "جديد", pending: "قيد المراجعة", accepted: "مقبول", confirmed: "مؤكد",
  in_progress: "قيد التنفيذ", completed: "مكتمل", cancelled: "ملغي", rejected: "مرفوض",
};

export default function ProviderAnalyticsPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [message, setMessage] = useState("");
  const [period, setPeriod] = useState("all");
  const [loading, setLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    const auth = firebaseAuth;
    if (!auth) {
      setMessage("خدمة تسجيل الدخول غير مهيأة حالياً.");
      setLoading(false);
      return;
    }

    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (!user) {
        setOrders([]);
        setMessage("انتهت جلسة الدخول. سجّل الدخول مجدداً لعرض التحليلات.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setMessage("");
      try {
        const token = await user.getIdToken();
        const response = await fetch("/api/provider/analytics", {
          method: "GET",
          headers: { Authorization: "Bearer " + token },
          cache: "no-store",
        });
        const result = await response.json() as AnalyticsResponse;
        if (!response.ok) throw new Error(result.error || "تعذر تحميل تحليلات النشاط.");
        if (active) setOrders(Array.isArray(result.orders) ? result.orders : []);
      } catch (error) {
        if (active) {
          setOrders([]);
          setMessage(error instanceof Error ? error.message : "تعذر تحميل تحليلات النشاط.");
        }
      } finally {
        if (active) setLoading(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [retryKey]);

  const filteredOrders = useMemo(() => {
    if (period === "all") return orders;
    const cutoff = now - Number(period) * 86_400_000;
    return orders.filter((order) => {
      if (!order.createdAt) return false;
      const created = new Date(order.createdAt).getTime();
      return Number.isFinite(created) && created >= cutoff && created <= now;
    });
  }, [orders, period, now]);

  const monthly = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of filteredOrders) {
      if (!order.createdAt) continue;
      const date = new Date(order.createdAt);
      if (!Number.isFinite(date.getTime())) continue;
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-8).map(([key, count]) => ({
      month: new Date(key + "-01T12:00:00").toLocaleDateString("ar-SA", { month: "short", year: "2-digit" }),
      count,
    }));
  }, [filteredOrders]);

  const statusData = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of filteredOrders) {
      const key = statusNames[String(order.status)] || String(order.status || "غير محدد");
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()].map(([status, count]) => ({ status, count }));
  }, [filteredOrders]);

  const eventData = useMemo(() => {
    const map = new Map<string, number>();
    for (const order of filteredOrders) {
      const key = order.eventType || "غير محدد";
      map.set(key, (map.get(key) || 0) + 1);
    }
    return [...map.entries()].map(([event, count]) => ({ event, count })).sort((a, b) => b.count - a.count).slice(0, 6);
  }, [filteredOrders]);

  const completed = filteredOrders.filter((order) => order.status === "completed").length;
  const cancelled = filteredOrders.filter((order) => ["cancelled", "rejected"].includes(String(order.status))).length;
  const active = filteredOrders.filter((order) => !["completed", "cancelled", "rejected"].includes(String(order.status))).length;
  const totalValue = filteredOrders.filter((order) => order.status === "completed")
    .reduce((sum, order) => sum + Number(order.total || order.estimatedTotal || 0), 0);
  const completionRate = filteredOrders.length ? Math.round(completed / filteredOrders.length * 100) : 0;
  const cancellationRate = filteredOrders.length ? Math.round(cancelled / filteredOrders.length * 100) : 0;
  const averageValue = completed ? totalValue / completed : 0;

  return (
    <ProviderStandaloneChrome page="analytics">
      <main className="provider-standalone-page provider-analytics-page" dir="rtl">
        <header className="provider-section-header">
          <div><small>مؤشرات الأداء</small><h1>تحليلات النشاط</h1><p>ملخص الطلبات والأنشطة المسجلة في حساب مقدم الخدمة.</p></div>
        </header>

        {message && <div className="provider-inline-alert" role="alert">
          <span>{message}</span>
          <button type="button" className="button button-outline" onClick={() => setRetryKey((value) => value + 1)}>إعادة المحاولة</button>
        </div>}

        <section className="provider-panel provider-analytics-toolbar">
          <label className="provider-field">
            <span>الفترة الزمنية للتحليل</span>
            <select value={period} onChange={(event) => setPeriod(event.target.value)}>
              <option value="all">كل الفترة</option><option value="30">آخر 30 يوماً</option>
              <option value="90">آخر 90 يوماً</option><option value="365">آخر 12 شهراً</option>
            </select>
          </label>
          <small>{loading ? "جارٍ تحميل بيانات التحليلات…" : `النتائج المعروضة: ${filteredOrders.length} طلب من أصل ${orders.length}`}</small>
        </section>

        {loading ? <section className="provider-panel provider-empty-state" role="status">جارٍ تحميل تحليلات النشاط…</section> : <>
          <section className="provider-stat-grid">
            <article><small>إجمالي الطلبات</small><strong>{filteredOrders.length}</strong></article>
            <article><small>الطلبات المكتملة</small><strong>{completed}</strong></article>
            <article><small>الطلبات النشطة</small><strong>{active}</strong></article>
            <article><small>قيمة الطلبات المكتملة المسجلة</small><strong>{totalValue.toLocaleString("ar-SA")} ر.س</strong></article>
            <article><small>معدل الإكمال</small><strong>{completionRate}%</strong></article>
            <article><small>معدل الإلغاء والرفض</small><strong>{cancellationRate}%</strong></article>
            <article><small>متوسط قيمة الطلب المكتمل</small><strong>{averageValue.toLocaleString("ar-SA", { maximumFractionDigits: 2 })} ر.س</strong></article>
          </section>

          {!filteredOrders.length ? <section className="provider-panel provider-empty-state"><strong>لا توجد طلبات خلال الفترة المحددة</strong><p>ستظهر المؤشرات والرسوم هنا عند تسجيل طلبات جديدة.</p></section> : <div className="provider-analytics-grid">
            <section className="provider-panel"><h2>الطلبات حسب الشهر</h2><div className="provider-chart"><ResponsiveContainer><BarChart data={monthly}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" name="الطلبات" fill="#0f766e" /></BarChart></ResponsiveContainer></div></section>
            <section className="provider-panel"><h2>توزيع حالات الطلبات</h2><div className="provider-chart"><ResponsiveContainer><PieChart><Pie data={statusData} dataKey="count" nameKey="status" outerRadius={95} label>{statusData.map((_, index) => <Cell key={index} fill={["#0f766e", "#d6a84b", "#64748b", "#2563eb", "#8b5cf6", "#dc2626", "#94a3b8"][index % 7]} />)}</Pie><Tooltip /><Legend /></PieChart></ResponsiveContainer></div></section>
            <section className="provider-panel"><h2>أنواع المناسبات الأكثر طلباً</h2><div className="provider-chart"><ResponsiveContainer><BarChart data={eventData} layout="vertical"><CartesianGrid strokeDasharray="3 3" /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="event" width={110} /><Tooltip /><Bar dataKey="count" name="الطلبات" fill="#2563eb" /></BarChart></ResponsiveContainer></div></section>
          </div>}
          <p className="provider-analytics-note">القيمة المالية هنا مجموع الحقول المالية الموجودة في الطلبات المكتملة فقط، وليست رصيداً مستحقاً أو مبلغاً تم تحصيله. راجع صفحة المستحقات للسجل المالي التجريبي.</p>
        </>}
      </main>
    </ProviderStandaloneChrome>
  );
}
