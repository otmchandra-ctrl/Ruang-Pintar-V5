import type ExcelJS from "exceljs";
import {
  buildAttendancePerClassRecap,
  computeAttendanceRate,
  type AttendanceRecordRow,
  type AttendanceStatus,
  type TeachingSessionRow,
} from "./attendance.ts";
import type { ClassSummaryRow, StudentSummaryRow } from "./classes.ts";
import {
  buildUniqueWorksheetName,
  createExcelWorkbook,
  sanitizeExcelFilename,
  sanitizeExcelTextCell,
} from "./excel-workbook.ts";

export interface AttendanceExcelExportInput {
  classes: ClassSummaryRow[];
  students: StudentSummaryRow[];
  sessions: TeachingSessionRow[];
  records: AttendanceRecordRow[];
  teacherName?: string | null;
  targetClassId?: string | null;
}

export interface AttendanceExcelExportResult {
  filename: string;
  buffer: Buffer;
}

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FFE2E8F0" } },
  left: { style: "thin", color: { argb: "FFE2E8F0" } },
  bottom: { style: "thin", color: { argb: "FFE2E8F0" } },
  right: { style: "thin", color: { argb: "FFE2E8F0" } },
};

const HEADER_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: "FF1D4ED8" } },
  left: { style: "thin", color: { argb: "FF1D4ED8" } },
  bottom: { style: "thin", color: { argb: "FF1D4ED8" } },
  right: { style: "thin", color: { argb: "FF1D4ED8" } },
};

const STATUS_TO_CODE: Record<AttendanceStatus, string> = {
  HADIR: "H",
  TERLAMBAT: "T",
  SAKIT: "S",
  IZIN: "I",
  ALPA: "A",
};

