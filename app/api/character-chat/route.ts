import { type NextRequest, NextResponse } from "next/server";

// Note: With Next.js 16 cacheComponents enabled, `export const dynamic` is unsupported;
// reading request.nextUrl/headers + uncached fetch keeps this GET handler dynamic per request.

type OutfitKey = "casual" | "sma" | "kuliah" | "kerja";

const VALID_OUTFITS: ReadonlySet<OutfitKey> = new Set([
    "casual",
    "sma",
    "kuliah",
    "kerja",
]);

const OUTFIT_TOPICS: Record<OutfitKey, string> = {
    sma: "masa sekolah SMA, belajar logika dasar, dan latihan algoritma pemrograman",
    kuliah: "tugas kampus, eksplorasi Sistem Informasi, dan proyek kuliah IT",
    kerja: "ngoding fitur web, ngopi santai, dan membangun aplikasi full-stack",
    casual: "sapaan santai di kamar dan tips ringan seputar ngoding",
};

const FALLBACK_MESSAGES: Record<OutfitKey, readonly string[]> = {
    sma: [
        "Lagi latihan logika algoritma dasar nih, seru banget!",
        "Masa SMA itu awal mula jatuh cinta sama ngoding!",
        "Catat rumus algoritma dulu biar logika makin tajam.",
    ],
    kuliah: [
        "Lagi ngebut ngerjain tugas Sistem Informasi di kampus!",
        "Ngoding sambil riset sistem informasi itu asyik juga!",
        "Deadline tugas kuliah aman, yang penting kopi siap.",
    ],
    kerja: [
        "Lagi ngoding fitur web baru sambil ngopi nih!",
        "Build proyek web jalan terus, bug minggir dulu!",
        "Secangkir kopi dulu biar ide ngoding makin lancar.",
    ],
    casual: [
        "Lagi santai di kamar nih! Selamat datang!",
        "Tips ngoding hari ini: istirahat sejenak kalau mentok!",
        "Halo! Selamat datang di ruang 3D portofolio Kuro.",
    ],
};

const RATE_LIMIT_MAX = 12;
const RATE_LIMIT_WINDOW_MS = 60_000;

interface RateLimitEntry {
    count: number;
    resetAt: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

function normalizeOutfit(raw: string | null): OutfitKey {
    if (!raw) return "casual";
    const candidate = raw.trim().toLowerCase() as OutfitKey;
    return VALID_OUTFITS.has(candidate) ? candidate : "casual";
}

function getClientIp(request: NextRequest): string {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
        const firstIp = forwarded.split(",")[0]?.trim();
        if (firstIp) return firstIp;
    }
    return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function isRateLimited(ip: string): boolean {
    const now = Date.now();

    if (rateLimitStore.size > 500) {
        for (const [key, entry] of rateLimitStore.entries()) {
            if (now >= entry.resetAt) {
                rateLimitStore.delete(key);
            }
        }
    }

    const existing = rateLimitStore.get(ip);
    if (!existing || now >= existing.resetAt) {
        rateLimitStore.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
        return false;
    }

    existing.count += 1;
    return existing.count > RATE_LIMIT_MAX;
}

function getRandomFallback(outfit: OutfitKey): string {
    const list = FALLBACK_MESSAGES[outfit];
    return list[Math.floor(Math.random() * list.length)];
}

function jsonReply(message: string) {
    return NextResponse.json(
        { message },
        {
            status: 200,
            headers: { "Cache-Control": "no-store" },
        }
    );
}

export async function GET(request: NextRequest) {
    const outfit = normalizeOutfit(request.nextUrl.searchParams.get("outfit"));
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const clientIp = getClientIp(request);

    if (!apiKey || isRateLimited(clientIp)) {
        return jsonReply(getRandomFallback(outfit));
    }

    const rawModel = (process.env.GEMINI_MODEL || "gemini-3.5-flash-lite").trim();
    const model = /^[a-zA-Z0-9._-]+$/.test(rawModel)
        ? rawModel
        : "gemini-3.5-flash-lite";

    const prompt = [
        "Kamu adalah karakter 3D voxel di website portofolio developer bernama Kuro (Kurniawan).",
        `Status outfit kamu saat ini adalah "${outfit}" dengan topik celotehan: ${OUTFIT_TOPICS[outfit]}.`,
        "Jawab dalam Bahasa Indonesia yang akrab dan santai, maksimal 1 kalimat pendek (maksimal 12 kata) tanpa emoji berlebihan agar muat di bubble chat 3D.",
        "Langsung berikan teks kalimatnya saja tanpa tanda kutip.",
    ].join(" ");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
        const response = await fetch(endpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "x-goog-api-key": apiKey,
            },
            body: JSON.stringify({
                contents: [
                    {
                        role: "user",
                        parts: [{ text: prompt }],
                    },
                ],
                generationConfig: {
                    temperature: 1.0,
                    maxOutputTokens: 60,
                },
            }),
            cache: "no-store",
            signal: controller.signal,
        });

        if (!response.ok) {
            return jsonReply(getRandomFallback(outfit));
        }

        const data = (await response.json()) as {
            candidates?: Array<{
                content?: {
                    parts?: Array<{ text?: string }>;
                };
            }>;
        };

        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
        const cleaned =
            typeof rawText === "string"
                ? rawText
                    .replace(/^["'`]+|["'`]+$/g, "")
                    .replace(/\s+/g, " ")
                    .trim()
                : "";

        return jsonReply(cleaned || getRandomFallback(outfit));
    } catch {
        return jsonReply(getRandomFallback(outfit));
    } finally {
        clearTimeout(timeout);
    }
}
