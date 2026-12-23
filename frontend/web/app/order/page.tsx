"use client"

import { Suspense, useCallback, useEffect, useState, type FormEvent } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"

import SiteLogo from "@/components/brand/SiteLogo"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { apiRequest, ApiError } from "@/lib/api"
import type {
  CartData,
  GuestSession,
  MenuItem,
} from "@/lib/order-types"

import Cart from "./components/Cart"
import FoodCard from "./components/FoodCard"

function OrderPageInner() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const queryClient = useQueryClient()

  const qrFromUrl = (searchParams.get("qr") ?? "").trim()

  const [qrInput, setQrInput] = useState("")
  const [qrInputError, setQrInputError] = useState("")
  const [guest, setGuest] = useState<{ token: string } | null>(null)
  const [sessionLoading, setSessionLoading] = useState(false)
  const [sessionError, setSessionError] = useState("")
  const [sessionAttempt, setSessionAttempt] = useState(0)
  const [addingId, setAddingId] = useState<number | null>(null)
  const [addError, setAddError] = useState("")
  const [lastTracking, setLastTracking] = useState<string | null>(null)

  useEffect(() => {
    setLastTracking(window.localStorage.getItem("oorder-last-tracking"))
  }, [])

  useEffect(() => {
    let cancelled = false

    if (!qrFromUrl) {
      setGuest(null)
      setSessionLoading(false)
      setSessionError("")
      return
    }

    window.localStorage.setItem("oorder-last-qr", qrFromUrl)
    const storageKey = `oorder-guest:${qrFromUrl}`

    async function initSession() {
      setSessionLoading(true)
      setSessionError("")
      setGuest(null)

      const savedToken = window.localStorage.getItem(storageKey)
      if (savedToken) {
        try {
          await apiRequest<CartData>("/api/cart", { token: savedToken })
          if (!cancelled) setGuest({ token: savedToken })
          return
        } catch (error) {
          if (
            !(error instanceof ApiError) ||
            (error.status !== 401 && error.code !== "CART_CLOSED")
          ) {
            throw error
          }
          window.localStorage.removeItem(storageKey)
        }
      }

      try {
        const session = await apiRequest<GuestSession>("/api/guest/session", {
          method: "POST",
          body: JSON.stringify({ qrToken: qrFromUrl }),
        })
        window.localStorage.setItem(storageKey, session.guestToken)
        if (!cancelled) setGuest({ token: session.guestToken })
      } catch (error) {
        if (!cancelled) {
          setSessionError(
            error instanceof Error
              ? error.message
              : "Gagal memulai sesi meja."
          )
        }
      }
    }

    initSession()
      .catch((error: unknown) => {
        if (!cancelled) {
          setSessionError(
            error instanceof Error ? error.message : "Gagal terhubung ke server."
          )
        }
      })
      .finally(() => {
        if (!cancelled) setSessionLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [qrFromUrl, sessionAttempt])

  const token = guest?.token

  const menuQuery = useQuery({
    queryKey: ["public-menu"],
    queryFn: () =>
      apiRequest<{ items: MenuItem[] }>("/api/menu?page=1&limit=100"),
    staleTime: 60_000,
  })

  const cartQuery = useQuery({
    queryKey: ["cart", token],
    queryFn: () => apiRequest<CartData>("/api/cart", { token }),
    enabled: Boolean(token),
    retry: false,
  })

  const recreateSession = useCallback(() => {
    if (qrFromUrl) {
      window.localStorage.removeItem(`oorder-guest:${qrFromUrl}`)
    }
    setGuest(null)
    setSessionAttempt((attempt) => attempt + 1)
  }, [qrFromUrl])

  useEffect(() => {
    const error = cartQuery.error
    if (
      token &&
      error instanceof ApiError &&
      (error.status === 401 || error.code === "CART_CLOSED")
    ) {
      recreateSession()
    }
  }, [cartQuery.error, token, recreateSession])

  async function handleAdd(menuId: number) {
    if (!token || addingId !== null) return
    setAddError("")
    setAddingId(menuId)
    try {
      await apiRequest("/api/cart/items", {
        method: "POST",
        token,
        body: JSON.stringify({ menuId, quantity: 1 }),
      })
      await queryClient.invalidateQueries({ queryKey: ["cart", token] })
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        recreateSession()
      }
      setAddError(
        error instanceof Error ? error.message : "Gagal menambah item ke keranjang."
      )
    } finally {
      setAddingId(null)
    }
  }

  const updateCartItem = useCallback(
    async (itemId: number, quantity: number) => {
      if (!token) return
      await apiRequest(`/api/cart/items/${itemId}`, {
        method: "PATCH",
        token,
        body: JSON.stringify({ quantity }),
      })
      await queryClient.invalidateQueries({ queryKey: ["cart", token] })
    },
    [token, queryClient]
  )

  const removeCartItem = useCallback(
    async (itemId: number) => {
      if (!token) return
      await apiRequest(`/api/cart/items/${itemId}`, {
        method: "DELETE",
        token,
      })
      await queryClient.invalidateQueries({ queryKey: ["cart", token] })
    },
    [token, queryClient]
  )

  function handleQrSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = qrInput.trim()

    if (trimmed.length < 16) {
      setQrInputError("Token QR meja minimal 16 karakter.")
      return
    }

    setQrInputError("")
    if (trimmed === qrFromUrl) {
      setSessionAttempt((attempt) => attempt + 1)
    } else {
      router.replace(`/order?qr=${encodeURIComponent(trimmed)}`)
    }
  }

  const menuItems = menuQuery.data?.items ?? []

  return (
    <main className="min-h-screen w-full overflow-auto bg-accent">
      <header className="flex h-20 w-full items-center justify-center px-4">
        <SiteLogo
          className="h-12 max-w-[200px]"
          fallback={
            <h1 className="text-4xl font-bold">
              <span className="text-primary">O</span>order
            </h1>
          }
        />
      </header>

      {!qrFromUrl ? (
        <section className="mx-auto flex w-full max-w-md flex-col items-center px-4 pb-16 pt-10">
          <div className="w-full space-y-4 rounded-2xl border bg-background p-6 shadow-sm">
            <div className="space-y-1 text-center">
              <h2 className="text-xl font-semibold">Selamat datang di Oorder</h2>
              <p className="text-sm text-muted-foreground">
                Scan QR code di meja, atau tempel token meja untuk mulai memesan.
              </p>
            </div>

            <form onSubmit={handleQrSubmit} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="qr-token">Token QR Meja</Label>
                <Input
                  id="qr-token"
                  value={qrInput}
                  onChange={(event) => setQrInput(event.target.value)}
                  placeholder="Contoh: MEJA-A1-DEMO-TOKEN-2026"
                  autoComplete="off"
                />
                {qrInputError && (
                  <p className="text-xs font-medium text-destructive">{qrInputError}</p>
                )}
              </div>

              <Button type="submit" className="h-11 w-full">
                Mulai Pesan
              </Button>
            </form>

            {lastTracking && (
              <p className="text-center text-xs text-muted-foreground">
                <a
                  className="font-medium text-primary underline underline-offset-4"
                  href={`/order/${lastTracking}`}
                >
                  Lacak pesanan terakhir
                </a>
              </p>
            )}
          </div>
        </section>
      ) : (
        <section className="flex w-full justify-center px-4 pb-4">
          <div className="w-full space-y-4 md:max-w-152">
            {lastTracking && (
              <p className="text-center text-xs text-muted-foreground">
                <a
                  className="underline underline-offset-4 hover:text-foreground"
                  href={`/order/${lastTracking}`}
                >
                  Lacak pesanan terakhir
                </a>
              </p>
            )}

            {sessionLoading && (
              <div className="space-y-3">
                {Array.from({ length: 3 }, (_, index) => (
                  <div
                    key={index}
                    className="h-32 w-full animate-pulse rounded-xl bg-white/70"
                  />
                ))}
              </div>
            )}

            {!sessionLoading && sessionError && (
              <div className="space-y-4 rounded-2xl border bg-background p-6 text-center shadow-sm">
                <div className="space-y-1">
                  <h2 className="font-semibold">Sesi meja belum bisa dimulai</h2>
                  <p className="text-sm text-muted-foreground">{sessionError}</p>
                </div>

                <form onSubmit={handleQrSubmit} className="space-y-3 text-left">
                  <div className="space-y-1">
                    <Label htmlFor="qr-token-retry">Token QR Meja</Label>
                    <Input
                      id="qr-token-retry"
                      value={qrInput}
                      onChange={(event) => setQrInput(event.target.value)}
                      placeholder="Tempel token QR meja di sini"
                      autoComplete="off"
                    />
                    {qrInputError && (
                      <p className="text-xs font-medium text-destructive">
                        {qrInputError}
                      </p>
                    )}
                  </div>
                  <Button type="submit" className="h-11 w-full">
                    Coba Lagi
                  </Button>
                </form>
              </div>
            )}

            {!sessionLoading && !sessionError && token && (
              <>
                {menuQuery.isLoading && (
                  <div className="space-y-3">
                    {Array.from({ length: 4 }, (_, index) => (
                      <div
                        key={index}
                        className="h-32 w-full animate-pulse rounded-xl bg-white/70"
                      />
                    ))}
                  </div>
                )}

                {menuQuery.isError && (
                  <div className="rounded-2xl border bg-background p-6 text-center shadow-sm">
                    <p className="text-sm font-medium">Menu gagal dimuat.</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {menuQuery.error instanceof Error
                        ? menuQuery.error.message
                        : "Periksa koneksi ke server Oorder."}
                    </p>
                    <Button
                      className="mt-4"
                      variant="outline"
                      onClick={() => menuQuery.refetch()}
                    >
                      Coba Lagi
                    </Button>
                  </div>
                )}

                {!menuQuery.isLoading && !menuQuery.isError && menuItems.length === 0 && (
                  <div className="rounded-2xl border bg-background p-6 text-center text-sm text-muted-foreground shadow-sm">
                    Belum ada menu yang tersedia.
                  </div>
                )}

                {addError && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-2 text-sm text-destructive">
                    {addError}
                  </div>
                )}

                {menuItems.map((item) => (
                  <FoodCard
                    key={item.id}
                    item={item}
                    onAdd={handleAdd}
                    adding={addingId === item.id}
                  />
                ))}

                {cartQuery.isError &&
                  !(
                    cartQuery.error instanceof ApiError &&
                    (cartQuery.error.status === 401 ||
                      cartQuery.error.code === "CART_CLOSED")
                  ) && (
                    <p className="text-center text-xs text-destructive">
                      Keranjang gagal dimuat:{" "}
                      {cartQuery.error instanceof Error
                        ? cartQuery.error.message
                        : "coba lagi."}
                    </p>
                  )}

                <div className="h-24" />

                <Cart
                  token={token}
                  cart={cartQuery.data}
                  onUpdate={updateCartItem}
                  onRemove={removeCartItem}
                  onSessionExpired={recreateSession}
                />
              </>
            )}
          </div>
        </section>
      )}
    </main>
  )
}

export default function OrderPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-accent">
          <p className="text-sm text-muted-foreground">Memuat Oorder...</p>
        </main>
      }
    >
      <OrderPageInner />
    </Suspense>
  )
}
