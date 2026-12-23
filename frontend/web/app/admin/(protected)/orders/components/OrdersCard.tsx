"use client"

import { useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  Banknote,
  Clock3,
  Eye,
  ReceiptText,
  ShieldCheck,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { API_URL, apiRequest } from "@/lib/api"
import type {
  AdminOrder,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "../types"

const statusStyle: Record<
  OrderStatus,
  { label: string; className: string; accent: string }
> = {
  pending_payment: {
    label: "Pending Payment",
    className: "border-amber-500/20 bg-amber-500/10 text-amber-600",
    accent: "bg-amber-500",
  },
  confirmed: {
    label: "Confirmed",
    className: "border-yellow-500/20 bg-yellow-500/10 text-yellow-600",
    accent: "bg-yellow-500",
  },
  preparing: {
    label: "Preparing",
    className: "border-violet-500/20 bg-violet-500/10 text-violet-600",
    accent: "bg-violet-500",
  },
  ready: {
    label: "Ready",
    className: "border-cyan-500/20 bg-cyan-500/10 text-cyan-600",
    accent: "bg-cyan-500",
  },
  completed: {
    label: "Completed",
    className: "border-green-500/20 bg-green-500/10 text-green-600",
    accent: "bg-green-500",
  },
  cancelled: {
    label: "Cancelled",
    className: "border-red-500/20 bg-red-500/10 text-red-600",
    accent: "bg-red-500",
  },
}

const paymentMethodLabel: Record<PaymentMethod, string> = {
  cash: "Cash at counter",
  transfer: "Bank transfer",
}

const paymentStatusLabel: Record<PaymentStatus, string> = {
  unpaid: "Unpaid",
  submitted: "Proof submitted",
  verified: "Verified",
  rejected: "Rejected",
}

const paymentStatusStyle: Record<PaymentStatus, string> = {
  unpaid: "border-muted-foreground/20 bg-muted text-muted-foreground",
  submitted: "border-blue-500/20 bg-blue-500/10 text-blue-600",
  verified: "border-green-500/20 bg-green-500/10 text-green-600",
  rejected: "border-red-500/20 bg-red-500/10 text-red-600",
}

const nextStatusAction: Partial<
  Record<OrderStatus, { status: OrderStatus; label: string }>
> = {
  confirmed: { status: "preparing", label: "Start Preparing" },
  preparing: { status: "ready", label: "Mark as Ready" },
  ready: { status: "completed", label: "Mark as Completed" },
}

const cancellableStatuses: OrderStatus[] = [
  "pending_payment",
  "confirmed",
  "preparing",
]

const cashVerifiableStatuses: OrderStatus[] = [
  "confirmed",
  "preparing",
  "ready",
]

interface OrdersCardProps {
  order: AdminOrder
}

function OrdersCard({ order }: OrdersCardProps) {
  const queryClient = useQueryClient()
  const [proofError, setProofError] = useState("")
  const [showReject, setShowReject] = useState(false)
  const [reason, setReason] = useState("")
  const [cancelOpen, setCancelOpen] = useState(false)

  const currentStatus = statusStyle[order.status]
  const payment = order.payment
  const paymentMethod = payment?.method ?? null
  const paymentStatus = payment?.status ?? order.payment_status
  const paymentVerified = paymentStatus === "verified"

  const nextAction = nextStatusAction[order.status]
  const canComplete = nextAction?.status !== "completed" || paymentVerified
  const canCancel = cancellableStatuses.includes(order.status)
  const canVerifyCash =
    Boolean(payment) &&
    paymentMethod === "cash" &&
    paymentStatus === "unpaid" &&
    cashVerifiableStatuses.includes(order.status)
  const canVerifyTransfer =
    Boolean(payment) &&
    paymentMethod === "transfer" &&
    paymentStatus === "submitted" &&
    order.status === "pending_payment"
  const canRejectTransfer =
    Boolean(payment) &&
    paymentMethod === "transfer" &&
    paymentStatus === "submitted" &&
    order.status === "pending_payment"

  async function refreshOrders() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["orders"] }),
      queryClient.invalidateQueries({ queryKey: ["analytics"] }),
    ])
  }

  const statusMutation = useMutation({
    mutationFn: (payload: { status: OrderStatus; note?: string }) =>
      apiRequest(`/api/admin/orders/${order.id}/status`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    onSuccess: refreshOrders,
  })

  const paymentMutation = useMutation({
    mutationFn: (variables: {
      paymentId: number
      action: "verify" | "reject"
      reason?: string
    }) =>
      variables.action === "verify"
        ? apiRequest(`/api/admin/payments/${variables.paymentId}/verify`, {
            method: "PATCH",
            body: JSON.stringify({}),
          })
        : apiRequest(`/api/admin/payments/${variables.paymentId}/reject`, {
            method: "PATCH",
            body: JSON.stringify({ reason: variables.reason }),
          }),
    onSuccess: async () => {
      setShowReject(false)
      setReason("")
      await refreshOrders()
    },
  })

  async function handleViewProof(paymentId: number) {
    setProofError("")
    try {
      const response = await fetch(
        `${API_URL}/api/admin/payments/${paymentId}/proof`,
        { credentials: "include" }
      )
      if (!response.ok) {
        throw new Error("Failed to load payment proof")
      }
      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      window.open(url, "_blank", "noopener,noreferrer")
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (error) {
      setProofError(
        error instanceof Error ? error.message : "Failed to load payment proof"
      )
    }
  }

  const mutationError =
    statusMutation.error ?? paymentMutation.error ?? null

  return (
    <div className="relative w-full overflow-hidden rounded-xl border bg-background shadow-sm">
      <div
        className={`absolute bottom-0 left-0 top-0 w-1.5 ${currentStatus.accent}`}
      />

      <div className="space-y-5 p-5 pl-6">
        <div className="space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Order
              </p>

              <h2 className="text-2xl font-bold tracking-tight">
                Order #{order.id}
              </h2>
            </div>

            <div
              className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${currentStatus.className}`}
            >
              {currentStatus.label}
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock3 className="size-3.5" />
            {new Date(order.created_at).toLocaleString("id-ID")}
          </div>

          {(order.customer_name || order.notes) && (
            <div className="space-y-1 rounded-lg bg-muted/40 px-3 py-2 text-xs">
              {order.customer_name && (
                <p>
                  <span className="text-muted-foreground">Customer: </span>
                  <span className="font-medium">{order.customer_name}</span>
                </p>
              )}
              {order.notes && (
                <p>
                  <span className="text-muted-foreground">Notes: </span>
                  {order.notes}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="space-y-2 border-t pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {paymentMethod === "cash" ? (
                <Banknote className="size-3.5" />
              ) : (
                <ReceiptText className="size-3.5" />
              )}
              {paymentMethod ? paymentMethodLabel[paymentMethod] : "Payment"}
            </span>

            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${paymentStatusStyle[paymentStatus]}`}
            >
              {paymentStatusLabel[paymentStatus]}
            </span>
          </div>

          {order.items.map((item, index) => (
            <div
              key={`${item.product_name}-${index}`}
              className="flex items-center justify-between gap-4"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="font-bold text-primary">
                  {item.quantity}x
                </span>

                <span className="truncate text-sm font-medium">
                  {item.product_name}
                </span>
              </div>

              <span className="shrink-0 text-sm text-muted-foreground">
                Rp{Number(item.unit_price).toLocaleString("id-ID")}
              </span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between border-t pt-4">
          <span className="text-sm text-muted-foreground">Total</span>

          <span className="font-bold">
            Rp{Number(order.total_amount).toLocaleString("id-ID")}
          </span>
        </div>

        {payment && payment.status === "rejected" && payment.rejection_reason && (
          <p className="rounded-lg border border-red-500/20 bg-red-500/5 px-3 py-2 text-xs text-red-600">
            Proof rejected: {payment.rejection_reason}
          </p>
        )}

        {paymentMethod === "transfer" &&
          order.status === "pending_payment" &&
          paymentStatus === "unpaid" && (
            <p className="text-xs text-muted-foreground">
              Waiting for the customer to upload a transfer proof.
            </p>
          )}

        {paymentMethod === "transfer" &&
          order.status === "pending_payment" &&
          paymentStatus === "rejected" && (
            <p className="text-xs text-muted-foreground">
              Waiting for the customer to upload a new proof.
            </p>
          )}

        {(canVerifyTransfer || canRejectTransfer) && payment && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              {canVerifyTransfer && (
                <Button
                  className="h-10 rounded-lg"
                  disabled={paymentMutation.isPending}
                  onClick={() =>
                    paymentMutation.mutate({
                      paymentId: payment.id,
                      action: "verify",
                    })
                  }
                >
                  <ShieldCheck className="size-4" />
                  Verify Payment
                </Button>
              )}

              {canRejectTransfer && (
                <Button
                  variant="outline"
                  className="h-10 rounded-lg border-red-500/30 text-red-600 hover:bg-red-500/5 hover:text-red-700"
                  disabled={paymentMutation.isPending}
                  onClick={() => setShowReject((value) => !value)}
                >
                  <XCircle className="size-4" />
                  Reject
                </Button>
              )}
            </div>

            <Button
              variant="outline"
              className="h-10 w-full rounded-lg"
              disabled={paymentMutation.isPending}
              onClick={() => handleViewProof(payment.id)}
            >
              <Eye className="size-4" />
              View Payment Proof
            </Button>

            {showReject && (
              <div className="space-y-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3">
                <Input
                  value={reason}
                  maxLength={500}
                  placeholder="Reason, e.g. proof is unreadable"
                  onChange={(event) => setReason(event.target.value)}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    disabled={
                      paymentMutation.isPending || reason.trim().length < 3
                    }
                    onClick={() =>
                      paymentMutation.mutate({
                        paymentId: payment.id,
                        action: "reject",
                        reason: reason.trim(),
                      })
                    }
                  >
                    Confirm Reject
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={paymentMutation.isPending}
                    onClick={() => {
                      setShowReject(false)
                      setReason("")
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {canVerifyCash && payment && (
          <Button
            variant="outline"
            className="h-11 w-full rounded-lg"
            disabled={paymentMutation.isPending}
            onClick={() =>
              paymentMutation.mutate({
                paymentId: payment.id,
                action: "verify",
              })
            }
          >
            <Banknote className="size-4" />
            Mark Cash Received
          </Button>
        )}

        {paymentVerified && paymentMethod === "cash" && (
          <p className="text-center text-xs text-green-600">
            Cash payment received.
          </p>
        )}

        {nextAction && canComplete && (
          <Button
            className="h-11 w-full rounded-lg"
            disabled={statusMutation.isPending || paymentMutation.isPending}
            onClick={() => statusMutation.mutate({ status: nextAction.status })}
          >
            {statusMutation.isPending ? "Updating..." : nextAction.label}
          </Button>
        )}

        {order.status === "ready" && !paymentVerified && (
          <p className="text-center text-xs text-amber-600">
            Verify the payment before completing this order.
          </p>
        )}

        {canCancel && (
          <AlertDialog open={cancelOpen} onOpenChange={setCancelOpen}>
            <AlertDialogTrigger
              className="h-10 w-full rounded-lg border border-red-500/20 text-sm font-medium text-red-600 transition-colors hover:bg-red-500/5"
              disabled={statusMutation.isPending}
            >
              Cancel Order
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Cancel order #{order.id}?</AlertDialogTitle>
                <AlertDialogDescription>
                  This marks the order as cancelled. The customer will see the
                  new status on their tracking page.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep Order</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    setCancelOpen(false)
                    statusMutation.mutate({ status: "cancelled" })
                  }}
                >
                  Cancel Order
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        )}

        {(mutationError || proofError) && (
          <p className="text-center text-xs text-destructive">
            {mutationError instanceof Error
              ? mutationError.message
              : proofError}
          </p>
        )}
      </div>
    </div>
  )
}

export default OrdersCard
