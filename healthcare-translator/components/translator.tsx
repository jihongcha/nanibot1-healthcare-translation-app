"use client"

import { useState, useEffect, useRef, useCallback } from "react"
import { translateText } from "@/lib/translate"
import { MAX_DEMO_TEXT_LENGTH, redactDemoText } from "@/lib/demo-text"
import { LanguageSelector } from "@/components/language-selector"
import { TranscriptView } from "@/components/transcript-view"
import { AudioControls } from "@/components/audio-controls"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Mic, MicOff, Loader2, AlertCircle, Trash2 } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"

type Message = {
  id: string
  text: string
  translation: string
  sourceLanguage: string
  targetLanguage: string
  timestamp: Date
  error?: boolean
}

export function Translator() {
  const [sourceLanguage, setSourceLanguage] = useState("en-US")
  const [targetLanguage, setTargetLanguage] = useState("es-ES")
  const [acknowledged, setAcknowledged] = useState(false)
  const [accessCode, setAccessCode] = useState("")
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState("")
  const [translation, setTranslation] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [isTranslating, setIsTranslating] = useState(false)
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const recognitionRef = useRef<any>(null)
  const synthRef = useRef<SpeechSynthesis | null>(null)
  const activeRef = useRef(false)
  const generationRef = useRef(0)
  const pendingRef = useRef<symbol | null>(null)
  const playbackGenerationRef = useRef(0)

  const stopRecording = useCallback(() => {
    activeRef.current = false
    setIsListening(false)
    try {
      recognitionRef.current?.abort()
    } catch {
      // Recognition may already be stopped.
    }
  }, [])

  const stopPlayback = useCallback(() => {
    playbackGenerationRef.current += 1
    synthRef.current?.cancel()
    setIsSpeaking(false)
  }, [])

  const clearHistory = useCallback(() => {
    // An in-flight response must not restore data after the user clears it.
    generationRef.current += 1
    pendingRef.current = null
    stopRecording()
    stopPlayback()
    setIsTranslating(false)
    setMessages([])
    setTranscript("")
    setTranslation("")
    setError(null)
  }, [stopRecording, stopPlayback])

  useEffect(() => {
    if (!error) return
    const timer = setTimeout(() => setError(null), 8000)
    return () => clearTimeout(timer)
  }, [error])

  useEffect(() => {
    if (typeof window === "undefined") return
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (Recognition) recognitionRef.current = new Recognition()
    synthRef.current = window.speechSynthesis ?? null

    const discardOnExit = () => {
      activeRef.current = false
      generationRef.current += 1
      pendingRef.current = null
      playbackGenerationRef.current += 1
      try { recognitionRef.current?.abort() } catch { /* already stopped */ }
      synthRef.current?.cancel()
    }
    window.addEventListener("pagehide", discardOnExit)
    return () => {
      window.removeEventListener("pagehide", discardOnExit)
      discardOnExit()
      recognitionRef.current = null
      synthRef.current = null
    }
  }, [])

  const handlePlayTranslation = useCallback((text: string, language: string) => {
    if (!synthRef.current || text.startsWith("[Translation error:")) return
    const playbackGeneration = ++playbackGenerationRef.current
    synthRef.current.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = language
    utterance.onstart = () => {
      if (playbackGenerationRef.current === playbackGeneration) setIsSpeaking(true)
    }
    utterance.onend = () => {
      if (playbackGenerationRef.current === playbackGeneration) setIsSpeaking(false)
    }
    utterance.onerror = () => {
      if (playbackGenerationRef.current !== playbackGeneration) return
      setError("Speech playback failed. Please try again.")
      setIsSpeaking(false)
    }
    synthRef.current.speak(utterance)
  }, [])

  const handleTranslation = useCallback(async (text: string) => {
    if (!acknowledged || accessCode.length < 16 || pendingRef.current) return
    const sanitizedText = redactDemoText(text.trim())
    if (!sanitizedText || sanitizedText.length > MAX_DEMO_TEXT_LENGTH) {
      setError("Please use a shorter fictional example.")
      return
    }
    const request = Symbol()
    const generation = generationRef.current
    pendingRef.current = request
    setIsTranslating(true)

    try {
      const result = await translateText(sanitizedText, sourceLanguage, targetLanguage, accessCode)
      if (generation !== generationRef.current || pendingRef.current !== request) return
      if (result.startsWith("[Translation error:")) {
        stopRecording()
        setTranslation("")
        setError(result.slice("[Translation error: ".length, -1))
        return
      }
      setTranslation(result)
      const newMessage: Message = {
        id: crypto.randomUUID(),
        text: sanitizedText,
        translation: result,
        sourceLanguage,
        targetLanguage,
        timestamp: new Date(),
      }
      // Keep only the last 20 messages in this page's memory.
      setMessages((prev) => [newMessage, ...prev].slice(0, 20))
      stopRecording()
      handlePlayTranslation(result, targetLanguage)
    } catch {
      if (generation !== generationRef.current || pendingRef.current !== request) return
      stopRecording()
      setTranslation("")
      setError("Translation failed. Please try again.")
    } finally {
      if (pendingRef.current === request) {
        pendingRef.current = null
        setIsTranslating(false)
      }
    }
  }, [acknowledged, accessCode, sourceLanguage, targetLanguage, handlePlayTranslation, stopRecording])

  useEffect(() => {
    const recognition = recognitionRef.current
    if (!recognition) return
    recognition.continuous = false
    recognition.interimResults = true
    recognition.lang = sourceLanguage
    recognition.onresult = (event: any) => {
      if (!activeRef.current) return
      let interim = ""
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const text = String(event.results[i][0].transcript ?? "")
        if (event.results[i].isFinal) {
          setTranscript(redactDemoText(text).slice(0, MAX_DEMO_TEXT_LENGTH))
          void handleTranslation(text)
        } else {
          interim += text
          setTranscript(redactDemoText(interim).slice(0, MAX_DEMO_TEXT_LENGTH))
        }
      }
    }
    recognition.onerror = (event: any) => {
      // Do not log events containing user speech or provider details.
      if (!activeRef.current) return
      activeRef.current = false
      setIsListening(false)
      setError(event.error === "not-allowed" ? "Microphone access denied." : "Speech recognition failed. Please try again.")
    }
    recognition.onend = () => {
      activeRef.current = false
      setIsListening(false)
    }
    return () => {
      recognition.onresult = null
      recognition.onerror = null
      recognition.onend = null
    }
  }, [sourceLanguage, handleTranslation])

  const toggleListening = () => {
    if (isListening) {
      stopRecording()
      return
    }
    if (!acknowledged || accessCode.length < 16) {
      setError("Acknowledge the privacy notice and enter the owner's demo access code first.")
      return
    }
    if (!recognitionRef.current) {
      setError("Speech recognition is not supported in this browser.")
      return
    }
    setTranscript("")
    setTranslation("")
    try {
      recognitionRef.current.start()
      activeRef.current = true
      setIsListening(true)
    } catch {
      activeRef.current = false
      setError("Could not start recording. Please try again.")
    }
  }

  const changeLanguage = (setter: (value: string) => void, value: string) => {
    generationRef.current += 1
    pendingRef.current = null
    stopRecording()
    stopPlayback()
    setIsTranslating(false)
    setTranscript("")
    setTranslation("")
    setter(value)
  }

  const swapLanguages = () => {
    changeLanguage(setSourceLanguage, targetLanguage)
    setTargetLanguage(sourceLanguage)
  }

  return (
    <div className="flex flex-col gap-6">
      <Card className="border-blue-200/50 dark:border-blue-900/50 bg-white/80 dark:bg-slate-950/80">
        <CardContent className="p-4 sm:p-6 space-y-3">
          <label className="flex items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={acknowledged}
              onChange={(event) => {
                setAcknowledged(event.target.checked)
                if (!event.target.checked) clearHistory()
              }}
              className="mt-1 h-4 w-4"
            />
            <span>I understand that this is a demonstration and will use fictional examples only.</span>
          </label>
          <div className="space-y-1">
            <label htmlFor="demo-access-code" className="block text-sm font-medium">Demo access code</label>
            <input
              id="demo-access-code"
              type="password"
              autoComplete="off"
              maxLength={256}
              value={accessCode}
              disabled={isListening || isTranslating}
              onChange={(event) => setAccessCode(event.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
            <p className="text-xs text-muted-foreground">Live translation requires a code from the project owner. It is not saved by this app.</p>
          </div>
        </CardContent>
      </Card>
      {error && (
        <Alert variant="destructive" className="mb-2 animate-in fade-in zoom-in duration-300 shadow-lg">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Error</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card className="border-blue-200/50 dark:border-blue-900/50 bg-white/50 dark:bg-slate-950/50 backdrop-blur-md shadow-lg transition-all hover:bg-white/80 dark:hover:bg-slate-950/80">
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <LanguageSelector
              sourceLanguage={sourceLanguage}
              targetLanguage={targetLanguage}
              onSourceLanguageChange={(value) => changeLanguage(setSourceLanguage, value)}
              onTargetLanguageChange={(value) => changeLanguage(setTargetLanguage, value)}
              onSwapLanguages={swapLanguages}
            />

            {(messages.length > 0 || transcript || translation || isListening || isTranslating) && (
              <Button
                variant="outline"
                size="sm"
                onClick={clearHistory}
                className="w-full sm:w-auto bg-white/80 dark:bg-slate-950/80 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-600 dark:hover:text-red-400 transition-all duration-200"
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Clear History
              </Button>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-blue-800 dark:text-blue-200">
                  Original ({getLanguageName(sourceLanguage)})
                </h3>
                <Button
                  onClick={toggleListening}
                  disabled={!isListening && (!acknowledged || accessCode.length < 16)}
                  variant={isListening ? "destructive" : "default"}
                  size="sm"
                  className={`transition-all duration-200 shadow-lg ${
                    isListening ? "" : "hover:scale-105 active:scale-95"
                  }`}
                >
                  {isListening ? <MicOff className="h-4 w-4 mr-2" /> : <Mic className="h-4 w-4 mr-2" />}
                  {isListening ? "Stop" : "Start"} Recording
                </Button>
              </div>
              <div className="min-h-24 sm:min-h-32 p-4 rounded-lg border border-blue-200/50 dark:border-blue-900/50 bg-white/80 dark:bg-slate-950/80 text-sm sm:text-base shadow-lg transition-all">
                {transcript || <span className="text-slate-400 dark:text-slate-500">Speak to see transcript...</span>}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-medium text-blue-800 dark:text-blue-200">
                  Translation ({getLanguageName(targetLanguage)})
                </h3>
                {isTranslating && (
                  <div className="flex items-center text-sm text-blue-600 dark:text-blue-400">
                    <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                    Translating...
                  </div>
                )}
              </div>
              <div className="min-h-24 sm:min-h-32 p-4 rounded-lg border border-blue-200/50 dark:border-blue-900/50 bg-white/80 dark:bg-slate-950/80 text-sm sm:text-base shadow-lg transition-all">
                {translation || (
                  <span className="text-slate-400 dark:text-slate-500">Translation will appear here...</span>
                )}
              </div>
              {translation && !translation.startsWith("[Translation error:") && (
                <AudioControls
                  isPlaying={isSpeaking}
                  onPlay={() => handlePlayTranslation(translation, targetLanguage)}
                  onPause={stopPlayback}
                  className="w-full sm:w-auto shadow-lg"
                />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <TranscriptView
        messages={messages}
        onPlayTranslation={(text, language) => handlePlayTranslation(text, language)}
        isPlaying={isSpeaking}
        onPause={stopPlayback}
      />
    </div>
  )
}

function getLanguageName(code: string): string {
  const languages: Record<string, string> = {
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
  }

  return languages[code] || code
}

