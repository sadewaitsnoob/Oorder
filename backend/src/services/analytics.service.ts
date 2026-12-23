import { query } from "../config/database";
import type { RowDataPacket } from "mysql2/promise";

export type AnalyticsRange = "today" | "7d" | "30d" | "90d";
export type OrderStatus = "pending_payment" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";

const STATUS_ORDER: OrderStatus[] = [
  "pending_payment",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled"
];

const CATEGORY_LABELS: Record<string, string> = {
  food: "Food",
  snack: "Snack",
  drink: "Drink"
};

const PAID_FILTER = "o.payment_status = 'verified' AND o.status <> 'cancelled'";

interface RevenueRow extends RowDataPacket {
  revenue: number | string | null;
  orderCount: number | string;
}
interface ItemsSoldRow extends RowDataPacket {
  itemsSold: number | string | null;
}
interface SeriesRow extends RowDataPacket {
  day: string;
  revenue: number | string | null;
  orderCount: number | string;
}
interface HourRow extends RowDataPacket {
  hour: number | string;
  revenue: number | string | null;
  orderCount: number | string;
}
interface StatusRow extends RowDataPacket {
  status: string;
  orderCount: number | string;
  revenue: number | string | null;
}
interface CategoryRow extends RowDataPacket {
  category: string | null;
  revenue: number | string | null;
  quantity: number | string | null;
  orderCount: number | string;
}
interface TopItemRow extends RowDataPacket {
  menuId: number | string | null;
  name: string;
  image: string | null;
  category: string | null;
  revenue: number | string | null;
  quantity: number | string | null;
  orderCount: number | string;
}
interface CountRow extends RowDataPacket {
  count: number | string;
  value?: number | string | null;
}
interface RecentOrderRow extends RowDataPacket {
  id: number;
  status: OrderStatus;
  total: number | string;
  createdAt: Date | string;
  itemCount: number | string | null;
}

function round(value: number, digits = 1): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function toNumber(value: number | string | null | undefined): number {
  return value === null || value === undefined ? 0 : Number(value);
}

function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setDate(next.getDate() + days);
  return next;
}

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function rangeConfig(range: AnalyticsRange) {
  const days = range === "today" ? 1 : Number(range.replace("d", ""));
  const today = startOfToday();
  const fromDate = addDays(today, -(days - 1));
  const previousFromDate = addDays(fromDate, -days);
  const previousToDate = addDays(fromDate, -1);
  return {
    days,
    fromDate,
    toDate: today,
    from: toDateKey(fromDate),
    to: toDateKey(today),
    previousFrom: toDateKey(previousFromDate),
    previousTo: toDateKey(previousToDate)
  };
}

function eachDay(fromDate: Date, days: number): string[] {
  return Array.from({ length: days }, (_, index) => toDateKey(addDays(fromDate, index)));
}

async function periodTotals(from: string, to: string) {
  const [revenueRows, itemRows] = await Promise.all([
    query<RevenueRow[]>(
      `SELECT COALESCE(SUM(total_amount), 0) AS revenue, COUNT(*) AS orderCount
       FROM orders
       WHERE payment_status = 'verified' AND status <> 'cancelled'
         AND created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)`,
      [from, to]
    ),
    query<ItemsSoldRow[]>(
      `SELECT COALESCE(SUM(oi.quantity), 0) AS itemsSold
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE ${PAID_FILTER}
         AND o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)`,
      [from, to]
    )
  ]);
  const revenue = toNumber(revenueRows[0]?.revenue);
  const orderCount = toNumber(revenueRows[0]?.orderCount);
  const itemsSold = toNumber(itemRows[0]?.itemsSold);
  return {
    revenue,
    orderCount,
    itemsSold,
    averageOrderValue: orderCount > 0 ? revenue / orderCount : 0
  };
}

function metric(value: number, previous: number) {
  return {
    value,
    previous,
    change: previous === 0 ? null : round(((value - previous) / previous) * 100)
  };
}

