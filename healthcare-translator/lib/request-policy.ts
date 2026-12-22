import { createHash, timingSafeEqual } from "node:crypto"

export type LiveConfig = {
  enabled: boolean
  appUrl?: string
  accessCode?: string
  apiKey?: string
  model?: string
}

const MIN_CODE_LENGTH = 16
const MAX_CODE_LENGTH = 256

function exactOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.username || url.password || url.pathname !== "/" || url.search || url.hash) return null
    if (url.protocol !== "https:" && !(url.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) return null
    return url.origin
  } catch {
    return null
  }
}

export function liveConfigured(config: LiveConfig): boolean {
  return config.enabled && !!exactOrigin(config.appUrl) &&
    typeof config.accessCode === "string" && config.accessCode.length >= MIN_CODE_LENGTH &&
    config.accessCode.length <= MAX_CODE_LENGTH && !!config.apiKey?.trim()
}

function codeMatches(provided: unknown, expected: string): boolean {
  if (typeof provided !== "string" || provided.length > MAX_CODE_LENGTH) return false
  const hash = (v: string) => createHash("sha256").update(v, "utf8").digest()
  return timingSafeEqual(hash(provided), hash(expected))
}

type Bucket = { start: number; count: number }
export function createRequestPolicy(now = Date.now) {
  const attempts: Bucket = { start: 0, count: 0 }
  const requests: Bucket = { start: 0, count: 0 }

  function take(bucket: Bucket, limit: number) {
    const time = now()
    if (time - bucket.start >= 60_000 || time < bucket.start) {
      bucket.start = time
      bucket.count = 0
    }
    if (bucket.count >= limit) return false
    bucket.count++
    return true
  }

  return (config: LiveConfig, origin: string | null, code: unknown): string | null => {
    if (!liveConfigured(config)) return "Live demo is not enabled."
    // Only the explicitly configured origin; no auto-added deployment hosts.
    // Origin is an additional browser safeguard, not authentication.
    if (!origin || exactOrigin(origin) !== origin || origin !== exactOrigin(config.appUrl))
      return "Request origin is not allowed."
    if (!take(attempts, 40)) return "Demo request limit reached. Please wait a minute."
    if (!codeMatches(code, config.accessCode!)) return "Access denied. Check the demo access code."
    if (!take(requests, 15)) return "Demo request limit reached. Please wait a minute."
    return null
  }
}

export const authorize = createRequestPolicy()
