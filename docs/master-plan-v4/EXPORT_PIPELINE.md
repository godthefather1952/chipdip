# Native plugin compilation, validation and distribution

Master Plan V4 · planning baseline · 2026-12-06

Top immediate blocker for usable creator MVP. Planned framework iPlug2; verify its pinned revision, SDK licenses and build contracts before selecting concrete implementation. Do not claim format support from static inventory or fixture hosting.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Native export
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| EXPORT-001 | Portable source generator from validated project, original DSP and native UI layout | 1 | N | PROJECT-009; GRAPH-007; UI-014 | Export deterministic C++ source; independent offline build instructions |
| EXPORT-002 | Pinned native framework/SDK build pipeline with isolated builds | 1 | N | SEC-006; SEC-008 | Compile minimal generated plugin with reproducible manifest; license notices |
| EXPORT-003 | VST3 effect export on Windows/macOS | 1 | N | EXPORT-001; EXPORT-002 | Native binary loads in validator and trusted host; measured gain parity |
| EXPORT-004 | CLAP effect/instrument export | 2 | N | EXPORT-002 | Build original CLAP, lifecycle/port/parameter/state validation |
| EXPORT-005 | AUv2 export on macOS | 2 | N | EXPORT-002 | Native AU validation and compatible host load |
| EXPORT-006 | Standalone executable export | 2 | N | EXPORT-002; AUDIO-003 | Launch offline with audio device recovery |
| EXPORT-007 | Native plugin GUI, stable identity/vendor and parameter bindings | 1 | N | UI-014; PROJECT-009 | Host displays UI, parameters automate and restore after reopen |
| EXPORT-008 | State serialization, automation and latency/tail reporting | 1 | N | DSP-SYS-005; PROJECT-009 | Host state round-trip, automation event tests, impulse latency |
| EXPORT-009 | Debug/release build options, artifacts, logs and build history | 2 | N | EXPORT-002; CODE-004 | Rebuild by revision; hashes and manifests; bounded errors |
| EXPORT-010 | Offline plugin runtime without CHIPDIP or external inference | 1 | N | EXPORT-003 | Install/load/process with network blocked and app/AI absent |
| EXPORT-011 | Instrument/MIDI and multi-output export | 3 | N | AUDIO-004; GRAPH-006 | Native host renders note sequence and output routing |
## Distribution
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| DIST-001 | Windows x64 installer and macOS Intel/Apple Silicon development packages | 1 | P | QA-001; EXPORT-003 | Actual package jobs and launch smoke; unsigned clearly labeled |
| DIST-002 | Linux packages and supported plugin formats where applicable | 4 | N | EXPORT-002 | Document supported targets; install/launch smoke |
| DIST-003 | Reproducible dependency/license manifests and artifact hashes | 4 | N | SEC-008; EXPORT-009 | Pin verified inputs; checksums, notices and SBOM |
| DIST-004 | Code signing/notarization with explicitly authorized credentials | 4 | N | SEC-007 | Signed artifact verifies; credentials never logged or committed |
| DIST-005 | Auto-update, rollback and migration across supported OS | 4 | N | PROJECT-008; DIST-004 | Signed update from old to new, interrupted update recovery |
| DIST-006 | DAW compatibility matrix and support documentation | 4 | N | QA-008 | Actual FL Studio, Ableton and REAPER tests per supported OS/format; no universal claim |
| DIST-007 | Release notes, approval and distribution workflow | 4 | N | QA-009; DIST-003 | Release signoff, installer integrity and documented known limitations |
## First vertical slice (must not wait for 60 modules)
1. Choose pinned framework and build a minimal owned gain plugin fixture with stable parameter IDs.
2. Generate source from a validated serial project using the same native DSP; no untrusted prompt code in first export.
3. Build VST3 for Windows/macOS (Linux test lane where supported); run available validators and trusted host processing.
4. Prove gain measurement, state restore, automation and native GUI binding. Save source/build manifest/hash.
5. Package desktop checkpoint and launch test. Actual DAW checks require authorized DAW installations; if unavailable, record as blocked instead of substituting validators.

No arbitrary third-party loading to validate an owned generated fixture. Source generation should preserve SDK license notices. Signed production packages and publishing require explicit authorization; commercial marketing/installer customization belongs to Phase 5.
