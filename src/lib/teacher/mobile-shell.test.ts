import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  TEACHER_GUIDED_TOUR_STEPS,
  getMobileNavActiveIndex,
  getTeacherMobileNavItems,
  resolveMobileSubpageHeader,
  shouldAutoStartGuidedTour,
} from "./mobile-shell.ts";

describe("mobile bottom nav & subpage header helpers", () => {
  it("mengembalikan 5 tab navigasi mobile guru (Beranda, Jadwal, Presensi, Kelas, Akun) dan index aktif yang akurat", () => {
    const items = getTeacherMobileNavItems("TEACHER", false);
    assert.equal(items.length, 5);
    assert.deepEqual(
      items.map((x) => x.label),
      ["Beranda", "Jadwal", "Presensi", "Kelas", "Akun"]
    );

    assert.equal(getMobileNavActiveIndex("/dashboard", items), 0);
    assert.equal(getMobileNavActiveIndex("/jadwal-saya", items), 1);
    assert.equal(getMobileNavActiveIndex("/presensi-kelas", items), 2);
    assert.equal(getMobileNavActiveIndex("/kelas-saya/abc-123", items), 3);
    assert.equal(getMobileNavActiveIndex("/profil", items), 4);
    assert.equal(getMobileNavActiveIndex("/materi", items), 0);
  });

  it("memetakan header sub-halaman mobile tanpa mengulang sapaan Beranda", () => {
    assert.equal(resolveMobileSubpageHeader("/dashboard"), null);
    const presensi = resolveMobileSubpageHeader("/presensi-kelas");
    assert.ok(presensi);
    assert.equal(presensi.title, "Presensi & Jurnal");
    const kelasDetail = resolveMobileSubpageHeader("/kelas-saya/abc");
    assert.ok(kelasDetail);
    assert.equal(kelasDetail.title, "Detail Kelas");
  });

  it("menyediakan 4 langkah tutorial pemula dan hanya auto-start bila belum pernah selesai/ditolak", () => {
    assert.equal(TEACHER_GUIDED_TOUR_STEPS.length, 4);
    assert.equal(
      shouldAutoStartGuidedTour({
        role: "TEACHER",
        isSuperAdmin: false,
        onboardingOpen: false,
        authDialogOpen: false,
        alreadySeen: false,
      }),
      true
    );
    assert.equal(
      shouldAutoStartGuidedTour({
        role: "TEACHER",
        isSuperAdmin: false,
        onboardingOpen: true,
        authDialogOpen: false,
        alreadySeen: false,
      }),
      false
    );
    assert.equal(
      shouldAutoStartGuidedTour({
        role: "TEACHER",
        isSuperAdmin: false,
        onboardingOpen: false,
        authDialogOpen: false,
        alreadySeen: true,
      }),
      false
    );
  });
});
