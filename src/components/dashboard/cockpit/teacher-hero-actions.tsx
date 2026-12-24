"use client";

import Link from "next/link";
import { ClipboardCheck, BookOpen, School } from "lucide-react";

export function TeacherHeroActions({ hasClasses = true }: { hasClasses?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 pt-1 flex-wrap">
      {hasClasses ? (
        <Link
          href="/presensi-kelas?quick=1"
          className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors flex items-center gap-1.5 shadow-[0_8px_20px_rgba(37,99,235,0.22)]"
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          <span>Presensi Kilat 15 Detik</span>
        </Link>
      ) : (
        <Link
          href="/kelas-saya"
          className="px-4 py-2.5 rounded-xl bg-[#2563EB] hover:bg-blue-700 text-white text-[13px] font-semibold transition-colors flex items-center gap-1.5 shadow-[0_8px_20px_rgba(37,99,235,0.22)]"
        >
          <School className="h-3.5 w-3.5" />
          <span>Buat Kelas Pertama</span>
        </Link>
      )}

      <Link
        href="/materi"
        className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200/90 dark:border-slate-700 text-[13px] font-semibold transition-colors flex items-center gap-1.5 shadow-2xs"
      >
        <BookOpen className="h-3.5 w-3.5" />
        <span>Perangkat Ajar</span>
      </Link>
    </div>
  );
}
