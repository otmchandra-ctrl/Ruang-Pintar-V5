import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  GURU_PRO_MONTHLY_PRICE,
  TEACHER_PLAN_PRESETS,
  buildSuperAdminStatusSummary,
  buildSuperAdminTeachersCsv,
  calculateSchoolBillingSummary,
  canDeleteOrMergeSchool,
  computePlatformAttendanceSummary,
  computeSaasOverviewMetrics,
  computeUserTrafficAnalytics,
  computeWeeklyKbmAnalytics,
  computeWeeklyKbmBarItems,
  filterAuditLogsByTarget,
  formatAuditLogSummary,
  formatRupiah,
  getSchoolDetailInspectSummary,
  getSchoolsNeedingAttention,
  isTeacherPaidPlanCode,
  paginateAuditLogs,
  resolveEffectiveTeacherPlan,
  validateSchoolEditInput,
} from "./super-admin.ts";

describe("resolveEffectiveTeacherPlan", () => {
  const now = new Date("2026-12-07T03:00:00.000Z");

  it("memprioritaskan status SUSPENDED terlebih dahulu", () => {
    const res = resolveEffectiveTeacherPlan({
      teacherMode: "TRIAL",
      trialEndsAt: "2026-12-20T00:00:00.000Z",
      teacherSub: {
        plan_tier: "GURU_PRO",
        status: "SUSPENDED",
        monthly_price: 15000,
        ends_at: "2027-01-01T00:00:00.000Z",
      },
      schoolSub: {
        plan_tier: "SCHOOL_PREMIUM",
        status: "ACTIVE",
        price_per_student: 15000,
        teacher_incentive_per_student: 3000,
        ends_at: "2027-06-01T00:00:00.000Z",
      },
      now,
    });
    assert.equal(res.code, "SUSPENDED");
    assert.equal(res.isPaidOrActive, false);
  });

  it("mengangkat guru otomatis menjadi SCHOOL_SPONSORED bila sekolah punya lisensi aktif", () => {
    const res = resolveEffectiveTeacherPlan({
      teacherMode: "JOIN",
      trialEndsAt: null,
      teacherSub: null,
      schoolSub: {
        plan_tier: "SCHOOL_PREMIUM",
        status: "ACTIVE",
        price_per_student: 15000,
        teacher_incentive_per_student: 3000,
        ends_at: "2027-06-01T00:00:00.000Z",
      },
      now,
    });
    assert.equal(res.code, "SCHOOL_SPONSORED");
    assert.equal(res.isPaidOrActive, true);
  });

  it("membaca Guru Pro / Guru AI aktif serta sisa hari Trial vs Trial Habis", () => {
    const pro = resolveEffectiveTeacherPlan({
      teacherMode: "TRIAL",
      trialEndsAt: "2026-12-01T00:00:00.000Z",
      teacherSub: {
        plan_tier: "GURU_AI",
        status: "ACTIVE",
        monthly_price: 35000,
        ends_at: "2027-01-07T00:00:00.000Z",
      },
      schoolSub: null,
      now,
    });
    assert.equal(pro.code, "GURU_AI");
    assert.equal(pro.monthlyPrice, 35000);

    const activeTrial = resolveEffectiveTeacherPlan({
      teacherMode: "TRIAL",
      trialEndsAt: "2026-12-10T03:00:00.000Z",
      teacherSub: null,
      schoolSub: null,
      now,
    });
    assert.equal(activeTrial.code, "TRIAL_ACTIVE");
    assert.equal(activeTrial.daysRemaining, 3);

    const expiredTrial = resolveEffectiveTeacherPlan({
      teacherMode: "TRIAL",
      trialEndsAt: "2026-12-01T03:00:00.000Z",
      teacherSub: null,
      schoolSub: null,
      now,
    });
    assert.equal(expiredTrial.code, "TRIAL_EXPIRED");
    assert.equal(expiredTrial.isPaidOrActive, false);
  });
});

