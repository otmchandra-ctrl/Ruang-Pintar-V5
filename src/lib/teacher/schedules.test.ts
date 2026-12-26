import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildWeeklyCalendarStrip,
  calculateEndTime,
  checkScheduleConflict,
  computeTotalJpFromSessions,
  getHariFromDateString,
  getTimelineSummary,
  resolveInitialScheduleDaySelection,
  validateScheduleDraftRows,
  validateScheduleInput,
} from "./schedules.ts";

describe("calculateEndTime", () => {
  it("menghitung jam selesai dari jam mulai, jumlah JP, dan durasi per JP", () => {
    assert.equal(calculateEndTime("07:30", 2, 45), "09:00");
    assert.equal(calculateEndTime("08:00", 3, 40), "10:00");
    assert.equal(calculateEndTime("07:00", 2, 35), "08:10");
  });
});

describe("validateScheduleInput", () => {
  it("menolak jam selesai lebih awal dari jam mulai atau jam_ke_selesai < jam_ke_mulai", () => {
    assert.equal(
      validateScheduleInput({
        classId: "c1",
        hari: "SENIN",
        jamKeMulai: 3,
        jamKeSelesai: 2,
        jamMulai: "07:30",
        jamSelesai: "09:00",
      }).valid,
      false
    );

    assert.equal(
      validateScheduleInput({
        classId: "c1",
        hari: "SENIN",
        jamKeMulai: 1,
        jamKeSelesai: 2,
        jamMulai: "09:00",
        jamSelesai: "08:30",
      }).valid,
      false
    );
  });

  it("menerima input jadwal yang valid", () => {
    assert.deepEqual(
      validateScheduleInput({
        classId: "c1",
        hari: "SENIN",
        jamKeMulai: 1,
        jamKeSelesai: 2,
        jamMulai: "07:30",
        jamSelesai: "09:00",
      }),
      { valid: true, error: null }
    );
  });
});

describe("checkScheduleConflict", () => {
  const existing = [
    {
      id: "sch-1",
      class_id: "c1",
      hari: "SENIN" as const,
      jam_ke_mulai: 1,
      jam_ke_selesai: 2,
      jam_mulai: "07:30",
      jam_selesai: "09:00",
    },
  ];

  it("mendeteksi bentrok waktu pada hari yang sama dan mengabaikan entri yang sedang diedit", () => {
    const overlap = checkScheduleConflict(existing, {
      hari: "SENIN",
      jamMulai: "08:30",
      jamSelesai: "10:00",
    });
    assert.ok(overlap);

    const sameEdit = checkScheduleConflict(
      existing,
      {
        hari: "SENIN",
        jamMulai: "07:30",
        jamSelesai: "09:00",
      },
      "sch-1"
    );
    assert.equal(sameEdit, null);

    const backToBack = checkScheduleConflict(existing, {
      hari: "SENIN",
      jamMulai: "09:00",
      jamSelesai: "10:30",
    });
    assert.equal(backToBack, null);
  });
});

