import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { formatDecimal } from "../lib/format"

type KpiCardProps = {
  label: string
  value: string
  change: number | null
  footnote: string
  icon: React.ReactNode
  iconClassName: string
  spark?: number[]
}

function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) {
    return null
  }

  const max = Math.max(...values)
  const min = Math.min(...values)
  const span = max - min || 1

  const points = values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * 100
      const y = 26 - ((value - min) / span) * 22

      return `${x},${y}`
    })
    .join(" ")

  return (
    <svg
      viewBox="0 0 100 28"
      preserveAspectRatio="none"
      className="h-7 w-20 shrink-0 text-primary/70"
      aria-hidden
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}

function ChangeBadge({ change }: { change: number | null }) {
  if (change === null) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border bg-muted/50 px-2 py-0.5 text-xs font-medium text-muted-foreground">
        <Minus className="size-3" />
        new
      </span>
    )
  }

  const positive = change > 0
  const flat = change === 0

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium",
        flat && "bg-muted text-muted-foreground",
        positive && "bg-emerald-500/10 text-emerald-600",
        !positive && !flat && "bg-rose-500/10 text-rose-600"
      )}
    >
      {!flat &&
        (positive ? (
          <ArrowUpRight className="size-3" />
        ) : (
          <ArrowDownRight className="size-3" />
        ))}
      {formatDecimal(Math.abs(change))}%
    </span>
  )
}

function KpiCard({
  label,
  value,
  change,
  footnote,
  icon,
  iconClassName,
  spark,
}: KpiCardProps) {
  return (
    <div className="flex flex-col rounded-2xl border bg-background p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div
          className={cn(
            "flex size-11 items-center justify-center rounded-xl",
            iconClassName
          )}
        >
          {icon}
        </div>

        <ChangeBadge change={change} />
      </div>

      <p className="mt-5 text-sm text-muted-foreground">{label}</p>

      <p className="mt-1 text-3xl font-semibold tracking-tight">
        {value}
      </p>

      <div className="mt-auto flex items-end justify-between gap-3 pt-4">
        <p className="text-xs text-muted-foreground">{footnote}</p>

        {spark && <Sparkline values={spark} />}
      </div>
    </div>
  )
}

export default KpiCard
