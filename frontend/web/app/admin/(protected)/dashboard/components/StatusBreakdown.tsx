import { AlertCircle, Ban } from "lucide-react"
import {
  STATUS_COLORS,
  STATUS_LABELS,
  formatCurrency,
  formatNumber,
} from "../lib/format"
import type { StatusRow } from "../lib/types"

type StatusBreakdownProps = {
  data: StatusRow[]
  pendingValue: number
  cancelledValue: number
}

function StatusBreakdown({
  data,
  pendingValue,
  cancelledValue,
}: StatusBreakdownProps) {
  const totalOrders = data.reduce(
    (sum, row) => sum + row.orderCount,
    0
  )

  if (totalOrders === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No orders in this period yet.
      </p>
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted">
        {data
          .filter((row) => row.orderCount > 0)
          .map((row) => (
            <div
              key={row.status}
              className="h-full first:rounded-l-full last:rounded-r-full"
              style={{
                width: `${row.share}%`,
                backgroundColor: STATUS_COLORS[row.status],
              }}
              title={`${STATUS_LABELS[row.status]}: ${formatNumber(
                row.orderCount
              )}`}
            />
          ))}
      </div>

      <div className="space-y-3.5">
        {data.map((row) => (
          <div
            key={row.status}
            className="flex items-center justify-between gap-3"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{
                  backgroundColor: STATUS_COLORS[row.status],
                }}
              />

              <span className="truncate text-sm">
                {STATUS_LABELS[row.status]}
              </span>
            </div>

            <div className="flex shrink-0 items-baseline gap-2">
              <span className="text-sm font-medium">
                {formatNumber(row.orderCount)}
              </span>

              <span className="w-10 text-right text-xs text-muted-foreground">
                {row.share}%
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-2 border-t pt-4 text-xs">
        <div className="flex items-start gap-2 text-amber-600">
          <AlertCircle className="mt-px size-3.5 shrink-0" />

          <p>
            {data.find((row) => row.status === "pending_payment")
              ?.orderCount ?? 0}{" "}
            awaiting payment
            {pendingValue > 0 && (
              <span className="text-amber-600/80">
                {" "}
                · {formatCurrency(pendingValue)}
              </span>
            )}
          </p>
        </div>

        <div className="flex items-start gap-2 text-muted-foreground">
          <Ban className="mt-px size-3.5 shrink-0" />

          <p>
            {data.find((row) => row.status === "cancelled")
              ?.orderCount ?? 0}{" "}
            cancelled
            {cancelledValue > 0 && (
              <span> · {formatCurrency(cancelledValue)}</span>
            )}
          </p>
        </div>
      </div>
    </div>
  )
}

export default StatusBreakdown
