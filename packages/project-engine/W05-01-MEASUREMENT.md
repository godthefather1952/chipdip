# W05.01 — Offline Audio Playground measurement protocol

Baseline: consolidated Windows alpha d795381. This contract describes the existing offline analyzer and its independent verification, not a live meter or a new DSP engine.

- Accepted baseline audition: PCM16 mono/stereo WAV, 44.1/48/96 kHz, up to 30 seconds and 12 MiB. Expanded import is a separate pending W05 candidate; no expansion is assumed accepted here.
- A/B playback compares decoded dry/wet PCM with the same format, frame count and shared playhead. The monitor crossfade is 10 ms. RMS matching attenuates the louder path only, with a -80 dBFS RMS floor and 40 dB maximum difference. Display measurements are taken before monitor-only gain.
- Latency compensation is not implemented in the baseline. Do not assert time-aligned plugin output when latency is nonzero.
- Per-channel sample peak is max(abs(x)); RMS is sqrt(sum(x*x)/N); dBFS uses 20*log10(amplitude), with silence represented as null. Full-scale counts are sample-domain counts, not true peak.
- Stereo correlation is the normalized inner product; null for mono or zero-energy channel. Waveform buckets cover contiguous, nonoverlapping source intervals, reporting min/max.
- Spectrum: selected frame offset, default 4096-point FFT; supported sizes 256/512/1024/2048/4096. Periodic Hann window over available samples (rectangular for fewer than three), zero padding, coherent-gain normalization by sum(window). One-sided amplitude doubles interior bins but not DC or Nyquist. Bin frequency k*sampleRate/FFTSize. No claim of continuous spectrum, calibrated transfer function, LUFS, true peak, realtime CPU usage or device telemetry.
- Independent tests use analytic DC/Nyquist/sinusoidal/impulse fixtures and a direct complex DFT oracle for off-bin tones and short windows, plus invalid input and stereo energy checks. Test results and exact SHA must be linked on #10 before acceptance.

Future latency compensation must use verified native latency metadata, compare an impulse through dry and wet paths, specify length/truncation semantics, and preserve unmodified source measurements. Real-time telemetry needs separate permission, device selection, throttling and allocation-free native transport.

## Expanded monitor candidate
Native expanded render reports prepared BlockChain latencyFrames; legacy stages report zero compensation latency (intentional echo is not host latency). Monitor aligns dry [0,N-L) with wet [L,N), recomputes RMS matching over that common interval, and leaves raw audio and pre-monitor measurements unchanged. Clips with unavailable/invalid/excessive latency explicitly remain uncompensated. Native render does not flush a tail. Loop is session-local, shared-clock, minimum 20 ms; hard loop boundaries may click. No persistence of imported paths/audio or live device claim. Save/reopen transport state remains outstanding.
