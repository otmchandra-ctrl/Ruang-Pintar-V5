"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

const planNames: Record<string, string> = {
  trial: "Guru Starter (Trial 30 Hari)",
  pro: "Guru Pro Mandiri (Rp 15.000/bulan)",
  sekolah: "Lisensi Sekolah Terpadu (Konsultasi Sekolah)",
};

export function LoginPreviewForm() {
  const searchParams = useSearchParams();
  const selectedPlanKey = searchParams.get("paket") ?? "";
  const selectedPlanLabel = planNames[selectedPlanKey];

  const [name, setName] = useState("");
  const [school, setSchool] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim() || !school.trim()) {
      setError("Mohon isi nama lengkap dan nama sekolah Anda.");
      return;
    }
    setError("");
    setSubmitted(true);
  }

  return (
    <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_20px_50px_-20px_rgba(15,23,42,0.12)] sm:p-8">
      <div className="flex items-center gap-2.5">
        <Image
          src="/brand/ruang-pintar-mark.png"
          alt="Logo Ruang Pintar"
          width={36}
          height={36}
          className="h-9 w-9 object-contain"
        />
        <span className="font-display text-xl font-bold text-[#0F172A]">
          Ruang Pintar
        </span>
      </div>

      {selectedPlanLabel && (
        <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-sm font-semibold text-[#2563EB]">
          Pilihan paket: {selectedPlanLabel}
        </div>
      )}

      <h1 className="mt-5 font-display text-2xl font-bold text-[#0F172A]">
        Masuk ke Pratinjau Guru
      </h1>
      <p className="mt-2 text-base leading-relaxed text-[#475569]">
        Halaman ini adalah pratinjau Tahap 1. Penyimpanan akun dan basis data
        sekolah akan disambungkan pada tahap berikutnya.
      </p>

      {submitted ? (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              strokeWidth={2}
            />
            <div>
              <p className="font-display text-lg font-bold text-emerald-950">
                Halo, {name.trim()}
              </p>
              <p className="mt-1 text-base text-emerald-900">
                Pratinjau ruang kerja untuk {school.trim()} siap dicoba di
                beranda.
              </p>
            </div>
          </div>
          <Link
            href="/#cara-kerja"
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#2563EB] px-4 py-2.5 text-base font-semibold text-white transition-colors hover:bg-[#1D4ED8] whitespace-nowrap"
          >
            Lanjut ke Simulasi Kelas
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <div className="flex flex-col gap-2">
            <label
              htmlFor="teacher-name"
              className="text-base font-semibold text-[#0F172A]"
            >
              Nama Guru
            </label>
            <input
              id="teacher-name"
              name="teacherName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Ibu Ratna Sari"
              className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-slate-500 focus:border-[#2563EB] focus:bg-white focus:outline-2 focus:outline-[#2563EB]"
            />
            <p className="text-sm text-[#475569]">
              Hanya dipakai untuk simulasi tampilan pada sesi ini.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <label
              htmlFor="school-name"
              className="text-base font-semibold text-[#0F172A]"
            >
              Nama Sekolah
            </label>
            <input
              id="school-name"
              name="schoolName"
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              placeholder="Contoh: SMP Negeri 4"
              className="w-full rounded-xl border border-slate-300 bg-[#F8FAFC] px-3.5 py-2.5 text-base text-[#0F172A] placeholder:text-slate-500 focus:border-[#2563EB] focus:bg-white focus:outline-2 focus:outline-[#2563EB]"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm font-semibold text-rose-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full rounded-xl bg-[#2563EB] px-5 py-3 text-base font-semibold text-white transition-colors hover:bg-[#1D4ED8] active:scale-[0.98]"
          >
            Buka Pratinjau
          </button>
        </form>
      )}

      <div className="mt-6 border-t border-slate-100 pt-4">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-base font-medium text-[#475569] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={2} />
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
