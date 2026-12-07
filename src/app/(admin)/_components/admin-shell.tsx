"use client";

import {
  BarChart3,
  Boxes,
  ClipboardList,
  Home,
  LogOut,
  Menu,
  Settings,
  UsersRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/app/_components/brand-logo";

const navigation = [
  { href: "/dashboard", label: "داشبورد", icon: Home },
  { href: "/orders", label: "سفارش‌ها", icon: ClipboardList },
  { href: "/customers", label: "مشتری‌ها", icon: UsersRound },
  { href: "/products", label: "محصولات", icon: Boxes },
  { href: "/reports", label: "گزارش‌ها", icon: BarChart3 },
  { href: "/settings", label: "تنظیمات", icon: Settings },
];

const pageTitles: Record<string, string> = {
  "/dashboard": "داشبورد",
  "/orders": "سفارش‌ها",
  "/customers": "مشتری‌ها",
  "/products": "محصولات",
  "/reports": "گزارش‌ها",
  "/settings": "تنظیمات",
};

type AdminShellProps = {
  children: React.ReactNode;
  logout: () => Promise<void>;
  storeName: string;
  userName: string;
};

export function AdminShell({ children, logout, storeName, userName }: AdminShellProps) {
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pageTitle =
    pageTitles[pathname] ?? navigation.find((item) => pathname.startsWith(`${item.href}/`))?.label;

  return (
    <div className="h-dvh overflow-hidden text-foreground">
      <div className="mx-auto flex h-full w-full max-w-[100rem] flex-col px-4 py-3 sm:px-5 lg:grid lg:grid-cols-[14rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(0,1fr)] lg:gap-x-6 lg:px-7 lg:py-5">
        <header className="z-30 -mx-4 shrink-0 border-b border-border/70 bg-background/88 px-4 py-3 backdrop-blur-2xl sm:-mx-5 sm:px-5 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:border-b-0 lg:bg-transparent lg:px-0 lg:pt-1 lg:backdrop-blur-none">
          <div className="flex min-h-12 items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-3">
                <span className="hidden h-9 w-1 rounded-full bg-accent sm:block" />
                <div className="min-w-0">
                  <p className="truncate text-xl font-extrabold text-foreground">
                    {pageTitle ?? "پنل مدیریت"}
                  </p>
                  <p className="mt-1 truncate text-sm font-medium text-muted">
                    {storeName} · {userName}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <form action={logout}>
                <button
                  className="hidden min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-border/80 bg-surface/70 px-4 py-2 text-sm font-extrabold text-foreground shadow-soft transition duration-200 hover:border-destructive/35 hover:bg-surface hover:text-destructive focus:outline-none focus:ring-4 focus:ring-destructive/20 sm:inline-flex"
                  type="submit"
                >
                  <LogOut aria-hidden="true" size={17} strokeWidth={2} />
                  خروج
                </button>
              </form>

              <button
                aria-controls="mobile-admin-menu"
                aria-expanded={isMenuOpen}
                aria-label={isMenuOpen ? "بستن منو" : "باز کردن منو"}
                className="inline-grid size-11 cursor-pointer place-items-center rounded-full border border-border/80 bg-surface/70 text-foreground shadow-soft transition duration-200 hover:border-primary/30 hover:bg-primary-soft focus:outline-none focus:ring-4 focus:ring-primary/20 lg:hidden"
                onClick={() => setIsMenuOpen((current) => !current)}
                type="button"
              >
                {isMenuOpen ? (
                  <X aria-hidden="true" size={20} strokeWidth={2} />
                ) : (
                  <Menu aria-hidden="true" size={20} strokeWidth={2} />
                )}
              </button>
            </div>
          </div>

          <div
            className={`grid transition-[grid-template-rows] duration-200 lg:hidden ${
              isMenuOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            }`}
            id="mobile-admin-menu"
          >
            <div className="max-h-[calc(100dvh-5.5rem)] min-h-0 overflow-x-hidden overflow-y-auto overscroll-contain">
              <div className="mt-4 border-t border-border/70 pt-4">
                <AdminNavigation
                  onNavigate={() => setIsMenuOpen(false)}
                  pathname={pathname}
                  variant="mobile"
                />
                <form action={logout} className="mt-3 sm:hidden">
                  <button
                    className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-destructive/20 bg-surface px-4 py-2 text-sm font-extrabold text-destructive shadow-soft transition duration-200 hover:bg-accent-soft focus:outline-none focus:ring-4 focus:ring-destructive/20"
                    type="submit"
                  >
                    <LogOut aria-hidden="true" size={17} strokeWidth={2} />
                    خروج
                  </button>
                </form>
              </div>
            </div>
          </div>
        </header>

        <aside className="hidden min-h-0 overflow-hidden rounded-[2rem] border border-white/85 bg-surface/72 p-4 backdrop-blur-2xl lg:col-start-1 lg:row-span-2 lg:flex lg:h-full lg:flex-col">
          <div className="flex min-h-16 flex-col items-start justify-center border-b border-border/65 pb-4">
            <BrandLogo className="h-auto w-[9.25rem]" priority />
            <p className="mt-2 max-w-full truncate text-xs font-bold text-muted">{storeName}</p>
          </div>

          <div className="mt-5 flex flex-1 flex-col justify-between gap-4">
            <AdminNavigation pathname={pathname} variant="desktop" />
            <form action={logout}>
              <button
                className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-border/80 bg-transparent px-3 py-2 text-sm font-extrabold text-muted transition duration-200 hover:bg-surface hover:text-destructive focus:outline-none focus:ring-4 focus:ring-destructive/20"
                type="submit"
              >
                <LogOut aria-hidden="true" size={17} strokeWidth={2} />
                خروج
              </button>
            </form>
          </div>
        </aside>

        <main className="admin-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain pt-5 pb-8 lg:col-start-2 lg:row-start-2 lg:rounded-[2rem] lg:pt-0 lg:pl-1">
          {children}
        </main>
      </div>
    </div>
  );
}

function AdminNavigation({
  onNavigate,
  pathname,
  variant,
}: {
  onNavigate?: () => void;
  pathname: string;
  variant: "desktop" | "mobile";
}) {
  return (
    <nav
      aria-label="ناوبری اصلی"
      className={variant === "mobile" ? "grid gap-2 sm:grid-cols-2" : "grid gap-1.5"}
    >
      {navigation.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <Link
            aria-current={isActive ? "page" : undefined}
            className={`group relative flex min-h-11 items-center gap-2.5 rounded-full px-3 py-2 text-sm font-extrabold transition duration-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20 ${
              isActive
                ? "bg-primary text-white"
                : "text-muted hover:bg-accent-soft/65 hover:text-primary"
            }`}
            href={item.href}
            key={item.href}
            onClick={onNavigate}
          >
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full transition duration-200 ${
                isActive
                  ? "bg-accent text-white"
                  : "bg-transparent text-muted group-hover:text-primary"
              }`}
            >
              <Icon aria-hidden="true" size={17} strokeWidth={2} />
            </span>
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
