import { ENV } from '@/conf'

// Adds `X-Client-Type: web` to every request sent to the CRM backend.
// Imported once, first, in main.tsx so it is in place before any API call.
// Other origins are left alone: a custom header triggers a CORS preflight
// that they may reject.
const API_ORIGIN = new URL(
  ENV.VITE_BACKEND_BASE_URL,
  window.location.href
).origin

const originalFetch = window.fetch.bind(window)

function isApiRequest(input: RequestInfo | URL): boolean {
  const url = input instanceof Request ? input.url : String(input)
  try {
    return new URL(url, window.location.href).origin === API_ORIGIN
  } catch {
    return false
  }
}

window.fetch = (input, init) => {
  if (!isApiRequest(input)) return originalFetch(input, init)

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined)
  )
  headers.set('X-Client-Type', 'web')

  return originalFetch(input, { ...init, headers })
}
