# Architecture V4 — current and target
## Current verified baseline
Electron main/preload/renderer with narrow IPC, plain HTML/JS and JSON stores; native C++ Stage shared by test tone and WAV processing; serial schema v1; static inventory and trusted fixture-only CLAP worker; provider-neutral proposal validation; direct Ollama generation; OpenCode official server REST adapter (combined live failure). See DEVELOPMENT_STATUS. Do not replace working mechanisms solely for framework fashion.

## Target component boundaries
```text
Desktop shell (10 workspaces)
  -> project transaction engine / layout / typed DSP graph
  -> validated IPC boundary
     -> native preview + realtime engine (C++ shared DSP)
     -> local project/preset/knowledge storage
     -> AI provider adapter -> Ollama / OpenCode / user-approved providers
     -> isolated build worker -> generated native source -> format binaries
     -> isolated reference worker -> authorized plugins -> measured profiles
Exports: native DSP + native UI + stable state/automation; no AI/desktop runtime dependency
```

- Keep project schema and source generator provider-neutral. Stable IDs bind graph nodes, multi-parameter values, UI elements and automation. Main process validates and creates immutable revision jobs; renderer cannot choose arbitrary binaries or network endpoints.
- Planned stack: Electron; React/TypeScript/Tailwind, Konva for design, React Flow for graph, Monaco for code; SQLite local metadata/knowledge; C++20, CMake/Ninja and iPlug2 native export; OpenCode official SDK/API with Ollama; GitHub Actions for cloud builds and tests; electron-updater or equivalent after signed release approval. These are candidate architecture choices, not installed dependencies or proof of support. Adopt only when justified by a tested vertical slice; preserve schema and migrate from HTML/JS/JSON safely.
- Separate audio/UI threads. Preallocate buffers and compiled graph outside callback, use bounded lock-free/event mechanisms where appropriate, throttle visualization; no file/network operations or allocations in audio callback. State reset at probe boundaries.
- Export uses validated immutable project and reviewed original code; generate stable source, framework wrapper, native UI, manifest and licenses. Do not compile raw untrusted model output outside isolated approved build. Framework/format licensing and pinned versions must be reviewed. Prefer first native gain fixture, then grow exported module coverage.
- Reference host worker is distinct from AI and desktop, with OS-enforced restrictions, per-request time/resource/process budgets, explicit format adapter and recovery. Current process separation/test supervisor is insufficient for untrusted binaries.
- Knowledge records store provenance/rights, measured and inferred fields separately, protocol/version/conditions. Search/retrieval enriches drafts but does not retrain models or expose private files automatically.

## AI development topology
GitHub runner downloads pinned Ollama image/model and runs direct control test. Combined test places official OpenCode server and Ollama on an internal network, with read-only config and ephemeral loopback password. Exact model `ollama/qwen2.5-coder:3b`; no hosted credentials or paid fallback. Latest combined test failed; diagnose exact configuration/server/network/model error. Keep direct Ollama available. Future provider selection and production deployment must be explicitly designed; GitHub Actions is not a permanent hosted API.

## Decision register
| Decision | Status | Rationale |
|---|---|---|
| Parallel tracks, single integration lease | Approved existing direction | Independent work without breaking gate |
| Direct Ollama + OpenCode over Ollama | Approved direction, combined unverified | Avoid promotional inference dependency |
| Native shared C++ DSP | Implemented subset | Preview/export parity |
| iPlug2 and planned UI stack | Candidate | Native exports and professional design; verify dependencies |
| MVP first VST3 vertical slice | Proposed sequence | Highest-value missing workflow |
| Commercial tools last | Approved in current request | Do not delay core creation |
| Optional ML/marketplace/extensions | Deferred decision | Requires rights, quality, security and user approval |