function getExcelColumnLetter(colNumber: number): string {
  let temp = colNumber;
  let letter = "";
  while (temp > 0) {
    const rem = (temp - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    temp = Math.floor((temp - 1) / 26);
  }
  return letter;
}

function getStatusCellStyle(code: string): {
  textArgb: string;
  fillArgb?: string;
  bold?: boolean;
} {
  switch (code) {
    case "H":
      return { textArgb: "FF15803D", fillArgb: "FFF0FDF4", bold: true };
    case "T":
      return { textArgb: "FFC2410C", fillArgb: "FFFFF7ED", bold: true };
    case "S":
      return { textArgb: "FF0369A1", fillArgb: "FFF0F9FF", bold: true };
    case "I":
      return { textArgb: "FF4338CA", fillArgb: "FFEEF2FF", bold: true };
    case "A":
      return { textArgb: "FFBE123C", fillArgb: "FFFFF1F2", bold: true };
    default:
      return { textArgb: "FF94A3B8" };
  }
}

function sortSessionsChronologically(
  sessions: TeachingSessionRow[]
): TeachingSessionRow[] {
  return [...sessions].sort((a, b) => {
    const byDate = a.tanggal.localeCompare(b.tanggal);
    if (byDate !== 0) return byDate;
    return a.jam_mulai.localeCompare(b.jam_mulai);
  });
}

function buildSessionDateLabels(sessions: TeachingSessionRow[]): string[] {
  const totalsByDate = new Map<string, number>();
  for (const s of sessions) {
    totalsByDate.set(s.tanggal, (totalsByDate.get(s.tanggal) || 0) + 1);
  }

  const seenByDate = new Map<string, number>();
  return sessions.map((s) => {
    const [, mm = "00", dd = "00"] = s.tanggal.split("-");
    const base = `${dd}/${mm}`;
    const totalSameDay = totalsByDate.get(s.tanggal) || 1;
    if (totalSameDay <= 1) return base;
    const count = (seenByDate.get(s.tanggal) || 0) + 1;
    seenByDate.set(s.tanggal, count);
    return `${base} #${count}`;
  });
}

function evaluateAchievementLabel(rate: number | null): string {
  if (rate === null) return "Belum Ada Sesi";
  if (rate >= 90) return "Sangat Baik";
  if (rate >= 75) return "Baik";
  return "Perlu Perhatian";
}

function styleBanner(
  ws: ExcelJS.Worksheet,
  lastColLetter: string,
  title: string,
  subtitle: string
) {
  ws.mergeCells(`A2:${lastColLetter}2`);
  const titleCell = ws.getCell("A2");
  titleCell.value = title;
  titleCell.font = {
    name: "Segoe UI",
    size: 14,
    bold: true,
    color: { argb: "FF1E293B" },
  };
  titleCell.alignment = { horizontal: "center", vertical: "middle" };

  ws.mergeCells(`A3:${lastColLetter}3`);
  const subCell = ws.getCell("A3");
  subCell.value = subtitle;
  subCell.font = {
    name: "Segoe UI",
    size: 10,
    bold: true,
    color: { argb: "FF64748B" },
  };
  subCell.alignment = { horizontal: "center", vertical: "middle" };
}

function populateClassMatrixSheet(
  ws: ExcelJS.Worksheet,
  params: {
    cls: ClassSummaryRow;
    students: StudentSummaryRow[];
    sessions: TeachingSessionRow[];
    records: AttendanceRecordRow[];
    teacherName: string;
  }
) {
  const sortedSessions = sortSessionsChronologically(params.sessions);
  const dateLabels = buildSessionDateLabels(sortedSessions);
  const sessionCount = sortedSessions.length;
  const totalColumns = 11 + sessionCount;
  const lastColLetter = getExcelColumnLetter(totalColumns);

  ws.columns = [
    { width: 6 },
    { width: 16 },
    { width: 32 },
    ...sortedSessions.map(() => ({ width: 8 })),
    { width: 11 },
    { width: 13 },
    { width: 11 },
    { width: 11 },
    { width: 11 },
    { width: 12 },
    { width: 14 },
    { width: 19 },
  ];

  styleBanner(
    ws,
    lastColLetter,
    "REKAPITULASI PRESENSI PEMBELAJARAN KELAS",
    "RUANG PINTAR — PLATFORM ADMINISTRASI GURU & SEKOLAH"
  );

  const metaLabelFont = {
    name: "Segoe UI",
    size: 10,
    bold: true,
    color: { argb: "FF475569" },
  };
  const metaValFont = {
    name: "Segoe UI",
    size: 10,
    bold: false,
    color: { argb: "FF0F172A" },
  };

  ws.getCell("B5").value = "Kelas / Rombel:";
  ws.getCell("B5").font = metaLabelFont;
  ws.getCell("C5").value = sanitizeExcelTextCell(params.cls.nama_kelas);
  ws.getCell("C5").font = metaValFont;

  ws.getCell("B6").value = "Mata Pelajaran:";
  ws.getCell("B6").font = metaLabelFont;
  ws.getCell("C6").value = sanitizeExcelTextCell(params.cls.mata_pelajaran);
  ws.getCell("C6").font = metaValFont;

  ws.getCell("B7").value = "Guru Pengampu:";
  ws.getCell("B7").font = metaLabelFont;
  ws.getCell("C7").value = sanitizeExcelTextCell(params.teacherName);
  ws.getCell("C7").font = metaValFont;

  ws.getCell("B8").value = "Tahun Ajaran:";
  ws.getCell("B8").font = metaLabelFont;
  ws.getCell("C8").value = sanitizeExcelTextCell(params.cls.tahun_ajaran);
  ws.getCell("C8").font = metaValFont;

  const overallRate = computeAttendanceRate(params.records);

  ws.mergeCells("E5:F5");
  ws.getCell("E5").value = "Total Siswa:";
  ws.getCell("E5").font = metaLabelFont;
  ws.mergeCells("G5:I5");
  ws.getCell("G5").value = `${params.students.length} Siswa`;
  ws.getCell("G5").font = metaValFont;

  ws.mergeCells("E6:F6");
  ws.getCell("E6").value = "Sesi Diabsen:";
  ws.getCell("E6").font = metaLabelFont;
  ws.mergeCells("G6:I6");
  ws.getCell("G6").value = `${sessionCount} Sesi Tercatat`;
  ws.getCell("G6").font = metaValFont;

  ws.mergeCells("E7:F7");
  ws.getCell("E7").value = "Rerata Kehadiran:";
  ws.getCell("E7").font = metaLabelFont;
  ws.mergeCells("G7:I7");
  ws.getCell("G7").value = overallRate !== null ? `${overallRate}%` : "Belum Ada Sesi";
  ws.getCell("G7").font = metaValFont;

  const headers = [
    "No",
    "NISN",
    "Nama Siswa",
    ...dateLabels,
    "Hadir (H)",
    "Terlambat (T)",
    "Sakit (S)",
    "Izin (I)",
    "Alpa (A)",
    "Total Sesi",
    "% Kehadiran",
    "Status Capaian",
  ];

  const headerRow = ws.getRow(10);
  headerRow.height = 28;
  headers.forEach((h, i) => {
    const isDateCol = i >= 3 && i < 3 + sessionCount;
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = {
      name: "Segoe UI",
      size: 10,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: isDateCol ? "FF1E40AF" : "FF2563EB" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = HEADER_BORDER;
  });

  // Lookup map: sessionId:studentId -> status
  const recordLookup = new Map<string, AttendanceStatus>();
  for (const r of params.records) {
    recordLookup.set(`${r.session_id}:${r.student_id}`, r.status);
  }

  let rowIdx = 11;
  let totalH = 0;
  let totalT = 0;
  let totalS = 0;
  let totalI = 0;
  let totalA = 0;

  params.students.forEach((student, idx) => {
    let h = 0;
    let t = 0;
    let s = 0;
    let iCount = 0;
    let a = 0;
    let recordedForStudent = 0;

    const dateCodes = sortedSessions.map((ses) => {
      const status = recordLookup.get(`${ses.id}:${student.id}`);
      if (!status) return "-";
      recordedForStudent++;
      if (status === "HADIR") h++;
      else if (status === "TERLAMBAT") t++;
      else if (status === "SAKIT") s++;
      else if (status === "IZIN") iCount++;
      else if (status === "ALPA") a++;
      return STATUS_TO_CODE[status];
    });

    totalH += h;
    totalT += t;
    totalS += s;
    totalI += iCount;
    totalA += a;

    const studentRate =
      recordedForStudent > 0 ? Math.round(((h + t) / recordedForStudent) * 100) : null;

    const row = ws.getRow(rowIdx);
    row.height = 20;
    const isEven = idx % 2 === 1;
    const bgArgb = isEven ? "FFF8FAFC" : "FFFFFFFF";

    const values: Array<string | number> = [
      idx + 1,
      sanitizeExcelTextCell(student.nisn),
      sanitizeExcelTextCell(student.nama_lengkap, "Siswa"),
      ...dateCodes,
      h,
      t,
      s,
      iCount,
      a,
      recordedForStudent,
      studentRate !== null ? `${studentRate}%` : "-",
      evaluateAchievementLabel(studentRate),
    ];

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;

      const isDateCol = colIdx >= 3 && colIdx < 3 + sessionCount;
      if (isDateCol) {
        const style = getStatusCellStyle(String(val));
        cell.font = {
          name: "Segoe UI",
          size: 10,
          bold: Boolean(style.bold),
          color: { argb: style.textArgb },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: style.fillArgb ?? bgArgb },
        };
      } else {
        cell.font = {
          name: "Segoe UI",
          size: 10,
          color: { argb: "FF1E293B" },
        };
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: bgArgb },
        };
      }

      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal: colIdx === 2 ? "left" : "center",
        vertical: "middle",
      };
    });

    rowIdx++;
  });

  // Bottom Accumulation Summary Row
  const summaryRow = ws.getRow(rowIdx);
  summaryRow.height = 24;
  ws.mergeCells(`A${rowIdx}:C${rowIdx}`);
  summaryRow.getCell(1).value = `TOTAL AKUMULASI KELAS (${params.students.length} Siswa)`;

  const summaryStartCol = 4 + sessionCount;
  const summaryMap: Record<number, string | number> = {
    [summaryStartCol]: totalH,
    [summaryStartCol + 1]: totalT,
    [summaryStartCol + 2]: totalS,
    [summaryStartCol + 3]: totalI,
    [summaryStartCol + 4]: totalA,
    [summaryStartCol + 5]: sessionCount,
    [summaryStartCol + 6]: overallRate !== null ? `${overallRate}%` : "-",
    [summaryStartCol + 7]:
      overallRate !== null
        ? overallRate >= 85
          ? "Baik / Sangat Baik"
          : "Perlu Perhatian"
        : "Belum Ada Sesi",
  };

  for (let c = 1; c <= totalColumns; c++) {
    const cell = summaryRow.getCell(c);
    if (c >= summaryStartCol && summaryMap[c] !== undefined) {
      cell.value = summaryMap[c];
    }
    cell.font = {
      name: "Segoe UI",
      size: 10,
      bold: true,
      color: { argb: "FF0F172A" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FFE2E8F0" },
    };
    cell.border = {
      top: { style: "medium", color: { argb: "FF94A3B8" } },
      left: { style: "thin", color: { argb: "FFCBD5E1" } },
      bottom: { style: "medium", color: { argb: "FF94A3B8" } },
      right: { style: "thin", color: { argb: "FFCBD5E1" } },
    };
    cell.alignment = { horizontal: "center", vertical: "middle" };
  }

  const legendRow = ws.getRow(rowIdx + 2);
  legendRow.getCell(1).value =
    "Keterangan Kode: H = Hadir | T = Terlambat | S = Sakit | I = Izin | A = Alpa | - = Belum Diabsen";
  legendRow.getCell(1).font = {
    name: "Segoe UI",
    size: 9,
    italic: true,
    color: { argb: "FF64748B" },
  };
}

