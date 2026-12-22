"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { translateText } from "@/lib/translate"
import { DEMO_LANGUAGES, MAX_DEMO_TEXT_LENGTH, redactDemoText, type DemoLanguage } from "@/lib/demo-text"
import { EXAMPLES } from "@/lib/fixtures"
import type { Message } from "@/types/message"
import { LanguageSelector } from "@/components/language-selector"
import { TranscriptView } from "@/components/transcript-view"
import { AudioControls } from "@/components/audio-controls"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { AlertCircle, Mic, MicOff, Trash2 } from "lucide-react"

export function Translator({ liveEnabled }: { liveEnabled: boolean }) {
  const [mode, setMode] = useState<"sample" | "live">("sample")
  const [source, setSource] = useState<DemoLanguage>("en-US")
  const [target, setTarget] = useState<DemoLanguage>("es-ES")
  const [exampleId, setExampleId] = useState(EXAMPLES[0].id)
  const [acknowledged, setAcknowledged] = useState(false)
  const [accessCode, setAccessCode] = useState("")
  const [draft, setDraft] = useState("")
  const [interim, setInterim] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [translation, setTranslation] = useState("")
  const [busy, setBusy] = useState(false)
  const [listening, setListening] = useState(false)
  const [speaking, setSpeaking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [speechAvailable, setSpeechAvailable] = useState(false)
  const [playbackAvailable, setPlaybackAvailable] = useState(false)
  const recording = useRef<SpeechRecognitionLike | null>(null)
  const pending = useRef<symbol | null>(null)
  const playback = useRef(0)
  const example = EXAMPLES.find(item => item.id === exampleId) ?? EXAMPLES[0]
  const canLive = mode === "live" && liveEnabled && acknowledged && accessCode.length >= 16

  const stopRecording = useCallback(() => {
    const instance = recording.current
    recording.current = null
    if (instance) {
      instance.onresult = instance.onerror = instance.onend = null
      try { instance.abort() } catch { /* already stopped */ }
    }
    setListening(false)
    setInterim("")
  }, [])

  const stopPlayback = useCallback(() => {
    playback.current++
    window.speechSynthesis?.cancel()
    setSpeaking(false)
  }, [])

  const resetCurrent = useCallback(() => {
    pending.current = null
    stopRecording()
    stopPlayback()
    setBusy(false)
    setDraft("")
    setTranslation("")
    setError(null)
  }, [stopRecording, stopPlayback])

  const clearHistory = useCallback(() => {
    resetCurrent()
    setMessages([])
    setAccessCode("")
    setAcknowledged(false)
  }, [resetCurrent])

  useEffect(() => {
    setSpeechAvailable(Boolean(window.SpeechRecognition || window.webkitSpeechRecognition))
    setPlaybackAvailable(Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance))
    const onPageHide = () => clearHistory()
    const onPageShow = (e: PageTransitionEvent) => { if (e.persisted) clearHistory() }
    const onVisibility = () => {
      if (document.hidden) { stopRecording(); stopPlayback() }
    }
    window.addEventListener("pagehide", onPageHide)
    window.addEventListener("pageshow", onPageShow)
    document.addEventListener("visibilitychange", onVisibility)
    return () => {
      window.removeEventListener("pagehide", onPageHide)
      window.removeEventListener("pageshow", onPageShow)
      document.removeEventListener("visibilitychange", onVisibility)
      pending.current = null
      const instance = recording.current
      recording.current = null
      if (instance) {
        instance.onresult = instance.onerror = instance.onend = null
        try { instance.abort() } catch { /* already stopped */ }
      }
      playback.current++
      window.speechSynthesis?.cancel()
    }
  }, [clearHistory, stopRecording, stopPlayback])

  const addMessage = (text: string, translated: string) => {
    const entry: Message = { id: crypto.randomUUID(), text, translation: translated,
      sourceLanguage: source, targetLanguage: target, timestamp: new Date() }
    setMessages(previous => [entry, ...previous].slice(0, 20))
    setTranslation(translated)
  }

  function showExample() {
    setError(null)
    if (source === target) { setError("Choose two different languages."); return }
    addMessage(example.text[source], example.text[target])
  }

  async function submitLive() {
    if (!canLive || pending.current || recording.current) return
    if (source === target) { setError("Choose two different languages."); return }
    const text = redactDemoText(draft.trim())
    if (!text || text.length > MAX_DEMO_TEXT_LENGTH) { setError("Use a short, nonempty fictional example."); return }
    setDraft(text)
    stopPlayback()
    const request = Symbol()
    pending.current = request
    setBusy(true)
    setTranslation("")
    setError(null)
    try {
      const result = await translateText(text, source, target, accessCode)
      if (pending.current !== request) return
      if (!result.ok) { setError(result.error); return }
      addMessage(text, result.text)
    } catch {
      if (pending.current === request) setError("Translation service is temporarily unavailable.")
    } finally {
      if (pending.current === request) { pending.current = null; setBusy(false) }
    }
  }

  function startRecording() {
    if (!canLive || busy || recording.current) return
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!Recognition) { setError("Speech recognition is not supported. Type an example instead."); return }
    stopPlayback()
    setDraft("")
    setInterim("")
    setTranslation("")
    setError(null)
    const instance = new Recognition()
    recording.current = instance
    instance.continuous = false
    instance.interimResults = true
    instance.lang = source
    instance.onresult = event => {
      if (recording.current !== instance) return
      let final = "", temporary = ""
      for (let i = 0; i < event.results.length; i++) {
        const result = event.results[i]
        if (result.isFinal) final += result[0].transcript + " "
        else temporary += result[0].transcript + " "
      }
      if (final) setDraft(redactDemoText(final.trim()).slice(0, MAX_DEMO_TEXT_LENGTH))
      setInterim(redactDemoText(temporary.trim()).slice(0, MAX_DEMO_TEXT_LENGTH))
    }
    instance.onend = () => {
      if (recording.current !== instance) return
      recording.current = null
      setListening(false)
      setInterim("")
    }
    instance.onerror = event => {
      if (recording.current !== instance) return
      stopRecording()
      setError(event.error === "not-allowed" ? "Microphone access denied. Type an example instead." : "Speech recognition failed. Type an example instead.")
    }
    try { instance.start(); setListening(true) }
    catch { stopRecording(); setError("Could not start recording. Type an example instead.") }
  }

  const playTranslation = (text: string, language: string) => {
    if (!canLive || !playbackAvailable || busy) return
    stopRecording()
    stopPlayback()
    const token = ++playback.current
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language
    utterance.onstart = () => { if (token === playback.current) setSpeaking(true) }
    utterance.onend = () => { if (token === playback.current) setSpeaking(false) }
    utterance.onerror = () => {
      if (token !== playback.current) return
      setSpeaking(false)
      setError("Speech playback failed.")
    }
    window.speechSynthesis.speak(utterance)
  }

  const changeLanguage = (setter: (value: DemoLanguage) => void, value: DemoLanguage) => {
    resetCurrent()
    setter(value)
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="bg-white/90 border-blue-200/60">
        <CardContent className="p-4 sm:p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold">{mode === "sample" ? "Offline sample mode" : "Owner-enabled live mode"}</h2>
            <p className="text-sm text-muted-foreground">{mode === "sample"
              ? "Explore fixed fictional examples. No AI, microphone, credentials, or external provider requests."
              : "Type or record fictional text, review it, then explicitly submit it to the translation provider."}</p>
          </div>
          {liveEnabled && <div className="flex gap-2 flex-wrap" role="group" aria-label="Demo mode">
            <Button variant={mode === "sample" ? "default" : "outline"} onClick={() => { clearHistory(); setMode("sample") }}>Offline samples</Button>
            <Button variant={mode === "live" ? "default" : "outline"} onClick={() => { clearHistory(); setMode("live") }}>Live translation</Button>
          </div>}
          {mode === "live" && <div className="space-y-3">
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={acknowledged} className="mt-1 h-4 w-4"
                onChange={event => { if (!event.target.checked) clearHistory(); else setAcknowledged(true) }} />
              I will use fictional examples only and understand the external processing limitations.
            </label>
            <label htmlFor="demo-access-code" className="block text-sm font-medium">Demo access code</label>
            <input id="demo-access-code" type="password" autoComplete="off" maxLength={256} value={accessCode}
              disabled={!acknowledged || busy || listening}
              onChange={event => setAccessCode(event.target.value)} className="w-full rounded-md border bg-background px-3 py-2 text-sm" />
            <p className="text-xs text-muted-foreground">This is an owner-issued demo code, not an API key. It is held in page memory and sent to the app server with a live request.</p>
          </div>}
        </CardContent>
      </Card>

      {error && <Alert variant="destructive" role="alert" data-testid="translation-error">
        <AlertCircle className="h-4 w-4" /><AlertTitle>Error</AlertTitle><AlertDescription>{error}</AlertDescription>
      </Alert>}

      <Card className="bg-white/90 border-blue-200/60 shadow-lg">
        <CardContent className="p-4 sm:p-6 space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <LanguageSelector sourceLanguage={source} targetLanguage={target}
              onSourceLanguageChange={value => changeLanguage(setSource, value)}
              onTargetLanguageChange={value => changeLanguage(setTarget, value)}
              onSwapLanguages={() => { resetCurrent(); setSource(target); setTarget(source) }} />
            {Boolean(messages.length || draft || translation || listening || busy || accessCode) &&
              <Button variant="outline" onClick={clearHistory}><Trash2 className="mr-2 h-4 w-4" />Clear History</Button>}
          </div>

          {mode === "sample" && <div className="space-y-2">
            <label htmlFor="fictional-example" className="text-sm font-medium">Fictional example</label>
            <select id="fictional-example" value={exampleId} className="block w-full rounded-md border bg-background p-2"
              onChange={event => { resetCurrent(); setExampleId(event.target.value) }}>
              {EXAMPLES.map(item => <option value={item.id} key={item.id}>{item.label}</option>)}
            </select>
          </div>}

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <h3 className="font-semibold text-blue-800">Original ({DEMO_LANGUAGES[source]})</h3>
              {mode === "sample" ? <p lang={source} dir="auto" className="min-h-32 rounded-lg border bg-slate-50 p-4">{example.text[source]}</p> :
                <>
                  <label htmlFor="fictional-text" className="text-sm font-medium">Fictional text (review before sending)</label>
                  <textarea id="fictional-text" maxLength={MAX_DEMO_TEXT_LENGTH} value={draft} disabled={!canLive || busy || listening}
                    onChange={event => setDraft(event.target.value)} className="block min-h-32 w-full rounded-md border p-3" />
                  {interim && <p className="text-sm text-muted-foreground" aria-live="polite">{interim}</p>}
                  <p className="text-xs text-muted-foreground">{draft.length}/{MAX_DEMO_TEXT_LENGTH} characters. Pattern masking is incomplete.</p>
                  {speechAvailable && <Button variant="outline" onClick={listening ? stopRecording : startRecording} disabled={!listening && (!canLive || busy)}>
                    {listening ? <MicOff className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
                    {listening ? "Stop recording" : "Start recording"}
                  </Button>}
                </>}
            </section>
            <section className="space-y-3">
              <h3 className="font-semibold text-blue-800">Translation ({DEMO_LANGUAGES[target]})</h3>
              <p data-testid="translation" lang={target} dir="auto" className="min-h-32 rounded-lg border bg-slate-50 p-4" aria-live="polite">
                {busy ? "Translating…" : translation || "Translation will appear here."}
              </p>
              {mode === "live" && translation && playbackAvailable && <AudioControls isPlaying={speaking}
                onPlay={() => playTranslation(translation, target)} onPause={stopPlayback} />}
              {mode === "sample" && translation && <p className="text-xs text-muted-foreground">Fixed illustrative phrase, not AI-generated or clinically validated.</p>}
            </section>
          </div>

          {mode === "sample" ? <Button onClick={showExample} disabled={source === target}>Show sample translation</Button> :
            <Button onClick={() => void submitLive()} disabled={!canLive || busy || listening || !draft.trim() || source === target}>Translate fictional text</Button>}
          {source === target && <p className="text-sm text-muted-foreground">Choose two different languages.</p>}
        </CardContent>
      </Card>
      <TranscriptView messages={messages} onPlayTranslation={playTranslation} isPlaying={speaking}
        onPause={stopPlayback} allowPlayback={mode === "live" && playbackAvailable && canLive && !busy} />
    </div>
  )
}
