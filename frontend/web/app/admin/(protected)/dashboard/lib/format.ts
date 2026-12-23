import type { AnalyticsRange, OrderStatus } from "./types"

const currencyFormatter = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
})

const numberFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
})

const compactFormatter = new Intl.NumberFormat("id-ID", {
  notation: "compact",
  maximumFractionDigits: 1,
})

const dayFormatter = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
})

const longDateFormatter = new Intl.DateTimeFormat("id-ID", {
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
})

const timeFormatter = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
})

export function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

export function formatNumber(value: number) {
  return numberFormatter.format(value)
}

export function formatDecimal(value: number, digits = 1) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: digits,
  }).format(value)
}

/** Compact value used on chart axes, e.g. `1,2 jt`. */
export function formatCompact(value: number) {
  return compactFormatter.format(value)
}

export function formatPercent(value: number, signed = false) {
  const formatted = `${formatDecimal(value)}%`

  if (!signed) {
    return formatted
  }

  if (value > 0) {
    return `+${formatted}`
  }

  return formatted
}

/** `2026-10-12` -> `12 Okt` (parsed as a local date, never UTC). */
export function parseDateKey(key: string) {
  const [year = 0, month = 1, day = 1] = key.split("-").map(Number)

  return new Date(year, month - 1, day)
}

export function formatDateKey(key: string) {
  return dayFormatter.format(parseDateKey(key))
}

export function formatLongDateKey(key: string) {
  return longDateFormatter.format(parseDateKey(key))
}

export function formatDateTime(value: string) {
  return `${dayFormatter.format(new Date(value))} · ${timeFormatter.format(
    new Date(value)
  )}`
}

export function formatHour(hour: number) {
  return `${String(hour).padStart(2, "0")}:00`
}

export function formatHourRange(hour: number) {
  return `${formatHour(hour)}–${formatHour((hour + 1) % 24)}`
}

export const RANGE_LABELS: Record<AnalyticsRange, string> = {
  today: "Today",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
}

export const RANGE_OPTIONS: { value: AnalyticsRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
]

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: "Pending payment",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
}

export const STATUS_STYLES: Record<OrderStatus, string> = {
  pending_payment: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  confirmed: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  preparing: "bg-violet-500/10 text-violet-600 border-violet-500/20",
  ready: "bg-cyan-500/10 text-cyan-600 border-cyan-500/20",
  completed: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  cancelled: "bg-muted text-muted-foreground border-border",
}

export const STATUS_COLORS: Record<OrderStatus, string> = {
  pending_payment: "#f59e0b",
  confirmed: "#3b82f6",
  preparing: "#8b5cf6",
  ready: "#06b6d4",
  completed: "#10b981",
  cancelled: "#94a3b8",
}