describe("getTimelineSummary", () => {
  const classes = [
    {
      id: "c1",
      nama_kelas: "XI IPA Demo",
      mata_pelajaran: "Matematika",
      tingkat: "XI",
      jp_per_minggu: 2,
      menit_per_jp: 45,
    },
  ];

  it("menandai status BERLANGSUNG, AKAN_DATANG, dan SELESAI berdasarkan waktu sekarang", () => {
    const schedules = [
      {
        id: "s1",
        class_id: "c1",
        hari: "SENIN" as const,
        jam_ke_mulai: 1,
        jam_ke_selesai: 2,
        jam_mulai: "07:30",
        jam_selesai: "09:00",
        ruangan: "R. XI IPA",
      },
      {
        id: "s2",
        class_id: "c1",
        hari: "SENIN" as const,
        jam_ke_mulai: 5,
        jam_ke_selesai: 6,
        jam_mulai: "11:00",
        jam_selesai: "12:30",
      },
    ];

    // Monday 2026-12-07 at 08:00 WIB (UTC+7 -> 01:00Z)
    const mondayMorning = new Date("2026-12-07T01:00:00Z");
    const summary = getTimelineSummary(schedules, classes, mondayMorning, "Asia/Jakarta");

    assert.equal(summary.todayHari, "SENIN");
    assert.equal(summary.todayBlocks.length, 2);
    assert.equal(summary.todayBlocks[0].status, "BERLANGSUNG");
    assert.equal(summary.todayBlocks[1].status, "AKAN_DATANG");
    assert.equal(summary.activeHeroBlock?.id, "s1");
    assert.equal(summary.activeHeroBlock?.durasi_menit, 90);
  });

  it("menemukan jadwal terdekat berikutnya saat hari ini kosong", () => {
    const schedules = [
      {
        id: "s1",
        class_id: "c1",
        hari: "SENIN" as const,
        jam_ke_mulai: 1,
        jam_ke_selesai: 2,
        jam_mulai: "07:30",
        jam_selesai: "09:00",
      },
    ];

    // Sunday 2026-12-06 09:00 WIB -> next schedule is Monday!
    const sunday = new Date("2026-12-06T02:00:00Z");
    const summary = getTimelineSummary(schedules, classes, sunday, "Asia/Jakarta");

    assert.equal(summary.todayHari, "MINGGU");
    assert.equal(summary.todayBlocks.length, 0);
    assert.equal(summary.nextBlock?.hari, "SENIN");
    assert.equal(summary.nextBlock?.nama_kelas, "XI IPA Demo");
  });

  it("mengembalikan seluruh sesi di hari terdekat (nextDayBlocks) saat hari ini kosong serta allTodayFinished saat semua sesi selesai", () => {
    const schedules = [
      {
        id: "r1",
        class_id: "c1",
        hari: "RABU" as const,
        jam_ke_mulai: 1,
        jam_ke_selesai: 2,
        jam_mulai: "06:30",
        jam_selesai: "08:00",
      },
      {
        id: "r2",
        class_id: "c1",
        hari: "RABU" as const,
        jam_ke_mulai: 4,
        jam_ke_selesai: 5,
        jam_mulai: "08:45",
        jam_selesai: "10:30",
      },
    ];

    // Tuesday 2026-12-08 18:00 WIB -> today empty, nextDayBlocks has both Wednesday sessions
    const tuesdayEvening = new Date("2026-12-08T11:00:00Z");
    const tuesdaySummary = getTimelineSummary(schedules, classes, tuesdayEvening, "Asia/Jakarta");
    assert.equal(tuesdaySummary.todayBlocks.length, 0);
    assert.equal(tuesdaySummary.nextDayBlocks.length, 2);
    assert.equal(tuesdaySummary.nextDayBlocks[0].id, "r1");
    assert.equal(tuesdaySummary.nextDayBlocks[1].id, "r2");
    assert.equal(tuesdaySummary.allTodayFinished, false);

    // Wednesday 2026-12-09 18:54 WIB -> all Wednesday sessions finished
    const wednesdayEvening = new Date("2026-12-09T11:54:00Z");
    const wedSummary = getTimelineSummary(schedules, classes, wednesdayEvening, "Asia/Jakarta");
    assert.equal(wedSummary.todayBlocks.length, 2);
    assert.equal(wedSummary.allTodayFinished, true);
  });
});

describe("schedule draft & weekday helpers", () => {
  it("mengonversi tanggal YYYY-MM-DD menjadi HariBelajar dengan akurat", () => {
    assert.equal(getHariFromDateString("2026-12-06"), "MINGGU");
    assert.equal(getHariFromDateString("2026-12-07"), "SENIN");
    assert.equal(getHariFromDateString("2026-12-10"), "KAMIS");
  });

  it("menghitung total JP dari beberapa sesi draft jadwal", () => {
    assert.equal(
      computeTotalJpFromSessions(
        [
          { jamKeMulai: 1, jamKeSelesai: 2 },
          { jamKeMulai: 3, jamKeSelesai: 3 },
        ],
        2
      ),
      3
    );
    assert.equal(computeTotalJpFromSessions([], 2), 2);
  });

  it("mendeteksi bentrok antar sesi dalam satu batch draft jadwal", () => {
    const overlap = validateScheduleDraftRows([
      { hari: "SENIN", jamKeMulai: 1, jamKeSelesai: 2, jamMulai: "08:00", jamSelesai: "09:30" },
      { hari: "SENIN", jamKeMulai: 2, jamKeSelesai: 3, jamMulai: "09:00", jamSelesai: "10:30" },
    ]);
    assert.equal(overlap.valid, false);
  });

  it("menyusun strip kalender 6 hari sejajar (Sen–Sab) dan memilih hari aktif awal secara pintar", () => {
    const schedules = [
      { id: "1", hari: "SENIN" as const },
      { id: "2", hari: "KAMIS" as const },
    ];

    const strip = buildWeeklyCalendarStrip(schedules, "SABTU");
    assert.equal(strip.length, 6);
    assert.deepEqual(
      strip.map((d) => d.shortLabel),
      ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"]
    );
    assert.equal(strip[0].count, 1);
    assert.equal(strip[0].hasSchedules, true);
    assert.equal(strip[5].isToday, true);
    assert.equal(strip[5].hasSchedules, false);

    // Jika hari ini (Kamis) ada jadwal -> langsung pilih KAMIS
    assert.equal(resolveInitialScheduleDaySelection(schedules, "KAMIS"), "KAMIS");
    // Jika hari ini (Sabtu) kosong tapi Senin punya jadwal -> pilih hari terdekat yang ada jadwal (SENIN)
    assert.equal(resolveInitialScheduleDaySelection(schedules, "SABTU"), "SENIN");
    // Jika belum ada jadwal sama sekali -> pilih hari ini (atau SENIN saat Minggu)
    assert.equal(resolveInitialScheduleDaySelection([], "JUMAT"), "JUMAT");
    assert.equal(resolveInitialScheduleDaySelection([], "MINGGU"), "SENIN");
  });
});
