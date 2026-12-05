import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { calculateTrialStatus, buildProfileInsertPayload } from "./onboarding.ts";

describe("calculateTrialStatus", () => {
  it("menghitung sisa hari trial 30 hari secara akurat", () => {
    const now = new Date("2026-12-05T00:00:00.000Z");
    const ends = new Date("2027-01-04T00:00:00.000Z");

    const status = calculateTrialStatus(ends.toISOString(), now);
    assert.equal(status.isActive, true);
    assert.equal(status.daysRemaining, 30);
  });

  it("menandai trial kedaluwarsa saat melewati tanggal akhir", () => {
    const now = new Date("2027-01-05T00:00:00.000Z");
    const ends = new Date("2027-01-04T00:00:00.000Z");

    const status = calculateTrialStatus(ends.toISOString(), now);
    assert.equal(status.isActive, false);
    assert.equal(status.daysRemaining, 0);
  });
});

describe("buildProfileInsertPayload", () => {
  it("mengisi masa trial 30 hari untuk Guru Mandiri mode TRIAL", () => {
    const now = new Date("2026-12-05T10:00:00.000Z");
    const payload = buildProfileInsertPayload({
      userId: "user-1",
      email: "GURU@Example.com",
      namaLengkap: "  Ibu Ratna Sari  ",
      role: "TEACHER",
      teacherMode: "TRIAL",
      schoolId: "school-1",
      now,
    });

    assert.equal(payload.id, "user-1");
    assert.equal(payload.email, "guru@example.com");
    assert.equal(payload.nama_lengkap, "Ibu Ratna Sari");
    assert.equal(payload.role, "TEACHER");
    assert.equal(payload.teacher_mode, "TRIAL");
    assert.equal(payload.school_id, "school-1");
    assert.equal(payload.trial_starts_at, "2026-12-05T10:00:00.000Z");
    assert.equal(payload.trial_ends_at, "2027-01-04T10:00:00.000Z");
  });

  it("tidak menyetel teacher_mode dan trial untuk Wali Murid", () => {
    const payload = buildProfileInsertPayload({
      userId: "user-2",
      email: "wali@example.com",
      namaLengkap: "Bapak Hendra",
      role: "GUARDIAN",
      teacherMode: "TRIAL",
      schoolId: "school-2",
    });

    assert.equal(payload.role, "GUARDIAN");
    assert.equal(payload.teacher_mode, null);
    assert.equal(payload.trial_starts_at, null);
    assert.equal(payload.trial_ends_at, null);
  });
});
