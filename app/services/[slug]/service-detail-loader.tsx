"use client";
import {useEffect,useState} from "react";
import type {MarketplaceService} from "../../lib/demo-services";
import {getPublishedServices} from "../../lib/firebase/marketplace";
import {ServiceDetailClient} from "./service-detail-client";
type Live=MarketplaceService&{serviceId?:string;providerId?:string;providerUid?:string;isLive?:boolean};
export function ServiceDetailLoader({slug}:{slug:string}){
 const[service,setService]=useState<Live|null>(null);const[ready,setReady]=useState(false);const[error,setError]=useState("");
 useEffect(()=>{let alive=true;Promise.resolve().then(()=>getPublishedServices()).then(rows=>{if(!alive)return;const row=rows.find(x=>String(x.slug||"")===slug);if(!row){setService(null);return;}const prices=Array.isArray(row.pricingOptions)?row.pricingOptions:[];setService({slug,title:String(row.title||"خدمة مناسبات"),category:String(row.category||row.categoryId||""),provider:String(row.providerName||"مقدم خدمة معتمد"),city:String(row.city||""),rating:Number(row.rating||0),reviews:Number(row.reviews||0),startingPrice:Number((prices[0] as {price?:number})?.price||0),priceUnit:String((prices[0] as {unit?:string})?.unit||"طلب"),description:String(row.description||""),icon:"✦",accent:"sand",tags:Array.isArray(row.tags)?row.tags.map(String):[],pricing:prices.map((p,i)=>{const v=p as {label?:string;unit?:string;price?:number};return{id:String(i),label:String(v.label||"السعر"),unit:String(v.unit||"طلب"),price:Number(v.price||0),note:""};}),serviceId:String(row.id),providerId:String(row.providerId||""),providerUid:String(row.ownerUid||""),isLive:true});}).catch((cause:unknown)=>{if(alive){setError(cause instanceof Error?cause.message:"تعذر تحميل الخدمة من قاعدة البيانات.");setService(null);}}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;};},[slug]);
 if(!ready)return <main className="detail-page" dir="rtl"><p>جارٍ تحميل الخدمة...</p></main>;if(error)return <main className="detail-page" dir="rtl"><p role="alert">تعذر تحميل الخدمة: {error}</p></main>;if(!service)return <main className="detail-page" dir="rtl"><p>الخدمة غير موجودة أو لم تعد منشورة.</p></main>;return <ServiceDetailClient service={service}/>;
}
