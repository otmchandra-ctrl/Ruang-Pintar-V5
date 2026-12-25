"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  School,
  Users,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
import { isAuthSuccessKind } from "@/components/ui/auth-success-dialog";
import type { ShellUser } from "@/components/shell/navigation";
import {
  JENJANG_OPTIONS,
  SUBJECT_PRESETS,
  getGradeLevelsByJenjang,
  shouldShowTeacherOnboarding,
  type WizardSchoolJenjang,
} from "@/lib/teacher/onboarding-wizard";
import {
  completeTeacherOnboardingAction,
  skipTeacherOnboardingAction,
} from "@/app/actions/workspace";
import {
  getDefaultMinutesPerJp,
  parseBulkStudentsInput,
} from "@/lib/teacher/classes";

interface TeacherOnboardingModalProps {
  user: ShellUser;
  isOpen: boolean;
  onClose: () => void;
}

const MENIT_PRESETS = [35, 40, 45] as const;

export function TeacherOnboardingModal({
  user,
  isOpen,
  onClose,
}: TeacherOnboardingModalProps) {
  const router = useRouter();
  const toast = useWorkspaceToast();
  const [step, setStep] = React.useState<1 | 2>(1);

  const initialJenjang: WizardSchoolJenjang = user.school_jenjang ?? "SMA";
  const initialMenit = getDefaultMinutesPerJp(initialJenjang);

  const [teachingPlaceName, setTeachingPlaceName] = React.useState<string>(
    user.school_raw_name || "Ruang Kelas Mandiri"
  );
  const [jenjang, setJenjang] = React.useState<WizardSchoolJenjang>(initialJenjang);
  const [mataPelajaran, setMataPelajaran] = React.useState<string>("Matematika");
  const [namaKelas, setNamaKelas] = React.useState<string>("");
  const [tingkat, setTingkat] = React.useState<string>(
    getGradeLevelsByJenjang(initialJenjang)[0] ?? ""
  );
  const [menitPerJp, setMenitPerJp] = React.useState<number>(initialMenit);
  const [rawStudentsText, setRawStudentsText] = React.useState<string>("");

  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const availableGrades = React.useMemo(
    () => getGradeLevelsByJenjang(jenjang),
    [jenjang]
  );

  const activeTingkat = availableGrades.includes(tingkat)
    ? tingkat
    : (availableGrades[0] ?? "");

  const parsedStudents = React.useMemo(
    () => parseBulkStudentsInput(rawStudentsText),
    [rawStudentsText]
  );

  if (!isOpen) return null;

  const isJoinedSchool = user.teacher_mode === "JOIN" && Boolean(user.school_raw_name);

  const handleNextStep1 = () => {
    setErrorMessage(null);
    if (teachingPlaceName.trim().length < 2) {
      setErrorMessage("Nama sekolah atau ruang mengajar minimal 2 karakter.");
      return;
    }
    if (mataPelajaran.trim().length < 2) {
      setErrorMessage("Pilih atau tuliskan mata pelajaran minimal 2 karakter.");
      return;
    }
    if (namaKelas.trim().length < 2) {
      setErrorMessage("Nama kelas minimal 2 karakter (contoh: X TKJ 1 atau 7A).");
      return;
    }
    setStep(2);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (namaKelas.trim().length < 2) {
      setErrorMessage("Nama kelas minimal 2 karakter.");
      setStep(1);
      return;
    }

    if (parsedStudents.invalidLines.length > 0 && parsedStudents.validRows.length === 0) {
      setErrorMessage(
        "Daftar siswa yang ditempel belum terbaca dengan benar. Periksa baris nama atau kosongkan untuk mengisi nanti."
      );
      return;
    }

    setIsSaving(true);
    try {
      const res = await completeTeacherOnboardingAction({
        avatarId: user.avatar_id || "kapten-kosmik",
        teachingPlaceName: teachingPlaceName.trim(),
        jenjang,
        mataPelajaran: mataPelajaran.trim(),
        namaKelas: namaKelas.trim(),
        tingkat: activeTingkat,
        jpPerMinggu: 2,
        menitPerJp,
        students: parsedStudents.validRows.slice(0, 150).map((s) => ({
          nama_lengkap: s.namaLengkap,
          nisn: s.nisn,
          jenis_kelamin: s.jenisKelamin,
        })),
      });

      if (!res.ok) {
        setErrorMessage(res.error || "Gagal menyimpan persiapan kelas.");
        setIsSaving(false);
        return;
      }

      const studentMsg =
        res.insertedStudentsCount && res.insertedStudentsCount > 0
          ? ` dengan ${res.insertedStudentsCount} siswa`
          : "";

      toast.success(
        "Kelas Pertama Siap Dipakai!",
        `${namaKelas.trim()} (${mataPelajaran.trim()})${studentMsg} berhasil dibuat.`
      );
      onClose();
      if (res.createdClassId) {
        router.push(`/kelas-saya/${res.createdClassId}`);
      }
      router.refresh();
    } catch {
      setErrorMessage("Terjadi kesalahan saat menyimpan persiapan kelas.");
      setIsSaving(false);
    }
  };

  const handleSkip = async () => {
    setIsSaving(true);
    try {
      await skipTeacherOnboardingAction({
        avatarId: user.avatar_id || "kapten-kosmik",
      });
      toast.info(
        "Persiapan Dilewati",
        "Anda bisa membuat kelas kapan saja dari menu Kelas Saya."
      );
      onClose();
      router.refresh();
    } catch {
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-wizard-title"
    >
      <div className="w-full max-w-2xl rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header Ringkas */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-600 dark:text-blue-400">
              <School className="size-3.5" />
              <span>Persiapan Kilat 60 Detik</span>
            </span>
            <h2
              id="onboarding-wizard-title"
              className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white tracking-tight"
            >
              {step === 1
                ? "Buat Kelas Pertama Anda"
                : "Masukkan Daftar Siswa (Opsional)"}
            </h2>
            <p className="text-[13px] text-slate-600 dark:text-slate-400">
              {step === 1
                ? "Cukup isi sekolah, mata pelajaran, dan nama kelas."
                : "Tempel daftar nama siswa dari WhatsApp atau Excel agar kelas langsung siap diabsen."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            disabled={isSaving}
            aria-label="Tutup persiapan awal"
            className="size-10 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Stepper 2 Langkah */}
        <div className="px-5 sm:px-6 py-2.5 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setStep(1)}
            className={`px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              step === 1
                ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 shadow-2xs"
                : "text-emerald-700 dark:text-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30"
            }`}
          >
            <BookOpen className="size-3.5 shrink-0" />
            <span className="truncate">1. Identitas &amp; Kelas</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (namaKelas.trim().length >= 2) setStep(2);
            }}
            className={`px-3 py-2 rounded-xl text-xs sm:text-[13px] font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              step === 2
                ? "bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 shadow-2xs"
                : "text-slate-600 dark:text-slate-400"
            }`}
          >
            <Users className="size-3.5 shrink-0" />
            <span className="truncate">2. Daftar Siswa (WA/Excel)</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 dark:bg-rose-950/40 dark:border-rose-800 p-3 text-[13px] text-rose-800 dark:text-rose-200"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="onb-school"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Nama Sekolah / Tempat Mengajar
                  </label>
                  <Input
                    id="onb-school"
                    type="text"
                    value={teachingPlaceName}
                    onChange={(e) => setTeachingPlaceName(e.target.value)}
                    disabled={isJoinedSchool || isSaving}
                    placeholder="cth: SMK Pancasila Bekasi"
                    className="text-base sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="onb-jenjang"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Jenjang
                  </label>
                  <select
                    id="onb-jenjang"
                    value={jenjang}
                    onChange={(e) => {
                      const nextJenjang = e.target.value as WizardSchoolJenjang;
                      setJenjang(nextJenjang);
                      setMenitPerJp(getDefaultMinutesPerJp(nextJenjang));
                      const nextGrades = getGradeLevelsByJenjang(nextJenjang);
                      setTingkat(nextGrades[0] ?? "");
                    }}
                    disabled={isJoinedSchool || isSaving}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm text-slate-900 dark:text-slate-100"
                  >
                    {JENJANG_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="onb-mapel"
                  className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 block"
                >
                  Mata Pelajaran yang Diampu
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {SUBJECT_PRESETS.map((preset) => {
                    const active = mataPelajaran.trim().toLowerCase() === preset.toLowerCase();
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setMataPelajaran(preset)}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          active
                            ? "bg-blue-600 text-white border-blue-600"
                            : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
                <Input
                  id="onb-mapel"
                  type="text"
                  value={mataPelajaran}
                  onChange={(e) => setMataPelajaran(e.target.value)}
                  disabled={isSaving}
                  placeholder="Atau ketik nama mata pelajaran lain..."
                  className="text-base sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1.5">
                  <label
                    htmlFor="onb-kelas"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Nama Kelas Pertama
                  </label>
                  <Input
                    id="onb-kelas"
                    type="text"
                    value={namaKelas}
                    onChange={(e) => setNamaKelas(e.target.value)}
                    disabled={isSaving}
                    placeholder="cth: X TKJ 1, 7A, atau XI IPA 2"
                    className="text-base sm:text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="onb-tingkat"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-200"
                  >
                    Tingkat Kelas
                  </label>
                  <select
                    id="onb-tingkat"
                    value={activeTingkat}
                    onChange={(e) => setTingkat(e.target.value)}
                    disabled={isSaving}
                    className="w-full h-11 px-3 rounded-[10px] border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 text-base sm:text-sm text-slate-900 dark:text-slate-100"
                  >
                    {availableGrades.map((g) => (
                      <option key={g} value={g}>
                        Kelas {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 block">
                  Durasi 1 Jam Pelajaran (JP)
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {MENIT_PRESETS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMenitPerJp(m)}
                      className={`num px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        menitPerJp === m
                          ? "bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-600"
                          : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {m} Menit
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <form id="onboarding-step2-form" onSubmit={handleComplete} className="space-y-4">
              <div className="rounded-2xl border border-blue-200/80 bg-blue-50/70 dark:bg-blue-950/30 dark:border-blue-800/60 p-3.5 text-[13px] text-blue-900 dark:text-blue-200 space-y-1">
                <p className="font-semibold">
                  Punya daftar nama siswa di WhatsApp atau Excel?
                </p>
                <p className="text-blue-800 dark:text-blue-300">
                  Salin lalu tempel langsung ke kotak di bawah (cukup 1 nama per baris, atau format
                  <span className="num"> Nama, NISN, L/P</span>). Kalau belum ada, langsung tekan{" "}
                  <strong>Simpan &amp; Buka Kelas</strong>.
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="onb-students-bulk"
                  className="text-[13px] font-semibold text-slate-800 dark:text-slate-200 block"
                >
                  Tempel Daftar Siswa untuk Kelas{" "}
                  <span className="text-blue-600 dark:text-blue-400">{namaKelas}</span>
                </label>
                <textarea
                  id="onb-students-bulk"
                  rows={6}
                  value={rawStudentsText}
                  onChange={(e) => setRawStudentsText(e.target.value)}
                  disabled={isSaving}
                  placeholder={"Ahmad Fauzi\nBela Kartika\nCitra Lestari"}
                  className="w-full rounded-xl border border-[#CBD5E1] dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-3 focus:ring-blue-500/25"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 px-3.5 py-2.5 text-[13px]">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  Siswa Terdeteksi:{" "}
                  <span className="num text-blue-600 dark:text-blue-400 font-bold">
                    {parsedStudents.validRows.length}
                  </span>
                  {parsedStudents.duplicateLines.length > 0 && (
                    <span className="text-amber-700 dark:text-amber-400 font-normal ml-2">
                      ({parsedStudents.duplicateLines.length} duplikat dilewati)
                    </span>
                  )}
                </span>
                {parsedStudents.validRows.length > 0 && (
                  <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-full">
                    Contoh:{" "}
                    {parsedStudents.validRows
                      .slice(0, 3)
                      .map((r) => r.namaLengkap)
                      .join(", ")}
                    {parsedStudents.validRows.length > 3 ? ", ..." : ""}
                  </span>
                )}
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step === 2 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={() => {
                  setErrorMessage(null);
                  setStep(1);
                }}
                className="gap-1.5"
              >
                <ArrowLeft className="size-3.5" />
                <span>Kembali</span>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSaving}
              onClick={handleSkip}
              className="text-slate-600 dark:text-slate-300"
            >
              Lewati dulu
            </Button>
          </div>

          {step === 1 ? (
            <Button
              type="button"
              variant="cobalt"
              size="default"
              onClick={handleNextStep1}
              className="gap-1.5"
            >
              <span>Lanjut: Masukkan Siswa</span>
              <ArrowRight className="size-4" />
            </Button>
          ) : (
            <Button
              type="submit"
              form="onboarding-step2-form"
              variant="cobalt"
              size="default"
              isLoading={isSaving}
              className="gap-1.5"
            >
              <span>
                {parsedStudents.validRows.length > 0
                  ? `Simpan & Buka Kelas (${parsedStudents.validRows.length} Siswa)`
                  : "Simpan & Buka Kelas"}
              </span>
              <Check className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function TeacherOnboardingGateInner({
  user,
  classesCount,
}: {
  user: ShellUser;
  classesCount: number;
}) {
  const searchParams = useSearchParams();
  const hasAuthSuccessParam = isAuthSuccessKind(searchParams.get("auth"));

  const shouldAutoOpen = shouldShowTeacherOnboarding({
    role: user.role,
    onboardingCompletedAt: user.onboarding_completed_at,
    classesCount,
  });

  const [isDismissed, setIsDismissed] = React.useState(false);
  const [authDialogDone, setAuthDialogDone] = React.useState(false);

  React.useEffect(() => {
    const handleAuthDialogClosed = () => {
      setAuthDialogDone(true);
    };
    window.addEventListener("rp:auth-success-dismissed", handleAuthDialogClosed);
    return () => {
      window.removeEventListener("rp:auth-success-dismissed", handleAuthDialogClosed);
    };
  }, []);

  const isOpen =
    shouldAutoOpen && !isDismissed && (!hasAuthSuccessParam || authDialogDone);

  return (
    <TeacherOnboardingModal
      user={user}
      isOpen={isOpen}
      onClose={() => {
        setIsDismissed(true);
        window.dispatchEvent(new CustomEvent("rp:teacher-onboarding-closed"));
      }}
    />
  );
}

export function TeacherOnboardingGate({
  user,
  classesCount,
}: {
  user: ShellUser;
  classesCount: number;
}) {
  return (
    <React.Suspense fallback={null}>
      <TeacherOnboardingGateInner user={user} classesCount={classesCount} />
    </React.Suspense>
  );
}
