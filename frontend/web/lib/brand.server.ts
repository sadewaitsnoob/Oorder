import { DEFAULT_THEME, resolveTheme, type ThemeName } from "./theme"

export interface SiteBrand {
  theme: ThemeName
  /** Data URL of the uploaded logo, or null when the shop uses the default wordmark. */
  logo: string | null
}

const CACHE_TTL_MS = 15_000
const FALLBACK: SiteBrand = { theme: DEFAULT_THEME, logo: null }
const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

let cached: { brand: SiteBrand; expiresAt: number } | null = null

function normalizeLogo(value: unknown): string | null {
  return typeof value === "string" && value.startsWith("data:image/")
    ? value
    : null
}

/**
 * Reads the branding saved by the admin (theme + logo) so every visitor gets
 * it, falling back to the defaults when the API is unavailable.
 */
export async function getSiteBrand(): Promise<SiteBrand> {
  if (cached && cached.expiresAt > Date.now()) {
    return cached.brand
  }

  try {
    const response = await fetch(`${API_URL}/api/settings`, {
      cache: "no-store",
    })

    if (!response.ok) {
      return cached?.brand ?? FALLBACK
    }

    const data = (await response.json()) as {
      theme?: unknown
      logo?: unknown
    }

    const brand: SiteBrand = {
      theme: resolveTheme(data.theme),
      logo: normalizeLogo(data.logo),
    }

    cached = {
      brand,
      expiresAt: Date.now() + CACHE_TTL_MS,
    }

    return brand
  } catch {
    return cached?.brand ?? FALLBACK
  }
}

/** Drops the cached branding so the next render sees a freshly saved logo. */
export function clearSiteBrandCache() {
  cached = null
}
