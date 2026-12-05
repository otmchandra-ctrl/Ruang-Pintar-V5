"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, BarChart2 } from "lucide-react";
import { motion } from "@/components/motion/motion-elements";

export interface ClassPerformanceItem {
  id: string;
  name: string;
  score: number;
  subject?: string;
}

export function PerformanceBarChart({
  items = [],
  averageScore = null,
}: {
  items?: ClassPerformanceItem[];
  averageScore?: number | null;
}) {
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const hasData = items.length > 0;
  const chartData = hasData ? items.slice(0, 6) : [];
  const highestScore = hasData ? Math.max(...chartData.map((d) => d.score), 0) : 0;
  const best = hasData ? chartData.find((d) => d.score === highestScore) ?? chartData[0] : null;

  return (
    <div className="rounded-[28px] bg-white/70 dark:bg-slate-900/70 backdrop-blur-[20px] border border-white/80 dark:border-white/15 p-6 shadow-[0_12px_36px_rgba(0,0,0,0.04)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.4)] flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-blue-600 animate-pulse" />
            <h3 className="font-mono text-sm sm:text-base font-extrabold text-slate-900 dark:text-white tracking-tight">
              Ketuntasan Penilaian
            </h3>
          </div>
          <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
            Semester Ini
          </span>
        </div>

        {hasData && best ? (
          <div className="flex items-end justify-between gap-4 mt-4">
            <div>
              <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 block">
                Rata-Rata Nilai Tertinggi
              </span>
              <div className="flex items-baseline gap-2 mt-0.5">
                <span className="font-mono text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                  {best.score.toFixed(1)}
                </span>
                <div className="text-[11px] text-slate-600 dark:text-slate-400 font-bold leading-tight">
                  <span>{best.name}</span>
                  <span className="block text-[10px] text-slate-400 font-normal">
                    {averageScore ? `Rata-rata ${averageScore.toFixed(1)}` : "Rata-rata Kelas"}
                  </span>
                </div>
              </div>
            </div>

            <Link
              href="/penilaian"
              className="px-3.5 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-slate-700 dark:text-slate-300 hover:text-blue-600 text-xs font-mono font-bold transition-all flex items-center gap-1 shrink-0"
            >
              <span>Semua Kelas</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="mt-4">
            <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 block">
              Ketuntasan Belajar Rombel
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <span className="font-mono text-3xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                -
              </span>
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                Belum Ada Nilai Masuk
              </span>
            </div>
          </div>
        )}
      </div>

      {hasData ? (
        <div className="pt-6 pb-2 relative" onMouseLeave={() => setHoveredId(null)}>
          <div className="grid grid-cols-6 gap-2 sm:gap-3 items-end h-32 sm:h-36 px-1 relative z-10">
            {chartData.map((c) => {
              const isTop = c.score === highestScore;
              const isHovered = hoveredId === c.id;
              const heightPercent = Math.min(100, Math.max(15, c.score));

              return (
                <div
                  key={c.id}
                  onMouseEnter={() => setHoveredId(c.id)}
                  className="flex flex-col items-center h-full justify-end cursor-pointer"
                >
                  <span
                    className={`font-mono mb-1.5 text-center ${
                      isHovered || isTop
                        ? "text-blue-600 dark:text-blue-400 font-extrabold text-[11px]"
                        : "text-slate-500 dark:text-slate-400 text-[10px] font-bold"
                    }`}
                  >
                    {c.score.toFixed(0)}
                  </span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${heightPercent}%` }}
                    transition={{ duration: 0.6 }}
                    className={`w-full max-w-[38px] rounded-t-xl ${
                      isTop || isHovered
                        ? "bg-gradient-to-t from-blue-600 to-sky-400"
                        : "bg-slate-200 dark:bg-slate-700"
                    }`}
                  />
                  <span className="mt-2 text-[10px] font-semibold text-slate-600 dark:text-slate-400 truncate max-w-full">
                    {c.name}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-6 py-7 px-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
          <div className="mx-auto size-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <BarChart2 className="size-5" />
          </div>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
            Grafik Ketuntasan Siap Terisi
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-xs mx-auto leading-relaxed">
            Buat kelas di <Link href="/kelas-saya" className="text-blue-600 font-semibold hover:underline">Kelas Saya</Link> dan input penilaian pada modul Buku Nilai nanti untuk melihat perbandingan performa kelas.
          </p>
        </div>
      )}
    </div>
  );
}
