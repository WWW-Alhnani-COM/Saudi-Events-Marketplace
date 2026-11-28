import type { Metadata } from "next";
import { ExploreClient } from "./explore-client";

export const metadata: Metadata = {
  title: "استكشف الخدمات",
  description: "ابحث عن مقدمي خدمات المناسبات وقارن خيارات الأسعار والمدن.",
};

export default function ExplorePage() {
  return <ExploreClient />;
}
