"use client"

import { SidebarProvider } from "@/components/ui/sidebar"
import { useQuery } from "@tanstack/react-query"

import SidebarAdmin from "../components/Sidebar"
import Topbar from "../components/Topbar"
import OrdersCard from "./components/OrdersCard"
import type { AdminOrdersResponse } from "./types"
import { apiRequest } from "@/lib/api"

function Page() {
  const {
    data,
    isLoading,
    isError,
    error,
  } = useQuery<AdminOrdersResponse>({
    queryKey: ["orders"],

    queryFn: () =>
      apiRequest<AdminOrdersResponse>("/api/admin/orders?page=1&limit=50"),

    refetchInterval: 5000,
  })

  const orders = data?.items ?? []

  return (
    <SidebarProvider>
      <SidebarAdmin activated={3} />

      <main className="min-h-screen w-full bg-accent">
        <Topbar />

        <div className="space-y-6 p-6 lg:p-12">
          <div className="space-y-1">
            <h1 className="text-3xl font-bold tracking-tight">Orders</h1>

            <p className="text-muted-foreground">
              Manage incoming orders and verify payments.
            </p>
          </div>

          {isLoading && (
            <p className="text-sm text-muted-foreground">Loading orders...</p>
          )}

          {isError && (
            <p className="text-sm text-destructive">
              Failed to load orders
              {error instanceof Error ? `: ${error.message}` : "."}
            </p>
          )}

          {!isLoading && !isError && orders.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No orders yet. Orders placed by customers will appear here.
            </p>
          )}

          {!isLoading && !isError && orders.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {orders.map((order) => (
                <OrdersCard key={order.id} order={order} />
              ))}
            </div>
          )}
        </div>
      </main>
    </SidebarProvider>
  )
}

export default Page
