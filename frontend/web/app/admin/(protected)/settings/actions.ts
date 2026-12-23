"use server"

import { revalidatePath } from "next/cache"
import { clearSiteBrandCache } from "@/lib/brand.server"

/**
 * Called right after the admin saves a new logo/theme so the next render
 * picks it up instead of waiting for the server cache to expire.
 */
export async function refreshSiteBrand() {
  clearSiteBrandCache()
  revalidatePath("/", "layout")
}
