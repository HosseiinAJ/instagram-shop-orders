import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const iranSansX = localFont({
  src: [
    {
      path: "./fonts/iransansx/IRANSansXFaNum-Thin.ttf",
      weight: "100",
      style: "normal",
    },
    {
      path: "./fonts/iransansx/IRANSansXFaNum-Regular.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/iransansx/IRANSansXFaNum-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-iran-sans-x",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "PagePilot | پنل مدیریت سفارش‌ها",
    template: "%s | PagePilot",
  },
  description:
    "پنل مینیمال و راست‌به‌چپ برای مدیریت سفارش‌ها، مشتری‌ها، پرداخت و ارسال فروشگاه اینستاگرامی.",
  keywords: [
    "مدیریت سفارش اینستاگرام",
    "پنل فروشگاه اینستاگرام",
    "Instagram shop order management",
    "Next.js Prisma PostgreSQL",
  ],
  applicationName: "PagePilot",
  authors: [{ name: "PagePilot" }],
  creator: "PagePilot",
  openGraph: {
    title: "PagePilot | پنل مدیریت سفارش‌ها",
    description: "داشبورد ساده، سریع و راست‌به‌چپ برای مدیریت سفارش‌های فروشگاه اینستاگرامی.",
    url: siteUrl,
    siteName: "PagePilot",
    locale: "fa_IR",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PagePilot | پنل مدیریت سفارش‌ها",
    description: "داشبورد ساده، سریع و راست‌به‌چپ برای مدیریت سفارش‌های فروشگاه اینستاگرامی.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fa" dir="rtl" className={iranSansX.variable}>
      <body className={`${iranSansX.className} antialiased`}>{children}</body>
    </html>
  );
}
