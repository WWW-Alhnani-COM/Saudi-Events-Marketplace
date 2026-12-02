"use client";
import { useEffect, useMemo, useState } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { collection, getDocs, onSnapshot, query, where } from "firebase/firestore";
import { firebaseAuth, firestore } from "../../lib/firebase/client";
import { ProviderStandaloneChrome } from "../provider-standalone-chrome";

type Order = { id: string; customerUid?: string; customerName?: string; customerEmail?: string; customerPhone?: string; status?: string; eventType?: string; eventDate?: string; createdAt?: { toDate?: () => Date } };
type Customer = { uid: string; name: string; email: string; phone: string; orders: Order[]; lastSeen: number };
const status: Record<string,string> = { new:"جديد", pending:"قيد المراجعة", accepted:"مقبول", confirmed:"مؤكد", in_progress:"قيد التنفيذ", completed:"مكتمل", cancelled:"ملغي", rejected:"مرفوض" };

export default function ProviderCustomersPage() {
  const [providerId,setProviderId]=useState("");
  const [orders,setOrders]=useState<Order[]>([]);
  const [search,setSearch]=useState("");
  const [statusFilter,setStatusFilter]=useState("all");
  const [error,setError]=useState("");
  useEffect(()=>{const auth=firebaseAuth;const db=firestore;if(!auth||!db)return;return onAuthStateChanged(auth,async user=>{if(!user){setProviderId("");return;}try{const rows=await getDocs(query(collection(db,"providers"),where("ownerUid","==",user.uid)));const provider=rows.docs.find(d=>d.data().status==="approved"&&d.data().active===true);if(!provider){setError("لا يوجد ملف مقدم خدمة معتمد لهذا الحساب.");return;}setProviderId(provider.id);}catch{setError("تعذر تحميل ملف مقدم الخدمة.");}});},[]);
  useEffect(()=>{const db=firestore;if(!db||!providerId)return;return onSnapshot(query(collection(db,"orders"),where("providerId","==",providerId)),snapshot=>setOrders(snapshot.docs.map(d=>({id:d.id,...d.data()} as Order))),()=>setError("تعذر تحميل سجلات العملاء والطلبات."));},[providerId]);
  const customers=useMemo<Customer[]>(()=>{const grouped=new Map<string,Customer>();for(const order of orders){if(!order.customerUid)continue;const date=order.createdAt?.toDate?.().getTime()||0;const current=grouped.get(order.customerUid)||{uid:order.customerUid,name:order.customerName||"عميل",email:order.customerEmail||"",phone:order.customerPhone||"",orders:[],lastSeen:0};current.orders.push(order);if(date>=current.lastSeen){current.lastSeen=date;current.name=order.customerName||current.name;current.email=order.customerEmail||current.email;current.phone=order.customerPhone||current.phone;}grouped.set(order.customerUid,current);}return [...grouped.values()].sort((a,b)=>b.lastSeen-a.lastSeen);},[orders]);
  const filtered=customers.filter(c=>[c.name,c.email,c.phone,c.uid].join(" ").toLowerCase().includes(search.trim().toLowerCase())&&(statusFilter==="all"||c.orders.some(order=>order.status===statusFilter)));
  const repeatCustomers=customers.filter(customer=>customer.orders.length>1).length;
  const completedOrders=orders.filter(order=>order.status==="completed").length;
  const activeOrders=orders.filter(order=>!["completed","cancelled","rejected"].includes(String(order.status))).length;
  return <ProviderStandaloneChrome page="customers"><main className="provider-standalone-page" dir="rtl" style={{maxWidth:1180,margin:"0 auto",padding:"24px 20px 48px"}}>
    <header><small>إدارة العلاقات</small><h1>العملاء</h1><p>سجل موحد للعملاء الذين لديهم طلبات مرتبطة بنشاطك، مستخرج من الطلبات الفعلية.</p></header>
    {error&&<p role="alert">{error}</p>}
    <section className="provider-stat-grid">
      <article><small>إجمالي العملاء</small><strong>{customers.length}</strong></article>
      <article><small>إجمالي الطلبات</small><strong>{orders.length}</strong></article>
      <article><small>طلبات مكتملة</small><strong>{completedOrders}</strong></article>
      <article><small>طلبات نشطة</small><strong>{activeOrders}</strong></article>
      <article><small>عملاء متكررون</small><strong>{repeatCustomers}</strong></article>
    </section>
    <section className="provider-panel" style={{marginTop:18}}>
      <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",alignItems:"center"}}>
        <h2>قاعدة العملاء</h2>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          <input aria-label="البحث عن عميل" placeholder="ابحث بالاسم أو البريد أو الجوال" value={search} onChange={e=>setSearch(e.target.value)} style={{minWidth:240}}/>
          <select aria-label="تصفية العملاء حسب حالة الطلب" value={statusFilter} onChange={e=>setStatusFilter(e.target.value)}>
            <option value="all">كل الحالات</option>{Object.entries(status).map(([value,label])=><option key={value} value={value}>{label}</option>)}
          </select>
        </div>
      </div>
      <small>عرض {filtered.length} من {customers.length} عميل</small>
      <div className="provider-table-wrap"><table className="provider-table">
        <thead><tr><th>العميل</th><th>التواصل</th><th>عدد الطلبات</th><th>آخر طلب</th><th>آخر مناسبة</th><th>آخر حالة</th><th>سجل العميل</th></tr></thead>
        <tbody>{filtered.map(customer=>{const latest=customer.orders.reduce((best,current)=>((current.createdAt?.toDate?.().getTime()||0)>(best.createdAt?.toDate?.().getTime()||0)?current:best),customer.orders[0]);return <tr key={customer.uid}>
          <td><strong>{customer.name}</strong><small>{customer.uid.slice(0,10)}</small></td>
          <td>{customer.phone?<a href={`tel:${customer.phone}`}>{customer.phone}</a>:"—"}<small>{customer.email?<a href={`mailto:${customer.email}`}>{customer.email}</a>:"—"}</small></td>
          <td>{customer.orders.length}</td><td>{customer.lastSeen?new Date(customer.lastSeen).toLocaleDateString("ar-SA"):"—"}</td>
          <td>{latest?.eventType||"—"}</td><td>{status[String(latest?.status)]||latest?.status||"—"}</td>
          <td><details><summary>عرض الطلبات ({customer.orders.length})</summary><div style={{minWidth:260,padding:8}}>{[...customer.orders].sort((a,b)=>(b.createdAt?.toDate?.().getTime()||0)-(a.createdAt?.toDate?.().getTime()||0)).map(order=><div key={order.id} style={{padding:"8px 0",borderBottom:"1px solid var(--border, #ddd)"}}><strong>#{order.id.slice(0,10)}</strong> · {order.eventType||"مناسبة"}<small style={{display:"block"}}>{order.eventDate||"موعد غير محدد"} · {status[String(order.status)]||order.status||"غير محدد"}</small></div>)}</div></details></td>
        </tr>;})}{!filtered.length&&<tr><td colSpan={7}>لا توجد نتائج مطابقة.</td></tr>}</tbody>
      </table></div>
    </section>
    <p style={{marginTop:14,color:"var(--muted, #667085)"}}>هذه الصفحة لا تنشئ ملفاً خاصاً جديداً للعميل ولا تعرض بيانات خارج الطلبات التي يحق لمقدم الخدمة الوصول إليها. سجل العميل يعرض طلباته المسجلة فقط.</p>
  </main></ProviderStandaloneChrome>;
}
