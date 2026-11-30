"use client";
import {useEffect,useState} from "react";
import {notFound} from "next/navigation";
import {demoServices,type MarketplaceService} from "../../lib/demo-services";
import {getPublishedServices} from "../../lib/firebase/marketplace";
import {ServiceDetailClient} from "./service-detail-client";
export function ServiceDetailLoader({slug}:{slug:string}){
 const [service,setService]=useState<MarketplaceService|null>(null);const [loaded,setLoaded]=useState(false);
 useEffect(()=>{let active=true;getPublishedServices().then(rows=>{if(!active)return;const found=rows.find(row=>String(row.slug||"")===slug);if(found){const pricing=Array.isArray(found.pricingOptions)?found.pricingOptions:[];setService({slug,title:String(found.title||"خدمة مناسبات"),category:String(found.category||found.categoryId||""),provider:String(found.providerName||"مقدم خدمة معتمد"),city:String(found.city||""),rating:Number(found.rating||0),reviews:Number(found.reviews||0),startingPrice:Number((pricing[0] as {price?:number})?.price||0),priceUnit:String((pricing[0] as {unit?:string})?.unit||"طلب"),description:String(found.description||""),icon:"✦",accent:"sand",tags:Array.isArray(found.tags)?found.tags.map(String):[],pricing:pricing.map((p,index)=>{const x=p as {label?:string;unit?:string;price?:number};return{id:String(index),label:String(x.label||"السعر"),unit:String(x.unit||"طلب"),price:Number(x.price||0),note:""};}),serviceId:String(found.id),providerId:String(found.providerId||""),isLive:true} as MarketplaceService&{serviceId:string;providerId:string;isLive:boolean});}else setService(demoServices.find(item=>item.slug===slug)||null);}).catch(()=>{if(active)setService(demoServices.find(item=>item.slug===slug)||null);}).finally(()=>{if(active)setLoaded(true);});return()=>{active=false;};},[slug]);
 if(!loaded)return <main className="detail-page" dir="rtl"><p>جارٍ تحميل تفاصيل الخدمة...</p></main>;
 if(!service)return notFound();
 return <ServiceDetailClient service={service}/>;
}
