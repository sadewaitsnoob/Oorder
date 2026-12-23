"use client"

import { useState } from "react"
import {
  AlertTriangle,
  Banknote,
  Download,
  HandbagIcon,
  PackageIcon,
  RefreshCw,
  ScrollText,
} from "lucide-react"
import { SidebarProvider } from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

import SidebarAdmin from "../components/Sidebar"
import Topbar from "../components/Topbar"
import CategoryDonut from "./components/CategoryDonut"
import HourlyPerformance from "./components/HourlyPerformance"
import KpiCard from "./components/KpiCard"
import Panel from "./components/Panel"
import RangeTabs from "./components/RangeTabs"
import RecentOrders from "./components/RecentOrders"
import RevenueChart, { type ChartMetric } from "./components/RevenueChart"
import StatusBreakdown from "./components/StatusBreakdown"
import TopItems from "./components/TopItems"
import { downloadAnalyticsCsv } from "./lib/export"
import {
  RANGE_LABELS,
  formatCompact,
  formatCurrency,
  formatDateKey,
  formatDecimal,
  formatHourRange,
  formatLongDateKey,
  formatNumber,
} from "./lib/format"
import { useAnalytics } from "./lib/use-analytics"
import type { AnalyticsRange } from "./lib/types"

function MetricToggle({
  value,
  onChange,
}: {
  value: ChartMetric
  onChange: (metric: ChartMetric) => void
}) {
  return (
    <div className="inline-flex rounded-lg border bg-muted/40 p-0.5 text-xs">
      {(
        [
          { value: "revenue", label: "Revenue" },
          { value: "orders", label: "Orders" },
        ] as const
      ).map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            "rounded-md px-2.5 py-1 font-medium transition-colors",
            value === option.value
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function Stat({
  label,
  value,
  hint,
}: {
  label: string
  value: string
  hint?: string
}) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 text-sm font-medium">{value}</p>
      {hint && (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div
            key={index}
            className="h-40 animate-pulse rounded-2xl border bg-muted/40"
          />
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="h-96 animate-pulse rounded-2xl border bg-muted/40 xl:col-span-2" />
        <div className="h-96 animate-pulse rounded-2xl border bg-muted/40" />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="h-80 animate-pulse rounded-2xl border bg-muted/40" />
        <div className="h-80 animate-pulse rounded-2xl border bg-muted/40 xl:col-span-2" />
      </div>

      <div className="h-72 animate-pulse rounded-2xl border bg-muted/40" />
    </div>
  )
}

function Page() {
  const [range, setRange] = useState<AnalyticsRange>("30d")
  const [metric, setMetric] = useState<ChartMetric>("revenue")

  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useAnalytics(range)

  const firstDay = data?.series[0]?.date
  const lastDay = data?.series.at(-1)?.date

  const revenuePerDay = data
    ? data.kpis.revenue.value / Math.max(data.days, 1)
    : 0

  return (
    <SidebarProvider>
      <SidebarAdmin activated={1} />

      <main className="min-h-screen w-full bg-accent">
        <Topbar />

        <div className="space-y-6 p-6 lg:p-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="space-y-1">
              <h1 className="text-3xl font-bold tracking-tight">
                Analytics
              </h1>

              <p className="text-muted-foreground">
                {RANGE_LABELS[range]}
                {firstDay && lastDay && (
                  <span>
                    {" · "}
                    {formatLongDateKey(firstDay)} –{" "}
                    {formatLongDateKey(lastDay)}
                  </span>
                )}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <RangeTabs value={range} onChange={setRange} />

              <Button
                variant="outline"
                size="lg"
                className="gap-2"
                onClick={() => refetch()}
                disabled={isFetching}
              >
                <RefreshCw
                  className={cn(
                    "size-3.5",
                    isFetching && "animate-spin"
                  )}
                />
                Refresh
              </Button>

              <Button
                size="lg"
                className="gap-2"
                disabled={!data}
                onClick={() => data && downloadAnalyticsCsv(data)}
              >
                <Download className="size-3.5" />
                Export CSV
              </Button>
            </div>
          </div>

          {isLoading && <DashboardSkeleton />}

          {isError && (
            <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="mt-0.5 size-5 shrink-0 text-destructive" />

                <div>
                  <p className="font-medium">
                    We couldn&apos;t load your analytics
                  </p>

                  <p className="text-sm text-muted-foreground">
                    {error instanceof Error
                      ? error.message
                      : "Please try again."}
                  </p>

                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-4"
                    onClick={() => refetch()}
                  >
                    Try again
                  </Button>
                </div>
              </div>
            </div>
          )}

          {data && !isError && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                  label="Revenue"
                  value={formatCurrency(data.kpis.revenue.value)}
                  change={data.kpis.revenue.change}
                  footnote={`Previously Rp${formatCompact(
                    data.kpis.revenue.previous
                  )}`}
                  icon={<Banknote className="size-5" />}
                  iconClassName="bg-emerald-500/10 text-emerald-600"
                  spark={data.series.map((point) => point.revenue)}
                />

                <KpiCard
                  label="Paid orders"
                  value={formatNumber(data.kpis.orders.value)}
                  change={data.kpis.orders.change}
                  footnote={`Previously ${formatNumber(
                    data.kpis.orders.previous
                  )}`}
                  icon={<ScrollText className="size-5" />}
                  iconClassName="bg-blue-500/10 text-blue-600"
                  spark={data.series.map((point) => point.orderCount)}
                />

                <KpiCard
                  label="Avg. order value"
                  value={formatCurrency(
                    data.kpis.averageOrderValue.value
                  )}
                  change={data.kpis.averageOrderValue.change}
                  footnote={`Previously Rp${formatCompact(
                    data.kpis.averageOrderValue.previous
                  )}`}
                  icon={<HandbagIcon className="size-5" />}
                  iconClassName="bg-violet-500/10 text-violet-600"
                />

                <KpiCard
                  label="Items sold"
                  value={formatNumber(data.kpis.itemsSold.value)}
                  change={data.kpis.itemsSold.change}
                  footnote={`${formatDecimal(
                    data.highlights.averageItemsPerOrder
                  )} items per order`}
                  icon={<PackageIcon className="size-5" />}
                  iconClassName="bg-amber-500/10 text-amber-600"
                />
              </div>

              <div className="grid gap-6 xl:grid-cols-3">
                <Panel
                  className="xl:col-span-2"
                  title="Sales over time"
                  description={`Daily ${
                    metric === "revenue" ? "revenue" : "paid orders"
                  } for the selected period.`}
                  action={
                    <MetricToggle
                      value={metric}
                      onChange={setMetric}
                    />
                  }
                >
                  <RevenueChart data={data.series} metric={metric} />

                  <div className="mt-6 grid grid-cols-2 gap-4 border-t pt-4 sm:grid-cols-4">
                    <Stat
                      label="Total"
                      value={
                        metric === "revenue"
                          ? formatCurrency(data.kpis.revenue.value)
                          : `${formatNumber(
                              data.kpis.orders.value
                            )} orders`
                      }
                    />

                    <Stat
                      label="Daily average"
                      value={
                        metric === "revenue"
                          ? formatCurrency(revenuePerDay)
                          : formatDecimal(
                              data.kpis.orders.value /
                                Math.max(data.days, 1)
                            )
                      }
                    />

                    <Stat
                      label="Best day"
                      value={
                        data.highlights.bestDay
                          ? formatDateKey(
                              data.highlights.bestDay.date
                            )
                          : "—"
                      }
                      hint={
                        data.highlights.bestDay
                          ? formatCurrency(
                              data.highlights.bestDay.revenue
                            )
                          : undefined
                      }
                    />

                    <Stat
                      label="Peak hour"
                      value={
                        data.highlights.peakHour
                          ? formatHourRange(
                              data.highlights.peakHour.hour
                            )
                          : "—"
                      }
                      hint={
                        data.highlights.peakHour
                          ? `${formatNumber(
                              data.highlights.peakHour.orderCount
                            )} orders`
                          : undefined
                      }
                    />
                  </div>
                </Panel>

                <Panel
                  title="Order pipeline"
                  description="Every order placed in this period."
                >
                  <StatusBreakdown
                    data={data.statusBreakdown}
                    pendingValue={data.highlights.pendingValue}
                    cancelledValue={data.highlights.cancelledValue}
                  />
                </Panel>
              </div>

              <div className="grid gap-6 xl:grid-cols-3">
                <Panel
                  title="Revenue by category"
                  description="Share of settled revenue."
                >
                  <CategoryDonut data={data.categoryBreakdown} />
                </Panel>

                <Panel
                  className="xl:col-span-2"
                  title="Best sellers"
                  description="Top menu items by revenue."
                  contentClassName="p-0"
                >
                  <TopItems data={data.topItems} />
                </Panel>
              </div>

              <Panel
                title="Orders by hour"
                description="When your customers order during the day."
              >
                <HourlyPerformance
                  data={data.hourly}
                  peakHour={data.highlights.peakHour?.hour ?? null}
                />
              </Panel>

              <Panel
                title="Recent orders"
                description={`Latest activity${
                  data.generatedAt
                    ? ` · updated ${new Date(
                        data.generatedAt
                      ).toLocaleTimeString("id-ID", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}`
                    : ""
                }`}
                contentClassName="p-0"
              >
                <RecentOrders data={data.recentOrders} />
              </Panel>
            </>
          )}
        </div>
      </main>
    </SidebarProvider>
  )
}

export default Page
