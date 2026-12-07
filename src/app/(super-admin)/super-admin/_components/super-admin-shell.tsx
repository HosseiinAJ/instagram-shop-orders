"use client";

import { LayoutDashboard, LogOut, Menu, ShieldCheck, UsersRound, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const links = [
  { href: "/super-admin", icon: LayoutDashboard, label: "نمای کلی" },
  { href: "/super-admin/users", icon: UsersRound, label: "کاربران و فروشگاه‌ها" },
];

export function SuperAdminShell({
  children,
  logout,
  name,
}: {
  children: React.ReactNode;
  logout: () => Promise<void>;
  name: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh text-foreground">
      <a
        className="sr-only z-50 rounded-full bg-primary px-5 py-3 font-extrabold text-white focus:not-sr-only focus:fixed focus:right-4 focus:top-4"
        href="#super-admin-content"
      >
        رفتن به محتوای اصلی
      </a>
      <div className="mx-auto grid min-h-dvh max-w-[100rem] lg:grid-cols-[15rem_1fr]">
        <aside className="hidden border-l border-border/70 bg-white/55 p-5 backdrop-blur-2xl lg:flex lg:flex-col">
          <Brand name={name} />
          <Navigation pathname={pathname} />
          <Logout action={logout} />
        </aside>
        <div className="min-w-0">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 px-4 py-3 backdrop-blur-2xl lg:hidden">
            <div className="flex items-center justify-between gap-3">
              <Brand name={name} compact />
              <button
                aria-expanded={open}
                aria-label={open ? "بستن منو" : "باز کردن منو"}
                className="grid size-11 place-items-center rounded-full border border-border bg-white/80"
                onClick={() => setOpen((v) => !v)}
                type="button"
              >
                {open ? <X size={20} /> : <Menu size={20} />}
              </button>
            </div>
            {open ? (
              <div className="mt-4 border-t border-border/70 pt-4">
                <Navigation pathname={pathname} />
                <Logout action={logout} />
              </div>
            ) : null}
          </header>
          <main
            className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-9 lg:py-9"
            id="super-admin-content"
          >
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

function Brand({ compact = false, name }: { compact?: boolean; name: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid size-11 place-items-center rounded-2xl bg-primary text-white">
        <ShieldCheck size={21} />
      </span>
      <div>
        <p className="font-extrabold">مدیریت کل</p>
        {compact ? null : <p className="text-xs font-bold text-muted">{name}</p>}
      </div>
    </div>
  );
}
function Navigation({ pathname }: { pathname: string }) {
  return (
    <nav aria-label="ناوبری مدیریت کل" className="mt-7 grid gap-2">
      {links.map(({ href, icon: Icon, label }) => {
        const active =
          pathname === href || (href !== "/super-admin" && pathname.startsWith(`${href}/`));
        return (
          <Link
            aria-current={active ? "page" : undefined}
            className={`flex min-h-12 items-center gap-3 rounded-full px-4 font-extrabold transition ${active ? "bg-primary text-white" : "text-muted hover:bg-primary-soft hover:text-primary"}`}
            href={href}
            key={href}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
function Logout({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action} className="mt-auto pt-6">
      <button
        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border bg-white/60 font-bold text-muted hover:text-destructive"
        type="submit"
      >
        <LogOut size={17} />
        خروج
      </button>
    </form>
  );
}
