"use client"

import { createContext, useContext } from "react"

const SiteLogoContext = createContext<string | null>(null)

/**
 * Makes the logo uploaded by the admin available to client components
 * (admin sidebar, topbar and the customer ordering page).
 */
export function SiteLogoProvider({
  logo,
  children,
}: {
  logo: string | null
  children: React.ReactNode
}) {
  return (
    <SiteLogoContext.Provider value={logo}>
      {children}
    </SiteLogoContext.Provider>
  )
}

export function useSiteLogo() {
  return useContext(SiteLogoContext)
}
