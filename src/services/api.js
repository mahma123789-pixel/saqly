const API_BASE_URL = import.meta.env.VITE_API_BASE_URL

/**
 * Small fetch wrapper for the real Swaply backend.
 * Set VITE_API_BASE_URL in your local .env after the backend team shares
 * the API base URL and authentication contract.
 */
export async function apiRequest(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('VITE_API_BASE_URL is not configured yet.')
  }

  const headers = new Headers(options.headers || {})
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE_URL.replace(/\/$/, '')}${path}`, {
    ...options,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json()
    : await response.text()

  if (!response.ok) {
    throw new Error(data?.message || data?.title || `Request failed (${response.status})`)
  }

  return data
}
