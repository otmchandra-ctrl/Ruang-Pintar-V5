"use client";

import Link from "next/link";
import { Check, MessageCircle } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { MotionEffect } from "@/components/motion/animate-primitives";
import { buildLandingWhatsAppUrl } from "./landing-data";

export function LandingPricing() {
  const reduceMotion = useReducedMotion();
  const schoolConsultUrl = buildLandingWhatsAppUrl(
    "Halo Tim Ruang Pintar, sekolah kami tertarik konsultasi Lisensi Sekolah Terpadu untuk seluruh guru dan siswa."
  );

  return (
    <section
      id="biaya"
      className="py-14 sm:py-20 bg-white border-b border-slate-200/70 scroll-mt-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <MotionEffect className="max-w-2xl mx-auto text-center space-y-3">
          <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-600 block">
            Pilihan Paket &amp; Biaya
          </span>
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">
            Mulai Gratis 30 Hari, Lanjut Sesuai Kebutuhan
          </h2>
          <p className="text-base text-slate-600">
            Transparan tanpa biaya tersembunyi. Data kelas dan nilai Anda tetap
            aman.
          </p>
        </MotionEffect>

        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch text-left">
          {/* 1. Guru Starter (Trial) */}
          <MotionEffect delay={0.05} once={false} className="h-full">
            <motion.div
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="h-full rounded-3xl border border-slate-200 bg-white p-7 sm:p-8 flex flex-col justify-between shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600">
                    Coba Gratis
                  </span>
                  <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold whitespace-nowrap">
                    30 Hari Penuh
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mt-3">
                  Guru Starter (Trial)
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Untuk guru mandiri yang ingin mencoba langsung seluruh alur
                  mengajar di kelasnya.
                </p>

                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="num text-4xl font-bold text-slate-900">
                    Rp 0
                  </span>
                  <span className="text-sm text-slate-600 font-medium">
                    / 30 hari pertama
                  </span>
                </div>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700">
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Akses penuh seluruh fitur mengajar 30 hari</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Impor siswa massal dari Excel &amp; jadwal anti-bentrok</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Presensi 15 detik + rekap WhatsApp wali kelas</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Data kelas &amp; nilai tersimpan aman</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <Link
                  href="/daftar?paket=trial"
                  className="w-full inline-flex items-center justify-center rounded-full bg-slate-900 hover:bg-slate-800 text-white py-3 px-5 text-sm font-semibold transition-colors min-h-[46px]"
                >
                  Daftar Coba Gratis Sekarang
                </Link>
              </div>
            </motion.div>
          </MotionEffect>

          {/* 2. Paket Guru Pro */}
          <MotionEffect delay={0.12} once={false} className="h-full">
            <motion.div
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="h-full rounded-3xl border-2 border-[#2563EB] bg-white p-7 sm:p-8 flex flex-col justify-between shadow-sm"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-600">
                    Mandiri Pendidik
                  </span>
                  <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-semibold whitespace-nowrap">
                    Paling Populer
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mt-3">
                  Paket Guru Pro
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Terjangkau untuk pemakaian rutin setiap hari dari HP maupun
                  laptop tanpa batas kelas.
                </p>

                <div className="mt-6 flex items-baseline gap-1.5">
                  <span className="num text-4xl font-bold text-blue-600">
                    Rp 20.000
                  </span>
                  <span className="text-sm text-slate-600 font-medium">
                    / bulan
                  </span>
                </div>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700">
                  <li className="flex items-start gap-2.5 font-semibold text-slate-900">
                    <Check className="size-4 text-blue-600 shrink-0 mt-1" />
                    <span>Kelas, siswa &amp; akun Portal Siswa tanpa batas</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-blue-600 shrink-0 mt-1" />
                    <span>Jadwal mengajar &amp; presensi jurnal KBM 15 detik</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-blue-600 shrink-0 mt-1" />
                    <span>Materi, tugas, buku nilai &amp; ekspor leger CSV</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-blue-600 shrink-0 mt-1" />
                    <span>CBT ujian online &amp; bank soal tanpa batas</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <Link
                  href="/daftar?paket=pro"
                  className="w-full inline-flex items-center justify-center rounded-full bg-[#2563EB] hover:bg-blue-700 text-white py-3 px-5 text-sm font-semibold transition-colors min-h-[46px]"
                >
                  Mulai dengan Guru Pro
                </Link>
              </div>
            </motion.div>
          </MotionEffect>

          {/* 3. Lisensi Sekolah Terpadu */}
          <MotionEffect delay={0.19} once={false} className="h-full">
            <motion.div
              whileHover={reduceMotion ? undefined : { y: -4 }}
              transition={{ type: "spring", stiffness: 360, damping: 28 }}
              className="h-full rounded-3xl border border-slate-200 bg-slate-50/70 p-7 sm:p-8 flex flex-col justify-between shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-slate-600">
                    Paket Institusi
                  </span>
                  <span className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-700 text-xs font-semibold whitespace-nowrap">
                    Multi-Guru &amp; Siswa
                  </span>
                </div>
                <h3 className="text-2xl font-bold text-slate-900 mt-3">
                  Lisensi Sekolah Terpadu
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  Solusi satu sekolah untuk pimpinan, seluruh dewan guru, siswa,
                  dan wali murid.
                </p>

                <div className="mt-6">
                  <div className="text-3xl font-bold text-slate-900">
                    Penawaran Sekolah
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Menyesuaikan jenjang SD, SMP, SMA/SMK, atau yayasan
                  </p>
                </div>

                <ul className="mt-6 space-y-3 text-sm sm:text-base text-slate-700">
                  <li className="flex items-start gap-2.5 font-semibold text-slate-900">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Seluruh guru otomatis aktif paket Pro</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Pengelolaan kelas, siswa &amp; CBT terpusat</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Ekspor leger nilai &amp; rekap presensi resmi</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="size-4 text-emerald-600 shrink-0 mt-1" />
                    <span>Pendampingan &amp; pelatihan guru sampai siap pakai</span>
                  </li>
                </ul>
              </div>

              <div className="mt-8">
                <a
                  href={schoolConsultUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white hover:bg-slate-100 text-slate-900 py-3 px-5 text-sm font-semibold transition-colors min-h-[46px]"
                >
                  <MessageCircle className="size-4 text-emerald-600" />
                  <span>Konsultasi via WhatsApp</span>
                </a>
              </div>
            </motion.div>
          </MotionEffect>
        </div>
      </div>
    </section>
  );
}
