import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "PagePilot | مدیریت سفارش‌های اینستاگرام",
    short_name: "PagePilot",
    description: "پنل راست‌به‌چپ مدیریت سفارش‌های فروشگاه اینستاگرامی.",
    start_url: "/",
    display: "standalone",
    background_color: "#edf2f4",
    theme_color: "#123f42",
    icons: [
      {
        src: "/icon.png",
        sizes: "1254x1254",
        type: "image/png",
      },
    ],
    lang: "fa",
    dir: "rtl",
  };
}
