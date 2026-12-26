"use client";

import * as React from "react";
import Link from "next/link";
import { Bell, Check, HelpCircle, X } from "lucide-react";
import type { ShellUser } from "@/components/shell/navigation";
import type { TeacherDashboardMetrics, ClassSummaryRow } from "@/lib/teacher/classes";
import {
  formatJamKeLabel,
  type EnrichedScheduleBlock,
  type TimelineSummary,
} from "@/lib/teacher/schedules";
import {
  computeAttendanceRate,
  type AttendanceDashboardSummary,
} from "@/lib/teacher/attendance";
import {
  TeacherMenuIcon,
  type TeacherMenuIconKey,
} from "./cockpit/teacher-menu-icons";
import {
  isIosSafariDevice,
  isRunningStandalonePwa,
} from "@/components/pwa/pwa-register";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";

export interface MobileTeacherCockpitProps {
  user: ShellUser;
  classes: ClassSummaryRow[];
  timelineSummary: TimelineSummary;
  attendanceSummary: AttendanceDashboardSummary;
  metrics: TeacherDashboardMetrics;
}

const MENU_SHORTCUTS: Array<{
  id: string;
  tourId?: string;
  label: string;
  href: string;
  icon: TeacherMenuIconKey;
}> = [
  {
    id: "presensi",
    tourId: "rp-tour-tile-presensi",
    label: "Presensi",
    href: "/presensi-kelas?quick=1",
    icon: "presensi",
  },
  {
    id: "kelas",
    tourId: "rp-tour-tile-kelas",
    label: "Kelas",
    href: "/kelas-saya",
    icon: "kelas",
  },
  { id: "nilai", label: "Nilai", href: "/penilaian", icon: "nilai" },
  { id: "materi", label: "Materi", href: "/materi", icon: "materi" },
  { id: "jadwal", label: "Jadwal", href: "/jadwal-saya", icon: "jadwal" },
  { id: "tugas", label: "Tugas", href: "/sesi-pembelajaran", icon: "tugas" },
  { id: "ujian", label: "Ujian", href: "/cbt-ujian", icon: "ujian" },
  {
    id: "rekap",
    tourId: "rp-tour-tile-rekap",
    label: "Rekap",
    href: "/presensi-kelas?tab=REKAP",
    icon: "rekap",
  },
];

