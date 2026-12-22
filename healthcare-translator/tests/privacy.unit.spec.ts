import { test, expect } from "@playwright/test"
import { randomBytes } from "node:crypto"
import { DEMO_LANGUAGES, redactDemoText, validateDemoText, isDemoLanguage } from "../lib/demo-text"
import { EXAMPLES } from "../lib/fixtures"
import { createRequestPolicy, liveConfigured, type LiveConfig } from "../lib/request-policy"
import { translateWithProvider } from "../lib/translation-service"

function config(): LiveConfig {
  return { enabled: true, appUrl: "https://example.invalid", accessCode: randomBytes(24).toString("hex"),
    apiKey: "synthetic-test-only-not-a-provider-key" }
}

test("fixtures cover every language without an API", () => {
  for (const fixture of EXAMPLES) {
    expect(Object.keys(fixture.text).sort()).toEqual(Object.keys(DEMO_LANGUAGES).sort())
    expect(Object.values(fixture.text).every(Boolean)).toBe(true)
  }
})

test("bounded text validation and language allowlist", () => {
  expect(validateDemoText(null)).toBeNull()
  expect(validateDemoText(" ")).toBeNull()
  expect(validateDemoText("a".repeat(1001))).toBeNull()
  expect(validateDemoText("  fictional  ")).toBe("fictional")
  expect(isDemoLanguage("en-US")).toBe(true)
  expect(isDemoLanguage("constructor")).toBe(false)
  expect(isDemoLanguage("unknown")).toBe(false)
})

test("pattern masking recognizes synthetic identifiers", () => {
  const text = "Fictional email sample@example.invalid, phone 202-555-0101, MRN DEMO1234, SSN 000-00-0000."
  expect(redactDemoText(text)).toBe("Fictional email [EMAIL REMOVED], phone [PHONE REMOVED], [ID REMOVED], SSN [SSN REMOVED].")
})

test("live configuration fails closed for missing secrets or unsafe origins", () => {
  const c = config()
  for (const change of [{ enabled: false }, { accessCode: "" }, { accessCode: "short" }, { apiKey: "" },
    { appUrl: "" }, { appUrl: "http://example.invalid" }, { appUrl: "https://example.invalid/path" }]) {
    expect(liveConfigured({ ...c, ...change })).toBe(false)
  }
  expect(liveConfigured({ ...c, appUrl: "http://127.0.0.1:3101" })).toBe(true)
  expect(liveConfigured(c)).toBe(true)
})

test("authorization rejects missing origin, lookalikes, and bad access codes", () => {
  const c = config(), authorize = createRequestPolicy()
  for (const origin of [null, "https://example.invalid.attacker.invalid", "https://example.invalid/path", "https://example.invalid:444"]) {
    expect(authorize(c, origin, c.accessCode)).toBe("Request origin is not allowed.")
  }
  expect(authorize(c, c.appUrl!, "incorrect-code")).toBe("Access denied. Check the demo access code.")
  expect(authorize(c, c.appUrl!, c.accessCode)).toBeNull()
})

test("authorization quotas bound both attempts and provider requests and reset", () => {
  const c = config()
  let now = 100_000
  const authorize = createRequestPolicy(() => now)
  for (let i=0;i<40;i++) expect(authorize(c,c.appUrl!,"incorrect")).toContain("Access denied")
  expect(authorize(c,c.appUrl!,c.accessCode)).toContain("limit reached")
  now += 60_000
  for (let i=0;i<15;i++) expect(authorize(c,c.appUrl!,c.accessCode)).toBeNull()
  expect(authorize(c,c.appUrl!,c.accessCode)).toContain("limit reached")
  now += 60_000
  expect(authorize(c,c.appUrl!,c.accessCode)).toBeNull()
})

test("denied or invalid requests never call the provider", async () => {
  let calls=0
  const mockFetch = (async () => { calls++; throw new Error("Unexpected call") }) as typeof fetch
  const c = config()
  for (const [context,text,source,target] of [
    [{config:c,error:"Access denied"}, "fictional", "en-US", "es-ES"],
    [{config:c,error:null}, "x".repeat(1001), "en-US", "es-ES"],
    [{config:c,error:null}, "fictional", "en-US", "en-US"],
    [{config:c,error:null}, "fictional", "invalid", "es-ES"],
  ] as const) {
    expect((await translateWithProvider(context,text,source,target,mockFetch)).ok).toBe(false)
  }
  expect(calls).toBe(0)
})

test("provider call uses redacted text, fixed destination and no-store, output is masked", async () => {
  const c = config()
  let calls=0
  const mockFetch = (async (url, options) => {
    calls++
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions")
    expect(options?.cache).toBe("no-store")
    expect(options?.redirect).toBe("error")
    expect(options?.signal).toBeTruthy()
    const body=JSON.parse(String(options?.body))
    expect(body.messages[1].content).toBe("Fictional contact: [EMAIL REMOVED].")
    expect(JSON.stringify(body)).not.toContain(c.accessCode!)
    return Response.json({choices:[{message:{content:"Ejemplo: sample@example.invalid."}}]})
  }) as typeof fetch
  const result=await translateWithProvider({config:c,error:null},"Fictional contact: sample@example.invalid.","en-US","es-ES",mockFetch)
  expect(result).toEqual({ok:true,text:"Ejemplo: [EMAIL REMOVED]."})
  expect(calls).toBe(1)
})

test("provider errors, malformed responses and oversized results expose only generic errors", async () => {
  const c = config()
  const variants: (() => Promise<Response>)[] = [
    async () => new Response("synthetic upstream details", {status:500}),
    async () => { throw new Error("synthetic upstream details") },
    async () => new Response("{", {headers:{"content-type":"application/json"}}),
    async () => Response.json({choices:[{message:{content:"a".repeat(4001)}}]}),
    async () => Response.json({choices:[{message:{content:"a".repeat(150000)}}]}),
  ]
  for (const variant of variants) {
    const result=await translateWithProvider({config:c,error:null},"fictional","en-US","es-ES",variant as typeof fetch)
    expect(result).toEqual({ok:false,error:"Translation service is temporarily unavailable."})
  }
})
