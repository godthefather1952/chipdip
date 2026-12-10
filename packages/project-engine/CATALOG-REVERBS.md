# A12 / D09 — original algorithmic reverbs

Accepted base ea028141e93bc029cce458f35bc4dababdf4f3f0. All three named catalog rows absent on base; existing comb ambience unchanged. Implement shared eight-line FDN in native/src/catalog_reverb.hpp, used once per mono/stereo BlockChain module in desktop WAV/tone preview and generated CLAP/VST3/AU/standalone. No convolution or D08 delay-interface change. Branch-local registry append plate_reverb, room_reverb, hall_reverb; integrator must reconcile A9→A10→A11→A12 order. A12 reserved slot damping=18 after A10 slots 10–16 and A11 feedback=17. No other global allocation, no change to existing IDs or the 96 active parameter cap.

| ID | Status | Topology |
|---|---|---|
| DSP-034 | I (kernel locally tested; integrated gate pending) | Dense plate: 3 input allpasses, short mutually-prime FDN delays, no separate early reflections |
| DSP-035 | I (kernel locally tested; integrated gate pending) | Small room: 4 timed, signed and cross-channel early reflections, 1 input allpass, short/mid FDN |
| DSP-036 | I (kernel locally tested; integrated gate pending) | Hall: 23 ms predelay, 2 input allpasses, long FDN lines and decay |

## Parameters and state

| Kind | value RT60 in seconds min/default/max | step |
|---|---|---|
| plate_reverb | .2 / 1.8 / 6 | .01 |
| room_reverb | .15 / .7 / 3 | .01 |
| hall_reverb | .5 / 3.5 / 12 | .01 |

Damping is dimensionless 0–1, default .35 step .01. Mix 0–1 default 1 step .01. All use 5 ms ramps, round(Fs*.005) frames, first increment on event sample, host immediate events respected. No time-dependent allocation. Decay control is nominal undamped RT60; stronger damping intentionally shortens high-band decay. Room controls decay, damping and mix; room geometry/reflection levels fixed (not variable size or source distance). Namespaced parameter IDs and V2 project defaults/validation. Reverb exports use existing extended native state revision 3 (or existing revision 4 if dynamics present); no historical reverb presets existed, new V3/V4 states require all known parameters. Other state versions and legacy module bytes unchanged; no new global state revision here. D08 proposes a separate feedback-state revision, requiring integrator coordination. State stores settings only, not delay/history. Existing 96 active control cap. Native --v2-reverb CLI adds damping after frequency, retains old CLI variants; V5 must reconcile D08 feedback and A10 graphic-band CLI/ModuleConfig fields, registry counts and shared test/template changes.

## Original equations and distinct topology

Let rate Fs, RT60 T, nominal line times in ms:
plate [11,13,17,19,23,29,31,37]; room [13,17,21,25,29,31,37,41]; hall [37,43,53,61,71,79,89,101]. Each D_i is smallest prime >= round(Fs*ms/1000) and > previous D; all 8 pairwise coprime. No delay-time automation (geometry fixed). Allocate exactly sum(D_i) plus per-channel diffusion/early/predelay histories at preparation.

Input allpass per stage: w[n]=x[n]+.55*w[n-A]; y[n]=w[n-A]-.55*w[n]. Equivalent independent oracle y[n]=-.55*x[n]+x[n-A]+.55*y[n-A]. Plate A=[2.1,3.7,5.3] ms; room A=[2.9]; hall A=[4.3,7.1] with 23 ms predelay before diffusion. Room early reflection taps on original input at [3.1,5.9,11.3,17.7] ms and gains [.32,.22,-.15,.11], second/fourth from opposite channel, mono uses same channel. Plate no explicit early stage. Hall no discrete early stage; intentional predelay and longer FDN propagation.

H_ij=(-1)^popcount(i&j)/sqrt(8), normalized 8x8 Walsh-Hadamard, H^T H=I. Read t_i[n]=w_i[n-D_i] before writing any line. One-pole damping p_i[n]=p_i[n-1]+a*(t_i[n]-p_i[n-1]), a=1-exp(-2*pi*3000/Fs). b_i=(1-damping)*t_i+damping*p_i. Per-line feedback gain g_i=10^(-3*D_i/(T*Fs)) exactly; applied to the corresponding delayed signal before orthogonal mixing. Write w_i[n]=sum_j H_ij*g_j*b_j + .35*(H_0i*diffusedL+H_3i*diffusedR). Late wet outputs .6*sum_i H_5i*t_i and .6*sum_i H_6i*t_i, add room early reflections. Mix wet/dry with exact endpoints. Mono injects only L and returns left mic; mono early cross taps use own input. Stereo injection/projection are distinct orthonormal vectors, no copied mono tail.

