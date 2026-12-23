"use client"

import { useState, type FormEvent } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  Banknote,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  CreditCard,
  FileUp,
  Loader2,
  PackageCheck,
  XCircle,
} from "lucide-react"

import SiteLogo from "@/components/brand/SiteLogo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError, apiRequest } from "@/lib/api"
import { formatRupiah } from "@/lib/formarter"
import type {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  TrackedOrder,
} from "@/lib/order-types"

const statusLabels: Record<OrderStatus, string> = {
  pending_payment: "Menunggu Pembayaran",
  confirmed: "Dikonfirmasi",
  preparing: "Sedang Disiapkan",
  ready: "Siap Diambil",
  completed: "Selesai",
  cancelled: "Dibatalkan",
}

const paymentMethodLabels: Record<PaymentMethod, string> = {
  cash: "Bayar di Kasir",
  transfer: "Transfer Bank",
}

const paymentStatusLabels: Record<PaymentStatus, string> = {
  unpaid: "Belum Dibayar",
  submitted: "Menunggu Verifikasi",
  verified: "Terverifikasi",
  rejected: "Ditolak",
}

const steps = [
  { key: "confirmed", label: "Dikonfirmasi", icon: Check },
  { key: "preparing", label: "Disiapkan", icon: ChefHat },
  { key: "ready", label: "Siap Diambil", icon: PackageCheck },
  { key: "completed", label: "Selesai", icon: CheckCircle2 },
] as const

function ProofUploadForm({
  trackingToken,
  onUploaded,
}: {
  trackingToken: string
  onUploaded: () => Promise<void>
}) {
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState("")
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!file || submitting) {
      setError("Pilih file bukti pembayaran terlebih dahulu.")
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Ukuran file maksimal 5 MB.")
      return
    }

    setSubmitting(true)
    setError("")

    try {
      const form = new FormData()
      form.append("trackingToken", trackingToken)
      form.append("proof", file)

      await apiRequest("/api/payments/proof", {
        method: "POST",
        body: form,
      })

      setFile(null)
      event.currentTarget.reset()

      await onUploaded()
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal mengunggah bukti pembayaran."
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="space-y-1">
        <Label htmlFor="payment-proof" className="text-xs">
          Unggah Bukti Pembayaran
        </Label>

        <Input
          id="payment-proof"
          type="file"
          accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
          onChange={(event) => {
            setError("")
            setFile(event.target.files?.[0] ?? null)
          }}
        />

        <p className="text-[11px] text-muted-foreground">
          Format JPG, PNG, atau PDF, maksimal 5 MB.
        </p>
      </div>

      {error && <p className="text-xs font-medium text-destructive">{error}</p>}

      <Button
        type="submit"
        className="h-11 w-full"
        disabled={submitting || !file}
      >
        {submitting ? (
          <Loader2 className="size-4 animate-spin" />
        ) : (
          <FileUp className="size-4" />
        )}
        {submitting ? "Mengunggah..." : "Kirim Bukti Pembayaran"}
      </Button>
    </form>
  )
}

