"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Check,
  GraduationCap,
  School,
  Sparkles,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useWorkspaceToast } from "@/components/ui/workspace-toast";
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
import {
  calculateEndTime,
  computeTotalJpFromSessions,
  validateScheduleDraftRows,
  type ScheduleDraftSession,
} from "@/lib/teacher/schedules";
import { ScheduleSessionBuilder } from "@/components/teacher/ScheduleSessionBuilder";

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
  const [step, setStep] = React.useState<1 | 2 | 3 | 4>(1);

  const initialJenjang: WizardSchoolJenjang = user.school_jenjang ?? "SMA";
  const initialMenit = getDefaultMinutesPerJp(initialJenjang);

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
  const [menitPerJp, setMenitPerJp] = React.useState<number>(initialMenit);

  const [scheduleDrafts, setScheduleDrafts] = React.useState<ScheduleDraftSession[]>([
    {
      hari: "SENIN",
      jamKeMulai: 1,
      jamKeSelesai: 2,
      jamMulai: "08:00",
      jamSelesai: calculateEndTime("08:00", 2, initialMenit),
    },
  ]);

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
  const activeAvatar = getAvatarPreset(avatarId);

  const handleMenitChange = (nextMenit: number) => {
    const safeMenit = Math.max(15, Math.min(120, nextMenit || 45));
    setMenitPerJp(safeMenit);
    setScheduleDrafts((prev) =>
      prev.map((row) => ({
        ...row,
        jamSelesai: calculateEndTime(
          row.jamMulai,
          Math.max(1, row.jamKeSelesai - row.jamKeMulai + 1),
          safeMenit
        ),
      }))
    );
  };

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

  const handleNextStep3 = () => {
    setErrorMessage(null);
    if (namaKelas.trim().length < 2) {
      setErrorMessage("Nama kelas minimal 2 karakter (contoh: X IPA 1 atau 7A).");
      return;
    }
    setStep(4);
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (namaKelas.trim().length < 2) {
      setErrorMessage("Nama kelas minimal 2 karakter.");
      setStep(3);
      return;
    }

    if (scheduleDrafts.length > 0) {
      const check = validateScheduleDraftRows(scheduleDrafts);
      if (!check.valid) {
        setErrorMessage(check.error);
        return;
      }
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
        jpPerMinggu: computeTotalJpFromSessions(scheduleDrafts, 2),
        menitPerJp,
        schedules: scheduleDrafts,
      });

      if (!result.ok) {
        setErrorMessage(result.error || "Gagal menyimpan persiapan mengajar.");
        return;
      }

      toast.success(
        "Ruang mengajar siap dipakai!",
        `Kelas ${namaKelas.trim()} & jadwal mengajar Anda sudah aktif di Dashboard.`
      );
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
      toast.info(
        "Persiapan awal dilewati",
        "Anda dapat membuat kelas dan jadwal kapan saja melalui menu Kelas Saya."
      );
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
        : "cth: XI IPA 1";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 sm:px-6 pt-5 pb-4 border-b border-slate-100 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 text-[13px] font-semibold tracking-[0.04em] text-[#2563EB] dark:text-blue-400">
              <Sparkles className="size-3.5" />
              <span>Langkah {step} dari 4</span>
            </div>
            <h2
              id="teacher-onboarding-title"
              className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white"
            >
              Persiapan Ruang Mengajar
            </h2>
            <p className="text-[13px] text-slate-600 dark:text-slate-400">
              Siapkan sekolah, kelas, dan jadwal pertama Anda agar dashboard siap dipakai langsung.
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

        {/* 4-Step Visual Progress Bar */}
        <div className="px-5 sm:px-6 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {[
            { num: 1, label: "1. Sekolah" },
            { num: 2, label: "2. Mapel" },
            { num: 3, label: "3. Kelas" },
            { num: 4, label: "4. Jadwal" },
          ].map((item) => {
            const isActive = step === item.num;
            const isDone = step > item.num;
            return (
              <div
                key={item.num}
                className={`rounded-xl px-2 py-1.5 text-[13px] font-semibold border transition-colors text-center truncate ${
                  isActive
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : isDone
                      ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
                      : "bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400 border-slate-200/70 dark:border-slate-700"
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
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] font-medium text-rose-800"
            >
              <AlertCircle className="size-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: Sekolah & Tempat Mengajar utama, Avatar ringkas di bawah */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-blue-100 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-4 space-y-3">
                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-school"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 flex items-center gap-1.5"
                  >
                    <School className="size-4 text-blue-600" />
                    <span>Nama Tempat Mengajar / Sekolah</span>
                  </label>
                  <Input
                    id="onboarding-school"
                    value={teachingPlaceName}
                    onChange={(e) => setTeachingPlaceName(e.target.value)}
                    disabled={isSaving || isJoinedSchool}
                    placeholder="cth: SMA PGRI 1 Bekasi atau Bimbel Mandiri"
                    inputSize="default"
                    autoFocus={!isJoinedSchool}
                  />
                  {isJoinedSchool && (
                    <span className="text-[13px] text-slate-600 dark:text-slate-400 block">
                      Mengikuti sekolah yang sudah Anda pilih saat pendaftaran.
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="onboarding-jenjang"
                    className="text-[13px] font-semibold text-slate-800 dark:text-slate-100 block"
                  >
                    Jenjang Pendidikan
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                    {JENJANG_OPTIONS.map((opt) => {
                      const active = jenjang === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          disabled={isSaving || isJoinedSchool}
                          onClick={() => {
                            const nextJenjang = opt.value;
                            setJenjang(nextJenjang);
                            handleMenitChange(getDefaultMinutesPerJp(nextJenjang));
                            const nextGrades = getGradeLevelsByJenjang(nextJenjang);
                            if (!nextGrades.includes(tingkat)) {
                              setTingkat(nextGrades[0] ?? "");
                            }
                          }}
                          className={`py-2 px-2 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer disabled:opacity-60 ${
                            active
                              ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                              : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Avatar kompak & sekunder */}
              <div className="pt-1 space-y-2">
                <div className="flex items-center justify-between text-[13px]">
                  <span className="font-semibold text-slate-600 dark:text-slate-300">
                    Avatar Profil (Opsional)
                  </span>
                  <span className="font-semibold text-blue-600 dark:text-blue-400">
                    {activeAvatar.name}
                  </span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_PRESETS.map((preset) => {
                    const selected = preset.id === avatarId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setAvatarId(preset.id)}
                        title={`${preset.name} — ${preset.subtitle}`}
                        aria-label={`Pilih avatar ${preset.name}`}
                        className={`relative flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br ${preset.bgGradient} text-lg transition-all cursor-pointer ${
                          selected
                            ? "ring-2 ring-blue-600 ring-offset-2 dark:ring-offset-slate-900 scale-105"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      >
                        <span aria-hidden="true">{preset.symbol}</span>
                        {selected && (
                          <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-blue-600 text-white border border-white dark:border-slate-900">
                            <Check className="size-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Mata Pelajaran */}
          {step === 2 && (
            <div className="space-y-3">
              <div>
                <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 mb-2">
                  <BookOpen className="size-3.5 text-blue-600" />
                  <span>Pilih Mata Pelajaran Utama</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {SUBJECT_PRESETS.map((subject) => {
                    const active =
                      mataPelajaran.trim().toLowerCase() === subject.toLowerCase();
                    return (
                      <button
                        key={subject}
                        type="button"
                        onClick={() => setMataPelajaran(subject)}
                        className={`px-3 py-1.5 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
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
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 block"
                >
                  Atau Tulis Mata Pelajaran Lainnya
                </label>
                <Input
                  id="onboarding-mapel"
                  value={mataPelajaran}
                  onChange={(e) => setMataPelajaran(e.target.value)}
                  disabled={isSaving}
                  placeholder="cth: Fisika, PJOK, Ekonomi"
                  inputSize="default"
                />
              </div>
            </div>
          )}

          {/* STEP 3: Kelas Pertama (Bersih & Rapi) */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 p-3 flex items-center justify-between gap-3 text-[13px]">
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
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 block"
                >
                  Nama Kelas Pertama
                </label>
                <Input
                  id="onboarding-class-name"
                  value={namaKelas}
                  onChange={(e) => setNamaKelas(e.target.value)}
                  disabled={isSaving}
                  placeholder={classPlaceholder}
                  inputSize="default"
                  autoFocus
                />
              </div>

              <div>
                <span className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 block mb-2">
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
                        className={`min-w-[46px] px-3 py-1.5 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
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

              <div className="space-y-1.5">
                <label
                  htmlFor="onboarding-menit-jp"
                  className="text-[13px] font-semibold text-slate-700 dark:text-slate-200 block"
                >
                  Durasi 1 Jam Pelajaran (JP)
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  {MENIT_PRESETS.map((preset) => {
                    const active = menitPerJp === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => handleMenitChange(preset)}
                        className={`px-3.5 h-9.5 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
                          active
                            ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                            : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-300"
                        }`}
                      >
                        {preset} Menit
                      </button>
                    );
                  })}
                  <div className="flex items-center gap-1.5">
                    <Input
                      id="onboarding-menit-jp"
                      type="number"
                      min={15}
                      max={120}
                      value={menitPerJp || ""}
                      onChange={(e) => {
                        const parsed = Number.parseInt(e.target.value, 10);
                        handleMenitChange(Number.isFinite(parsed) ? parsed : 45);
                      }}
                      className="w-20 text-center num font-bold"
                      inputSize="sm"
                      aria-label="Durasi menit kustom"
                    />
                    <span className="text-[13px] text-slate-600 dark:text-slate-400">menit</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 4: Jadwal Mengajar Pertama (Gaya Gambar 3 yang Lebih Rapi + 24 Jam WIB) */}
          {step === 4 && (
            <form id="onboarding-step4-form" onSubmit={handleComplete} className="space-y-3.5">
              <div className="rounded-2xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-100 dark:border-blue-900/50 p-3 flex items-center justify-between gap-3 text-[13px]">
                <div className="flex items-center gap-2 min-w-0">
                  <Calendar className="size-4 text-blue-600 shrink-0" />
                  <span className="text-slate-700 dark:text-slate-200 truncate">
                    <strong>{namaKelas}</strong> • {mataPelajaran}
                  </span>
                </div>
                <span className="shrink-0 font-semibold text-blue-700 dark:text-blue-400">
                  {menitPerJp} mnt/JP
                </span>
              </div>

              <ScheduleSessionBuilder
                sessions={scheduleDrafts}
                onChange={setScheduleDrafts}
                menitPerJp={menitPerJp}
                disabled={isSaving}
                allowEmpty
                idPrefix="onboarding-sched"
              />
            </form>
          )}
        </div>

        {/* Footer */}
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
                  setStep((prev) => (prev === 4 ? 3 : prev === 3 ? 2 : 1));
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
            <Button
              type="button"
              variant="cobalt"
              size="sm"
              onClick={handleNextStep1}
              className="gap-1.5"
            >
              <span>Lanjut ke Mapel</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}

          {step === 2 && (
            <Button
              type="button"
              variant="cobalt"
              size="sm"
              onClick={handleNextStep2}
              className="gap-1.5"
            >
              <span>Lanjut ke Buat Kelas</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}

          {step === 3 && (
            <Button
              type="button"
              variant="cobalt"
              size="sm"
              onClick={handleNextStep3}
              className="gap-1.5"
            >
              <span>Lanjut ke Jadwal</span>
              <ArrowRight className="size-3.5" />
            </Button>
          )}

          {step === 4 && (
            <Button
              type="submit"
              form="onboarding-step4-form"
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
