/* eslint-disable @next/next/no-img-element */
"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AuthSuccessDialog } from "@/components/ui/auth-success-dialog";

export interface AuthLoginLayoutProps {
  children: React.ReactNode;
  title?: string;
  description?: string;
  backLink?: { href: string; label: string };
  badge?: string;
  wideForm?: boolean;
  topAction?: { href: string; label: string } | null;
}

export function AuthLoginLayout({
  children,
  title = "Masuk ke Ruang Pintar",
  description = "Gunakan akun sekolah Anda untuk mengakses pembelajaran, aktivitas akademik, dan informasi sekolah.",
  backLink,
  badge,
  wideForm = false,
  topAction = { href: "/daftar?paket=trial", label: "Coba Gratis" },
}: AuthLoginLayoutProps) {
  return (
    <div className="relative isolate flex flex-col min-h-[100dvh] w-full overflow-x-hidden bg-[#E7EEFA] text-[#0F172A]">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="hidden lg:block absolute inset-0">
          <img
            src="/images/auth/login-hero-astronaut.png"
            alt="Latar belakang Ruang Pintar"
            className="h-full w-full object-cover object-left-center 2xl:object-center select-none pointer-events-none"
          />
        </div>

        <div className="lg:hidden absolute inset-0 flex flex-col justify-between">
          <div className="w-full h-full bg-gradient-to-b from-[#E7EEFA] via-[#EEF5FC] to-[#DFECFB]" />
          <div className="absolute bottom-0 inset-x-0 h-[280px] sm:h-[340px] overflow-hidden">
            <img
              src="/images/auth/login-hero-astronaut.png"
              alt="Astronaut Ruang Pintar"
              className="h-full w-full object-cover object-[16%_bottom] select-none pointer-events-none [mask-image:linear-gradient(to_bottom,transparent_0%,#000_22%,#000_100%)] [-webkit-mask-image:linear-gradient(to_bottom,transparent_0%,#000_22%,#000_100%)]"
            />
          </div>
        </div>
      </div>

      <header className="relative z-30 flex w-full shrink-0 items-center justify-between px-5 py-4 sm:px-8 sm:py-5 lg:px-12 lg:py-5">
        <Link
          href="/"
          prefetch={false}
          className="inline-flex items-center gap-3.5 rounded-xl pr-3 outline-none focus-visible:ring-3 focus-visible:ring-blue-500/30"
        >
          <div className="relative size-10 sm:size-11 shrink-0 drop-shadow-[0_4px_12px_rgba(15,23,42,0.12)] flex items-center justify-center">
            <Image
              src="/brand/ruang-pintar-mark.png"
              alt="Logo Ruang Pintar"
              width={44}
              height={44}
              priority
              className="size-full object-contain"
            />
          </div>
          <span className="grid gap-0.5">
            <span className="text-[17px] leading-5 font-bold text-[#1E293B]">
              Ruang Pintar
            </span>
            <span className="text-[13px] leading-4 font-medium tracking-[0.025em] text-[#475569]">
              School Digital Platform
            </span>
          </span>
        </Link>

        {topAction && (
          <div className="hidden sm:flex items-center gap-3 text-[13px] font-semibold">
            <Link
              href={topAction.href}
              prefetch={false}
              className="px-4 py-2 rounded-xl bg-white/80 hover:bg-white text-[#1E293B] border border-white/90 shadow-xs backdrop-blur-sm transition-all"
            >
              {topAction.label}
            </Link>
          </div>
        )}
      </header>

      <main
        className={`relative z-10 flex-1 w-full flex flex-col justify-start lg:justify-center lg:grid lg:grid-rows-1 pt-1 pb-8 lg:py-4 ${
          wideForm
            ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(460px,530px)] xl:grid-cols-[minmax(0,1.2fr)_minmax(480px,550px)]"
            : "lg:grid-cols-[minmax(0,1.08fr)_minmax(440px,520px)] xl:grid-cols-[minmax(0,1.15fr)_minmax(450px,500px)]"
        }`}
      >
        <div className="hidden lg:block pointer-events-none" aria-hidden="true" />

        <section
          className={`relative z-10 flex w-full flex-col justify-start lg:justify-center items-center lg:items-start px-5 sm:px-8 pt-2 pb-6 lg:py-2 ${
            wideForm ? "lg:px-6 xl:px-8" : "lg:pl-4 lg:pr-14 xl:pr-20 2xl:pr-28"
          }`}
        >
          <div
            className={`w-full ${
              wideForm ? "max-w-[500px] xl:max-w-[530px]" : "max-w-[420px] sm:max-w-[440px]"
            } rounded-2xl sm:rounded-3xl bg-white/95 border border-slate-200/90 shadow-md p-5 sm:p-6 lg:p-7 transition-all`}
          >
            {backLink && (
              <Link
                href={backLink.href}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] hover:text-[#1D4ED8] mb-3 group transition-colors"
              >
                <span className="transition-transform group-hover:-translate-x-0.5">&larr;</span>
                <span>{backLink.label}</span>
              </Link>
            )}

            <div className="mb-4 space-y-1 sm:mb-5 sm:space-y-1.5">
              {badge && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-[#2563EB] text-[13px] font-semibold tracking-[0.04em] uppercase">
                  {badge}
                </div>
              )}
              <h1 className="text-[22px] leading-[1.2] font-bold text-[#0F172A] sm:text-[25px] xl:text-[27px]">
                {title}
              </h1>
              {description && (
                <p className="max-w-[44ch] text-[13px] leading-normal text-[#475569] sm:text-[13.5px]">
                  {description}
                </p>
              )}
            </div>

            {children}
          </div>
        </section>
      </main>
      <React.Suspense fallback={null}>
        <AuthSuccessDialog />
      </React.Suspense>
    </div>
  );
}
