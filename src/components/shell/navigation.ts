export type ShellRole = "TEACHER" | "GUARDIAN";

export interface ShellUser {
  id: string;
  email: string;
  nama_lengkap: string;
  role: ShellRole;
  teacher_mode: "TRIAL" | "JOIN" | null;
  school_name: string | null;
  school_raw_name?: string | null;
  school_jenjang?: "SD" | "SMP" | "SMA" | "SMK" | "UMUM" | null;
  avatar_id?: string | null;
  onboarding_completed_at?: string | null;
  trial_days_remaining: number;
  is_trial_active: boolean;
  is_super_admin?: boolean;
  has_paid_plan?: boolean;
  active_plan_code?: string | null;
  active_plan_label?: string | null;
}

export interface NavItem {
  id: string;
  title: string;
  href: string;
  iconName: string;
  roles: ShellRole[];
  badge?: string;
}

export interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

export interface BreadcrumbItem {
  label: string;
  href: string;
  isCurrent?: boolean;
}

export const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: "main",
    title: "Menu Utama",
    items: [
      {
        id: "dashboard",
        title: "Dashboard",
        href: "/dashboard",
        iconName: "LayoutDashboard",
        roles: ["TEACHER", "GUARDIAN"],
      },
      {
        id: "guardian-announcements",
        title: "Pengumuman",
        href: "/pengumuman",
        iconName: "Megaphone",
        roles: ["GUARDIAN"],
      },
    ],
  },
  {
    id: "teacher-ops",
    title: "Akademik & Pengajaran",
    items: [
      {
        id: "teacher-classes",
        title: "Kelas Saya",
        href: "/kelas-saya",
        iconName: "School",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-materials",
        title: "Materi Pembelajaran",
        href: "/materi",
        iconName: "BookOpen",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-attendance",
        title: "Presensi & Jurnal",
        href: "/presensi-kelas",
        iconName: "UserCheck",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-sessions",
        title: "Pembelajaran & Tugas",
        href: "/sesi-pembelajaran",
        iconName: "PlayCircle",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-grades",
        title: "Buku Nilai & Rapor",
        href: "/penilaian",
        iconName: "GraduationCap",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-cbt",
        title: "CBT & Bank Soal",
        href: "/cbt-ujian",
        iconName: "FileCheck",
        roles: ["TEACHER"],
      },
    ],
  },
  {
    id: "teacher-comm",
    title: "Komunikasi & Agenda",
    items: [
      {
        id: "teacher-schedule",
        title: "Jadwal Mengajar",
        href: "/jadwal-saya",
        iconName: "Calendar",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-announcements",
        title: "Pesan & Pengumuman",
        href: "/pengumuman",
        iconName: "Megaphone",
        roles: ["TEACHER"],
      },
      {
        id: "teacher-calendar",
        title: "Kalender Akademik",
        href: "/kalender-akademik",
        iconName: "CalendarDays",
        roles: ["TEACHER"],
      },
    ],
  },
];

export function getFilteredNavigation(role: ShellRole, isSuperAdmin = false): NavGroup[] {
  if (isSuperAdmin) {
    return [
      {
        id: "super-admin-main",
        title: "Menu Utama",
        items: [
          {
            id: "super-admin-dashboard",
            title: "Dashboard",
            href: "/super-admin",
            iconName: "LayoutDashboard",
            roles: ["TEACHER", "GUARDIAN"],
          },
        ],
      },
      {
        id: "super-admin-manage",
        title: "Kelola Platform",
        items: [
          {
            id: "super-admin-schools",
            title: "Sekolah & Paket",
            href: "/super-admin/sekolah",
            iconName: "Building2",
            roles: ["TEACHER", "GUARDIAN"],
          },
          {
            id: "super-admin-users",
            title: "Guru & Wali Murid",
            href: "/super-admin/pengguna",
            iconName: "Users",
            roles: ["TEACHER", "GUARDIAN"],
          },
          {
            id: "super-admin-logs",
            title: "Catatan Aktivitas",
            href: "/super-admin/aktivitas",
            iconName: "History",
            roles: ["TEACHER", "GUARDIAN"],
          },
        ],
      },
    ];
  }

  return NAVIGATION_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => item.roles.includes(role)),
  })).filter((group) => group.items.length > 0);
}
