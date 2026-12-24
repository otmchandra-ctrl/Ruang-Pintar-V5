export interface LandingMetricItem {
  value: number;
  prefix?: string;
  suffix: string;
  label: string;
}

export const LANDING_METRICS: LandingMetricItem[] = [
  {
    value: 15,
    suffix: " Detik",
    label: "Catat Presensi 1 Kelas",
  },
  {
    value: 30,
    suffix: " Hari",
    label: "Uji Coba Gratis Penuh",
  },
  {
    value: 4,
    suffix: " Langkah",
    label: "Setup Kelas & Jadwal",
  },
  {
    value: 20,
    prefix: "Rp ",
    suffix: "rb",
    label: "Guru Pro per Bulan",
  },
];

export interface LandingFeaturePillar {
  id: string;
  title: string;
  description: string;
  image: string;
  imageAlt: string;
  highlights: string[];
}

export const LANDING_FEATURE_PILLARS: LandingFeaturePillar[] = [
  {
    id: "presensi",
    title: "Kelas, Jadwal & Presensi 15 Detik",
    description:
      "Kelola data rombel, impor daftar siswa dari Excel, atur jadwal anti-bentrok, dan catat presensi 1-ketuk langsung dari HP.",
    image: "/images/features/feature-lms-3d.png",
    imageAlt: "Ilustrasi ruang kelas digital dan presensi guru",
    highlights: [
      "Rekap WhatsApp otomatis ke wali kelas",
      "Ekspor riwayat & jurnal KBM ke CSV",
    ],
  },
  {
    id: "cbt",
    title: "CBT Ujian Online & Bank Soal",
    description:
      "Susun bank soal pilihan ganda, benar/salah, dan esai. Bagikan tautan ujian khusus siswa tanpa wajib daftar email.",
    image: "/images/features/feature-cbt-3d.png",
    imageAlt: "Ilustrasi ujian CBT online anti-curang",
    highlights: [
      "Acak urutan soal & deteksi pindah tab",
      "Koreksi PG otomatis & sinkron ke nilai",
    ],
  },
  {
    id: "nilai",
    title: "Buku Nilai, Leger & Portal Siswa",
    description:
      "Hitung nilai akhir berbobot formatif & sumatif sesuai KKM, unduh leger CSV, dan beri siswa akses pantau kehadiran.",
    image: "/images/features/feature-leger-3d.png",
    imageAlt: "Ilustrasi buku nilai dan leger Kurikulum Merdeka",
    highlights: [
      "Predikat otomatis Kurikulum Merdeka",
      "Akun siswa dikelola & direset guru",
    ],
  },
];

export interface RoleWorkflowItem {
  id: "guru" | "siswa" | "sekolah";
  label: string;
  headline: string;
  summary: string;
  ctaLabel: string;
  ctaHref: string;
  steps: {
    step: string;
    title: string;
    detail: string;
  }[];
  previewTitle: string;
  previewBadge: string;
  previewRows: {
    label: string;
    value: string;
    tone: "blue" | "emerald" | "slate";
  }[];
}