Fixed-parameter stability: each delay has unit induced l2 gain, damping blend has <=1 induced l2 gain, H orthogonal, max(g_i)<1 throughout control ranges. Small-gain condition holds for constant settings; time-varying trajectories tested, no universal arbitrary-automation proof claimed. Undamped RT60 law follows one traversal attenuation and orthogonal mixing; integrated measured decay uses Schroeder fit rather than trusting the coefficient. Feedback energy is bounded for bounded-energy excitation; no hard clipping or brickwall limiter, normalized audio headroom required. Arbitrary DBL_MAX input not guaranteed finite by existing shared engine.

## Resource, latency and tails

Native 8–768 kHz mono/stereo, existing 8192 frames/4096 events, per-chain 8M history cap counts shared lines once plus per-channel histories. No callback allocations/locks/I/O; gains cached until T changes, no extra history resize. Reset clears all buffers, damping memory, cursor positions, existing ramps finish at target. Intentional acoustic propagation is not compensation latency: algorithmic latency 0; bypass/mix=0 exact input and tail advances. Reverb tails asymptotic, host VST3/AU conservatively reports infinite tail. CLAP has no dedicated tail extension currently. At undamped constant T, decay nominal -60 dB per T, -120 dB per 2T and -240 dB per 4T; finite truncation is not promised. Hall T max 12 s; longer tail may be audible beyond preview's fixed duration. No arbitrary third-party plugin, paid service or workflow changes.

## Acceptance thresholds (set before integrated run)

- Independent dense-matrix, absolute-history difference equation oracle on real BlockChain, 44.1/48/88.2/96/192/384/768 kHz x mono/stereo, <=2e-8 absolute sample error, uneven blocks (73/257), sample offset 5ms ramp on T/damping/mix, partition exact, atomic invalid batch/input, reset fresh, dry/bypass exact, silence. Existing scalar legacy parity tests unchanged for all existing stages; new shared stereo kernels have their own oracle. Extend allocation test to damping.
- Quality: Schroeder integrated squared stereo IR, least-squares dB/time fit -5..-35 dB, extrapolate -60 dB; relative error <=8% plate/hall, <=12% room. Test default at five rates and maximum T at 48k. Normalized echo density = fraction of samples exceeding window RMS divided by .3173105 (Gaussian reference); 120–220ms plate/room, 450–550ms hall. Minimum .65 plate/.25 room/.4 hall; abs(L/R zero-lag normalized correlation) <=.45. First-arrival timing and room first three early taps exact before FDN. Impulse peak <=1. Damping test 8kHz tone burst .08s, integrate output tail after .2s to .7s; damping 1 vs 0 reduces energy >=10 dB at 48/192k.
- Stability: 384k eight seconds, deterministic normalized stereo noise first second at max T and .35 damping, seven seconds silence, finite samples peak <=2, last-second energy vs first silent second <=-20 dB. Benchmark median of 5 passes, 1024*257 stereo frames at 192k, <=2500 ns/frame including BlockChain and fill/validation. These thresholds do not guarantee whole-chain device CPU performance.
- Per-kind production mutants change plate line length, room first reflection gain, hall line length; native must exit 42 with exact kind marker. Exported goldens 20 cases per kind (5 rates × 4 configurations), independent C++/JS oracle and state lifecycle non-default, missing/invalid/truncated atomic rejection. AUv2 updated same fixtures but execution deferred. Registry/metadata tests verify new source header present in every generated export and package inventory. Native state revision 3 roundtrip on new modules, no historical migration of nonexistent reverbs. Integrator reconciles mixed-state ABI when merging D08/D09.

## Actual local kernel evidence (not host acceptance)

Exact source blob 7380771eeb7670db106dcdc273f9480d0c1dd828 compiled locally with g++ -std=c++20 -O2, direct Processor vs independent absolute-index dense-matrix reference: 42 mono/stereo/rate cases, max abs error 1.38778e-16. Three separate mutated kernels exited 42 with exact markers. Local pilot at 48 kHz, undamped T default: plate RT60 1.7998717s/density .91819895/correlation .13842799; room .67732227s/.57514643/.114616; hall 3.4985399s/.76719018/.21433792. At T max 6/3/12s measured 5.9991757/2.9994352/11.997346s. 8kHz tail damping 48k -42.904679/-36.253572/-16.418019 dB; 192k -47.010274/-35.094571/-17.592195 dB. 384k 8s pilot peak .28471519/.7000402/.27586192, late tail -71.855537/-139.90304/-44.539918 dB. Pilot kernel-only timing 68.15/72.76/65.03 ns/stereo frame on this local environment, not integrated budget or device guarantee. Full acceptance requires observed actual CI; none of these direct local tests qualifies as a V status.
