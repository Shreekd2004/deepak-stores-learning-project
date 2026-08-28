const API_BASE_URL = 'http://localhost:8000/api/v1'

type RequestOptions = RequestInit & {
  token?: string
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {},
): Promise<T> {
  const { token, ...fetchOptions } = options

  const headers = new Headers(options.headers)

  if (!(fetchOptions.body instanceof FormData)) {
  headers.set('Content-Type', 'application/json')
}

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  })

  if (!response.ok) {
    let message = 'Something went wrong'

    try {
      const data = await response.json()

      if (typeof data.detail === 'string') {
        message = data.detail
      }
    } catch {
      // Response did not contain JSON.
    }

    throw new Error(message)
  }

  return response.json() as Promise<T>
}