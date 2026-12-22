// Shared client/server validation. Pattern matching is NOT de-identification.
export const MAX_DEMO_TEXT_LENGTH = 1000

export const DEMO_LANGUAGES = {
  "en-US": "English",
  "es-ES": "Spanish",
  "fr-FR": "French",
  "de-DE": "German",
  "zh-CN": "Chinese",
  "ar-SA": "Arabic",
  "ru-RU": "Russian",
  "pt-BR": "Portuguese",
  "ja-JP": "Japanese",
  "hi-IN": "Hindi",
} as const

export type DemoLanguage = keyof typeof DEMO_LANGUAGES

export function isDemoLanguage(value: unknown): value is DemoLanguage {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(DEMO_LANGUAGES, value)
}

export function redactDemoText(text: string): string {
  return text
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, "[EMAIL REMOVED]")
    .replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[SSN REMOVED]")
    .replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\b\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g, "[PHONE REMOVED]")
    .replace(/\b(?:MRN|medical record(?: number)?|patient ID)\s*[:#-]?\s*[A-Z0-9][A-Z0-9-]{3,}\b/gi, "[ID REMOVED]")
    .replace(/\b\d{10,}\b/g, "[ID REMOVED]")
}

export function validateDemoText(value: unknown): string | null {
  if (typeof value !== "string" || value.length > MAX_DEMO_TEXT_LENGTH) return null
  const cleaned = redactDemoText(value.trim())
  return cleaned.length > 0 && cleaned.length <= MAX_DEMO_TEXT_LENGTH ? cleaned : null
}
