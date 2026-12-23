import {
  formatCompact,
  formatCurrency,
  formatNumber,
} from "../lib/format"
import type { CategoryRow } from "../lib/types"

const COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#8b5cf6",
  "#f43f5e",
]

const RADIUS = 56
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

type CategoryDonutProps = {
  data: CategoryRow[]
}

function CategoryDonut({ data }: CategoryDonutProps) {
  const totalRevenue = data.reduce(
    (sum, row) => sum + row.revenue,
    0
  )

  const totalItems = data.reduce(
    (sum, row) => sum + row.quantity,
    0
  )

  let offset = 0

  if (data.length === 0 || totalRevenue === 0) {
    return (
      <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 text-center">
        <div className="flex size-36 items-center justify-center rounded-full border-[18px] border-muted">
          <span className="text-sm text-muted-foreground">No data</span>
        </div>

        <p className="text-sm text-muted-foreground">
          Category revenue will appear once orders come in.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <svg
          width={160}
          height={160}
          viewBox="0 0 160 160"
          role="img"
          aria-label="Revenue share by menu category"
        >
          <circle
            cx={80}
            cy={80}
            r={RADIUS}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={18}
          />

          {data.map((row, index) => {
            const length = (row.share / 100) * CIRCUMFERENCE
            const segmentOffset = offset

            offset += length

            return (
              <circle
                key={row.category}
                cx={80}
                cy={80}
                r={RADIUS}
                fill="none"
                stroke={COLORS[index % COLORS.length]}
                strokeWidth={18}
                strokeDasharray={`${Math.max(length - 1.5, 0)} ${CIRCUMFERENCE}`}
                strokeDashoffset={-segmentOffset}
                transform="rotate(-90 80 80)"
              >
                <title>{`${row.label}: ${formatCurrency(row.revenue)}`}</title>
              </circle>
            )
          })}

          <text
            x={80}
            y={76}
            textAnchor="middle"
            fontSize={17}
            fontWeight={600}
            fill="var(--foreground)"
          >
            {`Rp${formatCompact(totalRevenue)}`}
          </text>

          <text
            x={80}
            y={94}
            textAnchor="middle"
            fontSize={10}
            fill="var(--muted-foreground)"
          >
            {`${formatNumber(totalItems)} items`}
          </text>
        </svg>
      </div>

      <ul className="w-full min-w-0 divide-y">
        {data.map((row, index) => (
          <li
            key={row.category}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: COLORS[index % COLORS.length],
                }}
              />

              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {row.label}
                </p>

                <p className="text-xs text-muted-foreground">
                  {formatNumber(row.quantity)} sold · {row.orderCount} orders
                </p>
              </div>
            </div>

            <div className="shrink-0 text-right">
              <p className="text-sm font-medium">
                {formatCurrency(row.revenue)}
              </p>

              <p className="text-xs text-muted-foreground">
                {row.share}%
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default CategoryDonut
