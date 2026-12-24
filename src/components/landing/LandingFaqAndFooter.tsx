"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowUp, MessageCircle } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
} from "motion/react";
import {
  AnimatedAccordionItem,
  MotionEffect,
} from "@/components/motion/animate-primitives";
import { buildLandingWhatsAppUrl, LANDING_FAQS } from "./landing-data";

export function LandingFaqAndFooter() {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);
  const [questionText, setQuestionText] = React.useState("");
  const [showScrollTop, setShowScrollTop] = React.useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setShowScrollTop(latest > 420);
  });

  const handleOpenWhatsAppQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const message = questionText.trim()
      ? `Halo Tim Ruang Pintar, saya ingin bertanya: ${questionText.trim()}`
      : "Halo Tim Ruang Pintar, saya ingin berkonsultasi mengenai penggunaan aplikasi untuk sekolah/kelas saya.";
    window.open(buildLandingWhatsAppUrl(message), "_blank", "noopener,noreferrer");
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return (
    <>
      {/* FAQ Accordion ala Animate UI */}
      <section id="faq" className="py-14 sm:py-20 bg-[#F8FAFD] scroll-mt-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <MotionEffect className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-12 shadow-2xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 text-left space-y-4">
                <span className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-600 block">
                  Tanya Jawab
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 leading-tight">
                  Punya Pertanyaan Seputar Ruang Pintar?
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  Tulis pertanyaan Anda di bawah untuk langsung terhubung ke
                  WhatsApp tim kami, atau lihat jawaban yang sering ditanyakan.
                </p>

                <form
                  onSubmit={handleOpenWhatsAppQuestion}
                  className="pt-2 space-y-2.5"
                >
                  <label htmlFor="faq-question-input" className="sr-only">
                    Tulis pertanyaan untuk tim Ruang Pintar
                  </label>
                  <input
                    id="faq-question-input"
                    type="text"
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    placeholder="Tulis pertanyaan singkat Anda..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-blue-500 min-h-[48px]"
                  />
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white px-6 py-3 text-sm font-semibold transition-colors cursor-pointer min-h-[46px]"
                  >
                    <MessageCircle className="size-4 text-emerald-400" />
                    <span>Tanya via WhatsApp</span>
                  </button>
                </form>
              </div>

              <div className="lg:col-span-7 space-y-3 text-left">
                {LANDING_FAQS.map((item, idx) => (
                  <AnimatedAccordionItem
                    key={item.q}
                    question={item.q}
                    answer={item.a}
                    isOpen={openFaq === idx}
                    onToggle={() => setOpenFaq(openFaq === idx ? null : idx)}
                  />
                ))}
              </div>
            </div>
          </MotionEffect>
        </div>
      </section>

      {/* Footer Bersih */}
      <footer className="bg-[#1D4ED8] text-white pt-14 pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-10 border-b border-white/15 text-left">
            <div className="md:col-span-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <Image
                  src="/brand/ruang-pintar-mark.png"
                  alt="Logo Ruang Pintar"
                  width={34}
                  height={34}
                  className="size-8.5 object-contain"
                />
                <span className="text-xl font-bold text-white tracking-tight">
                  Ruang Pintar.
                </span>
              </div>
              <p className="text-sm text-blue-100 leading-relaxed max-w-sm">
                Platform digital sekolah untuk membantu guru mengelola kelas,
                presensi, tugas, CBT ujian online, buku nilai, dan portal
                kehadiran siswa secara praktis.
              </p>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-100">
                Navigasi
              </h3>
              <ul className="space-y-2 text-sm text-white/90">
                <li>
                  <a href="#fitur" className="hover:text-white hover:underline">
                    Fitur Utama
                  </a>
                </li>
                <li>
                  <a href="#alur-kerja" className="hover:text-white hover:underline">
                    Alur Kerja
                  </a>
                </li>
                <li>
                  <a href="#biaya" className="hover:text-white hover:underline">
                    Biaya &amp; Lisensi
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white hover:underline">
                    Tanya Jawab
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-2.5">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-100">
                Akses Akun
              </h3>
              <ul className="space-y-2 text-sm text-white/90">
                <li>
                  <Link href="/masuk" className="hover:text-white hover:underline">
                    Masuk Guru &amp; Wali
                  </Link>
                </li>
                <li>
                  <Link
                    href="/masuk?peran=siswa"
                    className="hover:text-white hover:underline"
                  >
                    Portal Siswa
                  </Link>
                </li>
                <li>
                  <Link
                    href="/daftar?paket=trial"
                    className="hover:text-white hover:underline"
                  >
                    Daftar Coba Gratis
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3 space-y-2.5">
              <h3 className="text-[13px] font-semibold uppercase tracking-[0.04em] text-blue-100">
                Kontak Resmi
              </h3>
              <p className="text-sm text-blue-100">halo@ruangpintar.id</p>
              <a
                href={buildLandingWhatsAppUrl(
                  "Halo Tim Ruang Pintar, saya ingin konsultasi aplikasi untuk sekolah kami."
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-semibold text-white bg-white/15 hover:bg-white/25 px-4 py-2 rounded-full transition-colors"
              >
                <MessageCircle className="size-4" />
                <span>WhatsApp Resmi</span>
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[13px] text-blue-100">
            <p>&copy; 2026 Ruang Pintar. Hak cipta dilindungi.</p>
            <p>Dibangun untuk kenyamanan pendidik dan siswa Indonesia.</p>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            type="button"
            onClick={scrollToTop}
            initial={reduceMotion ? false : { opacity: 0, y: 12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: 12, scale: 0.9 }}
            transition={{ duration: 0.2 }}
            className="fixed bottom-6 right-6 z-40 size-11 rounded-full bg-white text-slate-800 shadow-md border border-slate-200 flex items-center justify-center hover:bg-slate-50 cursor-pointer"
            aria-label="Kembali ke atas halaman"
            title="Kembali ke atas"
          >
            <ArrowUp className="size-5" />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
