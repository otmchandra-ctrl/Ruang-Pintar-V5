import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  buildCbtResultsCsv,
  buildCbtWhatsAppShare,
  computeCbtAttemptScore,
  formatDurationMinutesSeconds,
  generateCbtAccessToken,
  generateCbtExamCode,
  shuffleWithSeed,
  validateCbtExamInput,
  validateCbtQuestionInput,
} from "./cbt.ts";

describe("validateCbtQuestionInput", () => {
  it("menolak soal PG tanpa kunci jawaban valid atau opsi kosong", () => {
    const emptyOpt = validateCbtQuestionInput({
      mataPelajaran: "Matematika",
      tipe: "PG",
      tingkatKesulitan: "SEDANG",
      pertanyaan: "Berapa hasil dari 2 + 3?",
      opsi: [
        { key: "A", text: "4" },
        { key: "B", text: "5" },
        { key: "C", text: "" },
        { key: "D", text: "7" },
      ],
      kunciJawaban: "B",
      poin: 10,
    });
    assert.equal(emptyOpt.valid, false);

    const invalidKey = validateCbtQuestionInput({
      mataPelajaran: "Matematika",
      tipe: "PG",
      tingkatKesulitan: "MUDAH",
      pertanyaan: "Berapa hasil dari 2 + 3?",
      opsi: [
        { key: "A", text: "4" },
        { key: "B", text: "5" },
        { key: "C", text: "6" },
        { key: "D", text: "7" },
      ],
      kunciJawaban: "E",
      poin: 10,
    });
    assert.equal(invalidKey.valid, false);
  });

  it("menerima soal PG 4 opsi, Benar/Salah, dan Esai yang valid", () => {
    assert.deepEqual(
      validateCbtQuestionInput({
        mataPelajaran: "Informatika",
        tipe: "PG",
        tingkatKesulitan: "SEDANG",
        pertanyaan: "Manakah yang termasuk perangkat lunak pengolah angka?",
        opsi: [
          { key: "A", text: "Spreadsheet" },
          { key: "B", text: "Compiler" },
          { key: "C", text: "Router" },
          { key: "D", text: "Scanner" },
        ],
        kunciJawaban: "A",
        poin: 10,
      }),
      { valid: true, error: null }
    );

    assert.deepEqual(
      validateCbtQuestionInput({
        mataPelajaran: "IPA",
        tipe: "BENAR_SALAH",
        tingkatKesulitan: "MUDAH",
        pertanyaan: "Air mendidih pada suhu 100 derajat Celcius di tekanan 1 atm.",
        opsi: [],
        kunciJawaban: "BENAR",
        poin: 5,
      }),
      { valid: true, error: null }
    );

    assert.deepEqual(
      validateCbtQuestionInput({
        mataPelajaran: "Bahasa Indonesia",
        tipe: "ESAI",
        tingkatKesulitan: "SULIT",
        pertanyaan: "Jelaskan struktur teks eksposisi secara ringkas!",
        opsi: [],
        kunciJawaban: "Tesis, argumentasi, penegasan ulang",
        poin: 25,
      }),
      { valid: true, error: null }
    );
  });
});

describe("validateCbtExamInput", () => {
  it("menolak rentang waktu selesai lebih awal dari mulai, durasi tidak wajar, atau tanpa soal", () => {
    assert.equal(
      validateCbtExamInput({
        classId: "c1",
        judul: "UH Bab 1",
        durasiMenit: 60,
        tanggalMulai: "2026-12-10",
        jamMulai: "10:00",
        tanggalSelesai: "2026-12-10",
        jamSelesai: "09:00",
        tokenAkses: "AB12CD",
        kkm: 75,
        status: "AKTIF",
        questionIds: ["q1"],
      }).valid,
      false
    );

    assert.equal(
      validateCbtExamInput({
        classId: "c1",
        judul: "UH Bab 1",
        durasiMenit: 2,
        tanggalMulai: "2026-12-10",
        jamMulai: "08:00",
        tanggalSelesai: "2026-12-10",
        jamSelesai: "10:00",
        tokenAkses: "AB12CD",
        kkm: 75,
        status: "AKTIF",
        questionIds: ["q1"],
      }).valid,
      false
    );

    assert.equal(
      validateCbtExamInput({
        classId: "c1",
        judul: "UH Bab 1",
        durasiMenit: 45,
        tanggalMulai: "2026-12-10",
        jamMulai: "08:00",
        tanggalSelesai: "2026-12-10",
        jamSelesai: "10:00",
        tokenAkses: "AB12CD",
        kkm: 75,
        status: "AKTIF",
        questionIds: [],
      }).valid,
      false
    );
  });

  it("menerima paket ujian valid dengan jam 24H WIB", () => {
    assert.deepEqual(
      validateCbtExamInput({
        classId: "c1",
        judul: "Penilaian Tengah Semester Ganjil",
        durasiMenit: 90,
        tanggalMulai: "2026-12-10",
        jamMulai: "07:30",
        tanggalSelesai: "2026-12-10",
        jamSelesai: "12:00",
        tokenAkses: "PTS26A",
        kkm: 75,
        status: "AKTIF",
        questionIds: ["q1", "q2"],
      }),
      { valid: true, error: null }
    );
  });
});

