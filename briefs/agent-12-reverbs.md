# AGENT 12 — Algorithmic reverbs: DSP-034 plate, DSP-035 room, DSP-036 hall  [L]

Branch: `track/agent-12-reverbs` from accepted develop **ea02814**.
Ownership: your DSP kinds in `native/src/dsp.hpp`, `native/src/block_chain.hpp`, your registry entries, tests and docs. Registry order for you is `plate_reverb`, `room_reverb`, `hall_reverb` (last of the fixed order). Your enum slot, if any, is appended last.

## The core: one original 8-line FDN
Orthogonal mixing matrix, mutually-prime rate-scaled delays, per-line gains **exactly** `10^(-3*d/(RT60*fs))`, damping, input diffusion, decorrelated stereo output. Derive it from first principles and put the equations in the contract docs. `value = RT60` with per-type ranges.
- `plate_reverb`: dense, no early-reflection stage.
- `room_reverb`: adds early reflections.
- `hall_reverb`: longest RT60 range.

**Never relabel the existing ambience comb as a reverb.**

## Requirements
- Full shared module gate for all three (RULES.md), including per-kind mutants exiting 42 with `GOLDEN_AUDIO_MISMATCH <kind>` and exported goldens + state round trip.
- Extra measurements required by the owner: **measured RT60 by Schroeder integration** (vs the requested value, state error), **echo density**, **stereo decorrelation**, and **long-run stability at 384 kHz**.
- Catalog rows (DSP-034/035/036) are not in the repo at ea02814 — state your interpretation in the contract docs.

## Done when
Full gate passes for all three plus the four measured properties above, with numbers in the report.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, measured RT60/echo-density/decorrelation/stability values, implemented vs verified, open issues. Then stop.
