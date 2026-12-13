# DSP catalog traceability matrix (60 permanent IDs)

Workstream W03. Reconciled against consolidated alpha d795381 on 2026-12-13; held lane SHAs from amended W03 handoff (not accepted). Source rows: `docs/master-plan-v4/DSP_LIBRARY.md` and `briefs/60-catalog-mapping.md` on `track/briefs-v5` (03ecf86).
Baseline: `develop` ea02814 (46 registry kinds). Consolidated source: `track/creator-windows-consolidated-integration` @ d795381, 59 registry kinds. Formal per-ID verification remains open.
Registry count is not catalog completion. Rows count permanent IDs, never registry entries; supplementary kinds (tilt_eq, lowpass_24/highpass_24, resonant_* as variants, tape_saturation, sample_rate_reducer, auto_filter, harmonic_tremolo, stereo_tremolo, auto_pan, ambience, studio_* duplicates) never count toward the 60.

## Status key

- **V** verified: shared module gate met (documented algorithm, schema, finite/silence/reset, state, automation, 44.1/48/88.2/96/192 kHz oracle, latency/tail, quality fixture, performance budget) and preview-vs-export parity at 44.1/48/96 kHz on a CI-green integrated commit. **No ID meets this today.**
- **I** implemented on the integration branch with native oracle tests and mutants; full gate evidence still pending (missing one or more of: CATALOG contract, 88.2/192 kHz, performance budget, CI on the integrated SHA).
- **P** partial or prototype: fixed ratios/depths/times, missing a control named by the acceptance line, legacy prototype, or implemented only on a held (red) branch.
- **N** not implemented anywhere reachable.

Column "export parity": CLAP/VST3/standalone goldens with mutants via `tests/bc09-batch1-vectors.cjs` (AUv2 fixtures updated, runs deferred to macOS). "legacy" = frozen BC08 12-binary CLAP/VST3 goldens. "state only" = V4 state fixtures across formats without per-kind audio golden.

## Matrix