export async function getAnalytics(range: AnalyticsRange) {
  const config = rangeConfig(range);
  const { from, to, previousFrom, previousTo, days, fromDate } = config;

  const [
    current,
    previous,
    seriesRows,
    hourRows,
    statusRows,
    categoryRows,
    topItemRows,
    pendingRows,
    cancelledRows,
    totalRows,
    recentRows
  ] = await Promise.all([
    periodTotals(from, to),
    periodTotals(previousFrom, previousTo),
    query<SeriesRow[]>(
      `SELECT DATE_FORMAT(o.created_at, '%Y-%m-%d') AS day,
              COALESCE(SUM(o.total_amount), 0) AS revenue,
              COUNT(*) AS orderCount
       FROM orders o
       WHERE ${PAID_FILTER}
         AND o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY DATE_FORMAT(o.created_at, '%Y-%m-%d')`,
      [from, to]
    ),
    query<HourRow[]>(
      `SELECT HOUR(o.created_at) AS hour,
              COALESCE(SUM(o.total_amount), 0) AS revenue,
              COUNT(*) AS orderCount
       FROM orders o
       WHERE ${PAID_FILTER}
         AND o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY HOUR(o.created_at)`,
      [from, to]
    ),
    query<StatusRow[]>(
      `SELECT status, COUNT(*) AS orderCount, COALESCE(SUM(total_amount), 0) AS revenue
       FROM orders
       WHERE created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY status`,
      [from, to]
    ),
    query<CategoryRow[]>(
      `SELECT m.category AS category,
              COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS revenue,
              COALESCE(SUM(oi.quantity), 0) AS quantity,
              COUNT(DISTINCT o.id) AS orderCount
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN menu m ON m.id = oi.menu_id
       WHERE ${PAID_FILTER}
         AND o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY m.category
       ORDER BY revenue DESC`,
      [from, to]
    ),
    query<TopItemRow[]>(
      `SELECT oi.menu_id AS menuId,
              oi.product_name AS name,
              MAX(m.image_url) AS image,
              COALESCE(MAX(m.category), 'other') AS category,
              COALESCE(SUM(oi.unit_price * oi.quantity), 0) AS revenue,
              COALESCE(SUM(oi.quantity), 0) AS quantity,
              COUNT(DISTINCT o.id) AS orderCount
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       LEFT JOIN menu m ON m.id = oi.menu_id
       WHERE ${PAID_FILTER}
         AND o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY oi.menu_id, oi.product_name
       ORDER BY revenue DESC
       LIMIT 5`,
      [from, to]
    ),
    query<CountRow[]>(
      `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS value
       FROM orders
       WHERE status <> 'cancelled' AND payment_status IN ('unpaid', 'submitted')
         AND created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)`,
      [from, to]
    ),
    query<CountRow[]>(
      `SELECT COUNT(*) AS count, COALESCE(SUM(total_amount), 0) AS value
       FROM orders
       WHERE status = 'cancelled'
         AND created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)`,
      [from, to]
    ),
    query<CountRow[]>(
      `SELECT COUNT(*) AS count
       FROM orders
       WHERE created_at >= ? AND created_at < DATE_ADD(?, INTERVAL 1 DAY)`,
      [from, to]
    ),
    query<RecentOrderRow[]>(
      `SELECT o.id, o.status, o.total_amount AS total, o.created_at AS createdAt,
              COALESCE(SUM(oi.quantity), 0) AS itemCount
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       WHERE o.created_at >= ? AND o.created_at < DATE_ADD(?, INTERVAL 1 DAY)
       GROUP BY o.id, o.status, o.total_amount, o.created_at
       ORDER BY o.created_at DESC, o.id DESC
       LIMIT 5`,
      [from, to]
    )
  ]);

  const seriesMap = new Map(seriesRows.map((row) => [row.day, row]));
  const series = eachDay(fromDate, days).map((date) => {
    const row = seriesMap.get(date);
    return {
      date,
      revenue: toNumber(row?.revenue),
      orderCount: toNumber(row?.orderCount)
    };
  });

  const hourMap = new Map(hourRows.map((row) => [Number(row.hour), row]));
  const hourly = Array.from({ length: 24 }, (_, hour) => {
    const row = hourMap.get(hour);
    return {
      hour,
      revenue: toNumber(row?.revenue),
      orderCount: toNumber(row?.orderCount)
    };
  });

  const statusMap = new Map(statusRows.map((row) => [row.status, row]));
  const totalStatusOrders = statusRows.reduce((sum, row) => sum + toNumber(row.orderCount), 0);
  const statusBreakdown = STATUS_ORDER.map((status) => {
    const row = statusMap.get(status);
    const orderCount = toNumber(row?.orderCount);
    return {
      status,
      orderCount,
      revenue: toNumber(row?.revenue),
      share: totalStatusOrders > 0 ? round((orderCount / totalStatusOrders) * 100) : 0
    };
  });

  const totalPaidRevenue = current.revenue;
  const categoryBreakdown = categoryRows.map((row) => {
    const revenue = toNumber(row.revenue);
    const category = row.category ?? "other";
    return {
      category,
      label: CATEGORY_LABELS[category] ?? category,
      revenue,
      quantity: toNumber(row.quantity),
      orderCount: toNumber(row.orderCount),
      share: totalPaidRevenue > 0 ? round((revenue / totalPaidRevenue) * 100) : 0
    };
  });

  const topItems = topItemRows.map((row, index) => {
    const revenue = toNumber(row.revenue);
    return {
      rank: index + 1,
      menuId: String(row.menuId ?? `item-${index + 1}`),
      name: row.name,
      image: row.image ?? null,
      category: row.category ?? "other",
      revenue,
      quantity: toNumber(row.quantity),
      orderCount: toNumber(row.orderCount),
      share: totalPaidRevenue > 0 ? round((revenue / totalPaidRevenue) * 100) : 0
    };
  });

  const bestDay = series.reduce<{ date: string; revenue: number; orderCount: number } | null>(
    (best, point) =>
      point.revenue > 0 && (!best || point.revenue > best.revenue)
        ? { date: point.date, revenue: point.revenue, orderCount: point.orderCount }
        : best,
    null
  );
  const peakHour = hourly.reduce<{ hour: number; orderCount: number; revenue: number } | null>(
    (best, point) =>
      point.orderCount > 0 && (!best || point.orderCount > best.orderCount)
        ? { hour: point.hour, orderCount: point.orderCount, revenue: point.revenue }
        : best,
    null
  );

  const totalOrdersInRange = toNumber(totalRows[0]?.count);
  const itemsSold = current.itemsSold;
  const averageItemsPerOrder =
    current.orderCount > 0 ? round(itemsSold / current.orderCount, 1) : 0;

  return {
    range,
    days,
    from,
    to,
    previousFrom,
    previousTo,
    generatedAt: new Date().toISOString(),
    kpis: {
      revenue: metric(current.revenue, previous.revenue),
      orders: metric(current.orderCount, previous.orderCount),
      averageOrderValue: metric(current.averageOrderValue, previous.averageOrderValue),
      itemsSold: metric(current.itemsSold, previous.itemsSold)
    },
    series,
    hourly,
    statusBreakdown,
    categoryBreakdown,
    topItems,
    highlights: {
      peakHour,
      bestDay,
      pendingPayments: toNumber(pendingRows[0]?.count),
      pendingValue: toNumber(pendingRows[0]?.value),
      cancelledOrders: toNumber(cancelledRows[0]?.count),
      cancelledValue: toNumber(cancelledRows[0]?.value),
      totalOrdersInRange,
      averageItemsPerOrder
    },
    recentOrders: recentRows.map((row) => ({
      id: String(row.id),
      orderCode: Number(row.id),
      status: row.status,
      total: toNumber(row.total),
      createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : String(row.createdAt),
      itemCount: toNumber(row.itemCount)
    }))
  };
}
