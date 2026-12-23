"use client"

import { Button } from "@/components/ui/button"
import { capitalize, formatRupiah } from "@/lib/formarter"
import type { MenuItem } from "@/lib/order-types"

interface FoodCardProps {
  item: MenuItem
  onAdd: (menuId: number) => void
  adding?: boolean
}

function FoodCard({ item, onAdd, adding = false }: FoodCardProps) {
  return (
    <div className="h-fit w-full space-y-2 rounded-xl bg-white p-3 px-4 shadow-md">
      <div className="flex justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-1 p-1">
          <h2 className="truncate text-lg font-bold">{item.name}</h2>
          <p className="text-xs text-foreground">
            {capitalize(item.category)}
          </p>
          {item.description && (
            <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground">
              {item.description}
            </p>
          )}
          <h3 className="pt-1 text-sm font-semibold text-primary">
            {formatRupiah(Number(item.price), false)}
          </h3>
        </div>

        {item.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt={item.name}
            className="size-24 shrink-0 rounded-lg border bg-muted object-cover"
          />
        ) : (
          <div className="flex size-24 shrink-0 items-center justify-center rounded-lg border bg-muted text-2xl font-bold text-muted-foreground">
            {item.name.slice(0, 1).toUpperCase()}
          </div>
        )}
      </div>

      <div className="w-full">
        <Button
          className="w-full border-primary bg-transparent px-6 text-xs text-primary hover:bg-primary hover:text-primary-foreground"
          disabled={adding}
          onClick={() => onAdd(Number(item.id))}
        >
          {adding ? "Adding..." : "Add"}
        </Button>
      </div>
    </div>
  )
}

export default FoodCard