| ID | Name | Kind(s) | Owner | Branch / SHA | Params | Tests | Export parity | Status |
|---|---|---|---|---|---|---|---|---|
| DSP-001 | Compressor | compressor (legacy), studio_compressor | D02 | Held D02 @ 8e7bea9; knee | threshold, ratio, attack, release, makeup, mix; no knee | bc09_batch2_golden/defect_studio_compressor, v4 state | state only (V4) | P (held; independent review and integration outstanding) |
| DSP-002 | Limiter | limiter (legacy hard clip), lookahead_limiter | BC09-02 | develop ea02814 | ceiling, release, mix; fixed 1 ms lookahead | bc09_batch2_*_lookahead_limiter | state only (V4) | P (sample-peak, no true-peak) |
| DSP-003 | Gate | gate (legacy), studio_gate | D02 | Held D02 @ 8e7bea9; hold | threshold, attack, release, range, mix; fixed 3 dB hysteresis, no hold | bc09_batch2_*_studio_gate | state only (V4) | P (held; independent review and integration outstanding) |
| DSP-004 | Expander | downward_expander | BC09-02 | develop ea02814 | threshold, ratio, attack, release, range, mix | bc09_batch2_*_downward_expander | state only (V4) | I |
| DSP-005 | De-esser | de_esser | D02 | Held D02 @ 8e7bea9; split-band | threshold, frequency, range, attack, release, mix | bc09_batch2_*_de_esser | CLAP/VST3/standalone | P (held; independent review and integration outstanding) |
| DSP-006 | Multiband compressor | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; multiband candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-007 | Transient shaper | transient_shaper | A9 | merged d40e8eb (A9 ed59216) | attack dB, sustain dB (gain slot), mix | bc09_catalog_dynamics_golden/defect_transient_shaper (44.1–768 kHz) | CLAP/VST3/standalone + V4 state | I |
| DSP-008 | Upward compressor | upward_compressor | A9 | merged d40e8eb (A9 ed59216) | threshold, ratio, attack, release, range (0–24 dB), mix | bc09_catalog_dynamics_*_upward_compressor | CLAP/VST3/standalone + V4 state | I |
| DSP-009 | Ducker | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; ducker candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-010 | Parametric EQ | parametric_bell | BC09-01 | develop ea02814 | frequency, gain, Q, mix (single band) | bc09_batch1_*_parametric_bell, gain/Q defects | CLAP/VST3/standalone | P (one band) |
| DSP-011 | Graphic EQ | graphic_eq | A10 | integrated d795381; earlier held checkpoint superseded | 8 bands ±12 dB, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-012 | Low-pass | lowpass (legacy), resonant_lowpass, lowpass_24 | BC09-02 | develop ea02814 | cutoff, Q, mix | bc09_batch2_*_resonant_lowpass/lowpass_24 | CLAP/VST3/standalone | I |
| DSP-013 | High-pass | highpass (legacy), resonant_highpass, highpass_24 | BC09-02 | develop ea02814 | cutoff, Q, mix | bc09_batch2_*_resonant_highpass/highpass_24 | CLAP/VST3/standalone | I |
| DSP-014 | Band-pass | bandpass | BC09-01 | develop ea02814 | frequency, Q, mix | bc09_batch1_*_bandpass | CLAP/VST3/standalone | I |
| DSP-015 | Notch | notch | BC09-01 | develop ea02814 | frequency, Q, mix | bc09_batch1_*_notch | CLAP/VST3/standalone | I |
| DSP-016 | Low shelf | low_shelf | BC09-01 | develop ea02814 | frequency, gain, Q, mix | bc09_batch1_*_low_shelf | CLAP/VST3/standalone | I |
| DSP-017 | High shelf | high_shelf | BC09-01 | develop ea02814 | frequency, gain, Q, mix | bc09_batch1_*_high_shelf | CLAP/VST3/standalone | I |
| DSP-018 | Saturation | saturation (legacy) | BC08 | develop ea02814 | drive (value only) | native_dsp, legacy render golden | legacy | P (prototype) |
| DSP-019 | Soft clipping | soft_clipper | BC09-03 | develop ea02814 | ceiling dB, mix | bc09_batch3_*_soft_clipper | CLAP/VST3/standalone | I |
| DSP-020 | Hard clipping | hard_clipper | BC09-03 | develop ea02814 | ceiling dB, mix | bc09_batch3_*_hard_clipper | CLAP/VST3/standalone | I |
| DSP-021 | Overdrive | overdrive | BC09-03 | develop ea02814 | drive, mix; no tone, no oversampling | bc09_batch3_*_overdrive | CLAP/VST3/standalone | P (no tone, aliasing budget undefined) |
| DSP-022 | Waveshaper | waveshaper | BC09-03 | develop ea02814 | amount, mix; fixed curve family | bc09_batch3_*_waveshaper | CLAP/VST3/standalone | P (no custom curve) |
| DSP-023 | Bitcrusher | bitcrusher | BC09-03 | develop ea02814 | bit depth, mix (sample hold only in supplementary sample_rate_reducer) | bc09_batch3_*_bitcrusher | CLAP/VST3/standalone | P (no sample hold) |
| DSP-024 | Tube modeling | tube_saturation | BC09-03 | develop ea02814 | drive, mix; documented asymmetric curve | bc09_batch3_*_tube_saturation | CLAP/VST3/standalone | I |
| DSP-025 | Chorus | chorus (legacy) | BC08 | develop ea02814 | rate, mix; fixed depth | native_dsp, legacy golden | legacy | P (prototype) |
| DSP-026 | Flanger | flanger | BC09-04 | develop ea02814 | rate, mix; fixed depth, feedback 0.5 | bc09_batch4_*_flanger | CLAP/VST3/standalone | I |
| DSP-027 | Phaser | phaser | BC09-04 | develop ea02814 | rate, mix; 4 all-pass stages | bc09_batch4_*_phaser | CLAP/VST3/standalone | I |
| DSP-028 | Tremolo | tremolo (legacy) | BC08 | develop ea02814 | rate, mix; fixed depth | native_dsp, legacy golden | legacy | P (prototype) |
| DSP-029 | Vibrato | vibrato | BC09-04 | develop ea02814 | rate, mix; fixed deviation | bc09_batch4_*_vibrato | CLAP/VST3/standalone | P (deviation not a control) |
| DSP-030 | Ring modulation | ring_modulator | BC09-04 | develop ea02814 | carrier Hz, mix | bc09_batch4_*_ring_modulator | CLAP/VST3/standalone | I |
| DSP-031 | Rotary speaker | rotary_speaker | A11 | integrated d795381; earlier held checkpoint superseded | rate, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-032 | Delay | feedback_delay (legacy delay preserved) | BC08 / A11 | integrated d795381; earlier held checkpoint superseded | time ms, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-033 | Ping-pong delay | ping_pong_delay | A11 | integrated d795381; earlier held checkpoint superseded | time 10–1000 ms, feedback 0–.95, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-034 | Plate reverb | plate_reverb | A12 | merged (A12 2bf4ef9) | RT60 .2–6 s, damping, mix | bc09_catalog_reverb_golden/defect_plate_reverb (44.1–768 kHz) | CLAP/VST3/standalone + V3 state | I |
| DSP-035 | Room reverb | room_reverb | A12 | merged (A12 2bf4ef9) | RT60 .15–3 s, damping, mix; fixed geometry | bc09_catalog_reverb_*_room_reverb | CLAP/VST3/standalone + V3 state | I |
| DSP-036 | Hall reverb | hall_reverb | A12 | merged (A12 2bf4ef9) | RT60 .5–12 s, damping, mix | bc09_catalog_reverb_*_hall_reverb | CLAP/VST3/standalone + V3 state | I |
| DSP-037 | Convolution reverb | — (ambience is a comb prototype, supplementary) | D10 | Held D10 @ 34324a1; FFT convolution; performance failure | — | — | — | P (held; independent review and integration outstanding) |
| DSP-038 | Pitch correction | Held implementation (not in alpha) | D11 | Held D11 @ 64cef1d; pitch correction | — | — | — | P (held; independent review and integration outstanding) |
| DSP-039 | Pitch shifting | Held implementation (not in alpha) | D11 | Held D11 @ 64cef1d; pitch shifting | — | — | — | P (held; independent review and integration outstanding) |
| DSP-040 | Harmonizer | Held implementation (not in alpha) | D12 | Held D12 @ a0c5752; harmony | — | — | — | P (held; independent review and integration outstanding) |
| DSP-041 | Formant shifting | Held implementation (not in alpha) | D12 | Held D12 @ a0c5752; formant | — | — | — | P (held; independent review and integration outstanding) |
| DSP-042 | Vocal doubler | Held implementation (not in alpha) | D12 | Held D12 @ a0c5752; doubling | — | — | — | P (held; independent review and integration outstanding) |
| DSP-043 | Gain | gain (legacy) | BC08 | develop ea02814 | dB, mix | native_dsp, legacy golden | legacy | P (prototype) |
| DSP-044 | Pan | pan | A8 | integrated d795381; earlier held checkpoint superseded | position -1..1, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-045 | Stereo width | stereo_width | BC09-01 | develop ea02814 | width 0–2, mix | bc09_batch1_*_stereo_width | CLAP/VST3/standalone | I |
| DSP-046 | Mono conversion | mono | A8 | integrated d795381; earlier held checkpoint superseded | mode 0–2, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-047 | Polarity inversion | polarity_invert | A8 | integrated d795381; earlier held checkpoint superseded | mode 0–3, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-048 | Mixer | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; mixer candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-049 | Splitter | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; splitter candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-050 | Crossover | Held implementation (not in alpha) | D04 | Held D04 @ 0b7257c; crossover candidate; graph dependency | — | — | — | P (held; independent review and integration outstanding) |
| DSP-051 | Mid-side processing | mid_side | A8 | integrated d795381; earlier held checkpoint superseded | mid dB, side dB, mix | Integrated Windows/Linux CI: d795381; per-ID evidence audit outstanding | Integrated export suite; per-ID parity audit outstanding | I (integrated kind; full permanent-ID gate pending) |
| DSP-052 | DC blocker | dc_blocker | BC09-01 | develop ea02814 | cutoff 5–100 Hz, mix | bc09_batch1_*_dc_blocker | CLAP/VST3/standalone | I |
| DSP-053 | Oscillator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; oscillator | — | — | — | P (held; independent review and integration outstanding) |
| DSP-054 | Sampler | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; sampler | — | — | — | P (held; independent review and integration outstanding) |
| DSP-055 | Envelope generator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; ADSR | — | — | — | P (held; independent review and integration outstanding) |
| DSP-056 | LFO | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; LFO | — | — | — | P (held; independent review and integration outstanding) |
| DSP-057 | Noise generator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; noise | — | — | — | P (held; independent review and integration outstanding) |
| DSP-058 | Wavetable oscillator | Held implementation (not in alpha) | D13 | Held D13 @ d9e3f92; wavetable | — | — | — | P (held; independent review and integration outstanding) |
| DSP-059 | MIDI processor | Held implementation (not in alpha) | D14 | Held D14 @ 62853e9; MIDI | — | — | — | P (held; independent review and integration outstanding) |
| DSP-060 | Voice manager | Held implementation (not in alpha) | D14 | Held D14 @ 62853e9; voice manager | — | — | — | P (held; independent review and integration outstanding) |

