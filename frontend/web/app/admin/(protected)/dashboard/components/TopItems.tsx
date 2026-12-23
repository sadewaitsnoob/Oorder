import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { capitalize } from "@/lib/formarter"
import { formatCurrency, formatNumber } from "../lib/format"
import type { TopItem } from "../lib/types"

type TopItemsProps = {
  data: TopItem[]
}

function TopItems({ data }: TopItemsProps) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No products sold in this period.
      </p>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="w-8 pl-0">#</TableHead>
          <TableHead>Item</TableHead>
          <TableHead className="text-right">Units</TableHead>
          <TableHead className="text-right">Orders</TableHead>
          <TableHead className="text-right">Revenue</TableHead>
          <TableHead className="w-32 pl-4">Share</TableHead>
        </TableRow>
      </TableHeader>

      <TableBody>
        {data.map((item) => (
          <TableRow key={item.menuId}>
            <TableCell className="pl-0 text-sm text-muted-foreground">
              {item.rank}
            </TableCell>

            <TableCell>
              <div className="flex items-center gap-3">
                {item.image ? (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="size-9 rounded-lg border object-cover"
                  />
                ) : (
                  <div className="flex size-9 items-center justify-center rounded-lg border bg-muted text-xs font-semibold text-muted-foreground">
                    {item.name.slice(0, 1).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0">
                  <p className="truncate font-medium">{item.name}</p>

                  <p className="text-xs text-muted-foreground">
                    {capitalize(item.category)}
                  </p>
                </div>
              </div>
            </TableCell>

            <TableCell className="text-right">
              {formatNumber(item.quantity)}
            </TableCell>

            <TableCell className="text-right text-muted-foreground">
              {formatNumber(item.orderCount)}
            </TableCell>

            <TableCell className="text-right font-medium">
              {formatCurrency(item.revenue)}
            </TableCell>

            <TableCell className="pl-4">
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-full max-w-20 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${item.share}%` }}
                  />
                </div>

                <span className="w-9 shrink-0 text-right text-xs text-muted-foreground">
                  {item.share}%
                </span>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export default TopItems
