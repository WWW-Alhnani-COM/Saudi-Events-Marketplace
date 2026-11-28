import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { demoServices } from "../../lib/demo-services";
import { ServiceDetailClient } from "./service-detail-client";

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

export function generateStaticParams() {
  return demoServices.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: ServicePageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = demoServices.find((item) => item.slug === slug);
  return { title: service?.title ?? "الخدمة غير موجودة" };
}

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  const service = demoServices.find((item) => item.slug === slug);
  if (!service) notFound();
  return <ServiceDetailClient service={service} />;
}