## Totals (by permanent ID, integration branch head)

| Status | Count | IDs |
|---|---:|---|
| V | 0 | none |
| I | 21 | 004, 005, 007, 008, 012, 013, 014, 015, 016, 017, 019, 020, 024, 026, 027, 030, 034, 035, 036, 045, 052 |
| P | 20 | 001, 002, 003, 010, 011, 018, 021, 022, 023, 025, 028, 029, 031, 032, 033, 043, 044, 046, 047, 051 |
| N | 19 | 006, 009, 037, 038, 039, 040, 041, 042, 048, 049, 050, 053, 054, 055, 056, 057, 058, 059, 060 |
| Total | 60 | |

Of the 20 P rows, 7 are P only because their implementation sits on a held branch (A8: 044, 046, 047, 051; A10: 011; A11: 031, 033). Once those branches are green and merged they become I candidates.

Differences from the `briefs/60-catalog-mapping.md` baseline (10 P / 50 N): that table marked rows N even where develop ea02814 already had a registry kind with native oracle and export goldens (for example 014–017, 019, 020, 045, 052). This matrix grades those I. None is V, because no kind has the full shared-module-gate evidence: 88.2/192 kHz, a performance budget and a CATALOG contract for the BC09 batches, plus CI on an integrated SHA.

## Held branches (not merged)

| Lane | Head | Reason held |
|---|---|---|
| A8 | 5fb18ab | `desktop-qa` designer job fails on Windows in A8's own new DSP-051 designer check: the click on the stage remove button times out because `aside.library` intercepts it. Linux passes. The branch is also based on 4a68ac3, not ea02814. |
| A10 | 2832a66 | `ci` npm test and `vst3-export` golden-native are red on Linux and Windows. The `bc09_*_a10eqgood/mutant` vectors fail with `invalid vector header`, and `bc09_block_chain` aborts. This needs A10 work. |
| A11 | ed98ae7 | `ci` npm test is red: `bc09-registry.test.cjs` expects 22 parameter IDs and gets 23. A11 adds a `feedback` parameter to the legacy `delay` kind, which changes the exported parameter set of existing legacy projects. This needs an owner and A11 decision on state compatibility, not an integrator edit. |
