const API_ROOT = (
  import.meta.env.VITE_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '')

export const API_BASE_URL = `${API_ROOT}/api/v1`

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function errorMessage(payload: unknown): string | null {
  if (!payload || typeof payload !== 'object' || !('detail' in payload)) {
    return null
  }

  const detail = payload.detail
  if (typeof detail === 'string') {
    return detail
  }

  if (!Array.isArray(detail)) {
    return null
  }

  const messages = detail.flatMap((item) => {
    if (!item || typeof item !== 'object' || !('msg' in item)) {
      return []
    }

    return typeof item.msg === 'string' ? [item.msg] : []
  })

  return messages.length > 0 ? messages.join('; ') : null
}

type RequestOptions = RequestInit & {
  token?: string
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, ...fetchOptions } = options

  const headers = new Headers(options.headers)

  const hasFormDataBody = fetchOptions.body instanceof FormData

  if (
    !hasFormDataBody &&
    fetchOptions.body !== undefined &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json')
  }

  if (!headers.has('Accept')) {
    headers.set('Accept', 'application/json')
  }

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  })

  if (!response.ok) {
    let message = `Request failed (${response.status}).`

    try {
      const data: unknown = await response.json()
      message = errorMessage(data) ?? message
    } catch {
      // Response did not contain JSON.
    }

    throw new ApiError(message, response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  if (!text) {
    return undefined as T
  }

  return JSON.parse(text) as T
}
