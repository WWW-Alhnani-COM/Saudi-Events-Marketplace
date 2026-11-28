import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "مناسبات | سوق خدمات الأفراح والفعاليات",
    template: "%s | مناسبات",
  },
  description:
    "منصة تجمع العملاء بمقدمي خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في المملكة العربية السعودية.",
  applicationName: "مناسبات",
  metadataBase: new URL("https://example.com"),
  openGraph: {
    title: "مناسبات | سوق خدمات الأفراح والفعاليات",
    description:
      "اكتشف مقدمي خدمات المناسبات والفعاليات، وقارن الخيارات واطلب عروض الأسعار.",
    locale: "ar_SA",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl">
      <body>{children}</body>
    </html>
  );
}
