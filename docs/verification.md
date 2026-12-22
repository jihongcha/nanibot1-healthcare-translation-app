# Phase 3A verification — December 22, 2026

Validated application commit [44a44053ae04](https://github.com/jihongcha/nanibot1-healthcare-translation-app/commit/44a44053ae0440ca6a4f641c6a702a82ce8f5688) in [GitHub Actions run 51013603976](https://github.com/jihongcha/nanibot1-healthcare-translation-app/actions/runs/51013603976). The source, tests and lockfile at that commit were verified before promoting the changes to main.

| Check | Result |
|---|---|
| Locked dependency installation | Pass (`npm ci`) |
| Dependency advisory scan (all dependencies including development tools) | 0 known vulnerabilities reported by npm audit |
| Explicit TypeScript route generation/typecheck | Pass |
| Next.js production build | Pass |
| Privacy and provider-adapter unit tests | 9/9 pass |
| Production browser tests | 7/7 pass (four offline, three live) |
| Local synthetic credential build scan | 12 client static files inspected, zero matches for synthetic key/code or server secret variable names |

The Chromium tests confirmed that offline mode does not make third-party page requests, language switching and sample translation work, history is capped and cleared, page exit discards state, mobile viewport has no horizontal overflow, live mode denies an incorrect access code through the server, clearing invalidates a pending request, and mock speech recognition does not automatically submit.

The provider adapter tests use synthetic responses and keys, not real service credentials. The successful browser tests used isolated production servers with a random test-only code, denied requests or browser-intercepted requests, and mock speech recognition. No real patient data, live provider translation, hardware microphone, or physical audio playback was tested. The local synthetic-secret scan is a point-in-time check of emitted client static files, not comprehensive secret detection.

The initial browser run exposed ambiguous test selectors because Next.js has a separate route-announcement alert; the assertions were scoped to the translator alert, and the complete suite passed on rerun.

## Actual browser previews

These screenshots were captured in the successful automated offline browser tests and inspected at desktop and mobile dimensions. Only a fixed fictional phrase is visible.

- [Desktop preview](previews/offline-desktop.png)
- [Mobile preview](previews/offline-mobile.png)
- [Original CI artifact](https://github.com/jihongcha/nanibot1-healthcare-translation-app/actions/runs/51013603976/artifacts/17526858704) (expires January 5, 2027; committed previews remain available).

## Remaining limitations

See [architecture and privacy review](architecture-and-privacy.md). Prototype only; no claim of clinical accuracy, production security certification, regulatory compliance, or actual provider functionality. The private-by-default settings are intentional; public hosts should retain offline mode. An externally deployed site and its host access/retention settings were not tested or changed.
