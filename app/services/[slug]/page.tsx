import type { Metadata } from "next";
import { ServiceDetailLoader } from "./service-detail-loader";

type ServicePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تفاصيل الخدمة",
  description: "تفاصيل خدمات مقدمي الخدمات المعتمدين في منصة مناسبات.",
};

export default async function ServicePage({ params }: ServicePageProps) {
  const { slug } = await params;
  return <ServiceDetailLoader slug={slug} />;
}
