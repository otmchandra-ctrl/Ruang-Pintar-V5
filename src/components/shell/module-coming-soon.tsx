import Link from "next/link";
import { ArrowLeft, School, Sparkles } from "lucide-react";

export interface ModulePlaceholderProps {
  title: string;
  description: string;
  breadcrumbLabel?: string;
  href?: string;
}

export function ModulePlaceholderPage({
  title,
  description,
}: ModulePlaceholderProps) {
  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="rounded-[28px] bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 px-3 py-1 text-[13px] font-semibold tracking-[0.04em] text-blue-700 dark:text-blue-300">
          <Sparkles className="size-3.5" />
          <span>Modul Tahap Berikutnya</span>
        </div>

        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          {title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-normal">
          {description}
        </p>

        <div className="pt-2 flex flex-wrap gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-black text-white px-4 py-2.5 text-[13px] font-semibold shadow-sm transition-colors"
          >
            <ArrowLeft className="size-4" />
            <span>Kembali ke Dashboard</span>
          </Link>
          <Link
            href="/kelas-saya"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-[13px] font-semibold shadow-sm transition-colors"
          >
            <School className="size-4" />
            <span>Buka Kelas Saya</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