function populateJournalSheet(
  ws: ExcelJS.Worksheet,
  params: {
    classes: ClassSummaryRow[];
    sessions: TeachingSessionRow[];
    records: AttendanceRecordRow[];
  }
) {
  const classMap = new Map(params.classes.map((c) => [c.id, c]));
  const sortedSessions = sortSessionsChronologically(params.sessions);

  ws.columns = [
    { width: 6 },
    { width: 14 },
    { width: 15 },
    { width: 18 },
    { width: 34 },
    { width: 28 },
    { width: 22 },
    { width: 10 },
    { width: 12 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 14 },
  ];

  styleBanner(
    ws,
    "M",
    "JURNAL KEGIATAN BELAJAR MENGAJAR (KBM)",
    "RUANG PINTAR — REKAP SESI & MATERI PEMBELAJARAN"
  );

  const headers = [
    "No",
    "Tanggal",
    "Jam (WIB)",
    "Kelas",
    "Topik / Materi Jurnal",
    "Catatan Refleksi",
    "Mata Pelajaran",
    "Hadir (H)",
    "Terlambat (T)",
    "Sakit (S)",
    "Izin (I)",
    "Alpa (A)",
    "% Kehadiran",
  ];

  const headerRow = ws.getRow(5);
  headerRow.height = 26;
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = {
      name: "Segoe UI",
      size: 10,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = HEADER_BORDER;
  });

  sortedSessions.forEach((ses, idx) => {
    const cls = classMap.get(ses.class_id);
    const sesRecs = params.records.filter((r) => r.session_id === ses.id);
    let h = 0;
    let t = 0;
    let s = 0;
    let iCount = 0;
    let a = 0;
    for (const r of sesRecs) {
      if (r.status === "HADIR") h++;
      else if (r.status === "TERLAMBAT") t++;
      else if (r.status === "SAKIT") s++;
      else if (r.status === "IZIN") iCount++;
      else if (r.status === "ALPA") a++;
    }
    const rate = computeAttendanceRate(sesRecs);

    const row = ws.getRow(6 + idx);
    row.height = 20;
    const bgArgb = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

    const values: Array<string | number> = [
      idx + 1,
      ses.tanggal,
      `${ses.jam_mulai}-${ses.jam_selesai}`,
      sanitizeExcelTextCell(cls?.nama_kelas),
      sanitizeExcelTextCell(ses.topik_jurnal),
      sanitizeExcelTextCell(ses.catatan),
      sanitizeExcelTextCell(cls?.mata_pelajaran),
      h,
      t,
      s,
      iCount,
      a,
      rate !== null ? `${rate}%` : "-",
    ];

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = { name: "Segoe UI", size: 10, color: { argb: "FF1E293B" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: bgArgb },
      };
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal: colIdx === 4 || colIdx === 5 ? "left" : "center",
        vertical: "middle",
      };
    });
  });
}

