"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminChrome } from "../admin-chrome";
import { collection, onSnapshot } from "firebase/firestore";
import { firestore } from "../../lib/firebase/client";
import {
  ResponsiveContainer, AreaChart, Area, CartesianGrid, XAxis, YAxis, Tooltip,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from "recharts";

type RecordItem = { id: string; createdAt?: { toDate?: () => Date } | Date | string; status?: string; [key: string]: unknown };
type Dataset = { users: RecordItem[]; providers: RecordItem[]; services: RecordItem[]; orders: RecordItem[]; quotations: RecordItem[]; conversations: RecordItem[]; subscriptions: RecordItem[]; notifications: RecordItem[]; supportTickets: RecordItem[] };
const sources: (keyof Dataset)[] = ["users","providers","services","orders","quotations","conversations","subscriptions","notifications","supportTickets"];
const labels: Record<keyof Dataset,string> = {users:"المستخدمون",providers:"مقدمو الخدمات",services:"الخدمات",orders:"الطلبات",quotations:"عروض الأسعار",conversations:"المحادثات",subscriptions:"الاشتراكات",notifications:"الإشعارات",supportTickets:"بلاغات الدعم"};
const empty: Dataset = {users:[],providers:[],services:[],orders:[],quotations:[],conversations:[],subscriptions:[],notifications:[],supportTickets:[]};
function asDate(value: RecordItem["createdAt"]): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === "string") { const parsed = new Date(value); return Number.isNaN(parsed.getTime()) ? null : parsed; }
  if (typeof value === "object" && value && "toDate" in value && typeof value.toDate === "function") return value.toDate();
  return null;
}
function dateKey(date: Date) { return date.toISOString().slice(0,10); }
function Metric({label,value,detail}:{label:string;value:number;detail:string}) { return <article className="ops-metric"><span>{label}</span><strong>{value.toLocaleString("ar-SA")}</strong><small>{detail}</small></article>; }

