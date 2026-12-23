"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import axios from "axios"
import { ImageUpIcon, Loader2Icon, Trash2Icon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { API_URL } from "@/lib/api"
import { useSiteLogo } from "@/lib/logo"
import { refreshSiteBrand } from "../actions"

const MAX_UPLOAD_BYTES = 4 * 1024 * 1024
const MAX_DIMENSION = 512
/** Keeps the stored data URL small enough for the settings row. */
const MAX_DATA_URL_LENGTH = 900_000

const ACCEPTED_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]

async function toDataUrl(file: File) {
  const bitmap = await createImageBitmap(file)

  const scale = Math.min(
    1,
    MAX_DIMENSION / Math.max(bitmap.width, bitmap.height)
  )

  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement("canvas")

  canvas.width = width
  canvas.height = height

  const context = canvas.getContext("2d")

  if (!context) {
    bitmap.close()
    throw new Error("canvas_unavailable")
  }

  context.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  const png = canvas.toDataURL("image/png")

  const result =
    png.length > MAX_DATA_URL_LENGTH
      ? canvas.toDataURL("image/jpeg", 0.9)
      : png

  if (result.length > MAX_DATA_URL_LENGTH) {
    throw new Error("image_too_large")
  }

  return result
}

function LogoUploader() {
  const router = useRouter()
  const savedLogo = useSiteLogo()
  const inputRef = useRef<HTMLInputElement>(null)

  const [preview, setPreview] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  // Drop the optimistic preview once the server sends the saved logo.
  useEffect(() => {
    setPreview(null)
  }, [savedLogo])

  const logo = preview ?? savedLogo

  async function handleFile(file: File | undefined) {
    if (!file || saving) return

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError("Use a PNG, JPG, WebP or GIF image.")
      return
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setError("The image is too large. Pick a file under 4 MB.")
      return
    }

    setError("")
    setSaving(true)

    try {
      const dataUrl = await toDataUrl(file)

      setPreview(dataUrl)

      await axios.put(
        `${API_URL}/api/settings/logo`,
        { logo: dataUrl },
        { withCredentials: true }
      )

      await refreshSiteBrand()
      router.refresh()
    } catch (error) {
      setPreview(null)
      setError(
        error instanceof Error && error.message === "image_too_large"
          ? "The image is still too large after resizing. Please pick a smaller image."
          : "Could not save the logo. Please try again."
      )
    } finally {
      setSaving(false)

      if (inputRef.current) {
        inputRef.current.value = ""
      }
    }
  }

  async function handleRemove() {
    if (!logo || saving) return

    setError("")
    setSaving(true)
    setPreview(null)

    try {
      await axios.delete(`${API_URL}/api/settings/logo`, {
        withCredentials: true,
      })

      await refreshSiteBrand()
      router.refresh()
    } catch {
      setError("Could not remove the logo. Please try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Logo</h1>

        <p className="text-muted-foreground">
          Upload your shop logo. It replaces the default Oorder wordmark on the
          ordering page and in the admin dashboard.
        </p>
      </div>

      <div className="rounded-2xl border bg-background p-6 shadow-sm">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="flex size-32 shrink-0 items-center justify-center overflow-hidden rounded-2xl border bg-accent p-3">
            {logo ? (
              <img
                src={logo}
                alt="Current logo"
                className="h-full w-full object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-1 text-center text-xs text-muted-foreground">
                <ImageUpIcon className="size-6" />
                No logo yet
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1 space-y-3">
            <input
              ref={inputRef}
              type="file"
              accept={ACCEPTED_TYPES.join(",")}
              className="hidden"
              onChange={(event) => handleFile(event.target.files?.[0])}
            />

            <div className="flex flex-wrap gap-2">
              <Button
                className="h-11 rounded-xl"
                disabled={saving}
                onClick={() => inputRef.current?.click()}
              >
                {saving ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <ImageUpIcon className="size-4" />
                )}

                {logo ? "Change logo" : "Upload logo"}
              </Button>

              <Button
                className="h-11 rounded-xl"
                variant="outline"
                disabled={saving || !logo}
                onClick={handleRemove}
              >
                <Trash2Icon className="size-4" />
                Remove
              </Button>
            </div>

            <p className="text-xs text-muted-foreground">
              PNG, JPG, WebP or GIF up to 4 MB. Large images are resized to
              512&times;512 automatically.
            </p>

            {error && (
              <p className="text-xs font-medium text-destructive">{error}</p>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default LogoUploader
