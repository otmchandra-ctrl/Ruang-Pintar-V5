import { describe, it } from "node:test";
import assert from "node:assert/strict";
import ExcelJS from "exceljs";
import { exportAttendanceRecapToExcel } from "./attendance-excel.ts";
import { sanitizeExcelFilename, sanitizeWorksheetName } from "./excel-workbook.ts";

describe("excel-workbook helpers", () => {
  it("membersihkan nama worksheet <= 31 karakter tanpa simbol terlarang Excel", () => {
    assert.equal(
      sanitizeWorksheetName("X IPA 1: Pemrograman/AI*2026 [Ganjil]").length <= 31,
      true
    );
    assert.equal(
      /[\\/?*[\]:]/.test(sanitizeWorksheetName("A/B\\C?D*E[F]:G")),
      false
    );
    assert.equal(sanitizeWorksheetName("///", "Fallback"), "Fallback");
  });

  it("membersihkan nama file unduhan agar aman untuk header Content-Disposition", () => {
    const safe = sanitizeExcelFilename('Rekap Presensi: X/IPA 1 "Ganjil".xlsx');
    assert.equal(/[\\/:*?"<>|\s]/.test(safe), false);
    assert.ok(safe.endsWith(".xlsx"));
  });
});

describe("exportAttendanceRecapToExcel", () => {
  const classes = [
    {
      id: "c1",
      nama_kelas: "X TO 1",
      mata_pelajaran: "Koding & Kecerdasan Artifisial",
      tahun_ajaran: "2026/2027",
    },
    {
      id: "c2",
      nama_kelas: "X DKV 2",
      mata_pelajaran: "Desain Grafis",
      tahun_ajaran: "2026/2027",
    },
  ];

  const students = [
    { id: "s1", class_id: "c1", nama_lengkap: "Ahmad Fauzi", nisn: "009111222" },
    { id: "s2", class_id: "c1", nama_lengkap: "Bela Kartika", nisn: "009111223" },
    { id: "s3", class_id: "c2", nama_lengkap: "Citra Dewi", nisn: "009111224" },
  ];

  const sessions = [
    {
      id: "ses-2",
      class_id: "c1",
      tanggal: "2026-12-08",
      jam_mulai: "09:00",
      jam_selesai: "10:30",
      topik_jurnal: "=SUM(A1)",
      catatan: "Kondusif",
      status: "SELESAI" as const,
    },
    {
      id: "ses-1",
      class_id: "c1",
      tanggal: "2026-12-07",
      jam_mulai: "07:00",
      jam_selesai: "08:30",
      topik_jurnal: "Logika Dasar",
      catatan: null,
      status: "SELESAI" as const,
    },
    {
      id: "ses-3",
      class_id: "c2",
      tanggal: "2026-12-09",
      jam_mulai: "10:30",
      jam_selesai: "12:00",
      topik_jurnal: "Tipografi",
      catatan: null,
      status: "SELESAI" as const,
    },
  ];

  const records = [
    { id: "r1", session_id: "ses-1", class_id: "c1", student_id: "s1", status: "HADIR" as const },
    { id: "r2", session_id: "ses-1", class_id: "c1", student_id: "s2", status: "SAKIT" as const },
    { id: "r3", session_id: "ses-2", class_id: "c1", student_id: "s1", status: "TERLAMBAT" as const },
    { id: "r4", session_id: "ses-2", class_id: "c1", student_id: "s2", status: "ALPA" as const },
    { id: "r5", session_id: "ses-3", class_id: "c2", student_id: "s3", status: "HADIR" as const },
  ];

  it("menghasilkan workbook .xlsx per kelas bergaya V4 (kop, matriks tanggal berwarna, total, & sheet jurnal)", async () => {
    const res = await exportAttendanceRecapToExcel({
      classes,
      students,
      sessions,
      records,
      teacherName: "Chandra Wijaya",
      targetClassId: "c1",
    });

    assert.ok(res.filename.startsWith("Rekap_Presensi_X_TO_1_"));
    assert.ok(res.filename.endsWith(".xlsx"));
    assert.ok(res.buffer.length > 0);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.buffer as unknown as Parameters<ExcelJS.Workbook["xlsx"]["load"]>[0]);

    const ws = wb.getWorksheet("Rekap Presensi");
    assert.ok(ws, "Sheet Rekap Presensi harus ada");
    assert.equal(ws.getCell("A2").value, "REKAPITULASI PRESENSI PEMBELAJARAN KELAS");
    assert.equal(ws.getCell("C5").value, "X TO 1");
    assert.equal(ws.getCell("C6").value, "Koding & Kecerdasan Artifisial");
    assert.equal(ws.getCell("C7").value, "Chandra Wijaya");

    // Row 10 headers: No, NISN, Nama Siswa, 07/12, 08/12, Hadir (H), Terlambat (T), Sakit (S), Izin (I), Alpa (A), Total Sesi, % Kehadiran, Status Capaian
    assert.equal(ws.getRow(10).getCell(1).value, "No");
    assert.equal(ws.getRow(10).getCell(3).value, "Nama Siswa");
    assert.equal(ws.getRow(10).getCell(4).value, "07/12");
    assert.equal(ws.getRow(10).getCell(5).value, "08/12");
    assert.equal(ws.getRow(10).getCell(6).value, "Hadir (H)");
    assert.equal(ws.getRow(10).getCell(12).value, "% Kehadiran");

    // Row 11: Ahmad Fauzi -> 07/12 = H, 08/12 = T, Hadir 1, Terlambat 1, Total 2, 100%
    assert.equal(ws.getRow(11).getCell(3).value, "Ahmad Fauzi");
    assert.equal(ws.getRow(11).getCell(4).value, "H");
    assert.equal(ws.getRow(11).getCell(5).value, "T");
    assert.equal(ws.getRow(11).getCell(6).value, 1);
    assert.equal(ws.getRow(11).getCell(7).value, 1);
    assert.equal(ws.getRow(11).getCell(12).value, "100%");

    // Row 12: Bela Kartika -> 07/12 = S, 08/12 = A, Sakit 1, Alpa 1, 0%
    assert.equal(ws.getRow(12).getCell(3).value, "Bela Kartika");
    assert.equal(ws.getRow(12).getCell(4).value, "S");
    assert.equal(ws.getRow(12).getCell(5).value, "A");
    assert.equal(ws.getRow(12).getCell(12).value, "0%");

    // Row 13: Total row
    assert.ok(String(ws.getRow(13).getCell(1).value).includes("TOTAL AKUMULASI KELAS"));
    assert.equal(ws.getRow(13).getCell(6).value, 1);
    assert.equal(ws.getRow(13).getCell(7).value, 1);
    assert.equal(ws.getRow(13).getCell(8).value, 1);
    assert.equal(ws.getRow(13).getCell(10).value, 1);

    // Sheet 2: Jurnal Mengajar (formula guard checked)
    const journalWs = wb.getWorksheet("Jurnal Mengajar");
    assert.ok(journalWs, "Sheet Jurnal Mengajar harus ada");
    assert.equal(journalWs.getRow(6).getCell(5).value, "Logika Dasar");
    assert.equal(journalWs.getRow(7).getCell(5).value, "'=SUM(A1)");
  });

  it("menghasilkan workbook multi-sheet saat ekspor semua kelas (Ringkasan + Jurnal + per kelas)", async () => {
    const res = await exportAttendanceRecapToExcel({
      classes,
      students,
      sessions,
      records,
      teacherName: "Chandra Wijaya",
      targetClassId: null,
    });

    assert.ok(res.filename.startsWith("Rekap_Presensi_Semua_Kelas_"));
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(res.buffer as unknown as Parameters<ExcelJS.Workbook["xlsx"]["load"]>[0]);

    const sheetNames = wb.worksheets.map((w) => w.name);
    assert.ok(sheetNames.includes("Ringkasan Kelas"));
    assert.ok(sheetNames.includes("Jurnal Mengajar"));
    assert.ok(sheetNames.includes("X TO 1"));
    assert.ok(sheetNames.includes("X DKV 2"));
  });
});
