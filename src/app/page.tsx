import {
  ArrowLeft,
  BarChart3,
  Camera,
  Check,
  CheckCircle2,
  ClipboardList,
  MessageCircleMore,
  PackageCheck,
  Phone,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  UsersRound,
} from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/app/_components/brand-logo";

export const metadata: Metadata = {
  title: "مدیریت آنلاین شاپ و سفارش‌های اینستاگرام",
  description:
    "PagePilot نرم‌افزار مدیریت آنلاین شاپ و کسب‌وکار آنلاین است؛ سفارش، مشتری، محصول، پرداخت، ارسال و گزارش فروش اینستاگرام را یک‌جا مدیریت کنید.",
  keywords: [
    "مدیریت آنلاین شاپ",
    "نرم افزار مدیریت آنلاین شاپ",
    "مدیریت کسب و کار آنلاین",
    "مدیریت فروشگاه اینترنتی",
    "مدیریت فروشگاه اینستاگرام",
    "پنل مدیریت فروشگاه اینستاگرامی",
    "مدیریت سفارش اینستاگرام",
    "مدیریت فروش در اینستاگرام",
    "ثبت سفارش آنلاین شاپ",
    "سیستم ثبت سفارش آنلاین",
    "نرم افزار مدیریت سفارش",
    "سامانه مدیریت سفارش مشتری",
    "پیگیری سفارش مشتری",
    "مدیریت مشتریان فروشگاه",
    "CRM فروشگاه اینستاگرامی",
    "مدیریت محصولات آنلاین شاپ",
    "مدیریت پرداخت سفارش",
    "مدیریت ارسال مرسوله",
    "گزارش فروش آنلاین",
    "داشبورد فروش اینستاگرام",
    "پنل فروش آنلاین",
    "ابزار فروشندگان اینستاگرام",
    "دفتر سفارش دیجیتال",
    "جایگزین دفتر سفارش",
    "PagePilot",
    "Instagram order management",
    "online shop management",
  ],
  alternates: {
    canonical: "/",
  },
  category: "business software",
  openGraph: {
    title: "PagePilot | مدیریت آنلاین شاپ و سفارش‌های اینستاگرام",
    description:
      "سفارش، مشتری، محصول، پرداخت و ارسال فروشگاه اینستاگرامی را با یک پنل فارسی و منظم مدیریت کنید.",
    url: "/",
    siteName: "PagePilot",
    locale: "fa_IR",
    type: "website",
    images: [
      {
        url: "/brand/pagepilot-workflow-banner.png",
        width: 1672,
        height: 941,
        alt: "PagePilot؛ پنل مدیریت سفارش فروشگاه اینستاگرامی",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PagePilot | مدیریت آنلاین شاپ",
    description: "پنل فارسی مدیریت سفارش، مشتری، پرداخت و ارسال فروشگاه‌های اینستاگرامی.",
    images: ["/brand/pagepilot-workflow-banner.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${siteUrl}/#organization`,
      name: "PagePilot",
      url: siteUrl,
      logo: `${siteUrl}/icon.png`,
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+989192821090",
        contactType: "customer support",
        availableLanguage: "Persian",
      },
      sameAs: ["https://t.me/Ho3ein_a_j", "https://instagram.com/pagepilot_ir"],
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${siteUrl}/#software`,
      name: "PagePilot",
      url: siteUrl,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Online Shop Order Management",
      operatingSystem: "Web",
      inLanguage: "fa-IR",
      description:
        "پنل فارسی مدیریت آنلاین شاپ برای ثبت و پیگیری سفارش، مشتری، محصول، پرداخت، ارسال و گزارش فروش اینستاگرام.",
      featureList: [
        "مدیریت سفارش‌های اینستاگرام",
        "مدیریت مشتریان فروشگاه",
        "مدیریت محصولات",
        "پیگیری پرداخت و ارسال",
        "گزارش فروش و خروجی اکسل",
      ],
      publisher: {
        "@id": `${siteUrl}/#organization`,
      },
    },
  ],
};

const features = [
  {
    icon: ClipboardList,
    title: "هیچ سفارشی جا نمی‌ماند",
    description: "هر سفارش از لحظه ثبت تا پرداخت و ارسال، یک وضعیت روشن و قابل پیگیری دارد.",
  },
  {
    icon: UsersRound,
    title: "مشتری‌ها را واقعاً می‌شناسید",
    description:
      "اطلاعات تماس و سابقه خرید هر مشتری، بدون جست‌وجوی دوباره میان صدها پیام در دسترس است.",
  },
  {
    icon: BarChart3,
    title: "تصویر روشنی از فروش دارید",
    description: "فروش روزانه و ماهانه را ببینید و هر زمان لازم بود، گزارش دقیق اکسل بگیرید.",
  },
];

const steps = [
  {
    number: "۰۱",
    title: "سفارش را ثبت کن",
    description: "مشتری، محصول و مبلغ را در چند لحظه وارد کن.",
  },
  {
    number: "۰۲",
    title: "وضعیت را جلو ببر",
    description: "بدون پرس‌وجوی دوباره، وضعیت پرداخت و آماده‌سازی را ببین.",
  },
  {
    number: "۰۳",
    title: "ارسال را نهایی کن",
    description: "کد رهگیری را ثبت کن و سفارش را با خیال راحت تحویل بده.",
  },
];

export default function HomePage() {
  return (
    <main className="landing-page relative h-dvh overflow-x-hidden overflow-y-auto text-foreground">
      <script type="application/ld+json">{JSON.stringify(structuredData)}</script>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[54rem] overflow-hidden"
        aria-hidden="true"
      >
        <span className="landing-orb landing-orb-primary" />
        <span className="landing-orb landing-orb-accent" />
      </div>

      <header className="sticky top-0 z-50 px-4 pt-4 sm:px-6">
        <div className="landing-glass mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-4 rounded-full px-4 py-2 sm:px-5">
          <Link aria-label="صفحه اصلی PagePilot" className="shrink-0" href="/">
            <BrandLogo className="h-auto w-32 sm:w-36" priority />
          </Link>

          <nav
            aria-label="ناوبری لندینگ"
            className="hidden items-center gap-7 text-sm font-bold text-muted md:flex"
          >
            <a className="transition hover:text-primary" href="#features">
              امکانات
            </a>
            <a className="transition hover:text-primary" href="#workflow">
              نحوه کار
            </a>
            <a className="transition hover:text-primary" href="#why-pagepilot">
              چرا PagePilot؟
            </a>
            <a className="transition hover:text-primary" href="#contact">
              ارتباط با ما
            </a>
          </nav>

          <Link
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-extrabold text-white transition duration-200 hover:bg-accent focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 sm:px-5"
            href="/login"
          >
            ورود به پنل
            <ArrowLeft aria-hidden="true" size={17} strokeWidth={2} />
          </Link>
        </div>
      </header>

      <section className="relative mx-auto grid min-h-[calc(100dvh-6rem)] max-w-7xl items-center gap-12 px-5 py-14 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:px-10 lg:py-12">
        <div className="landing-reveal max-w-2xl lg:order-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/10 bg-primary-soft/75 px-3 py-2 text-sm font-extrabold text-primary backdrop-blur-xl">
            <Sparkles aria-hidden="true" className="text-accent" size={17} strokeWidth={2} />
            پنل مدیریت سفارش فروشگاه‌های اینستاگرامی
          </div>

          <h1 className="mt-5 text-[clamp(2.7rem,4.3vw,4.7rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-foreground">
            دایرکت برای گفتگوست؛
            <span className="relative mt-2 block w-fit text-primary">
              مدیریت سفارش را به ما بسپار.
              <span
                className="absolute -bottom-2 right-0 h-2 w-[42%] rounded-full bg-accent/85"
                aria-hidden="true"
              />
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-base font-medium leading-8 text-muted sm:text-lg sm:leading-9">
            سفارش‌ها را از دل پیام‌ها بیرون بیاور. PagePilot مشتری، پرداخت و ارسال را یک‌جا منظم می‌کند
            تا هیچ فروش مهمی میان دایرکت‌ها گم نشود.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <Link
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent px-7 py-3 text-base font-extrabold text-white transition duration-200 hover:-translate-y-0.5 hover:bg-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/25"
              href="/login"
            >
              ورود به PagePilot
              <ArrowLeft aria-hidden="true" size={19} strokeWidth={2.2} />
            </Link>
            <a
              className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border border-primary/20 bg-white/55 px-7 py-3 text-base font-extrabold text-primary backdrop-blur-xl transition duration-200 hover:border-primary/40 hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              href="#product-preview"
            >
              ببین چطور کار می‌کند
            </a>
          </div>

          <div className="mt-6 flex flex-wrap gap-x-5 gap-y-3 text-sm font-bold text-muted">
            {["بدون راه‌اندازی پیچیده", "کاملاً فارسی", "ساخته‌شده برای فروش اینستاگرامی"].map(
              (item) => (
                <span className="inline-flex items-center gap-2" key={item}>
                  <CheckCircle2
                    aria-hidden="true"
                    className="text-success"
                    size={17}
                    strokeWidth={2}
                  />
                  {item}
                </span>
              ),
            )}
          </div>
        </div>

        <div
          className="landing-reveal landing-reveal-delay relative mx-auto w-full max-w-xl lg:order-1"
          id="product-preview"
        >
          <div className="landing-dashboard-frame relative overflow-hidden rounded-[2.25rem] border border-white/85 bg-white/58 p-3 backdrop-blur-2xl sm:rounded-[2.75rem] sm:p-4">
            <div className="overflow-hidden rounded-[1.7rem] border border-primary/10 bg-surface sm:rounded-[2.1rem]">
              <div className="flex items-center justify-between border-b border-border/65 px-4 py-3.5 sm:px-5">
                <div className="flex items-center gap-2">
                  <span className="size-2.5 rounded-full bg-accent" />
                  <span className="size-2.5 rounded-full bg-primary-soft" />
                  <span className="size-2.5 rounded-full bg-border" />
                </div>
                <span className="rounded-full bg-primary-soft px-3 py-1.5 text-xs font-extrabold text-primary">
                  نمای محصول
                </span>
              </div>

              <div className="bg-primary px-5 py-5 text-white sm:px-6 sm:py-6">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-white/55">امروز در فروشگاه</p>
                    <p className="mt-1 text-xl font-extrabold">هیچ سفارشی از قلم نمی‌افتد.</p>
                  </div>
                  <span className="grid size-11 shrink-0 place-items-center rounded-[1rem] bg-accent text-white">
                    <ShoppingBag aria-hidden="true" size={20} strokeWidth={2} />
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-2.5">
                  {[
                    { label: "سفارش جدید", value: "۱۲" },
                    { label: "آماده ارسال", value: "۷" },
                    { label: "مشتری", value: "۲۸۴" },
                  ].map((metric) => (
                    <div className="rounded-[1.15rem] bg-white/10 p-3" key={metric.label}>
                      <p className="text-xl font-extrabold tabular-nums sm:text-2xl">
                        {metric.value}
                      </p>
                      <p className="mt-1 text-[0.65rem] font-bold text-white/55 sm:text-xs">
                        {metric.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-extrabold text-foreground">آخرین سفارش‌ها</p>
                    <p className="mt-1 text-xs font-bold text-muted">به‌روزرسانی چند لحظه پیش</p>
                  </div>
                  <span className="grid size-10 place-items-center rounded-[0.9rem] bg-primary-soft text-primary">
                    <ClipboardList aria-hidden="true" size={19} strokeWidth={2} />
                  </span>
                </div>

                <div className="mt-4 grid gap-2.5">
                  {[
                    { name: "سارا احمدی", status: "آماده ارسال", amount: "۱٬۸۴۰٬۰۰۰" },
                    { name: "نیلوفر کریمی", status: "پرداخت شد", amount: "۹۶۰٬۰۰۰" },
                    { name: "مریم رضایی", status: "سفارش جدید", amount: "۲٬۳۲۰٬۰۰۰" },
                  ].map((order, index) => (
                    <div
                      className="flex items-center justify-between gap-3 rounded-[1.15rem] bg-surface-soft px-3.5 py-3"
                      key={order.name}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`size-2.5 shrink-0 rounded-full ${index === 2 ? "bg-accent" : "bg-success"}`}
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-extrabold text-foreground">
                            {order.name}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-muted">{order.status}</p>
                        </div>
                      </div>
                      <p className="shrink-0 text-xs font-extrabold text-primary sm:text-sm">
                        {order.amount}
                        <span className="mr-1 text-[0.65rem] text-muted">تومان</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="landing-float-card absolute -bottom-6 -right-2 hidden items-center gap-3 rounded-[1.35rem] border border-white/80 bg-white/72 px-4 py-3 backdrop-blur-2xl sm:flex lg:-right-7">
            <span className="grid size-10 place-items-center rounded-full bg-success text-white">
              <Check aria-hidden="true" size={18} strokeWidth={2.5} />
            </span>
            <div>
              <p className="text-xs font-bold text-muted">سفارش آماده شد</p>
              <p className="mt-0.5 text-sm font-extrabold text-foreground">وقت ارسال است</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative px-4 sm:px-6" aria-label="مزیت‌های کلیدی">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[2rem] bg-primary px-5 py-5 text-white sm:grid-cols-2 sm:px-7 lg:grid-cols-4 lg:rounded-full">
          {[
            { icon: MessageCircleMore, text: "سفارش‌ها بیرون از شلوغی دایرکت" },
            { icon: PackageCheck, text: "پرداخت و ارسال، همیشه قابل پیگیری" },
            { icon: UsersRound, text: "سابقه خرید هر مشتری در یک نگاه" },
            { icon: ShieldCheck, text: "اطلاعات فروشگاه، منظم و در دسترس" },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                className="flex min-h-14 items-center gap-3 border-white/10 px-3 py-2 lg:border-l lg:last:border-l-0"
                key={item.text}
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-accent-soft">
                  <Icon aria-hidden="true" size={17} strokeWidth={2} />
                </span>
                <p className="text-sm font-extrabold leading-6 text-white/85">{item.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section
        className="mx-auto max-w-7xl px-5 pt-24 sm:px-8 lg:px-10 lg:pt-32"
        id="workflow-banner"
      >
        <div className="overflow-hidden rounded-[2.5rem] bg-primary lg:grid lg:grid-cols-[0.82fr_1.18fr]">
          <div className="flex flex-col justify-center px-6 py-10 text-white sm:px-10 sm:py-14 lg:px-12">
            <span className="w-fit rounded-full bg-white/10 px-3 py-2 text-xs font-extrabold text-accent-soft">
              یک جریان، بدون آشفتگی
            </span>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
              از اولین پیام تا بسته‌ی آماده، مسیر هر سفارش مشخص است.
            </h2>
            <p className="mt-5 text-sm leading-7 text-white/65">
              PagePilot مراحل فروش را به هم وصل می‌کند؛ کمتر پیگیری دستی، خطای کمتر و زمان بیشتر برای
              رشد فروشگاه.
            </p>
            <Link
              className="mt-7 inline-flex min-h-12 w-fit items-center justify-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-extrabold text-white transition hover:bg-white hover:text-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-white/25"
              href="/login"
            >
              ورود و شروع کار
              <ArrowLeft aria-hidden="true" size={18} strokeWidth={2} />
            </Link>
          </div>
          <div className="relative min-h-72 overflow-hidden sm:min-h-96 lg:min-h-[30rem]">
            <Image
              alt="مسیر تبدیل پیام مشتری به سفارش منظم و بسته آماده ارسال در PagePilot"
              className="object-cover"
              fill
              sizes="(max-width: 1024px) 100vw, 58vw"
              src="/brand/pagepilot-workflow-banner.png"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10 lg:py-32" id="features">
        <div className="max-w-2xl">
          <p className="text-sm font-extrabold text-accent">از سفارش تا ارسال</p>
          <h2 className="mt-3 text-3xl font-extrabold leading-tight text-foreground sm:text-5xl">
            هر چیزی که برای مدیریت فروش لازم داری؛ همین‌قدر ساده.
          </h2>
          <p className="mt-5 text-base leading-8 text-muted">
            ابزارها به‌اندازه‌اند؛ نه چیزی کم است و نه شلوغی اضافه‌ای جلوی کارتان را می‌گیرد.
          </p>
        </div>

        <div className="mt-12 grid gap-4 lg:grid-cols-3">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <article
                className={`group relative min-h-72 overflow-hidden rounded-[2rem] border p-6 transition duration-300 hover:-translate-y-1 sm:p-7 ${index === 0 ? "border-primary bg-primary text-white lg:col-span-2" : "border-white/85 bg-white/60 text-foreground backdrop-blur-2xl"}`}
                key={feature.title}
              >
                {index === 0 ? (
                  <div
                    className="pointer-events-none absolute -bottom-28 -left-20 size-72 rounded-full border border-white/10"
                    aria-hidden="true"
                  />
                ) : null}
                <span
                  className={`relative grid size-12 place-items-center rounded-[1.15rem] ${index === 0 ? "bg-accent text-white" : "bg-primary-soft text-primary"}`}
                >
                  <Icon aria-hidden="true" size={22} strokeWidth={2} />
                </span>
                <div className={`relative ${index === 0 ? "mt-16 max-w-xl sm:mt-20" : "mt-16"}`}>
                  <h3
                    className={`text-2xl font-extrabold ${index === 0 ? "text-white" : "text-foreground"}`}
                  >
                    {feature.title}
                  </h3>
                  <p
                    className={`mt-4 max-w-lg text-sm leading-7 ${index === 0 ? "text-white/65" : "text-muted"}`}
                  >
                    {feature.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section
        className="relative overflow-hidden bg-surface/65 px-5 py-24 backdrop-blur-xl sm:px-8 lg:py-32"
        id="workflow"
      >
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-extrabold text-accent">جریان کاری روشن</p>
              <h2 className="mt-3 text-3xl font-extrabold leading-tight text-foreground sm:text-5xl">
                مسیر کوتاه و روشن هر سفارش.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-muted">
              همان‌طور که همیشه می‌فروشی ادامه بده؛ PagePilot فقط بخش پراکنده و وقت‌گیر کار را منظم
              می‌کند.
            </p>
          </div>

          <div className="mt-14 grid gap-4 lg:grid-cols-3">
            {steps.map((step, index) => (
              <article
                className="relative rounded-[2rem] border border-border/70 bg-white/70 p-6 backdrop-blur-xl sm:p-7"
                key={step.number}
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-4xl font-extrabold text-primary/20">{step.number}</span>
                  {index < steps.length - 1 ? (
                    <ArrowLeft
                      aria-hidden="true"
                      className="hidden text-accent lg:block"
                      size={22}
                      strokeWidth={2}
                    />
                  ) : (
                    <CheckCircle2
                      aria-hidden="true"
                      className="text-success"
                      size={22}
                      strokeWidth={2}
                    />
                  )}
                </div>
                <h3 className="mt-10 text-xl font-extrabold text-foreground">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">{step.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section
        className="mx-auto max-w-7xl px-5 py-24 sm:px-8 lg:px-10 lg:py-32"
        id="why-pagepilot"
      >
        <div className="relative overflow-hidden rounded-[2.5rem] bg-primary px-6 py-12 text-white sm:px-10 sm:py-16 lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16 lg:px-14">
          <div
            className="pointer-events-none absolute -left-20 -top-28 size-80 rounded-full border border-white/10"
            aria-hidden="true"
          />
          <div className="relative max-w-3xl">
            <p className="text-sm font-extrabold text-accent-soft">
              همراه فروشگاه شما، از اولین سفارش تا روزهای شلوغ
            </p>
            <h2 className="mt-4 text-3xl font-extrabold leading-tight text-white sm:text-5xl">
              فروش بیشتر، بدون نگرانیِ بیشتر.
            </h2>
            <p className="mt-6 max-w-2xl text-base leading-8 text-white/65">
              وقتی تعداد پیام‌ها بالا می‌رود، نظم نباید از بین برود. PagePilot همه‌چیز را قابل دیدن و
              قابل پیگیری نگه می‌دارد تا با خیال راحت روی رشد فروشگاه تمرکز کنید.
            </p>
          </div>
          <Link
            className="relative mt-9 inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-7 py-3 text-base font-extrabold text-white transition duration-200 hover:bg-white hover:text-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-white/25 lg:mt-0"
            href="/login"
          >
            ورود و شروع کار
            <ArrowLeft aria-hidden="true" size={19} strokeWidth={2.2} />
          </Link>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-24 sm:px-8 lg:px-10 lg:pb-32" id="contact">
        <div className="landing-glass rounded-[2.5rem] px-6 py-10 sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-12 lg:px-12">
          <div className="max-w-xl">
            <p className="text-sm font-extrabold text-accent">ارتباط مستقیم با PagePilot</p>
            <h2 className="mt-3 text-3xl font-extrabold leading-tight text-foreground sm:text-4xl">
              سوالی داری؟ خودمان پاسخ می‌دهیم.
            </h2>
            <p className="mt-4 text-sm leading-7 text-muted">
              برای آشنایی بیشتر، راهنمایی یا شروع همکاری از هر کدام از راه‌های زیر با ما در ارتباط
              باش.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-3 lg:mt-0 lg:min-w-[35rem]">
            <a
              className="flex min-h-20 items-center gap-3 rounded-[1.4rem] border border-border/70 bg-white/70 px-4 py-3 transition hover:-translate-y-0.5 hover:border-primary/30 hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              href="tel:09192821090"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                <Phone aria-hidden="true" size={18} strokeWidth={2} />
              </span>
              <span>
                <span className="block text-xs font-bold text-muted">تماس تلفنی</span>
                <span className="mt-1 block text-sm font-extrabold text-foreground" dir="ltr">
                  09192821090
                </span>
              </span>
            </a>
            <a
              className="flex min-h-20 items-center gap-3 rounded-[1.4rem] border border-border/70 bg-white/70 px-4 py-3 transition hover:-translate-y-0.5 hover:border-primary/30 hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              href="https://t.me/Ho3ein_a_j"
              rel="noreferrer"
              target="_blank"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary-soft text-primary">
                <Send aria-hidden="true" size={18} strokeWidth={2} />
              </span>
              <span>
                <span className="block text-xs font-bold text-muted">تلگرام</span>
                <span className="mt-1 block text-sm font-extrabold text-foreground" dir="ltr">
                  @Ho3ein_a_j
                </span>
              </span>
            </a>
            <a
              className="flex min-h-20 items-center gap-3 rounded-[1.4rem] border border-border/70 bg-white/70 px-4 py-3 transition hover:-translate-y-0.5 hover:border-primary/30 hover:bg-white focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/15"
              href="https://instagram.com/pagepilot_ir"
              rel="noreferrer"
              target="_blank"
            >
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
                <Camera aria-hidden="true" size={18} strokeWidth={2} />
              </span>
              <span>
                <span className="block text-xs font-bold text-muted">اینستاگرام</span>
                <span className="mt-1 block text-sm font-extrabold text-foreground" dir="ltr">
                  @pagepilot_ir
                </span>
              </span>
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/70 px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-5 sm:flex-row">
          <BrandLogo className="h-auto w-32" />
          <p className="text-center text-sm font-medium text-muted">
            نظم بیشتر برای فروشگاه‌های اینستاگرامی
          </p>
          <Link
            className="text-sm font-extrabold text-primary transition hover:text-accent"
            href="/login"
          >
            ورود به پنل
          </Link>
        </div>
      </footer>
    </main>
  );
}
