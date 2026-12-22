import "server-only"
import { headers } from "next/headers"
import { type LiveConfig, authorize, liveConfigured } from "./request-policy"

function config(): LiveConfig {
  return {
    enabled: process.env.ENABLE_EXTERNAL_AI === "true",
    appUrl: process.env.APP_URL,
    accessCode: process.env.DEMO_ACCESS_CODE,
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL,
  }
}

// No secret values are passed to client components.
export function isLiveEnabled(): boolean {
  return liveConfigured(config())
}

export async function getLiveContext(code: unknown) {
  const current = config()
  const origin = (await headers()).get("origin")
  return { config: current, error: authorize(current, origin, code) }
}
