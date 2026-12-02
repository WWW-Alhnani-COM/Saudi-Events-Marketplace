"use client";

import {useEffect,useState} from "react";
import {useParams} from "next/navigation";
import Link from "next/link";
import {collection,getDocs,query,where,doc,getDoc} from "firebase/firestore";
import {firestore} from "../../lib/firebase/client";

type PublicProfile={providerId:string;isPublic:boolean;businessName:string;description?:string;logoUrl?:string;city?:string;serviceAreas?:string[];categories?:string[];workingHours?:string;website?:string;socialLinks?:Record<string,string>;portfolio?:{title:string;imageUrl:string;mediaType?:"image"|"video";durationSeconds?:number}[]};
type PublicItem={id:string;title:string;description?:string;slug?:string;city?:string;price?:number;pricingOptions?:{price?:number;unit?:string}[];imageUrl?:string;providerId?:string};

export default function PublicProviderProfilePage(){
 const params=useParams<{providerId:string}>();const providerId=String(params.providerId||"");
 const [profile,setProfile]=useState<PublicProfile|null>(null);const [services,setServices]=useState<PublicItem[]>([]);const [products,setProducts]=useState<PublicItem[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 useEffect(()=>{let alive=true;async function load(){if(!firestore||!providerId){setLoading(false);setError("تعذر تحديد ملف مقدم الخدمة.");return;}try{const snap=await getDoc(doc(firestore,"publicProviderProfiles",providerId));if(!snap.exists()||snap.data().isPublic!==true){if(alive){setProfile(null);setLoading(false);}return;}const data={providerId:snap.id,...snap.data()} as PublicProfile;const [serviceSnap,productSnap]=await Promise.all([getDocs(query(collection(firestore,"services"),where("providerId","==",providerId),where("status","==","published"),where("active","==",true))),getDocs(query(collection(firestore,"providerProducts"),where("providerId","==",providerId),where("status","==","published"),where("active","==",true)))]);if(!alive)return;setProfile(data);setServices(serviceSnap.docs.map(d=>({id:d.id,...d.data()} as PublicItem)).filter(x=>x.title));setProducts(productSnap.docs.map(d=>({id:d.id,...d.data()} as PublicItem)).filter(x=>x.title));}catch(cause){if(alive)setError(cause instanceof Error?cause.message:"تعذر تحميل الملف العام.");}finally{if(alive)setLoading(false);}}void load();return()=>{alive=false;};},[providerId]);
 if(loading)return <main className="public-provider-page" dir="rtl"><p>جارٍ تحميل الملف التجاري...</p></main>;
 if(error)return <main className="public-provider-page" dir="rtl"><p role="alert">تعذر تحميل الملف التجاري: {error}</p><Link href="/explore">استكشاف مقدمي الخدمات</Link></main>;
 if(!profile)return <main className="public-provider-page" dir="rtl"><h1>الملف التجاري غير متاح</h1><p>قد يكون مقدم الخدمة لم ينشر ملفه العام بعد.</p><Link href="/explore">استكشاف الخدمات</Link></main>;
 const money=(n:number)=>new Intl.NumberFormat("ar-SA",{style:"currency",currency:"SAR",maximumFractionDigits:0}).format(n);
 return <main className="public-provider-page" dir="rtl">
  <header className="public-provider-hero"><div className="public-provider-brand">{profile.logoUrl?<img src={profile.logoUrl} alt={profile.businessName}/>:<span>{profile.businessName?.slice(0,1)||"م"}</span>}<div><small>الملف التجاري لمقدم الخدمة</small><h1>{profile.businessName}</h1><p>{[profile.city,...(profile.serviceAreas||[])].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(" · ")}</p></div></div>{profile.website&&<a href={profile.website} target="_blank" rel="noreferrer">الموقع الإلكتروني</a>}</header>
  {profile.description&&<section className="public-provider-section"><h2>نبذة عن النشاط</h2><p>{profile.description}</p></section>}
  {!!profile.categories?.length&&<section className="public-provider-section"><h2>التخصصات</h2><div className="public-provider-tags">{profile.categories.map(x=><span key={x}>{x}</span>)}</div></section>}
  {!!profile.workingHours&&<section className="public-provider-section"><h2>ساعات العمل</h2><p>{profile.workingHours}</p></section>}
  {!!profile.portfolio?.length&&<section className="public-provider-section"><h2>معرض الأعمال</h2><div className="public-provider-portfolio">{profile.portfolio.map((item,i)=><article key={item.imageUrl||i}>{item.mediaType==="video"?<video src={item.imageUrl} controls preload="metadata"/>:<img src={item.imageUrl} alt={item.title||"عمل من المعرض"}/>}<p>{item.title}</p></article>)}</div></section>}
  <section className="public-provider-section"><h2>الخدمات المنشورة <span>{services.length}</span></h2>{services.length?<div className="public-provider-grid">{services.map(item=><article key={item.id}><h3>{item.title}</h3><p>{item.description||item.city||""}</p><strong>{item.pricingOptions?.[0]?.price?money(Number(item.pricingOptions[0].price)):"اطلب عرض سعر"}</strong>{item.slug&&<Link href={"/services/"+item.slug}>عرض الخدمة</Link>}</article>)}</div>:<p>لا توجد خدمات منشورة حالياً.</p>}</section>
  <section className="public-provider-section"><h2>المنتجات <span>{products.length}</span></h2>{products.length?<div className="public-provider-grid">{products.map(item=><article key={item.id}>{item.imageUrl&&<img src={item.imageUrl} alt={item.title}/>}<h3>{item.title}</h3><p>{item.description||""}</p>{typeof item.price==="number"&&<strong>{money(item.price)}</strong>}</article>)}</div>:<p>لا توجد منتجات منشورة حالياً.</p>}</section>
  <footer className="public-provider-footer">تُعرض هنا المعلومات التي اختار مقدم الخدمة نشرها فقط.</footer>
 </main>;
}
