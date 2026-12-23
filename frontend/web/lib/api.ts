export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001"

export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

type RequestOptions = RequestInit & {
  /** Bearer token for guest/customer endpoints. */
  token?: string | null
  /** Return the JSON payload as-is instead of unwrapping { success, data }. */
  raw?: boolean
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { token, raw, headers: inputHeaders, ...init } = options
  const headers = new Headers(inputHeaders)

  if (
    init.body &&
    !(init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json")
  }

  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
  })

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  let payload: unknown = null

  try {
    payload = text ? JSON.parse(text) : null
  } catch {
    payload = null
  }

  if (!response.ok) {
    const errorPayload = payload as
      | {
          error?: { code?: string; message?: string }
          message?: string
        }
      | null
    const message =
      errorPayload?.error?.message ??
      errorPayload?.message ??
      `Request failed (${response.status})`
    throw new ApiError(message, response.status, errorPayload?.error?.code)
  }

  if (raw) {
    return payload as T
  }

  if (
    payload &&
    typeof payload === "object" &&
    "success" in payload &&
    (payload as { success?: boolean }).success === true &&
    "data" in payload
  ) {
    return (payload as { data: T }).data
  }

  return payload as T
}
