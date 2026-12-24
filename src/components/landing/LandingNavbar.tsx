"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
} from "motion/react";
import { SignOutButton } from "@/components/auth/SignOutButton";

export interface LandingNavbarProps {
  user?: {
    id: string;
    nama: string;
    username: string;
    role: string;
  } | null;
}

const NAV_LINKS = [
  { href: "#hero", label: "Beranda" },
  { href: "#fitur", label: "Fitur" },
  { href: "#alur-kerja", label: "Alur Kerja" },
  { href: "#biaya", label: "Biaya" },
  { href: "#faq", label: "FAQ" },
];

export function LandingNavbar({ user = null }: LandingNavbarProps) {
  const reduceMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  const [isScrolled, setIsScrolled] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsScrolled(latest > 18);
  });

  return (
    <>
      <motion.div
        aria-hidden="true"
        style={reduceMotion ? undefined : { scaleX, transformOrigin: "0%" }}
        className="fixed top-0 left-0 right-0 h-[3px] bg-[#2563EB] z-[100] pointer-events-none"
      />

      <header
        className={`fixed top-0 left-0 right-0 z-[70] w-full transition-colors duration-200 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md border-b border-slate-200/80 py-3 shadow-2xs"
            : "bg-[#F8FAFD]/90 border-b border-transparent py-3.5 sm:py-4"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 group flex-shrink-0 min-w-0"
          >
            <div className="relative size-9 sm:size-10 flex-shrink-0 transition-transform duration-200 group-hover:scale-105">
              <Image
                src="/brand/ruang-pintar-mark.png"
                alt="Logo Ruang Pintar"
                width={40}
                height={40}
                priority
                className="size-full object-contain"
              />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <div className="flex items-baseline gap-0.5">
                <span className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight leading-none group-hover:text-blue-600 transition-colors whitespace-nowrap">
                  Ruang Pintar
                </span>
                <span className="text-blue-600 font-bold text-lg sm:text-xl leading-none">
                  .
                </span>
              </div>
              <span className="hidden sm:block text-[12px] font-medium text-slate-500 leading-tight mt-0.5 whitespace-nowrap">
                Platform Digital Sekolah
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi Landing Page"
            className="hidden lg:flex items-center gap-7 text-[15px] font-semibold text-slate-600"
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-blue-600 transition-colors py-1"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                <motion.div
                  whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                >
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white px-4 sm:px-5 py-2.5 text-sm font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[42px]"
                  >
                    <LayoutDashboard className="size-4" />
                    <span>Dashboard</span>
                  </Link>
                </motion.div>
                <SignOutButton
                  iconOnly
                  label="Keluar"
                  className="hidden sm:inline-flex size-10 items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 transition-colors cursor-pointer"
                />
              </div>
            ) : (
              <>
                <motion.div
                  whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                >
                  <Link
                    href="/masuk"
                    aria-label="Masuk Akun"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white text-slate-800 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/50 px-3.5 sm:px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap min-h-[42px]"
                  >
                    <LogIn className="size-4 shrink-0" />
                    <span>Masuk</span>
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  className="hidden sm:block"
                >
                  <Link
                    href="/daftar?paket=trial"
                    className="inline-flex items-center justify-center rounded-full bg-[#2563EB] hover:bg-blue-700 text-white px-5 py-2.5 text-sm font-semibold shadow-xs transition-colors whitespace-nowrap min-h-[42px]"
                  >
                    Coba Gratis 30 Hari
                  </Link>
                </motion.div>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex items-center justify-center size-11 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              aria-label="Buka Menu Navigasi"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="size-5" />
              ) : (
                <Menu className="size-5" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {mobileMenuOpen && (
            <motion.div
              initial={reduceMotion ? false : { height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={reduceMotion ? undefined : { height: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="lg:hidden overflow-hidden border-b border-slate-200 bg-white px-4 sm:px-6 shadow-lg"
            >
              <div className="py-4 space-y-1">
                {NAV_LINKS.map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="block py-2.5 px-2 rounded-lg text-base font-semibold text-slate-800 hover:bg-slate-50 hover:text-blue-600 transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
                {!user && (
                  <div className="pt-3 mt-2 flex flex-col gap-2 border-t border-slate-100">
                    <Link
                      href="/masuk"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full inline-flex items-center justify-center rounded-full border border-slate-300 bg-white text-slate-800 py-2.5 px-4 text-sm font-semibold min-h-[44px]"
                    >
                      Masuk Akun
                    </Link>
                    <Link
                      href="/daftar?paket=trial"
                      onClick={() => setMobileMenuOpen(false)}
                      className="w-full inline-flex items-center justify-center rounded-full bg-[#2563EB] hover:bg-blue-700 text-white py-2.5 px-4 text-sm font-semibold min-h-[44px]"
                    >
                      Coba Gratis 30 Hari
                    </Link>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
