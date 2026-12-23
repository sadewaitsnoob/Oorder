"use client"

import { useEffect, useId, useMemo, useRef, useState } from "react"
import {
  formatCompact,
  formatCurrency,
  formatDateKey,
  formatLongDateKey,
  formatNumber,
} from "../lib/format"
import type { AnalyticsPoint } from "../lib/types"

export type ChartMetric = "revenue" | "orders"

const HEIGHT = 288
const TICKS = 4
const PADDING = { top: 20, right: 16, bottom: 30, left: 56 }

function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T | null>(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const element = ref.current

    if (!element) {
      return
    }

    setWidth(element.getBoundingClientRect().width)

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0]

      if (entry) {
        setWidth(entry.contentRect.width)
      }
    })

    observer.observe(element)

    return () => observer.disconnect()
  }, [])

  return [ref, width] as const
}

/** Rounds the axis top to a readable step instead of the raw maximum. */
function niceCeiling(max: number, ticks: number) {
  const safe = max > 0 ? max : 1
  const rough = safe / ticks
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const normalized = rough / magnitude

  const step =
    normalized <= 1
      ? 1
      : normalized <= 2
        ? 2
        : normalized <= 2.5
          ? 2.5
          : normalized <= 5
            ? 5
            : 10

  return step * magnitude * ticks
}

function buildSmoothPath(points: { x: number; y: number }[]) {
  const first = points[0]

  if (!first) {
    return ""
  }

  if (points.length === 1) {
    return `M ${first.x} ${first.y}`
  }

  let path = `M ${first.x} ${first.y}`
  let previous = first

  for (const point of points.slice(1)) {
    const midX = (previous.x + point.x) / 2

    path += ` C ${midX} ${previous.y}, ${midX} ${point.y}, ${point.x} ${point.y}`

    previous = point
  }

  return path
}

type RevenueChartProps = {
  data: AnalyticsPoint[]
  metric: ChartMetric
}

