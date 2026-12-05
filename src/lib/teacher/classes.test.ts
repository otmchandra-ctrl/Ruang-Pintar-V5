import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateClassInput,
  validateStudentInput,
  computeTeacherDashboardMetrics,
} from "./classes.ts";

describe("validateClassInput", () => {
  it("menolak nama kelas atau mata pelajaran yang terlalu pendek", () => {
    assert.equal(
      validateClassInput({ namaKelas: "X", mataPelajaran: "Matematika" }).valid,
      false
    );
    assert.equal(
      validateClassInput({ namaKelas: "X IPA 1", mataPelajaran: "M" }).valid,
      false
    );
  });

  it("menerima input kelas yang valid", () => {
    assert.deepEqual(
      validateClassInput({
        namaKelas: "X IPA 1",
        mataPelajaran: "Matematika Wajib",
        tingkat: "X",
        tahunAjaran: "2026/2027",
      }),
      { valid: true, error: null }
    );
  });
});

describe("validateStudentInput", () => {
  it("menolak nama siswa kosong atau kurang dari 2 karakter", () => {
    assert.equal(validateStudentInput({ namaLengkap: "A" }).valid, false);
  });

  it("menolak jenis kelamin selain L atau P bila diisi", () => {
    assert.equal(
      validateStudentInput({ namaLengkap: "Andi Pratama", jenisKelamin: "X" }).valid,
      false
    );
  });

  it("menerima data siswa valid dengan atau tanpa NISN", () => {
    assert.deepEqual(
      validateStudentInput({
        namaLengkap: "Siti Aisyah",
        nisn: "0081234567",
        jenisKelamin: "P",
      }),
      { valid: true, error: null }
    );
  });
});

describe("computeTeacherDashboardMetrics", () => {
  it("menghitung metrik KPI guru secara akurat dari data kelas dan siswa", () => {
    const metrics = computeTeacherDashboardMetrics(
      [
        { id: "c1", nama_kelas: "X IPA 1", mata_pelajaran: "Matematika" },
        { id: "c2", nama_kelas: "X IPA 2", mata_pelajaran: "matematika " },
        { id: "c3", nama_kelas: "XI IPS 1", mata_pelajaran: "Statistika" },
      ],
      [
        { id: "s1", class_id: "c1" },
        { id: "s2", class_id: "c1" },
        { id: "s3", class_id: "c3" },
      ]
    );

    assert.deepEqual(metrics, {
      totalRombel: 3,
      activeAssignmentsCount: 3,
      uniqueMapelsCount: 2,
      totalSiswaBinaan: 3,
      totalJamMinggu: 6,
      totalTugasPerluDiperiksa: 0,
      totalCbtAktif: 0,
    });
  });

  it("mengembalikan nol semua ketika belum ada kelas dan siswa", () => {
    const metrics = computeTeacherDashboardMetrics([], []);
    assert.equal(metrics.totalRombel, 0);
    assert.equal(metrics.uniqueMapelsCount, 0);
    assert.equal(metrics.totalSiswaBinaan, 0);
  });
});
