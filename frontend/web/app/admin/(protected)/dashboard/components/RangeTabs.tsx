import { cn } from "@/lib/utils"
import { RANGE_OPTIONS } from "../lib/format"
import type { AnalyticsRange } from "../lib/types"

type RangeTabsProps = {
  value: AnalyticsRange
  onChange: (range: AnalyticsRange) => void
}

function RangeTabs({ value, onChange }: RangeTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Analytics period"
      className="inline-flex items-center rounded-xl border bg-background p-1 shadow-sm"
    >
      {RANGE_OPTIONS.map((option) => {
        const active = option.value === value

        return (
          <button
            key={option.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

export default RangeTabs
