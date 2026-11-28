import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Saudi Events | كل تفاصيل مناسبتك تبدأ من هنا", template: "%s | Saudi Events" },
  description: "اكتشف مقدمي خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في المملكة العربية السعودية. قارن الخيارات واطلب عروض الأسعار.",
  applicationName: "Saudi Events",
  openGraph: {
    title: "Saudi Events | Every Event. One Destination.",
    description: "منصة تجمع خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في المملكة العربية السعودية.",
    locale: "ar_SA",
    type: "website",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="ar" dir="rtl"><body>{children}</body></html>;
}
