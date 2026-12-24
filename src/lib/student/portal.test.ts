import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildBulkCredentialsShareText,
  computeStudentPortalAttendanceSummary,
  generateTemporaryStudentPassword,
  normalizeStudentIdentifier,
  validateStudentPasswordInput,
} from "./portal.ts";

describe("validateStudentPasswordInput", () => {
  it("menolak kata sandi kosong atau kurang dari 6 karakter", () => {
    assert.equal(validateStudentPasswordInput("").valid, false);
    assert.equal(validateStudentPasswordInput("   123  ").valid, false);
    assert.equal(validateStudentPasswordInput("12345").valid, false);
  });

  it("menerima kata sandi siswa minimal 6 karakter dan menormalkan spasi tepi", () => {
    const res = validateStudentPasswordInput("  Abc123 ");
    assert.equal(res.valid, true);
    assert.equal(res.normalized, "Abc123");
    assert.equal(res.error, null);
  });
});

describe("generateTemporaryStudentPassword", () => {
  it("menghasilkan kata sandi sementara 6 karakter tanpa huruf/angka ambigu", () => {
    const pwd = generateTemporaryStudentPassword();
    assert.equal(pwd.length, 6);
    assert.equal(/[0O1IL]/.test(pwd), false);
    assert.equal(validateStudentPasswordInput(pwd).valid, true);
  });
});

describe("normalizeStudentIdentifier", () => {
  it("merapikan spasi pada Kode Siswa atau NISN", () => {
    assert.equal(normalizeStudentIdentifier("  s-4k8m2p  "), "s-4k8m2p");
    assert.equal(normalizeStudentIdentifier(" 0081112223 "), "0081112223");
  });
});

describe("computeStudentPortalAttendanceSummary", () => {
  it("mengembalikan ratePercent null bila belum ada catatan kehadiran (tanpa distorsi 0/0 = 100%)", () => {
    const summary = computeStudentPortalAttendanceSummary([]);
    assert.equal(summary.totalRecorded, 0);
    assert.equal(summary.ratePercent, null);
    assert.equal(summary.statusLabel, "Belum Ada Catatan");
  });

  it("menghitung persentase kehadiran dari HADIR + TERLAMBAT dibanding total pertemuan", () => {
    const summary = computeStudentPortalAttendanceSummary([
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "TERLAMBAT" },
      { status: "SAKIT" },
      { status: "ALPA" },
    ]);

    assert.equal(summary.hadir, 2);
    assert.equal(summary.terlambat, 1);
    assert.equal(summary.sakit, 1);
    assert.equal(summary.izin, 0);
    assert.equal(summary.alpa, 1);
    assert.equal(summary.totalRecorded, 5);
    assert.equal(summary.ratePercent, 60);
    assert.equal(summary.statusLabel, "Perlu Ditingkatkan");
  });

  it("menandai kehadiran >= 90% sebagai Kehadiran Sangat Baik", () => {
    const summary = computeStudentPortalAttendanceSummary([
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "HADIR" },
      { status: "IZIN" },
    ]);

    assert.equal(summary.ratePercent, 90);
    assert.equal(summary.statusLabel, "Kehadiran Sangat Baik");
  });
});

describe("buildBulkCredentialsShareText", () => {
  it("memformat daftar akun siswa siap salin tanpa menyertakan kolom kosong berlebihan", () => {
    const text = buildBulkCredentialsShareText("X IPA 1", [
      {
        namaLengkap: "Ahmad Fauzi",
        nisn: "0081112223",
        kodeSiswa: "S-4K8M2P",
        temporaryPassword: "K7M2P9",
      },
      {
        namaLengkap: "Bela Kartika",
        nisn: null,
        kodeSiswa: "S-9N3Q5R",
        temporaryPassword: "R4T8W2",
      },
    ]);

    assert.match(text, /X IPA 1/);
    assert.match(text, /Ahmad Fauzi.*0081112223.*S-4K8M2P.*K7M2P9/);
    assert.match(text, /Bela Kartika.*S-9N3Q5R.*R4T8W2/);
  });
});
