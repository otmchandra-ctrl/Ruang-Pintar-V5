export type MaterialType = "MODUL" | "SLIDE" | "LKPD" | "VIDEO" | "TAUTAN";
export type MaterialStatus = "DRAFT" | "TERPUBLIKASI";

export interface MaterialTypeOption {
  value: MaterialType;
  label: string;
  badgeClass: string;
}

export const MATERIAL_TYPE_OPTIONS: MaterialTypeOption[] = [
  {
    value: "MODUL",
    label: "Modul Ajar",
    badgeClass:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
  },
  {
    value: "SLIDE",
    label: "Slide Presentasi",
    badgeClass:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800",
  },
  {
    value: "LKPD",
    label: "LKPD / Lembar Kerja",
    badgeClass:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
  },
  {
    value: "VIDEO",
    label: "Video Ajar",
    badgeClass:
      "bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
  },
  {
    value: "TAUTAN",
    label: "Tautan Referensi",
    badgeClass:
      "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
  },
];

export interface LearningMaterialRow {
  id: string;
  class_id: string;
  judul: string;
  bab_topik?: string | null;
  tipe: MaterialType;
  tautan_url?: string | null;
  ringkasan?: string | null;
  status: MaterialStatus;
  created_at?: string;
}

export interface MaterialValidationInput {
  classId: string;
  judul: string;
  babTopik?: string | null;
  tipe: MaterialType;
  tautanUrl?: string | null;
  ringkasan?: string | null;
  status: MaterialStatus;
}

const VALID_TYPES = new Set<MaterialType>(["MODUL", "SLIDE", "LKPD", "VIDEO", "TAUTAN"]);
const VALID_STATUSES = new Set<MaterialStatus>(["DRAFT", "TERPUBLIKASI"]);

/**
 * Validates learning material metadata and restricts external URLs to http/https schemes.
 */
export function validateMaterialInput(input: MaterialValidationInput): {
  valid: boolean;
  error: string | null;
} {
  if (!input.classId.trim()) {
    return { valid: false, error: "Pilih kelas untuk materi ini terlebih dahulu." };
  }

  if (input.judul.trim().length < 2) {
    return { valid: false, error: "Judul materi minimal 2 karakter." };
  }

  if (!VALID_TYPES.has(input.tipe)) {
    return { valid: false, error: "Jenis materi tidak valid." };
  }

  if (!VALID_STATUSES.has(input.status)) {
    return { valid: false, error: "Status publikasi materi tidak valid." };
  }

  const trimmedUrl = input.tautanUrl?.trim() || "";
  if (trimmedUrl.length > 0) {
    try {
      const parsed = new URL(trimmedUrl);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return {
          valid: false,
          error: "Tautan materi wajib diawali dengan https:// atau http://.",
        };
      }
    } catch {
      return {
        valid: false,
        error: "Format tautan URL tidak valid (contoh: https://drive.google.com/...).",
      };
    }
  }

  return { valid: true, error: null };
}

/**
 * Summarizes published and draft learning material counts across classes.
 */
export function summarizeMaterialsByClass(
  materials: Array<Pick<LearningMaterialRow, "id" | "class_id" | "judul" | "tipe" | "status">>
): {
  totalPublished: number;
  totalDraft: number;
  perClassCount: Map<string, number>;
} {
  let totalPublished = 0;
  let totalDraft = 0;
  const perClassCount = new Map<string, number>();

  for (const item of materials) {
    if (item.status === "TERPUBLIKASI") totalPublished++;
    else totalDraft++;
    perClassCount.set(item.class_id, (perClassCount.get(item.class_id) ?? 0) + 1);
  }

  return { totalPublished, totalDraft, perClassCount };
}
