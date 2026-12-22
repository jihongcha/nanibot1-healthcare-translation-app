import { AlertTriangle } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

export function PrivacyNotice() {
  return <Alert role="note" className="border-blue-200/60 bg-white/90">
    <AlertTriangle className="h-4 w-4 text-blue-600" />
    <AlertTitle>Fictional demonstrations only</AlertTitle>
    <AlertDescription className="mt-2 space-y-2">
      <p>This student prototype is not a clinical tool, medical interpreter, or validated translation system. Do not enter actual patient information or other confidential data.</p>
      <ul className="list-disc pl-5 space-y-1">
        <li>Offline samples are fixed phrases; they need no external translation service, microphone or access code.</li>
        <li>When the owner enables live mode, submitted text is sent to Groq after limited pattern masking. Names, dates and other identifiers may remain.</li>
        <li>Optional recording and playback may involve your browser's speech providers. Audio can leave the device before masking.</li>
        <li>History and the demo code are kept in page memory. Clearing history does not recall data previously sent to a provider.</li>
        <li>Never use this app for medical decisions or in place of a qualified interpreter.</li>
      </ul>
    </AlertDescription>
  </Alert>
}