describe("calculateSchoolBillingSummary & computeSaasOverviewMetrics", () => {
  const now = new Date("2026-12-07T03:00:00.000Z");

  it("menghitung tagihan bulanan sekolah dan alokasi insentif guru Rp 3.000/siswa", () => {
    const billing = calculateSchoolBillingSummary({
      planTier: "SCHOOL_PREMIUM",
      seatCount: 200,
      pricePerStudent: 15000,
      teacherIncentivePerStudent: 3000,
    });
    assert.equal(billing.grossMonthly, 3000000);
    assert.equal(billing.teacherIncentivePool, 600000);
    assert.equal(billing.netPlatformRevenue, 2400000);
  });

  it("mengagregasi KPI pertumbuhan SaaS, MRR, dan konversi secara akurat", () => {
    const metrics = computeSaasOverviewMetrics({
      now,
      counts: {
        total_guardians: 12,
        total_classes: 15,
        total_students: 250,
        active_cbt_exams: 3,
        sessions_today: 7,
      },
      schools: [
        {
          id: "s1",
          nama: "SMA Nusantara",
          jenjang: "SMA",
          teacher_count: 2,
          class_count: 4,
          student_count: 100,
          subscription: {
            plan_tier: "SCHOOL_PREMIUM",
            status: "ACTIVE",
            seat_limit: 120,
            price_per_student: 15000,
            teacher_incentive_per_student: 3000,
            ends_at: "2027-06-01T00:00:00.000Z",
          },
        },
        {
          id: "s2",
          nama: "SMP Harapan",
          jenjang: "SMP",
          teacher_count: 1,
          class_count: 2,
          student_count: 50,
          subscription: null,
        },
      ],
      teachers: [
        {
          id: "t1",
          email: "guru1@test.id",
          nama_lengkap: "Guru Satu",
          teacher_mode: "JOIN",
          school_id: "s1",
          class_count: 2,
          student_count: 50,
          subscription: null,
        },
        {
          id: "t2",
          email: "guru2@test.id",
          nama_lengkap: "Guru Dua",
          teacher_mode: "TRIAL",
          school_id: "s2",
          trial_ends_at: "2026-12-09T03:00:00.000Z",
          class_count: 2,
          student_count: 50,
          subscription: null,
        },
        {
          id: "t3",
          email: "guru3@test.id",
          nama_lengkap: "Guru Tiga",
          teacher_mode: "TRIAL",
          school_id: null,
          trial_ends_at: "2026-11-30T00:00:00.000Z",
          class_count: 1,
          student_count: 20,
          subscription: {
            plan_tier: "GURU_PRO",
            status: "ACTIVE",
            monthly_price: 15000,
            ends_at: "2027-01-01T00:00:00.000Z",
          },
        },
      ],
    });

    assert.equal(metrics.totalSchools, 2);
    assert.equal(metrics.licensedSchoolsCount, 1);
    assert.equal(metrics.totalTeachers, 3);
    assert.equal(metrics.trialActiveCount, 1);
    assert.equal(metrics.expiringSoonTeachers.length, 1);
    assert.equal(metrics.paidTeachersCount, 1);
    assert.equal(metrics.schoolSponsoredTeachersCount, 1);
    assert.equal(metrics.estimatedSchoolMrr, 1800000); // 120 seat_limit * 15000
    assert.equal(metrics.estimatedTeacherMrr, 15000);
    assert.equal(metrics.estimatedTotalMrr, 1815000);
    assert.equal(metrics.totalTeacherIncentivePool, 360000); // 120 * 3000
  });
});

