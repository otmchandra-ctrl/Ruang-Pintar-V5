import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeRedirectPath,
  validatePasswordStrength,
  validateRegisterInput,
  buildCompatRedirectUrl,
  formatAuthErrorMessage,
} from "./validation.ts";

describe("sanitizeRedirectPath", () => {
  it("mengizinkan path internal yang valid", () => {
    assert.equal(sanitizeRedirectPath("/dashboard"), "/dashboard");
    assert.equal(
      sanitizeRedirectPath("/lengkapi-profil?source=google"),
      "/lengkapi-profil?source=google"
    );
  });

  it("menolak URL eksternal, protocol-relative, atau nilai kosong dan mengembalikan fallback", () => {
    assert.equal(sanitizeRedirectPath("https://evil.example/phish"), "/dashboard");
    assert.equal(sanitizeRedirectPath("http://evil.example"), "/dashboard");
    assert.equal(sanitizeRedirectPath("//evil.example/path"), "/dashboard");
    assert.equal(sanitizeRedirectPath("/\\evil.example"), "/dashboard");
    assert.equal(sanitizeRedirectPath(""), "/dashboard");
    assert.equal(sanitizeRedirectPath(null), "/dashboard");
    assert.equal(sanitizeRedirectPath(undefined, "/masuk"), "/masuk");
  });
});

describe("validatePasswordStrength", () => {
  it("menolak kata sandi kurang dari 8 karakter atau hanya huruf/hanya angka", () => {
    assert.equal(validatePasswordStrength("Ab1!").valid, false);
    assert.equal(validatePasswordStrength("abcdefgh").valid, false);
    assert.equal(validatePasswordStrength("12345678").valid, false);
    assert.equal(validatePasswordStrength("Abcdefgh").valid, false);
  });

  it("menerima kata sandi minimal 8 karakter dengan kombinasi huruf dan angka tanpa wajib simbol", () => {
    assert.deepEqual(validatePasswordStrength("RuangPintar2026"), {
      valid: true,
      error: null,
    });
    assert.deepEqual(validatePasswordStrength("RuangPintar@2026"), {
      valid: true,
      error: null,
    });
  });
});

describe("validateRegisterInput", () => {
  it("menolak pendaftaran guru mode JOIN tanpa pilihan sekolah", () => {
    const result = validateRegisterInput({
      role: "TEACHER",
      teacherMode: "JOIN",
      namaLengkap: "Budi Setiawan",
      email: "budi@sekolah.sch.id",
      password: "RuangPintar@2026",
      confirmPassword: "RuangPintar@2026",
      schoolChoice: null,
    });

    assert.equal(result.valid, false);
    assert.ok(result.error);
  });

  it("menerima pendaftaran guru mode TRIAL tanpa harus memilih sekolah", () => {
    const result = validateRegisterInput({
      role: "TEACHER",
      teacherMode: "TRIAL",
      namaLengkap: "Budi Setiawan",
      email: "budi@sekolah.sch.id",
      password: "RuangPintar@2026",
      confirmPassword: "RuangPintar@2026",
      schoolChoice: null,
    });

    assert.equal(result.valid, true);
    assert.equal(result.error, null);
  });

  it("menolak pendaftaran wali murid tanpa schoolId atau nama sekolah", () => {
    const result = validateRegisterInput({
      role: "GUARDIAN",
      teacherMode: "TRIAL",
      namaLengkap: "Hendra Setiawan",
      email: "hendra@gmail.com",
      password: "RuangPintar@2026",
      confirmPassword: "RuangPintar@2026",
      schoolChoice: null,
    });

    assert.equal(result.valid, false);
  });

  it("mengizinkan onboarding Google tanpa password ketika requirePassword=false", () => {
    const result = validateRegisterInput({
      role: "GUARDIAN",
      teacherMode: "TRIAL",
      namaLengkap: "Hendra Setiawan",
      email: "hendra@gmail.com",
      requirePassword: false,
      schoolChoice: { schoolId: "school-123" },
    });

    assert.equal(result.valid, true);
  });
});

describe("buildCompatRedirectUrl", () => {
  it("meneruskan query string saat redirect dari rute lama ke rute Bahasa Indonesia", () => {
    assert.equal(buildCompatRedirectUrl("/masuk", {}), "/masuk");
    assert.equal(
      buildCompatRedirectUrl("/daftar", { role: "guardian", paket: "trial" }),
      "/daftar?role=guardian&paket=trial"
    );
    assert.equal(
      buildCompatRedirectUrl("/masuk", { error: ["google_failed", "ignored"] }),
      "/masuk?error=google_failed"
    );
  });
});

describe("formatAuthErrorMessage", () => {
  it("menerjemahkan pesan error umum Supabase ke Bahasa Indonesia", () => {
    assert.match(
      formatAuthErrorMessage("email rate limit exceeded"),
      /batas pengiriman email/i
    );
    assert.match(
      formatAuthErrorMessage('Email address "foo@example.com" is invalid'),
      /email tidak valid atau tidak dapat digunakan/i
    );
    assert.match(
      formatAuthErrorMessage("User already registered"),
      /sudah terdaftar/i
    );
    assert.match(
      formatAuthErrorMessage("Invalid login credentials"),
      /Email atau kata sandi salah/i
    );
  });
});
