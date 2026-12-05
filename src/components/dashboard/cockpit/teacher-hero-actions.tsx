"use client";

import Link from "next/link";
import { ClipboardCheck, BookOpen, School } from "lucide-react";
import { motion } from "@/components/motion/motion-elements";

export function TeacherHeroActions() {
  return (
    <div className="flex items-center gap-2.5 pt-1.5 flex-wrap">
      <motion.div
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <Link
          href="/kelas-saya"
          className="px-4 py-2.5 rounded-xl text-white text-xs font-bold transition-all duration-200 flex items-center gap-1.5 cursor-pointer bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-600 hover:from-blue-500 hover:via-blue-400 hover:to-sky-400 shadow-[0_12px_30px_rgba(37,99,235,0.25)] hover:shadow-[0_0_25px_rgba(59,130,246,0.5)]"
        >
          <School className="h-3.5 w-3.5" />
          <span>Kelola Kelas Saya</span>
        </Link>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <Link
          href="/presensi-kelas?quick=1"
          className="px-4 py-2.5 rounded-xl bg-white/75 hover:bg-blue-50/75 dark:bg-slate-900/70 dark:hover:bg-blue-950/40 backdrop-blur-[12px] text-slate-700 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400 border border-white/80 hover:border-blue-300/70 dark:border-white/20 text-xs font-bold transition-all duration-200 flex items-center gap-1.5 shadow-xs"
        >
          <ClipboardCheck className="h-3.5 w-3.5" />
          <span>Presensi Kilat 15 Detik</span>
        </Link>
      </motion.div>

      <motion.div
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        transition={{ type: "spring", stiffness: 400, damping: 25 }}
      >
        <Link
          href="/materi"
          className="px-4 py-2.5 rounded-xl bg-white/75 hover:bg-blue-50/75 dark:bg-slate-900/70 dark:hover:bg-blue-950/40 backdrop-blur-[12px] text-slate-700 hover:text-blue-600 dark:text-slate-200 dark:hover:text-blue-400 border border-white/80 hover:border-blue-300/70 dark:border-white/20 text-xs font-bold transition-all duration-200 flex items-center gap-1.5 shadow-xs"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Perangkat Ajar</span>
        </Link>
      </motion.div>
    </div>
  );
}
