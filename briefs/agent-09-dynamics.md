# AGENT 9 — DSP-007 transient shaper + DSP-008 upward compressor  [L]

Branch: `track/agent-09-dynamics` from accepted develop **ea02814**.
Ownership: your own DSP kinds in `native/src/dsp.hpp`, `native/src/block_chain.hpp`, `native/src/dynamics.hpp`, plus your registry entries, tests and docs. Shared hot files are append-only in the fixed order — your kinds are **first**: `transient_shaper`, `upward_compressor`.

## Catalog rows (verbatim from `DSP_LIBRARY.md` @ track/briefs-v5)
```
| DSP-007 | Transient shaper (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Attack/sustain changes on transient fixtures; shared module gate below |
| DSP-008 | Upward compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Low-level lift and upper-region unity; shared module gate below |
```
Phase 2 catalogue work running in parallel with Phase 1 MVP. Dependencies DSP-SYS-001 / PROJECT-009 already exist as the shared native path.

## DSP-007 transient shaper
Dual-envelope detection (fast attack envelope + slow sustain envelope), **stereo-linked** detection, independent attack and sustain dB amounts. **Bit-exact identity at 0/0** is a required test. Acceptance fixture: attack/sustain changes measured on transient fixtures (impulse train and click-plus-tail), not on steady tones only.

## DSP-008 upward compressor
Built on `native/src/dynamics.hpp`. Lift below threshold: `lift = min(range, (T - x)(1 - 1/ratio))`, **exactly unity above** threshold. Controls: ratio, attack, release, range, mix. Acceptance: low-level lift measured below threshold and upper-region **exact** unity (bitexact passthrough above threshold at mix=1). Derive and document the law; no third-party DSP code.

## Required evidence
- `packages/project-engine/CATALOG-DYNAMICS.md`: catalog ID, original algorithm with equations, parameter schema (units/defaults/ranges/steps/smoothing), latency/tail, state format, realistic performance budget, limitations.
- Independent native oracle (never calling production code) at **44.1/48/88.2/96/192 kHz**: mono + stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection of invalid input, silence, finite/bounded output.
- Per-kind mutant exiting **42** with `GOLDEN_AUDIO_MISMATCH transient_shaper` / `... upward_compressor`.
- Exported CLAP/VST3/standalone goldens with mutants and a state round trip via `tests/bc09-batch1-vectors.cjs` (AUv2 consistent, runs deferred).
- Copy the precedent: `packages/project-engine/CATALOG-UTILITIES.md`, `native/tests/catalog_utilities.cpp`, the "catalog utilities" CMake block (`origin/track/catalog-utilities-scratch` @ d3cc1fc).

## Done when
All of the above is green for **both** modules, and the two acceptance lines from the catalog row are each backed by a named test.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