function populateAllClassesSummarySheet(
  ws: ExcelJS.Worksheet,
  params: {
    classes: ClassSummaryRow[];
    students: StudentSummaryRow[];
    sessions: TeachingSessionRow[];
    records: AttendanceRecordRow[];
    teacherName: string;
  }
) {
  const recapList = buildAttendancePerClassRecap(
    params.classes,
    params.sessions,
    params.records
  );

  ws.columns = [
    { width: 6 },
    { width: 20 },
    { width: 28 },
    { width: 14 },
    { width: 14 },
    { width: 12 },
    { width: 10 },
    { width: 12 },
    { width: 10 },
    { width: 10 },
    { width: 10 },
    { width: 14 },
    { width: 19 },
  ];

  styleBanner(
    ws,
    "M",
    "RINGKASAN PRESENSI SELURUH KELAS",
    `RUANG PINTAR — GURU PENGAMPU: ${sanitizeExcelTextCell(params.teacherName).toUpperCase()}`
  );

  const headers = [
    "No",
    "Kelas",
    "Mata Pelajaran",
    "Tahun Ajaran",
    "Jumlah Siswa",
    "Total Sesi",
    "Hadir (H)",
    "Terlambat (T)",
    "Sakit (S)",
    "Izin (I)",
    "Alpa (A)",
    "% Kehadiran",
    "Status Capaian",
  ];

  const headerRow = ws.getRow(5);
  headerRow.height = 26;
  headers.forEach((h, i) => {
    const cell = headerRow.getCell(i + 1);
    cell.value = h;
    cell.font = {
      name: "Segoe UI",
      size: 10,
      bold: true,
      color: { argb: "FFFFFFFF" },
    };
    cell.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF2563EB" },
    };
    cell.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    cell.border = HEADER_BORDER;
  });

  recapList.forEach((item, idx) => {
    const cls = params.classes.find((c) => c.id === item.classId);
    const studentCount = params.students.filter((s) => s.class_id === item.classId).length;
    const row = ws.getRow(6 + idx);
    row.height = 20;
    const bgArgb = idx % 2 === 1 ? "FFF8FAFC" : "FFFFFFFF";

    const values: Array<string | number> = [
      idx + 1,
      sanitizeExcelTextCell(item.namaKelas),
      sanitizeExcelTextCell(item.mataPelajaran),
      sanitizeExcelTextCell(cls?.tahun_ajaran),
      studentCount,
      item.sessionsCount,
      item.hadir,
      item.terlambat,
      item.sakit,
      item.izin,
      item.alpa,
      item.attendanceRate !== null ? `${item.attendanceRate}%` : "-",
      evaluateAchievementLabel(item.attendanceRate),
    ];

    values.forEach((val, colIdx) => {
      const cell = row.getCell(colIdx + 1);
      cell.value = val;
      cell.font = { name: "Segoe UI", size: 10, color: { argb: "FF1E293B" } };
      cell.fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: bgArgb },
      };
      cell.border = THIN_BORDER;
      cell.alignment = {
        horizontal: colIdx === 1 || colIdx === 2 ? "left" : "center",
        vertical: "middle",
      };
    });
  });
}