describe("validateSchoolEditInput, formatRupiah & buildSuperAdminTeachersCsv", () => {
  it("memvalidasi nama sekolah dan jenjang serta memformat Rupiah", () => {
    assert.equal(validateSchoolEditInput({ nama: "A", jenjang: "SMA" }).valid, false);
    assert.equal(validateSchoolEditInput({ nama: "SMKN 1 Jaya", jenjang: "SMK" }).valid, true);
    assert.match(formatRupiah(15000), /15\.000/);
  });

  it("menghasilkan CSV guru aman dari formula injection", () => {
    const csv = buildSuperAdminTeachersCsv([
      {
        id: "t1",
        email: "evil@test.id",
        nama_lengkap: "=HYPERLINK(\"http://x\")",
        teacher_mode: "TRIAL",
        school_id: null,
        class_count: 1,
        student_count: 10,
        subscription: null,
      },
    ]);
    assert.ok(csv.startsWith("\uFEFF"));
    assert.match(csv, /'=HYPERLINK/);
  });
});

describe("computePlatformAttendanceSummary, computeWeeklyKbmAnalytics, canDeleteOrMergeSchool & formatAuditLogSummary", () => {
  it("mengembalikan persentase null bila belum ada catatan kehadiran dan menghitung akurat bila ada", () => {
    const empty = computePlatformAttendanceSummary({
      total: 0,
      hadir: 0,
      terlambat: 0,
      sakit_izin: 0,
      alpa: 0,
    });
    assert.equal(empty.hadirRate, null);

    const populated = computePlatformAttendanceSummary({
      total: 100,
      hadir: 80,
      terlambat: 10,
      sakit_izin: 6,
      alpa: 4,
    });
    assert.equal(populated.hadirPlusTerlambat, 90);
    assert.equal(populated.hadirRate, 90);
    assert.equal(populated.sakitIzinRate, 6);
    assert.equal(populated.alpaRate, 4);
  });

  it("menghitung hari teraktif KBM mingguan dari Senin–Sabtu", () => {
    const weekly = computeWeeklyKbmAnalytics({
      SENIN: 5,
      SELASA: 12,
      RABU: 12,
      KAMIS: 8,
      JUMAT: 4,
      SABTU: 0,
    });
    assert.equal(weekly.totalSessions, 41);
    assert.equal(weekly.peakDayLabel, "Selasa & Rabu");
    assert.equal(weekly.points.length, 6);
  });

  it("melindungi sekolah berlisensi aktif agar tidak terhapus atau tergabung sebagai duplikat", () => {
    const paidGuard = canDeleteOrMergeSchool({
      id: "s1",
      nama: "SMK Maju",
      jenjang: "SMK",
      teacher_count: 10,
      class_count: 5,
      student_count: 200,
      subscription: {
        plan_tier: "SCHOOL_PREMIUM",
        status: "ACTIVE",
        price_per_student: 15000,
        teacher_incentive_per_student: 3000,
      },
    });
    assert.equal(paidGuard.allowed, false);

    const freeGuard = canDeleteOrMergeSchool({
      id: "s2",
      nama: "SMA Uji",
      jenjang: "SMA",
      teacher_count: 1,
      class_count: 0,
      student_count: 0,
      subscription: null,
    });
    assert.equal(freeGuard.allowed, true);
  });

  it("memformat detail audit log ke kalimat Bahasa Indonesia yang ramah dibaca", () => {
    const text = formatAuditLogSummary({
      id: "l1",
      target_type: "SCHOOL",
      target_id: "s1",
      action: "UPDATE_SCHOOL_LICENSE",
      detail: { plan_tier: "SCHOOL_PREMIUM", seat_limit: 250, status: "ACTIVE" },
      created_at: "2026-12-07T06:00:00Z",
    });
    assert.match(text, /Sekolah Penuh/);
    assert.match(text, /250/);
  });
});

describe("Phase 3E: helper ringkasan status, sekolah perhatian, paginasi log, dan tinjau sekolah", () => {
  const now = new Date("2026-12-08T03:00:00.000Z");

  it("mengidentifikasi sekolah yang ditangguhkan atau masa paket berbayarnya kedaluwarsa", () => {
    const flagged = getSchoolsNeedingAttention(
      [
        {
          id: "s-active",
          nama: "SMA Aktif",
          jenjang: "SMA",
          teacher_count: 3,
          class_count: 4,
          student_count: 90,
          subscription: {
            plan_tier: "SCHOOL_REGULAR",
            status: "ACTIVE",
            price_per_student: 5000,
            teacher_incentive_per_student: 0,
            ends_at: "2027-01-01T00:00:00.000Z",
          },
        },
        {
          id: "s-susp",
          nama: "SMP Nonaktif",
          jenjang: "SMP",
          teacher_count: 1,
          class_count: 1,
          student_count: 20,
          subscription: {
            plan_tier: "FREE",
            status: "SUSPENDED",
            price_per_student: 0,
            teacher_incentive_per_student: 0,
          },
        },
        {
          id: "s-exp",
          nama: "SMK Kedaluwarsa",
          jenjang: "SMK",
          teacher_count: 2,
          class_count: 2,
          student_count: 40,
          subscription: {
            plan_tier: "SCHOOL_PREMIUM",
            status: "ACTIVE",
            price_per_student: 15000,
            teacher_incentive_per_student: 3000,
            ends_at: "2026-12-01T00:00:00.000Z",
          },
        },
      ],
      now
    );

    assert.deepEqual(
      flagged.map((f) => f.school.id),
      ["s-susp", "s-exp"]
    );
    assert.equal(flagged[0].reason, "Ditangguhkan");
    assert.equal(flagged[1].reason, "Paket Kedaluwarsa");
  });

  it("membuat kalimat ringkasan status 1 baris tanpa jargon teknis", () => {
    const msgBusy = buildSuperAdminStatusSummary({
      totalSchools: 4,
      totalTeachers: 12,
      followUpTeachersCount: 2,
      followUpSchoolsCount: 1,
    });
    assert.match(msgBusy, /4 sekolah/);
    assert.match(msgBusy, /12 guru/);
    assert.match(msgBusy, /3 akun\/sekolah perlu dicek/);

    const msgCalm = buildSuperAdminStatusSummary({
      totalSchools: 2,
      totalTeachers: 5,
      followUpTeachersCount: 0,
      followUpSchoolsCount: 0,
    });
    assert.match(msgCalm, /semuanya berjalan normal/);
  });

  it("mempaginasi catatan aktivitas 5 baris per halaman dengan batas aman", () => {
    const logs = Array.from({ length: 12 }, (_, idx) => ({
      id: `log-${idx + 1}`,
      target_type: "TEACHER" as const,
      target_id: `t-${idx + 1}`,
      action: "EXTEND_TRIAL",
      detail: { days: 30 },
      created_at: "2026-12-08T01:00:00Z",
    }));

    const p1 = paginateAuditLogs(logs, 1, 5);
    assert.equal(p1.items.length, 5);
    assert.equal(p1.totalPages, 3);
    assert.equal(p1.items[0].id, "log-1");

    const p3 = paginateAuditLogs(logs, 3, 5);
    assert.equal(p3.items.length, 2);
    assert.equal(p3.page, 3);

    const clamped = paginateAuditLogs(logs, 99, 5);
    assert.equal(clamped.page, 3);
  });

  it("mengumpulkan daftar guru dan paket efektif untuk panel Tinjau Sekolah", () => {
    const school = {
      id: "s1",
      nama: "SMKN 1 Jaya",
      jenjang: "SMK" as const,
      teacher_count: 2,
      class_count: 4,
      student_count: 110,
      subscription: {
        plan_tier: "SCHOOL_REGULAR" as const,
        status: "ACTIVE" as const,
        price_per_student: 5000,
        teacher_incentive_per_student: 0,
        ends_at: "2027-02-01T00:00:00.000Z",
      },
    };

    const summary = getSchoolDetailInspectSummary(
      school,
      [
        {
          id: "t1",
          email: "kepala@smkn1.id",
          nama_lengkap: "Ibu Sari",
          school_id: "s1",
          is_school_owner: true,
          class_count: 3,
          student_count: 80,
          subscription: null,
        },
        {
          id: "t2",
          email: "lain@sekolah.id",
          nama_lengkap: "Pak Budi",
          school_id: "s-other",
          class_count: 1,
          student_count: 30,
          subscription: null,
        },
      ],
      now
    );

    assert.equal(summary.teachers.length, 1);
    assert.equal(summary.teachers[0].teacher.nama_lengkap, "Ibu Sari");
    assert.equal(summary.teachers[0].effective.code, "SCHOOL_SPONSORED");
    assert.equal(summary.planLabel, "Sekolah Hemat");
  });

  it("menghitung tinggi persentase mini bar chart Sen–Sab dan memfilter log berdasarkan target", () => {
    const bars = computeWeeklyKbmBarItems({
      SENIN: 10,
      SELASA: 20,
      RABU: 0,
      KAMIS: 5,
      JUMAT: 10,
      SABTU: 0,
    });
    assert.equal(bars.length, 6);
    assert.equal(bars[1].shortDay, "Sel");
    assert.equal(bars[1].heightPercent, 100);
    assert.equal(bars[2].heightPercent, 0);

    const logs = [
      {
        id: "1",
        target_type: "SCHOOL" as const,
        target_id: "s1",
        action: "CREATE_SCHOOL",
        detail: {},
        created_at: "2026-12-08T01:00:00Z",
      },
      {
        id: "2",
        target_type: "TEACHER" as const,
        target_id: "t1",
        action: "EXTEND_TRIAL",
        detail: {},
        created_at: "2026-12-08T02:00:00Z",
      },
    ];
    assert.equal(filterAuditLogsByTarget(logs, "ALL").length, 2);
    assert.equal(filterAuditLogsByTarget(logs, "SCHOOL").length, 1);
    assert.equal(filterAuditLogsByTarget(logs, "TEACHER")[0].id, "2");
  });

  it("menghitung trafik pengguna aktif Senin–Minggu dan menandai hari dengan trafik tertinggi", () => {
    const empty = computeUserTrafficAnalytics(null);
    assert.equal(empty.totalTraffic, 0);
    assert.equal(empty.peakDayLabel, "Belum Ada Data");
    assert.equal(empty.peakCount, 0);
    assert.equal(empty.points.length, 7);

    const populated = computeUserTrafficAnalytics({
      SENIN: 2,
      SELASA: 5,
      RABU: 3,
      KAMIS: 8,
      JUMAT: 4,
      SABTU: 1,
      MINGGU: 8,
    });
    assert.equal(populated.totalTraffic, 31);
    assert.equal(populated.peakCount, 8);
    assert.equal(populated.peakDayLabel, "Kamis & Minggu");
    assert.equal(populated.points[3].isPeak, true);
    assert.equal(populated.points[6].isPeak, true);
    assert.equal(populated.points[0].isPeak, false);
  });

  it("menyeragamkan harga Guru Pro Rp 20.000/bln dan mendeteksi status paket berbayar untuk menyembunyikan kartu Trial", () => {
    assert.equal(GURU_PRO_MONTHLY_PRICE, 20000);
    const proPreset = TEACHER_PLAN_PRESETS.find((p) => p.tier === "GURU_PRO");
    assert.ok(proPreset);
    assert.equal(proPreset.defaultPrice, 20000);

    const eff = resolveEffectiveTeacherPlan({
      teacherMode: "TRIAL",
      trialEndsAt: "2026-12-30T00:00:00.000Z",
      teacherSub: {
        plan_tier: "GURU_PRO",
        status: "ACTIVE",
        monthly_price: 0,
        ends_at: "2027-01-08T00:00:00.000Z",
      },
      schoolSub: null,
      now,
    });
    assert.equal(eff.code, "GURU_PRO");
    assert.equal(eff.monthlyPrice, 20000);
    assert.equal(isTeacherPaidPlanCode(eff.code), true);
    assert.equal(isTeacherPaidPlanCode("SCHOOL_SPONSORED"), true);
    assert.equal(isTeacherPaidPlanCode("GURU_AI"), true);
    assert.equal(isTeacherPaidPlanCode("TRIAL_ACTIVE"), false);
    assert.equal(isTeacherPaidPlanCode("TRIAL_EXPIRED"), false);
  });
});
