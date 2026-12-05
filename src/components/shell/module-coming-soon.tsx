import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, School, Sparkles } from "lucide-react";
import { AcademicShell } from "./academic-shell";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

export interface ModulePlaceholderProps {
  title: string;
  description: string;
  breadcrumbLabel: string;
  href: string;
}

async function ModulePlaceholderInner({
  title,
  description,
  breadcrumbLabel,
  href,
}: ModulePlaceholderProps) {
  const { user } = await requireWorkspaceContext();

  return (
    <AcademicShell
      user={user}
      breadcrumbItems={[
        { label: "Dashboard", href: "/dashboard" },
        { label: breadcrumbLabel, href, isCurrent: true },
      ]}
    >
      <div className="max-w-3xl mx-auto py-8">
        <div className="rounded-[28px] bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200/80 dark:border-blue-800/60 px-3 py-1 text-xs font-bold text-blue-700 dark:text-blue-300">
            <Sparkles className="size-3.5" />
            <span>Modul Tahap Berikutnya</span>
          </div>

          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
            {title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {description}
          </p>

          <div className="pt-2 flex flex-wrap gap-3">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-black text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-colors"
            >
              <ArrowLeft className="size-4" />
              <span>Kembali ke Dashboard</span>
            </Link>
            <Link
              href="/kelas-saya"
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-bold shadow-sm transition-colors"
            >
              <School className="size-4" />
              <span>Buka Kelas Saya</span>
            </Link>
          </div>
        </div>
      </div>
    </AcademicShell>
  );
}

export function ModulePlaceholderPage(props: ModulePlaceholderProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Memuat halaman...
        </div>
      }
    >
      <ModulePlaceholderInner {...props} />
    </Suspense>
  );
}
