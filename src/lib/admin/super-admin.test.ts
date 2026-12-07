import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildSuperAdminTeachersCsv,
  calculateSchoolBillingSummary,
  computeSaasOverviewMetrics,
  formatRupiah,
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
