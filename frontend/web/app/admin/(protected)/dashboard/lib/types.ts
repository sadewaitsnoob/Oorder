export type AnalyticsRange = "today" | "7d" | "30d" | "90d"

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled"

export type Metric = {
  value: number
  previous: number
  change: number | null
}

export type AnalyticsPoint = {
  date: string
  revenue: number
  orderCount: number
}

export type HourlyPoint = {
  hour: number
  revenue: number
  orderCount: number
}

export type StatusRow = {
  status: OrderStatus
  orderCount: number
  revenue: number
  share: number
}

export type CategoryRow = {
  category: string
  label: string
  revenue: number
  quantity: number
  orderCount: number
  share: number
}

export type TopItem = {
  rank: number
  menuId: string
  name: string
  image: string | null
  category: string
  revenue: number
  quantity: number
  orderCount: number
  share: number
}

export type RecentOrder = {
  id: string
  orderCode: number
  status: OrderStatus
  total: number
  createdAt: string
  itemCount: number
}

export type Analytics = {
  range: AnalyticsRange
  days: number
  from: string
  to: string
  previousFrom: string
  previousTo: string
  generatedAt: string
  kpis: {
    revenue: Metric
    orders: Metric
    averageOrderValue: Metric
    itemsSold: Metric
  }
  series: AnalyticsPoint[]
  hourly: HourlyPoint[]
  statusBreakdown: StatusRow[]
  categoryBreakdown: CategoryRow[]
  topItems: TopItem[]
  highlights: {
    peakHour: {
      hour: number
      orderCount: number
      revenue: number
    } | null
    bestDay: {
      date: string
      revenue: number
      orderCount: number
    } | null
    pendingPayments: number
    pendingValue: number
    cancelledOrders: number
    cancelledValue: number
    totalOrdersInRange: number
    averageItemsPerOrder: number
  }
  recentOrders: RecentOrder[]
}
