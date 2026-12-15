"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  INPUT_LIMITS,
  isValidEmail,
  sanitizeHttpUrl,
} from "@/lib/validation";

type AdminTab = "profile" | "educations" | "skills" | "projects" | "messages";
type OutfitKey = "sma" | "kuliah" | "kerja" | "casual";

interface ProfileRow {
  id: string;
  name: string;
  nickname: string;
  role: string;
  bio: string;
  github_url: string;
  github_handle: string;
  linkedin_url: string;
  linkedin_handle: string;
  email: string;
}

interface EducationRow {
  id: string;
  level: string;
  outfit_key: OutfitKey;
  institution: string;
  period: string;
  description: string;
  sort_order: number;
}

interface SkillRow {
  id: string;
  category: string;
  name: string;
  sort_order: number;
}

interface ProjectRow {
  id: string;
  title: string;
  description: string;
  tags: string[];
  demo_url: string;
  repo_url: string;
  sort_order: number;
}

interface MessageRow {
  id: string;
  sender_name: string;
  sender_email: string;
  message: string;
  created_at: string;
}

interface NoticeState {
  type: "success" | "error";
  text: string;
}

const TABS: { id: AdminTab; label: string }[] = [
  { id: "profile", label: "Profil" },
  { id: "educations", label: "Pendidikan" },
  { id: "skills", label: "Keahlian" },
  { id: "projects", label: "Proyek" },
  { id: "messages", label: "Pesan Masuk" },
];

const OUTFIT_OPTIONS: { value: OutfitKey; label: string }[] = [
  { value: "sma", label: "sma (Seragam SMA)" },
  { value: "kuliah", label: "kuliah (Almamater Kuliah)" },
  { value: "kerja", label: "kerja (Mode Kerja)" },
  { value: "casual", label: "casual (Mode Santai)" },
];

const EMPTY_PROFILE: Omit<ProfileRow, "id"> = {
  name: "",
  nickname: "",
  role: "",
  bio: "",
  github_url: "",
  github_handle: "",
  linkedin_url: "",
  linkedin_handle: "",
  email: "",
};

const EMPTY_EDU_FORM = {
  level: "",
  outfit_key: "sma" as OutfitKey,
  institution: "",
  period: "",
  description: "",
  sort_order: 1,
};

const EMPTY_SKILL_FORM = {
  category: "Frontend",
  name: "",
  sort_order: 1,
};

const EMPTY_PROJECT_FORM = {
  title: "",
  description: "",
  tagsText: "",
  demo_url: "",
  repo_url: "",
  sort_order: 1,
};

