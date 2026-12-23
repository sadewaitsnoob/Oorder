"use client"

import { useState } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { DataTableFeatures } from "./data-table-features"
import { Switch } from "@/components/ui/switch"
import MenuActions from "./components/Action"
import { apiRequest } from "@/lib/api"

export type Items = {
  id: string
  image: string
  name: string
  category: "food" | "snack" | "drink"
  avaliable: boolean
  price: number
}

function AvailabilityToggle({ menu }: { menu: Items }) {
  const queryClient = useQueryClient()
  const [error, setError] = useState("")

  const mutation = useMutation({
    mutationFn: (isAvailable: boolean) =>
      apiRequest(`/api/admin/menu/${menu.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isAvailable }),
      }),
    onSuccess: async () => {
      setError("")
      await queryClient.invalidateQueries({ queryKey: ["menu"] })
    },
    onError: (err) => {
      setError(
        err instanceof Error ? err.message : "Failed to update availability"
      )
    },
  })

  return (
    <div className="flex flex-col gap-1" title={error || undefined}>
      <Switch
        checked={menu.avaliable}
        disabled={mutation.isPending}
        onCheckedChange={(checked) => mutation.mutate(checked)}
        aria-label={`Toggle availability for ${menu.name}`}
      />

      {error && <span className="text-[10px] text-destructive">{error}</span>}
    </div>
  )
}

const columnHelper =
  createColumnHelper<DataTableFeatures, Items>()

export const columns = columnHelper.columns([
  columnHelper.accessor("image", {
    header: "Image",
  }),

  columnHelper.accessor("name", {
    header: "Name",
  }),

  columnHelper.accessor("category", {
    header: "Category",
  }),

  columnHelper.accessor("avaliable", {
    header: "Available",

    cell: ({ row }) => <AvailabilityToggle menu={row.original} />,
  }),

  columnHelper.accessor("price", {
    header: "Price",

    cell: ({ getValue }) => (
      <span>
        Rp {getValue().toLocaleString("id-ID")}
      </span>
    ),
  }),

  columnHelper.display({
    id: "actions",
    header: "Action",

    cell: ({ row }) => (
      <MenuActions menu={row.original} />
    ),
  }),
])
