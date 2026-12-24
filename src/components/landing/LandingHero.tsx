"use client";

import Link from "next/link";
import Image from "next/image";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import {
  MotionEffect,
  MotionHighlightText,
  ScrollLinkedHeroFrame,
} from "@/components/motion/animate-primitives";

export function LandingHero() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="hero"
      className="relative pt-24 pb-12 sm:pt-32 sm:pb-20 bg-[#F8FAFD] border-b border-slate-200/70 overflow-hidden"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Kolom Kiri: Pesan Utama + CTA Jelas */}
          <div className="lg:col-span-6 space-y-6 text-left">
            <MotionEffect yOffset={14} duration={0.4}>
              <h1 className="text-3xl sm:text-5xl lg:text-[54px] font-bold text-slate-900 leading-[1.12] tracking-tight">
                Kelola Kelas, Presensi &amp; Ujian Sekolah{" "}
                <MotionHighlightText
                  highlightClassName="bg-blue-100"
                  className="text-blue-700"
                >
                  Tanpa Ribet!
                </MotionHighlightText>
              </h1>
            </MotionEffect>

            <MotionEffect delay={0.08} yOffset={14} duration={0.4}>
              <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
                Satu ruang kerja bersih untuk guru dan sekolah: impor siswa dari
                Excel, presensi 15 detik lewat HP, ujian CBT online, buku nilai
                otomatis, hingga portal kehadiran siswa.
              </p>
            </MotionEffect>

            <MotionEffect delay={0.14} yOffset={14} duration={0.4}>
              <div className="pt-1 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <motion.div
                  whileHover={reduceMotion ? undefined : { y: -1, scale: 1.015 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                >
                  <Link
                    href="/daftar?paket=trial"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#2563EB] hover:bg-blue-700 text-white px-7 py-3.5 text-base font-semibold shadow-sm transition-colors whitespace-nowrap min-h-[48px]"
                  >
                    <span>Coba Gratis 30 Hari</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </motion.div>

                <motion.div
                  whileHover={reduceMotion ? undefined : { y: -1, scale: 1.015 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 420, damping: 24 }}
                >
                  <Link
                    href="/masuk"
                    className="w-full sm:w-auto inline-flex items-center justify-center rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-6 py-3.5 text-base font-semibold transition-colors whitespace-nowrap min-h-[48px]"
                  >
                    Sudah Punya Akun? Masuk
                  </Link>
                </motion.div>
              </div>
            </MotionEffect>

            <MotionEffect delay={0.2} yOffset={12} duration={0.4}>
              <div className="pt-2 flex flex-wrap items-center gap-y-2 gap-x-6 text-sm font-medium text-slate-600">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>Tanpa Kartu Kredit</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>Nyaman di HP &amp; Laptop</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                  <span>Sesuai Kurikulum Merdeka</span>
                </div>
              </div>
            </MotionEffect>
          </div>

          {/* Kolom Kanan: Ilustrasi Astronot Bebas Tanpa Card + Gerak Lembut + Scroll Parallax */}
          <div className="lg:col-span-6 flex justify-center items-center">
            <ScrollLinkedHeroFrame className="w-full max-w-[340px] sm:max-w-[440px] md:max-w-[490px] lg:max-w-[540px]">
              <motion.div
                animate={
                  reduceMotion
                    ? undefined
                    : {
                        y: [0, -7, 0, 5, 0],
                        rotate: [0, 1.4, 0, -1.4, 0],
                      }
                }
                transition={{
                  duration: 6.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                style={{ transformOrigin: "50% 85%" }}
                className="relative"
              >
                <Image
                  src="/images/illustrations/astronaut-large-ipad-transparent-v2.png"
                  alt="Ilustrasi Ruang Pintar dengan tampilan dashboard guru di tablet"
                  width={785}
                  height={1078}
                  priority
                  className="w-full h-auto object-contain drop-shadow-[0_24px_48px_rgba(37,99,235,0.16)]"
                />
              </motion.div>
            </ScrollLinkedHeroFrame>
          </div>
        </div>
      </div>
    </section>
  );
}
