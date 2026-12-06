export type UserRole = "TEACHER" | "GUARDIAN";
export type TeacherMode = "TRIAL" | "JOIN";
export type SchoolJenjang = "SD" | "SMP" | "SMA" | "SMK" | "UMUM";

export interface SchoolChoiceInput {
  schoolId?: string;
  newSchoolName?: string;
  jenjang?: SchoolJenjang;
  npsn?: string;
}

export interface RegisterValidationInput {
  role: UserRole;
  teacherMode: TeacherMode;
  namaLengkap: string;
  email: string;
  password?: string;
  confirmPassword?: string;
  requirePassword?: boolean;
  schoolChoice: SchoolChoiceInput | null;
}

export interface ValidationResult {
  valid: boolean;
  error: string | null;
}

/**
 * Sanitizes internal redirect paths to prevent open-redirect attacks.
 */
export function sanitizeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/")) return fallback;
  if (trimmed.startsWith("//") || trimmed.startsWith("/\\")) return fallback;
  if (/[\r\n\0]/.test(trimmed)) return fallback;
  return trimmed;
}

/**
 * Validates strong password rules matching Ruang Pintar security policy.
 */
export function validatePasswordStrength(password: string): ValidationResult {
  if (password.length < 8) {
    return { valid: false, error: "Kata sandi minimal 8 karakter." };
  }

  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  if (!hasUpper || !hasLower || !hasNumber || !hasSymbol) {
    return {
      valid: false,
      error:
        "Kata sandi wajib memadukan huruf besar, huruf kecil, angka, dan simbol (misal: RuangPintar@2026).",
    };
  }

  return { valid: true, error: null };
}

/**
 * Validates registration and profile-completion form inputs.
 */
export function validateRegisterInput(input: RegisterValidationInput): ValidationResult {
  const nama = input.namaLengkap.trim();
  const email = input.email.trim();

  if (nama.length < 2) {
    return { valid: false, error: "Nama lengkap minimal 2 karakter." };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: "Format email tidak valid." };
  }

  const requirePassword = input.requirePassword ?? true;
  if (requirePassword) {
    const password = input.password ?? "";
    const strength = validatePasswordStrength(password);
    if (!strength.valid) return strength;

    if (password !== (input.confirmPassword ?? "")) {
      return { valid: false, error: "Konfirmasi kata sandi tidak cocok." };
    }
  }

  if (input.role === "GUARDIAN") {
    const hasSchoolId = Boolean(input.schoolChoice?.schoolId?.trim());
    const hasNewSchool = Boolean(
      input.schoolChoice?.newSchoolName && input.schoolChoice.newSchoolName.trim().length >= 2
    );
    if (!hasSchoolId && !hasNewSchool) {
      return {
        valid: false,
        error: "Pilih sekolah tempat anak bersekolah atau tulis nama sekolah.",
      };
    }
  }

  if (input.role === "TEACHER" && input.teacherMode === "JOIN") {
    const hasSchoolId = Boolean(input.schoolChoice?.schoolId?.trim());
    const hasNewSchool = Boolean(
      input.schoolChoice?.newSchoolName && input.schoolChoice.newSchoolName.trim().length >= 2
    );
    if (!hasSchoolId && !hasNewSchool) {
      return {
        valid: false,
        error: "Pilih sekolah yang ditemukan atau buat profil sekolah baru terlebih dahulu.",
      };
    }
  }

  return { valid: true, error: null };
}

/**
 * Builds redirect targets for legacy English auth routes while preserving query params.
 */
export function buildCompatRedirectUrl(
  targetPath: string,
  searchParams: Record<string, string | string[] | undefined>
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    if (typeof value === "string" && value.length > 0) {
      params.set(key, value);
    } else if (Array.isArray(value) && typeof value[0] === "string" && value[0].length > 0) {
      params.set(key, value[0]);
    }
  }
  const qs = params.toString();
  return qs ? `${targetPath}?${qs}` : targetPath;
}

/**
 * Translates common English Supabase Auth error messages into friendly Indonesian copy.
 */
export function formatAuthErrorMessage(
  rawMessage: string | null | undefined,
  fallback = "Pendaftaran gagal. Periksa kembali data Anda."
): string {
  const msg = (rawMessage || "").trim();
  if (!msg) return fallback;

  const lower = msg.toLowerCase();

  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return "Batas pengiriman email sementara tercapai. Tunggu beberapa menit atau gunakan Daftar Cepat dengan Google.";
  }

  if (lower.includes("already registered") || lower.includes("already been registered")) {
    return "Email ini sudah terdaftar. Silakan masuk atau gunakan Google Login.";
  }

  if (lower.includes("invalid login credentials")) {
    return "Email atau kata sandi salah.";
  }

  if (lower.includes("email not confirmed")) {
    return "Email Anda belum diverifikasi. Cek kotak masuk atau folder spam email Anda.";
  }

  if (
    lower.includes("email address") &&
    (lower.includes("invalid") || lower.includes("not authorized"))
  ) {
    return "Alamat email tidak valid atau tidak dapat digunakan. Gunakan alamat email aktif (seperti Gmail/sekolah).";
  }

  if (lower.includes("unable to validate email")) {
    return "Format alamat email tidak dapat divalidasi. Periksa kembali email Anda.";
  }

  if (lower.includes("password") && lower.includes("least")) {
    return "Kata sandi minimal 8 karakter.";
  }

  return msg;
}
