"use client";

import { FormEvent, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import type { OutfitType } from "@/components/VoxelCharacter";
import {
  EducationItem,
  GuestbookMessage,
  portfolioData,
  ProfileData,
  ProjectItem,
  SkillGroup,
} from "@/data/portfolioData";
import { supabase } from "@/lib/supabase";
import {
  mapEducationRows,
  mapMessageRows,
  mapProfileRow,
  mapProjectRows,
  mapSkillRows,
  normalizeOutfitKey,
} from "@/lib/portfolioMapper";
import {
  INPUT_LIMITS,
  isValidEmail,
  sanitizeHttpUrl,
} from "@/lib/validation";

const SceneCanvas = dynamic(() => import("@/components/SceneCanvas"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="rounded-full border border-slate-200/80 bg-white/85 px-4 py-2 text-xs font-medium text-slate-600 shadow-sm backdrop-blur-md">
        Memuat karakter 3D...
      </div>
    </div>
  ),
});

type NavSectionId = "beranda" | "pendidikan" | "keahlian" | "proyek" | "kontak";

const NAV_LINKS: { id: NavSectionId; label: string }[] = [
  { id: "beranda", label: "Beranda" },
  { id: "pendidikan", label: "Pendidikan" },
  { id: "keahlian", label: "Keahlian" },
  { id: "proyek", label: "Proyek" },
  { id: "kontak", label: "Kontak" },
];

const OUTFIT_CONTROLS: { id: OutfitType; shortLabel: string; label: string }[] =
  [
    { id: "casual", shortLabel: "Casual", label: "Mode Casual" },
    { id: "sma", shortLabel: "SMA", label: "Seragam SMA" },
    { id: "kuliah", shortLabel: "Kuliah", label: "Almamater Kuliah" },
    { id: "kerja", shortLabel: "Kerja", label: "Mode Kerja" },
  ];

function getDefaultOutfitDialog(
  outfit: OutfitType,
  displayName: string
): string {
  switch (outfit) {
    case "casual":
      return `Mode santai! Halo, selamat datang di portofolio ${displayName}.`;
    case "sma":
      return "Masa SMA! Awal mula jatuh cinta pada logika & pemrograman.";
    case "kuliah":
      return "Masa kuliah! Mendalami Sistem Informasi & proyek web modern.";
    case "kerja":
      return "Mode kerja! Ini beberapa proyek unggulan yang pernah dibangun.";
  }
}

