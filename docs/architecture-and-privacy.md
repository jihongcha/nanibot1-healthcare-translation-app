# Architecture and privacy review

This document describes a fictional-data student prototype, not a regulated healthcare service. It is not a clinical interpreter, does not diagnose or recommend treatment, and is not validated for accuracy, safety, privacy compliance, or accessibility across all users.

## Data flow

```mermaid
flowchart LR
  U[Browser] -->|Pick example and languages| F[Fixed local phrase library]
  F --> H[Temporary page memory]
  U -->|Owner-enabled mode: type or explicitly record| R[Review and limited masking]
  R -->|Explicit submit with demo code| A[Next.js server action]
  A --> G[Origin, enablement, code and process quotas]
  G -->|Validated and masked fictional text| P[Groq translation endpoint]
  P -->|Bounded result, masked again| H
  H -->|Optional explicit live playback| B[Browser speech synthesis]
```

- **Offline sample mode:** default; supplied sample texts only. No API key, provider requests, speech recognition, or playback. It requires the local/deployed app server to load; it is not a service worker or installable offline application. The phrases are authored demonstrations, not AI output or clinically verified translations.
- **Live mode:** shown only when the owner explicitly enables it and supplies a valid app origin, sufficiently long access code, and server-side provider key. The browser may process microphone audio using external speech-recognition services before masking; the user must review text and separately submit. Playback is explicit, not automatic, and browser voices may be remote. Neither mode intentionally persists messages in a database, cache, local storage, or session storage.
- **Server action:** validates the exact configured HTTPS origin (loopback HTTP allowed for local testing), checks the owner code using fixed-length hash comparison, applies per-process quotas (40 attempts / 15 translation requests per minute), verifies text length and language allowlist, masks common patterns, and uses one fixed HTTPS provider endpoint. No redirects, 20-second timeout, 128 KB provider-response cap, bounded output and generic errors. Provider input/output, credentials, and upstream errors are not intentionally logged.
- **Local state:** bounded to 20 messages. Clearing history invalidates pending requests, stops speech, clears input, code and acknowledgment; page exit and back-forward cache restoration also clear state. Changing language/mode invalidates pending responses. No live request is canceled server-side merely by clearing the UI, and provider retention is outside the app's control.
- **Browser headers:** no-store on home page, no-referrer, no MIME sniffing, frame denial, restrictive framing/object/base/form directives, camera/geolocation disabled. These are defense in depth, not comprehensive CSP or authentication. Site metadata requests no indexing; robots instructions are not access control.

## Audit findings and changes

| Earlier state | Phase 3A treatment |
|---|---|
| Next.js 14 no longer supported; React 18 deprecated for new Next.js | Current patched Next.js 16 and React 19 pins; Node 24 LTS; updated active UI/build dependencies |
| Unlocked dependency ranges and unused AI SDKs / generated UI library | Exact direct versions, npm lockfile, trimmed active dependency graph, retained inactive source outside active application |
| TypeScript and lint errors ignored by build | Removed ignore flags, removed obsolete `next lint`, explicit route type generation/typechecking and production build |
| Broad host-derived allowed origins | Use only explicit `APP_URL`; require HTTPS except loopback |
| Automatic submit on final voice recognition and automatic speech playback | Explicit separate submission, typed input fallback, manual playback, no speech in default mode |
| Unused ElevenLabs server action and catch-all deployment rewrite | Archived inactive code and rewrite, not deployed; no ElevenLabs key needed |
| No credential-free demonstration | Fixed phrase library for 10 languages and three non-clinical fictional examples |
| No automated production browser or privacy checks | Unit tests, production browser tests on isolated servers, dependency audit and CI workflow |
| Third-party font build dependency | System font stack; no remote font request |

## Remaining risks and limits

- The app is **not appropriate for real patients or PHI**. Pattern matches are not reliable anonymization/de-identification. Identifiers, sensitive medical facts, or translated identifiers may evade masking.
- A shared access code is **not** individual authentication or a substitute for platform access controls. Origin checks can be spoofed by non-browser clients; the secret code is the gate. The limiter is global and per process, not distributed; it is susceptible to exhaustion and resets on restart. Use private access, individual auth, distributed limits, monitoring and spending caps before any hosted live experiment. Do not rely on robots rules.
- Providers can retain or process inputs according to their own policies. Browser speech behavior varies; no claim of exclusively on-device processing. The application's controls do not enforce whether inputs are actually fictional. Browser and platform telemetry/logging are deployment-dependent.
- Model output can be wrong, hallucinated or instruction-following. Text masking, a system prompt or bounded output are not clinical correctness guarantees. The app renders output as text, not HTML.
- The demo has not been validated with real provider credentials, hardware microphones, clinical interpreters or real patient data. Browser speech is tested using a mock; provider I/O is tested with mock responses. External provider availability and language quality are not established.
- An npm advisory check assesses known reported dependency vulnerabilities at one moment, not overall security. Keep dependencies patched and review any new advisories.

## References

- [Next.js support policy](https://nextjs.org/support-policy) and [December 2026 security release](https://nextjs.org/blog/december-2026-security-release)
- [Next.js 16 upgrade guide](https://nextjs.org/docs/app/guides/upgrading/version-16)
- [Node.js release schedule](https://nodejs.org/en/about/previous-releases)
- [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), [SpeechSynthesis](https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis)
- [Groq model deprecations](https://console.groq.com/docs/deprecations)

