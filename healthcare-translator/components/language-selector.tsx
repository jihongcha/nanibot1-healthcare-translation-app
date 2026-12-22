"use client"
import { ArrowLeftRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DEMO_LANGUAGES, isDemoLanguage, type DemoLanguage } from "@/lib/demo-text"

interface LanguageSelectorProps {
  sourceLanguage: DemoLanguage
  targetLanguage: DemoLanguage
  onSourceLanguageChange: (language: DemoLanguage) => void
  onTargetLanguageChange: (language: DemoLanguage) => void
  onSwapLanguages: () => void
}

export function LanguageSelector({sourceLanguage, targetLanguage, onSourceLanguageChange, onTargetLanguageChange, onSwapLanguages}: LanguageSelectorProps) {
  return <div className="flex flex-wrap items-end gap-3">
    <div className="space-y-1">
      <label htmlFor="source-language" className="block text-sm font-medium">Source language</label>
      <select id="source-language" value={sourceLanguage} onChange={e => { if (isDemoLanguage(e.target.value)) onSourceLanguageChange(e.target.value) }}
        className="w-40 rounded-md border bg-background p-2">{Object.entries(DEMO_LANGUAGES).map(([code,name]) => <option key={code} value={code}>{name}</option>)}</select>
    </div>
    <Button variant="outline" size="icon" onClick={onSwapLanguages} aria-label="Swap languages"><ArrowLeftRight className="h-4 w-4" /></Button>
    <div className="space-y-1">
      <label htmlFor="target-language" className="block text-sm font-medium">Target language</label>
      <select id="target-language" value={targetLanguage} onChange={e => { if (isDemoLanguage(e.target.value)) onTargetLanguageChange(e.target.value) }}
        className="w-40 rounded-md border bg-background p-2">{Object.entries(DEMO_LANGUAGES).map(([code,name]) => <option key={code} value={code}>{name}</option>)}</select>
    </div>
  </div>
}
