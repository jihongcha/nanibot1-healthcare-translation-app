import type { DemoLanguage } from "@/lib/demo-text"
export type Message = {
  id: string
  text: string
  translation: string
  sourceLanguage: DemoLanguage
  targetLanguage: DemoLanguage
  timestamp: Date
}
