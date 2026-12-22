"use server"
import { getLiveContext } from "@/lib/server-guard"
import { translateWithProvider, type TranslationResult } from "@/lib/translation-service"

export async function translateText(
  text: string, sourceLanguage: string, targetLanguage: string, accessCode: string
): Promise<TranslationResult> {
  try {
    const context = await getLiveContext(accessCode)
    return await translateWithProvider(context, text, sourceLanguage, targetLanguage)
  } catch {
    return { ok: false, error: "Translation service is temporarily unavailable." }
  }
}
