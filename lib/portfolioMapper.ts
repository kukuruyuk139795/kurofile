import type { OutfitType } from "@/components/VoxelCharacter";
import type {
  EducationItem,
  GuestbookMessage,
  ProfileData,
  ProjectItem,
  SkillGroup,
  SocialLink,
} from "@/data/portfolioData";
import { sanitizeHttpUrl } from "@/lib/validation";

const VALID_OUTFITS: ReadonlySet<OutfitType> = new Set([
  "casual",
  "sma",
  "kuliah",
  "kerja",
]);

export function normalizeOutfitKey(raw: unknown): OutfitType {
  if (typeof raw === "string") {
    const normalized = raw.trim().toLowerCase() as OutfitType;
    if (VALID_OUTFITS.has(normalized)) {
      return normalized;
    }
  }
  return "casual";
}

function toStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => (typeof item === "string" ? item.trim() : String(item)))
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed: unknown = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) =>
              typeof item === "string" ? item.trim() : String(item)
            )
            .filter(Boolean);
        }
      } catch {
        // Fall through to comma/newline split
      }
    }
    return trimmed
      .split(/\r?\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function resolveSocialHandle(
  explicitHandle: unknown,
  url: string,
  fallback: string
): string {
  if (typeof explicitHandle === "string" && explicitHandle.trim()) {
    return explicitHandle.trim();
  }
  try {
    const segments = new URL(url).pathname.split("/").filter(Boolean);
    if (segments.length > 0) {
      const candidate =
        segments[0] === "in" && segments.length > 1 ? segments[1] : segments[0];
      if (candidate) {
        return url.includes("github.com") && !candidate.startsWith("@")
          ? `@${candidate}`
          : candidate;
      }
    }
  } catch {
    // Fallback below
  }
  return fallback;
}

function toSocialLinks(
  raw: Record<string, unknown>,
  fallback: SocialLink[]
): SocialLink[] {
  const candidate = raw.socials ?? raw.social_links;
  let parsedList: unknown = candidate;

  if (typeof candidate === "string") {
    try {
      parsedList = JSON.parse(candidate);
    } catch {
      parsedList = null;
    }
  }

  if (Array.isArray(parsedList)) {
    const mapped = parsedList
      .filter(
        (item): item is Record<string, unknown> =>
          typeof item === "object" && item !== null
      )
      .map((item) => {
        const safeUrl = sanitizeHttpUrl(item.url);
        if (!safeUrl) return null;
        return {
          label: String(item.label ?? item.name ?? "Link"),
          handle: String(item.handle ?? item.username ?? safeUrl),
          url: safeUrl,
        };
      })
      .filter((item): item is SocialLink => item !== null);

    if (mapped.length > 0) return mapped;
  }

  const directLinks: SocialLink[] = [];
  const githubUrl = sanitizeHttpUrl(raw.github_url);
  if (githubUrl) {
    directLinks.push({
      label: "GitHub",
      handle: resolveSocialHandle(raw.github_handle, githubUrl, "GitHub"),
      url: githubUrl,
    });
  }
  const linkedinUrl = sanitizeHttpUrl(raw.linkedin_url);
  if (linkedinUrl) {
    directLinks.push({
      label: "LinkedIn",
      handle: resolveSocialHandle(
        raw.linkedin_handle,
        linkedinUrl,
        "LinkedIn"
      ),
      url: linkedinUrl,
    });
  }
  const instagramUrl = sanitizeHttpUrl(raw.instagram_url);
  if (instagramUrl) {
    directLinks.push({
      label: "Instagram",
      handle: String(raw.instagram_handle ?? "Instagram"),
      url: instagramUrl,
    });
  }

  return directLinks.length > 0 ? directLinks : fallback;
}

export function mapProfileRow(
  row: Record<string, unknown> | null,
  fallback: ProfileData
): ProfileData {
  if (!row) return fallback;

  const hasNicknameCol = "nickname" in row || "nick_name" in row;
  const rawNickname =
    typeof row.nickname === "string"
      ? row.nickname.trim()
      : typeof row.nick_name === "string"
        ? row.nick_name.trim()
        : "";

  return {
    fullName: String(
      row.full_name ?? row.fullName ?? row.name ?? fallback.fullName
    ),
    nickname: hasNicknameCol ? rawNickname : fallback.nickname,
    role: String(row.role ?? row.title ?? fallback.role),
    headline: String(row.headline ?? row.tagline ?? fallback.headline),
    bio: String(row.bio ?? row.about ?? fallback.bio),
    location: String(row.location ?? fallback.location),
    availability: String(
      row.availability ?? row.status ?? fallback.availability
    ),
    email: String(row.email ?? fallback.email),
    socials: toSocialLinks(row, fallback.socials),
  };
}

export function mapEducationRows(
  rows: Record<string, unknown>[] | null,
  fallback: EducationItem[]
): EducationItem[] {
  if (!rows || rows.length === 0) return fallback;

  return rows.map((row, index) => {
    const outfitKey = normalizeOutfitKey(
      row.outfit_key ?? row.outfitKey ?? row.outfit
    );
    const defaultBadge =
      outfitKey === "sma"
        ? "Mode: Seragam SMA"
        : outfitKey === "kuliah"
          ? "Mode: Almamater Kuliah"
          : outfitKey === "kerja"
            ? "Mode: Kerja"
            : "Mode: Casual";

    const highlights = toStringArray(row.highlights ?? row.achievements);

    return {
      id: String(row.id ?? `edu-${outfitKey}-${index}`),
      level: String(
        row.level ??
          row.jenjang ??
          (outfitKey === "sma"
            ? "SMA"
            : outfitKey === "kuliah"
              ? "Kuliah"
              : "Pendidikan")
      ),
      outfitKey,
      modeBadge: String(row.mode_badge ?? row.modeBadge ?? defaultBadge),
      institution: String(
        row.institution ?? row.school_name ?? row.school ?? ""
      ),
      field: String(row.field ?? row.major ?? row.study_field ?? ""),
      period: String(row.period ?? row.years ?? row.year ?? ""),
      story: String(row.story ?? row.description ?? ""),
      highlights,
      sortOrder:
        typeof row.sort_order === "number" ? row.sort_order : index + 1,
    };
  });
}

export function mapSkillRows(
  rows: Record<string, unknown>[] | null,
  fallback: SkillGroup[]
): SkillGroup[] {
  if (!rows || rows.length === 0) return fallback;

  const hasGroupedItems = rows.some(
    (row) => Array.isArray(row.items) || typeof row.items === "string"
  );

  if (hasGroupedItems) {
    const mapped = rows
      .map((row, index) => ({
        category: String(row.category ?? row.name ?? `Kategori ${index + 1}`),
        summary: String(row.summary ?? row.description ?? ""),
        items: toStringArray(row.items),
        sortOrder:
          typeof row.sort_order === "number" ? row.sort_order : index + 1,
      }))
      .filter((group) => group.items.length > 0);

    return mapped.length > 0 ? mapped : fallback;
  }

  // Handle flat rows: { name / skill_name, category, summary, sort_order }
  const groupedMap = new Map<string, SkillGroup>();

  rows.forEach((row, index) => {
    const category = String(row.category ?? "Lainnya");
    const skillName = String(
      row.name ?? row.skill_name ?? row.title ?? ""
    ).trim();
    if (!skillName) return;

    const existing = groupedMap.get(category);
    if (existing) {
      if (!existing.items.includes(skillName)) {
        existing.items.push(skillName);
      }
    } else {
      groupedMap.set(category, {
        category,
        summary: String(row.summary ?? row.description ?? ""),
        items: [skillName],
        sortOrder:
          typeof row.sort_order === "number" ? row.sort_order : index + 1,
      });
    }
  });

  const result = Array.from(groupedMap.values());
  return result.length > 0 ? result : fallback;
}

export function mapProjectRows(
  rows: Record<string, unknown>[] | null,
  fallback: ProjectItem[]
): ProjectItem[] {
  if (!rows || rows.length === 0) return fallback;

  return rows.map((row, index) => ({
    id: String(row.id ?? `project-${index}`),
    title: String(row.title ?? row.name ?? "Proyek"),
    category: row.category ? String(row.category) : "",
    year: row.year ? String(row.year) : "",
    description: String(row.description ?? ""),
    techStack: toStringArray(row.tech_stack ?? row.techStack ?? row.tags),
    demoUrl: sanitizeHttpUrl(row.demo_url ?? row.demoUrl) ?? "",
    repoUrl: sanitizeHttpUrl(row.repo_url ?? row.repoUrl) ?? "",
  }));
}

export function mapMessageRows(
  rows: Record<string, unknown>[] | null
): GuestbookMessage[] {
  if (!rows || rows.length === 0) return [];

  return rows.map((row, index) => {
    const rawDate = row.created_at;
    let formattedDate = "Baru saja";
    if (typeof rawDate === "string" && rawDate) {
      const date = new Date(rawDate);
      if (!Number.isNaN(date.getTime())) {
        formattedDate = date.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
      }
    }

    return {
      id: String(row.id ?? `msg-${index}`),
      name: String(row.sender_name ?? row.name ?? "Anonim"),
      email: String(row.sender_email ?? row.email ?? ""),
      message: String(row.message ?? ""),
      createdAt: formattedDate,
    };
  });
}
