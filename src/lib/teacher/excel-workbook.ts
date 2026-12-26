import type ExcelJS from "exceljs";

type ExcelJSModuleShape = {
  Workbook?: new () => ExcelJS.Workbook;
  default?: ExcelJSModuleShape;
  ExcelJS?: ExcelJSModuleShape;
};

/**
 * Creates an ExcelJS Workbook instance safely across Node.js tests and Next.js server bundles.
 */
export async function createExcelWorkbook(): Promise<ExcelJS.Workbook> {
  const mod = (await import("exceljs")) as unknown as ExcelJSModuleShape;
  const WorkbookCtor =
    mod.Workbook ||
    mod.default?.Workbook ||
    mod.ExcelJS?.Workbook ||
    (globalThis as unknown as { ExcelJS?: ExcelJSModuleShape }).ExcelJS?.Workbook;

  if (!WorkbookCtor) {
    throw new Error("Engine ExcelJS gagal diinisialisasi.");
  }

  return new WorkbookCtor();
}

/**
 * Cleans an Excel worksheet tab name (<= 31 chars, no forbidden characters).
 */
export function sanitizeWorksheetName(name: string, fallback = "Sheet1"): string {
  const cleaned = name.replace(/[\\/?*[\]:]/g, "-").trim();
  if (!cleaned || /^-+$/.test(cleaned)) return fallback;
  return cleaned.slice(0, 31);
}

/**
 * Ensures unique <= 31 char worksheet names when exporting multiple classes.
 */
export function buildUniqueWorksheetName(
  baseName: string,
  usedNames: Set<string>,
  fallback = "Sheet"
): string {
  const initial = sanitizeWorksheetName(baseName, fallback);
  if (!usedNames.has(initial.toLowerCase())) {
    usedNames.add(initial.toLowerCase());
    return initial;
  }

  for (let i = 2; i <= 99; i++) {
    const suffix = ` (${i})`;
    const candidate = `${initial.slice(0, 31 - suffix.length)}${suffix}`;
    if (!usedNames.has(candidate.toLowerCase())) {
      usedNames.add(candidate.toLowerCase());
      return candidate;
    }
  }

  const emergency = `${initial.slice(0, 24)}-${Date.now().toString().slice(-6)}`;
  usedNames.add(emergency.toLowerCase());
  return emergency.slice(0, 31);
}

/**
 * Cleans a download filename so it is safe across Content-Disposition headers and OS filesystems.
 */
export function sanitizeExcelFilename(name: string): string {
  const cleaned = name
    .replace(/[\\/:*?"<>|]/g, "_")
    .replace(/\s+/g, "_")
    .replace(/_+/g, "_")
    .trim();
  return cleaned || "Rekap_Ruang_Pintar.xlsx";
}

/**
 * Guards spreadsheet text cells against accidental formula evaluation (=, +, @, or -formulas)
 * while preserving benign single-dash placeholders ("-").
 */
export function sanitizeExcelTextCell(raw: string | null | undefined, emptyFallback = "-"): string {
  const str = (raw ?? "").trim();
  if (!str) return emptyFallback;
  if (str === "-") return "-";
  if (/^[=+@]/.test(str) || /^-[A-Za-z0-9(]/.test(str)) {
    return `'${str}`;
  }
  return str;
}
