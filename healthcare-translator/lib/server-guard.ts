// This module is imported only by server actions. No secrets enter client code.
import { createHash, timingSafeEqual } from "node:crypto"
import { headers } from "next/headers"

type Service = "translation" | "speech"
type Bucket = { started: number; count: number }

const windowMs = 60_000
const buckets: Record<"attempts" | Service, Bucket> = {
  attempts: { started: 0, count: 0 },
  translation: { started: 0, count: 0 },
  speech: { started: 0, count: 0 },
}

// A bounded, per-process safeguard. This is not a distributed rate limiter.
function take(bucket: Bucket, limit: number): boolean {
  const now = Date.now()
  if (now - bucket.started >= windowMs) {
    bucket.started = now
    bucket.count = 0
  }
  if (bucket.count >= limit) return false
  bucket.count += 1
  return true
}

function normalizedOrigin(value: string | undefined): string | null {
  if (!value) return null
  try {
    const url = new URL(value)
    if (url.protocol !== "https:" && url.protocol !== "http:") return null
    return url.origin
  } catch {
    return null
  }
}

function allowedOrigins(): Set<string> {
  const allowed = new Set<string>()
  const configured = [
    process.env.APP_URL,
    process.env.NEXT_PUBLIC_APP_URL,
    process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : undefined,
    process.env.VERCEL_PROJECT_PRODUCTION_URL ? "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL : undefined,
  ]
  if (process.env.NODE_ENV === "development") {
    configured.push("http://localhost:3000", "http://127.0.0.1:3000")
  }
  for (const entry of configured) {
    const origin = normalizedOrigin(entry)
    if (origin) allowed.add(origin)
  }
  return allowed
}

function codeMatches(provided: unknown, expected: string): boolean {
  if (typeof provided !== "string" || provided.length > 256) return false
  const hash = (value: string) => createHash("sha256").update(value, "utf8").digest()
  return timingSafeEqual(hash(provided), hash(expected))
}

export async function authorizeDemoRequest(service: Service, providedCode: unknown): Promise<string | null> {
  // Fail closed by default; the owner must enable live external calls.
  const expectedCode = process.env.DEMO_ACCESS_CODE
  if (process.env.ENABLE_EXTERNAL_AI !== "true" || !expectedCode || expectedCode.length < 16 || expectedCode.length > 256) {
    return "Live demo is not enabled. Ask the project owner for access."
  }

  // Accept only exact configured origins; no host suffix wildcards or missing origin.
  const incoming = await headers()
  const origin = normalizedOrigin(incoming.get("origin") ?? undefined)
  if (!origin || !allowedOrigins().has(origin)) return "Request origin is not allowed."

  if (!take(buckets.attempts, 40)) return "Demo request limit reached. Please wait a minute."
  if (!codeMatches(providedCode, expectedCode)) return "Access denied. Check the demo access code."
  if (!take(buckets[service], service === "translation" ? 15 : 5)) {
    return "Demo request limit reached. Please wait a minute."
  }
  return null
}
