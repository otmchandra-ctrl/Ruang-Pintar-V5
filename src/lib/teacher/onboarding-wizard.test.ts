import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  AVATAR_PRESETS,
  getAvatarPreset,
  getGradeLevelsByJenjang,
  shouldShowTeacherOnboarding,
  validateOnboardingWizardPayload,
} from "./onboarding-wizard.ts";

describe("onboarding-wizard helpers", () => {
  it("menyediakan 6 preset avatar astronot dan fallback aman ke kapten-kosmik", () => {
    assert.equal(AVATAR_PRESETS.length, 6);
    assert.equal(getAvatarPreset("profesor-nebula").name, "Profesor Nebula");
    assert.equal(getAvatarPreset("tidak-ada").id, "kapten-kosmik");
    assert.equal(getAvatarPreset(null).id, "kapten-kosmik");
  });

  it("mengembalikan tingkat kelas dinamis sesuai jenjang SD, SMP, SMA/SMK, dan UMUM", () => {
    assert.deepEqual(getGradeLevelsByJenjang("SD"), ["1", "2", "3", "4", "5", "6"]);
    assert.deepEqual(getGradeLevelsByJenjang("SMP"), ["7", "8", "9"]);
    assert.deepEqual(getGradeLevelsByJenjang("SMA"), ["X", "XI", "XII"]);
    assert.deepEqual(getGradeLevelsByJenjang("SMK"), ["X", "XI", "XII"]);
    assert.equal(getGradeLevelsByJenjang("UMUM").length, 12);
  });

  it("hanya menampilkan modal onboarding untuk guru baru tanpa kelas dan belum selesai onboarding", () => {
    assert.equal(
      shouldShowTeacherOnboarding({
        role: "TEACHER",
        onboardingCompletedAt: null,
        classesCount: 0,
      }),
      true
    );
    assert.equal(
      shouldShowTeacherOnboarding({
        role: "TEACHER",
        onboardingCompletedAt: "2026-12-06T00:00:00Z",
        classesCount: 0,
      }),
      false
    );
    assert.equal(
      shouldShowTeacherOnboarding({
        role: "TEACHER",
        onboardingCompletedAt: null,
        classesCount: 1,
      }),
      false
    );
    assert.equal(
      shouldShowTeacherOnboarding({
        role: "GUARDIAN",
        onboardingCompletedAt: null,
        classesCount: 0,
      }),
      false
    );
  });

  it("memvalidasi payload wizard onboarding 3 langkah secara akurat", () => {
    const badSchool = validateOnboardingWizardPayload({
      avatarId: "kapten-kosmik",
      teachingPlaceName: "A",
      jenjang: "SMP",
      mataPelajaran: "Matematika",
      namaKelas: "7A",
      tingkat: "7",
    });
    assert.equal(badSchool.valid, false);

    const badSubject = validateOnboardingWizardPayload({
      avatarId: "kapten-kosmik",
      teachingPlaceName: "SMPN 1 Nusantara",
      jenjang: "SMP",
      mataPelajaran: "",
      namaKelas: "7A",
      tingkat: "7",
    });
    assert.equal(badSubject.valid, false);

    const validResult = validateOnboardingWizardPayload({
      avatarId: "profesor-nebula",
      teachingPlaceName: "SMPN 1 Nusantara",
      jenjang: "SMP",
      mataPelajaran: "Matematika",
      namaKelas: "7A",
      tingkat: "7",
    });
    assert.equal(validResult.valid, true);
    assert.equal(validResult.error, null);
  });

  it("memvalidasi jadwal mengajar opsional di langkah 4 onboarding (tolak jam tidak valid dan terima multi-sesi)", () => {
    const invalidSchedule = validateOnboardingWizardPayload({
      avatarId: "kapten-kosmik",
      teachingPlaceName: "SMA PGRI 1 Bekasi",
      jenjang: "SMA",
      mataPelajaran: "Matematika",
      namaKelas: "XI IPA 1",
      tingkat: "XI",
      menitPerJp: 45,
      schedules: [
        {
          hari: "SENIN",
          jamKeMulai: 1,
          jamKeSelesai: 2,
          jamMulai: "10:00",
          jamSelesai: "09:00",
        },
      ],
    });
    assert.equal(invalidSchedule.valid, false);

    const validWithSchedules = validateOnboardingWizardPayload({
      avatarId: "kapten-kosmik",
      teachingPlaceName: "SMA PGRI 1 Bekasi",
      jenjang: "SMA",
      mataPelajaran: "Matematika",
      namaKelas: "XI IPA 1",
      tingkat: "XI",
      menitPerJp: 45,
      schedules: [
        {
          hari: "SENIN",
          jamKeMulai: 1,
          jamKeSelesai: 2,
          jamMulai: "08:00",
          jamSelesai: "09:30",
        },
        {
          hari: "KAMIS",
          jamKeMulai: 3,
          jamKeSelesai: 3,
          jamMulai: "09:45",
          jamSelesai: "10:30",
        },
      ],
    });
    assert.equal(validWithSchedules.valid, true);
  });

  it("menerima daftar siswa awal opsional untuk impor cepat 60 detik dan menolak nama siswa terlalu pendek", () => {
    const validWithStudents = validateOnboardingWizardPayload({
      avatarId: "kapten-kosmik",
      teachingPlaceName: "SMK Pancasila Bekasi",
      jenjang: "SMK",
      mataPelajaran: "Informatika",
      namaKelas: "X TKJ 1",
      tingkat: "X",
      menitPerJp: 45,
      students: [
        { nama_lengkap: "Ahmad Fauzi", nisn: "0081234567", jenis_kelamin: "L" },
        { nama_lengkap: "Bela Kartika", nisn: null, jenis_kelamin: "P" },
      ],
    });
    assert.equal(validWithStudents.valid, true);

    const invalidStudent = validateOnboardingWizardPayload({
      avatarId: "kapten-kosmik",
      teachingPlaceName: "SMK Pancasila Bekasi",
      jenjang: "SMK",
      mataPelajaran: "Informatika",
      namaKelas: "X TKJ 1",
      tingkat: "X",
      students: [{ nama_lengkap: "A" }],
    });
    assert.equal(invalidStudent.valid, false);
  });
});
