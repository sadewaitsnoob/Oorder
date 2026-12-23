"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, Minus, Plus, Trash2 } from "lucide-react"

import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiRequest, ApiError } from "@/lib/api"
import { formatRupiah } from "@/lib/formarter"
import type {
  CartData,
  CheckoutResult,
  PaymentMethod,
} from "@/lib/order-types"

interface CartProps {
  token: string
  cart: CartData | undefined
  onUpdate: (itemId: number, quantity: number) => Promise<void>
  onRemove: (itemId: number) => Promise<void>
  onSessionExpired?: () => void
}

function newIdempotencyKey() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random()
    .toString(16)
    .slice(2)}`
}

function Cart({ token, cart, onUpdate, onRemove, onSessionExpired }: CartProps) {
  const router = useRouter()
  const items = cart?.items ?? []
  const subtotal = Number(cart?.subtotal ?? 0)

  const [customerName, setCustomerName] = useState("")
  const [notes, setNotes] = useState("")
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash")
  const [submitting, setSubmitting] = useState(false)
  const [pendingItemId, setPendingItemId] = useState<number | null>(null)
  const [error, setError] = useState("")

  const idempotencyKeyRef = useRef<string>(newIdempotencyKey())
  const signature = items.map((item) => `${item.menu_id}:${item.quantity}`).join("|")

  useEffect(() => {
    // A changed cart is a new checkout attempt and needs a fresh key.
    idempotencyKeyRef.current = newIdempotencyKey()
  }, [signature])

  async function changeQuantity(itemId: number, quantity: number) {
    if (pendingItemId !== null) return
    setError("")
    setPendingItemId(itemId)
    try {
      if (quantity <= 0) {
        await onRemove(itemId)
      } else {
        await onUpdate(itemId, quantity)
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.()
      }
      setError(err instanceof Error ? err.message : "Gagal memperbarui keranjang")
    } finally {
      setPendingItemId(null)
    }
  }

  async function removeItem(itemId: number) {
    if (pendingItemId !== null) return
    setError("")
    setPendingItemId(itemId)
    try {
      await onRemove(itemId)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.()
      }
      setError(err instanceof Error ? err.message : "Gagal menghapus item")
    } finally {
      setPendingItemId(null)
    }
  }

  async function handleCheckout() {
    if (submitting || items.length === 0) return
    setSubmitting(true)
    setError("")

    try {
      const result = await apiRequest<CheckoutResult>("/api/checkout", {
        method: "POST",
        token,
        body: JSON.stringify({
          customerName: customerName.trim() || undefined,
          notes: notes.trim() || undefined,
          paymentMethod,
          idempotencyKey: idempotencyKeyRef.current,
        }),
      })

      window.localStorage.setItem("oorder-last-tracking", result.trackingToken)
      router.push(`/order/${result.trackingToken}`)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onSessionExpired?.()
      }
      setError(err instanceof Error ? err.message : "Checkout gagal")
    } finally {
      setSubmitting(false)
    }
  }

  const totalItems = items.reduce((total, item) => total + item.quantity, 0)

  if (totalItems === 0) return null

  return (
    <Drawer>
      <DrawerTrigger className="fixed bottom-4 left-1/2 z-30 flex h-14 w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 items-center justify-between rounded-2xl bg-primary px-5 text-primary-foreground shadow-lg transition-all hover:bg-primary/90 active:scale-[0.98]">
        <div className="text-left">
          <p className="text-xs text-white/70">Your cart</p>
          <p className="text-sm font-semibold">
            {totalItems} {totalItems === 1 ? "item" : "items"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-semibold">{formatRupiah(subtotal, false)}</span>
          <ChevronRight className="size-4 text-white/70" />
        </div>
      </DrawerTrigger>

      <DrawerContent>
        <div className="mx-auto w-full max-w-lg space-y-4 pb-6">
          <DrawerHeader>
            <DrawerTitle className="text-left font-semibold">Your Cart</DrawerTitle>
            <DrawerDescription className="text-left">
              Periksa pesanan lalu lanjutkan checkout.
            </DrawerDescription>
          </DrawerHeader>

          <div className="max-h-[32vh] space-y-2 overflow-y-auto px-4">
            {items.map((item) => {
              const busy = pendingItemId === item.id
              return (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border p-3"
                >
                  {item.image_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="size-14 shrink-0 rounded-lg object-cover"
                    />
                  ) : (
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-lg bg-muted text-sm font-bold text-muted-foreground">
                      {item.name.slice(0, 1).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatRupiah(Number(item.price), false)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="size-7"
                      disabled={busy}
                      onClick={() => changeQuantity(item.id, item.quantity - 1)}
                      aria-label={`Kurangi ${item.name}`}
                    >
                      <Minus className="size-3" />
                    </Button>

                    <span className="w-5 text-center text-sm font-medium">
                      {item.quantity}
                    </span>

                    <Button
                      variant="outline"
                      size="icon"
                      className="size-7"
                      disabled={busy || item.quantity >= 99}
                      onClick={() => changeQuantity(item.id, item.quantity + 1)}
                      aria-label={`Tambah ${item.name}`}
                    >
                      <Plus className="size-3" />
                    </Button>

                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-destructive"
                      disabled={busy}
                      onClick={() => removeItem(item.id)}
                      aria-label={`Hapus ${item.name}`}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>

          <div className="space-y-3 border-t px-4 pt-4">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="customer-name" className="text-xs">
                  Nama (opsional)
                </Label>
                <Input
                  id="customer-name"
                  value={customerName}
                  maxLength={120}
                  placeholder="Nama pemesan"
                  onChange={(event) => setCustomerName(event.target.value)}
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="customer-notes" className="text-xs">
                  Catatan (opsional)
                </Label>
                <Input
                  id="customer-notes"
                  value={notes}
                  maxLength={1000}
                  placeholder="Contoh: tidak pedas"
                  onChange={(event) => setNotes(event.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium">Metode pembayaran</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cash")}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    paymentMethod === "cash"
                      ? "border-primary bg-primary/10 text-foreground"
                      : "bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span className="block font-semibold">Bayar di Kasir</span>
                  Tunai saat pesanan diambil
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentMethod("transfer")}
                  className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                    paymentMethod === "transfer"
                      ? "border-primary bg-primary/10 text-foreground"
                      : "bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  <span className="block font-semibold">Transfer Bank</span>
                  Unggah bukti setelah checkout
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-sm text-muted-foreground">Total</span>
              <span className="text-lg font-bold">
                {formatRupiah(subtotal, false)}
              </span>
            </div>

            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}

            <Button
              className="h-12 w-full bg-primary hover:bg-primary/90"
              disabled={submitting || items.length === 0}
              onClick={handleCheckout}
            >
              {submitting ? "Membuat pesanan..." : "Buat Pesanan"}
            </Button>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  )
}

export default Cart
