# Quality gates, performance and acceptance evidence

Master Plan V4 · planning baseline · 2026-12-06

Tests must measure actual outputs. Unit/mock tests, native fixture integration, real inference, desktop interaction, packaging and DAW testing are distinct levels of evidence.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## QA gates
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| QA-001 | Three-OS native compilation and regression CI on exact head | 1 | V | CORE-006 | Windows/macOS/Linux green for exact integration commit |
| QA-002 | DSP accuracy, silence, numerical stability, reset and rates/blocks | 1 | P | DSP-SYS-003 | Analytic/reference fixtures, extreme values, all module gates |
| QA-003 | Automation, parameter smoothing and state persistence | 1 | N | DSP-SYS-005; PROJECT-009 | Timestamped automation and host state restore tests |
| QA-004 | Real AI inference, invalid-draft repair and desktop workflow | 1 | P | AI-002; AI-003 | Live inference per provider, prompt→apply→preview; invalid/timeout recovery |
| QA-005 | CPU, memory, latency and long-run benchmarks | 4 | N | PERF-001 | Document hardware/rate/block, median/tail, no memory growth |
| QA-006 | Project migration, undo/redo, recovery and file/asset fuzz cases | 1 | P | PROJECT-004; PROJECT-008 | Roundtrip, corrupt data, interrupted save, stale results |
| QA-007 | Security and permission regression, hostile owned fixtures | 1 | P | SEC-002; SEC-009 | No unauthorized access, network, subprocess or secret disclosure |
| QA-008 | Real DAW compatibility and native plugin validation | 4 | N | EXPORT-003; DIST-006 | FL Studio, Ableton Live, REAPER matrix, actual installed plugin processing |
| QA-009 | Release acceptance and signed artifact/update checks | 4 | N | DIST-004; DIST-005 | All applicable gates green and explicit approval |
| QA-010 | Desktop interaction and installer acceptance tests | 1 | N | DIST-001 | Launch package, create/save/reopen, prompt, WAV, layout and export workflow |
| QA-011 | Reference analysis and matching held-out benchmarks | 3 | N | MATCH-001; HOST-005 | Measure expected response; report uncertainty and limits |
| QA-012 | Accessibility, responsive layout and cross-platform UX | 4 | N | CORE-004 | Keyboard, focus, DPI, readable controls and recovery dialogs |
## Performance
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| PERF-001 | Realtime deadlines, bounded buffers and allocation tracking | 2 | N | DSP-SYS-004 | Run callback instrumentation under load; no allocations/locks |
| PERF-002 | DSP CPU/SIMD profiling and optimization parity | 4 | N | DSP-SYS-011 | Before/after benchmark with numerical tolerance |
| PERF-003 | Memory, startup, project scale and UI responsiveness | 4 | N | PROJECT-001 | Budget per test device; no leaks; large projects stay responsive |
| PERF-004 | AI/worker timeouts, bounded concurrency, cancellation and recovery | 1 | P | SEC-006; AI-001 | Bounded time/output; stale result cannot overwrite project |
## Evidence checklist for each commit
Record exact SHA, changed IDs, test commands, results by OS, known limitations and links. Regression green is required before integrating next dependent change. If a required job is queued/running, do not duplicate it. Independent track branches may advance without merging. On failure inspect logs, reproduce, repair and retest; distinguish provider failure from core regression. Never mark a skipped test green. Source export, native binary, validator, trusted fixture, actual DAW and signed installer each require separate evidence. Suggested numeric thresholds in domain files are initial acceptance targets to validate/refine, not results.

## DAW matrix
Windows: FL Studio, Ableton Live, REAPER (VST3; CLAP where host supports). macOS: FL Studio, Ableton Live, REAPER (VST3 and AU where supported; CLAP where supported). Test actual supported combinations, host/version, OS/architecture, sample rate/block, load, GUI, automation, state restore, offline bounce, silence/crash. Verify current host format support when executing tests. If licensed DAWs or environment unavailable, record blocked and arrange authorized testing; never imply GitHub native CI equals DAW acceptance.
