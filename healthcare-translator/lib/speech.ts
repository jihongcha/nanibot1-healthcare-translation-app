"use server"

import { isDemoLanguage, validateDemoText } from "@/lib/demo-text"
import { authorizeDemoRequest } from "@/lib/server-guard"

// Map language codes to ElevenLabs voice IDs and names
const voiceMap: Record<string, { id: string; name: string }> = {
  "en-US": { id: "21m00Tcm4TlvDq8ikWAM", name: "Rachel" },
  "es-ES": { id: "AZnzlk1XvdvUeBnXmlld", name: "Antonio" },
  "fr-FR": { id: "MF3mGyEYCl7XYWbV9V6O", name: "Sophie" },
  "de-DE": { id: "jsCqWAovK2LkecY7zXl4", name: "Hans" },
  "zh-CN": { id: "TxGEqnHWrfWFTfGW9XjX", name: "Zhiyu" },
  "ja-JP": { id: "VR6AewLTigWG4xSOukaG", name: "Haru" },
  "hi-IN": { id: "pNInz6obpgDQGcFmaJgB", name: "Arun" },
  "ar-SA": { id: "ErXwobaYiN019PkySvjV", name: "Omar" },
  "ru-RU": { id: "GBv7mTt0atIp3Br8iCZE", name: "Igor" },
  "pt-BR": { id: "Lya44tZNxG4q6wVu3mGZ", name: "Clara" },
}

// Optional server action; the current UI uses browser speech synthesis.
export async function generateSpeech(text: string, language: string, accessCode: string): Promise<string> {
  const sanitizedText = validateDemoText(text)
  if (!sanitizedText || !isDemoLanguage(language)) {
    throw new Error("Use a supported language and a short fictional example.")
  }
  const denied = await authorizeDemoRequest("speech", accessCode)
  if (denied) throw new Error(denied)

  const apiKey = process.env.ELEVENLABS_API_KEY
  if (!apiKey) throw new Error("Speech service is not configured.")

  try {
    const voice = voiceMap[language]
    const response = await fetch(
      "https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(voice.id) + "?output_format=mp3_44100_128",
      {
        method: "POST",
        headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        cache: "no-store",
        signal: AbortSignal.timeout(20000),
        body: JSON.stringify({
          text: sanitizedText,
          model_id: "eleven_multilingual_v2",
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
      }
    )
    if (!response.ok || !response.headers.get("content-type")?.startsWith("audio/")) {
      throw new Error("Unavailable")
    }
    const audio = await response.arrayBuffer()
    if (audio.byteLength === 0 || audio.byteLength > 5_000_000) throw new Error("Invalid audio")
    return "data:audio/mpeg;base64," + Buffer.from(audio).toString("base64")
  } catch {
    // Do not log request text, upstream errors, or credentials.
    throw new Error("Speech service is temporarily unavailable.")
  }
}
