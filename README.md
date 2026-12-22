# Healthcare Translation App

A student-built prototype exploring how AI translation and speech interfaces could help communicate across languages. The application uses **fictional demonstrations only**. It is not a clinical product, a medical interpreter, or a validated healthcare system.

## Features

- Browser speech recognition and playback with support for ten language selections. Record one utterance at a time to avoid automatic request loops and speech-playback feedback.
- Optional Groq-powered text translation.
- Temporary, in-memory conversation history with a Clear History control.
- Optional ElevenLabs server action for speech generation; the current interface uses browser speech synthesis instead.

## Privacy and security

- Do not enter real patient information or other identifiable or confidential data.
- Browser speech recognition and some browser speech voices can involve external providers. Redaction happens after recognition; it cannot protect the original audio or guarantee de-identification.
- Common identifier patterns are redacted again on the server before sending text to Groq or optional ElevenLabs. Names, dates, addresses, and other information may survive these checks.
- The app does not maintain a server-side conversation cache or intentionally log inputs, outputs, secrets, or upstream error bodies. Conversation history is limited to 20 messages in page memory. Clearing it stops local recording/playback and prevents pending responses from restoring history. It does not withdraw data already sent to an external service.
- Provider processing and retention depend on the provider's policies and configuration. No clinical accuracy, regulatory compliance, or confidentiality guarantee is claimed.
- Live provider actions are disabled by default. When explicitly enabled, both actions require an owner-issued shared demo access code, a configured exact request origin, supported languages, and bounded text. The code is passed to the server and is not stored by the client.
- The server applies request timeouts and conservative per-process limits (40 authorization attempts, 15 translations, and 5 optional speech requests per minute). These are not distributed limits or individual user accounts. Before any public deployment, use platform-level access controls, distributed rate limiting, and provider spending limits.

## Local setup

The application is in `healthcare-translator/`.

```bash
cd healthcare-translator
npm install
cp .env.example .env.local
npm run dev
```

For Windows PowerShell, use `Copy-Item .env.example .env.local` instead of `cp`.

For a private fictional-data demonstration, set the following in `.env.local` or your host's secret manager:

| Variable | Purpose |
| --- | --- |
| `ENABLE_EXTERNAL_AI` | Set to `true` only when intentionally enabling provider calls. Defaults to disabled. |
| `APP_URL` | Exact app origin (for example `http://localhost:3000` during development). |
| `DEMO_ACCESS_CODE` | Strong, randomly generated owner-issued access code, 16–256 characters. Never use an API key as this code. |
| `GROQ_API_KEY` | Server-side translation credential. |
| `GROQ_MODEL` | Configurable model ID; default `openai/gpt-oss-20b`. Confirm availability with your provider. |
| `ELEVENLABS_API_KEY` | Optional server-side speech credential. Not needed for browser playback. |

Leave all real credentials out of Git, and never prefix credentials with `NEXT_PUBLIC_`. The example file contains no credentials.

## Deployment readiness

This historical project uses Next.js 14. The package is pinned to 14.2.35 as an interim patch, but the 14.x line is no longer supported. Upgrade to the current patched, supported Next.js and React versions, review all dependency advisories, run the production build and browser tests, and configure platform-level protection before enabling a publicly hosted live service. The current changes do not establish clinical or production readiness.

References:
- [Next.js support policy](https://nextjs.org/support-policy)
- [Groq model deprecations](https://console.groq.com/docs/deprecations)
- [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)
