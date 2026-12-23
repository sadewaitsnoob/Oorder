"use client"

import { cn } from "@/lib/utils"
import { useSiteLogo } from "@/lib/logo"

interface SiteLogoProps {
  /** Shown when the admin has not uploaded a logo yet. */
  fallback?: React.ReactNode
  className?: string
}

/**
 * Renders the shop logo uploaded in admin settings, or the built-in
 * wordmark when there is none.
 */
function SiteLogo({ fallback, className }: SiteLogoProps) {
  const logo = useSiteLogo()

  if (!logo) {
    return <>{fallback ?? null}</>
  }

  return (
    // Data URLs are already sized by the uploader, so next/image adds nothing.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={logo}
      alt="Shop logo"
      className={cn("w-auto max-w-full object-contain", className)}
    />
  )
}

export default SiteLogo
