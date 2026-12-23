import Link from "next/link"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "@/lib/utils"
import {
  STATUS_LABELS,
  STATUS_STYLES,
  formatCurrency,
  formatDateTime,
  formatNumber,
} from "../lib/format"
import type { RecentOrder } from "../lib/types"

type RecentOrdersProps = {
  data: RecentOrder[]
}

function RecentOrders({ data }: RecentOrdersProps) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No orders in this period yet.
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-0">Order</TableHead>
          <TableHead>Placed</TableHead>
          <TableHead className="text-right">Items</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead className="pl-6">Status</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {data.map((order) => (
          <TableRow key={order.id}>
            <TableCell className="pl-0">
              <Link
                href="/admin/orders"
                className="font-medium underline-offset-4 hover:underline"
              >
                #{order.orderCode}
              </Link>
            </TableCell>

            <TableCell className="text-muted-foreground">
              {formatDateTime(order.createdAt)}
            </TableCell>

            <TableCell className="text-right">
              {formatNumber(order.itemCount)}
            </TableCell>

            <TableCell className="text-right font-medium">
              {formatCurrency(order.total)}
            </TableCell>

            <TableCell className="pl-6">
              <span
                className={cn(
                  "inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium",
                  STATUS_STYLES[order.status]
                )}
              >
                {STATUS_LABELS[order.status]}
              </span>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default RecentOrders
