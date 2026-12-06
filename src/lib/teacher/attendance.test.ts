import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildClassAttendanceBreakdown,
  computeAttendanceDashboardSummary,
  computeAttendanceRate,
  validateAttendanceSessionInput,
} from "./attendance.ts";

describe("validateAttendanceSessionInput", () => {
  it("menolak tanggal kosong atau jam selesai <= jam mulai", () => {
    assert.equal(
      validateAttendanceSessionInput({
        classId: "c1",
        tanggal: "",
        jamMulai: "07:30",
        jamSelesai: "09:00",
      }).valid,
      false
    );

    assert.equal(
      validateAttendanceSessionInput({
        classId: "c1",
        tanggal: "2026-12-06",
        jamMulai: "11:55",
        jamSelesai: "05:47",
      }).valid,
      false
    );
  });

  it("menerima input sesi KBM yang valid", () => {
    assert.deepEqual(
      validateAttendanceSessionInput({
        classId: "c1",
        tanggal: "2026-12-06",
        jamMulai: "07:30",
        jamSelesai: "09:00",
        topikJurnal: "Persamaan Linear Satu Variabel",
      }),
      { valid: true, error: null }
    );
  });
});

describe("computeAttendanceRate", () => {
  it("mengembalikan null saat belum ada catatan presensi (mencegah bug 0/0 = 100%)", () => {
    assert.equal(computeAttendanceRate([]), null);
  });

  it("menghitung persentase hadir + terlambat dibanding total catatan presensi", () => {
    assert.equal(
      computeAttendanceRate([
        { status: "HADIR" },
        { status: "TERLAMBAT" },
        { status: "SAKIT" },
        { status: "ALPA" },
      ]),
      50
    );
  });
});

describe("computeAttendanceDashboardSummary", () => {
  it("mengagregasi sesi hari ini, jumlah jurnal terisi, dan rekap presensi untuk dashboard", () => {
    const sessions = [
      {
        id: "ses-1",
        class_id: "c1",
        tanggal: "2026-12-06",
        jam_mulai: "07:30",
        jam_selesai: "09:00",
        topik_jurnal: "Aljabar",
        status: "SELESAI" as const,
      },
      {
        id: "ses-2",
        class_id: "c2",
        tanggal: "2026-12-05",
        jam_mulai: "09:00",
        jam_selesai: "10:30",
        topik_jurnal: "Geometri",
        status: "SELESAI" as const,
      },
    ];

    const records = [
      { id: "r1", session_id: "ses-1", class_id: "c1", student_id: "s1", status: "HADIR" as const },
      { id: "r2", session_id: "ses-1", class_id: "c1", student_id: "s2", status: "IZIN" as const },
      { id: "r3", session_id: "ses-2", class_id: "c2", student_id: "s3", status: "HADIR" as const },
    ];

    const summary = computeAttendanceDashboardSummary(sessions, records, "2026-12-06");
    assert.equal(summary.hasSessionsToday, true);
    assert.equal(summary.totalSessionsToday, 1);
    assert.equal(summary.completedSessionsToday, 1);
    assert.equal(summary.completedJournalsCount, 1);
    assert.equal(summary.todayPresensiItems.length, 2);
  });
});

describe("buildClassAttendanceBreakdown", () => {
  it("menyusun ringkasan hadir/sakit/izin/alpa per siswa dan keseluruhan kelas", () => {
    const students = [
      { id: "s1", nama_lengkap: "Budi" },
      { id: "s2", nama_lengkap: "Siti" },
    ];
    const records = [
      { id: "r1", session_id: "ses-1", class_id: "c1", student_id: "s1", status: "HADIR" as const },
      { id: "r2", session_id: "ses-1", class_id: "c1", student_id: "s2", status: "ALPA" as const },
    ];

    const result = buildClassAttendanceBreakdown(students, records);
    assert.equal(result.overallRate, 50);
    assert.equal(result.perStudent.get("s1")?.hadir, 1);
    assert.equal(result.perStudent.get("s1")?.ratePercent, 100);
    assert.equal(result.perStudent.get("s2")?.alpa, 1);
    assert.equal(result.perStudent.get("s2")?.ratePercent, 0);
  });
});
