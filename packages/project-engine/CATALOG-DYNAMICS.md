# A9 / D03 — DSP-007 transient shaper and DSP-008 upward compressor

Base ea028141. Both kinds were absent from the 46-stage accepted registry. A9's existing brief reserves the two new kinds first in the A9–A12 append order. Branch-local total 48, not verified catalog count. No new global Parameter enum slots: transient attack uses value, sustain uses existing gain (same dB bounds), internally mapped into the existing dynamics Settings makeup field for this kind only. Upward uses value, mix, ratio, attack, release, range. Integrator must reconcile shared registry count/order with A8 and D02 without changing historical per-module IDs or state bytes. No added dependency or new exported header.

## Parameter schema (all continuous, 5 ms existing shared automation)
| Kind | Key | Unit | Min | Max | Default | Step |
|---|---|---|---:|---:|---:|---:|
| transient_shaper | value (attack amount) | dB | -18 | 18 | 0 | .1 |
| transient_shaper | mix | ratio | 0 | 1 | 1 | .01 |
| transient_shaper | gain (sustain amount) | dB | -18 | 18 | 0 | .1 |
| upward_compressor | value (threshold) | dB | -60 | 0 | -30 | .1 |
| upward_compressor | mix | ratio | 0 | 1 | 1 | .01 |
| upward_compressor | ratio | ratio | 1 | 20 | 4 | .1 |
| upward_compressor | attack | ms | .1 | 100 | 10 | .1 |
| upward_compressor | release | ms | 5 | 1000 | 100 | 1 |
| upward_compressor | range | dB | 0 | 24 | 12 | .1 |

## Equations and behavior
Linked detector p=max(abs(L),abs(R)); mono uses abs(x). Transient fast and slow absolute envelopes are first-order one-poles with fixed 1 ms and 30 ms time constants respectively, E[n]=p+(E[n-1]-p)exp(-1000/(Fs*tau)). Divide the positive difference of fast minus slow (onset) and slow minus fast (tail) by max(fast,slow,1e-12). Only one weight is positive at a time. Gain dB is attackAmount*onset+sustainAmount*tail, bounded to [-18,18]. Constant steady input tends to unity. Independent control of rising and falling envelopes, not a claim of source separation. Neutral 0/0 and mix=0 preserve sample bits; envelopes keep running. 

Upward compression uses linked instantaneous level D=20log10(p), threshold T, ratio R. For p<=1e-5 (-100 dBFS), or p>=10^(T/20), or ratio=1 or range=0: reset lift to zero and return dry exactly. Otherwise target=min(range,(T-D)*(1-1/R))*clamp((D+100)/20,0,1). Floor taper is -100 to -80 dBFS; upper and noise-floor unity is immediate, so crossing either boundary may cause a gain discontinuity. Attack is time constant for increasing lift, release for decreasing lift below threshold. Lift evolves as target+(previous-target)*exp(-1000/(Fs*tau)); clamp to [0,range] even if automated range shrinks. Silence never generates output, floor rejects very-low-level noise boost, no claim of noise removal. Lift range bounds gain, not output peak (not a limiter). Both modules use dry+(wet-dry)*mix, with exact endpoints.

## Shared path and limits
Both routed through existing BlockChain/dynamics Processor, preview CLI and existing generated CLAP/VST3/AUv2/standalone adapters; public state is V2 project schema / V4 native dynamics record ABI with stable existing key hash and per-module ID. Older states use existing migration policy: new dynamics mix=0 and canonical default controls. V4 rejects missing/invalid records. No history serialized; reset clears envelopes/lift. Zero algorithmic latency, zero audio tail (multiplicative processing cannot produce sound from zero input), no buffer allocations or external I/O in callback. Stereo shares one gain; no external sidechain. Benchmark budget 2000 ns/stereo frame at 192 kHz per single module (median of 5 passes x 1024 blocks x 257 frames including fill and validation). This is a proposed conservative single-core regression ceiling, not a measured host CPU claim. No public guarantee of finite output for arbitrary DBL_MAX input: normalized bounded audio is the contract. 

Native tests run 44.1/48/88.2/96/192/384/768 kHz mono/stereo with independent oracle (absolute error <=2e-10), 5 ms automation at offset 17, irregular blocks, bit-exact partitions, reset, invalid event and input atomicity, exact neutral/dry/bypass, transient click+tail quality and upward 7.5 dB lift and immediate upper/noise-floor unity. Deliberate production mutants must fail numerically with exact module marker/exit 42. CI and exported evidence must be recorded before acceptance; macOS execution deferred.