export const ROLE_WORKFLOWS: RoleWorkflowItem[] = [
  {
    id: "guru",
    label: "Guru Pengampu",
    headline: "Dari HP di Ruang Kelas, Semua Administrasi Mengajar Rapi.",
    summary:
      "Tanpa pindah-pindah aplikasi: daftar kelas, tempel data siswa dari Excel, catat presensi 1-ketuk, sampai nilai ujian masuk otomatis ke leger.",
    ctaLabel: "Coba Gratis 30 Hari",
    ctaHref: "/daftar?paket=trial",
    steps: [
      {
        step: "01",
        title: "Impor Siswa & Jadwal 4 Langkah",
        detail:
          "Salin-tempel daftar siswa dari Excel dan susun jam mengajar 24 jam WIB tanpa bentrok.",
      },
      {
        step: "02",
        title: "Presensi & Jurnal KBM 15 Detik",
        detail:
          "Default semua hadir—tinggal ketuk H/T/S/I/A untuk yang berhalangan lalu kirim rekap ke WhatsApp.",
      },
      {
        step: "03",
        title: "Tugas, CBT & Leger Otomatis",
        detail:
          "Nilai tugas dan skor ujian CBT langsung terhubung ke Buku Nilai serta siap diekspor ke CSV.",
      },
    ],
    previewTitle: "Kokpit Mengajar Hari Ini",
    previewBadge: "Mode Guru",
    previewRows: [
      { label: "X RPL 1 • Pemrograman Web", value: "07:30 – 09:00 WIB", tone: "blue" },
      { label: "Kehadiran Tercatat", value: "34 / 36 Hadir", tone: "emerald" },
      { label: "Ujian CBT Aktif", value: "1 Paket Berjalan", tone: "slate" },
    ],
  },
  {
    id: "siswa",
    label: "Siswa (Portal & CBT)",
    headline: "Masuk Pakai Kode Siswa atau NISN, Tanpa Wajib Gmail.",
    summary:
      "Siswa langsung mendapat akun dari guru kelasnya untuk melihat persentase kehadiran, jadwal pelajaran, dan mengerjakan ujian CBT.",
    ctaLabel: "Masuk Portal Siswa",
    ctaHref: "/masuk?peran=siswa",
    steps: [
      {
        step: "01",
        title: "Akun & Reset Sandi oleh Guru",
        detail:
          "Guru mengaktifkan akun sekelas sekaligus dan membagikan Kode Siswa (S-XXXXXX) beserta sandi awal.",
      },
      {
        step: "02",
        title: "Pantau Persentase Kehadiran",
        detail:
          "Siswa melihat rekap Hadir, Terlambat, Sakit, Izin, Alpa dan catatan materi tiap pertemuan.",
      },
      {
        step: "03",
        title: "Ikut Ujian CBT dari HP",
        detail:
          "Akses ujian ber-token dengan timer hitung mundur nyata dan draf jawaban tersimpan aman.",
      },
    ],
    previewTitle: "Portal Siswa — XI IPA 2",
    previewBadge: "Tanpa Email",
    previewRows: [
      { label: "Kode Siswa", value: "S-4K8M2P", tone: "blue" },
      { label: "Persentase Kehadiran", value: "96% (Hadir)", tone: "emerald" },
      { label: "Ujian CBT Tersedia", value: "Siap Dikerjakan", tone: "slate" },
    ],
  },
  {
    id: "sekolah",
    label: "Sekolah & Pimpinan",
    headline: "Satu Ekosistem Terkendali untuk Seluruh Dewan Guru.",
    summary:
      "Sekolah berlangganan lisensi terpadu agar seluruh guru otomatis aktif sebagai akun Pro tanpa membayar masing-masing.",
    ctaLabel: "Konsultasi Sekolah",
    ctaHref: "#biaya",
    steps: [
      {
        step: "01",
        title: "Lisensi Terpadu Satu Sekolah",
        detail:
          "Mendukung jenjang SD, SMP, SMA/SMK, hingga yayasan dengan pengelolaan akun guru terpusat.",
      },
      {
        step: "02",
        title: "Gabung Sekolah Tanpa Input Ulang",
        detail:
          "Guru yang sudah lebih dulu mencoba trial bisa terhubung langsung ke profil sekolah resmi.",
      },
      {
        step: "03",
        title: "Pendampingan Implementasi",
        detail:
          "Tim kami membantu penyiapan awal hingga seluruh guru lancar memakai dari HP maupun laptop.",
      },
    ],
    previewTitle: "Ringkasan Sekolah Mitra",
    previewBadge: "Lisensi Institusi",
    previewRows: [
      { label: "Status Guru Sekolah", value: "Semua Aktif Pro", tone: "emerald" },
      { label: "Sinkronisasi Kelas & Siswa", value: "Terpusat & Aman", tone: "blue" },
      { label: "Dukungan Implementasi", value: "Langsung via WA", tone: "slate" },
    ],
  },
];

export interface LandingFaqItem {
  q: string;
  a: string;
}

export const LANDING_FAQS: LandingFaqItem[] = [
  {
    q: "Apakah benar gratis 30 hari tanpa kartu kredit?",
    a: "Ya, 100% gratis selama 30 hari pertama dengan akses penuh fitur mengajar. Anda tidak perlu memasukkan kartu kredit maupun komitmen biaya apa pun saat mendaftar.",
  },
  {
    q: "Bagaimana jika masa coba 30 hari berakhir? Apakah data kelas hilang?",
    a: "Data Anda aman dan tidak pernah dihapus. Anda tetap dapat masuk, melihat riwayat kelas, dan mengunduh rekap presensi maupun leger nilai CSV kapan saja. Untuk terus menambah aktivitas penuh, Anda dapat memilih paket Guru Pro Rp 20.000/bulan atau lisensi sekolah.",
  },
  {
    q: "Apakah siswa wajib punya akun Gmail untuk ikut ujian atau melihat kehadiran?",
    a: "Tidak wajib. Guru dapat mengaktifkan akun siswa secara massal dari tab Siswa (menghasilkan Kode Siswa S-XXXXXX dan kata sandi awal), atau membagikan link ujian CBT ber-token yang langsung dibuka dari browser HP siswa.",
  },
  {
    q: "Bagaimana jika beberapa guru di sekolah saya mendaftar secara mandiri terlebih dahulu?",
    a: "Tidak masalah. Setiap guru dapat langsung memakai kelasnya masing-masing, lalu saat sekolah mengaktifkan Lisensi Sekolah Terpadu, akun dan data kelas guru tersebut tetap terjaga dan tersambung ke sekolah.",
  },
];

export const OFFICIAL_WHATSAPP_NUMBER = "6289674080660";

export function buildLandingWhatsAppUrl(message: string): string {
  return `https://wa.me/${OFFICIAL_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}
