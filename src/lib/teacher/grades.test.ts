import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildLegerCsv,
  computeClassPerformanceSummary,
  computeStudentFinalGrade,
  parseScoreInput,
  validateAssessmentInput,
} from "./grades.ts";

describe("validateAssessmentInput & parseScoreInput", () => {
  it("menolak judul penilaian kosong, bobot/KKM di luar 1..100, serta nilai di luar 0..100", () => {
    assert.equal(
      validateAssessmentInput({
        classId: "c1",
        judul: "U",
        kategori: "FORMATIF",
        tanggal: "2026-12-06",
        bobot: 20,
        kkm: 75,
        status: "AKTIF",
      }).valid,
      false
    );

    assert.equal(
      validateAssessmentInput({
        classId: "c1",
        judul: "UH 1",
        kategori: "SUMATIF",
        tanggal: "2026-12-06",
        bobot: 0,
        kkm: 75,
        status: "AKTIF",
      }).valid,
      false
    );

    assert.equal(parseScoreInput("105").valid, false);
    assert.equal(parseScoreInput("-5").valid, false);
    assert.deepEqual(parseScoreInput("87.5"), {
      valid: true,
      value: 87.5,
      error: null,
    });
    assert.deepEqual(parseScoreInput(""), {
      valid: true,
      value: null,
      error: null,
    });
  });
});

describe("computeStudentFinalGrade", () => {
  const assessments = [
    {
      id: "a1",
      class_id: "c1",
      judul: "Tugas 1",
      kategori: "TUGAS" as const,
      tanggal: "2026-12-01",
      bobot: 1,
      kkm: 75,
      status: "AKTIF" as const,
    },
    {
      id: "a2",
      class_id: "c1",
      judul: "UH 1",
      kategori: "SUMATIF" as const,
      tanggal: "2026-12-05",
      bobot: 2,
      kkm: 75,
      status: "AKTIF" as const,
    },
  ];

  it("menghitung nilai akhir tertimbang secara jujur dan mengembalikan null bila belum dinilai", () => {
    const empty = computeStudentFinalGrade("s-kosong", assessments, []);
    assert.equal(empty.finalScore, null);
    assert.equal(empty.tuntas, null);
    assert.equal(empty.predikat, "-");

    // Tugas 1 (bobot 1) = 70, UH 1 (bobot 2) = 85 => (70 + 170) / 3 = 80
    const graded = computeStudentFinalGrade("s1", assessments, [
      { id: "g1", assessment_id: "a1", class_id: "c1", student_id: "s1", nilai: 70 },
      { id: "g2", assessment_id: "a2", class_id: "c1", student_id: "s1", nilai: 85 },
    ]);
    assert.equal(graded.finalScore, 80);
    assert.equal(graded.tuntas, true);
    assert.equal(graded.predikat, "Baik");
  });
});

describe("computeClassPerformanceSummary & buildLegerCsv", () => {
  const classes = [
    { id: "c1", nama_kelas: "XI IPA 1", mata_pelajaran: "Matematika" },
    { id: "c2", nama_kelas: "XI IPA 2", mata_pelajaran: "Matematika" },
  ];
  const students = [
    { id: "s1", class_id: "c1", nama_lengkap: "Budi Santoso", nisn: "1001" },
    { id: "s2", class_id: "c1", nama_lengkap: "=SUM(A1)", nisn: "1002" },
  ];
  const assessments = [
    {
      id: "a1",
      class_id: "c1",
      judul: "UH 1 Aljabar",
      kategori: "SUMATIF" as const,
      tanggal: "2026-12-05",
      bobot: 1,
      kkm: 75,
      status: "AKTIF" as const,
    },
  ];
  const entries = [
    { id: "g1", assessment_id: "a1", class_id: "c1", student_id: "s1", nilai: 90 },
  ];

  it("mengagregasi performa dashboard dan jumlah penilaian yang masih menunggu nilai", () => {
    const summary = computeClassPerformanceSummary(classes, assessments, entries, students);
    assert.equal(summary.chartItems.length, 1);
    assert.equal(summary.chartItems[0].name, "XI IPA 1");
    assert.equal(summary.chartItems[0].score, 90);
    assert.equal(summary.overallAverageScore, 90);
    // s2 di c1 belum dinilai di a1 => 1 penilaian menunggu
    assert.equal(summary.pendingGradingCount, 1);
  });

  it("menghasilkan CSV leger aman dari formula injection spreadsheet", () => {
    const csv = buildLegerCsv(classes[0], students, assessments, entries);
    assert.ok(csv.startsWith("\uFEFFNo,Nama Siswa,NISN,"));
    assert.ok(csv.includes("'=SUM(A1)"));
    assert.ok(csv.includes("Budi Santoso"));
  });
});
