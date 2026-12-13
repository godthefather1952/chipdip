# D02 — Core dynamics catalog (DSP-001 through DSP-005)

Baseline ea028141. Original CHIPDIP shared native processor in native/src/dynamics.hpp. Opt-in native-core slice, not public schema or export acceptance. Existing eight-field Settings aggregate construction, published parameter IDs, defaults, V4 states and legacy stages are preserved by design; regression results pending.

| ID | Existing kind | Audit / remaining work |
|---|---|---|
| DSP-001 | studio_compressor | Linked hard knee, threshold/ratio/attack/release/makeup already implemented. Optional soft knee now native; public control/state pending. |
| DSP-002 | lookahead_limiter | Genuine 1 ms sample-peak limiter, not clipping. True-peak behavior and latency contract depend on DSP-SYS-008/D06. |
| DSP-003 | studio_gate | Fixed 3 dB hysteresis, no hold. Optional hysteresis and hold now native; public controls/state pending. |
| DSP-004 | downward_expander | Hard-knee downward slope, opening/closing time constants, stereo linking and range; existing native curve evidence. Exported evidence reconciliation remains. |
| DSP-005 | de_esser | Existing filtered detector drives broadband gain. Optional complementary split-band output now native; public mode/state pending. |

## Existing public parameters (unchanged)

Wet mix 0–1 default 1, step .01, existing continuous controls use 5 ms ramps. Threshold/ceiling step .1 dB; ratio .1; attack .1 ms; release 1 ms; makeup .1 dB; range .1 dB; detector frequency 1 Hz. Exact registry canonical.

- Compressor threshold −60…0 dB (−18), ratio 1…20 (4), attack .1…100 ms (10), release 5…1000 ms (100), makeup −12…24 dB (0).
- Limiter ceiling −24…0 dB (−1), release 5…1000 ms (100), lookahead fixed ceil(.001 Fs) samples.
- Gate threshold −80…0 dB (−45), attack .1…100 ms (2), release 5…1000 ms (100), range 0…80 dB (80).
- Expander threshold −80…0 dB (−35), ratio 1…8 (2), attack .1…100 ms (10), release 5…1000 ms (100), range 0…80 dB (60).
- De-esser threshold −60…0 dB (−30), detector 2000…12000 Hz (6000), attack .1…100 ms (2), release 5…1000 ms (60), range 0…80 dB (12).

## Opt-in native settings / proposed public contract (no global IDs reserved)

| Field | Meaning | Range / default / proposed step |
|---|---|---|
| kneeDb | Compressor transition width | 0…24 dB / 0 / .1 |
| hysteresisDb | Closing threshold below opening threshold | 0…24 dB / 3 / .1 |
| holdMs | Consecutive time below closing threshold | 0…2000 ms / 0 / 1 |
| splitBand | Complementary high-band output mode | false/true / false / discrete |

Future continuous controls require shared 5 ms automation; discrete mode requires explicit transition policy (not inherently click-free). These fields are NOT accepted by public project/state/host adapters. V5 must allocate stable IDs, resolve parameter capacity, approve versioned state migration (old states default to 0/3/0/false), and wiring.

### Algorithms

Let D=detector level in dB, T=threshold, R=ratio, K=knee width, x=D−T, a=1−1/R. Compressor target reduction is 0 below −K/2, −a(x+K/2)^2/(2K) inside, −ax above K/2. K=0 retains original hard knee. Output gain is smoothed dB reduction plus makeup; mix is dry plus wet difference. Expander target is −min(range,max(0,T−D)(R−1)). Gate opens at D≥T; closes when D<T−hysteresis for N+1 consecutive frames, holding the first N=ceil(Fs holdMs/1000) frames; any frame at or above closing threshold interrupts countdown. Closed gate requires opening threshold. Default 3 dB/0 ms retains old transition. Attack on opening and release on closing for gate/expander, opposite for compressor/de-esser. Envelope g[n]=target+(g[n−1]−target) exp(−1000/(Fs tauMs)), 63.2% step in one tau.

De-esser uses per-channel first-order low-pass with pole exp(−2πfc/Fs); high=original−low. Linked maximum absolute high component sets bounded 4:1 reduction. Optional split wet=low+high·gain; gain=1 gives exact identity. Original broadband mode multiplies entire signal by gain. Complementary first-order split, not brickwall isolation; low-frequency gain can vary during high-band attenuation due to crossover overlap.

Limiter uses maximum sample magnitude across both channels and inclusive lookahead window, instant linked gain reduction, exponential release. Wet-only sample ceiling holds; wet/dry blend may exceed ceiling. No true-peak claim: reconstructed between-sample amplitude may exceed samples. Shared oversampler must specify interpolation filter, ratio, detector delay, gain alignment, output reconstruction peak reference, tolerance, ceiling margin, preallocated memory and host latency. Do not alter limiter until D06/V5 approve compatibility contract.

## Real-time, state and performance

New fields add scalar state only, no allocations/locks/I/O in process; same native processor used by preview/export, new controls unwired. Zero algorithmic latency except limiter ceil(Fs/1000) frames with aligned dry/bypass. Memoryless gain paths have no audio tail; split de-esser has decaying one-pole residual; numerical tail policy required before export. Reset clears reduction, detector, hold and history. Invalid settings/nonfinite blocks reject atomically. Stereo shares gain.

Budget: preallocated single stereo processor, median five passes of 1024 × 257 frames at 192 kHz, including fill and validation, ≤2000 ns/frame (≤38.4% one core at 192 kHz). Conservative regression ceiling, not measured production-host CPU or full-chain budget. Tests print timings; record verified measurements from CI.

## Evidence

- Existing BC09-02 native curves, mutations, sample-peak limiter and exported host fixtures intact.
- New catalog_core_dynamics.cpp: independent soft-knee slope/time constants, gate hold/hysteresis schedule, split/broadband direct-form HP oracle, equal-amplitude 250 Hz/9 kHz discrimination (low within .1 dB, high attenuation ≥2 dB), mono/stereo, 44.1/48/88.2/96/192/384/768 kHz, reset, partition invariance, dry identity, rejection and benchmark. Absolute oracle tolerance 2e-10.
- Three dedicated production mutants must exit 42 with kind marker. Existing regression must remain green. Public automation/state/export for new controls, true peak, and AUv2 execution explicitly outstanding. No ID marked V.
