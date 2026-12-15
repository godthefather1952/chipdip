# AGENT 10 — DSP-011 graphic EQ + minimal DSP-SYS-002 parameter extension  [L]

Branch: `track/agent-10-graphic-eq` from accepted develop **ea02814**.
Ownership: your DSP kind in `native/src/dsp.hpp` and `native/src/block_chain.hpp`, the parameter-slot extension plumbing (enum, specs, export key codes, registry, UI), your tests and docs.

## Catalog rows (verbatim from `DSP_LIBRARY.md` @ track/briefs-v5)
```
| DSP-011 | Graphic EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Band gains and recombination response; shared module gate below |
| DSP-SYS-002 | Multi-parameter modules with units, stable IDs and state | 1 | N | PROJECT-009 | All relevant module controls exposed with validated ranges |
```

## DSP-011 graphic EQ
Documented octave bands, each a **constant-Q peaking biquad** from your own derivation — put the coefficient equations and the Q derivation in the contract doc. Band gains ±12 dB. **Bit-exact identity when all bands are 0.**
Acceptance: band gains **and recombination response** measured; an **analytic transfer-function oracle** (independent of production code) matches the implemented bands at all five rates.

## DSP-SYS-002 parameter extension (minimum needed by the EQ)
Add `graphic_band_*` slots end to end: `Parameter` enum, specs, export key codes, registry, UI binding, validated ranges. Enum slots are appended in **agent-number order** — you come before Agent 11's `feedback` and Agent 12's reverb slot. Respect the **96-parameter chain budget** and state how many slots you consumed.

## Required evidence
- `packages/project-engine/CATALOG-EQ.md`: catalog ID, equations, parameter schema, latency/tail, state format, measured performance budget, limitations.
- Independent native oracle at **44.1/48/88.2/96/192 kHz**: mono + stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection, silence, finite/bounded output; mutant exiting **42** with `GOLDEN_AUDIO_MISMATCH graphic_eq`.
- Exported CLAP/VST3/standalone goldens + state round trip via `tests/bc09-batch1-vectors.cjs`; parameter slots visible in the exported UI/automation keys.
- Copy the precedent on `origin/track/catalog-utilities-scratch` @ d3cc1fc (`CATALOG-UTILITIES.md`, `native/tests/catalog_utilities.cpp`, the "catalog utilities" CMake block).

## Done when
Full gate green for DSP-011, the analytic transfer-function oracle matches at all five rates, all-zero bands are bit-exact, and the new slots are validated end to end (no unvalidated range anywhere).

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, parameter slots used, implemented vs verified, open issues. Then stop.
