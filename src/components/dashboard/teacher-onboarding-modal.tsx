"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  GraduationCap,
  School,
  Sparkles,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { ShellUser } from "@/components/shell/navigation";
import {
  AVATAR_PRESETS,
  JENJANG_OPTIONS,
  SUBJECT_PRESETS,
  getAvatarPreset,
  getGradeLevelsByJenjang,
  shouldShowTeacherOnboarding,
  type WizardSchoolJenjang,
} from "@/lib/teacher/onboarding-wizard";
import {
  completeTeacherOnboardingAction,
  skipTeacherOnboardingAction,
} from "@/app/actions/workspace";
import { getDefaultMinutesPerJp } from "@/lib/teacher/classes";
import { JpDurationInputs } from "@/components/teacher/JpDurationInputs";

interface TeacherOnboardingModalProps {
  user: ShellUser;
  isOpen: boolean;
  onClose: () => void;
}

export function TeacherOnboardingModal({
  user,
  isOpen,
  onClose,
}: TeacherOnboardingModalProps) {
  const router = useRouter();
  const [step, setStep] = React.useState<1 | 2 | 3>(1);

  const initialJenjang: WizardSchoolJenjang = user.school_jenjang ?? "SMA";
  const [avatarId, setAvatarId] = React.useState<string>(
    getAvatarPreset(user.avatar_id).id
  );
  const [teachingPlaceName, setTeachingPlaceName] = React.useState<string>(
    user.school_raw_name || "Ruang Kelas Mandiri"
  );
  const [jenjang, setJenjang] = React.useState<WizardSchoolJenjang>(initialJenjang);
  const [mataPelajaran, setMataPelajaran] = React.useState<string>("Matematika");
  const [namaKelas, setNamaKelas] = React.useState<string>("");
  const [tingkat, setTingkat] = React.useState<string>(
    getGradeLevelsByJenjang(initialJenjang)[0] ?? ""
  );
  const [jpPerMinggu, setJpPerMinggu] = React.useState<number>(2);
  const [menitPerJp, setMenitPerJp] = React.useState<number>(
    getDefaultMinutesPerJp(initialJenjang)
  );
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [isSaving, setIsSaving] = React.useState(false);

  const availableGrades = React.useMemo(
    () => getGradeLevelsByJenjang(jenjang),
    [jenjang]
  );

  const activeTingkat = availableGrades.includes(tingkat)
    ? tingkat
    : (availableGrades[0] ?? "");

  if (!isOpen) return null;

  const isJoinedSchool = user.teacher_mode === "JOIN" && Boolean(user.school_raw_name);

  const handleNextStep1 = () => {
    setErrorMessage(null);
    if (teachingPlaceName.trim().length < 2) {
      setErrorMessage("Nama tempat mengajar minimal 2 karakter.");
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = () => {
    setErrorMessage(null);
    if (mataPelajaran.trim().length < 2) {
      setErrorMessage("Pilih atau tuliskan mata pelajaran minimal 2 karakter.");
      return;
    }
    setStep(3);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (namaKelas.trim().length < 2) {
      setErrorMessage("Nama kelas minimal 2 karakter (contoh: X IPA 1 atau 7A).");
      return;
    }

    setIsSaving(true);
    try {
      const result = await completeTeacherOnboardingAction({
        avatarId,
        teachingPlaceName,
        jenjang,
        mataPelajaran,
        namaKelas,
        tingkat: activeTingkat,
        jpPerMinggu,
        menitPerJp,
      });

      if (!result.ok) {
        setErrorMessage(result.error || "Gagal menyimpan persiapan mengajar.");
        return;
      }

      onClose();
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const handleSkip = async () => {
    setIsSaving(true);
    try {
      await skipTeacherOnboardingAction({ avatarId });
      onClose();
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  };

  const classPlaceholder =
    jenjang === "SD"
      ? "cth: Kelas 4A"
      : jenjang === "SMP"
        ? "cth: Kelas 7B"
        : "cth: X IPA 1";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
        {/* Header & Consistent 3-Step Indicator */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-[11px] font-bold text-[#2563EB] dark:text-blue-400">
              <Sparkles className="size-3.5" />
              <span>Langkah {step} dari 3</span>
            </div>
            <h2
              id="teacher-onboarding-title"
              className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white"
            >
              Persiapan Ruang Mengajar
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Siapkan profil ajar dan kelas pertama Anda agar dashboard langsung siap dipakai.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSkip}
            disabled={isSaving}
            aria-label="Tutup dan lewati persiapan"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* 3-Step Visual Progress Bar */}
        <div className="px-5 sm:px-6 pt-3 grid grid-cols-3 gap-2">
          {[
            { num: 1, label: "1. Profil & Avatar" },
            { num: 2, label: "2. Mata Pelajaran" },
            { num: 3, label: "3. Kelas Pertama" },
          ].map((item) => {
            const isActive = step === item.num;
            const isDone = step > item.num;
            return (
              <div
                key={item.num}
                className={`rounded-xl px-2.5 py-1.5 text-[11px] font-semibold border transition-colors text-center ${
                  isActive
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : isDone
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                      : "bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-slate-200/70 dark:border-slate-700"
                }`}
              >
                {item.label}
              </div>
            );
          })}
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 py-4 space-y-4">
          {errorMessage && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-2">
                  Pilih Avatar Astronot Anda
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = preset.id === avatarId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAvatarId(preset.id)}
                        className={`relative flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                          selected
                            ? `ring-2 ${preset.ringClass}`
                            : "border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${preset.bgGradient} text-base shadow-xs`}
                        >
                          {preset.symbol}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs font-bold text-slate-900 dark:text-white leading-tight">
                            {preset.name}
                          </span>
                          <span className="block text-[10.5px] text-slate-500 dark:text-slate-400 leading-tight mt-0.5">
                            {preset.subtitle}
                          </span>
                        </span>
                        {selected && (
                          <span className="absolute top-1.5 right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white">
                            <Check className="size-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label
                    htmlFor="onboarding-school"
                    className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                  >
                    <School className="size-3.5 text-blue-600" />
                    <span>Nama Tempat Mengajar</span>
                  </label>
                  <Input
                    id="onboarding-school"
                    value={teachingPlaceName}
                    onChange={(e) => setTeachingPlaceName(e.target.value)}
                    disabled={isSaving || isJoinedSchool}
                    placeholder="cth: SMA Negeri 1 Harapan"
                    inputSize="sm"
                  />
                  {isJoinedSchool && (
                    <span className="text-[10.5px] text-slate-500">
                      Mengikuti sekolah yang sudah Anda pilih saat pendaftaran.
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-jenjang"
                    className="text-xs font-bold text-slate-700 dark:text-slate-200 block"
                  >
                    Jenjang
                  </label>
                  <select
                    id="onboarding-jenjang"
                    value={jenjang}
                    disabled={isSaving || isJoinedSchool}
                    onChange={(e) => {
                      const nextJenjang = e.target.value as WizardSchoolJenjang;
                      setJenjang(nextJenjang);
                      setMenitPerJp(getDefaultMinutesPerJp(nextJenjang));
                      const nextGrades = getGradeLevelsByJenjang(nextJenjang);
                      if (!nextGrades.includes(tingkat)) {
                        setTingkat(nextGrades[0] ?? "");
                      }
                    }}
                    className="h-9.5 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                  >
                    {JENJANG_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                  <BookOpen className="size-3.5 text-blue-600" />
                  <span>Pilih Mata Pelajaran Utama</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {SUBJECT_PRESETS.map((subject) => {
                    const active = mataPelajaran.trim().toLowerCase() === subject.toLowerCase();
                    return (
                      <button
                        key={subject}
                        type="button"
                        onClick={() => setMataPelajaran(subject)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          active
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                        }`}
                      >
                        {subject}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="onboarding-mapel"
                  className="text-xs font-bold text-slate-700 dark:text-slate-200 block"
                >
                  Atau Tulis Mata Pelajaran Lainnya
                </label>
                <Input
                  id="onboarding-mapel"
                  value={mataPelajaran}
                  onChange={(e) => setMataPelajaran(e.target.value)}
                  disabled={isSaving}
                  placeholder="cth: Fisika, PJOK, Ekonomi"
                  inputSize="sm"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <form id="onboarding-step3-form" onSubmit={handleComplete} className="space-y-4">
              <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 p-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <GraduationCap className="size-4 text-blue-600 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200 truncate">
                    <strong>{teachingPlaceName}</strong> • {mataPelajaran}
                  </span>
                </div>
                <span className="shrink-0 font-bold text-blue-700 dark:text-blue-400">
                  {jenjang}
                </span>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="onboarding-class-name"
                  className="text-xs font-bold text-slate-700 dark:text-slate-200 block"
                >
                  Nama Kelas Pertama
                </label>
                <Input
                  id="onboarding-class-name"
                  value={namaKelas}
                  onChange={(e) => setNamaKelas(e.target.value)}
                  disabled={isSaving}
                  placeholder={classPlaceholder}
                  inputSize="sm"
                  autoFocus
                />
              </div>

              <div>
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block mb-2">
                  Tingkat Kelas ({jenjang})
                </span>
                <div className="flex flex-wrap gap-2">
                  {availableGrades.map((grade) => {
                    const selected = activeTingkat === grade;
                    return (
                      <button
                        key={grade}
                        type="button"
                        onClick={() => setTingkat(grade)}
                        className={`min-w-[46px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          selected
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                        }`}
                      >
                        {grade}
                      </button>
                    );
                  })}
                </div>
              </div>

              <JpDurationInputs
                jpPerMinggu={jpPerMinggu}
                menitPerJp={menitPerJp}
                onJpChange={setJpPerMinggu}
                onMenitChange={setMenitPerJp}
                disabled={isSaving}
                idPrefix="onboarding"
              />
            </form>
          )}
        </div>

        {/* Footer — Consistent Back, Skip, and Primary CTA */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50/80 dark:bg-slate-800/40 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {step > 1 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isSaving}
                onClick={() => {
                  setErrorMessage(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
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

          {step === 1 && (
            <Button type="button" variant="cobalt" size="sm" onClick={handleNextStep1} className="gap-1.5">
              <span>Lanjut ke Mata Pelajaran</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}

          {step === 2 && (
            <Button type="button" variant="cobalt" size="sm" onClick={handleNextStep2} className="gap-1.5">
              <span>Lanjut ke Buat Kelas</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}

          {step === 3 && (
            <Button
              type="submit"
              form="onboarding-step3-form"
              variant="cobalt"
              size="sm"
              isLoading={isSaving}
              className="gap-1.5"
            >
              <span>Simpan &amp; Mulai Mengajar</span>
              <Check className="size-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TeacherOnboardingGate({
  user,
  classesCount,
}: {
  user: ShellUser;
  classesCount: number;
}) {
  const shouldAutoOpen = shouldShowTeacherOnboarding({
    role: user.role,
    onboardingCompletedAt: user.onboarding_completed_at,
    classesCount,
  });

  const [isOpen, setIsOpen] = React.useState(shouldAutoOpen);

  return (
    <TeacherOnboardingModal
      user={user}
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
    />
  );
}
