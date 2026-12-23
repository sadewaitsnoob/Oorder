"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import axios from "axios"
import { CheckIcon } from "lucide-react"

import { cn } from "@/lib/utils"
import { API_URL } from "@/lib/api"
import {
  applyTheme,
  DEFAULT_THEME,
  getAppliedTheme,
  THEMES,
  type ThemeName,
} from "@/lib/theme"
import { refreshSiteBrand } from "../actions"

function ThemePicker() {
  const router = useRouter()
  const [theme, setTheme] = useState<ThemeName>(DEFAULT_THEME)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    setTheme(getAppliedTheme())
  }, [])

  async function handleSelect(value: ThemeName) {
    if (value === theme || saving) return

    const previous = theme

    // Update instantly, then save so customers on /order get it too.
    setTheme(value)
    applyTheme(value)
    setSaving(true)
    setError("")

    try {
      await axios.put(
        `${API_URL}/api/settings/theme`,
        { theme: value },
        { withCredentials: true }
      )

      await refreshSiteBrand()
      router.refresh()
    } catch {
      setTheme(previous)
      applyTheme(previous)
      setError("Could not save the theme. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Appearance</h1>

        <p className="text-muted-foreground">
          Choose the accent color used across your dashboard and ordering page.
        </p>
      </div>

      <div className="rounded-2xl border bg-background p-6 shadow-sm">
        <div
          role="radiogroup"
          aria-label="Color theme"
          className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          {THEMES.map((option) => {
            const selected = option.value === theme

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={saving}
                onClick={() => handleSelect(option.value)}
                className={cn(
                  "flex items-center gap-3 rounded-xl border p-3 text-left transition-colors hover:bg-accent disabled:opacity-60",
                  selected && "border-primary bg-primary/5"
                )}
              >
                <span
                  className="flex size-9 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: option.swatch }}
                >
                  {selected && (
                    <CheckIcon className="size-4 text-white" />
                  )}
                </span>

                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    {option.label}
                  </span>

                  <span className="block truncate text-xs text-muted-foreground">
                    {option.description}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <p className="text-xs text-muted-foreground">
            {error ||
              (saving
                ? "Saving theme..."
                : "Saved for every visitor, including the ordering page.")}
          </p>

          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            Preview

            <span className="flex size-6 items-center justify-center rounded-md bg-primary text-primary-foreground">
              <CheckIcon className="size-3.5" />
            </span>

            <span className="rounded-md bg-primary/10 px-2 py-1 font-medium text-primary">
              {THEMES.find((item) => item.value === theme)?.label}
            </span>
          </span>
        </div>
      </div>
    </section>
  )
}

export default ThemePicker
