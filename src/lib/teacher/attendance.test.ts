import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAttendancePerClassRecap,
  buildAttendanceRecapCsv,
  buildAttendanceWhatsAppRecap,
  buildClassAttendanceBreakdown,
  buildWhatsAppShareUrl,
  computeAttendanceDashboardSummary,
  computeAttendanceRate,
  computeAttendanceTally,
  getLatestTopicForClass,
  getStudentsNeedingAttention,
  paginateAttendanceStudents,
  resolveSuggestedSessionTiming,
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

describe("resolveSuggestedSessionTiming", () => {
  const classes = [
    { id: "c1", nama_kelas: "XI IPA 1", mata_pelajaran: "Matematika", jp_per_minggu: 2, menit_per_jp: 45 },
  ];
  const schedules = [
    {
      id: "sch-mon",
      class_id: "c1",
      hari: "SENIN" as const,
      jam_ke_mulai: 1,
      jam_ke_selesai: 2,
      jam_mulai: "08:00",
      jam_selesai: "09:30",
    },
  ];

  it("otomatis mengambil jam mulai & selesai dari jadwal kelas sesuai hari pada tanggal presensi", () => {
    const monday = resolveSuggestedSessionTiming("c1", "2026-12-07", schedules, classes);
    assert.equal(monday.source, "SCHEDULE_MATCHED_DAY");
    assert.equal(monday.scheduleId, "sch-mon");
    assert.equal(monday.jamMulai, "08:00");
    assert.equal(monday.jamSelesai, "09:30");

    const sundayFallback = resolveSuggestedSessionTiming("c1", "2026-12-06", schedules, classes);
    assert.equal(sundayFallback.source, "SCHEDULE_OTHER_DAY");
    assert.equal(sundayFallback.scheduleId, "sch-mon");
    assert.equal(sundayFallback.jamMulai, "08:00");
    assert.equal(sundayFallback.jamSelesai, "09:30");
  });
});

describe("getStudentsNeedingAttention", () => {
  it("mendeteksi siswa dengan akumulasi ketidakhadiran >= 3x secara akurat", () => {
    const students = [
      { id: "s1", nama_lengkap: "Budi" },
      { id: "s2", nama_lengkap: "Citra" },
    ];
    const records = [
      { id: "1", session_id: "a", class_id: "c", student_id: "s1", status: "ALPA" as const },
      { id: "2", session_id: "b", class_id: "c", student_id: "s1", status: "SAKIT" as const },
      { id: "3", session_id: "c", class_id: "c", student_id: "s1", status: "IZIN" as const },
      { id: "4", session_id: "a", class_id: "c", student_id: "s2", status: "HADIR" as const },
    ];

    const breakdown = buildClassAttendanceBreakdown(students, records);
    const flagged = getStudentsNeedingAttention(students, breakdown.perStudent, 3);
    assert.equal(flagged.length, 1);
    assert.equal(flagged[0].studentId, "s1");
    assert.equal(flagged[0].absenceTotal, 3);
  });
});

