"use client";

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

/**
 * Dimensional faux-3D layered vector SVG icons for the 8 core teacher shortcuts.
 * Uses unique per-instance gradient IDs, extruded depth edges, specular rims,
 * and soft ground shadows with zero colorful sticker card boxes behind them.
 */
export function TeacherMenuIcon({
  name,
  className = "w-11 h-11",
}: {
  name: TeacherMenuIconKey;
  className?: string;
}) {
  const uid = React.useId().replace(/:/g, "");

  switch (name) {
    case "presensi":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-board`} x1="8" y1="6" x2="34" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E40AF" />
            </linearGradient>
            <linearGradient id={`${uid}-paper`} x1="14" y1="12" x2="30" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id={`${uid}-clip`} x1="17" y1="5" x2="29" y2="13" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id={`${uid}-badge`} x1="27" y1="23" x2="42" y2="39" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="45%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <ellipse cx="23" cy="43.5" rx="13" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* 3D extruded board back/bottom */}
          <rect x="9" y="10" width="27" height="32" rx="6" fill="#172554" />
          {/* Main cobalt board */}
          <rect x="8" y="8" width="27" height="32" rx="6" fill={`url(#${uid}-board)`} />
          <rect x="8.6" y="8.6" width="25.8" height="30.8" rx="5.4" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
          {/* Stacked white paper */}
          <rect x="12.5" y="13" width="18" height="23" rx="3" fill="#93C5FD" opacity="0.45" />
          <rect x="11.5" y="12" width="18.5" height="23" rx="3" fill={`url(#${uid}-paper)`} />
          {/* Paper checklist lines */}
          <rect x="15" y="18" width="11" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.55" />
          <rect x="15" y="23" width="8.5" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.45" />
          <rect x="15" y="28" width="10" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.45" />
          {/* 3D metallic clip */}
          <rect x="16" y="6.5" width="11" height="5" rx="2.5" fill="#475569" />
          <rect x="15.5" y="5" width="11.5" height="5.2" rx="2.6" fill={`url(#${uid}-clip)`} />
          <circle cx="21.2" cy="7.6" r="1.2" fill="#2563EB" />
          {/* Floating 3D emerald check sphere */}
          <circle cx="35.5" cy="32.5" r="8.5" fill="#064E3B" opacity="0.35" />
          <circle cx="34.5" cy="31" r="8.5" fill={`url(#${uid}-badge)`} />
          <circle cx="34.5" cy="31" r="7.9" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
          <path d="M30.8 31.2l2.5 2.5 5-5.2" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "kelas":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-frame`} x1="6" y1="8" x2="40" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id={`${uid}-screen`} x1="10" y1="11" x2="36" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <linearGradient id={`${uid}-gold`} x1="30" y1="14" x2="41" y2="26" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="43" rx="14" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* 3D stand */}
          <path d="M19 34h10l1.5 5.5h-13L19 34z" fill="#1E3A8A" />
          <rect x="13.5" y="38.5" width="21" height="3.2" rx="1.6" fill="#1E40AF" />
          <rect x="13.5" y="37.5" width="21" height="3" rx="1.5" fill="#60A5FA" />
          {/* 3D monitor body */}
          <rect x="7" y="10" width="35" height="24.5" rx="5.5" fill="#172554" />
          <rect x="6" y="8.5" width="35" height="24.5" rx="5.5" fill={`url(#${uid}-frame)`} />
          <rect x="6.6" y="9.1" width="33.8" height="23.3" rx="4.9" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
          {/* Screen */}
          <rect x="9.5" y="12" width="28" height="17.5" rx="3" fill={`url(#${uid}-screen)`} />
          {/* Mini avatar & lines inside class screen */}
          <circle cx="16.5" cy="19" r="3" fill="#2563EB" />
          <path d="M12 26c0-2.2 2-3.6 4.5-3.6s4.5 1.4 4.5 3.6" fill="#3B82F6" />
          <rect x="23.5" y="16" width="10.5" height="2.4" rx="1.2" fill="#60A5FA" />
          <rect x="23.5" y="20.5" width="8" height="2.4" rx="1.2" fill="#93C5FD" />
          {/* Floating 3D star coin */}
          <circle cx="38" cy="11" r="6" fill="#92400E" opacity="0.3" />
          <circle cx="37.2" cy="9.8" r="6" fill={`url(#${uid}-gold)`} />
          <path d="M37.2 6.4l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3 1-2z" fill="#FFFFFF" />
        </svg>
      );

    case "nilai":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-doc`} x1="10" y1="6" x2="36" y2="41" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DCE7F7" />
            </linearGradient>
            <linearGradient id={`${uid}-bar1`} x1="15" y1="26" x2="19" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7DD3FC" />
              <stop offset="100%" stopColor="#0284C7" />
            </linearGradient>
            <linearGradient id={`${uid}-bar2`} x1="22" y1="20" x2="26" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={`${uid}-bar3`} x1="29" y1="15" x2="33" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
            <linearGradient id={`${uid}-ribbon`} x1="28" y1="5" x2="40" y2="17" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCD34D" />
              <stop offset="100%" stopColor="#D97706" />
            </linearGradient>
          </defs>
          <ellipse cx="23.5" cy="43.5" rx="12.5" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* 3D document back shadow slab */}
          <rect x="11.5" y="9" width="26.5" height="32.5" rx="5" fill="#64748B" opacity="0.45" />
          <rect x="10.5" y="7.5" width="26.5" height="32.5" rx="5" fill="#93C5FD" />
          {/* Main paper face */}
          <path d="M9.5 11.5A4.5 4.5 0 0114 7h14.5l7.5 7.5V35a4.5 4.5 0 01-4.5 4.5H14A4.5 4.5 0 019.5 35V11.5z" fill={`url(#${uid}-doc)`} />
          <path d="M10 11.5A4 4 0 0114 7.5h14l7.5 7.5V35a4 4 0 01-4 4H14a4 4 0 01-4-4V11.5z" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="1" />
          {/* Folded 3D corner */}
          <path d="M28.5 7v5.5a2 2 0 002 2H36l-7.5-7.5z" fill="#BFDBFE" />
          {/* Header line */}
          <rect x="14" y="13.5" width="10" height="2.4" rx="1.2" fill="#3B82F6" opacity="0.7" />
          {/* 3D rising bars */}
          <rect x="14.5" y="26.5" width="4.5" height="8.5" rx="2" fill={`url(#${uid}-bar1)`} />
          <rect x="21.5" y="21.5" width="4.5" height="13.5" rx="2" fill={`url(#${uid}-bar2)`} />
          <rect x="28.5" y="17" width="4.5" height="18" rx="2" fill={`url(#${uid}-bar3)`} />
          {/* Floating A+ / Medal Sphere */}
          <circle cx="36" cy="11.5" r="6" fill={`url(#${uid}-ribbon)`} />
          <circle cx="36" cy="11.5" r="5.4" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" />
          <path d="M34 13.8l2-5 2 5M34.7 12.4h2.6" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case "materi":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-cover`} x1="6" y1="11" x2="42" y2="39" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="60%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id={`${uid}-pageL`} x1="9" y1="9" x2="24" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E2E8F0" />
            </linearGradient>
            <linearGradient id={`${uid}-pageR`} x1="24" y1="9" x2="39" y2="35" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F8FAFC" />
              <stop offset="100%" stopColor="#CBD5E1" />
            </linearGradient>
            <linearGradient id={`${uid}-mark`} x1="29" y1="7" x2="34" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="100%" stopColor="#E11D48" />
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="42.5" rx="16" ry="2.3" fill="#0F172A" opacity="0.2" />
          {/* 3D extruded hardcover bottom */}
          <rect x="6" y="14" width="36" height="25.5" rx="4.5" fill="#172554" />
          <rect x="5.5" y="12" width="37" height="25.5" rx="4.5" fill={`url(#${uid}-cover)`} />
          {/* Left curved 3D page */}
          <path d="M8.5 11.5C8.5 10.1 9.6 9 11 9h10.5c1.4 0 2.5 1.1 2.5 2.5v22c-2.5-1.2-5.5-1.5-13-1.5-1.4 0-2.5-1.1-2.5-2.5v-18z" fill={`url(#${uid}-pageL)`} />
          {/* Right curved 3D page */}
          <path d="M39.5 11.5C39.5 10.1 38.4 9 37 9H26.5C25.1 9 24 10.1 24 11.5v22c2.5-1.2 5.5-1.5 13-1.5 1.4 0 2.5-1.1 2.5-2.5v-18z" fill={`url(#${uid}-pageR)`} />
          {/* Center spine depth */}
          <path d="M24 10.5v23" stroke="#94A3B8" strokeWidth="1.2" opacity="0.55" />
          {/* Page text lines */}
          <rect x="12" y="15" width="8" height="2" rx="1" fill="#3B82F6" opacity="0.7" />
          <rect x="12" y="19.5" width="7" height="2" rx="1" fill="#94A3B8" opacity="0.6" />
          <rect x="12" y="24" width="8.5" height="2" rx="1" fill="#94A3B8" opacity="0.55" />
          {/* 3D glossy bookmark ribbon */}
          <path d="M28.5 7.5h6v13.8l-3-2.4-3 2.4V7.5z" fill={`url(#${uid}-mark)`} />
          <path d="M28.5 7.5h6v1.8h-6z" fill="#FDA4AF" opacity="0.7" />
        </svg>
      );

    case "jadwal":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-calBody`} x1="8" y1="14" x2="39" y2="41" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
            <linearGradient id={`${uid}-calTop`} x1="7" y1="9" x2="40" y2="19" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={`${uid}-pill`} x1="13" y1="23" x2="21" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#059669" />
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="43.5" rx="14.5" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* 3D Calendar Base Depth */}
          <rect x="8.5" y="13" width="32" height="28.5" rx="6" fill="#1E3A8A" opacity="0.32" />
          <rect x="7.5" y="10.5" width="32" height="29" rx="6" fill={`url(#${uid}-calBody)`} />
          <rect x="8" y="11" width="31" height="28" rx="5.5" stroke="#FFFFFF" strokeOpacity="0.8" strokeWidth="1" />
          {/* Glossy blue calendar top header */}
          <path d="M7.5 16.5A6 6 0 0113.5 10.5h20a6 6 0 016 6v3.5h-32v-3.5z" fill={`url(#${uid}-calTop)`} />
          {/* 3D binder rings */}
          <rect x="14.5" y="6" width="4" height="8" rx="2" fill="#1E293B" />
          <rect x="14.5" y="5.5" width="4" height="7" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
          <rect x="28.5" y="6" width="4" height="8" rx="2" fill="#1E293B" />
          <rect x="28.5" y="5.5" width="4" height="7" rx="2" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="0.8" />
          {/* Highlighted Active Day Block + Grid Dots */}
          <rect x="12.5" y="23.5" width="7" height="6.5" rx="2" fill={`url(#${uid}-pill)`} />
          <rect x="22" y="24" width="5.5" height="5.5" rx="1.6" fill="#BFDBFE" />
          <rect x="30" y="24" width="5" height="5.5" rx="1.6" fill="#BFDBFE" />
          <rect x="13" y="32" width="6" height="4.5" rx="1.5" fill="#CBD5E1" />
          <rect x="22" y="32" width="5.5" height="4.5" rx="1.5" fill="#CBD5E1" />
          <rect x="30" y="32" width="5" height="4.5" rx="1.5" fill="#93C5FD" />
        </svg>
      );

    case "tugas":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-pad`} x1="8" y1="7" x2="32" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#E0E7FF" />
            </linearGradient>
            <linearGradient id={`${uid}-pencil`} x1="25" y1="22" x2="40" y2="37" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="65%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <ellipse cx="22.5" cy="43.5" rx="13.5" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* Backing depth */}
          <rect x="9.5" y="10" width="24" height="31" rx="5" fill="#312E81" opacity="0.32" />
          <rect x="8.5" y="8" width="24" height="31" rx="5" fill="#6366F1" />
          {/* Paper */}
          <rect x="7.5" y="7" width="24" height="31" rx="5" fill={`url(#${uid}-pad)`} />
          <rect x="8" y="7.5" width="23" height="30" rx="4.5" stroke="#FFFFFF" strokeWidth="1" />
          {/* Task badges */}
          <rect x="11.5" y="13" width="4.5" height="4.5" rx="1.4" fill="#10B981" />
          <rect x="18" y="14" width="9.5" height="2.4" rx="1.2" fill="#64748B" opacity="0.55" />
          <rect x="11.5" y="20.5" width="4.5" height="4.5" rx="1.4" fill="#3B82F6" />
          <rect x="18" y="21.5" width="8.5" height="2.4" rx="1.2" fill="#64748B" opacity="0.5" />
          <rect x="11.5" y="28" width="4.5" height="4.5" rx="1.4" fill="#CBD5E1" />
          <rect x="18" y="29" width="7" height="2.4" rx="1.2" fill="#94A3B8" opacity="0.5" />
          {/* 3D floating pencil */}
          <g transform="rotate(-42 33 27)">
            <rect x="29" y="14" width="7.5" height="21" rx="2" fill="#78350F" opacity="0.25" transform="translate(1.5 1.5)" />
            <rect x="29" y="14" width="7.5" height="21" rx="2" fill={`url(#${uid}-pencil)`} />
            <rect x="29" y="13" width="7.5" height="4.2" rx="1.8" fill="#FB7185" />
            <rect x="29" y="16.5" width="7.5" height="2" fill="#E2E8F0" />
            <path d="M29 34h7.5l-3.75 6L29 34z" fill="#FDE68A" />
            <path d="M31.5 38l1.25 2 1.25-2h-2.5z" fill="#1E293B" />
          </g>
        </svg>
      );

    case "ujian":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-laptop`} x1="8" y1="8" x2="39" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#818CF8" />
              <stop offset="55%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#312E81" />
            </linearGradient>
            <linearGradient id={`${uid}-ui`} x1="11" y1="12" x2="36" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#EEF2FF" />
            </linearGradient>
            <linearGradient id={`${uid}-bolt`} x1="33" y1="8" x2="42" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#F97316" />
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="42.5" rx="16.5" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* 3D laptop deck */}
          <path d="M5 35.5h38l-2 4.2a2.5 2.5 0 01-2.2 1.3H9.2A2.5 2.5 0 017 39.7l-2-4.2z" fill="#1E1B4B" />
          <path d="M5 34.5h38l-1.8 3.5a2 2 0 01-1.8 1.1H8.6a2 2 0 01-1.8-1.1L5 34.5z" fill="#94A3B8" />
          <rect x="20" y="34.8" width="8" height="1.6" rx="0.8" fill="#E2E8F0" />
          {/* 3D screen lid */}
          <rect x="8.5" y="10" width="31" height="23.5" rx="4.5" fill="#1E1B4B" />
          <rect x="8" y="8.5" width="31" height="23.5" rx="4.5" fill={`url(#${uid}-laptop)`} />
          <rect x="8.5" y="9" width="30" height="22.5" rx="4" stroke="#FFFFFF" strokeOpacity="0.35" strokeWidth="1" />
          {/* Quiz UI inside screen */}
          <rect x="11" y="11.5" width="25" height="17.5" rx="2.5" fill={`url(#${uid}-ui)`} />
          <circle cx="15.5" cy="17" r="2.2" fill="#10B981" />
          <rect x="19.5" y="16" width="13" height="2.2" rx="1.1" fill="#4F46E5" opacity="0.8" />
          <circle cx="15.5" cy="23.5" r="2.2" stroke="#94A3B8" strokeWidth="1.5" />
          <rect x="19.5" y="22.5" width="10" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.65" />
          {/* Floating 3D flash / CBT badge */}
          <circle cx="38" cy="12" r="6.5" fill="#9A3412" opacity="0.28" />
          <circle cx="37.2" cy="10.8" r="6.5" fill={`url(#${uid}-bolt)`} />
          <path d="M38 7l-3.2 4.3h2.3l-.7 3.2 3.3-4.3h-2.3L38 7z" fill="#FFFFFF" />
        </svg>
      );

    case "rekap":
      return (
        <svg className={className} viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={`${uid}-folderBack`} x1="8" y1="9" x2="36" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id={`${uid}-folderFront`} x1="7" y1="18" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#93C5FD" />
              <stop offset="35%" stopColor="#3B82F6" />
              <stop offset="100%" stopColor="#1D4ED8" />
            </linearGradient>
            <linearGradient id={`${uid}-waDot`} x1="31" y1="26" x2="42" y2="39" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EE7B7" />
              <stop offset="50%" stopColor="#10B981" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>
          <ellipse cx="24" cy="43" rx="15" ry="2.2" fill="#0F172A" opacity="0.2" />
          {/* 3D Folder Back Tab */}
          <path d="M7.5 14A4.5 4.5 0 0112 9.5h7.2a3.5 3.5 0 012.7 1.3l1.8 2.2H36a4.5 4.5 0 014.5 4.5v17a4.5 4.5 0 01-4.5 4.5H12a4.5 4.5 0 01-4.5-4.5V14z" fill={`url(#${uid}-folderBack)`} />
          {/* Crisp Report Sheet peeking out */}
          <rect x="11.5" y="13.5" width="24" height="14" rx="2.5" fill="#FFFFFF" />
          <rect x="14.5" y="16.5" width="11" height="2" rx="1" fill="#10B981" />
          <rect x="14.5" y="20" width="16" height="1.8" rx="0.9" fill="#94A3B8" opacity="0.6" />
          {/* 3D Front Folder Flap */}
          <path d="M6.5 21.5A4.5 4.5 0 0111 17h26a4.5 4.5 0 014.5 4.5l-1.2 13.5A4.5 4.5 0 0135.8 39H12.2a4.5 4.5 0 01-4.5-4l-1.2-13.5z" fill="#172554" transform="translate(0 1.4)" opacity="0.35" />
          <path d="M6.5 21.5A4.5 4.5 0 0111 17h26a4.5 4.5 0 014.5 4.5l-1.2 13.5A4.5 4.5 0 0135.8 39H12.2a4.5 4.5 0 01-4.5-4l-1.2-13.5z" fill={`url(#${uid}-folderFront)`} />
          <path d="M11 17.5h26a4 4 0 014 4" stroke="#FFFFFF" strokeOpacity="0.5" strokeWidth="1" fill="none" />
          {/* Glossy Excel grid badge on folder front */}
          <rect x="12.5" y="24" width="12" height="9.5" rx="2" fill="#FFFFFF" fillOpacity="0.22" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="0.9" />
          <path d="M12.5 28.5h12M18.5 24v9.5" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="1" />
          {/* Floating 3D Emerald WA / Share Sphere */}
          <circle cx="37" cy="34.5" r="7.5" fill="#064E3B" opacity="0.35" />
          <circle cx="36.2" cy="33" r="7.5" fill={`url(#${uid}-waDot)`} />
          <circle cx="36.2" cy="33" r="6.9" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1" />
          <path d="M33.5 34.5l2-2 1.8 1.5 2.4-2.8" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
  }
}
