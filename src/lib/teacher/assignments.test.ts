import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildAssignmentWhatsAppRecap,
  buildAssignmentsPerClassSummary,
  computeAssignmentProgress,
  countPendingUnlinkedAssignments,
  mapAssignmentKindToAssessmentCategory,
  validateAssignmentInput,
} from "./assignments.ts";

describe("validateAssignmentInput", () => {
  it("menolak judul terlalu pendek, format tanggal/jam tidak valid, atau URL non-http(s)", () => {
    assert.equal(
      validateAssignmentInput({
        classId: "c1",
        judul: "A",
        jenis: "TUGAS",
        tanggalTenggat: "2026-12-10",
        jamTenggat: "23:59",
        status: "AKTIF",
      }).valid,
      false
    );

    assert.equal(
      validateAssignmentInput({
        classId: "c1",
        judul: "Latihan Aljabar",
        jenis: "TUGAS",
        tanggalTenggat: "10-12-2026",
        jamTenggat: "23:59",
        status: "AKTIF",
      }).valid,
      false
    );

    assert.equal(
      validateAssignmentInput({
        classId: "c1",
        judul: "Latihan Aljabar",
        jenis: "TUGAS",
        tanggalTenggat: "2026-12-10",
        jamTenggat: "25:99",
        status: "AKTIF",
      }).valid,
      false
    );

    assert.equal(
      validateAssignmentInput({
        classId: "c1",
        judul: "Latihan Aljabar",
        jenis: "TUGAS",
        tanggalTenggat: "2026-12-10",
        jamTenggat: "23:59",
        tautanUrl: "javascript:alert(1)",
        status: "AKTIF",
      }).valid,
      false
    );
  });

  it("menerima input tugas yang valid lengkap dengan jam 24H WIB dan tautan https", () => {
    assert.deepEqual(
      validateAssignmentInput({
        classId: "c1",
        judul: "Proyek Poster Infografis",
        jenis: "PROYEK",
        tanggalTenggat: "2026-12-12",
        jamTenggat: "17:00",
        tautanUrl: "https://drive.google.com/file/d/abc/view",
        status: "AKTIF",
      }),
      { valid: true, error: null }
    );
  });
});

describe("mapAssignmentKindToAssessmentCategory", () => {
  it("memetakan jenis tugas ke kategori Buku Nilai yang tepat", () => {
    assert.equal(mapAssignmentKindToAssessmentCategory("TUGAS"), "TUGAS");
    assert.equal(mapAssignmentKindToAssessmentCategory("PR"), "TUGAS");
    assert.equal(mapAssignmentKindToAssessmentCategory("PROYEK"), "PROYEK");
    assert.equal(mapAssignmentKindToAssessmentCategory("PRAKTIK"), "PROYEK");
  });
});

describe("computeAssignmentProgress & countPendingUnlinkedAssignments", () => {
  const students = [
    { id: "s1", class_id: "c1", nama_lengkap: "Ahmad" },
    { id: "s2", class_id: "c1", nama_lengkap: "Bela" },
    { id: "s3", class_id: "c1", nama_lengkap: "Cahyo" },
  ];

  const submissions = [
    {
      id: "sub1",
      assignment_id: "a1",
      class_id: "c1",
      student_id: "s1",
      status: "DIKUMPULKAN" as const,
      nilai: 90,
    },
    {
      id: "sub2",
      assignment_id: "a1",
      class_id: "c1",
      student_id: "s2",
      status: "TERLAMBAT" as const,
      nilai: null,
    },
  ];

  it("menghitung jumlah dikumpulkan, terlambat, belum, rata-rata nilai, dan persentase jujur", () => {
    const progress = computeAssignmentProgress("a1", students, submissions);
    assert.equal(progress.totalStudents, 3);
    assert.equal(progress.submittedCount, 1);
    assert.equal(progress.lateCount, 1);
    assert.equal(progress.missingCount, 1);
    assert.equal(progress.revisionCount, 0);
    assert.equal(progress.gradedCount, 1);
    assert.equal(progress.averageScore, 90);
    assert.equal(progress.submissionRate, 67);
    assert.equal(progress.pendingCheckCount, 2); // s2 submitted without score + s3 missing
  });

  it("mengembalikan submissionRate null bila kelas belum memiliki siswa (mencegah bug 0/0 = 100%)", () => {
    const progress = computeAssignmentProgress("a1", [], []);
    assert.equal(progress.totalStudents, 0);
    assert.equal(progress.submissionRate, null);
    assert.equal(progress.averageScore, null);
  });

  it("menghitung tugas aktif yang belum tertaut Buku Nilai dan masih perlu diperiksa", () => {
    const pending = countPendingUnlinkedAssignments(
      [
        {
          id: "a1",
          class_id: "c1",
          linked_assessment_id: null,
          status: "AKTIF",
        },
        {
          id: "a2",
          class_id: "c1",
          linked_assessment_id: "ass-1",
          status: "AKTIF",
        },
      ],
      students,
      submissions
    );
    assert.equal(pending, 1);
  });
});

describe("buildAssignmentWhatsAppRecap & buildAssignmentsPerClassSummary", () => {
  const classes = [
    { id: "c1", nama_kelas: "X DKV 1", mata_pelajaran: "Desain Grafis" },
    { id: "c2", nama_kelas: "X TO 1", mata_pelajaran: "KKA" },
  ];
  const students = [
    { id: "s1", class_id: "c1", nama_lengkap: "Andi" },
    { id: "s2", class_id: "c1", nama_lengkap: "Bela" },
    { id: "s3", class_id: "c1", nama_lengkap: "Citra" },
  ];
  const assignments = [
    {
      id: "a1",
      class_id: "c1",
      linked_assessment_id: null,
      judul: "Poster Tipografi",
      jenis: "PROYEK" as const,
      tanggal_tenggat: "2026-12-12",
      jam_tenggat: "20:00",
      tautan_url: "https://example.com/brief",
      status: "AKTIF" as const,
    },
  ];
  const submissions = [
    {
      id: "sub1",
      assignment_id: "a1",
      class_id: "c1",
      student_id: "s1",
      status: "DIKUMPULKAN" as const,
      nilai: 88,
    },
    {
      id: "sub2",
      assignment_id: "a1",
      class_id: "c1",
      student_id: "s2",
      status: "REVISI" as const,
      nilai: null,
    },
  ];

  it("menyusun pesan Rekap WA lengkap dengan tenggat WIB, daftar belum kumpul, dan perlu revisi", () => {
    const text = buildAssignmentWhatsAppRecap({
      className: "X DKV 1",
      subjectName: "Desain Grafis",
      assignment: assignments[0],
      students,
      submissions,
    });

    assert.ok(text.includes("Poster Tipografi"));
    assert.ok(text.includes("X DKV 1"));
    assert.ok(text.includes("20:00 WIB"));
    assert.ok(text.includes("Citra")); // BELUM
    assert.ok(text.includes("Bela")); // REVISI
    assert.ok(text.includes("https://example.com/brief"));
  });

  it("menyusun rekap tugas per kelas secara jujur (null bila belum ada tugas)", () => {
    const recap = buildAssignmentsPerClassSummary(classes, assignments, students, submissions);
    assert.equal(recap.length, 2);
    assert.equal(recap[0].totalAssignments, 1);
    assert.equal(recap[0].activeAssignments, 1);
    assert.equal(recap[0].averageSubmissionRate, 33);
    assert.equal(recap[1].totalAssignments, 0);
    assert.equal(recap[1].averageSubmissionRate, null);
  });
});
