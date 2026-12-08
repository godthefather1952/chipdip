# DSP library — all 60 named targets and graph engine

Master Plan V4 · planning baseline · 2026-12-06

Current engine contains eleven simple stages, not eleven production-grade modules: gain, low-pass, high-pass, saturation, compressor, peak clipper, gate, feedback delay, tremolo, chorus, comb ambience. Ten map to named target modules as prototypes (peak clipper maps to hard clipping). Comb ambience is an extra prototype, not plate/room/hall reverb. Full-grade target completion must be based on tests, not counting prototypes as finished.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Permanent 60-module catalog
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| DSP-001 | Compressor (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | Threshold/ratio/knee/attack/release; static slope and step timing; shared module gate below |
| DSP-002 | Limiter (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Ceiling and true-peak/lookahead behavior; no unexpected clipping; shared module gate below |
| DSP-003 | Gate (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | Threshold, hysteresis, hold, attack/release; quiet/open tests; shared module gate below |
| DSP-004 | Expander (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Below-threshold slope and envelope timing; shared module gate below |
| DSP-005 | De-esser (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Band-selective gain reduction on sibilant fixtures; shared module gate below |
| DSP-006 | Multiband compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Crossover recombination and independent band envelopes; shared module gate below |
| DSP-007 | Transient shaper (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Attack/sustain changes on transient fixtures; shared module gate below |
| DSP-008 | Upward compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Low-level lift and upper-region unity; shared module gate below |
| DSP-009 | Ducker (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | Sidechain onset/release and attenuation; shared module gate below |
| DSP-010 | Parametric EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Frequency/Q/gain response against analytic target; shared module gate below |
| DSP-011 | Graphic EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Band gains and recombination response; shared module gate below |
| DSP-012 | Low-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | Cutoff/slope, DC and stopband response; shared module gate below |
| DSP-013 | High-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | Cutoff/slope, DC rejection and passband; shared module gate below |
| DSP-014 | Band-pass (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Center frequency and bandwidth response; shared module gate below |
| DSP-015 | Notch filter (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Notch depth and Q; shared module gate below |
| DSP-016 | Low shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Shelf gain and transition; shared module gate below |
| DSP-017 | High shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | Shelf gain and transition; shared module gate below |
| DSP-018 | Saturation (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | Drive curve, THD and level behavior; shared module gate below |
| DSP-019 | Soft clipping (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Smooth transfer and bounded output; shared module gate below |
| DSP-020 | Hard clipping (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | Peak ceiling and transfer symmetry; shared module gate below |
| DSP-021 | Overdrive (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Drive/tone/mix transfer and aliasing budget; shared module gate below |
| DSP-022 | Waveshaper (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Bounded custom curve and interpolation; shared module gate below |
| DSP-023 | Bitcrusher (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Quantization levels and sample hold; shared module gate below |
| DSP-024 | Tube modeling (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | Documented original asymmetric curve and harmonics; shared module gate below |
| DSP-025 | Chorus (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | Delay modulation rate/depth/mix, continuity; shared module gate below |
| DSP-026 | Flanger (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Short delay/feedback sweep; stability; shared module gate below |
| DSP-027 | Phaser (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | All-pass notch motion and phase response; shared module gate below |
| DSP-028 | Tremolo (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | Depth/rate and amplitude envelope; shared module gate below |
| DSP-029 | Vibrato (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Pitch deviation/rate without dry path; shared module gate below |
| DSP-030 | Ring modulation (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Expected sum/difference spectral components; shared module gate below |
| DSP-031 | Rotary speaker (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Modulated stereo amplitude and pitch; shared module gate below |
| DSP-032 | Delay (Delay and reverb) | 1 | P | DSP-SYS-001; PROJECT-009 | Impulse timing/feedback/mix and bounded tail; shared module gate below |
| DSP-033 | Ping-pong delay (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Alternating channel echoes and feedback stability; shared module gate below |
| DSP-034 | Plate reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Decay, diffusion, stereo tail and stability; shared module gate below |
| DSP-035 | Room reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Early reflections, decay and room controls; shared module gate below |
| DSP-036 | Hall reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Long decay and diffusion targets; shared module gate below |
| DSP-037 | Convolution reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Authorized IR output versus reference convolution; shared module gate below |
| DSP-038 | Pitch correction (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Known pitch trajectories, scale, retune and latency; shared module gate below |
| DSP-039 | Pitch shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Semitone shift accuracy and artifact tests; shared module gate below |
| DSP-040 | Harmonizer (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Independent voice intervals and mix; shared module gate below |
| DSP-041 | Formant shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Spectral envelope shift with controlled pitch; shared module gate below |
| DSP-042 | Vocal doubler (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | Delay/detune/width and mono compatibility; shared module gate below |
| DSP-043 | Gain (Utilities) | 1 | P | DSP-SYS-001; PROJECT-009 | Exact dB gain and smoothing; shared module gate below |
| DSP-044 | Pan (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Declared pan law and endpoint routing; shared module gate below |
| DSP-045 | Stereo width (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Mid/side scaling and mono compatibility; shared module gate below |
| DSP-046 | Mono conversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Documented downmix and channel routing; shared module gate below |
| DSP-047 | Polarity inversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Exact sign inversion; shared module gate below |
| DSP-048 | Mixer (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Gain-weighted sum, channel count and headroom; shared module gate below |
| DSP-049 | Splitter (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Bit-equivalent fanout or specified routing; shared module gate below |
| DSP-050 | Crossover (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Band splitting and recombination; shared module gate below |
| DSP-051 | Mid-side processing (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Encode/decode round-trip and independent controls; shared module gate below |
| DSP-052 | DC blocker (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | DC attenuation and passband accuracy; shared module gate below |
| DSP-053 | Oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Frequency, waveform, phase and aliasing; shared module gate below |
| DSP-054 | Sampler (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Authorized sample playback, pitch, loop and envelopes; shared module gate below |
| DSP-055 | Envelope generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | ADSR time and shape; shared module gate below |
| DSP-056 | LFO (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Rate, depth, waveform and sync; shared module gate below |
| DSP-057 | Noise generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Seeded repeatability and spectral statistics; shared module gate below |
| DSP-058 | Wavetable oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Interpolation, pitch and aliasing; shared module gate below |
| DSP-059 | MIDI processor (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Timestamped events, channel and mapping behavior; shared module gate below |
| DSP-060 | Voice manager (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | Polyphony, note allocation and voice stealing; shared module gate below |
## DSP system requirements
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| DSP-SYS-001 | Shared native processing implementation used in preview and export | 1 | P | PROJECT-009 | Same fixtures yield equivalent output in preview and generated plugin |
| DSP-SYS-002 | Multi-parameter modules with units, stable IDs and state | 1 | N | PROJECT-009 | All relevant module controls exposed with validated ranges |
| DSP-SYS-003 | Sample-rate/buffer-size safe processing with reset and finite checks | 1 | P | QA-002 | Test supported rates and blocks, deterministic state reset, silence and extreme values |
| DSP-SYS-004 | No allocation/locks/network/file IO in audio callbacks | 1 | N | SEC-003 | Instrument callback allocations, verify no blocking path |
| DSP-SYS-005 | Smoothing and sample-accurate parameter automation | 2 | N | PROJECT-009 | Bounded discontinuities, sample-offset automation fixture |
| DSP-SYS-006 | Wet/dry and bypass, gain staging and compensation | 2 | N | DSP-SYS-001 | Bypass parity, mix endpoints, latency alignment and gain tests |
| DSP-SYS-007 | Stereo-linked dynamics, multichannel processing and routing | 2 | N | GRAPH-001 | Stereo link preserves image; independent modes explicitly tested |
| DSP-SYS-008 | Oversampling and anti-aliasing | 3 | N | DSP-SYS-003 | Benchmark alias energy and latency across modes |
| DSP-SYS-009 | Modulation matrix, macros, envelopes and audio-rate modulation | 2 | N | GRAPH-001 | Stable mappings, bounded values and sample-rate timing |
| DSP-SYS-010 | Original custom mathematical expressions and C++ modules | 2 | N | CODE-002; SEC-006 | Validate expressions, compile in sandbox, test safe runtime |
| DSP-SYS-011 | SIMD and performance tuning with numerical parity | 4 | N | QA-005 | Scalar/vector comparison and repeatable CPU benchmark |
## Visual DSP routing
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| GRAPH-001 | Typed node graph: input, processing, output; serial edit and validation | 1 | P | PROJECT-001 | Existing chain migrates; invalid ports/cycles rejected |
| GRAPH-002 | Parallel split/merge, nested groups and reordering | 2 | N | GRAPH-001 | Branched gain fixture sums expected signal |
| GRAPH-003 | Sidechains and multiband routing | 2 | N | GRAPH-002 | External control signal drives intended branch only |
| GRAPH-004 | Mid-side and channel-aware routing | 2 | N | GRAPH-002 | Encode/decode and channel parity verified |
| GRAPH-005 | Explicit feedback nodes with delay and stability guards | 3 | N | GRAPH-002; DSP-SYS-003 | Reject zero-delay unsafe cycles; bounded test loops |
| GRAPH-006 | Modulation/MIDI graph and real-time signal monitoring | 2 | N | DSP-SYS-009; AUDIO-004 | Correct timestamp/event routing and meter updates |
| GRAPH-007 | Graph compiler: deterministic order, buffers, latency, export parity | 1 | N | GRAPH-001; DSP-SYS-001 | Compiled serial graph matches existing renderer; branch/latency acceptance as added |
## Shared module gate
Every named module requires a documented original algorithm, precise parameter schema (units/defaults/ranges), finite output, silence behavior, reset, state serialization, automation compatibility, supported sample rates and blocks, latency/tail declaration, quality fixture, and performance budget. Use test rates 44.1/48/96 kHz as baseline, add 88.2/192 and host-supported rates as targets; define acceptance per algorithm. Current prototypes have fixed ratios, times or wet mix as applicable. Do not label a hard clipper as lookahead limiter or single comb as full reverb. Quality thresholds are proposed engineering acceptance criteria to refine with evidence, not measurements already achieved.
