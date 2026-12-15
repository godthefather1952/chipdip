# AGENT 12 — DSP-034 plate, DSP-035 room, DSP-036 hall  [L]

Branch: `track/agent-12-reverbs` from accepted develop **ea02814**.
Ownership: your DSP kinds in `native/src/dsp.hpp`, `native/src/block_chain.hpp`, your registry entries, tests and docs. Registry order for you is `plate_reverb`, `room_reverb`, `hall_reverb` (last of the fixed order); your enum slot, if any, is appended last.

## Catalog rows (verbatim from `DSP_LIBRARY.md` @ track/briefs-v5)
```
| DSP-034 | Plate reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Decay, diffusion, stereo tail and stability; shared module gate below |
| DSP-035 | Room reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Early reflections, decay and room controls; shared module gate below |
| DSP-036 | Hall reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Long decay and diffusion targets; shared module gate below |
```
Also binding here: *"Do not label a hard clipper as lookahead limiter or single comb as full reverb"* — **never relabel the existing ambience comb as a reverb.**

## The core: one original 8-line FDN
Orthogonal mixing matrix, mutually-prime rate-scaled delays, per-line gains **exactly** `10^(-3*d/(RT60*fs))`, damping, input diffusion, decorrelated stereo output. Derive it and put the equations in the contracts. `value = RT60` with per-type ranges.
- `plate_reverb`: dense, no early-reflection stage. (Decay, diffusion, stereo tail, stability.)
- `room_reverb`: adds early reflections plus room controls. (Early reflections, decay, room controls.)
- `hall_reverb`: longest RT60 range. (Long decay, diffusion targets.)

## Required evidence
- `packages/project-engine/CATALOG-REVERBS.md`: catalog IDs, equations (including the gain law above), parameter schema, latency/tail, state format, measured performance budget, limitations.
- Independent native oracle at **44.1/48/88.2/96/192 kHz**, mono + stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection, silence, finite/bounded output; per-kind mutants exiting **42** with `GOLDEN_AUDIO_MISMATCH plate_reverb|room_reverb|hall_reverb`.
- Exported CLAP/VST3/standalone goldens + state round trip via `tests/bc09-batch1-vectors.cjs`.
- Extra measured properties (owner requirement, numbers in your report): **RT60 by Schroeder integration** vs requested value (state error), **echo density**, **stereo decorrelation**, **long-run stability at 384 kHz**.

## Done when
All three gates green plus the four measured properties reported with values, and no reverb is a relabelled comb/ambience prototype.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, measured RT60 / echo-density / decorrelation / stability values, implemented vs verified, open issues. Then stop.
