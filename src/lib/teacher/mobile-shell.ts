export type MobileNavRole = "TEACHER" | "GUARDIAN";

export interface MobileNavRouteItem {
  id: string;
  label: string;
  href: string;
}

export interface MobileSubpageHeaderMeta {
  title: string;
  subtitle: string;
}

export interface GuidedTourStep {
  id: string;
  targetId: string;
  title: string;
  description: string;
}

export const TEACHER_TOUR_STORAGE_KEY = "rp_teacher_guided_tour_v1_done";

export const TEACHER_GUIDED_TOUR_STEPS: GuidedTourStep[] = [
  {
    id: "live-class",
    targetId: "rp-tour-hero",
    title: "1. Kartu Kelas yang Sedang Berlangsung",
    description:
      "Saat jam mengajar dimulai, kelas aktif otomatis tampil di kartu teratas ini. Ketuk Mulai Presensi untuk langsung absen dalam satu ketuk.",
  },
  {
    id: "menu-presensi",
    targetId: "rp-tour-tile-presensi",
    title: "2. Menu Presensi Cepat",
    description:
      "Semua siswa otomatis tercatat Hadir. Cukup ketuk T, S, atau I pada siswa yang berhalangan lalu simpan dalam hitungan detik.",
  },
  {
    id: "menu-kelas",
    targetId: "rp-tour-tile-kelas",
    title: "3. Kelola Kelas & Impor Daftar Siswa",
    description:
      "Buka menu Kelas untuk membuat rombel baru dan menempel daftar nama siswa langsung dari pesan WhatsApp atau file Excel.",
  },
  {
    id: "menu-rekap",
    targetId: "rp-tour-tile-rekap",
    title: "4. Kirim Rekap ke WhatsApp",
    description:
      "Setelah presensi selesai, ketuk Rekap untuk menyalin ringkasan kehadiran rapi siap kirim ke grup wali murid atau grup kelas.",
  },
];

export function getTeacherMobileNavItems(
  userRole: MobileNavRole,
  isSuperAdmin = false
): MobileNavRouteItem[] {
  if (isSuperAdmin) {
    return [
      { id: "super-admin", label: "Super Admin", href: "/super-admin" },
      { id: "schools", label: "Sekolah", href: "/super-admin/sekolah" },
      { id: "users", label: "Pengguna", href: "/super-admin/pengguna" },
      { id: "activity", label: "Aktivitas", href: "/super-admin/aktivitas" },
      { id: "profile", label: "Akun", href: "/profil" },
    ];
  }

  if (userRole === "TEACHER") {
    return [
      { id: "home", label: "Beranda", href: "/dashboard" },
      { id: "schedule", label: "Jadwal", href: "/jadwal-saya" },
      { id: "attendance", label: "Presensi", href: "/presensi-kelas" },
      { id: "classes", label: "Kelas", href: "/kelas-saya" },
      { id: "profile", label: "Akun", href: "/profil" },
    ];
  }

  return [
    { id: "home", label: "Beranda", href: "/dashboard" },
    { id: "announcements", label: "Info", href: "/pengumuman" },
    { id: "profile", label: "Akun", href: "/profil" },
  ];
}

export function getMobileNavActiveIndex(
  pathname: string,
  items: MobileNavRouteItem[]
): number {
  const exact = items.findIndex((item) => pathname === item.href);
  if (exact >= 0) return exact;

  const prefixed = items.findIndex(
    (item) => item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`)
  );
  if (prefixed >= 0) return prefixed;

  return 0;
}

const SUBPAGE_HEADER_MAP: Record<string, MobileSubpageHeaderMeta> = {
  "/presensi-kelas": {
    title: "Presensi & Jurnal",
    subtitle: "Catat kehadiran 1 ketuk & rekap WA",
  },
  "/jadwal-saya": {
    title: "Jadwal Mengajar",
    subtitle: "Atur blok jam pelajaran mingguan",
  },
  "/kelas-saya": {
    title: "Kelas & Siswa",
    subtitle: "Kelola rombel dan daftar murid",
  },
  "/materi": {
    title: "Materi Pembelajaran",
    subtitle: "Bank modul ajar siap pakai",
  },
  "/penilaian": {
    title: "Buku Nilai & Rapor",
    subtitle: "Penilaian dan rekap capaian siswa",
  },
  "/sesi-pembelajaran": {
    title: "Pembelajaran & Tugas",
    subtitle: "Aktivitas kelas dan tugas harian",
  },
  "/cbt-ujian": {
    title: "CBT & Bank Soal",
    subtitle: "Ujian digital dan latihan soal",
  },
  "/kalender-akademik": {
    title: "Kalender Akademik",
    subtitle: "Agenda sekolah dan jadwal penting",
  },
  "/pengumuman": {
    title: "Pesan & Pengumuman",
    subtitle: "Informasi resmi sekolah & kelas",
  },
  "/data-siswa": {
    title: "Data Siswa",
    subtitle: "Direktori murid binaan Anda",
  },
  "/profil": {
    title: "Akun & Pengaturan",
    subtitle: "Profil guru, tema, dan panduan",
  },
  "/bantuan": {
    title: "Pusat Bantuan",
    subtitle: "Panduan singkat Ruang Pintar",
  },
};

export function resolveMobileSubpageHeader(
  pathname: string
): MobileSubpageHeaderMeta | null {
  if (pathname === "/dashboard" || pathname === "/super-admin") {
    return null;
  }
  if (pathname.startsWith("/kelas-saya/")) {
    return {
      title: "Detail Kelas",
      subtitle: "Siswa, presensi, dan materi kelas",
    };
  }
  return SUBPAGE_HEADER_MAP[pathname] ?? {
    title: "Ruang Pintar",
    subtitle: "Pendamping kelas digital guru",
  };
}

export function shouldAutoStartGuidedTour(input: {
  role: MobileNavRole;
  isSuperAdmin: boolean;
  onboardingOpen: boolean;
  authDialogOpen: boolean;
  alreadySeen: boolean;
}): boolean {
  if (input.isSuperAdmin || input.role !== "TEACHER") return false;
  if (input.onboardingOpen || input.authDialogOpen) return false;
  return !input.alreadySeen;
}
