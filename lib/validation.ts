/**
 * Shared security and input validation helpers for URLs, emails, and form limits.
 */

export const INPUT_LIMITS = {
  name: 100,
  nickname: 40,
  handle: 60,
  email: 254,
  password: 128,
  role: 120,
  bio: 2000,
  url: 500,
  level: 60,
  institution: 150,
  period: 60,
  description: 1500,
  skillCategory: 60,
  skillName: 80,
  projectTitle: 120,
  tagsText: 300,
  guestMessage: 1000,
} as const;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function sanitizeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

export function isValidEmail(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > INPUT_LIMITS.email) return false;
  if (/[\r\n]/.test(trimmed)) return false;
  return EMAIL_REGEX.test(trimmed);
}