export function OperationsWorkspace() {
  const [data,setData] = useState<Dataset>(empty);
  const [ready,setReady] = useState(() => !firestore);
  const [errors,setErrors] = useState<string[]>(() => firestore ? [] : ["Firebase غير مهيأ؛ لا يمكن قراءة البيانات الحية."]);
  const [from,setFrom] = useState(() => { const d=new Date(); d.setDate(d.getDate()-29); return dateKey(d); });
  const [to,setTo] = useState(() => dateKey(new Date()));
  const [entity,setEntity] = useState<keyof Dataset>("orders");
  const [trackingSearch,setTrackingSearch] = useState("");
  useEffect(() => {
    const db = firestore;
    if (!db) return;
    let pending = sources.length;
    const stops = sources.map((name) => onSnapshot(collection(db,name), (snapshot) => {
      setData(old => ({...old,[name]:snapshot.docs.map(doc => ({id:doc.id,...doc.data()} as RecordItem))}));
      pending -= 1; if (pending <= 0) setReady(true);
    }, (error) => {
      setErrors(old => [...old, name + ": " + error.message]);
      pending -= 1; if (pending <= 0) setReady(true);
    }));
    return () => stops.forEach(stop => stop());
  },[firestore]);
  const filtered = useMemo(() => {
    const start = new Date(from+"T00:00:00");
    const end = new Date(to+"T23:59:59");
    return Object.fromEntries(sources.map(name => [name,data[name].filter(item => {
      const date=asDate(item.createdAt); return !date || (date >= start && date <= end);
    })])) as Dataset;
  },[data,from,to]);
  const timeline = useMemo(() => {
    const days: Record<string,{date:string;orders:number;users:number;services:number;support:number}> = {};
    for (const name of ["orders","users","services","supportTickets"] as const) {
      for (const item of filtered[name]) {
        const d=asDate(item.createdAt); if(!d) continue;
        const key=dateKey(d); days[key] ??= {date:key,orders:0,users:0,services:0,support:0};
        const target = name==="supportTickets"?"support":name; days[key][target as "orders"|"users"|"services"|"support"]++;
      }
    }
    return Object.values(days).sort((a,b)=>a.date.localeCompare(b.date));
  },[filtered]);
  const statuses = useMemo(() => {
    const counts: Record<string,number> = {};
    for(const item of filtered[entity]) { const key=String(item.status || "غير محدد"); counts[key]=(counts[key]||0)+1; }
    return Object.entries(counts).map(([name,value])=>({name,value}));
  },[filtered,entity]);
  const total = sources.reduce((sum,key)=>sum+filtered[key].length,0);
  const trackingRows = filtered[entity].filter(item => JSON.stringify(item).toLowerCase().includes(trackingSearch.toLowerCase())).slice(0,50);
  return <AdminChrome page="operations"><main className="ops-page" dir="rtl">
    <header className="ops-header"><div><small>إدارة المنصة / التحليلات</small><h1>مركز الأداء والتتبع</h1><p>مؤشرات مستمدة من مجموعات Firestore المتاحة لحساب الإدارة.</p></div></header>
    <section className="ops-filters"><label>من تاريخ<input type="date" value={from} max={to} onChange={e=>setFrom(e.target.value)}/></label><label>إلى تاريخ<input type="date" value={to} min={from} onChange={e=>setTo(e.target.value)}/></label><label>تحليل الحالة<select value={entity} onChange={e=>setEntity(e.target.value as keyof Dataset)}>{sources.map(s=><option key={s} value={s}>{labels[s]}</option>)}</select></label><button type="button" onClick={()=>{const d=new Date();setTo(dateKey(d));d.setDate(d.getDate()-29);setFrom(dateKey(d));}}>آخر 30 يوماً</button></section>
    {!ready&&<p className="ops-info">جارٍ تحميل بيانات المنصة...</p>}
    {errors.length>0&&<div className="ops-warning"><strong>بعض مصادر البيانات غير متاحة</strong>{errors.map((e,i)=><p key={i}>{e}</p>)}</div>}
    <section className="ops-metrics">
      {sources.map(key=><Metric key={key} label={labels[key]} value={filtered[key].length} detail="ضمن الفترة المحددة"/>)}
      <Metric label="إجمالي السجلات" value={total} detail="من المجموعات المتاحة"/>
    </section>
    <section className="ops-charts">
      <article className="ops-panel ops-chart-wide">
        <div className="ops-panel-head"><h2>مؤشرات حركة المنصة</h2><span>تحليل الفترة المحددة</span></div>
        <div className="ops-charts-pair" style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,320px),1fr))",gap:"20px",alignItems:"start"}}>
          <section className="ops-chart-card"><div className="ops-panel-head"><h3>حركة المنصة حسب التاريخ</h3><span>سجلات حسب يوم الإنشاء</span></div><div className="ops-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={timeline}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="date" tick={{fontSize:11}}/><YAxis allowDecimals={false}/><Tooltip/><Legend/><Area type="monotone" dataKey="orders" name="الطلبات" stroke="#168b73" fill="#168b73" fillOpacity={0.15}/><Area type="monotone" dataKey="users" name="المستخدمون" stroke="#4779c7" fill="#4779c7" fillOpacity={0.12}/><Area type="monotone" dataKey="services" name="الخدمات" stroke="#c38a38" fill="#c38a38" fillOpacity={0.12}/><Area type="monotone" dataKey="support" name="بلاغات الدعم" stroke="#b85b67" fill="#b85b67" fillOpacity={0.10}/></AreaChart></ResponsiveContainer></div></section>
          <section className="ops-chart-card"><div className="ops-panel-head"><h3>توزيع الحالات</h3><span>{labels[entity]}</span></div><div className="ops-chart"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statuses} dataKey="value" nameKey="name" outerRadius={95} label>{statuses.map((_,i)=><Cell key={i} fill={["#168b73","#4779c7","#c38a38","#b85b67","#89949d"][i%5]}/>)}</Pie><Tooltip/><Legend/></PieChart></ResponsiveContainer></div></section>
        </div>
      </article>
      <article className="ops-panel ops-chart-wide"><div className="ops-panel-head"><h2>مقارنة مجموعات المنصة</h2><span>عدد السجلات ضمن الفترة</span></div><div className="ops-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={sources.map(key=>({name:labels[key],count:filtered[key].length}))}><CartesianGrid strokeDasharray="3 3" vertical={false}/><XAxis dataKey="name" tick={{fontSize:11}}/><YAxis allowDecimals={false}/><Tooltip/><Bar dataKey="count" name="السجلات" fill="#168b73" radius={[7,7,0,0]}/></BarChart></ResponsiveContainer></div></article>
    </section>
    <section className="ops-panel ops-tracking"><div className="ops-panel-head"><h2>تتبع السجلات بالتفصيل</h2><span>{labels[entity]} · {trackingRows.length} من أصل {filtered[entity].length}</span></div><input className="ops-search" value={trackingSearch} onChange={e=>setTrackingSearch(e.target.value)} placeholder="ابحث بمعرّف العميل أو مقدم الخدمة أو الطلب أو الحالة..."/><div className="ops-table-wrap"><table className="ops-table"><thead><tr><th>المعرّف</th><th>الاسم أو المرجع</th><th>الحالة</th><th>تاريخ الإنشاء</th></tr></thead><tbody>{trackingRows.map(item=><tr key={item.id}><td>{item.id}</td><td>{String(item.displayName||item.businessName||item.title||item.subject||item.email||item.customerUid||item.providerId||item.ownerUid||"—")}</td><td>{String(item.status||"—")}</td><td>{asDate(item.createdAt)?.toLocaleString("ar-SA")||"—"}</td></tr>)}{trackingRows.length===0&&<tr><td colSpan={4}>لا توجد سجلات مطابقة.</td></tr>}</tbody></table></div></section>
    <p className="ops-footnote">ملاحظة دقة: الأرقام تعكس المستندات التي يستطيع حساب الإدارة قراءتها حالياً، ولا تُحسب كإحصاءات مكتملة إذا كانت بعض المجموعات غير متاحة أو كانت تواريخ الإنشاء غير مسجلة. بيانات الواجهة التجريبية المحلية لا تظهر هنا.</p>
  </main></AdminChrome>;
}
