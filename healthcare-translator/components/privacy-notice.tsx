import { AlertTriangle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export function PrivacyNotice() {
  return (
    <Alert className="mb-6 border-blue-200/50 dark:border-blue-900/50 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md shadow-lg transition-all hover:bg-white/80 dark:hover:bg-slate-950/80">
      <AlertTriangle className="h-4 w-4 text-blue-600 dark:text-blue-400" />
      <AlertTitle className="text-blue-800 dark:text-blue-300">Privacy Notice</AlertTitle>
      <AlertDescription className="mt-2 text-sm text-blue-700 dark:text-blue-200">
        <p className="mb-2">
          This is a student demonstration, not a clinical tool. Use fictional conversations only.
        </p>
        <ul className="list-disc pl-4 space-y-1 marker:text-blue-600 dark:marker:text-blue-400">
          <li>Do not enter real patient information, names, identifiers, or medical records. Pattern-based redaction is incomplete.</li>
          <li>Microphone audio may be processed by your browser's speech-recognition service before redaction.</li>
          <li>When live translation is enabled, redacted text is sent to Groq. Browser speech playback may also use remote voices. The optional ElevenLabs service, if used, receives text.</li>
          <li>Conversation history is held in page memory; Clear History stops recording/playback and clears local state. External services may retain data under their own policies.</li>
          <li>AI translations can be inaccurate. Do not use them for medical decisions or as a substitute for a qualified interpreter.</li>
        </ul>
      </AlertDescription>
    </Alert>
  )
}

