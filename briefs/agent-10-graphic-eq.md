# AGENT 10 — DSP-011 graphic EQ + minimal DSP-SYS-002 parameter extension  [L]

Branch: `track/agent-10-graphic-eq` from accepted develop **ea02814**.
Ownership: your DSP kind in `native/src/dsp.hpp` and `native/src/block_chain.hpp`, the parameter-slot extension plumbing (enum, specs, export key codes, registry, UI), your tests and docs.

## DSP-011 graphic EQ
Documented octave bands, each a **constant-Q peaking biquad** from your own derivation (write the coefficients and the Q derivation in the contract doc). Band gains ±12 dB. **Bit-exact identity when all bands are 0.**

## DSP-SYS-002 parameter extension (minimal, only what the EQ needs)
Add `graphic_band_*` parameter slots end to end: `Parameter` enum, specs, export key codes, registry, UI binding. Enum slots are appended in **agent-number order** — you come before Agent 11's `feedback` and Agent 12's reverb slot. Respect the **96-parameter chain budget** and say how many slots you consumed.

## Requirements
- Full shared module gate (RULES.md): `CATALOG-EQ.md` contract, native oracle at 44.1/48/88.2/96/192 kHz, mono+stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection, silence, finite/bounded output, mutant exiting 42 with `GOLDEN_AUDIO_MISMATCH graphic_eq`, exported goldens + state round trip.
- An **analytic transfer-function oracle** checks the bands (independent of production code).
- Catalog row for DSP-011 is not in the repo at ea02814 (`DSP_LIBRARY.md` missing) — state your band layout explicitly in the contract doc.

## Done when
Full module gate passes and the analytic transfer-function oracle matches the implemented bands at all five sample rates.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, parameter slots used, implemented vs verified, open issues. Then stop.