function RevenueChart({ data, metric }: RevenueChartProps) {
  const [containerRef, width] = useElementWidth<HTMLDivElement>()
  const [active, setActive] = useState<number | null>(null)
  const gradientId = useId()

  const plotWidth = Math.max(width - PADDING.left - PADDING.right, 0)
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom

  const values = useMemo(
    () =>
      data.map((point) =>
        metric === "revenue" ? point.revenue : point.orderCount
      ),
    [data, metric]
  )

  const max = niceCeiling(Math.max(0, ...values), TICKS)
  const hasValues = values.some((value) => value > 0)

  const points = data.map((_, index) => ({
    x:
      PADDING.left +
      (data.length === 1
        ? plotWidth / 2
        : (index / (data.length - 1)) * plotWidth),
    y: PADDING.top + (1 - (values[index] ?? 0) / max) * plotHeight,
  }))

  const baseline = PADDING.top + plotHeight
  const linePath = buildSmoothPath(points)

  const firstPoint = points[0]
  const lastPoint = points.at(-1)
  const singlePoint = data.length === 1 ? firstPoint : undefined

  const areaPath =
    firstPoint && lastPoint
      ? `${linePath} L ${lastPoint.x} ${baseline} L ${firstPoint.x} ${baseline} Z`
      : ""

  const labelCount = Math.min(
    data.length,
    width < 480 ? 4 : width < 760 ? 6 : 8
  )

  const labelIndices = useMemo(() => {
    const indices = new Set<number>()

    if (data.length === 0) {
      return indices
    }

    if (labelCount <= 1) {
      indices.add(0)
      return indices
    }

    for (let index = 0; index < labelCount; index += 1) {
      indices.add(
        Math.round((index * (data.length - 1)) / (labelCount - 1))
      )
    }

    return indices
  }, [data.length, labelCount])

  const formatValue = (value: number) =>
    metric === "revenue"
      ? `Rp${formatCompact(value)}`
      : formatNumber(value)

  const activePoint = active !== null ? data[active] : null
  const activeCoord = active !== null ? points[active] : null

  useEffect(() => {
    setActive(null)
  }, [data.length, metric])

  return (
    <div
      ref={containerRef}
      className="relative w-full"
      style={{ height: HEIGHT }}
      onMouseLeave={() => setActive(null)}
    >
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          aria-label={`${metric === "revenue" ? "Revenue" : "Orders"} trend for the selected period`}
          onMouseMove={(event) => {
            if (data.length === 0 || plotWidth <= 0) {
              return
            }

            const rect = event.currentTarget.getBoundingClientRect()
            const x = event.clientX - rect.left - PADDING.left
            const ratio = Math.min(Math.max(x / plotWidth, 0), 1)

            setActive(Math.round(ratio * (data.length - 1)))
          }}
        >
          <defs>
            <linearGradient
              id={gradientId}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="var(--primary)"
                stopOpacity={0.28}
              />
              <stop
                offset="100%"
                stopColor="var(--primary)"
                stopOpacity={0.02}
              />
            </linearGradient>
          </defs>

          {Array.from({ length: TICKS + 1 }, (_, index) => {
            const y = PADDING.top + (index / TICKS) * plotHeight
            const value = max - (index / TICKS) * max

            return (
              <g key={index}>
                <line
                  x1={PADDING.left}
                  x2={PADDING.left + plotWidth}
                  y1={y}
                  y2={y}
                  stroke="var(--border)"
                  strokeDasharray={index === TICKS ? undefined : "4 4"}
                  strokeWidth={1}
                />

                <text
                  x={PADDING.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fontSize={11}
                  fill="var(--muted-foreground)"
                >
                  {formatValue(value)}
                </text>
              </g>
            )
          })}

          {hasValues && areaPath && (
            <path d={areaPath} fill={`url(#${gradientId})`} />
          )}

          {hasValues && linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="var(--primary)"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {!hasValues && (
            <line
              x1={PADDING.left}
              x2={PADDING.left + plotWidth}
              y1={baseline}
              y2={baseline}
              stroke="var(--primary)"
              strokeOpacity={0.35}
              strokeWidth={2}
            />
          )}

          {/* Single-day ranges only have one point: give it a marker. */}
          {singlePoint && hasValues && (
            <circle
              cx={singlePoint.x}
              cy={singlePoint.y}
              r={4}
              fill="var(--primary)"
            />
          )}

          {data.map((point, index) =>
            labelIndices.has(index) ? (
              <text
                key={point.date}
                x={points[index]?.x ?? 0}
                y={HEIGHT - 8}
                textAnchor={
                  index === 0
                    ? "start"
                    : index === data.length - 1
                      ? "end"
                      : "middle"
                }
                fontSize={11}
                fill="var(--muted-foreground)"
              >
                {formatDateKey(point.date)}
              </text>
            ) : null
          )}

          {activeCoord && hasValues && (
            <>
              <line
                x1={activeCoord.x}
                x2={activeCoord.x}
                y1={PADDING.top}
                y2={baseline}
                stroke="var(--primary)"
                strokeOpacity={0.35}
                strokeDasharray="3 3"
              />

              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={8}
                fill="var(--primary)"
                fillOpacity={0.15}
              />

              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r={4}
                fill="var(--primary)"
                stroke="var(--background)"
                strokeWidth={2}
              />
            </>
          )}

          {!hasValues && (
            <text
              x={PADDING.left + plotWidth / 2}
              y={PADDING.top + plotHeight / 2}
              textAnchor="middle"
              fontSize={13}
              fill="var(--muted-foreground)"
            >
              No {metric === "revenue" ? "revenue" : "orders"} in this period
            </text>
          )}
        </svg>
      )}

      {activePoint && activeCoord && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-xl border bg-background px-3 py-2 text-xs shadow-lg"
          style={{
            left: Math.min(Math.max(activeCoord.x, 78), width - 78),
            top: Math.max(activeCoord.y - 12, 0),
          }}
        >
          <p className="font-medium">
            {formatLongDateKey(activePoint.date)}
          </p>

          <p className="mt-1 flex items-center gap-1.5 text-muted-foreground">
            <span className="size-1.5 rounded-full bg-primary" />
            {formatCurrency(activePoint.revenue)}
          </p>

          <p className="text-muted-foreground">
            {formatNumber(activePoint.orderCount)} orders
          </p>
        </div>
      )}
    </div>
  )
}

export default RevenueChart
