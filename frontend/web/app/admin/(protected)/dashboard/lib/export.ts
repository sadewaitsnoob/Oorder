import { formatDateTime, formatLongDateKey } from "./format"
import type { Analytics } from "./types"

function cell(value: string | number) {
  const text = String(value)

  if (/[",\n]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`
  }

  return text
}

function row(values: (string | number)[]) {
  return values.map(cell).join(",")
}

/**
 * Builds the analytics report as CSV: summary first, then the daily
 * series and the product mix so it can be opened straight in Excel.
 */
export function buildAnalyticsCsv(analytics: Analytics) {
  const { kpis, highlights } = analytics

  const firstDay = analytics.series[0]?.date
  const lastDay = analytics.series.at(-1)?.date

  const lines = [
    row(["Oorder analytics report"]),
    row([
      "Period",
      firstDay && lastDay
        ? `${formatLongDateKey(firstDay)} – ${formatLongDateKey(lastDay)}`
        : "No sales",
    ]),
    row(["Days", analytics.days]),
    row(["Generated at", formatDateTime(analytics.generatedAt)]),
    row([]),
    row(["Metric", "Value", "Previous period", "Change (%)"]),
    row([
      "Revenue",
      kpis.revenue.value,
      kpis.revenue.previous,
      kpis.revenue.change ?? "",
    ]),
    row([
      "Orders",
      kpis.orders.value,
      kpis.orders.previous,
      kpis.orders.change ?? "",
    ]),
    row([
      "Average order value",
      Math.round(kpis.averageOrderValue.value),
      Math.round(kpis.averageOrderValue.previous),
      kpis.averageOrderValue.change ?? "",
    ]),
    row([
      "Items sold",
      kpis.itemsSold.value,
      kpis.itemsSold.previous,
      kpis.itemsSold.change ?? "",
    ]),
    row(["Pending payments", highlights.pendingPayments]),
    row(["Cancelled orders", highlights.cancelledOrders]),
    row([]),
    row(["Date", "Orders", "Revenue"]),
    ...analytics.series.map((point) =>
      row([point.date, point.orderCount, point.revenue])
    ),
    row([]),
    row(["Hour", "Orders", "Revenue"]),
    ...analytics.hourly.map((point) =>
      row([`${String(point.hour).padStart(2, "0")}:00`, point.orderCount, point.revenue])
    ),
    row([]),
    row(["Menu item", "Category", "Units", "Orders", "Revenue"]),
    ...analytics.topItems.map((item) =>
      row([item.name, item.category, item.quantity, item.orderCount, item.revenue])
    ),
    row([]),
    row(["Category", "Orders", "Units", "Revenue"]),
    ...analytics.categoryBreakdown.map((category) =>
      row([category.label, category.orderCount, category.quantity, category.revenue])
    ),
  ]

  return lines.join("\n")
}

export function downloadAnalyticsCsv(analytics: Analytics) {
  const csv = buildAnalyticsCsv(analytics)

  // BOM so Excel opens the UTF-8 report with the right encoding.
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8;",
  })

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")

  anchor.href = url
  anchor.download = `oorder-analytics-${analytics.range}-${
    new Date().toISOString().slice(0, 10)
  }.csv`

  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()

  URL.revokeObjectURL(url)
}