describe("mobile attendance tally, WhatsApp recap, and per-class recap", () => {
  const students = [
    { id: "s1", nama_lengkap: "Ahmad Fauzi" },
    { id: "s2", nama_lengkap: "Bela Kartika" },
    { id: "s3", nama_lengkap: "Cahyo Nugroho" },
  ];

  it("menghitung tally langsung H/T/S/I/A dengan default HADIR", () => {
    const tally = computeAttendanceTally(students, { s2: "SAKIT", s3: "ALPA" });
    assert.deepEqual(tally, {
      hadir: 1,
      terlambat: 0,
      sakit: 1,
      izin: 0,
      alpa: 1,
      total: 3,
    });
  });

  it("menyusun teks Rekap WA yang rapi mencakup ringkasan status dan nama siswa tidak hadir", () => {
    const text = buildAttendanceWhatsAppRecap({
      className: "X TO 1",
      subjectName: "KKA",
      tanggal: "2026-12-07",
      jamMulai: "08:00",
      jamSelesai: "09:30",
      topikJurnal: "Pengenalan Logika AI",
      students,
      statusMap: { s2: "SAKIT", s3: "ALPA" },
    });

    assert.ok(text.includes("X TO 1"));
    assert.ok(text.includes("08:00–09:30 WIB"));
    assert.ok(text.includes("Pengenalan Logika AI"));
    assert.ok(text.includes("Bela Kartika"));
    assert.ok(text.includes("Cahyo Nugroho"));
  });

  it("menyusun Rekap per Rombel secara jujur (-/null saat belum ada catatan presensi)", () => {
    const recap = buildAttendancePerClassRecap(
      [
        { id: "c1", nama_kelas: "X TO 1", mata_pelajaran: "KKA" },
        { id: "c2", nama_kelas: "X DKV 1", mata_pelajaran: "KKA" },
      ],
      [
        {
          id: "ses-1",
          class_id: "c1",
        },
      ],
      [
        { class_id: "c1", status: "HADIR" },
        { class_id: "c1", status: "ALPA" },
      ]
    );

    assert.equal(recap.length, 2);
    assert.equal(recap[0].sessionsCount, 1);
    assert.equal(recap[0].attendanceRate, 50);
    assert.equal(recap[1].sessionsCount, 0);
    assert.equal(recap[1].attendanceRate, null);
  });

  it("menghasilkan ekspor CSV rekap presensi & jurnal aman dari formula injection spreadsheet", () => {
    const csv = buildAttendanceRecapCsv(
      [
        { id: "c1", nama_kelas: "X TO 1", mata_pelajaran: "KKA" },
      ],
      [
        {
          id: "ses-1",
          class_id: "c1",
          tanggal: "2026-12-07",
          jam_mulai: "08:00",
          jam_selesai: "09:30",
          topik_jurnal: "=SUM(A1)",
          catatan: "Kondusif",
        },
      ],
      students,
      [
        { session_id: "ses-1", student_id: "s1", status: "HADIR" },
        { session_id: "ses-1", student_id: "s2", status: "SAKIT" },
        { session_id: "ses-1", student_id: "s3", status: "ALPA" },
      ]
    );

    assert.ok(csv.startsWith("\uFEFFTanggal,Jam (WIB),Kelas,"));
    assert.ok(csv.includes("'=SUM(A1)"));
    assert.ok(csv.includes("X TO 1"));
    assert.ok(csv.includes("Bela Kartika (Sakit)"));
    assert.ok(csv.includes("Cahyo Nugroho (Alpa)"));
  });

  it("menyertakan catatan alasan siswa (notesMap) di Rekap WA dan mempaginasi daftar siswa 10 per halaman", () => {
    const text = buildAttendanceWhatsAppRecap({
      className: "X IPA 1",
      subjectName: "Matematika",
      tanggal: "2026-12-25",
      jamMulai: "07:00",
      jamSelesai: "08:30",
      topikJurnal: "Persamaan Kuadrat",
      students,
      statusMap: { s2: "SAKIT", s1: "TERLAMBAT" },
      notesMap: { s2: "Demam / Flu", s1: "Macet di jalan" },
    });

    assert.ok(text.includes("Bela Kartika (Demam / Flu)"));
    assert.ok(text.includes("Ahmad Fauzi (Macet di jalan)"));

    const twentyThree = Array.from({ length: 23 }, (_, idx) => ({ id: `id-${idx + 1}` }));
    const p1 = paginateAttendanceStudents(twentyThree, 1, 10);
    assert.equal(p1.totalPages, 3);
    assert.equal(p1.currentPage, 1);
    assert.equal(p1.items.length, 10);
    assert.equal(p1.startNumber, 1);
    assert.equal(p1.endNumber, 10);

    const p4Clamped = paginateAttendanceStudents(twentyThree, 9, 10);
    assert.equal(p4Clamped.currentPage, 3);
    assert.equal(p4Clamped.items.length, 3);
    assert.equal(p4Clamped.startNumber, 21);
    assert.equal(p4Clamped.endNumber, 23);

    const lastTopic = getLatestTopicForClass("c1", [
      { id: "1", class_id: "c1", tanggal: "2026-12-18", jam_mulai: "07:00", jam_selesai: "08:30", topik_jurnal: "Bab 1", status: "SELESAI" },
      { id: "2", class_id: "c1", tanggal: "2026-12-21", jam_mulai: "07:00", jam_selesai: "08:30", topik_jurnal: "Bab 2: Persamaan Kuadrat", status: "SELESAI" },
      { id: "3", class_id: "c2", tanggal: "2026-12-24", jam_mulai: "09:00", jam_selesai: "10:30", topik_jurnal: "Biologi Sel", status: "SELESAI" },
    ]);
    assert.equal(lastTopic, "Bab 2: Persamaan Kuadrat");
  });

  it("membangun URL WhatsApp (wa.me) untuk buka langsung di aplikasi WA", () => {
    const genericUrl = buildWhatsAppShareUrl("*Rekap Presensi*\nHadir: 30");
    assert.equal(
      genericUrl,
      `https://wa.me/?text=${encodeURIComponent("*Rekap Presensi*\nHadir: 30")}`
    );

    const directUrl = buildWhatsAppShareUrl("Halo wali murid", "0812-3456-7890");
    assert.equal(
      directUrl,
      `https://wa.me/6281234567890?text=${encodeURIComponent("Halo wali murid")}`
    );
  });
});