describe("shuffleWithSeed & generator kode/token", () => {
  it("menghasilkan urutan acak deterministik untuk seed yang sama", () => {
    const items = ["q1", "q2", "q3", "q4", "q5", "q6"];
    const first = shuffleWithSeed(items, "attempt-123");
    const second = shuffleWithSeed(items, "attempt-123");
    assert.deepEqual(first, second);
    assert.equal(first.length, items.length);
    assert.deepEqual([...first].sort(), [...items].sort());
  });

  it("menghasilkan kode ujian dan token akses sesuai format aman", () => {
    const code = generateCbtExamCode();
    const token = generateCbtAccessToken();
    assert.match(code, /^CBT-[A-Z0-9]{6}$/);
    assert.match(token, /^[A-Z0-9]{6}$/);
  });
});

describe("computeCbtAttemptScore", () => {
  it("menghitung skor PG dan Benar/Salah otomatis tanpa esai menjadi status SELESAI", () => {
    const result = computeCbtAttemptScore(
      [
        { id: "q1", tipe: "PG", kunci_jawaban: "A", poin: 20 },
        { id: "q2", tipe: "BENAR_SALAH", kunci_jawaban: "BENAR", poin: 30 },
        { id: "q3", tipe: "PG", kunci_jawaban: "C", poin: 50 },
      ],
      { q1: "a", q2: "SALAH", q3: "C" }
    );

    assert.equal(result.hasEssay, false);
    assert.equal(result.correctCount, 2);
    assert.equal(result.totalQuestions, 3);
    assert.equal(result.skorOtomatis, 70);
    assert.equal(result.skorAkhir, 70);
    assert.equal(result.status, "SELESAI");
  });

  it("menghitung skor gabungan setelah soal esai dikoreksi guru", () => {
    const questions = [
      { id: "q1", tipe: "PG" as const, kunci_jawaban: "B", poin: 60 },
      { id: "q2", tipe: "ESAI" as const, kunci_jawaban: "Fotosintesis", poin: 40 },
    ];
    const pending = computeCbtAttemptScore(questions, { q1: "B", q2: "Proses tumbuhan" });
    assert.equal(pending.hasEssay, true);
    assert.equal(pending.skorOtomatis, 60);
    assert.equal(pending.skorAkhir, null);
    assert.equal(pending.status, "PERLU_KOREKSI");

    const graded = computeCbtAttemptScore(
      questions,
      { q1: "B", q2: "Proses tumbuhan" },
      { q2: 35 }
    );
    assert.equal(graded.skorOtomatis, 60);
    assert.equal(graded.skorAkhir, 95);
    assert.equal(graded.status, "SELESAI");
  });
});

describe("buildCbtWhatsAppShare, buildCbtResultsCsv & formatDurationMinutesSeconds", () => {
  it("menyusun pesan WhatsApp berisi link, token, dan jadwal 24 jam WIB", () => {
    const text = buildCbtWhatsAppShare({
      judul: "UH Matematika Bab 2",
      namaKelas: "X IPA 1",
      mataPelajaran: "Matematika",
      durasiMenit: 60,
      tanggalMulai: "2026-12-10",
      jamMulai: "08:00",
      tanggalSelesai: "2026-12-10",
      jamSelesai: "10:00",
      kodeUjian: "CBT-9K2M4P",
      tokenAkses: "MTK12A",
      examUrl: "https://ruang-pintarv5.vercel.app/ujian/CBT-9K2M4P",
    });

    assert.match(text, /UH Matematika Bab 2/);
    assert.match(text, /Token:\s*\*MTK12A\*/);
    assert.match(text, /08:00/);
    assert.match(text, /WIB/);
    assert.match(text, /\/ujian\/CBT-9K2M4P/);
  });

  it("menghasilkan CSV hasil CBT aman dari formula injection", () => {
    const csv = buildCbtResultsCsv({
      examTitle: "UH1",
      className: "X DKV 1",
      students: [{ id: "s1", nama_lengkap: "=CMD('evil')", nisn: "0011223344" }],
      attempts: [
        {
          id: "a1",
          exam_id: "e1",
          class_id: "c1",
          student_id: "s1",
          status: "SELESAI",
          jawaban_json: {},
          skor_esai_json: {},
          skor_otomatis: 85,
          skor_akhir: 85,
          jumlah_benar: 17,
          jumlah_soal: 20,
          tab_switch_count: 1,
          durasi_detik: 1200,
          mulai_at: "2026-12-10T01:00:00Z",
          selesai_at: "2026-12-10T01:20:00Z",
        },
      ],
    });

    assert.ok(csv.startsWith("\uFEFF"));
    assert.match(csv, /'=CMD\('evil'\)/);
    assert.match(csv, /85/);
  });

  it("memformat hitung mundur timer ujian dengan benar", () => {
    assert.equal(formatDurationMinutesSeconds(65), "01:05");
    assert.equal(formatDurationMinutesSeconds(3661), "01:01:01");
  });
});
