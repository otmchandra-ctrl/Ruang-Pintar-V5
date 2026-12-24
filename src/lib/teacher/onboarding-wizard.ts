import {
  validateScheduleDraftRows,
  type ScheduleDraftSession,
} from "./schedules.ts";

export type WizardSchoolJenjang = "SD" | "SMP" | "SMA" | "SMK" | "UMUM";

export type AvatarPresetId =
  | "kapten-kosmik"
  | "insinyur-orbit"
  | "profesor-nebula"
  | "pionir-surya"
  | "navigator-bintang"
  | "kadet-galaksi";

export interface AvatarPreset {
  id: AvatarPresetId;
  name: string;
  subtitle: string;
  symbol: string;
  bgGradient: string;
  ringClass: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: "kapten-kosmik",
    name: "Kapten Kosmik",
    subtitle: "Pemimpin Belajar",
    symbol: "🚀",
    bgGradient: "from-blue-600 via-indigo-600 to-slate-900",
    ringClass: "ring-blue-600 border-blue-500 bg-blue-50/70 dark:bg-blue-950/35",
  },
  {
    id: "insinyur-orbit",
    name: "Insinyur Orbit",
    subtitle: "Pakar Teknologi",
    symbol: "🛰️",
    bgGradient: "from-emerald-600 via-teal-700 to-slate-900",
    ringClass: "ring-emerald-600 border-emerald-500 bg-emerald-50/70 dark:bg-emerald-950/35",
  },
  {
    id: "profesor-nebula",
    name: "Profesor Nebula",
    subtitle: "Peneliti Kurikulum",
    symbol: "🦉",
    bgGradient: "from-purple-600 via-violet-700 to-slate-900",
    ringClass: "ring-purple-600 border-purple-500 bg-purple-50/70 dark:bg-purple-950/35",
  },
  {
    id: "pionir-surya",
    name: "Pionir Surya",
    subtitle: "Inovator Kelas",
    symbol: "☀️",
    bgGradient: "from-amber-500 via-orange-600 to-slate-900",
    ringClass: "ring-amber-500 border-amber-500 bg-amber-50/70 dark:bg-amber-950/35",
  },
  {
    id: "navigator-bintang",
    name: "Navigator Bintang",
    subtitle: "Pemandu Siswa",
    symbol: "🌠",
    bgGradient: "from-sky-500 via-cyan-600 to-slate-900",
    ringClass: "ring-sky-500 border-sky-500 bg-sky-50/70 dark:bg-sky-950/35",
  },
  {
    id: "kadet-galaksi",
    name: "Kadet Galaksi",
    subtitle: "Penjelajah Ilmu",
    symbol: "🪐",
    bgGradient: "from-rose-500 via-pink-600 to-slate-900",
    ringClass: "ring-rose-500 border-rose-500 bg-rose-50/70 dark:bg-rose-950/35",
  },
];

export const SUBJECT_PRESETS: string[] = [
  "Matematika",
  "Bahasa Indonesia",
  "Bahasa Inggris",
  "IPA",
  "IPS",
  "Informatika",
  "Pendidikan Pancasila",
  "Seni Budaya",
];

export const JENJANG_OPTIONS: Array<{ value: WizardSchoolJenjang; label: string }> = [
  { value: "SD", label: "SD / MI" },
  { value: "SMP", label: "SMP / MTs" },
  { value: "SMA", label: "SMA / MA" },
  { value: "SMK", label: "SMK" },
  { value: "UMUM", label: "Umum / Bimbel" },
];

/**
 * Resolves an avatar preset by ID, safely falling back to kapten-kosmik.
 */
export function getAvatarPreset(avatarId: string | null | undefined): AvatarPreset {
  const found = AVATAR_PRESETS.find((item) => item.id === avatarId);
  return found ?? AVATAR_PRESETS[0];
}

/**
 * Returns level options tailored to the chosen school level (SD, SMP, SMA/SMK, UMUM).
 */
export function getGradeLevelsByJenjang(
  jenjang: WizardSchoolJenjang | null | undefined
): string[] {
  switch (jenjang) {
    case "SD":
      return ["1", "2", "3", "4", "5", "6"];
    case "SMP":
      return ["7", "8", "9"];
    case "SMA":
    case "SMK":
      return ["X", "XI", "XII"];
    default:
      return ["1", "2", "3", "4", "5", "6", "7", "8", "9", "X", "XI", "XII"];
  }
}

/**
 * Determines whether the 3-step onboarding wizard should open on /dashboard.
 */
export function shouldShowTeacherOnboarding(input: {
  role: "TEACHER" | "GUARDIAN";
  onboardingCompletedAt: string | null | undefined;
  classesCount: number;
}): boolean {
  return (
    input.role === "TEACHER" &&
    !input.onboardingCompletedAt &&
    input.classesCount === 0
  );
}

export interface OnboardingStudentDraft {
  nama_lengkap: string;
  nisn?: string | null;
  jenis_kelamin?: "L" | "P" | null;
}

export interface OnboardingWizardPayload {
  avatarId: string;
  teachingPlaceName: string;
  jenjang: WizardSchoolJenjang;
  mataPelajaran: string;
  namaKelas: string;
  tingkat: string;
  jpPerMinggu?: number;
  menitPerJp?: number;
  schedules?: ScheduleDraftSession[];
  students?: OnboardingStudentDraft[];
}

/**
 * Validates all onboarding wizard steps (including optional Step 4 schedules) before saving.
 */
export function validateOnboardingWizardPayload(input: OnboardingWizardPayload): {
  valid: boolean;
  error: string | null;
} {
  if (input.teachingPlaceName.trim().length < 2) {
    return { valid: false, error: "Nama tempat mengajar minimal 2 karakter." };
  }

  if (input.mataPelajaran.trim().length < 2) {
    return { valid: false, error: "Pilih atau tulis mata pelajaran minimal 2 karakter." };
  }

  if (input.namaKelas.trim().length < 2) {
    return { valid: false, error: "Nama kelas minimal 2 karakter." };
  }

  if (
    input.jpPerMinggu !== undefined &&
    (!Number.isInteger(input.jpPerMinggu) || input.jpPerMinggu < 1 || input.jpPerMinggu > 40)
  ) {
    return { valid: false, error: "Beban JP per minggu harus antara 1 sampai 40 JP." };
  }

  if (
    input.menitPerJp !== undefined &&
    (!Number.isInteger(input.menitPerJp) || input.menitPerJp < 15 || input.menitPerJp > 120)
  ) {
    return { valid: false, error: "Durasi per JP harus antara 15 sampai 120 menit." };
  }

  if (input.schedules && input.schedules.length > 0) {
    const scheduleCheck = validateScheduleDraftRows(input.schedules);
    if (!scheduleCheck.valid) {
      return scheduleCheck;
    }
  }

  if (input.students && input.students.length > 0) {
    if (input.students.length > 150) {
      return {
        valid: false,
        error: "Maksimal impor awal 150 siswa per kelas.",
      };
    }
    for (const student of input.students) {
      if (!student.nama_lengkap || student.nama_lengkap.trim().length < 2) {
        return {
          valid: false,
          error: "Setiap nama siswa minimal 2 karakter.",
        };
      }
    }
  }

  return { valid: true, error: null };
}
