import { cn } from "@/lib/utils"
import {
  formatCurrency,
  formatHour,
  formatHourRange,
  formatNumber,
} from "../lib/format"
import type { HourlyPoint } from "../lib/types"

type HourlyPerformanceProps = {
  data: HourlyPoint[]
  peakHour: number | null
}

function HourlyPerformance({ data, peakHour }: HourlyPerformanceProps) {
  const max = Math.max(...data.map((point) => point.orderCount), 0)

  const totalOrders = data.reduce(
    (sum, point) => sum + point.orderCount,
    0
  )

  const peakPoint =
    peakHour === null
      ? null
      : (data.find((point) => point.hour === peakHour) ?? null)

  if (totalOrders === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-muted-foreground">
        No orders in this period yet.
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-1">
        <div className="min-w-[600px]">
          <div className="flex h-44 items-end gap-1.5">
            {data.map((point) => {
              const height =
                max > 0 ? (point.orderCount / max) * 100 : 0
              const isPeak =
                peakHour === point.hour && point.orderCount > 0

              return (
                <div
                  key={point.hour}
                  className="group relative flex h-full flex-1 flex-col justify-end"
                  title={`${formatHourRange(point.hour)} · ${formatNumber(
                    point.orderCount
                  )} orders · ${formatCurrency(point.revenue)}`}
                >
                  <span
                    className={cn(
                      "pointer-events-none absolute inset-x-0 -top-1 z-10 text-center text-[11px] font-medium text-foreground opacity-0 transition-opacity group-hover:opacity-100",
                      point.orderCount === 0 && "group-hover:opacity-0"
                    )}
                  >
                    {point.orderCount}
                  </span>

                  <div
                    className={cn(
                      "w-full rounded-t-md transition-colors",
                      isPeak
                        ? "bg-primary"
                        : point.orderCount > 0
                          ? "bg-primary/30 group-hover:bg-primary/50"
                          : "bg-muted"
                    )}
                    style={{
                      height: `${Math.max(height, point.orderCount > 0 ? 4 : 2)}%`,
                    }}
                  />
                </div>
              )
            })}
          </div>

          <div className="mt-2 flex gap-1.5">
            {data.map((point) => (
              <div
                key={point.hour}
                className="flex-1 text-center text-[10px] text-muted-foreground"
              >
                {point.hour % 3 === 0 ? formatHour(point.hour).slice(0, 2) : ""}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-primary" />
          Peak hour
        </span>

        <span>
          {!peakPoint
            ? "No peak recorded"
            : `${formatHourRange(peakPoint.hour)} · ${formatNumber(
                peakPoint.orderCount
              )} orders`}
        </span>

        <span className="ml-auto">
          Bars are orders per hour, hover for revenue.
        </span>
      </div>
    </div>
  )
}

export default HourlyPerformance
