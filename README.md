# Healthcare Translation App

A student-built prototype exploring multilingual communication and human review of AI-assisted translation in healthcare settings. **Fictional demonstration only.** This is not a clinical product, a certified interpreter, or a validated medical translation system.

The portfolio demonstrates a multilingual interface, optional guarded server-side AI translation, data minimization, privacy-aware interaction design, and automated verification. It is a healthcare technology project rather than a clinical outcomes analysis.

## Try the demo

The default experience runs without API credentials. Select source and target languages, choose a fixed fictional phrase, and show its illustrative translation. No microphone or external translation provider is used in sample mode. The phrase library includes three simple examples across ten language selections. The word "offline" refers to provider-free samples loaded from the app, not a claim that the hosted site operates without an internet connection.

[Desktop demo preview](docs/previews/offline-desktop.png) · [Mobile demo preview](docs/previews/offline-mobile.png)

An owner-enabled live mode supports typed input and optional browser speech recognition, a review-before-submit flow, Groq text translation and explicit speech playback. It requires owner-issued authorization and **must remain limited to fictional, non-sensitive inputs**. Provider output and sample phrases are not clinically validated.

## Run locally

Use Node.js 24 LTS (the tested release is specified in `healthcare-translator/.nvmrc`). From the repository root:

```bash
cd healthcare-translator
npm ci
npm run dev
```

Open `http://localhost:3000`. No environment file is needed for sample mode.

### Optional private live demonstration

Copy `.env.example` to `.env.local` (PowerShell: `Copy-Item .env.example .env.local`). Only enable live calls for a controlled, private demonstration:

| Variable | Purpose |
|---|---|
| `ENABLE_EXTERNAL_AI` | Defaults to false; set true only intentionally |
| `APP_URL` | Exact app origin, e.g. `http://localhost:3000`; HTTPS except loopback |
| `DEMO_ACCESS_CODE` | Unique random owner-issued code, 16–256 characters; do not use a provider key |
| `GROQ_API_KEY` | Server-side provider credential, never expose it to the browser |
| `GROQ_MODEL` | Optional model ID; default `openai/gpt-oss-20b`; confirm availability |

No ElevenLabs key is necessary. Its previously unused action is archived, not active. Keep secrets out of Git and use a deployment secret manager; do not prefix credentials with `NEXT_PUBLIC_`. The code is held in browser memory and transferred only with a live server request.

## Technical design

- Next.js App Router / React / TypeScript, updated to **Next.js 16.5.3, React 19.3.1 and Node 24**.
- Fixed local sample phrase library; optional server-only Groq REST call.
- Explicit consent, review and submission; no automatic provider call or speech playback.
- Temporary conversation state, capped at 20 messages; clear/history exit handling invalidates pending responses.
- Exact-origin validation, shared-code authorization, bounded requests and responses, process-local rate limits; masking of common identifier patterns on client and server.
- Exact dependency versions and npm lockfile; automated dependency audit, typechecking, production build and browser tests.

See [architecture and privacy review](docs/architecture-and-privacy.md) for the data flow, changes, risks and limitations. Do **not** use real patient information, sensitive recordings, names or identifiers. The system is not compliant or certified merely because it has privacy safeguards.

## Verification

**Verified on December 22, 2026:** production build, typechecking, npm audit (0 known vulnerabilities), and all 16 tests passed in [GitHub Actions](https://github.com/jihongcha/nanibot1-healthcare-translation-app/actions/runs/51013603976). See the [verification record](docs/verification.md) for test scope, synthetic credential scan and screenshots.

```bash
cd healthcare-translator
npm ci
npm run typecheck
npm run build
npm test
npx playwright install chromium
npm run test:e2e
npm audit --audit-level=low
```

Browser tests use isolated production servers, fictional content, an ephemeral test code, and mock or denied provider requests. They do not use real medical information, live credentials or an actual hardware microphone. For full CI results see [GitHub Actions](https://github.com/jihongcha/nanibot1-healthcare-translation-app/actions). Build tooling may collect telemetry unless disabled; set `NEXT_TELEMETRY_DISABLED=1` in your shell/CI to opt out. The application has no intentional analytics or persistent conversation storage.

## Repository structure

| Location | Description |
|---|---|
| [healthcare-translator/app](healthcare-translator/app) | Next.js page and shared styling |
| [healthcare-translator/components](healthcare-translator/components) | Sample/live interface and privacy notice |
| [healthcare-translator/lib](healthcare-translator/lib) | Fixtures, input masking, server policy and provider adapter |
| [healthcare-translator/tests](healthcare-translator/tests) | Privacy unit tests and browser flow tests |
| [docs/](docs/) | Architecture and audit notes |
| [legacy/](legacy/) | Preserved inactive source; not part of the build |
| [.github/workflows/](.github/workflows/) | Reproducible CI validation |

**Deployment:** The source update does not deploy or enable a provider. If your host automatically deploys from Git, set its root directory to `healthcare-translator`, confirm the correct Node.js version, and keep `ENABLE_EXTERNAL_AI=false` for a public portfolio. Use platform-level access control and distributed limits for any private live experiment.
