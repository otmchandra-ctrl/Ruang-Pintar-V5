"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Camera,
  CheckCircle2,
  Star,
  ArrowRight,
  ArrowLeft,
  Smartphone,
  School,
  FileSpreadsheet,
  MessageCircle,
  LogIn,
  LayoutDashboard,
  Check,
  Zap,
  BookMarked,
  Menu,
  X,
  ChevronRight,
  GraduationCap,
  Shield,
  ArrowUp,
} from "lucide-react";
import { AnimatedCounter } from "@/components/motion/animated-counter";
import { SignOutButton } from "@/components/auth/SignOutButton";
import {
  motion,
  FadeIn,
  SpotlightCard,
  ParallaxTilt,
  useScroll,
  useMotionValueEvent,
  useReducedMotion,
} from "@/components/motion/motion-elements";

export interface ModernLandingViewProps {
  user?: {
    id: string;
    nama: string;
    username: string;
    role: string;
  } | null;
}

function DoodleRays({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`inline-block pointer-events-none ${className}`}
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M18 4V10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M28 8L23.5 12.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M32 18H26"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DoodleUnderline({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`pointer-events-none ${className}`}
      viewBox="0 0 260 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 14C60 4 170 3 256 12C185 7 90 9 18 16"
        stroke="#F97316"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface MapSchoolPin {
  id: string;
  name: string;
  category: "SMK" | "SMA";
  city: string;
  badge: string;
  status: string;
  students: number;
  teachers: number;
  image: string;
  featured?: boolean;
  x: string;
  y: string;
}

const MAP_PINS: MapSchoolPin[] = [
  {
    id: "pin-1",
    name: "SMA Negeri 5 Bandung",
    category: "SMA",
    city: "Bandung, Jawa Barat",
    badge: "Pusat Keunggulan",
    status: "KBM Digital Berjalan",
    students: 1280,
    teachers: 74,
    image: "/images/features/pin-campus.jpg",
    featured: true,
    x: "76%",
    y: "60%",
  },
  {
    id: "pin-2",
    name: "SMK Negeri 2 Surabaya",
    category: "SMK",
    city: "Surabaya, Jawa Timur",
    badge: "Sekolah Penggerak",
    status: "Leger Rapor 100% Valid",
    students: 850,
    teachers: 48,
    image: "/images/illustrations/school-hero-3d.png",
    x: "81%",
    y: "62%",
  },
  {
    id: "pin-3",
    name: "SMK Telkom Medan",
    category: "SMK",
    city: "Medan, Sumatera Utara",
    badge: "Mitra Industri",
    status: "CBT Ujian Terlindungi",
    students: 640,
    teachers: 42,
    image: "/images/illustrations/academic-structure-3d.png",
    x: "71%",
    y: "52%",
  },
  {
    id: "pin-4",
    name: "SMA Negeri 3 Yogyakarta",
    category: "SMA",
    city: "D.I. Yogyakarta",
    badge: "Rujukan Nasional",
    status: "Presensi Vision AI 98%",
    students: 1050,
    teachers: 68,
    image: "/images/illustrations/student-lifecycle-3d.png",
    x: "78%",
    y: "66%",
  },
  {
    id: "pin-5",
    name: "SMK TI Bali Global",
    category: "SMK",
    city: "Denpasar, Bali",
    badge: "Vokasi Teknologi",
    status: "LMS Modul Terpublikasi",
    students: 920,
    teachers: 56,
    image: "/images/features/pin-campus.jpg",
    x: "85%",
    y: "65%",
  },
];

function RadarBeacon({ active = false }: { active?: boolean }) {
  return (
    <div className="relative flex items-center justify-center size-8 pointer-events-none select-none">
      <span
        className={`absolute size-7 rounded-full animate-ping ${
          active ? "bg-blue-500/30" : "bg-amber-500/25"
        }`}
      />
      <span
        className={`absolute size-10 rounded-full animate-pulse ${
          active ? "bg-blue-500/15" : "bg-amber-500/10"
        }`}
      />
      <svg
        className={`absolute size-7 ${active ? "text-blue-500" : "text-amber-500"}`}
        viewBox="0 0 28 28"
        fill="currentColor"
        aria-hidden="true"
      >
        <circle cx="14" cy="3" r="1.5" opacity="0.85" />
        <circle cx="23.5" cy="8.5" r="1.5" opacity="0.85" />
        <circle cx="23.5" cy="19.5" r="1.5" opacity="0.85" />
        <circle cx="14" cy="25" r="1.5" opacity="0.85" />
        <circle cx="4.5" cy="19.5" r="1.5" opacity="0.85" />
        <circle cx="4.5" cy="8.5" r="1.5" opacity="0.85" />
      </svg>
      <div
        className={`relative size-2.5 rounded-full ring-2 ring-white shadow-sm ${
          active
            ? "bg-blue-600 shadow-blue-500"
            : "bg-amber-500 shadow-amber-500"
        }`}
      />
    </div>
  );
}

function RevealOnScroll({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: reduceMotion ? 0 : 0.3,
        delay: reduceMotion ? 0 : Math.min(delay, 120) / 1000,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function ModernLandingView({ user = null }: ModernLandingViewProps) {
  const reduceMotion = useReducedMotion();
  const { scrollY, scrollYProgress } = useScroll();

  const [isScrolled, setIsScrolled] = React.useState(false);
  const [scrollProgress, setScrollProgress] = React.useState(0);
  const [showScrollTop, setShowScrollTop] = React.useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const [activePinId, setActivePinId] = React.useState<string | null>(null);

  useMotionValueEvent(scrollY, "change", (latest) => {
    setIsScrolled(latest > 24);
    setShowScrollTop(latest > 400);
  });

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    setScrollProgress(Math.min(100, Math.max(0, latest * 100)));
  });

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  const testimonials = [
    {
      quote:
        "Dulu tiap akhir semester saya stres begadang rekap absen dan nilai dari lembar kertas ke Excel. Di Ruang Pintar, tinggal foto lembar kertas absen, 5 detik langsung jadi data rapi. Waktu istirahat bersama keluarga jadi tidak terganggu lagi!",
      name: "Ibu Wardah Ulfah Fauzziyah, S.Pd.",
      role: "Guru Matematika",
      school: "SMA Negeri 5 Bandung",
      initials: "WU",
      gradient: "from-pink-500 to-rose-500",
      rating: 5,
    },
    {
      quote:
        "Aplikasi ini luar biasa ringan dibuka lewat HP di ruang kelas bengkel dan lab. Tampilan hurufnya jelas, tombolnya besar dan ramah sentuhan. Guru senior pun langsung lancar pakai tanpa pusing urusan teknis.",
      name: "Pak Eri Chandra Apriyadi, S.Kom.",
      role: "Guru Kejuruan & Kaprog",
      school: "SMK Negeri 2 Surabaya",
      initials: "EC",
      gradient: "from-blue-600 to-indigo-600",
      rating: 5,
    },
    {
      quote:
        "Sebagai kepala sekolah, saya sangat terbantu karena jurnal mengajar guru dan absensi siswa bisa dipantau real-time dari meja kerja. Sangat efektif dan mempermudah digitalisasi sekolah secara menyeluruh.",
      name: "Drs. H. Suryadi, M.M.",
      role: "Kepala Sekolah Mitra",
      school: "Makassar, Sulawesi Selatan",
      initials: "SY",
      gradient: "from-emerald-600 to-teal-600",
      rating: 5,
    },
    {
      quote:
        "Ujian CBT online dengan proteksi anti-curang sangat menghemat kertas fotokopi ulangan harian. Nilai langsung masuk ke leger nilai Kurikulum Merdeka tanpa perlu koreksi manual satu per satu.",
      name: "Siti Rahmawati, M.Pd.",
      role: "Waka Kurikulum",
      school: "SMK Negeri 1 Yogyakarta",
      initials: "SR",
      gradient: "from-amber-500 to-orange-500",
      rating: 5,
    },
  ];
  const [activeTestimonial, setActiveTestimonial] = React.useState(0);

  const prevTestimonial = () => {
    setActiveTestimonial((prev) =>
      prev === 0 ? testimonials.length - 1 : prev - 1
    );
  };
  const nextTestimonial = () => {
    setActiveTestimonial((prev) =>
      prev === testimonials.length - 1 ? 0 : prev + 1
    );
  };

  const [selectedRole, setSelectedRole] = React.useState("Guru Pengampu");
  const [selectedNeed, setSelectedNeed] = React.useState("Absen Foto AI");

  const roleSolutions: Record<
    string,
    { title: string; desc: string; cta: string; link: string }
  > = {
    "Guru Pengampu": {
      title: "Solusi Cepat Mengajar & Presensi Kelas",
      desc: "Foto lembar absensi kertas 5 detik, catat jurnal KBM, dan kelola buku nilai Kurikulum Merdeka langsung dari HP.",
      cta: "Coba Gratis 30 Hari",
      link: "/daftar?paket=trial",
    },
    "Wali Kelas": {
      title: "Pusat Perhatian & Monitoring Rombel",
      desc: "Pantau siswa alpha, tugas tertunda, dan kirim catatan pembinaan wali siswa secara terstruktur.",
      cta: "Lihat Fitur Wali Kelas",
      link: "#fitur",
    },
    "Kepala Sekolah": {
      title: "Dashboard Pimpinan & Manajemen Sekolah",
      desc: "Rekap keterlaksanaan jam mengajar guru real-time, monitoring jurnal harian, dan evaluasi KBM terpadu.",
      cta: "Konsultasi Sekolah",
      link: "#biaya",
    },
    "Wali Murid": {
      title: "Portal Kehadiran & Capaian Belajar Anak",
      desc: "Notifikasi kehadiran KBM harian, rekap nilai terpublikasi, dan pengajuan izin sakit online tanpa ribet.",
      cta: "Pelajari Portal Wali",
      link: "#fitur",
    },
  };

  const faqs = [
    {
      q: "Apakah benar 100% gratis selama 30 hari tanpa kartu kredit?",
      a: "Ya, 100% gratis dengan akses penuh ke fitur mengajar. Anda tidak diminta memasukkan nomor kartu kredit maupun komitmen biaya apapun saat mendaftar.",
    },
    {
      q: "Apa yang terjadi jika masa coba 30 hari selesai? Apakah data saya hilang?",
      a: "Data Anda dijamin 100% aman dan tidak akan pernah dihapus. Anda tetap bisa masuk ke akun dan mengunduh seluruh rekap nilai maupun absensi ke format Excel kapan saja. Anda cukup memilih untuk berlangganan mandiri (Guru Pro Rp 15rb/bln) atau mengajukan lisensi ke sekolah.",
    },
    {
      q: "Bagaimana cara implementasi Ruang Pintar untuk seluruh guru di sekolah?",
      a: "Sangat mudah. Pimpinan sekolah dapat langsung mengundang seluruh dewan guru untuk mengelola KBM, absensi foto AI, CBT ujian, dan leger rapor terpadu dalam satu sistem yang rapi tanpa perlu instalasi server rumit.",
    },
    {
      q: "Bagaimana jika di sekolah saya ada beberapa guru yang ikut mendaftar?",
      a: "Setiap guru dapat mengelola kelasnya secara mandiri. Ketika sekolah Anda memutuskan berlangganan lisensi institusi resmi, seluruh data kelas guru tersebut dapat langsung diintegrasikan ke sistem pusat sekolah tanpa harus input ulang.",
    },
  ];
  const [openFaq, setOpenFaq] = React.useState<number | null>(0);

  const [questionContact, setQuestionContact] = React.useState("");
  const [questionSent, setQuestionSent] = React.useState(false);

  const handleSendQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionContact.trim()) return;
    setQuestionSent(true);
    setTimeout(() => {
      setQuestionSent(false);
      setQuestionContact("");
    }, 4000);
  };

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFD] text-slate-900 selection:bg-blue-600 selection:text-white font-sans antialiased relative">
      {/* Scroll Progress Bar */}
      <div
        className="fixed top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-blue-600 via-sky-400 to-amber-500 z-[100] origin-left pointer-events-none transition-all duration-75"
        style={{ width: `${scrollProgress}%` }}
        role="progressbar"
        aria-label="Progres gulir halaman"
        aria-valuenow={Math.round(scrollProgress)}
        aria-valuemin={0}
        aria-valuemax={100}
      />

      {/* 1. STICKY TOP NAVBAR */}
      <header
        className={`fixed top-0 left-0 right-0 z-[70] w-full transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-200/80 py-3 sm:py-3.5"
            : "bg-[#F8FAFD]/80 backdrop-blur-xs border-b border-transparent py-3.5 sm:py-5"
        }`}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 group flex-shrink-0 min-w-0"
          >
            <div className="relative size-9 sm:size-11 flex-shrink-0 transition-transform duration-300 group-hover:scale-105">
              <Image
                src="/brand/ruang-pintar-mark.png"
                alt="Ruang Pintar Official Logo"
                width={44}
                height={44}
                priority
                className="size-full object-contain drop-shadow-sm"
              />
            </div>
            <div className="flex flex-col text-left min-w-0">
              <div className="flex items-baseline gap-0.5">
                <span className="text-lg sm:text-2xl font-bold font-century text-slate-900 tracking-tight leading-none group-hover:text-blue-600 transition-colors whitespace-nowrap">
                  Ruang Pintar
                </span>
                <span className="text-blue-600 font-bold text-lg sm:text-xl leading-none">
                  .
                </span>
              </div>
              <span className="text-[8.5px] sm:text-[10px] font-bold text-slate-500 tracking-wider uppercase leading-tight mt-0.5 font-century whitespace-nowrap">
                School Digital Platform
              </span>
            </div>
          </Link>

          <nav className="hidden xl:flex items-center gap-7 text-base font-semibold text-slate-600 font-century">
            <a
              href="#hero"
              className="hover:text-blue-600 transition-colors animate-nav-1"
            >
              Beranda
            </a>
            <a
              href="#fitur"
              className="hover:text-blue-600 transition-colors animate-nav-2"
            >
              Fitur
            </a>
            <a
              href="#ekosistem"
              className="hover:text-blue-600 transition-colors animate-nav-3"
            >
              Ekosistem
            </a>
            <a
              href="#testimoni"
              className="hover:text-blue-600 transition-colors animate-nav-4"
            >
              Testimoni
            </a>
            <a
              href="#biaya"
              className="hover:text-blue-600 transition-colors animate-nav-5"
            >
              Biaya & Lisensi
            </a>
            <a
              href="#fitur"
              className="inline-flex items-center gap-1.5 text-blue-600 hover:text-blue-700 transition-colors animate-nav-6"
            >
              <BookMarked className="size-4" />
              <span>Panduan</span>
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 animate-nav-cta">
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/dashboard"
                  className="inline-flex items-center gap-1.5 sm:gap-2 rounded-full bg-slate-900 hover:bg-black text-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold shadow-md transition-all hover:scale-105 active:scale-95 font-century"
                >
                  <LayoutDashboard className="size-3.5 sm:size-4" />
                  <span>Dashboard Saya</span>
                </Link>
                <SignOutButton
                  iconOnly
                  label="Keluar"
                  className="hidden sm:inline-flex size-9 sm:size-10 items-center justify-center rounded-full border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-600 hover:text-rose-600 transition-colors cursor-pointer"
                />
              </div>
            ) : (
              <>
                <Link
                  href="/masuk"
                  aria-label="Masuk Akun"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300/90 bg-white/95 text-slate-800 hover:text-blue-600 hover:border-blue-300 hover:bg-blue-50/70 px-3 sm:px-4 py-2 text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-95 font-century whitespace-nowrap"
                >
                  <LogIn className="size-3.5 sm:size-4 shrink-0" />
                  <span>Masuk</span>
                </Link>

                <Link
                  href="/daftar?paket=trial"
                  className="hidden sm:inline-flex items-center justify-center rounded-full bg-slate-900 hover:bg-black text-white px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold shadow-md shadow-slate-900/15 transition-all hover:scale-102 active:scale-95 font-century whitespace-nowrap"
                >
                  Coba Gratis 30 Hari
                </Link>
              </>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="xl:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Buka Menu Navigasi"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="size-5 sm:size-6" />
              ) : (
                <Menu className="size-5 sm:size-6" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden border-b border-slate-200/80 bg-white/95 backdrop-blur-xl px-6 pt-4 pb-6 space-y-3 shadow-xl animate-fade-up font-century">
            <a
              href="#hero"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-bold text-slate-800 hover:text-blue-600 transition-colors"
            >
              Beranda
            </a>
            <a
              href="#fitur"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-bold text-slate-800 hover:text-blue-600 transition-colors"
            >
              Fitur Unggulan
            </a>
            <a
              href="#ekosistem"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-bold text-slate-800 hover:text-blue-600 transition-colors"
            >
              Ekosistem Komunitas
            </a>
            <a
              href="#testimoni"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-bold text-slate-800 hover:text-blue-600 transition-colors"
            >
              Testimoni Guru
            </a>
            <a
              href="#biaya"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-2 text-base font-bold text-slate-800 hover:text-blue-600 transition-colors"
            >
              Biaya & Lisensi
            </a>
            <div className="pt-2 flex flex-col gap-2 border-t border-slate-100">
              <Link
                href="/masuk"
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-base font-bold text-blue-600"
              >
                Masuk Akun
              </Link>
              <Link
                href="/daftar?paket=trial"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full inline-flex items-center justify-center rounded-full bg-slate-900 hover:bg-black text-white py-2.5 px-4 text-sm font-bold shadow-sm"
              >
                Coba Gratis 30 Hari
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* 2. HERO SECTION */}
      <section
        id="hero"
        className="relative pt-24 pb-16 sm:pt-28 sm:pb-24 overflow-hidden bg-[#F8FAFD]"
      >
        <div
          className="absolute -top-24 -left-20 w-[700px] sm:w-[900px] h-[700px] sm:h-[900px] rounded-full pointer-events-none z-0 blur-3xl opacity-80"
          style={{
            background:
              "radial-gradient(circle at center, rgba(186, 220, 255, 0.7) 0%, rgba(214, 237, 255, 0.45) 45%, transparent 70%)",
          }}
        />
        <div
          className="absolute -top-20 -right-20 w-[650px] sm:w-[850px] h-[650px] sm:h-[850px] rounded-full pointer-events-none z-0 blur-3xl opacity-85"
          style={{
            background:
              "radial-gradient(circle at center, rgba(254, 226, 206, 0.8) 0%, rgba(255, 237, 218, 0.5) 45%, transparent 70%)",
          }}
        />
        <div
          className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[800px] h-[550px] rounded-full pointer-events-none z-0 blur-3xl opacity-50"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(219, 234, 254, 0.55) 0%, transparent 70%)",
          }}
        />

        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            <div className="lg:col-span-6 space-y-6 text-left">
              <FadeIn direction="down" delay={0.05}>
                <div className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-blue-700 shadow-xs font-century">
                  <School className="size-3.5 text-blue-600 flex-shrink-0" />
                  <span>School Operating System & LMS Terpadu</span>
                </div>
              </FadeIn>

              <FadeIn direction="up" delay={0.1}>
                <div className="relative">
                  <h1 className="text-4xl sm:text-5xl lg:text-[56px] xl:text-[62px] font-bold font-century tracking-tight text-slate-900 leading-[1.12]">
                    Kelola Administrasi, CBT & LMS Tapi{" "}
                    <span className="relative inline-block text-blue-600">
                      Tanpa Ribet!
                      <DoodleUnderline className="absolute -bottom-2 sm:-bottom-3 left-0 w-full text-orange-500" />
                      <DoodleRays className="absolute -top-1 -right-8 sm:-top-2 sm:-right-9 size-7 sm:size-8 text-blue-500" />
                    </span>
                  </h1>
                </div>
              </FadeIn>

              <FadeIn direction="up" delay={0.15}>
                <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed font-sans">
                  Platform digital sekolah terpadu: Administrasi guru otomatis,
                  CBT ujian anti-curang, dan presensi AI dalam satu genggaman
                  tanpa ribet.
                </p>
              </FadeIn>

              <FadeIn direction="up" delay={0.18}>
                <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 sm:gap-2.5 pt-1 font-century">
                  <motion.div
                    whileHover={reduceMotion ? undefined : { y: -3, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="flex items-center gap-2 rounded-xl sm:rounded-full bg-white/80 border border-slate-200/90 px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-xs min-h-[40px] cursor-default"
                  >
                    <GraduationCap className="size-3.5 text-blue-600 flex-shrink-0" />
                    <span className="leading-tight">
                      Administrasi & LMS Guru
                    </span>
                  </motion.div>
                  <motion.div
                    whileHover={reduceMotion ? undefined : { y: -3, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="flex items-center gap-2 rounded-xl sm:rounded-full bg-white/80 border border-slate-200/90 px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-xs min-h-[40px] cursor-default"
                  >
                    <Shield className="size-3.5 text-amber-600 flex-shrink-0" />
                    <span className="leading-tight">CBT Ujian Anti-Curang</span>
                  </motion.div>
                  <motion.div
                    whileHover={reduceMotion ? undefined : { y: -3, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="flex items-center gap-2 rounded-xl sm:rounded-full bg-white/80 border border-slate-200/90 px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-xs min-h-[40px] cursor-default"
                  >
                    <FileSpreadsheet className="size-3.5 text-emerald-600 flex-shrink-0" />
                    <span className="leading-tight">Leger Rapor Merdeka</span>
                  </motion.div>
                  <motion.div
                    whileHover={reduceMotion ? undefined : { y: -3, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="flex items-center gap-2 rounded-xl sm:rounded-full bg-white/80 border border-slate-200/90 px-2.5 sm:px-3.5 py-2 sm:py-1.5 text-xs font-semibold text-slate-700 shadow-xs backdrop-blur-xs min-h-[40px] cursor-default"
                  >
                    <Camera className="size-3.5 text-sky-600 flex-shrink-0" />
                    <span className="leading-tight">Presensi Vision AI</span>
                  </motion.div>
                </div>
              </FadeIn>

              <FadeIn direction="up" delay={0.2}>
                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  <motion.div
                    whileHover={reduceMotion ? undefined : { scale: 1.03 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.97 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="flex"
                  >
                    <Link
                      href="/daftar?paket=trial"
                      className="w-full inline-flex items-center justify-center gap-2.5 rounded-full bg-slate-900 hover:bg-black text-white px-8 py-4 text-base font-bold shadow-xl shadow-slate-900/15 transition-colors font-century whitespace-nowrap"
                    >
                      <span>Coba Gratis 30 Hari</span>
                      <ArrowRight className="size-4" />
                    </Link>
                  </motion.div>
                  <motion.div
                    whileHover={reduceMotion ? undefined : { scale: 1.02 }}
                    whileTap={reduceMotion ? undefined : { scale: 0.98 }}
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="flex"
                  >
                    <Link
                      href="/masuk"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-7 py-4 text-base font-bold shadow-xs transition-colors font-century whitespace-nowrap"
                    >
                      <span>Sudah Punya Akun? Masuk</span>
                    </Link>
                  </motion.div>
                </div>
              </FadeIn>

              <FadeIn direction="up" delay={0.25}>
                <div className="pt-3 flex flex-wrap items-center gap-y-2 gap-x-6 text-sm font-semibold text-slate-600 font-century">
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    <span>Tanpa Kartu Kredit</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    <span>Setup 30 Detik</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="size-4 text-emerald-600" />
                    <span>Standar Kurikulum Merdeka</span>
                  </div>
                </div>
              </FadeIn>
            </div>

            <ParallaxTilt
              maxTilt={7}
              perspective={1100}
              className="lg:col-span-6 flex justify-center relative items-center"
            >
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                <div className="size-[340px] sm:size-[420px] rounded-full border border-blue-400/30 animate-pulse" />
                <div className="absolute size-[480px] sm:size-[560px] rounded-full border border-dashed border-blue-400/35" />
                <div className="absolute size-[620px] sm:size-[700px] rounded-full border border-slate-300/40" />
              </div>

              <div className="absolute inset-0 -m-10 bg-gradient-to-tr from-sky-300/35 via-blue-200/25 to-amber-200/40 rounded-full blur-3xl pointer-events-none z-0" />

              <div className="absolute -top-7 left-1 sm:-top-8 sm:-left-8 z-20 rounded-full border border-slate-300/60 bg-white/75 backdrop-blur-md px-3 sm:px-3.5 py-1.5 shadow-md shadow-slate-900/5 flex items-center gap-2 animate-float-slow group hover:bg-white/95 transition-colors scale-85 sm:scale-100 origin-left">
                <div className="size-6 rounded-full bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-bold flex-shrink-0">
                  <FileSpreadsheet className="size-3.5" />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 font-century whitespace-nowrap">
                  <span>Leger Kurikulum Merdeka</span>
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-1.5 py-0.5 rounded-md">
                    .CSV / Excel
                  </span>
                </div>
              </div>

              <div className="hidden sm:flex absolute sm:top-4 sm:-right-8 z-20 rounded-full border border-slate-300/60 bg-white/75 backdrop-blur-md px-3.5 py-1.5 shadow-md shadow-slate-900/5 items-center gap-2 animate-float-reverse group hover:bg-white/95 transition-colors origin-right">
                <div className="size-6 rounded-full bg-blue-500/15 text-blue-600 flex items-center justify-center font-bold flex-shrink-0">
                  <Zap className="size-3.5" />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 font-century whitespace-nowrap">
                  <span>Sesi Mengajar Hari Ini</span>
                  <span className="text-[10px] text-slate-400 font-normal">
                    •
                  </span>
                  <span className="text-[10px] font-bold text-blue-600">
                    Pak Eri Chandra
                  </span>
                </div>
              </div>

              <div className="relative group w-full max-w-[340px] sm:max-w-[420px] md:max-w-[480px] lg:max-w-[540px] xl:max-w-[580px] animate-inward-motion">
                <div className="relative animate-mockup-sway">
                  <Image
                    src="/images/illustrations/astronaut-large-ipad-transparent-v2.png"
                    alt="Astronaut Ruang Pintar memegang tablet dengan tampilan dashboard guru"
                    width={785}
                    height={1078}
                    priority
                    className="w-full h-auto object-contain drop-shadow-[0_24px_50px_rgba(37,99,235,0.18)] transform hover:scale-[1.02] transition-transform duration-500"
                  />
                </div>
              </div>

              <div className="hidden sm:flex absolute sm:bottom-44 sm:-left-8 z-20 rounded-full border border-slate-300/60 bg-white/75 backdrop-blur-md px-3.5 py-1.5 shadow-md shadow-slate-900/5 items-center gap-2 animate-float-reverse group hover:bg-white/95 transition-colors origin-left">
                <div className="size-6 rounded-full bg-sky-500/15 text-sky-600 flex items-center justify-center font-bold flex-shrink-0">
                  <Camera className="size-3.5" />
                </div>
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 font-century whitespace-nowrap">
                    <span>Photo-to-Class AI</span>
                    <span className="text-[10px] text-sky-600 font-semibold">
                      (Modul KBM)
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-600 font-medium">
                    36 Siswa Terekstrak (5 Detik)
                  </span>
                </div>
              </div>

              <div className="absolute bottom-2 right-2 sm:bottom-28 sm:right-0 xl:-right-4 z-20 rounded-full border border-slate-300/60 bg-white/85 backdrop-blur-md px-3 sm:px-3.5 py-1.5 shadow-md shadow-slate-900/5 flex items-center gap-2 animate-float-slow group hover:bg-white/95 transition-colors scale-90 sm:scale-100 origin-right">
                <div className="size-6 rounded-full bg-amber-500/15 text-amber-600 flex items-center justify-center font-bold flex-shrink-0">
                  <Smartphone className="size-3.5" />
                </div>
                <div className="flex flex-col text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 font-century whitespace-nowrap">
                    <span>Presensi Kilat 15 Detik</span>
                  </div>
                  <span className="text-[10px] text-slate-600 font-medium">
                    Materi Siswa Akses 24/7
                  </span>
                </div>
              </div>
            </ParallaxTilt>
          </div>
        </div>
      </section>

      {/* 3. STATS COUNTER RIBBON */}
      <section className="bg-[#0D5CFB] text-white py-8 sm:py-10 shadow-lg relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-0 md:divide-x md:divide-white/20 items-center text-center">
            <div className="px-4">
              <div className="text-3xl sm:text-5xl font-black tracking-tight font-century">
                <AnimatedCounter value={100} suffix="%" duration={1.2} />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-blue-100 mt-1 uppercase tracking-wider">
                Otomatisasi AI
              </p>
            </div>

            <div className="px-4">
              <div className="text-3xl sm:text-5xl font-black tracking-tight font-century">
                <AnimatedCounter value={5} suffix=" Detik" duration={1.0} />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-blue-100 mt-1 uppercase tracking-wider">
                Scan Absen Kertas
              </p>
            </div>

            <div className="px-4">
              <div className="text-3xl sm:text-5xl font-black tracking-tight font-century">
                <AnimatedCounter value={30} suffix=" Hari" duration={1.4} />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-blue-100 mt-1 uppercase tracking-wider">
                Coba Gratis Penuh
              </p>
            </div>

            <div className="px-4">
              <div className="text-3xl sm:text-5xl font-black tracking-tight flex items-center justify-center gap-1 font-century">
                <span>4.9</span>
                <Star className="size-6 fill-amber-300 text-amber-300 inline-block" />
              </div>
              <p className="text-xs sm:text-sm font-semibold text-blue-100 mt-1 uppercase tracking-wider">
                Kepuasan Guru & Siswa
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. UNIFIED FEATURES & NUSANTARA NETWORK MAP */}
      <section
        id="fitur"
        className="pt-12 sm:pt-20 pb-8 sm:pb-14 relative overflow-hidden scroll-mt-24"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mb-8 sm:mb-14">
            <RevealOnScroll className="lg:col-span-4 text-left space-y-3">
              <div className="flex items-center gap-1.5">
                <svg
                  className="size-7 text-blue-600"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <line x1="12" y1="2" x2="12" y2="7" />
                  <line x1="4" y1="6" x2="7.5" y2="9.5" />
                  <line x1="20" y1="6" x2="16.5" y2="9.5" />
                </svg>
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-[44px] font-extrabold font-century text-slate-900 tracking-tight leading-[1.12]">
                Solusi Cerdas
                <br />
                Sekolah Modern!
              </h2>
              <p className="text-base text-slate-600 font-sans leading-relaxed max-w-sm pt-1">
                Nikmati berbagai kemudahan ekosistem digital terpadu untuk KBM,
                ujian, dan administrasi tanpa ribet.
              </p>
            </RevealOnScroll>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 items-stretch">
              <RevealOnScroll delay={100} className="h-full">
                <SpotlightCard className="group h-full text-left flex flex-col items-start p-5 sm:p-6 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
                  <div className="relative size-16 sm:size-20 mb-4 flex-shrink-0 transition-transform duration-300 group-hover:-translate-y-1.5">
                    <Image
                      src="/images/features/feature-lms-3d.png"
                      alt="Administrasi Guru dan LMS Terpadu"
                      width={80}
                      height={80}
                      unoptimized
                      className="w-full h-full object-contain drop-shadow-md"
                    />
                  </div>
                  <h3 className="text-lg font-bold font-century text-slate-900">
                    Administrasi & LMS
                  </h3>
                  <p className="mt-2 text-base text-slate-600 font-sans leading-relaxed">
                    Jurnal KBM harian, silabus otomatis, dan modul penugasan
                    mandiri siswa tersinkronisasi tanpa kertas.
                  </p>
                </SpotlightCard>
              </RevealOnScroll>

              <RevealOnScroll delay={200} className="h-full">
                <SpotlightCard className="group h-full text-left flex flex-col items-start p-5 sm:p-6 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
                  <div className="relative size-16 sm:size-20 mb-4 flex-shrink-0 transition-transform duration-300 group-hover:-translate-y-1.5">
                    <Image
                      src="/images/features/feature-cbt-3d.png"
                      alt="CBT Ujian Anti-Curang Safe Exam"
                      width={80}
                      height={80}
                      unoptimized
                      className="w-full h-full object-contain drop-shadow-md"
                    />
                  </div>
                  <h3 className="text-lg font-bold font-century text-slate-900">
                    CBT Anti-Curang
                  </h3>
                  <p className="mt-2 text-base text-slate-600 font-sans leading-relaxed">
                    Ujian digital terkunci aman anti-buka tab baru dengan acak
                    butir soal dan koreksi nilai instan.
                  </p>
                </SpotlightCard>
              </RevealOnScroll>

              <RevealOnScroll delay={300} className="h-full">
                <SpotlightCard className="group h-full text-left flex flex-col items-start p-5 sm:p-6 rounded-2xl bg-white/80 border border-slate-200/80 shadow-xs hover:shadow-md transition-all">
                  <div className="relative size-16 sm:size-20 mb-4 flex-shrink-0 transition-transform duration-300 group-hover:-translate-y-1.5">
                    <Image
                      src="/images/features/feature-leger-3d.png"
                      alt="Buku Nilai dan Leger Kurikulum Merdeka"
                      width={80}
                      height={80}
                      unoptimized
                      className="w-full h-full object-contain drop-shadow-md"
                    />
                  </div>
                  <h3 className="text-lg font-bold font-century text-slate-900">
                    Leger Rapor Merdeka
                  </h3>
                  <p className="mt-2 text-base text-slate-600 font-sans leading-relaxed">
                    Kalkulasi otomatis bobot TP formatif & sumatif sesuai
                    juknis, siap cetak dan 1-klik ekspor Excel.
                  </p>
                </SpotlightCard>
              </RevealOnScroll>
            </div>
          </div>

          <RevealOnScroll delay={150} className="relative w-full overflow-visible">
            <div className="absolute inset-0 -mx-4 sm:-mx-8 lg:-mx-16 flex items-center justify-center opacity-85 pointer-events-none select-none">
              <Image
                src="/images/features/dotted-world-map.svg"
                alt="Peta Jangkauan Sekolah Ruang Pintar"
                width={1200}
                height={540}
                unoptimized
                className="w-full h-full object-contain"
              />
            </div>

            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(59,130,246,0.07),transparent_70%)] pointer-events-none" />

            <div className="relative w-full h-[260px] sm:h-[420px] md:h-[500px]">
              {MAP_PINS.map((pin) => {
                const isSelected = activePinId === pin.id;
                const isHero = pin.featured;

                return (
                  <div
                    key={pin.id}
                    style={{ left: pin.x, top: pin.y }}
                    className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center cursor-pointer group z-20 focus:outline-hidden"
                    onClick={() => setActivePinId(pin.id)}
                    onMouseEnter={() => setActivePinId(pin.id)}
                  >
                    <div
                      className={`relative rounded-full p-1 bg-white shadow-xl ring-2 transition-all duration-300 group-hover:scale-110 ${
                        isHero
                          ? "ring-blue-500 shadow-blue-500/25 scale-105"
                          : isSelected
                            ? "ring-amber-500 shadow-amber-500/25"
                            : "ring-white shadow-slate-900/15"
                      }`}
                    >
                      <div
                        className={`relative rounded-full overflow-hidden border-2 border-white ${
                          isHero
                            ? "size-16 sm:size-20 md:size-24 shadow-2xl"
                            : "size-10 sm:size-12 md:size-14 shadow-lg"
                        }`}
                      >
                        <Image
                          src={pin.image}
                          alt={pin.name}
                          fill
                          sizes="(max-width: 768px) 64px, 96px"
                          className="object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                      </div>
                      <div
                        className={`absolute -bottom-2 left-1/2 -translate-x-1/2 w-0 h-0 border-x-transparent border-t-white ${
                          isHero
                            ? "border-x-[8px] border-t-[10px]"
                            : "border-x-[6px] border-t-[8px]"
                        }`}
                      />
                    </div>

                    <div className="w-0.5 h-2.5 sm:h-3 bg-gradient-to-b from-slate-400 to-amber-500" />

                    <RadarBeacon active={isSelected || isHero} />

                    <div
                      className={`absolute bottom-full mb-3 min-w-[210px] sm:min-w-[250px] rounded-2xl bg-slate-900/95 text-white p-3.5 shadow-2xl backdrop-blur-md border border-slate-700/80 text-left transition-all duration-300 z-30 ${
                        isSelected
                          ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
                          : "opacity-0 translate-y-2 scale-95 pointer-events-none group-hover:opacity-100 group-hover:translate-y-0 group-hover:scale-100 group-hover:pointer-events-auto"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 font-century">
                          {pin.badge}
                        </span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-semibold font-century whitespace-nowrap">
                          {pin.status}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-white font-century">
                        {pin.name}
                      </div>
                      <div className="text-xs text-slate-300 font-sans mt-0.5">
                        {pin.city}
                      </div>
                      <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-300 font-century">
                        <span>{pin.students.toLocaleString("id-ID")} Siswa</span>
                        <span>•</span>
                        <span>{pin.teachers} Guru</span>
                        <span>•</span>
                        <span className="text-blue-400 font-semibold">
                          {pin.category}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 sm:mt-8 pt-3 sm:pt-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-5 text-left">
                  <h3 className="text-xl sm:text-2xl font-bold font-century text-slate-900 tracking-tight">
                    Jangkauan Lengkap, Dari Guru Hingga Kepala Sekolah.
                  </h3>
                  <p className="mt-1.5 text-base text-slate-600 font-sans">
                    Jelajahi bagaimana setiap pemangku kepentingan di sekolah
                    mendapatkan otomasi tanpa sekat birokrasi.
                  </p>
                </div>

                <div className="lg:col-span-7 rounded-2xl bg-white p-4 sm:p-5 shadow-[0_8px_24px_rgba(15,23,42,0.05)] border border-slate-200/70 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="text-left">
                      <label
                        htmlFor="role-select"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
                      >
                        Pilih Peran Anda
                      </label>
                      <select
                        id="role-select"
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Guru Pengampu">Guru Pengampu</option>
                        <option value="Wali Kelas">Wali Kelas</option>
                        <option value="Kepala Sekolah">Kepala Sekolah</option>
                        <option value="Wali Murid">Wali Murid</option>
                      </select>
                    </div>

                    <div className="text-left">
                      <label
                        htmlFor="need-select"
                        className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
                      >
                        Kebutuhan Utama
                      </label>
                      <select
                        id="need-select"
                        value={selectedNeed}
                        onChange={(e) => setSelectedNeed(e.target.value)}
                        className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm font-bold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Absen Foto AI">Absensi Foto AI</option>
                        <option value="Buku Leger Nilai">
                          Buku Leger & TP
                        </option>
                        <option value="Pantau KBM Real-time">
                          Pantau KBM Real-time
                        </option>
                        <option value="Manajemen Sekolah">
                          Manajemen Sekolah
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-4">
                    <div className="text-left">
                      <span className="text-sm font-extrabold text-blue-600 font-century">
                        {roleSolutions[selectedRole]?.title} ({selectedNeed})
                      </span>
                      <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">
                        {roleSolutions[selectedRole]?.desc}
                      </p>
                    </div>
                    <Link
                      href={roleSolutions[selectedRole]?.link || "/masuk"}
                      className="size-10 shrink-0 rounded-full bg-slate-900 text-white flex items-center justify-center hover:scale-105 active:scale-95 transition-transform shadow-md"
                      title="Jelajahi Solusi"
                      aria-label={roleSolutions[selectedRole]?.cta}
                    >
                      <ArrowRight className="size-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 5. TESTIMONIALS & RATING */}
      <section
        id="testimoni"
        className="pt-8 sm:pt-12 pb-12 sm:pb-20 relative overflow-hidden"
      >
        <div className="absolute inset-0 -mx-4 sm:-mx-8 lg:-mx-16 flex items-start justify-center opacity-25 pointer-events-none select-none overflow-hidden">
          <Image
            src="/images/features/dotted-world-map.svg"
            alt=""
            width={1200}
            height={540}
            unoptimized
            className="w-full h-auto object-cover -translate-y-1/4 scale-105"
          />
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(59,130,246,0.06),transparent_65%)] pointer-events-none" />

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative z-10">
          <RevealOnScroll className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-6 pb-10">
            <div className="text-left space-y-3 max-w-2xl">
              <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 px-3.5 py-1.5 rounded-full bg-amber-500/10 text-slate-800">
                <div className="flex items-center gap-0.5 text-amber-500 shrink-0">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="size-3.5 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <span className="text-xs font-black text-amber-700 font-century whitespace-nowrap shrink-0">
                  4.9 / 5.0
                </span>
                <span className="text-slate-400 hidden sm:inline">•</span>
                <span className="text-xs font-semibold text-slate-700 font-century">
                  1.000+ Ulasan Guru &amp; Pimpinan Terverifikasi
                </span>
              </div>

              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-century text-slate-900 tracking-tight leading-[1.15]">
                Guru & Pimpinan Sekolah yang Puas Adalah Bukti Nyata Kami.
              </h2>
              <p className="text-base text-slate-600 font-sans leading-relaxed">
                Dengarkan langsung cerita para pendidik dan kepala sekolah yang
                telah merasakan kemudahan otomasi digital Ruang Pintar tanpa
                kerumitan birokrasi.
              </p>
            </div>

            <div className="flex items-center gap-2.5 flex-shrink-0">
              <button
                type="button"
                onClick={prevTestimonial}
                className="size-11 rounded-full bg-white/90 backdrop-blur-md text-slate-700 hover:bg-white flex items-center justify-center transition-all shadow-sm hover:shadow-md cursor-pointer active:scale-95 border border-slate-200"
                aria-label="Testimoni Sebelumnya"
              >
                <ArrowLeft className="size-4" />
              </button>
              <button
                type="button"
                onClick={nextTestimonial}
                className="size-11 rounded-full bg-white/90 backdrop-blur-md text-slate-700 hover:bg-white flex items-center justify-center transition-all shadow-sm hover:shadow-md cursor-pointer active:scale-95 border border-slate-200"
                aria-label="Testimoni Berikutnya"
              >
                <ArrowRight className="size-4" />
              </button>
            </div>
          </RevealOnScroll>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 text-left">
            {[0, 1, 2].map((offset) => {
              const itemIndex =
                (activeTestimonial + offset) % testimonials.length;
              const t = testimonials[itemIndex];

              return (
                <RevealOnScroll
                  key={`${itemIndex}-${offset}`}
                  delay={offset * 100}
                  className="h-full"
                >
                  <motion.div
                    whileHover={
                      reduceMotion ? undefined : { y: -5, scale: 1.015 }
                    }
                    transition={{ type: "spring", stiffness: 400, damping: 25 }}
                    className="rounded-3xl p-6 sm:p-7 flex flex-col justify-between h-full bg-white/75 hover:bg-white backdrop-blur-xs transition-colors border border-slate-200/70 shadow-[0_4px_20px_rgba(15,23,42,0.03)] hover:shadow-lg"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-1">
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[...Array(t.rating)].map((_, starIdx) => (
                              <Star
                                key={starIdx}
                                className="size-3.5 fill-amber-400 text-amber-400"
                              />
                            ))}
                          </div>
                          <span className="ml-1.5 text-xs font-bold text-slate-700">
                            5.0
                          </span>
                        </div>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full whitespace-nowrap">
                          Terverifikasi
                        </span>
                      </div>

                      <p className="text-base text-slate-700 leading-relaxed font-sans">
                        &ldquo;{t.quote}&rdquo;
                      </p>
                    </div>

                    <div className="mt-6 pt-4 flex items-center gap-3 border-t border-slate-200/60">
                      <div
                        className={`size-10 rounded-full bg-gradient-to-tr ${t.gradient} text-white font-bold text-xs flex items-center justify-center shadow-xs shrink-0`}
                      >
                        {t.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-bold text-slate-900 font-century truncate">
                          {t.name}
                        </h4>
                        <p className="text-xs text-slate-600 font-sans truncate">
                          {t.role} • {t.school}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                </RevealOnScroll>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. COMMUNITY & INTEGRATION ECOSYSTEM */}
      <section
        id="ekosistem"
        className="py-12 sm:py-20 relative overflow-hidden"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <RevealOnScroll className="lg:col-span-6 space-y-6 text-left">
              <div className="relative">
                <h2 className="text-3xl sm:text-5xl font-black font-century text-slate-900 tracking-tight leading-tight">
                  Komunitas Pendidik & Ekosistem Terpadu
                  <DoodleRays className="text-amber-500 ml-2" />
                </h2>
              </div>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed font-sans">
                Bergabunglah bersama ribuan guru dari seluruh Indonesia.
                Bagikan praktik baik, dapatkan template pesan siaran WhatsApp
                resmi ke orang tua, dan panduan lengkap digitalisasi kurikulum
                sekolah.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <a
                  href="https://wa.me/6289674080660?text=Halo%20Ruang%20Pintar,%20saya%20tertarik%20bergabung%20dengan%20komunitas%20pendidik%20dan%20konsultasi%20digitalisasi%20sekolah."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-slate-900 hover:bg-black text-white px-8 py-3.5 text-sm font-bold shadow-md transition-all hover:scale-105 active:scale-95 whitespace-nowrap font-century"
                >
                  <MessageCircle className="size-4" />
                  <span>Gabung Komunitas WhatsApp</span>
                </a>
                <a
                  href="#fitur"
                  className="inline-flex items-center gap-2 text-base font-bold text-blue-600 hover:underline px-2 py-1 font-century whitespace-nowrap"
                >
                  <span>Lihat Fitur & Panduan</span>
                  <ChevronRight className="size-4" />
                </a>
              </div>
            </RevealOnScroll>

            <RevealOnScroll
              delay={100}
              className="lg:col-span-6 relative flex flex-col items-center justify-center p-4 sm:p-14"
            >
              <div className="relative flex items-center justify-center sm:min-h-[280px] w-full">
                <div className="relative z-10 size-24 sm:size-28 rounded-full border-4 border-white bg-gradient-to-tr from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-2xl shadow-blue-600/30">
                  <GraduationCap className="size-12" />
                  <span className="absolute -bottom-2 bg-slate-900 text-white text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shadow-md font-century">
                    Pendidik
                  </span>
                </div>

                <div className="hidden sm:block absolute size-72 rounded-full border border-dashed border-slate-300 pointer-events-none animate-spin-slow" />

                <div className="hidden sm:flex absolute -top-2 right-12 z-20 rounded-2xl border border-emerald-200 bg-white p-2.5 shadow-lg items-center gap-2">
                  <div className="size-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                    <MessageCircle className="size-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 whitespace-nowrap font-century">
                    WA Notifikasi Wali
                  </span>
                </div>

                <div className="hidden sm:flex absolute top-1/3 -left-4 z-20 rounded-2xl border border-indigo-200 bg-white p-2.5 shadow-lg items-center gap-2">
                  <div className="size-8 rounded-xl bg-indigo-500 text-white flex items-center justify-center">
                    <School className="size-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 whitespace-nowrap font-century">
                    Rapor &amp; Arsip Digital
                  </span>
                </div>

                <div className="hidden sm:flex absolute -bottom-2 right-16 z-20 rounded-2xl border border-blue-200 bg-white p-2.5 shadow-lg items-center gap-2">
                  <div className="size-8 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                    <FileSpreadsheet className="size-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 whitespace-nowrap font-century">
                    Ekspor Excel Leger
                  </span>
                </div>

                <div className="hidden sm:flex absolute bottom-8 -left-2 z-20 rounded-2xl border border-amber-200 bg-white p-2.5 shadow-lg items-center gap-2">
                  <div className="size-8 rounded-xl bg-amber-500 text-white flex items-center justify-center">
                    <BookMarked className="size-4" />
                  </div>
                  <span className="text-xs font-bold text-slate-800 whitespace-nowrap font-century">
                    Kurikulum Merdeka
                  </span>
                </div>
              </div>

              {/* Mobile-friendly 2x2 ecosystem cards (no overlapping orbit pills on 390px) */}
              <div className="grid grid-cols-2 gap-2.5 w-full mt-6 sm:hidden">
                <div className="rounded-2xl border border-emerald-200 bg-white p-3 shadow-xs flex items-center gap-2">
                  <div className="size-7 rounded-lg bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <MessageCircle className="size-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 font-century leading-tight">
                    WA Notifikasi Wali
                  </span>
                </div>
                <div className="rounded-2xl border border-indigo-200 bg-white p-3 shadow-xs flex items-center gap-2">
                  <div className="size-7 rounded-lg bg-indigo-500 text-white flex items-center justify-center shrink-0">
                    <School className="size-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 font-century leading-tight">
                    Rapor &amp; Arsip Digital
                  </span>
                </div>
                <div className="rounded-2xl border border-blue-200 bg-white p-3 shadow-xs flex items-center gap-2">
                  <div className="size-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                    <FileSpreadsheet className="size-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 font-century leading-tight">
                    Ekspor Excel Leger
                  </span>
                </div>
                <div className="rounded-2xl border border-amber-200 bg-white p-3 shadow-xs flex items-center gap-2">
                  <div className="size-7 rounded-lg bg-amber-500 text-white flex items-center justify-center shrink-0">
                    <BookMarked className="size-3.5" />
                  </div>
                  <span className="text-[11px] font-bold text-slate-800 font-century leading-tight">
                    Kurikulum Merdeka
                  </span>
                </div>
              </div>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 7. QUESTION & FAQ CARD */}
      <section id="faq" className="py-12 sm:py-20 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <RevealOnScroll className="rounded-[36px] border border-slate-200/90 bg-slate-50/70 p-8 sm:p-14 shadow-xl">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              <div className="lg:col-span-5 text-left space-y-4">
                <div className="relative">
                  <h3 className="text-2xl sm:text-4xl font-black font-century text-slate-900 tracking-tight leading-tight">
                    Punya Pertanyaan Seputar{" "}
                    <span className="whitespace-nowrap inline-flex items-center gap-1">
                      <span>Ruang Pintar?</span>
                      <DoodleRays className="text-blue-500 size-7 shrink-0" />
                    </span>
                  </h3>
                </div>
                <p className="text-base text-slate-600 leading-relaxed font-sans">
                  Jika ada hal yang ingin ditanyakan, tim konsultan pendidikan
                  kami siap menjawab dan mendampingi Anda.
                </p>

                <form onSubmit={handleSendQuestion} className="pt-3 space-y-2">
                  <div className="flex flex-col sm:flex-row items-stretch gap-2">
                    <label htmlFor="question-contact" className="sr-only">
                      Email atau Nomor WhatsApp
                    </label>
                    <input
                      id="question-contact"
                      type="text"
                      value={questionContact}
                      onChange={(e) => setQuestionContact(e.target.value)}
                      placeholder="Email atau No. WhatsApp..."
                      className="grow rounded-full border border-slate-300 bg-white px-5 py-3 text-sm sm:text-base font-medium text-slate-900 placeholder-slate-500 focus:outline-hidden focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-slate-900 hover:bg-black text-white px-6 py-3 text-sm font-bold shadow-md transition-all active:scale-95 cursor-pointer whitespace-nowrap font-century"
                    >
                      Kirim
                    </button>
                  </div>
                  {questionSent && (
                    <p className="text-sm font-bold text-emerald-700">
                      Terima kasih! Tim Ruang Pintar akan segera menghubungi
                      kontak Anda.
                    </p>
                  )}
                </form>
              </div>

              <div className="lg:col-span-7 space-y-4 text-left">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block font-century">
                  Mungkin pertanyaan Anda sudah terjawab di sini:
                </span>

                <div className="space-y-3">
                  {faqs.map((item, idx) => {
                    const isOpen = openFaq === idx;
                    return (
                      <div
                        key={idx}
                        className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-2xs transition-all"
                      >
                        <button
                          type="button"
                          onClick={() => setOpenFaq(isOpen ? null : idx)}
                          aria-expanded={isOpen}
                          className="w-full flex items-center justify-between gap-4 text-left cursor-pointer"
                        >
                          <span className="text-base font-bold text-slate-900 font-century">
                            {item.q}
                          </span>
                          <span
                            className={`size-8 rounded-full flex items-center justify-center shrink-0 transition-transform ${
                              isOpen
                                ? "rotate-90 bg-blue-100 text-blue-600"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            <ArrowRight className="size-4" />
                          </span>
                        </button>
                        {isOpen && (
                          <div className="mt-3 pt-3 border-t border-slate-100 text-base text-slate-600 leading-relaxed font-sans">
                            {item.a}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* 8. PRICING & PLANS SECTION */}
      <section
        id="biaya"
        className="py-12 sm:py-20 bg-[#F8FAFC] border-t border-slate-200/80"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <RevealOnScroll className="max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 font-century">
              Pilihan Lisensi & Biaya
            </span>
            <h2 className="text-3xl sm:text-5xl font-black font-century text-slate-900 tracking-tight">
              Mulai Gratis 30 Hari, Lanjut Sesuai Kebutuhan
            </h2>
            <p className="text-base text-slate-600 font-sans">
              Transparan, tanpa biaya tersembunyi. Data Anda tetap tersimpan
              aman seumur hidup.
            </p>
          </RevealOnScroll>

          <div className="mt-14 grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch text-left">
            <RevealOnScroll delay={100} className="h-full">
              <SpotlightCard
                spotlightColor="rgba(37, 99, 235, 0.10)"
                className="h-full rounded-[32px] border border-slate-200/90 bg-white p-8 flex flex-col justify-between shadow-sm transition-all hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 font-century">
                      Coba Gratis
                    </span>
                    <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-bold whitespace-nowrap">
                      30 Hari Penuh
                    </span>
                  </div>
                  <h3 className="text-2xl font-black font-century text-slate-900 mt-2">
                    Guru Starter (Trial)
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 font-sans">
                    Untuk guru mandiri yang ingin mencoba kecanggihan aplikasi
                    di kelasnya.
                  </p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-black font-century text-slate-900">
                      Rp 0
                    </span>
                    <span className="text-sm text-slate-600 font-medium">
                      / 30 hari pertama
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 text-base text-slate-700 font-sans">
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-emerald-600 flex-shrink-0 mt-1" />
                      <span>Akses Penuh Seluruh Fitur Mengajar 30 Hari</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-emerald-600 flex-shrink-0 mt-1" />
                      <span>Impor Siswa Massal dari Excel &amp; Jadwal Anti-Bentrok</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-emerald-600 flex-shrink-0 mt-1" />
                      <span>Presensi &amp; Jurnal Harian + Rekap WhatsApp</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-emerald-600 flex-shrink-0 mt-1" />
                      <span>Data Tersimpan Aman Seumur Hidup</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    href="/daftar?paket=trial"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-slate-900 hover:bg-black text-white py-3.5 text-sm font-bold shadow-sm transition-all font-century whitespace-nowrap"
                  >
                    <span>Daftar Coba Gratis Sekarang</span>
                  </Link>
                </div>
              </SpotlightCard>
            </RevealOnScroll>

            <RevealOnScroll delay={200} className="h-full">
              <SpotlightCard
                spotlightColor="rgba(37, 99, 235, 0.16)"
                className="h-full rounded-[32px] border-2 border-blue-600 bg-white p-8 flex flex-col justify-between shadow-xl relative lg:scale-[1.03] transition-all hover:shadow-2xl"
              >
                <div>
                  <div className="mb-3 inline-flex items-center px-3 py-1 rounded-full bg-blue-600 text-white text-[10.5px] font-extrabold tracking-wide shadow-xs whitespace-nowrap font-century">
                    PILIHAN PALING POPULER
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-blue-600 font-century">
                      Mandiri Pendidik
                    </span>
                    <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-xs font-bold whitespace-nowrap">
                      Paling Terjangkau
                    </span>
                  </div>
                  <h3 className="text-2xl font-black font-century text-slate-900 mt-2">
                    Paket Guru Pro
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 font-sans">
                    Setara segelas kopi sebulan, seluruh administrasi mengajar
                    rapi otomatis dari HP maupun laptop.
                  </p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-black font-century text-blue-600">
                      Rp 20.000
                    </span>
                    <span className="text-sm text-slate-600 font-medium">
                      / bulan (setara segelas kopi)
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 text-base text-slate-700 font-sans">
                    <li className="flex items-start gap-2.5 font-bold text-blue-600">
                      <Check className="size-4 flex-shrink-0 mt-1" />
                      <span>Kelas &amp; Jumlah Siswa Tanpa Batas + Impor Excel</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-blue-600 flex-shrink-0 mt-1" />
                      <span>Jadwal Mengajar Anti-Bentrok &amp; Pengingat Sesi</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-blue-600 flex-shrink-0 mt-1" />
                      <span>Presensi &amp; Jurnal 15 Detik + Rekap WhatsApp</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-blue-600 flex-shrink-0 mt-1" />
                      <span>Materi, Tugas, Buku Nilai &amp; Ekspor Leger CSV</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-blue-600 flex-shrink-0 mt-1" />
                      <span>CBT Ujian Online &amp; Bank Soal Tanpa Batas</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    href="/daftar?paket=pro"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white py-3.5 text-sm font-bold shadow-md shadow-blue-500/25 transition-all font-century whitespace-nowrap"
                  >
                    <span>Mulai dengan Guru Pro</span>
                  </Link>
                </div>
              </SpotlightCard>
            </RevealOnScroll>

            <RevealOnScroll delay={300} className="h-full">
              <SpotlightCard
                spotlightColor="rgba(99, 102, 241, 0.16)"
                className="h-full rounded-[32px] border border-indigo-200 bg-white p-8 flex flex-col justify-between shadow-lg relative overflow-hidden transition-all hover:shadow-xl"
              >
                <div className="absolute top-0 right-0 bg-gradient-to-l from-indigo-500 to-blue-600 text-white text-[10px] font-bold px-4 py-1 rounded-bl-xl uppercase tracking-wider font-century">
                  Institusi Sekolah
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 font-century">
                      Paket Institusi
                    </span>
                    <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold font-century whitespace-nowrap">
                      Multi-Guru & Siswa
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold font-century text-slate-900 mt-2">
                    Lisensi Sekolah Terpadu
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 font-sans">
                    Solusi penuh satu sekolah untuk Kepsek, Waka, TU, seluruh
                    Guru, dan Orang Tua.
                  </p>

                  <div className="mt-6 flex flex-col gap-0.5">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl sm:text-4xl font-black text-indigo-600 font-century">
                        Akses Sekolah
                      </span>
                      <span className="text-sm text-slate-600 font-medium font-century">
                        / tahun
                      </span>
                    </div>
                    <span className="text-xs text-slate-500 font-sans">
                      Tersedia untuk jenjang SD, SMP, SMA/SMK, hingga Yayasan
                      Terpadu
                    </span>
                  </div>

                  <ul className="mt-6 space-y-3 text-base text-slate-700 font-sans">
                    <li className="flex items-start gap-2.5 font-bold text-indigo-600">
                      <Zap className="size-4 flex-shrink-0 mt-1" />
                      <span>Semua Guru Otomatis Jadi PRO Tanpa Bayar Mandiri</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-indigo-600 flex-shrink-0 mt-1" />
                      <span>LMS Modul Ajar & CBT Ujian Massal Ribuan Siswa</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-indigo-600 flex-shrink-0 mt-1" />
                      <span>
                        Jadwal Pelajaran Otomatis Anti-Bentrok & Jurnal KBM
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-indigo-600 flex-shrink-0 mt-1" />
                      <span>
                        Rekap Terpadu: Ekspor Excel Leger, Rapor Kurikulum, &
                        Arsip Digital
                      </span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <Check className="size-4 text-indigo-600 flex-shrink-0 mt-1" />
                      <span>
                        Dedicated Pendampingan & Pelatihan Guru Sampai Tuntas
                      </span>
                    </li>
                  </ul>
                </div>

                <div className="mt-8">
                  <a
                    href="https://wa.me/6289674080660?text=Halo%20Tim%20Ruang%20Pintar,%20sekolah%20kami%20tertarik%20konsultasi%20Lisensi%20Sekolah%20Terpadu%20untuk%20seluruh%20guru%20dan%20siswa."
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white py-3.5 text-sm font-bold shadow-md shadow-indigo-600/20 transition-all font-century whitespace-nowrap"
                  >
                    <MessageCircle className="size-4" />
                    <span>Konsultasi Lisensi Sekolah</span>
                  </a>
                </div>
              </SpotlightCard>
            </RevealOnScroll>
          </div>
        </div>
      </section>

      {/* 9. ROYAL BLUE FOOTER */}
      <footer className="bg-[#0D55E0] text-white pt-16 pb-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/15 text-left">
            <div className="md:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <Image
                  src="/brand/ruang-pintar-mark.png"
                  alt="Logo Ruang Pintar"
                  width={36}
                  height={36}
                  className="size-9 object-contain"
                />
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-black font-century text-white tracking-tight">
                    Ruang Pintar
                  </span>
                  <span className="text-amber-300 font-black text-2xl">.</span>
                </div>
              </div>
              <p className="text-sm text-blue-100 leading-relaxed max-w-sm font-sans">
                School Digital Operating Platform modern yang menyederhanakan
                absensi foto AI, buku nilai Kurikulum Merdeka, dan tata kelola
                sekolah.
              </p>
              <div className="pt-2 text-xs text-blue-200">
                <span>Didesain dengan Academic Glass UI & Standar Nasional.</span>
              </div>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h5 className="text-xs font-extrabold uppercase tracking-wider text-blue-200 font-century">
                Fitur Utama
              </h5>
              <ul className="space-y-2 text-sm text-white/85">
                <li>
                  <a href="#fitur" className="hover:text-white transition-colors">
                    Vision AI Scan
                  </a>
                </li>
                <li>
                  <a href="#fitur" className="hover:text-white transition-colors">
                    Presensi HP 15 Detik
                  </a>
                </li>
                <li>
                  <a href="#fitur" className="hover:text-white transition-colors">
                    Buku Nilai (Leger)
                  </a>
                </li>
                <li>
                  <a href="#fitur" className="hover:text-white transition-colors">
                    CBT Ujian Anti-Curang
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h5 className="text-xs font-extrabold uppercase tracking-wider text-blue-200 font-century">
                Sumber Daya
              </h5>
              <ul className="space-y-2 text-sm text-white/85">
                <li>
                  <a href="#fitur" className="hover:text-white transition-colors">
                    Panduan Kilat Guru
                  </a>
                </li>
                <li>
                  <a
                    href="#ekosistem"
                    className="hover:text-white transition-colors"
                  >
                    Template WhatsApp
                  </a>
                </li>
                <li>
                  <a href="#biaya" className="hover:text-white transition-colors">
                    Paket Sekolah
                  </a>
                </li>
                <li>
                  <a href="#faq" className="hover:text-white transition-colors">
                    Tanya Jawab (FAQ)
                  </a>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h5 className="text-xs font-extrabold uppercase tracking-wider text-blue-200 font-century">
                Bantuan & Legal
              </h5>
              <ul className="space-y-2 text-sm text-white/85">
                <li>
                  <Link
                    href="/masuk"
                    className="hover:text-white transition-colors"
                  >
                    Masuk
                  </Link>
                </li>
                <li>
                  <Link
                    href="/daftar?paket=trial"
                    className="hover:text-white transition-colors"
                  >
                    Daftar Coba Gratis
                  </Link>
                </li>
                <li>
                  <span className="text-white/70">Kurikulum Merdeka</span>
                </li>
                <li>
                  <span className="text-white/70">Privasi & Keamanan</span>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2 space-y-3">
              <h5 className="text-xs font-extrabold uppercase tracking-wider text-blue-200 font-century">
                Kontak Resmi
              </h5>
              <p className="text-sm text-white/85">halo@ruangpintar.id</p>
              <a
                href="https://wa.me/6289674080660"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-white bg-white/15 hover:bg-white/25 px-3 py-1.5 rounded-full transition-colors whitespace-nowrap"
              >
                <MessageCircle className="size-3.5" />
                <span>WhatsApp B2B</span>
              </a>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-blue-200">
            <p>&copy; 2026 Ruang Pintar. All rights reserved.</p>
            <p>Dibuat dengan dedikasi untuk kemajuan pendidikan Indonesia.</p>
          </div>
        </div>
      </footer>

      {showScrollTop && (
        <button
          type="button"
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 z-40 p-3 rounded-full bg-white/95 text-slate-800 shadow-[0_8px_30px_rgba(15,23,42,0.15)] hover:shadow-2xl border border-slate-200/80 transition-all duration-300 hover:scale-110 active:scale-95 cursor-pointer animate-fade-up group"
          aria-label="Kembali ke atas halaman"
          title="Kembali ke atas"
        >
          <ArrowUp className="size-5 transition-transform duration-300 group-hover:-translate-y-0.5" />
        </button>
      )}
    </div>
  );
}
