import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "مناسبات | سوق خدمات الأفراح والفعاليات",
  description:
    "منصة تجمع العملاء بمقدمي خدمات الأفراح والمناسبات والمؤتمرات والفعاليات في المملكة العربية السعودية.",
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
