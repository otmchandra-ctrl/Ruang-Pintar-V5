import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpenCheck,
  Building2,
  ClipboardCheck,
  GraduationCap,
  HelpCircle,
  KeyRound,
  ShieldCheck,
} from "lucide-react";
import { requireWorkspaceContext } from "@/lib/auth/workspace-context";

export const metadata: Metadata = {
  title: "Pusat Bantuan — Ruang Pintar",
  description: "Panduan penggunaan Ruang Pintar sesuai peran akun Anda.",
};

export default async function BantuanPage() {
  const { user } = await requireWorkspaceContext();

  if (user.is_super_admin) {
    return (
      <div className="max-w-4xl mx-auto py-6 space-y-6">
        <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3 py-1 text-[13px] font-semibold tracking-[0.04em] text-amber-700 dark:text-amber-300">
            <ShieldCheck className="size-3.5" />
            <span>Panduan Pemilik Platform</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Pusat Bantuan Super Admin
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Ringkasan alur kerja harian untuk mengelola sekolah, paket langganan, dan akun guru di Ruang Pintar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-2">
            <Building2 className="size-5 text-blue-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Paket Sekolah & Insentif Guru
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 leading-normal">
              Buka menu <strong>Sekolah & Paket</strong> untuk mendaftarkan sekolah baru, mengaktifkan paket{" "}
              <em>Sekolah Hemat</em> atau <em>Sekolah Penuh (+Rp 3.000 insentif guru/siswa)</em>, meninjau daftar guru di sekolah, serta menggabungkan data sekolah yang duplikat.
            </p>
          </div>
          <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-2">
            <KeyRound className="size-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Aktivasi Paket Guru & Uji Coba
            </h2>
            <p className="text-[13px] sm:text-sm text-slate-600 dark:text-slate-400 leading-normal">
              Di menu <strong>Guru & Wali Murid</strong> atau langsung dari <strong>Dashboard</strong>, Anda dapat memperpanjang masa uji coba guru (+30 hari), mengaktifkan paket{" "}
              <em>Guru Pro</em> maupun <em>Guru Pintar AI</em>, serta memantau guru yang masa uji cobanya segera berakhir.
            </p>
          </div>
        </div>

        <Link
          href="/super-admin"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white px-4 min-h-[44px] text-[13px] font-semibold shadow-xs"
        >
          <ArrowLeft className="size-4" />
          <span>Kembali ke Dashboard Super Admin</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6 space-y-6">
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 px-3 py-1 text-[13px] font-semibold tracking-[0.04em] text-blue-700 dark:text-blue-300">
          <HelpCircle className="size-3.5" />
          <span>Pusat Bantuan Ruang Pintar</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Panduan Cepat Memulai Mengajar
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Ikuti langkah singkat berikut untuk mulai mengelola kelas, presensi, tugas, dan ujian CBT. Untuk dukungan langsung, hubungi tim kami di{" "}
          <span className="font-semibold text-blue-600">halo@ruangpintar.id</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link
          href="/kelas-saya"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-2 hover:border-blue-300 transition-colors"
        >
          <GraduationCap className="size-5 text-blue-600" />
          <h2 className="font-semibold text-slate-900 dark:text-white">
            1. Kelas & Impor Siswa
          </h2>
          <p className="text-[13px] text-slate-600 dark:text-slate-400">
            Buat kelas lalu salin-tempel daftar nama & NISN siswa langsung dari Excel di Tab Siswa.
          </p>
        </Link>

        <Link
          href="/presensi-kelas"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-2 hover:border-blue-300 transition-colors"
        >
          <ClipboardCheck className="size-5 text-emerald-600" />
          <h2 className="font-semibold text-slate-900 dark:text-white">
            2. Presensi & Jurnal 15 Detik
          </h2>
          <p className="text-[13px] text-slate-600 dark:text-slate-400">
            Ketuk kehadiran siswa langsung dari HP dan bagikan Rekap WhatsApp otomatis ke wali kelas.
          </p>
        </Link>

        <Link
          href="/cbt-ujian"
          className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 p-5 space-y-2 hover:border-blue-300 transition-colors"
        >
          <BookOpenCheck className="size-5 text-violet-600" />
          <h2 className="font-semibold text-slate-900 dark:text-white">
            3. CBT & Buku Nilai
          </h2>
          <p className="text-[13px] text-slate-600 dark:text-slate-400">
            Buat paket ujian dari Bank Soal, bagikan link + token ke siswa, dan nilai otomatis masuk Buku Nilai.
          </p>
        </Link>
      </div>

      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-black text-white px-4 min-h-[44px] text-[13px] font-semibold shadow-xs"
      >
        <ArrowLeft className="size-4" />
        <span>Kembali ke Dashboard</span>
      </Link>
    </div>
  );
}