export default function OrderTrackerPage() {
  const params = useParams()
  const trackingToken = String(params.id ?? "")
  const queryClient = useQueryClient()

  const {
    data: order,
    isLoading,
    isError,
    error,
  } = useQuery<TrackedOrder>({
    queryKey: ["order", trackingToken],
    queryFn: () =>
      apiRequest<TrackedOrder>(
        `/api/orders/${encodeURIComponent(trackingToken)}`
      ),
    enabled: Boolean(trackingToken),
    refetchInterval: 4000,
    retry: (failureCount, err) =>
      !(err instanceof ApiError && err.status === 404) && failureCount < 2,
  })

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-accent">
        <p className="text-sm text-muted-foreground">Memuat pesanan...</p>
      </main>
    )
  }

  if (isError || !order) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-accent p-6 text-center">
        <div className="space-y-1">
          <h1 className="text-lg font-semibold">Pesanan tidak ditemukan</h1>
          <p className="text-sm text-muted-foreground">
            {error instanceof Error
              ? error.message
              : "Tautan pelacakan tidak valid atau sudah kedaluwarsa."}
          </p>
        </div>

        <Button variant="outline" onClick={() => history.back()}>
          Kembali
        </Button>
      </main>
    )
  }

  const currentStep =
    order.status === "cancelled" || order.status === "pending_payment"
      ? -1
      : steps.findIndex((step) => step.key === order.status)

  const paymentMethod = order.payment?.method ?? order.paymentMethod
  const paymentStatus = order.payment?.status ?? order.paymentStatus
  const rejectionReason = order.payment?.rejectionReason ?? null
  const isCancelled = order.status === "cancelled"
  const isCompleted = order.status === "completed"

  async function refreshOrder() {
    await queryClient.invalidateQueries({
      queryKey: ["order", trackingToken],
    })
  }

  return (
    <main className="min-h-screen w-full overflow-auto bg-accent pb-16">
      <header className="flex h-20 w-full items-center justify-center px-4">
        <Link href="/order">
          <SiteLogo
            className="h-12 max-w-[200px]"
            fallback={
              <h1 className="text-4xl font-bold">
                <span className="text-primary">O</span>order
              </h1>
            }
          />
        </Link>
      </header>

      <div className="mx-auto w-full max-w-3xl space-y-6 px-4">
        <div className="space-y-1">
          <p className="text-sm text-muted-foreground">Lacak Pesanan</p>

          <h1 className="text-3xl font-bold tracking-tight">
            Order #{order.id}
          </h1>
        </div>

        <div className="rounded-2xl border bg-background p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Status Pesanan</p>

              <div className="mt-1 flex items-center gap-2">
                <div
                  className={`size-2.5 rounded-full ${
                    isCancelled ? "bg-destructive" : "bg-primary"
                  }`}
                />

                <p className="text-xl font-semibold">
                  {statusLabels[order.status]}
                </p>
              </div>
            </div>

            <div className="rounded-full bg-muted px-3 py-1 text-sm">
              #{order.id}
            </div>
          </div>

          {isCancelled ? (
            <div className="mt-6 flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              <XCircle className="mt-0.5 size-4 shrink-0" />
              <p>
                Pesanan ini telah dibatalkan. Silakan hubungi kasir bila ada
                pertanyaan.
              </p>
            </div>
          ) : (
            <div className="mt-8 flex items-center">
              {steps.map((step, index) => {
                const Icon = step.icon
                const active = index <= currentStep

                return (
                  <div
                    key={step.key}
                    className="flex flex-1 items-center last:flex-none"
                  >
                    <div className="flex flex-col items-center gap-2">
                      <div
                        className={[
                          "flex size-10 items-center justify-center rounded-full border transition-colors",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "bg-background text-muted-foreground",
                        ].join(" ")}
                      >
                        <Icon className="size-4" />
                      </div>

                      <span className="text-center text-xs font-medium">
                        {step.label}
                      </span>
                    </div>

                    {index !== steps.length - 1 && (
                      <div
                        className={[
                          "mx-3 h-0.5 flex-1",
                          index < currentStep ? "bg-primary" : "bg-border",
                        ].join(" ")}
                      />
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {order.status === "pending_payment" && (
            <p className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-sm text-amber-700">
              Pesanan akan diproses setelah pembayaran diverifikasi oleh kasir.
            </p>
          )}
        </div>

        <div className="rounded-2xl border bg-background p-6 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-semibold">Pembayaran</h2>

              <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
                {paymentMethod === "cash" ? (
                  <Banknote className="size-4" />
                ) : (
                  <CreditCard className="size-4" />
                )}
                {paymentMethodLabels[paymentMethod]}
              </p>
            </div>

            <span
              className={[
                "rounded-full border px-2.5 py-1 text-xs font-medium",
                paymentStatus === "verified"
                  ? "border-green-500/20 bg-green-500/10 text-green-600"
                  : paymentStatus === "rejected"
                    ? "border-red-500/20 bg-red-500/10 text-red-600"
                    : paymentStatus === "submitted"
                      ? "border-blue-500/20 bg-blue-500/10 text-blue-600"
                      : "border-amber-500/20 bg-amber-500/10 text-amber-600",
              ].join(" ")}
            >
              {paymentStatusLabels[paymentStatus]}
            </span>
          </div>

          <div className="mt-5 space-y-4 border-t pt-4">
            {paymentMethod === "cash" ? (
              <p className="text-sm text-muted-foreground">
                {paymentStatus === "verified"
                  ? "Pembayaran tunai sudah diterima. Terima kasih."
                  : "Silakan bayar tunai di kasir saat mengambil pesanan."}
              </p>
            ) : (
              <>
                {isCompleted && paymentStatus === "verified" && (
                  <p className="text-sm text-muted-foreground">
                    Pembayaran transfer sudah terverifikasi. Terima kasih.
                  </p>
                )}

                {!isCompleted &&
                  !isCancelled &&
                  paymentStatus === "verified" && (
                    <p className="rounded-xl border border-green-500/30 bg-green-500/5 px-4 py-3 text-sm text-green-700">
                      Pembayaran transfer sudah terverifikasi.
                    </p>
                  )}

                {!isCompleted &&
                  !isCancelled &&
                  paymentStatus === "submitted" && (
                    <p className="rounded-xl border border-blue-500/30 bg-blue-500/5 px-4 py-3 text-sm text-blue-700">
                      Bukti pembayaran sudah diunggah dan sedang menunggu
                      verifikasi kasir.
                    </p>
                  )}

                {!isCompleted &&
                  !isCancelled &&
                  order.status === "pending_payment" &&
                  paymentStatus !== "submitted" && (
                    <>
                      {paymentStatus === "rejected" && (
                        <p className="rounded-xl border border-red-500/30 bg-red-500/5 px-4 py-3 text-sm text-red-700">
                          Bukti pembayaran sebelumnya ditolak
                          {rejectionReason ? `: ${rejectionReason}` : "."}{" "}
                          Silakan unggah bukti pembayaran yang baru.
                        </p>
                      )}

                      {paymentStatus !== "rejected" && (
                        <p className="text-sm text-muted-foreground">
                          Transfer total pesanan ke rekening restoran, lalu
                          unggah bukti transfer di bawah ini.
                        </p>
                      )}

                      <ProofUploadForm
                        trackingToken={trackingToken}
                        onUploaded={refreshOrder}
                      />
                    </>
                  )}

                {isCancelled && (
                  <p className="text-sm text-muted-foreground">
                    Pembayaran tidak diperlukan karena pesanan dibatalkan.
                  </p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
          <div className="border-b px-6 py-4">
            <h2 className="font-semibold">Detail Pesanan</h2>

            <p className="text-sm text-muted-foreground">
              Item yang termasuk dalam pesanan ini.
            </p>
          </div>

          <div className="divide-y">
            {order.items.map((item, index) => (
              <div
                key={`${item.product_name}-${index}`}
                className="flex items-center gap-4 px-6 py-4"
              >
                <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-bold text-muted-foreground">
                  {item.product_name.slice(0, 1).toUpperCase()}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.product_name}</p>

                  <p className="text-sm text-muted-foreground">
                    {item.quantity} × {formatRupiah(Number(item.unit_price))}
                  </p>
                </div>

                <p className="font-medium">
                  {formatRupiah(Number(item.unit_price) * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2 border-t bg-muted/20 px-6 py-4 text-sm">
            {order.customerName && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Nama</span>
                <span className="text-right font-medium">
                  {order.customerName}
                </span>
              </div>
            )}

            {order.notes && (
              <div className="flex justify-between gap-4">
                <span className="text-muted-foreground">Catatan</span>
                <span className="text-right font-medium">{order.notes}</span>
              </div>
            )}

            <div className="flex justify-between gap-4">
              <span className="text-muted-foreground">Waktu Pesan</span>
              <span className="text-right font-medium">
                {new Date(order.createdAt).toLocaleString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t px-6 py-4">
            <span className="text-sm text-muted-foreground">Total</span>

            <span className="text-xl font-bold">
              {formatRupiah(Number(order.total))}
            </span>
          </div>
        </div>

        {order.history.length > 0 && (
          <div className="rounded-2xl border bg-background p-6 shadow-sm">
            <h2 className="font-semibold">Riwayat Pesanan</h2>

            <ol className="mt-4 space-y-3">
              {order.history.map((entry, index) => (
                <li key={`${entry.status}-${index}`} className="flex gap-3">
                  <div className="mt-1 size-2 shrink-0 rounded-full bg-primary" />

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">
                      {statusLabels[entry.status as OrderStatus] ??
                        entry.status}
                    </p>

                    {entry.note && (
                      <p className="text-xs text-muted-foreground">
                        {entry.note}
                      </p>
                    )}

                    <p className="text-[11px] text-muted-foreground">
                      {new Date(entry.created_at).toLocaleString("id-ID", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <Clock className="size-4" />
            Halaman ini diperbarui otomatis setiap beberapa detik.
          </span>

          <Link
            href="/order"
            className="font-medium text-primary underline underline-offset-4"
          >
            Kembali ke Menu
          </Link>
        </div>
      </div>
    </main>
  )
}
