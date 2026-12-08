# AGENT 9 — Dynamics: DSP-007 transient shaper + DSP-008 upward compressor  [L]

Branch: `track/agent-09-dynamics` from accepted develop **ea02814**.
Ownership: your own DSP kinds in `native/src/dsp.hpp`, `native/src/block_chain.hpp`, `native/src/dynamics.hpp`, plus your registry entries, tests and docs. Shared hot files are append-only in the fixed order (your kinds come first: `transient_shaper`, `upward_compressor`).

## DSP-007 transient shaper
Dual-envelope detection (fast attack envelope + slow sustain envelope), stereo-linked detection, independent attack and sustain dB amounts. **Bit-exact identity at 0/0** — a required test, not an aspiration.

## DSP-008 upward compressor
Built on `native/src/dynamics.hpp`. Lift below threshold: `lift = min(range, (T - x)(1 - 1/ratio))`, **exactly unity above** threshold. Controls: ratio, attack, release, range, mix. Derive and document this from first principles; no third-party code.

## Requirements
- Full shared module gate (see RULES.md §Shared module gate): contract doc `CATALOG-DYNAMICS.md`, native oracle at 44.1/48/88.2/96/192 kHz, mono+stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection, silence, finite/bounded output, per-kind mutant exiting 42 with `GOLDEN_AUDIO_MISMATCH <kind>`, exported CLAP/VST3/standalone goldens + state round trip via `tests/bc09-batch1-vectors.cjs`.
- The catalog row for DSP-007/DSP-008 is not in the repo at ea02814 (`DSP_LIBRARY.md` is missing) — quote the row you are implementing if the owner supplies it; otherwise state your interpretation explicitly in the contract doc.

## Done when
The full module gate passes for **both** modules; bit-exact identity at 0/0 and exact unity above threshold are proven by tests.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
