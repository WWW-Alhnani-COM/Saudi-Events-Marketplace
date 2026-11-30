import type { Metadata } from "next";
import { demoServices } from "../../lib/demo-services";
import { ServiceDetailLoader } from "./service-detail-loader";

type Props={params:Promise<{slug:string}>};
export function generateStaticParams(){return demoServices.map(service=>({slug:service.slug}));}
export async function generateMetadata({params}:Props):Promise<Metadata>{const {slug}=await params;const service=demoServices.find(item=>item.slug===slug);return{title:service?.title??"تفاصيل الخدمة"};}
export default async function ServicePage({params}:Props){const {slug}=await params;return <ServiceDetailLoader slug={slug}/>;}