/**
 * Generates an official styled .xlsx workbook matching Ruang Pintar V4 standards
 * (single-class matrix + journal sheet, or multi-class summary + journal + per-class sheets).
 */
export async function exportAttendanceRecapToExcel(
  input: AttendanceExcelExportInput
): Promise<AttendanceExcelExportResult> {
  const teacherName = input.teacherName?.trim() || "-";
  const targetClass =
    input.targetClassId && input.targetClassId !== "ALL"
      ? input.classes.find((c) => c.id === input.targetClassId) ?? null
      : null;

  const wb = await createExcelWorkbook();
  wb.creator = "Ruang Pintar — Platform Administrasi Guru & Sekolah";
  wb.created = new Date();
  wb.modified = new Date();

  const usedSheetNames = new Set<string>();
  const stamp = new Date().toISOString().slice(0, 10);

  if (targetClass) {
    const clsStudents = input.students.filter((s) => s.class_id === targetClass.id);
    const clsSessions = input.sessions.filter((s) => s.class_id === targetClass.id);
    const clsRecords = input.records.filter((r) => r.class_id === targetClass.id);

    const matrixSheetName = buildUniqueWorksheetName("Rekap Presensi", usedSheetNames);
    const ws = wb.addWorksheet(matrixSheetName);
    populateClassMatrixSheet(ws, {
      cls: targetClass,
      students: clsStudents,
      sessions: clsSessions,
      records: clsRecords,
      teacherName,
    });

    const journalSheetName = buildUniqueWorksheetName("Jurnal Mengajar", usedSheetNames);
    const journalWs = wb.addWorksheet(journalSheetName);
    populateJournalSheet(journalWs, {
      classes: [targetClass],
      sessions: clsSessions,
      records: clsRecords,
    });

    const rawBuffer = await wb.xlsx.writeBuffer();
    const buffer = Buffer.from(rawBuffer as ArrayBuffer);
    const filename = sanitizeExcelFilename(
      `Rekap_Presensi_${targetClass.nama_kelas}_${stamp}.xlsx`
    );
    return { filename, buffer };
  }

  const summarySheetName = buildUniqueWorksheetName("Ringkasan Kelas", usedSheetNames);
  const summaryWs = wb.addWorksheet(summarySheetName);
  populateAllClassesSummarySheet(summaryWs, {
    classes: input.classes,
    students: input.students,
    sessions: input.sessions,
    records: input.records,
    teacherName,
  });

  const journalSheetName = buildUniqueWorksheetName("Jurnal Mengajar", usedSheetNames);
  const journalWs = wb.addWorksheet(journalSheetName);
  populateJournalSheet(journalWs, {
    classes: input.classes,
    sessions: input.sessions,
    records: input.records,
  });

  for (const cls of input.classes) {
    const clsStudents = input.students.filter((s) => s.class_id === cls.id);
    const clsSessions = input.sessions.filter((s) => s.class_id === cls.id);
    const clsRecords = input.records.filter((r) => r.class_id === cls.id);

    const sheetName = buildUniqueWorksheetName(cls.nama_kelas, usedSheetNames, "Kelas");
    const ws = wb.addWorksheet(sheetName);
    populateClassMatrixSheet(ws, {
      cls,
      students: clsStudents,
      sessions: clsSessions,
      records: clsRecords,
      teacherName,
    });
  }

  const rawBuffer = await wb.xlsx.writeBuffer();
  const buffer = Buffer.from(rawBuffer as ArrayBuffer);
  const filename = sanitizeExcelFilename(`Rekap_Presensi_Semua_Kelas_${stamp}.xlsx`);
  return { filename, buffer };
}