export default function Home() {
  const [activeOutfit, setActiveOutfit] = useState<OutfitType>("casual");
  const [activeDialog, setActiveDialog] = useState<string | undefined>(
    undefined
  );
  const [activeNav, setActiveNav] = useState<NavSectionId>("beranda");

  // Portfolio data states initialized with local fallback
  const [profile, setProfile] = useState<ProfileData>(portfolioData.profile);
  const [educations, setEducations] = useState<EducationItem[]>(
    portfolioData.educations
  );
  const [skills, setSkills] = useState<SkillGroup[]>(portfolioData.skills);
  const [projects, setProjects] = useState<ProjectItem[]>(
    portfolioData.projects
  );
  const [isLoadingData, setIsLoadingData] = useState<boolean>(Boolean(supabase));
  const [dataSource, setDataSource] = useState<"fallback" | "supabase">(
    "fallback"
  );

  // Guestbook / Contact form state
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestMessage, setGuestMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [guestbookEntries, setGuestbookEntries] = useState<GuestbookMessage[]>(
    portfolioData.initialGuestbook
  );

  // Load profile, educations, skills, projects (and recent messages) from Supabase
  useEffect(() => {
    const client = supabase;
    if (!client) {
      return;
    }

    let isCancelled = false;

    async function fetchPortfolioData() {
      if (!client) return;

      try {
        const [profileRes, educationsRes, skillsRes, projectsRes, messagesRes] =
          await Promise.all([
            client.from("profile").select("*").limit(1).maybeSingle(),
            client
              .from("educations")
              .select("*")
              .order("sort_order", { ascending: true }),
            client
              .from("skills")
              .select("*")
              .order("sort_order", { ascending: true }),
            client
              .from("projects")
              .select("*")
              .order("sort_order", { ascending: true }),
            client
              .from("messages")
              .select("id, sender_name, message, created_at")
              .order("created_at", { ascending: false })
              .limit(10),
          ]);

        if (isCancelled) return;

        let loadedFromSupabase = false;

        if (!profileRes.error && profileRes.data) {
          setProfile(
            mapProfileRow(
              profileRes.data as Record<string, unknown>,
              portfolioData.profile
            )
          );
          loadedFromSupabase = true;
        }

        if (
          !educationsRes.error &&
          Array.isArray(educationsRes.data) &&
          educationsRes.data.length > 0
        ) {
          setEducations(
            mapEducationRows(
              educationsRes.data as Record<string, unknown>[],
              portfolioData.educations
            )
          );
          loadedFromSupabase = true;
        }

        if (
          !skillsRes.error &&
          Array.isArray(skillsRes.data) &&
          skillsRes.data.length > 0
        ) {
          setSkills(
            mapSkillRows(
              skillsRes.data as Record<string, unknown>[],
              portfolioData.skills
            )
          );
          loadedFromSupabase = true;
        }

        if (
          !projectsRes.error &&
          Array.isArray(projectsRes.data) &&
          projectsRes.data.length > 0
        ) {
          setProjects(
            mapProjectRows(
              projectsRes.data as Record<string, unknown>[],
              portfolioData.projects
            )
          );
          loadedFromSupabase = true;
        }

        if (
          !messagesRes.error &&
          Array.isArray(messagesRes.data) &&
          messagesRes.data.length > 0
        ) {
          setGuestbookEntries(
            mapMessageRows(messagesRes.data as Record<string, unknown>[])
          );
        }

        if (loadedFromSupabase) {
          setDataSource("supabase");
        }
      } catch {
        // Keep local fallback data seamlessly on network/connection errors
      } finally {
        if (!isCancelled) {
          setIsLoadingData(false);
        }
      }
    }

    fetchPortfolioData();

    return () => {
      isCancelled = true;
    };
  }, []);

  // Scroll-triggered outfit and active nav tracking via IntersectionObserver
  useEffect(() => {
    const outfitSections = Array.from(
      document.querySelectorAll<HTMLElement>("[data-outfit-key]")
    );

    const outfitObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          const rawKey = el.dataset.outfitKey;
          if (!rawKey) continue;
          const nextOutfit = normalizeOutfitKey(rawKey);
          const customDialog = el.dataset.outfitDialog;
          setActiveOutfit(nextOutfit);
          setActiveDialog(
            customDialog ||
              getDefaultOutfitDialog(
                nextOutfit,
                profile.nickname || profile.fullName
              )
          );
        }
      },
      {
        rootMargin: "-45% 0px -45% 0px",
        threshold: 0,
      }
    );

    for (const el of outfitSections) {
      outfitObserver.observe(el);
    }

    const navObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const id = entry.target.id as NavSectionId;
          if (NAV_LINKS.some((link) => link.id === id)) {
            setActiveNav(id);
          }
        }
      },
      {
        rootMargin: "-42% 0px -48% 0px",
        threshold: 0,
      }
    );

    for (const link of NAV_LINKS) {
      const el = document.getElementById(link.id);
      if (el) navObserver.observe(el);
    }

    return () => {
      outfitObserver.disconnect();
      navObserver.disconnect();
    };
  }, [educations, profile.nickname, profile.fullName]);

  const handleManualOutfitChange = (nextOutfit: OutfitType) => {
    setActiveDialog(undefined);
    setActiveOutfit(nextOutfit);
  };

  const handleSmoothNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: NavSectionId
  ) => {
    e.preventDefault();
    setActiveNav(sectionId);
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const handleGuestbookSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = guestName.trim();
    const trimmedEmail = guestEmail.trim();
    const trimmedMessage = guestMessage.trim();

    if (!trimmedName || !trimmedEmail || !trimmedMessage) {
      setSubmitStatus({
        type: "error",
        text: "Mohon lengkapi Nama, Email, dan Pesan terlebih dahulu.",
      });
      return;
    }

    if (
      trimmedName.length > INPUT_LIMITS.name ||
      trimmedEmail.length > INPUT_LIMITS.email ||
      trimmedMessage.length > INPUT_LIMITS.guestMessage
    ) {
      setSubmitStatus({
        type: "error",
        text: `Panjang input melebihi batas (Nama maks ${INPUT_LIMITS.name}, Email maks ${INPUT_LIMITS.email}, Pesan maks ${INPUT_LIMITS.guestMessage} karakter).`,
      });
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setSubmitStatus({
        type: "error",
        text: "Format email belum valid. Contoh: nama@email.com",
      });
      return;
    }

    if (!supabase) {
      setSubmitStatus({
        type: "error",
        text: "Koneksi Supabase belum terkonfigurasi. Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (atau NEXT_PUBLIC_SUPABASE_ANON_KEY) tersedia di .env.local, lalu restart server dev.",
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitStatus(null);

    try {
      const { error } = await supabase.from("messages").insert([
        {
          sender_name: trimmedName,
          sender_email: trimmedEmail,
          message: trimmedMessage,
        },
      ]);

      if (error) {
        setSubmitStatus({
          type: "error",
          text: `Gagal mengirim pesan: ${error.message}`,
        });
        return;
      }

      const newEntry: GuestbookMessage = {
        id: `msg-${Date.now()}`,
        name: trimmedName,
        email: trimmedEmail,
        message: trimmedMessage,
        createdAt: "Baru saja",
      };

      setGuestbookEntries((prev) => [newEntry, ...prev]);
      setGuestName("");
      setGuestEmail("");
      setGuestMessage("");
      setSubmitStatus({
        type: "success",
        text: "Pesan berhasil dikirim dan tersimpan! Terima kasih sudah meninggalkan jejak.",
      });
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "Terjadi kesalahan jaringan.";
      setSubmitStatus({
        type: "error",
        text: `Gagal mengirim pesan: ${errorMessage}`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Floating Top Navbar */}
      <header className="pointer-events-none fixed inset-x-0 top-3 z-30 flex justify-center px-3 sm:top-4 sm:px-6">
        <nav
          aria-label="Navigasi utama"
          className="pointer-events-auto flex max-w-full items-center gap-1 overflow-x-auto rounded-full border border-slate-200/85 bg-white/85 px-2 py-1.5 shadow-lg shadow-slate-900/5 backdrop-blur-md"
        >
          <a
            href="#beranda"
            onClick={(e) => handleSmoothNavClick(e, "beranda")}
            className="hidden shrink-0 items-center gap-2 rounded-full px-3 py-1 text-xs font-bold tracking-tight text-slate-900 sm:flex"
          >
            <span className="h-2 w-2 rounded-full bg-sky-500" />
            {profile.nickname ? `${profile.nickname}.dev` : profile.fullName}
          </a>
          <span
            aria-hidden="true"
            className="hidden h-4 w-px bg-slate-200 sm:block"
          />
          {NAV_LINKS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => handleSmoothNavClick(e, item.id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>
      </header>

      <div className="relative lg:flex">
        {/* Sticky / Fixed 3D Character Stage */}
        <aside
          aria-label="Panggung karakter 3D interaktif"
          className="sticky top-0 z-10 h-[40vh] w-full overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-slate-50 via-sky-50/75 to-slate-200/90 lg:fixed lg:top-0 lg:right-0 lg:h-screen lg:w-1/2 lg:border-b-0 lg:border-l"
        >
          {/* Subtle studio floor glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-1/2 mx-auto h-64 w-64 -translate-y-1/2 rounded-full bg-sky-200/45 blur-3xl lg:h-96 lg:w-96"
          />

          {/* Active outfit & interaction status pill */}
          <div className="pointer-events-none absolute bottom-3 left-3 z-20 hidden items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-[11px] font-medium text-slate-600 shadow-sm backdrop-blur-md sm:flex lg:bottom-5 lg:left-5">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            <span>
              Klik karakter untuk menyapa &bull; Seret untuk memutar
            </span>
          </div>

          {/* 3D Voxel Canvas */}
          <div className="h-full w-full select-none">
            <SceneCanvas outfit={activeOutfit} dialogText={activeDialog} />
          </div>

          {/* Compact manual outfit switcher in bottom-right corner */}
          <div
            role="group"
            aria-label="Kontrol kostum manual"
            className="absolute right-3 bottom-3 z-20 flex items-center gap-1 rounded-xl border border-slate-200/85 bg-white/85 p-1 shadow-md shadow-slate-900/5 backdrop-blur-md lg:right-5 lg:bottom-5"
          >
            {OUTFIT_CONTROLS.map((option) => {
              const isSelected = activeOutfit === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  title={option.label}
                  aria-pressed={isSelected}
                  onClick={() => handleManualOutfitChange(option.id)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all sm:text-xs ${
                    isSelected
                      ? "bg-slate-900 text-white shadow-sm"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {option.shortLabel}
                </button>
              );
            })}
          </div>
        </aside>

        {/* Scrollable Portfolio Content */}
        <main className="relative z-0 w-full px-5 pt-8 pb-24 sm:px-8 lg:w-1/2 lg:px-12 lg:pt-24 xl:px-16">
          <div className="mx-auto max-w-2xl space-y-20 lg:space-y-28">
            {/* Section 1: Beranda */}
            <section
              id="beranda"
              data-outfit-key="casual"
              data-outfit-dialog={getDefaultOutfitDialog(
                "casual",
                profile.nickname || profile.fullName
              )}
              className="scroll-mt-[44vh] space-y-6 pt-2 lg:flex lg:min-h-[72vh] lg:scroll-mt-24 lg:flex-col lg:justify-center"
            >
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex w-fit items-center gap-2 rounded-full border border-sky-200 bg-sky-50 px-3.5 py-1 text-xs font-medium text-sky-800">
                  <span className="h-2 w-2 rounded-full bg-sky-500" />
                  {profile.availability}
                </div>
                {isLoadingData ? (
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-500">
                    Menyinkronkan data...
                  </span>
                ) : dataSource === "supabase" ? (
                  <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
                    Live Supabase
                  </span>
                ) : null}
              </div>

              <div className="space-y-3">
                <p className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
                  {profile.fullName}
                  {profile.nickname ? (
                    <> &ldquo;{profile.nickname}&rdquo;</>
                  ) : null}
                </p>
                <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl xl:text-5xl">
                  {profile.role}
                </h1>
                <p className="text-base leading-relaxed font-medium text-slate-700 sm:text-lg">
                  {profile.headline}
                </p>
                <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                  {profile.bio}
                </p>
              </div>

              {/* Action buttons + social links */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="#proyek"
                  onClick={(e) => handleSmoothNavClick(e, "proyek")}
                  className="inline-flex items-center justify-center rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800"
                >
                  Lihat Proyek
                </a>
                <a
                  href="#kontak"
                  onClick={(e) => handleSmoothNavClick(e, "kontak")}
                  className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-100"
                >
                  Hubungi Saya
                </a>
              </div>

              <div className="flex flex-wrap gap-2.5 pt-2">
                {profile.socials.map((social) => {
                  const safeUrl = sanitizeHttpUrl(social.url);
                  if (!safeUrl) return null;
                  return (
                    <a
                      key={social.label}
                      href={safeUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:text-slate-900"
                    >
                      <span className="font-semibold text-slate-900">
                        {social.label}
                      </span>
                      <span className="text-slate-400">&bull;</span>
                      <span className="text-slate-500">{social.handle}</span>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Section 2: Pendidikan (SMA -> Kuliah, terhubung dengan outfit_key) */}
            <section
              id="pendidikan"
              className="scroll-mt-[44vh] space-y-6 lg:scroll-mt-24"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-widest text-sky-600 uppercase">
                  Perjalanan Belajar
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Pendidikan
                </h2>
                <p className="text-sm text-slate-600">
                  Gulir melewati tiap jenjang untuk melihat karakter Kuro
                  berganti seragam dan ruangan mengikuti cerita perjalanannya.
                </p>
              </div>

              <div className="space-y-6">
                {educations.map((edu, index) => {
                  const isSma = edu.outfitKey === "sma";
                  const isCurrentOutfit = activeOutfit === edu.outfitKey;
                  const sectionDomId =
                    edu.outfitKey === "sma"
                      ? "pendidikan-sma"
                      : edu.outfitKey === "kuliah"
                        ? "pendidikan-kuliah"
                        : `pendidikan-${edu.id}-${index}`;

                  return (
                    <article
                      key={edu.id}
                      id={sectionDomId}
                      data-outfit-key={edu.outfitKey}
                      data-outfit-dialog={getDefaultOutfitDialog(
                        edu.outfitKey,
                        profile.nickname || profile.fullName
                      )}
                      className={`scroll-mt-[44vh] rounded-2xl border bg-white p-6 shadow-xs transition-all lg:scroll-mt-24 ${
                        isCurrentOutfit
                          ? "border-sky-300 ring-2 ring-sky-100"
                          : "border-slate-200/90"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                            isSma
                              ? "border border-blue-200 bg-blue-50 text-blue-700"
                              : "border border-amber-200 bg-amber-50 text-amber-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSma ? "bg-blue-500" : "bg-amber-500"
                            }`}
                          />
                          {edu.modeBadge}
                        </span>
                        <span className="text-xs font-medium text-slate-500">
                          {edu.period}
                        </span>
                      </div>

                      <div className="mt-4 space-y-1">
                        <h3 className="text-lg font-bold text-slate-900">
                          {edu.institution}
                        </h3>
                        <p className="text-sm font-medium text-sky-700">
                          {edu.field ? `${edu.level} — ${edu.field}` : edu.level}
                        </p>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        {edu.story}
                      </p>

                      {edu.highlights.length > 0 && (
                        <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                          {edu.highlights.map((item) => (
                            <li
                              key={item}
                              className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm"
                            >
                              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-400" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>

            {/* Section 3: Keahlian */}
            <section
              id="keahlian"
              className="scroll-mt-[44vh] space-y-6 lg:scroll-mt-24"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-widest text-sky-600 uppercase">
                  Stack &amp; Kapabilitas
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Keahlian
                </h2>
                <p className="text-sm text-slate-600">
                  Kombinasi teknologi full-stack dan eksplorasi 3D interaktif
                  untuk membangun aplikasi web dari ide hingga produksi.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {skills.map((group) => (
                  <div
                    key={group.category}
                    className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-slate-300"
                  >
                    <h3 className="text-base font-bold text-slate-900">
                      {group.category}
                    </h3>
                    {group.summary && (
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        {group.summary}
                      </p>
                    )}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {group.items.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 4: Proyek */}
            <section
              id="proyek"
              data-outfit-key="kerja"
              data-outfit-dialog="Mode kerja! Ini beberapa proyek unggulan yang pernah dibangun."
              className="scroll-mt-[44vh] space-y-6 lg:scroll-mt-24"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-2">
                  <p className="text-xs font-semibold tracking-widest text-sky-600 uppercase">
                    Karya Pilihan
                  </p>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                    Proyek Unggulan
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-slate-800" />
                  Mode: Kerja
                </span>
              </div>

              <div className="space-y-4">
                {projects.map((project) => (
                  <article
                    key={project.id}
                    className="group rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:border-slate-300 hover:shadow-md"
                  >
                    {(project.category || project.year) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-sky-700">
                          {project.category}
                        </span>
                        <span>{project.year}</span>
                      </div>
                    )}

                    <h3 className="mt-2 text-lg font-bold text-slate-900 transition-colors group-hover:text-sky-700">
                      {project.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {project.description}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {project.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {(() => {
                      const safeDemoUrl = sanitizeHttpUrl(project.demoUrl);
                      const safeRepoUrl = sanitizeHttpUrl(project.repoUrl);
                      if (!safeDemoUrl && !safeRepoUrl) return null;
                      return (
                        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4 text-xs font-semibold">
                          {safeDemoUrl && (
                            <a
                              href={safeDemoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-slate-900 underline decoration-slate-300 underline-offset-4 transition hover:text-sky-700 hover:decoration-sky-400"
                            >
                              Demo Langsung &rarr;
                            </a>
                          )}
                          {safeRepoUrl && (
                            <a
                              href={safeRepoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-slate-600 transition hover:text-slate-900"
                            >
                              Repositori
                            </a>
                          )}
                        </div>
                      );
                    })()}
                  </article>
                ))}
              </div>
            </section>

            {/* Section 5: Kontak & Buku Tamu */}
            <section
              id="kontak"
              data-outfit-key="casual"
              data-outfit-dialog="Yuk ngobrol atau tinggalkan jejak di buku tamu!"
              className="scroll-mt-[44vh] space-y-6 lg:scroll-mt-24"
            >
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-widest text-sky-600 uppercase">
                  Mari Terhubung
                </p>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Kontak &amp; Buku Tamu
                </h2>
                <p className="text-sm text-slate-600">
                  Punya ide proyek, peluang kolaborasi, atau sekadar ingin
                  menyapa? Tinggalkan pesan di bawah ini atau hubungi melalui{" "}
                  {isValidEmail(profile.email) ? (
                    <a
                      href={`mailto:${profile.email.trim()}`}
                      className="font-medium text-slate-900 underline decoration-slate-300 underline-offset-4 hover:decoration-slate-900"
                    >
                      {profile.email}
                    </a>
                  ) : (
                    <span className="font-medium text-slate-900">
                      {profile.email}
                    </span>
                  )}
                  .
                </p>
              </div>

              <form
                onSubmit={handleGuestbookSubmit}
                noValidate
                className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="guest-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Nama <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="guest-name"
                      name="name"
                      type="text"
                      required
                      maxLength={INPUT_LIMITS.name}
                      disabled={isSubmitting}
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Nama kamu"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 disabled:opacity-60"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="guest-email"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Email <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="guest-email"
                      name="email"
                      type="email"
                      required
                      maxLength={INPUT_LIMITS.email}
                      disabled={isSubmitting}
                      value={guestEmail}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 disabled:opacity-60"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="guest-message"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Pesan <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    id="guest-message"
                    name="message"
                    rows={3}
                    required
                    maxLength={INPUT_LIMITS.guestMessage}
                    disabled={isSubmitting}
                    value={guestMessage}
                    onChange={(e) => setGuestMessage(e.target.value)}
                    placeholder="Tulis pesan atau catatan di buku tamu..."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100 disabled:opacity-60"
                  />
                </div>

                {submitStatus && (
                  <p
                    role="status"
                    aria-live="polite"
                    className={`rounded-xl px-3.5 py-2 text-xs font-medium ${
                      submitStatus.type === "success"
                        ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                        : "border border-rose-200 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {submitStatus.text}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[11px] text-slate-400">
                    {supabase
                      ? "Terhubung ke tabel messages Supabase"
                      : "Menunggu konfigurasi Supabase (.env.local)"}
                  </span>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isSubmitting ? "Mengirim pesan..." : "Kirim Pesan"}
                  </button>
                </div>
              </form>

              {/* Recent guestbook preview */}
              <div className="space-y-3">
                <h3 className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  Jejak Buku Tamu ({guestbookEntries.length})
                </h3>
                <div className="space-y-2.5">
                  {guestbookEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-slate-200/80 bg-white/80 px-4 py-3 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900">
                          {entry.name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {entry.createdAt}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {entry.message}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <footer className="border-t border-slate-200/80 pt-6 text-xs text-slate-500">
                &copy; 2026 {profile.fullName}
                {profile.nickname ? ` (${profile.nickname})` : ""}. Dibangun
                dengan Next.js &amp; React Three Fiber.
              </footer>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
