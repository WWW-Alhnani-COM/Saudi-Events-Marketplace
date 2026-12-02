"use client";
import {useEffect,useState} from "react";
import type {MarketplaceService} from "../../lib/demo-services";
import {getPublishedServices} from "../../lib/firebase/marketplace";
import {ServiceDetailClient} from "./service-detail-client";
type Live=MarketplaceService&{serviceId?:string;providerId?:string;providerUid?:string;isLive?:boolean;imageUrl?:string;media?:{url:string;mediaType?:"image"|"video";durationSeconds?:number}[];options?:{id:string;label:string;type:"text"|"number"|"select"|"boolean";required?:boolean;choices?:string[];min?:number;max?:number}[]};
function normalizeServiceSlug(value:string){
 let decoded=value;
 try{decoded=decodeURIComponent(value);}catch{}
 return decoded.normalize("NFKC").toLocaleLowerCase("ar")
  .replace(/[\u064B-\u065F\u0670\u0640]/g,"")
  .replace(/[أإآ]/g,"ا").replace(/ى/g,"ي")
  .replace(/[^\p{L}\p{N}]+/gu,"-").replace(/^-|-$/g,"");
}
export function ServiceDetailLoader({slug}:{slug:string}){
 const[service,setService]=useState<Live|null>(null);const[ready,setReady]=useState(false);const[error,setError]=useState("");
 useEffect(()=>{let alive=true;Promise.resolve().then(()=>getPublishedServices()).then(rows=>{if(!alive)return;const requestedSlug=normalizeServiceSlug(slug);const row=rows.find(x=>String(x.slug||"")===slug || String(x.id||"")===slug || normalizeServiceSlug(String(x.slug||""))===requestedSlug || normalizeServiceSlug(String(x.title||""))===requestedSlug);if(!row){setService(null);return;}const prices=Array.isArray(row.pricingOptions)?row.pricingOptions:[];const media=Array.isArray(row.media)?row.media as {url?:string;mediaType?:"image"|"video";durationSeconds?:number}[]:[];setService({slug,title:String(row.title||"خدمة مناسبات"),category:String(row.category||row.categoryId||""),provider:String(row.providerName||"مقدم خدمة معتمد"),city:String(row.city||""),rating:Number(row.rating||0),reviews:Number(row.reviews||0),startingPrice:Number((prices[0] as {price?:number})?.price||0),priceUnit:String((prices[0] as {unit?:string})?.unit||"طلب"),description:String(row.description||""),icon:"✦",accent:"sand",imageUrl:String(media.find(item=>item.mediaType!=="video")?.url||row.imageUrl||""),media:media.filter(item=>typeof item.url==="string").map(item=>({url:String(item.url),mediaType:item.mediaType,durationSeconds:item.durationSeconds})),tags:Array.isArray(row.tags)?row.tags.map(String):[],pricing:prices.map((p,i)=>{const v=p as {label?:string;unit?:string;price?:number};return{id:String(i),label:String(v.label||"السعر"),unit:String(v.unit||"طلب"),price:Number(v.price||0),note:""};}),serviceId:String(row.id),providerId:String(row.providerId||""),providerUid:String(row.ownerUid||""),options:Array.isArray(row.options)?row.options as Live["options"]:[],isLive:true});}).catch((cause:unknown)=>{if(alive){setError(cause instanceof Error?cause.message:"تعذر تحميل الخدمة من قاعدة البيانات.");setService(null);}}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;};},[slug]);
 if(!ready)return <main className="detail-page" dir="rtl"><div className="page-loading-state" role="status"><span className="loading-spinner" aria-hidden="true"/><span>جارٍ تحميل تفاصيل الخدمة...</span></div></main>;if(error)return <main className="detail-page" dir="rtl"><p role="alert">تعذر تحميل الخدمة: {error}</p></main>;if(!service)return <main className="detail-page" dir="rtl"><p>الخدمة غير موجودة أو لم تعد منشورة.</p></main>;return <ServiceDetailClient service={service}/>;
}
