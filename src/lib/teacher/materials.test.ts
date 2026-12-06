import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  summarizeMaterialsByClass,
  validateMaterialInput,
} from "./materials.ts";

describe("validateMaterialInput", () => {
  it("menolak judul terlalu pendek atau tautan non-HTTP(S) seperti javascript:", () => {
    assert.equal(
      validateMaterialInput({
        classId: "c1",
        judul: "A",
        tipe: "MODUL",
        status: "TERPUBLIKASI",
      }).valid,
      false
    );

    assert.equal(
      validateMaterialInput({
        classId: "c1",
        judul: "Modul Aljabar",
        tipe: "TAUTAN",
        tautanUrl: "javascript:alert(1)",
        status: "TERPUBLIKASI",
      }).valid,
      false
    );
  });

  it("menerima materi valid dengan atau tanpa tautan https://", () => {
    assert.deepEqual(
      validateMaterialInput({
        classId: "c1",
        judul: "Modul 1 — Persamaan Linear",
        babTopik: "Bab 1",
        tipe: "MODUL",
        tautanUrl: "https://drive.google.com/file/d/contoh",
        status: "TERPUBLIKASI",
      }),
      { valid: true, error: null }
    );

    assert.equal(
      validateMaterialInput({
        classId: "c1",
        judul: "LKPD Latihan Mandiri",
        tipe: "LKPD",
        tautanUrl: "",
        status: "DRAFT",
      }).valid,
      true
    );
  });
});

describe("summarizeMaterialsByClass", () => {
  it("menghitung jumlah materi terpublikasi, draft, dan per kelas", () => {
    const result = summarizeMaterialsByClass([
      { id: "m1", class_id: "c1", judul: "A", tipe: "MODUL", status: "TERPUBLIKASI" },
      { id: "m2", class_id: "c1", judul: "B", tipe: "LKPD", status: "DRAFT" },
      { id: "m3", class_id: "c2", judul: "C", tipe: "VIDEO", status: "TERPUBLIKASI" },
    ]);

    assert.equal(result.totalPublished, 2);
    assert.equal(result.totalDraft, 1);
    assert.equal(result.perClassCount.get("c1"), 2);
    assert.equal(result.perClassCount.get("c2"), 1);
  });
});
