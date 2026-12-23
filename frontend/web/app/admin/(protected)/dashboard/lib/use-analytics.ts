import { useQuery } from "@tanstack/react-query"
import { API_URL } from "@/lib/api"
import type { Analytics, AnalyticsRange } from "./types"

export async function fetchAnalytics(
  range: AnalyticsRange
): Promise<Analytics> {
  const response = await fetch(
    `${API_URL}/api/analytics?range=${range}`,
    {
      credentials: "include",
    }
  )

  if (response.status === 401) {
    throw new Error("Your session expired. Please sign in again.")
  }

  if (!response.ok) {
    throw new Error("Failed to load analytics")
  }

  return response.json()
}

export function useAnalytics(range: AnalyticsRange) {
  return useQuery<Analytics>({
    queryKey: ["analytics", range],
    queryFn: () => fetchAnalytics(range),
    staleTime: 30_000,
    refetchInterval: 60_000,
    refetchOnWindowFocus: true,
    retry: 1,
  })
}
