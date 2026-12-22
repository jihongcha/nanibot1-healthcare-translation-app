# Preserved inactive source

The source in `unused-template/` is retained from the earlier application but is **not imported, compiled, installed, or deployed** by the supported app. This includes unused generated UI components and hooks, an unused theme provider and duplicate stylesheet, old scaffolding configuration, the old optional ElevenLabs speech action (which the visible app never called), a legacy cache type and a catch-all Vercel rewrite. Some files depend on packages or APIs no longer installed. Do not install or run this archival directory as an application.

The original Phase 1D snapshot and subsequent changes remain available in Git history. The active code and reproducible package lock are in `healthcare-translator/`.
