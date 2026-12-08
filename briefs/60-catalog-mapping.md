# 60-catalog mapping — chipdip v5

Source: `DSP_LIBRARY.md` (Master Plan V4, 2026-12-06) now committed at repo root on this branch.
Status key: `V` verified · `I` implemented, evidence pending · `P` partial/prototype · `B` blocked · `N` not implemented · `O` optional.
Supplementary modules (tilt_eq, 24 dB filters, tape_saturation, sample_rate_reducer, auto_filter, harmonic/stereo tremolo, ambience, studio_* duplicates) are **never** counted toward the 60.

| ID | Requirement | Phase | Status | Lane |
|---|---|---:|---|---|
| DSP-001 | Compressor (Dynamics) | 1 | P | — |
| DSP-002 | Limiter (Dynamics) | 2 | N | — |
| DSP-003 | Gate (Dynamics) | 1 | P | — |
| DSP-004 | Expander (Dynamics) | 2 | N | — |
| DSP-005 | De-esser (Dynamics) | 2 | N | — |
| DSP-006 | Multiband compressor (Dynamics) | 2 | N | unblocks: A7 |
| DSP-007 | Transient shaper (Dynamics) | 2 | N | A9 |
| DSP-008 | Upward compressor (Dynamics) | 2 | N | A9 |
| DSP-009 | Ducker (Dynamics) | 2 | N | unblocks: A7 |
| DSP-010 | Parametric EQ (Equalization and filters) | 2 | N | — |
| DSP-011 | Graphic EQ (Equalization and filters) | 2 | N | A10 |
| DSP-012 | Low-pass (Equalization and filters) | 1 | P | — |
| DSP-013 | High-pass (Equalization and filters) | 1 | P | — |
| DSP-014 | Band-pass (Equalization and filters) | 2 | N | — |
| DSP-015 | Notch filter (Equalization and filters) | 2 | N | — |
| DSP-016 | Low shelf (Equalization and filters) | 2 | N | — |
| DSP-017 | High shelf (Equalization and filters) | 2 | N | — |
| DSP-018 | Saturation (Distortion) | 1 | P | — |
| DSP-019 | Soft clipping (Distortion) | 2 | N | — |
| DSP-020 | Hard clipping (Distortion) | 1 | P | — |
| DSP-021 | Overdrive (Distortion) | 2 | N | — |
| DSP-022 | Waveshaper (Distortion) | 2 | N | — |
| DSP-023 | Bitcrusher (Distortion) | 2 | N | — |
| DSP-024 | Tube modeling (Distortion) | 2 | N | — |
| DSP-025 | Chorus (Modulation) | 1 | P | — |
| DSP-026 | Flanger (Modulation) | 3 | N | — |
| DSP-027 | Phaser (Modulation) | 3 | N | — |
| DSP-028 | Tremolo (Modulation) | 1 | P | — |
| DSP-029 | Vibrato (Modulation) | 3 | N | — |
| DSP-030 | Ring modulation (Modulation) | 3 | N | — |
| DSP-031 | Rotary speaker (Modulation) | 3 | N | A11 |
| DSP-032 | Delay (Delay and reverb) | 1 | P | A11 |
| DSP-033 | Ping-pong delay (Delay and reverb) | 3 | N | A11 |
| DSP-034 | Plate reverb (Delay and reverb) | 3 | N | A12 |
| DSP-035 | Room reverb (Delay and reverb) | 3 | N | A12 |
| DSP-036 | Hall reverb (Delay and reverb) | 3 | N | A12 |
| DSP-037 | Convolution reverb (Delay and reverb) | 3 | N | — |
| DSP-038 | Pitch correction (Pitch and vocals) | 3 | N | — |
| DSP-039 | Pitch shifting (Pitch and vocals) | 3 | N | — |
| DSP-040 | Harmonizer (Pitch and vocals) | 3 | N | — |
| DSP-041 | Formant shifting (Pitch and vocals) | 3 | N | — |
| DSP-042 | Vocal doubler (Pitch and vocals) | 3 | N | — |
| DSP-043 | Gain (Utilities) | 1 | P | — |
| DSP-044 | Pan (Utilities) | 2 | N | A8 |
| DSP-045 | Stereo width (Utilities) | 2 | N | — |
| DSP-046 | Mono conversion (Utilities) | 2 | N | A8 |
| DSP-047 | Polarity inversion (Utilities) | 2 | N | A8 |
| DSP-048 | Mixer (Utilities) | 2 | N | unblocks: A7 |
| DSP-049 | Splitter (Utilities) | 2 | N | unblocks: A7 |
| DSP-050 | Crossover (Utilities) | 2 | N | unblocks: A7 |
| DSP-051 | Mid-side processing (Utilities) | 2 | N | A8 |
| DSP-052 | DC blocker (Utilities) | 2 | N | — |
| DSP-053 | Oscillator (Instruments and MIDI) | 3 | N | — |
| DSP-054 | Sampler (Instruments and MIDI) | 3 | N | — |
| DSP-055 | Envelope generator (Instruments and MIDI) | 3 | N | — |
| DSP-056 | LFO (Instruments and MIDI) | 3 | N | — |
| DSP-057 | Noise generator (Instruments and MIDI) | 3 | N | — |
| DSP-058 | Wavetable oscillator (Instruments and MIDI) | 3 | N | — |
| DSP-059 | MIDI processor (Instruments and MIDI) | 3 | N | — |
| DSP-060 | Voice manager (Instruments and MIDI) | 3 | N | — |

Counts at this baseline: **60 rows**, 10 `P` (prototype), 50 `N` (not implemented), 0 `V`.
Lanes assigned by this brief set cover **13 modules** for full-grade work (A8 4, A9 2, A10 1, A11 3, A12 3); A7 unblocks 5 more (006, 009, 048, 049, 050).
The eleven legacy prototype stages remain prototypes until their own gate passes — a passing unit test is not end-to-end acceptance.

## Evidence per lane

| Lane | Modules | Acceptance line to satisfy |
|---|---|---|
| A8 | DSP-044, 046, 047, 051 | Declared pan law and endpoint routing; documented downmix and channel routing; exact sign inversion; encode/decode round-trip and independent controls |
| A9 | DSP-007, 008 | Attack/sustain changes on transient fixtures; low-level lift and upper-region unity |
| A10 | DSP-011 (+ DSP-SYS-002) | Band gains and recombination response; all relevant controls exposed with validated ranges |
| A11 | DSP-031, 032, 033 | Modulated stereo amplitude and pitch; impulse timing/feedback/mix and bounded tail; alternating channel echoes and feedback stability |
| A12 | DSP-034, 035, 036 | Decay, diffusion, stereo tail and stability; early reflections, decay and room controls; long decay and diffusion targets |
| A7 | GRAPH-002 (+GRAPH-007, unblocks 006/009/048/049/050) | Branched gain fixture sums expected signal; compiled serial graph matches existing renderer |
| A9-A12 all | shared module gate | `DSP_LIBRARY.md` §Shared module gate, verbatim in `RULES.md` |
