import * as React from "react";

export type TeacherMenuIconKey =
  | "presensi"
  | "kelas"
  | "nilai"
  | "materi"
  | "jadwal"
  | "tugas"
  | "ujian"
  | "rekap";

const INK = "var(--rp-icon-ink, #1E293B)";
const ACCENT = "var(--rp-icon-accent, #2563EB)";
const TINT = "var(--rp-icon-tint, #DBEAFE)";

/**
 * Bespoke duotone SVG illustrations for the 8 core teacher shortcuts (no colorful card boxes).
 */
export function TeacherMenuIcon({
  name,
  className = "w-9 h-9",
}: {
  name: TeacherMenuIconKey;
  className?: string;
}) {
  switch (name) {
    case "presensi":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="7" y="6" width="22" height="25" rx="4" fill={TINT} stroke={INK} strokeWidth="1.7" />
          <rect x="13" y="4" width="10" height="4" rx="1.5" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
          <path d="M12.5 19l3.2 3.2 7.3-7.3" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M12.5 26h11" stroke={INK} strokeWidth="1.5" strokeLinecap="round" opacity="0.5" />
        </svg>
      );
    case "kelas":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="5" y="7" width="26" height="17" rx="3" fill={TINT} stroke={INK} strokeWidth="1.7" />
          <path d="M10 13.5h9M10 17.5h6" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
          <circle cx="25" cy="15.5" r="2.5" fill={ACCENT} />
          <path d="M11 29l4-5m10 5l-4-5M9 29h18" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
    case "nilai":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M8 6.5A2.5 2.5 0 0110.5 4h11L28 10.5V29.5A2.5 2.5 0 0125.5 32h-15A2.5 2.5 0 018 29.5V6.5z"
            fill={TINT}
            stroke={INK}
            strokeWidth="1.7"
          />
          <path d="M21 4v6.5h7" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M13 24v-4m5 4v-7m5 7v-5.5" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "materi":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M6 9.5C6 8.1 7.1 7 8.5 7H17v21H8.5A2.5 2.5 0 006 30V9.5z"
            fill={TINT}
            stroke={INK}
            strokeWidth="1.7"
          />
          <path
            d="M30 9.5C30 8.1 28.9 7 27.5 7H19v21h8.5A2.5 2.5 0 0130 30V9.5z"
            fill="#FFFFFF"
            fillOpacity="0.18"
            stroke={INK}
            strokeWidth="1.7"
          />
          <path d="M22.5 7v9l2-1.6 2 1.6V7" fill={ACCENT} stroke={ACCENT} strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M9.5 13h4.5M9.5 17.5h4.5" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "jadwal":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="6" y="8" width="24" height="22" rx="4" fill={TINT} stroke={INK} strokeWidth="1.7" />
          <path d="M6 14h24" stroke={INK} strokeWidth="1.7" />
          <path d="M12.5 5.5v4.5M23.5 5.5v4.5" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
          <rect x="11" y="18" width="5" height="4.5" rx="1" fill={ACCENT} />
          <circle cx="22.5" cy="20.2" r="1.5" fill={INK} opacity="0.55" />
          <circle cx="13.5" cy="25.5" r="1.5" fill={INK} opacity="0.55" />
          <circle cx="22.5" cy="25.5" r="1.5" fill={INK} opacity="0.55" />
        </svg>
      );
    case "tugas":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="7" y="6" width="18" height="24" rx="3.5" fill={TINT} stroke={INK} strokeWidth="1.7" />
          <path d="M11.5 13h9M11.5 18h6" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
          <path
            d="M21 26.5l8.2-8.2a1.8 1.8 0 012.5 2.5L23.5 29l-3.4.9.9-3.4z"
            fill={ACCENT}
            stroke={INK}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "ujian":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <rect x="5" y="7" width="26" height="18" rx="3.5" fill={TINT} stroke={INK} strokeWidth="1.7" />
          <path d="M13 29h10M18 25v4" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="13" cy="14" r="2" fill={ACCENT} />
          <path d="M17.5 14h8" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="13" cy="19.5" r="2" stroke={INK} strokeWidth="1.4" />
          <path d="M17.5 19.5h6" stroke={INK} strokeWidth="1.7" strokeLinecap="round" opacity="0.6" />
        </svg>
      );
    case "rekap":
      return (
        <svg className={className} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          <path
            d="M6 10.5A4.5 4.5 0 0110.5 6h15A4.5 4.5 0 0130 10.5v10A4.5 4.5 0 0125.5 25H14l-5.5 4.5V25H10.5A4.5 4.5 0 016 20.5v-10z"
            fill={TINT}
            stroke={INK}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M12 13.5h12M12 18h7.5" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
  }
}
