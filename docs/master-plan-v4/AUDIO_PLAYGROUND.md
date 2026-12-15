# Audio Playground

Master Plan V4 · planning baseline · 2026-12-06

Dedicated plugin test bench, not a replacement DAW. Offline PCM16 mono/stereo preview exists; realtime paths are separate acceptance gates.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Audio and MIDI
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| AUDIO-001 | Native test tone, offline WAV import, dry/wet playback | 1 | P | DSP-SYS-001 | Desktop run imports valid PCM16, renders and compares; tests cover malformed WAV |
| AUDIO-002 | Audio file format expansion, loop regions and transport | 2 | N | AUDIO-001 | Decode supported formats safely; loop boundaries repeat exactly |
| AUDIO-003 | Microphone/interface selection and realtime low-latency audio | 2 | N | DSP-SYS-004; SEC-003 | Permission prompt, underrun tests, stable device switching |
| AUDIO-004 | MIDI input, controller mapping and virtual piano | 2 | N | GRAPH-006 | Note on/off, timing and mapping tests; no stuck notes |
| AUDIO-005 | Recording, multitrack audition and plugin chaining | 2 | N | AUDIO-003; GRAPH-002 | Record with consent; mix/routing fixture and playback |
| AUDIO-006 | Waveform, spectrum, oscilloscope, spectrogram and vectorscope | 2 | N | AUDIO-001 | Known signal shows expected peak, time and stereo relationship |
| AUDIO-007 | Peak/RMS/LUFS, clipping and CPU monitoring | 2 | P | QA-005 | Known fixtures verify meters; report pre/post clipping distinctly |
| AUDIO-008 | Latency measurement, compensation and loudness-matched A/B | 2 | N | AUDIO-001; GRAPH-007 | Aligned impulse; matched level within declared tolerance |
| AUDIO-009 | Authorized reference plugin comparison | 3 | N | HOST-005; AUDIO-008 | Same source and settings processed under sandbox; measured comparison |
| AUDIO-010 | Processed audio export, format controls and tail handling | 2 | N | AUDIO-001 | Export chosen format with correct frames, channel count and level |
| AUDIO-011 | Audio-device recovery, realtime controls and resource limits | 4 | N | AUDIO-003; SEC-003 | Device disconnect/reconnect without hang; bounded resources |
Current constraints: PCM16, mono/stereo, 44.1/48/96 kHz, 30 seconds, 12 MiB, per-channel native processing, fixed preview clipping behavior. File access is user-selected. No real-time processing, phase-aligned A/B, microphones or live MIDI are verified yet. WAV tests are green; interactive desktop playback is not independently smoke-tested.