function getGreetingPrefix(hour: number): string {
  if (hour < 11) return "Selamat Pagi";
  if (hour < 15) return "Selamat Siang";
  if (hour < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "GR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function MobileTeacherCockpit({
  user,
  classes,
  timelineSummary,
  attendanceSummary,
  metrics,
}: MobileTeacherCockpitProps) {
  const toast = useWorkspaceToast();
  const menuCardRef = React.useRef<HTMLDivElement | null>(null);
  const spotlightRef = React.useRef<HTMLDivElement | null>(null);
  const ringArcRef = React.useRef<SVGCircleElement | null>(null);
  const ringPctRef = React.useRef<HTMLSpanElement | null>(null);

  const [showInstallBanner, setShowInstallBanner] = React.useState(false);
  const [iosGuideOpen, setIosGuideOpen] = React.useState(false);

  const heroBlock: EnrichedScheduleBlock | null =
    timelineSummary.activeHeroBlock ?? timelineSummary.nextBlock ?? null;
  const fallbackClass = classes[0] ?? null;

  const targetReadinessPct = (() => {
    if (attendanceSummary.hasSessionsToday && attendanceSummary.totalSessionsToday > 0) {
      return Math.min(
        100,
        Math.round(
          (attendanceSummary.completedSessionsToday /
            attendanceSummary.totalSessionsToday) *
            100
        )
      );
    }
    if (classes.length === 0) return 0;
    return attendanceSummary.completedJournalsCount > 0 ? 100 : 88;
  })();

  const todayRate = computeAttendanceRate(attendanceSummary.todayPresensiItems);
  const todayKehadiranDisplay = todayRate !== null ? `${todayRate}%` : "—";

  // Smooth initial 0% -> targetPct% drawing animation for the white ring
  React.useEffect(() => {
    const arc = ringArcRef.current;
    const pctEl = ringPctRef.current;
    if (!arc || !pctEl) return;

    const circumference = 144.51;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;

    if (reduced) {
      arc.style.strokeDashoffset = (
        circumference *
        (1 - targetReadinessPct / 100)
      ).toFixed(2);
      pctEl.textContent = `${targetReadinessPct}%`;
      return;
    }

    let rafId = 0;
    const startTime = performance.now();
    const duration = 900;

    const tick = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const val = Math.round(eased * targetReadinessPct);
      arc.style.strokeDashoffset = (
        circumference *
        (1 - (eased * targetReadinessPct) / 100)
      ).toFixed(2);
      pctEl.textContent = `${val}%`;
      if (t < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [targetReadinessPct]);

  // Cursor proximity effect on Menu Mengajar icons (fine pointers)
  React.useEffect(() => {
    const card = menuCardRef.current;
    if (!card || typeof window === "undefined") return;

    const canHover = window.matchMedia?.("(hover: hover) and (pointer: fine)")?.matches;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;
    if (!canHover || reduced) return;

    const iconNodes = Array.from(
      card.querySelectorAll<HTMLElement>("[data-menu-icon]")
    );
    let rafId = 0;
    let lastX = 0;
    let lastY = 0;

    const update = () => {
      rafId = 0;
      const rect = card.getBoundingClientRect();
      if (spotlightRef.current) {
        spotlightRef.current.style.setProperty("--mx", `${lastX - rect.left}px`);
        spotlightRef.current.style.setProperty("--my", `${lastY - rect.top}px`);
        spotlightRef.current.style.opacity = "1";
      }

      const radius = 120;
      for (const icon of iconNodes) {
        const r = icon.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = lastX - cx;
        const dy = lastY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < radius) {
          const strength = 1 - dist / radius;
          const eased = strength * strength;
          const scale = 1 + eased * 0.22;
          const liftY = -eased * 5;
          const pullX = (dx / radius) * 3.5 * strength;
          icon.style.transform = `translate3d(${pullX.toFixed(1)}px, ${liftY.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
        } else {
          icon.style.transform = "translate3d(0, 0, 0) scale(1)";
        }
      }
    };

    const onMove = (e: MouseEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafId) rafId = window.requestAnimationFrame(update);
    };

    const onLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (spotlightRef.current) spotlightRef.current.style.opacity = "0";
      for (const icon of iconNodes) {
        icon.style.transform = "translate3d(0, 0, 0) scale(1)";
      }
    };

    card.addEventListener("mousemove", onMove);
    card.addEventListener("mouseleave", onLeave);
    return () => {
      card.removeEventListener("mousemove", onMove);
      card.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  // PWA install prompt listener
  React.useEffect(() => {
    const checkAvailability = () => {
      if (isRunningStandalonePwa()) return;
      try {
        if (window.sessionStorage.getItem("rp_pwa_banner_dismissed") === "1") return;
      } catch {
        // Ignore
      }
      if (window.__rpDeferredInstallPrompt || isIosSafariDevice()) {
        setShowInstallBanner(true);
      }
    };

    const timer = window.setTimeout(checkAvailability, 200);
    const onAvailable = () => {
      if (!isRunningStandalonePwa()) setShowInstallBanner(true);
    };
    const onInstalled = () => setShowInstallBanner(false);

    window.addEventListener("rp:pwa-install-available", onAvailable);
    window.addEventListener("rp:pwa-installed", onInstalled);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("rp:pwa-install-available", onAvailable);
      window.removeEventListener("rp:pwa-installed", onInstalled);
    };
  }, []);

  const handleInstallClick = async () => {
    const promptEv = window.__rpDeferredInstallPrompt;
    if (promptEv) {
      await promptEv.prompt();
      const choice = await promptEv.userChoice;
      if (choice.outcome === "accepted") {
        setShowInstallBanner(false);
        toast.success("Ruang Pintar dipasang!", "Ikon aplikasi siap dibuka dari layar utama HP.");
      }
      window.__rpDeferredInstallPrompt = null;
      return;
    }

    if (isIosSafariDevice()) {
      setIosGuideOpen(true);
      return;
    }

    toast.info("Buka menu browser lalu pilih 'Tambahkan ke Layar Utama' untuk memasang aplikasi.");
  };

  const now = new Date();
  const dateWeekday = new Intl.DateTimeFormat("id-ID", { weekday: "long" }).format(now);
  const dateDayNum = now.getDate();
  const dateMonth = new Intl.DateTimeFormat("id-ID", { month: "long" }).format(now);
  const dateYearNum = now.getFullYear();
  const firstName = user.nama_lengkap.trim().split(/\s+/)[0] || "Guru";
  const greetingText = `${getGreetingPrefix(now.getHours())}, ${firstName}`;
  const initials = getInitials(user.nama_lengkap);
  const hasUnreadBell = metrics.totalTugasPerluDiperiksa > 0;

  const presensiHref = heroBlock
    ? `/presensi-kelas?classId=${encodeURIComponent(heroBlock.class_id)}&quick=1`
    : fallbackClass
      ? `/presensi-kelas?classId=${encodeURIComponent(fallbackClass.id)}&quick=1`
      : "/presensi-kelas?quick=1";

  const journalHref = heroBlock
    ? `/kelas-saya/${encodeURIComponent(heroBlock.class_id)}`
    : fallbackClass
      ? `/kelas-saya/${encodeURIComponent(fallbackClass.id)}`
      : "/kelas-saya";

  return (
    <div className="md:hidden space-y-4 pb-6">
      {/* Native Home Header (2-row layout: full date + actions on top, full-width greeting below) */}
      <div className="space-y-1 pt-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            {dateWeekday}, <span className="num">{dateDayNum}</span> {dateMonth}{" "}
            <span className="num">{dateYearNum}</span>
          </p>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent("rp:start-teacher-tour"))}
              title="Putar Panduan Pemula"
              className="h-8 px-2.5 rounded-lg bg-white/55 dark:bg-slate-800/70 backdrop-blur-md text-xs font-semibold text-[#2563EB] dark:text-blue-400 flex items-center gap-1 cursor-pointer hover:bg-white/80 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5 shrink-0" />
              <span>Panduan</span>
            </button>

            <Link
              href={hasUnreadBell ? "/penilaian" : "/pengumuman"}
              aria-label={
                hasUnreadBell
                  ? `${metrics.totalTugasPerluDiperiksa} tugas menunggu penilaian`
                  : "Pesan & Pengumuman"
              }
              className="w-8 h-8 rounded-full text-slate-600 dark:text-slate-300 hover:bg-white/50 dark:hover:bg-slate-800 flex items-center justify-center relative transition-colors"
            >
              <Bell className="w-[18px] h-[18px]" strokeWidth={1.9} />
              {hasUnreadBell && (
                <span className="w-2 h-2 rounded-full bg-[#2563EB] absolute top-1.5 right-1.5" />
              )}
            </Link>

            <Link
              href="/profil"
              aria-label="Buka Profil Akun"
              className="w-8.5 h-8.5 rounded-full bg-[#2563EB] text-white text-xs font-bold flex items-center justify-center ring-2 ring-blue-500/20"
            >
              {initials}
            </Link>
          </div>
        </div>

        <h1 className="font-display text-[21px] sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
          {greetingText}
        </h1>
      </div>

      {/* Hero Focused Active Class Card (Atmospheric Blue-to-White Glow) */}
      <div
        id="rp-tour-hero"
        className="rp-hero-gradient rounded-xl p-4 space-y-3.5 text-white transition-all relative overflow-hidden"
      >
        <div className="flex items-start justify-between gap-3 relative z-10">
          <div className="space-y-1.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-white/20 text-white border border-white/30 backdrop-blur-sm text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_6px_rgba(255,255,255,0.9)]" />
              {heroBlock
                ? heroBlock.status === "BERLANGSUNG"
                  ? `Kelas Berlangsung • ${formatJamKeLabel(heroBlock.jam_ke_mulai, heroBlock.jam_ke_selesai)}`
                  : `Jadwal Berikutnya • ${formatJamKeLabel(heroBlock.jam_ke_mulai, heroBlock.jam_ke_selesai)}`
                : fallbackClass
                  ? "Siap Mengajar Hari Ini"
                  : "Ruang Mengajar Baru"}
            </div>

            <h2 className="font-display text-base font-bold text-white leading-snug">
              {heroBlock
                ? `${heroBlock.nama_kelas} — ${heroBlock.mata_pelajaran}`
                : fallbackClass
                  ? `${fallbackClass.nama_kelas} — ${fallbackClass.mata_pelajaran}`
                  : "Buat Kelas Pertama Anda"}
            </h2>

            <p className="num text-xs text-white/90">
              {heroBlock
                ? `${heroBlock.jam_mulai} – ${heroBlock.jam_selesai} WIB • ${metrics.totalSiswaBinaan} Siswa`
                : fallbackClass
                  ? `${metrics.totalRombel} Kelas Aktif • ${metrics.totalSiswaBinaan} Siswa Terdaftar`
                  : "Tambahkan kelas & tempel daftar nama siswa dari WhatsApp"}
            </p>
          </div>

          {/* Animated White Circular Progress Ring */}
          <div
            className="shrink-0 flex flex-col items-center"
            style={{ filter: "drop-shadow(0 0 10px rgba(255,255,255,0.32))" }}
          >
            <div className="relative w-14 h-14 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 56 56">
                <circle
                  cx="28"
                  cy="28"
                  r="23"
                  fill="none"
                  stroke="rgba(255,255,255,0.28)"
                  strokeWidth="5"
                />
                <circle
                  ref={ringArcRef}
                  cx="28"
                  cy="28"
                  r="23"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="144.51"
                  strokeDashoffset="144.51"
                />
              </svg>
              <span
                ref={ringPctRef}
                className="absolute text-xs font-bold num text-white"
              >
                0%
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 pt-0.5 relative z-10">
          <Link
            href={classes.length > 0 ? presensiHref : "/kelas-saya"}
            className="col-span-2 h-10 rounded-lg bg-white/95 hover:bg-white text-[#1D57B5] text-xs font-bold flex items-center justify-center gap-2 shadow-[0_6px_16px_rgba(15,23,42,0.14)] transition-colors"
          >
            <Check className="w-4 h-4 shrink-0" strokeWidth={2.5} />
            <span>{classes.length > 0 ? "Mulai Presensi" : "Buat Kelas Sekarang"}</span>
          </Link>
          <Link
            href={journalHref}
            className="h-10 rounded-lg bg-white/20 hover:bg-white/30 text-white border border-white/30 backdrop-blur-sm text-xs font-semibold flex items-center justify-center transition-colors"
          >
            {classes.length > 0 ? "Ruang Kelas" : "Materi"}
          </Link>
        </div>
      </div>

      {/* 3-Column Summary Strip (Crisp Icons + JetBrains Mono Numbers) */}
      <div className="grid grid-cols-3 gap-2.5">
        <div className="rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-3">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Kehadiran</p>
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="9" fill="#D1FAE5" stroke="#059669" strokeWidth="1.6" />
              <path d="M8.5 12.2l2.3 2.3 4.8-4.8" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <p className="text-xl font-bold num text-emerald-600 dark:text-emerald-400 mt-1">
            {todayKehadiranDisplay}
          </p>
        </div>

        <div className="rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-3">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Perlu Nilai</p>
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="5" y="4" width="14" height="16" rx="2.5" fill="var(--rp-icon-tint, #DBEAFE)" stroke="var(--rp-icon-accent, #2563EB)" strokeWidth="1.6" />
              <path d="M9 9h6M9 13h4" stroke="var(--rp-icon-accent, #2563EB)" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-xl font-bold num text-slate-900 dark:text-white mt-1">
            {metrics.totalTugasPerluDiperiksa}
          </p>
        </div>

        <div className="rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-3">
          <div className="flex items-center justify-between gap-1">
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">Kelas Aktif</p>
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="11.5" rx="2" fill="var(--rp-icon-tint, #DBEAFE)" stroke="var(--rp-icon-ink, #1E293B)" strokeWidth="1.6" />
              <path d="M8 20h8M12 16.5V20" stroke="var(--rp-icon-accent, #2563EB)" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </div>
          <p className="text-xl font-bold num text-slate-900 dark:text-white mt-1">
            {metrics.totalRombel}
          </p>
        </div>
      </div>

      {/* 4x2 Core Teacher App Grid (Bespoke Duotone SVG Icons, No Rainbow Sticker Boxes) */}
      <div
        ref={menuCardRef}
        id="rp-tour-menu"
        className="rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-4 space-y-3.5 relative transition-all"
      >
        <div
          ref={spotlightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-xl opacity-0 transition-opacity duration-300"
          style={{
            background:
              "radial-gradient(200px circle at var(--mx, 50%) var(--my, 50%), rgba(37, 99, 235, 0.10), transparent 72%)",
          }}
        />
        <div className="relative flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Menu Mengajar
          </h2>
          <span className="num text-xs font-medium text-slate-500 dark:text-slate-400">
            8 Fitur Utama
          </span>
        </div>

        <div className="relative grid grid-cols-4 gap-y-4 gap-x-2 text-center">
          {MENU_SHORTCUTS.map((item) => (
            <Link
              key={item.id}
              id={item.tourId}
              href={item.href}
              className="flex flex-col items-center gap-1.5 py-1.5 rounded-lg cursor-pointer group"
            >
              <span
                data-menu-icon="true"
                className="transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] group-active:scale-95"
              >
                <TeacherMenuIcon name={item.icon} />
              </span>
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300 group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors">
                {item.label}
              </span>
            </Link>
          ))}
        </div>
      </div>

      {/* Today's Schedule Card */}
      <div className="rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-700/70 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Jadwal Hari Ini
          </h2>
          <Link href="/jadwal-saya" className="text-xs font-semibold text-[#2563EB] dark:text-blue-400">
            Lihat Semua
          </Link>
        </div>

        {timelineSummary.todayBlocks.length === 0 ? (
          <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
            {timelineSummary.nextBlock
              ? `Tidak ada sesi hari ini. Jadwal berikutnya: ${timelineSummary.nextBlock.nama_kelas} (${timelineSummary.nextBlock.jam_mulai} WIB).`
              : "Belum ada jadwal mengajar hari ini. Atur jadwal di menu Jadwal."}
          </p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {timelineSummary.todayBlocks.slice(0, 4).map((block) => {
              const isLive = block.status === "BERLANGSUNG";
              const isDone = block.status === "SELESAI";
              return (
                <Link
                  key={block.id}
                  href={`/presensi-kelas?classId=${encodeURIComponent(block.class_id)}&quick=1`}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-1 h-9 rounded-full shrink-0 ${
                        isLive
                          ? "bg-[#2563EB]"
                          : isDone
                            ? "bg-emerald-500"
                            : "bg-slate-300 dark:bg-slate-700"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {block.nama_kelas} — {block.mata_pelajaran}
                      </p>
                      <p className="num text-xs text-slate-500 dark:text-slate-400">
                        {formatJamKeLabel(block.jam_ke_mulai, block.jam_ke_selesai)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`text-xs font-semibold num ${
                        isLive
                          ? "text-[#2563EB] dark:text-blue-400"
                          : "text-slate-700 dark:text-slate-300"
                      }`}
                    >
                      {block.jam_mulai}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {isLive ? "Aktif" : isDone ? "Selesai" : "Berikutnya"}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Dismissible Native PWA Install Banner */}
      {showInstallBanner && (
        <div className="rounded-xl bg-white/85 dark:bg-[#131C31] border border-white/90 dark:border-slate-800 p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#2563EB] text-white font-bold text-sm flex items-center justify-center shrink-0">
              RP
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Pasang Aplikasi di Layar Utama
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Buka 1 ketuk tanpa bar browser
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleInstallClick}
              className="h-8 px-3 rounded-lg rp-pill-active text-white text-xs font-semibold cursor-pointer"
            >
              Pasang
            </button>
            <button
              type="button"
              aria-label="Tutup banner pasang aplikasi"
              onClick={() => {
                try {
                  window.sessionStorage.setItem("rp_pwa_banner_dismissed", "1");
                } catch {
                  // Ignore
                }
                setShowInstallBanner(false);
              }}
              className="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* iOS Safari Add-to-Home-Screen Mini Guide Sheet */}
      {iosGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-[2px] flex items-end justify-center p-3"
          onClick={() => setIosGuideOpen(false)}
        >
          <div
            className="w-full max-w-[400px] rounded-2xl bg-white dark:bg-[#131C31] text-slate-900 dark:text-white p-4 space-y-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-base font-bold">
              Pasang Ruang Pintar di iPhone / iPad
            </h3>
            <ol className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5 list-decimal pl-4">
              <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bilah bawah Safari.</li>
              <li>Pilih menu <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.</li>
              <li>Ketuk <strong>Tambah</strong>, dan ikon Ruang Pintar langsung siap dibuka.</li>
            </ol>
            <button
              type="button"
              onClick={() => setIosGuideOpen(false)}
              className="w-full h-10 rounded-lg rp-pill-active text-white text-xs font-semibold cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
