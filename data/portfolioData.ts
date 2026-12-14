import type { OutfitType } from "@/components/VoxelCharacter";

export interface SocialLink {
  label: string;
  handle: string;
  url: string;
}

export interface ProfileData {
  fullName: string;
  nickname: string;
  role: string;
  headline: string;
  bio: string;
  location: string;
  availability: string;
  email: string;
  socials: SocialLink[];
}

export interface EducationItem {
  id: string;
  level: string;
  outfitKey: OutfitType;
  modeBadge: string;
  institution: string;
  field: string;
  period: string;
  story: string;
  highlights: string[];
  sortOrder?: number;
}

export interface SkillGroup {
  category: string;
  summary: string;
  items: string[];
  sortOrder?: number;
}

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  year: string;
  description: string;
  techStack: string[];
  demoUrl: string;
  repoUrl: string;
}

export interface GuestbookMessage {
  id: string;
  name: string;
  email: string;
  message: string;
  createdAt: string;
}

export const portfolioData: {
  profile: ProfileData;
  educations: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  initialGuestbook: GuestbookMessage[];
} = {
  profile: {
    fullName: "Kurniawan",
    nickname: "Kuro",
    role: "Full-Stack Web Developer & Creative Technologist",
    headline:
      "Merancang antarmuka web modern, sistem full-stack yang rapi, dan pengalaman 3D interaktif di browser.",
    bio: "Halo! Saya Kurniawan (akrab disapa Kuro). Saya memadukan rekayasa perangkat lunak full-stack dengan eksplorasi visual interaktif seperti Three.js dan WebGL untuk menciptakan produk digital yang fungsional sekaligus berkarakter.",
    location: "Indonesia",
    availability: "Terbuka untuk kolaborasi & proyek full-stack",
    email: "kuro.dev@example.com",
    socials: [
      {
        label: "GitHub",
        handle: "@kuro-dev",
        url: "https://github.com",
      },
      {
        label: "LinkedIn",
        handle: "Kurniawan (Kuro)",
        url: "https://linkedin.com",
      },
      {
        label: "Instagram",
        handle: "@kuro.codes",
        url: "https://instagram.com",
      },
    ],
  },

  educations: [
    {
      id: "pendidikan-sma",
      level: "SMA",
      outfitKey: "sma",
      modeBadge: "Mode: Seragam SMA",
      institution: "SMA Negeri 1 Nusantara",
      field: "Matematika & Ilmu Pengetahuan Alam (MIPA)",
      period: "2019 — 2022",
      story:
        "Di bangku SMA inilah rasa penasaran terhadap komputer pertama kali muncul. Bermula dari mengotak-atik HTML dan CSS sederhana di lab komputer sekolah serta mencoba logika dasar Pascal/C++, saya menyadari betapa serunya mengubah baris kode menjadi sesuatu yang bisa langsung dilihat dan dipakai orang lain.",
      highlights: [
        "Aktif di Ekstrakurikuler IT & Klub Pemrograman Sekolah",
        "Membangun website mading & profil acara kelas pertama dengan HTML, CSS, dan JavaScript",
        "Mengikuti pelatihan logika algoritma & persiapan Olimpiade Sains Komputer tingkat kota",
      ],
      sortOrder: 1,
    },
    {
      id: "pendidikan-kuliah",
      level: "Kuliah",
      outfitKey: "kuliah",
      modeBadge: "Mode: Almamater Kuliah",
      institution: "Universitas Teknologi Digital",
      field: "Sistem Informasi / Bisnis & Teknologi",
      period: "2022 — Sekarang",
      story:
        "Memilih fokus Sistem Informasi dan Bisnis & Teknologi mempertemukan minat teknis dengan pemahaman proses bisnis. Di masa kuliah, saya mendalami arsitektur aplikasi web modern, basis data relasional, serta eksplorasi grafik 3D berbasis React Three Fiber.",
      highlights: [
        "Koordinator Divisi Pengembangan Web di Himpunan Mahasiswa Sistem Informasi",
        "Asisten Praktikum Pemrograman Web & Perancangan Basis Data",
        "Finalis Hackathon Nasional dengan purwarupa platform analitik UMKM berbasis Next.js",
      ],
      sortOrder: 2,
    },
  ],

  skills: [
    {
      category: "Frontend",
      summary: "Antarmuka responsif, aksesibel, dan kaya interaksi.",
      items: [
        "Next.js (App Router)",
        "React 19",
        "TypeScript",
        "Tailwind CSS",
        "Framer Motion",
      ],
    },
    {
      category: "Backend",
      summary: "API terstruktur, autentikasi aman, dan alur server yang bersih.",
      items: [
        "Node.js",
        "Next.js Route Handlers",
        "REST & Server Actions",
        "Supabase Auth",
        "Edge Functions",
      ],
    },
    {
      category: "Database",
      summary: "Pemodelan skema relasional dan query yang efisien.",
      items: [
        "PostgreSQL",
        "Supabase",
        "Prisma ORM",
        "Row Level Security (RLS)",
        "Redis",
      ],
    },
    {
      category: "Creative / 3D",
      summary: "Visual spasial, karakter voxel, dan pengalaman WebGL ringan.",
      items: [
        "Three.js",
        "React Three Fiber",
        "@react-three/drei",
        "Voxel Modeling",
        "Interactive Shaders",
      ],
    },
  ],

  projects: [
    {
      id: "proj-kurofile-3d",
      title: "Kurofile 3D Interactive Space",
      category: "Creative Web & 3D",
      year: "2026",
      description:
        "Portofolio split-screen interaktif dengan karakter voxel 3D yang merespons posisi kursor, klik sapaan, serta mengganti kostum secara otomatis mengikuti alur cerita saat halaman di-scroll.",
      techStack: ["Next.js", "TypeScript", "React Three Fiber", "Tailwind CSS"],
      demoUrl: "https://example.com/demo/kurofile",
      repoUrl: "https://github.com",
    },
    {
      id: "proj-umkm-pulse",
      title: "NiagaPulse — Dashboard Bisnis & Stok",
      category: "Full-Stack SaaS",
      year: "2025",
      description:
        "Aplikasi manajemen inventaris, kasir ringan, dan ringkasan arus kas harian untuk pelaku UMKM dengan dukungan multi-cabang dan ekspor laporan otomatis.",
      techStack: ["Next.js", "Supabase", "PostgreSQL", "Tailwind CSS"],
      demoUrl: "https://example.com/demo/niagapulse",
      repoUrl: "https://github.com",
    },
    {
      id: "proj-kampus-hub",
      title: "CampusFlow — Portal Event & Organisasi",
      category: "Web Platform",
      year: "2025",
      description:
        "Sistem pendaftaran kepanitiaan, penjadwalan rapat, dan absensi QR-code bagi organisasi kemahasiswaan agar koordinasi lintas divisi berjalan transparan.",
      techStack: ["React", "TypeScript", "Node.js", "Prisma", "PostgreSQL"],
      demoUrl: "https://example.com/demo/campusflow",
      repoUrl: "https://github.com",
    },
    {
      id: "proj-voxel-studio",
      title: "MiniVoxel Kit — Komponen Karakter Web",
      category: "Open Source / Creative",
      year: "2024",
      description:
        "Eksperimen sistem komponen karakter blok 3D modular di browser tanpa aset eksternal berat, lengkap dengan kontrol pencahayaan studio dan animasi prosedural.",
      techStack: ["Three.js", "React Three Fiber", "Drei", "TypeScript"],
      demoUrl: "https://example.com/demo/minivoxel",
      repoUrl: "https://github.com",
    },
  ],

  initialGuestbook: [
    {
      id: "gb-1",
      name: "Raka Pratama",
      email: "raka@example.com",
      message:
        "Suka banget sama konsep scroll yang bikin karakter voxelnya ganti seragam otomatis!",
      createdAt: "Baru saja",
    },
  ],
};
