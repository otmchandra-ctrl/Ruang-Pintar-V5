import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  validateClassInput,
  validateStudentInput,
  computeTeacherDashboardMetrics,
  getDefaultMinutesPerJp,
  generateClassJoinCode,
  countStudentGenderRatio,
  parseBulkStudentsInput,
  formatStudentGenderLabel,
  buildStudentUpdatePayload,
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

  it("menolak nilai jpPerMinggu atau menitPerJp di luar rentang wajar", () => {
    assert.equal(
      validateClassInput({
        namaKelas: "X IPA 1",
        mataPelajaran: "Matematika",
        jpPerMinggu: 0,
        menitPerJp: 45,
      }).valid,
      false
    );
    assert.equal(
      validateClassInput({
        namaKelas: "X IPA 1",
        mataPelajaran: "Matematika",
        jpPerMinggu: 3,
        menitPerJp: 10,
      }).valid,
      false
    );
  });

  it("menerima input kelas yang valid beserta JP dan durasi", () => {
    assert.deepEqual(
      validateClassInput({
        namaKelas: "X IPA 1",
        mataPelajaran: "Matematika Wajib",
        tingkat: "X",
        tahunAjaran: "2026/2027",
        jpPerMinggu: 3,
        menitPerJp: 45,
      }),
      { valid: true, error: null }
    );
  });

  it("mengembalikan durasi default JP sesuai jenjang sekolah", () => {
    assert.equal(getDefaultMinutesPerJp("SD"), 35);
    assert.equal(getDefaultMinutesPerJp("SMP"), 40);
    assert.equal(getDefaultMinutesPerJp("SMA"), 45);
    assert.equal(getDefaultMinutesPerJp("SMK"), 45);
    assert.equal(getDefaultMinutesPerJp(null), 45);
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
        {
          id: "c1",
          nama_kelas: "X IPA 1",
          mata_pelajaran: "Matematika",
          jp_per_minggu: 3,
          menit_per_jp: 45,
        },
        {
          id: "c2",
          nama_kelas: "X IPA 2",
          mata_pelajaran: "matematika ",
          jp_per_minggu: 3,
          menit_per_jp: 40,
        },
        {
          id: "c3",
          nama_kelas: "XI IPS 1",
          mata_pelajaran: "Statistika",
        },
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
      totalJamMinggu: 8,
      totalMenitMinggu: 345,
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

describe("generateClassJoinCode & countStudentGenderRatio", () => {
  it("menghasilkan kode gabung kelas berawalan kode nama kelas dan akhiran acak alfanumerik", () => {
    const code = generateClassJoinCode("X DKV 1");
    assert.match(code, /^XDKV1-[A-Z0-9]{4}$/);
  });

  it("menghitung rasio siswa Laki-laki dan Perempuan secara akurat", () => {
    const ratio = countStudentGenderRatio([
      { jenis_kelamin: "L" },
      { jenis_kelamin: "P" },
      { jenis_kelamin: "P" },
      { jenis_kelamin: null },
    ]);
    assert.deepEqual(ratio, { male: 1, female: 2, total: 4 });
  });
});

describe("parseBulkStudentsInput", () => {
  it("mengurai daftar siswa dari salinan Excel (tab), CSV (koma/titik koma), melewati header dan nomor urut", () => {
    const raw = [
      "No\tNama Lengkap\tNISN\tL/P",
      "1\tAhmad Fauzi\t0081112223\tL",
      "2\tBela Kartika\t0084445556\tPerempuan",
      "Siti Aminah, P",
      "Dedi Setiawan; 0087778889; Laki-laki",
    ].join("\n");

    const parsed = parseBulkStudentsInput(raw, [
      { nama_lengkap: "Ahmad Fauzi", nisn: "0081112223" },
    ]);

    assert.equal(parsed.duplicateLines.length, 1);
    assert.equal(parsed.validRows.length, 3);
    assert.deepEqual(parsed.validRows[0], {
      namaLengkap: "Bela Kartika",
      nisn: "0084445556",
      jenisKelamin: "P",
    });
    assert.deepEqual(parsed.validRows[1], {
      namaLengkap: "Siti Aminah",
      nisn: null,
      jenisKelamin: "P",
    });
    assert.deepEqual(parsed.validRows[2], {
      namaLengkap: "Dedi Setiawan",
      nisn: "0087778889",
      jenisKelamin: "L",
    });
  });

  it("menandai baris yang namanya kurang dari 2 karakter atau duplikat di batch yang sama", () => {
    const raw = ["X", "Rina Putri", "Rina Putri"].join("\n");
    const parsed = parseBulkStudentsInput(raw, []);
    assert.equal(parsed.validRows.length, 1);
    assert.equal(parsed.invalidLines.length, 1);
    assert.equal(parsed.duplicateLines.length, 1);
  });
});

describe("formatStudentGenderLabel & buildStudentUpdatePayload", () => {
  it("menampilkan Belum diisi bila jenis kelamin null dan Laki-laki/Perempuan bila L/P", () => {
    assert.equal(formatStudentGenderLabel("L"), "Laki-laki");
    assert.equal(formatStudentGenderLabel("P"), "Perempuan");
    assert.equal(formatStudentGenderLabel(null), "Belum diisi");
    assert.equal(formatStudentGenderLabel(undefined), "Belum diisi");
  });

  it("memvalidasi dan menormalisasi payload edit siswa", () => {
    const bad = buildStudentUpdatePayload({
      namaLengkap: " ",
      nisn: "123",
      jenisKelamin: "L",
    });
    assert.equal(bad.ok, false);

    const good = buildStudentUpdatePayload({
      namaLengkap: "  Adinda Prischa B.  ",
      nisn: "  008991122  ",
      jenisKelamin: "P",
    });
    assert.equal(good.ok, true);
    assert.deepEqual(good.payload, {
      nama_lengkap: "Adinda Prischa B.",
      nisn: "008991122",
      jenis_kelamin: "P",
    });

    const clearOptional = buildStudentUpdatePayload({
      namaLengkap: "Faiz Hawari",
      nisn: "   ",
      jenisKelamin: null,
    });
    assert.equal(clearOptional.ok, true);
    assert.deepEqual(clearOptional.payload, {
      nama_lengkap: "Faiz Hawari",
      nisn: null,
      jenis_kelamin: null,
    });
  });
});