function formatDateTime(iso: string): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [isCheckingAuth, setIsCheckingAuth] = useState<boolean>(
    Boolean(supabase)
  );
  const [activeTab, setActiveTab] = useState<AdminTab>("profile");
  const [notice, setNotice] = useState<NoticeState | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Login form state
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // CMS Data states
  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [profileId, setProfileId] = useState<string | null>(null);
  const [profileForm, setProfileForm] = useState(EMPTY_PROFILE);

  const [educations, setEducations] = useState<EducationRow[]>([]);
  const [editingEduId, setEditingEduId] = useState<string | null>(null);
  const [eduForm, setEduForm] = useState(EMPTY_EDU_FORM);

  const [skills, setSkills] = useState<SkillRow[]>([]);
  const [skillForm, setSkillForm] = useState(EMPTY_SKILL_FORM);

  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [projectForm, setProjectForm] = useState(EMPTY_PROJECT_FORM);

  const [messages, setMessages] = useState<MessageRow[]>([]);

  const showNotice = useCallback((type: "success" | "error", text: string) => {
    setNotice({ type, text });
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => {
      setNotice(null);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    };
  }, []);

  const ensureAuthorized = useCallback((): boolean => {
    if (!supabase || !session) {
      showNotice("error", "Sesi admin tidak aktif. Silakan login kembali.");
      return false;
    }
    return true;
  }, [session, showNotice]);

  const loadAllData = useCallback(async () => {
    const client = supabase;
    if (!client) return;

    setIsLoadingData(true);
    try {
      const { data: userData, error: userError } = await client.auth.getUser();
      if (userError || !userData.user) {
        setSession(null);
        showNotice("error", "Sesi admin berakhir. Silakan login kembali.");
        return;
      }

      const [profileRes, eduRes, skillRes, projectRes, msgRes] =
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
            .select("*")
            .order("created_at", { ascending: false }),
        ]);

      if (!profileRes.error && profileRes.data) {
        const p = profileRes.data as Record<string, unknown>;
        setProfileId(String(p.id ?? ""));
        setProfileForm({
          name: String(p.name ?? ""),
          nickname: String(p.nickname ?? p.nick_name ?? ""),
          role: String(p.role ?? ""),
          bio: String(p.bio ?? ""),
          github_url: String(p.github_url ?? ""),
          github_handle: String(p.github_handle ?? ""),
          linkedin_url: String(p.linkedin_url ?? ""),
          linkedin_handle: String(p.linkedin_handle ?? ""),
          email: String(p.email ?? ""),
        });
      }

      if (!eduRes.error && Array.isArray(eduRes.data)) {
        setEducations(
          (eduRes.data as Record<string, unknown>[]).map((row) => ({
            id: String(row.id ?? ""),
            level: String(row.level ?? ""),
            outfit_key: (row.outfit_key as OutfitKey) ?? "casual",
            institution: String(row.institution ?? ""),
            period: String(row.period ?? ""),
            description: String(row.description ?? ""),
            sort_order: Number(row.sort_order ?? 0),
          }))
        );
      }

      if (!skillRes.error && Array.isArray(skillRes.data)) {
        setSkills(
          (skillRes.data as Record<string, unknown>[]).map((row) => ({
            id: String(row.id ?? ""),
            category: String(row.category ?? ""),
            name: String(row.name ?? ""),
            sort_order: Number(row.sort_order ?? 0),
          }))
        );
      }

      if (!projectRes.error && Array.isArray(projectRes.data)) {
        setProjects(
          (projectRes.data as Record<string, unknown>[]).map((row) => ({
            id: String(row.id ?? ""),
            title: String(row.title ?? ""),
            description: String(row.description ?? ""),
            tags: Array.isArray(row.tags)
              ? row.tags.map((t) => String(t))
              : [],
            demo_url: String(row.demo_url ?? ""),
            repo_url: String(row.repo_url ?? ""),
            sort_order: Number(row.sort_order ?? 0),
          }))
        );
      }

      if (!msgRes.error && Array.isArray(msgRes.data)) {
        setMessages(
          (msgRes.data as Record<string, unknown>[]).map((row) => ({
            id: String(row.id ?? ""),
            sender_name: String(row.sender_name ?? ""),
            sender_email: String(row.sender_email ?? ""),
            message: String(row.message ?? ""),
            created_at: String(row.created_at ?? ""),
          }))
        );
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Gagal memuat data.";
      showNotice("error", msg);
    } finally {
      setIsLoadingData(false);
    }
  }, [showNotice]);

  // Monitor Supabase Auth session
  useEffect(() => {
    const client = supabase;
    if (!client) return;

    let isMounted = true;

    async function checkSession() {
      if (!client) return;
      try {
        const { data, error } = await client.auth.getSession();
        if (!isMounted) return;
        if (error || !data.session) {
          setSession(null);
          return;
        }
        const { data: userData, error: userError } = await client.auth.getUser();
        if (!isMounted) return;
        setSession(userError || !userData.user ? null : data.session);
      } catch {
        if (isMounted) setSession(null);
      } finally {
        if (isMounted) setIsCheckingAuth(false);
      }
    }

    void checkSession();

    const { data: authListener } = client.auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!isMounted) return;
        setSession(nextSession);
      }
    );

    return () => {
      isMounted = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    const timer = setTimeout(() => {
      void loadAllData();
    }, 0);
    return () => clearTimeout(timer);
  }, [session, loadAllData]);

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!supabase) return;

    const trimmedEmail = loginEmail.trim();
    if (!isValidEmail(trimmedEmail)) {
      setLoginError("Format email admin tidak valid.");
      return;
    }
    if (!loginPassword || loginPassword.length > INPUT_LIMITS.password) {
      setLoginError("Password wajib diisi (maks 128 karakter).");
      return;
    }

    setLoginError(null);
    setIsLoggingIn(true);

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password: loginPassword,
      });

      if (error) {
        const isInvalidCreds = error.message
          .toLowerCase()
          .includes("invalid login credentials");
        setLoginError(
          isInvalidCreds
            ? "Email atau password salah."
            : "Autentikasi gagal. Periksa kembali kredensial Anda."
        );
        return;
      }

      setLoginPassword("");
    } catch {
      setLoginError("Gagal menghubungi layanan autentikasi.");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setSession(null);
    setNotice(null);
  };

  // --- PROFILE HANDLER ---
  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ensureAuthorized() || !supabase) return;

    const trimmedName = profileForm.name.trim();
    const trimmedNickname = profileForm.nickname.trim();
    const trimmedRole = profileForm.role.trim();
    const trimmedBio = profileForm.bio.trim();
    const trimmedEmail = profileForm.email.trim();
    const rawGithubUrl = profileForm.github_url.trim();
    const trimmedGithubHandle = profileForm.github_handle.trim();
    const rawLinkedinUrl = profileForm.linkedin_url.trim();
    const trimmedLinkedinHandle = profileForm.linkedin_handle.trim();

    if (!trimmedName || !trimmedRole || !trimmedBio || !trimmedEmail) {
      showNotice("error", "Nama, role, bio, dan email wajib diisi.");
      return;
    }
    if (
      trimmedName.length > INPUT_LIMITS.name ||
      trimmedNickname.length > INPUT_LIMITS.nickname ||
      trimmedRole.length > INPUT_LIMITS.role ||
      trimmedBio.length > INPUT_LIMITS.bio ||
      rawGithubUrl.length > INPUT_LIMITS.url ||
      trimmedGithubHandle.length > INPUT_LIMITS.handle ||
      rawLinkedinUrl.length > INPUT_LIMITS.url ||
      trimmedLinkedinHandle.length > INPUT_LIMITS.handle
    ) {
      showNotice("error", "Salah satu field profil melebihi batas karakter.");
      return;
    }
    if (!isValidEmail(trimmedEmail)) {
      showNotice("error", "Format email profil tidak valid.");
      return;
    }

    const safeGithubUrl = rawGithubUrl ? sanitizeHttpUrl(rawGithubUrl) : "";
    if (rawGithubUrl && !safeGithubUrl) {
      showNotice("error", "GitHub URL harus diawali http:// atau https://.");
      return;
    }
    const safeLinkedinUrl = rawLinkedinUrl
      ? sanitizeHttpUrl(rawLinkedinUrl)
      : "";
    if (rawLinkedinUrl && !safeLinkedinUrl) {
      showNotice("error", "LinkedIn URL harus diawali http:// atau https://.");
      return;
    }

    const payload = {
      name: trimmedName,
      nickname: trimmedNickname,
      role: trimmedRole,
      bio: trimmedBio,
      email: trimmedEmail,
      github_url: safeGithubUrl ?? "",
      github_handle: trimmedGithubHandle,
      linkedin_url: safeLinkedinUrl ?? "",
      linkedin_handle: trimmedLinkedinHandle,
    };

    setIsSaving(true);
    try {
      if (profileId) {
        const { error } = await supabase
          .from("profile")
          .update(payload)
          .eq("id", profileId);

        if (error) {
          const isSchemaErr =
            error.message.includes("column") ||
            error.message.includes("schema cache");
          showNotice(
            "error",
            isSchemaErr
              ? "Kolom nickname/handle belum ada di tabel profile Supabase. Tambahkan kolom nickname, github_handle, dan linkedin_handle terlebih dahulu."
              : `Gagal menyimpan profil: ${error.message}`
          );
          return;
        }
      } else {
        const { data, error } = await supabase
          .from("profile")
          .insert([payload])
          .select("id")
          .single();

        if (error) {
          const isSchemaErr =
            error.message.includes("column") ||
            error.message.includes("schema cache");
          showNotice(
            "error",
            isSchemaErr
              ? "Kolom nickname/handle belum ada di tabel profile Supabase. Tambahkan kolom nickname, github_handle, dan linkedin_handle terlebih dahulu."
              : `Gagal menyimpan profil: ${error.message}`
          );
          return;
        }
        if (data?.id) setProfileId(String(data.id));
      }

      setProfileForm(payload);
      showNotice("success", "Profil berhasil diperbarui.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- EDUCATIONS HANDLERS ---
  const handleSaveEducation = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ensureAuthorized() || !supabase) return;

    const payload = {
      level: eduForm.level.trim(),
      outfit_key: eduForm.outfit_key,
      institution: eduForm.institution.trim(),
      period: eduForm.period.trim(),
      description: eduForm.description.trim(),
      sort_order: Number(eduForm.sort_order) || 0,
    };

    if (
      !payload.level ||
      !payload.institution ||
      !payload.period ||
      !payload.description
    ) {
      showNotice("error", "Semua kolom pendidikan wajib diisi.");
      return;
    }
    if (
      payload.level.length > INPUT_LIMITS.level ||
      payload.institution.length > INPUT_LIMITS.institution ||
      payload.period.length > INPUT_LIMITS.period ||
      payload.description.length > INPUT_LIMITS.description
    ) {
      showNotice("error", "Input pendidikan melebihi batas karakter.");
      return;
    }

    setIsSaving(true);
    try {
      if (editingEduId) {
        const { error } = await supabase
          .from("educations")
          .update(payload)
          .eq("id", editingEduId);

        if (error) {
          showNotice("error", `Gagal memperbarui pendidikan: ${error.message}`);
          return;
        }
        showNotice("success", "Data pendidikan berhasil diperbarui.");
      } else {
        const { error } = await supabase.from("educations").insert([payload]);
        if (error) {
          showNotice("error", `Gagal menambah pendidikan: ${error.message}`);
          return;
        }
        showNotice("success", "Data pendidikan berhasil ditambahkan.");
      }

      setEditingEduId(null);
      setEduForm(EMPTY_EDU_FORM);
      await loadAllData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditEducation = (item: EducationRow) => {
    setEditingEduId(item.id);
    setEduForm({
      level: item.level,
      outfit_key: item.outfit_key,
      institution: item.institution,
      period: item.period,
      description: item.description,
      sort_order: item.sort_order,
    });
  };

  const handleDeleteEducation = async (id: string) => {
    if (!ensureAuthorized() || !supabase) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("educations").delete().eq("id", id);
      if (error) {
        showNotice("error", `Gagal menghapus pendidikan: ${error.message}`);
        return;
      }
      if (editingEduId === id) {
        setEditingEduId(null);
        setEduForm(EMPTY_EDU_FORM);
      }
      setEducations((prev) => prev.filter((item) => item.id !== id));
      showNotice("success", "Data pendidikan berhasil dihapus.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- SKILLS HANDLERS ---
  const handleAddSkill = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ensureAuthorized() || !supabase) return;

    const trimmedName = skillForm.name.trim();
    const trimmedCategory = skillForm.category.trim();
    if (!trimmedName || !trimmedCategory) {
      showNotice("error", "Kategori dan nama keahlian wajib diisi.");
      return;
    }
    if (
      trimmedCategory.length > INPUT_LIMITS.skillCategory ||
      trimmedName.length > INPUT_LIMITS.skillName
    ) {
      showNotice("error", "Kategori atau nama keahlian melebihi batas karakter.");
      return;
    }

    setIsSaving(true);
    try {
      const { error } = await supabase.from("skills").insert([
        {
          category: trimmedCategory,
          name: trimmedName,
          sort_order: Number(skillForm.sort_order) || 0,
        },
      ]);

      if (error) {
        showNotice("error", `Gagal menambah keahlian: ${error.message}`);
        return;
      }

      setSkillForm((prev) => ({ ...prev, name: "" }));
      showNotice("success", "Keahlian berhasil ditambahkan.");
      await loadAllData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteSkill = async (id: string) => {
    if (!ensureAuthorized() || !supabase) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("skills").delete().eq("id", id);
      if (error) {
        showNotice("error", `Gagal menghapus keahlian: ${error.message}`);
        return;
      }
      setSkills((prev) => prev.filter((item) => item.id !== id));
      showNotice("success", "Keahlian berhasil dihapus.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- PROJECTS HANDLERS ---
  const handleSaveProject = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!ensureAuthorized() || !supabase) return;

    const trimmedTitle = projectForm.title.trim();
    const trimmedDescription = projectForm.description.trim();
    const rawDemoUrl = projectForm.demo_url.trim();
    const rawRepoUrl = projectForm.repo_url.trim();

    if (!trimmedTitle || !trimmedDescription) {
      showNotice("error", "Judul dan deskripsi proyek wajib diisi.");
      return;
    }
    if (
      trimmedTitle.length > INPUT_LIMITS.projectTitle ||
      trimmedDescription.length > INPUT_LIMITS.description ||
      projectForm.tagsText.length > INPUT_LIMITS.tagsText ||
      rawDemoUrl.length > INPUT_LIMITS.url ||
      rawRepoUrl.length > INPUT_LIMITS.url
    ) {
      showNotice("error", "Salah satu field proyek melebihi batas karakter.");
      return;
    }

    const safeDemoUrl = rawDemoUrl ? sanitizeHttpUrl(rawDemoUrl) : "";
    if (rawDemoUrl && !safeDemoUrl) {
      showNotice("error", "Demo URL harus diawali http:// atau https://.");
      return;
    }
    const safeRepoUrl = rawRepoUrl ? sanitizeHttpUrl(rawRepoUrl) : "";
    if (rawRepoUrl && !safeRepoUrl) {
      showNotice("error", "Repo URL harus diawali http:// atau https://.");
      return;
    }

    const tagsArray = projectForm.tagsText
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const payload = {
      title: trimmedTitle,
      description: trimmedDescription,
      tags: tagsArray,
      demo_url: safeDemoUrl ?? "",
      repo_url: safeRepoUrl ?? "",
      sort_order: Number(projectForm.sort_order) || 0,
    };

    setIsSaving(true);
    try {
      if (editingProjectId) {
        const { error } = await supabase
          .from("projects")
          .update(payload)
          .eq("id", editingProjectId);

        if (error) {
          showNotice("error", `Gagal memperbarui proyek: ${error.message}`);
          return;
        }
        showNotice("success", "Proyek berhasil diperbarui.");
      } else {
        const { error } = await supabase.from("projects").insert([payload]);
        if (error) {
          showNotice("error", `Gagal menambah proyek: ${error.message}`);
          return;
        }
        showNotice("success", "Proyek berhasil ditambahkan.");
      }

      setEditingProjectId(null);
      setProjectForm(EMPTY_PROJECT_FORM);
      await loadAllData();
    } finally {
      setIsSaving(false);
    }
  };

  const handleEditProject = (item: ProjectRow) => {
    setEditingProjectId(item.id);
    setProjectForm({
      title: item.title,
      description: item.description,
      tagsText: item.tags.join(", "),
      demo_url: item.demo_url,
      repo_url: item.repo_url,
      sort_order: item.sort_order,
    });
  };

  const handleDeleteProject = async (id: string) => {
    if (!ensureAuthorized() || !supabase) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("projects").delete().eq("id", id);
      if (error) {
        showNotice("error", `Gagal menghapus proyek: ${error.message}`);
        return;
      }
      if (editingProjectId === id) {
        setEditingProjectId(null);
        setProjectForm(EMPTY_PROJECT_FORM);
      }
      setProjects((prev) => prev.filter((item) => item.id !== id));
      showNotice("success", "Proyek berhasil dihapus.");
    } finally {
      setIsSaving(false);
    }
  };

  // --- MESSAGES HANDLER ---
  const handleDeleteMessage = async (id: string) => {
    if (!ensureAuthorized() || !supabase) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from("messages").delete().eq("id", id);
      if (error) {
        showNotice("error", `Gagal menghapus pesan: ${error.message}`);
        return;
      }
      setMessages((prev) => prev.filter((item) => item.id !== id));
      showNotice("success", "Pesan berhasil dihapus.");
    } finally {
      setIsSaving(false);
    }
  };

  // Fallback if Supabase env is missing
  if (!supabase) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <h1 className="text-lg font-bold text-slate-900">
            Supabase Belum Terkonfigurasi
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Pastikan variabel environment{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_URL
            </code>{" "}
            dan{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
            </code>{" "}
            /{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">
              NEXT_PUBLIC_SUPABASE_ANON_KEY
            </code>{" "}
            tersedia di <code className="text-xs">.env.local</code>.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800"
          >
            Kembali ke Portofolio
          </Link>
        </div>
      </main>
    );
  }

  if (isCheckingAuth) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-xs font-medium text-slate-600 shadow-xs">
          Memeriksa sesi admin...
        </div>
      </main>
    );
  }

  // Unauthenticated Login View
  if (!session) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 via-sky-50/50 to-slate-100 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-7 shadow-lg shadow-slate-900/5">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
              Supabase Auth
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Login Admin CMS
            </h1>
            <p className="text-sm text-slate-500">
              Masuk untuk mengelola konten portofolio dan membaca pesan tamu.
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email Admin
              </label>
              <input
                id="admin-email"
                type="email"
                required
                maxLength={INPUT_LIMITS.email}
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@email.com"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-slate-700"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                maxLength={INPUT_LIMITS.password}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
              />
            </div>

            {loginError && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700"
              >
                Login gagal: {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full cursor-pointer rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingIn ? "Memverifikasi..." : "Masuk ke Dashboard"}
            </button>
          </form>

          <div className="mt-5 border-t border-slate-100 pt-4 text-center">
            <Link
              href="/"
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              &larr; Kembali ke Halaman Portofolio
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // Authenticated Dashboard View
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Admin Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-900 text-xs font-bold text-white">
              K
            </span>
            <div>
              <h1 className="text-sm font-bold text-slate-900 sm:text-base">
                Admin CMS Portofolio
              </h1>
              <p className="text-xs text-slate-500">
                Masuk sebagai{" "}
                <span className="font-medium text-slate-700">
                  {session.user.email}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadAllData()}
              disabled={isLoadingData}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
            >
              {isLoadingData ? "Memuat..." : "Muat Ulang"}
            </button>
            <Link
              href="/"
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-100"
            >
              Lihat Web
            </Link>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="cursor-pointer rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-rose-700"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6">
        {/* Global Notification */}
        {notice && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium sm:text-sm ${
              notice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="cursor-pointer text-xs opacity-70 hover:opacity-100"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Navigation Tabs */}
        <nav
          aria-label="Tab manajemen CMS"
          className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const count =
              tab.id === "educations"
                ? educations.length
                : tab.id === "skills"
                  ? skills.length
                  : tab.id === "projects"
                    ? projects.length
                    : tab.id === "messages"
                      ? messages.length
                      : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition sm:text-sm ${
                  isActive
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                {count !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* TAB 1: PROFIL */}
        {activeTab === "profile" && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <h2 className="text-lg font-bold text-slate-900">Edit Profil</h2>
            <p className="mt-1 text-xs text-slate-500">
              Informasi utama yang tampil di section Beranda.
            </p>

            <form onSubmit={handleSaveProfile} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Nama (`name`)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={INPUT_LIMITS.name}
                    value={profileForm.name}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Nama Panggilan / Brand (`nickname`)
                  </label>
                  <input
                    type="text"
                    maxLength={INPUT_LIMITS.nickname}
                    placeholder="Kuro"
                    value={profileForm.nickname}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        nickname: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Role (`role`)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={INPUT_LIMITS.role}
                    value={profileForm.role}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, role: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-slate-700">
                  Bio (`bio`)
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={INPUT_LIMITS.bio}
                  value={profileForm.bio}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, bio: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Email (`email`)
                  </label>
                  <input
                    type="email"
                    required
                    maxLength={INPUT_LIMITS.email}
                    value={profileForm.email}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, email: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    GitHub URL (`github_url`)
                  </label>
                  <input
                    type="url"
                    maxLength={INPUT_LIMITS.url}
                    value={profileForm.github_url}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        github_url: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Handle / Nama Git (`github_handle`)
                  </label>
                  <input
                    type="text"
                    maxLength={INPUT_LIMITS.handle}
                    placeholder="@kuro-dev"
                    value={profileForm.github_handle}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        github_handle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    LinkedIn URL (`linkedin_url`)
                  </label>
                  <input
                    type="url"
                    maxLength={INPUT_LIMITS.url}
                    value={profileForm.linkedin_url}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        linkedin_url: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Handle LinkedIn (`linkedin_handle`)
                  </label>
                  <input
                    type="text"
                    maxLength={INPUT_LIMITS.handle}
                    placeholder="Kurniawan (Kuro)"
                    value={profileForm.linkedin_handle}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        linkedin_handle: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="cursor-pointer rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving ? "Menyimpan..." : "Simpan Profil"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* TAB 2: PENDIDIKAN */}
        {activeTab === "educations" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingEduId ? "Edit Pendidikan" : "Tambah Pendidikan"}
                </h2>
                {editingEduId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEduId(null);
                      setEduForm(EMPTY_EDU_FORM);
                    }}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    Batal Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveEducation} className="mt-4 space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Jenjang (`level`)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={INPUT_LIMITS.level}
                      placeholder="SMA / Kuliah"
                      value={eduForm.level}
                      onChange={(e) =>
                        setEduForm((p) => ({ ...p, level: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Kostum 3D (`outfit_key`)
                    </label>
                    <select
                      value={eduForm.outfit_key}
                      onChange={(e) =>
                        setEduForm((p) => ({
                          ...p,
                          outfit_key: e.target.value as OutfitKey,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    >
                      {OUTFIT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Institusi (`institution`)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={INPUT_LIMITS.institution}
                    placeholder="Nama sekolah atau universitas"
                    value={eduForm.institution}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, institution: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Periode (`period`)
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={INPUT_LIMITS.period}
                      placeholder="2022 - Sekarang"
                      value={eduForm.period}
                      onChange={(e) =>
                        setEduForm((p) => ({ ...p, period: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Urutan (`sort_order`)
                    </label>
                    <input
                      type="number"
                      required
                      value={eduForm.sort_order}
                      onChange={(e) =>
                        setEduForm((p) => ({
                          ...p,
                          sort_order: Number(e.target.value),
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Cerita / Deskripsi (`description`)
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={INPUT_LIMITS.description}
                    value={eduForm.description}
                    onChange={(e) =>
                      setEduForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full cursor-pointer rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving
                    ? "Menyimpan..."
                    : editingEduId
                      ? "Simpan Perubahan"
                      : "Tambah Pendidikan"}
                </button>
              </form>
            </section>

            <section className="space-y-3 lg:col-span-7">
              {educations.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Belum ada data pendidikan di Supabase.
                </div>
              ) : (
                educations.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-700">
                          outfit: {item.outfit_key}
                        </span>
                        <span className="text-xs text-slate-400">
                          #{item.sort_order}
                        </span>
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {item.period}
                      </span>
                    </div>
                    <h3 className="mt-2 font-bold text-slate-900">
                      {item.institution}{" "}
                      <span className="text-sm font-medium text-slate-500">
                        ({item.level})
                      </span>
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {item.description}
                    </p>
                    <div className="mt-4 flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditEducation(item)}
                        className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleDeleteEducation(item.id)}
                        className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </div>
                  </article>
                ))
              )}
            </section>
          </div>
        )}

        {/* TAB 3: KEAHLIAN */}
        {activeTab === "skills" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-4">
              <h2 className="text-base font-bold text-slate-900">
                Tambah Keahlian
              </h2>
              <form onSubmit={handleAddSkill} className="mt-4 space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Kategori (`category`)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={INPUT_LIMITS.skillCategory}
                    list="skill-categories"
                    value={skillForm.category}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, category: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                  <datalist id="skill-categories">
                    <option value="Frontend" />
                    <option value="Backend" />
                    <option value="Database" />
                    <option value="Creative / 3D" />
                  </datalist>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Nama Keahlian (`name`)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={INPUT_LIMITS.skillName}
                    placeholder="Contoh: Next.js, Three.js"
                    value={skillForm.name}
                    onChange={(e) =>
                      setSkillForm((p) => ({ ...p, name: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Urutan (`sort_order`)
                  </label>
                  <input
                    type="number"
                    required
                    value={skillForm.sort_order}
                    onChange={(e) =>
                      setSkillForm((p) => ({
                        ...p,
                        sort_order: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full cursor-pointer rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving ? "Menyimpan..." : "Tambah Keahlian"}
                </button>
              </form>
            </section>

            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-8">
              <h2 className="text-base font-bold text-slate-900">
                Daftar Keahlian ({skills.length})
              </h2>
              {skills.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  Belum ada data keahlian di Supabase.
                </p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="flex items-center justify-between gap-3 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {skill.category}
                        </span>
                        <span className="text-sm font-medium text-slate-900">
                          {skill.name}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          #{skill.sort_order}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleDeleteSkill(skill.id)}
                        className="cursor-pointer rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                      >
                        Hapus
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 4: PROYEK */}
        {activeTab === "projects" && (
          <div className="grid gap-6 lg:grid-cols-12">
            <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingProjectId ? "Edit Proyek" : "Tambah Proyek"}
                </h2>
                {editingProjectId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProjectId(null);
                      setProjectForm(EMPTY_PROJECT_FORM);
                    }}
                    className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    Batal Edit
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveProject} className="mt-4 space-y-3.5">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Judul Proyek (`title`)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={INPUT_LIMITS.projectTitle}
                    value={projectForm.title}
                    onChange={(e) =>
                      setProjectForm((p) => ({ ...p, title: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Deskripsi (`description`)
                  </label>
                  <textarea
                    rows={3}
                    required
                    maxLength={INPUT_LIMITS.description}
                    value={projectForm.description}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        description: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tag Teknologi (`tags`, pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    maxLength={INPUT_LIMITS.tagsText}
                    placeholder="Next.js, TypeScript, Supabase"
                    value={projectForm.tagsText}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        tagsText: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Demo URL (`demo_url`)
                    </label>
                    <input
                      type="url"
                      maxLength={INPUT_LIMITS.url}
                      value={projectForm.demo_url}
                      onChange={(e) =>
                        setProjectForm((p) => ({
                          ...p,
                          demo_url: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Repo URL (`repo_url`)
                    </label>
                    <input
                      type="url"
                      maxLength={INPUT_LIMITS.url}
                      value={projectForm.repo_url}
                      onChange={(e) =>
                        setProjectForm((p) => ({
                          ...p,
                          repo_url: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    Urutan (`sort_order`)
                  </label>
                  <input
                    type="number"
                    required
                    value={projectForm.sort_order}
                    onChange={(e) =>
                      setProjectForm((p) => ({
                        ...p,
                        sort_order: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm outline-none focus:border-sky-400 focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full cursor-pointer rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                >
                  {isSaving
                    ? "Menyimpan..."
                    : editingProjectId
                      ? "Simpan Perubahan"
                      : "Tambah Proyek"}
                </button>
              </form>
            </section>

            <section className="space-y-3 lg:col-span-7">
              {projects.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                  Belum ada data proyek di Supabase.
                </div>
              ) : (
                projects.map((project) => (
                  <article
                    key={project.id}
                    className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-slate-900">
                        {project.title}
                      </h3>
                      <span className="text-xs text-slate-400">
                        #{project.sort_order}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
                      {project.description}
                    </p>
                    {project.tags.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {project.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                      <div className="flex gap-3 text-xs font-medium text-sky-700">
                        {(() => {
                          const safeDemoUrl = sanitizeHttpUrl(project.demo_url);
                          const safeRepoUrl = sanitizeHttpUrl(project.repo_url);
                          return (
                            <>
                              {safeDemoUrl && (
                                <a
                                  href={safeDemoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline"
                                >
                                  Demo
                                </a>
                              )}
                              {safeRepoUrl && (
                                <a
                                  href={safeRepoUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="hover:underline"
                                >
                                  Repo
                                </a>
                              )}
                            </>
                          );
                        })()}
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditProject(project)}
                          className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleDeleteProject(project.id)}
                          className="cursor-pointer rounded-lg border border-rose-200 px-3 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </section>
          </div>
        )}

        {/* TAB 5: PESAN MASUK */}
        {activeTab === "messages" && (
          <section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Pesan Masuk Pengunjung ({messages.length})
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Pesan dari formulir Kontak &amp; Buku Tamu di halaman utama.
            </p>

            {messages.length === 0 ? (
              <div className="mt-6 rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                Belum ada pesan masuk.
              </div>
            ) : (
              <div className="mt-4 space-y-3">
                {messages.map((msg) => (
                  <article
                    key={msg.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {msg.sender_name}
                        </h3>
                        <p className="text-xs text-sky-700">
                          {msg.sender_email}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(msg.created_at)}
                        </span>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleDeleteMessage(msg.id)}
                          className="cursor-pointer rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
                      {msg.message}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}
