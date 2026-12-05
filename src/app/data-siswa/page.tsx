import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Users, School } from "lucide-react";
import { AcademicShell } from "@/components/shell/academic-shell";
import {
  requireWorkspaceContext,
  fetchTeacherClassesAndStudents,
} from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Data Siswa — Ruang Pintar",
  description: "Direktori seluruh siswa pada kelas yang Anda ampu.",
};

async function DataSiswaContent() {
  const { user } = await requireWorkspaceContext();
  const { classes, students } = await fetchTeacherClassesAndStudents(user.id);
  const classMap = new Map(classes.map((c) => [c.id, c]));

  return (
    <AcademicShell
      user={user}
      breadcrumbItems={[
        { label: "Dashboard", href: "/dashboard" },
        { label: "Data Siswa", href: "/data-siswa", isCurrent: true },
      ]}
    >
      <div className="max-w-6xl mx-auto py-4 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white">
              Data Siswa Workspace ({students.length})
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Seluruh siswa dari kelas yang Anda kelola di Ruang Pintar.
            </p>
          </div>
          <Link
            href="/kelas-saya"
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 text-xs font-bold shadow-sm"
          >
            <School className="size-4" />
            <span>Tambah / Kelola di Kelas Saya</span>
          </Link>
        </div>

        {students.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
            <Users className="size-10 text-slate-400 mx-auto" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Belum Ada Data Siswa
            </p>
            <p className="text-xs text-slate-500">
              Tambahkan siswa melalui halaman{" "}
              <Link href="/kelas-saya" className="text-blue-600 font-semibold hover:underline">
                Kelas Saya
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-xs font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Nama Lengkap</th>
                    <th className="px-4 py-3">NISN</th>
                    <th className="px-4 py-3">L/P</th>
                    <th className="px-4 py-3">Kelas</th>
                    <th className="px-4 py-3">Mata Pelajaran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {students.map((s) => {
                    const cls = classMap.get(s.class_id);
                    return (
                      <tr key={s.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                          {s.nama_lengkap}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {s.nisn || "-"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {s.jenis_kelamin || "-"}
                        </td>
                        <td className="px-4 py-3 font-medium text-blue-600 dark:text-blue-400">
                          {cls?.nama_kelas || "-"}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {cls?.mata_pelajaran || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </AcademicShell>
  );
}

export default function DataSiswaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[#F8FAFC] text-sm text-slate-600">
          Memuat data siswa...
        </div>
      }
    >
      <DataSiswaContent />
    </Suspense>
  );
}
