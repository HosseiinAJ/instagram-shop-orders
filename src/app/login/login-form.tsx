"use client";

import { ArrowLeft, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { loginAction } from "./actions";

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form action={loginAction} className="mt-7 space-y-5">
      <label className="block">
        <span className="text-sm font-extrabold text-foreground">ایمیل</span>
        <span className="login-field mt-2 flex min-h-14 items-center gap-3 rounded-[1.25rem] border border-border/80 bg-white px-4 transition duration-200">
          <Mail aria-hidden="true" className="shrink-0 text-muted" size={19} strokeWidth={2} />
          <input
            autoComplete="email"
            className="min-h-12 flex-1 border-0 bg-transparent p-0 text-left text-base text-foreground placeholder:text-muted/55 focus:ring-0"
            dir="ltr"
            inputMode="email"
            name="email"
            placeholder="owner@example.com"
            required
            type="email"
          />
        </span>
      </label>

      <label className="block">
        <span className="text-sm font-extrabold text-foreground">رمز عبور</span>
        <span className="login-field mt-2 flex min-h-14 items-center gap-3 rounded-[1.25rem] border border-border/80 bg-white px-2 pe-4 transition duration-200">
          <LockKeyhole
            aria-hidden="true"
            className="shrink-0 text-muted"
            size={19}
            strokeWidth={2}
          />
          <input
            autoComplete="current-password"
            className="min-h-12 min-w-0 flex-1 border-0 bg-transparent p-0 text-left text-base text-foreground placeholder:text-muted/55 focus:ring-0"
            dir="ltr"
            name="password"
            placeholder="••••••••"
            required
            type={showPassword ? "text" : "password"}
          />
          <button
            aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-muted transition duration-200 hover:bg-primary-soft hover:text-primary focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            onClick={() => setShowPassword((current) => !current)}
            type="button"
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" size={19} strokeWidth={2} />
            ) : (
              <Eye aria-hidden="true" size={19} strokeWidth={2} />
            )}
          </button>
        </span>
      </label>

      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();

  return (
    <button
      className="group inline-flex min-h-14 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-extrabold text-white transition duration-200 hover:bg-accent focus:outline-none focus-visible:ring-4 focus-visible:ring-accent/25 disabled:cursor-wait disabled:opacity-70"
      disabled={pending}
      type="submit"
    >
      {pending ? (
        <>
          <LoaderCircle className="animate-spin" aria-hidden="true" size={19} strokeWidth={2} />
          در حال ورود...
        </>
      ) : (
        <>
          ورود به فضای کار
          <ArrowLeft
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:-translate-x-1"
            size={19}
            strokeWidth={2}
          />
        </>
      )}
    </button>
  );
}
