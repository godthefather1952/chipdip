# AGENT 11 — DSP-032 delay `feedback` slot, DSP-033 ping-pong delay, DSP-031 rotary speaker  [L]

Branch: `track/agent-11-delays-rotary` from accepted develop **ea02814**.
Ownership: your DSP kinds in `native/src/dsp.hpp`, `native/src/block_chain.hpp`, your registry entries, tests and docs. Registry append order for you is `rotary_speaker` then `ping_pong_delay`; your enum slot (`feedback`) is appended **after** Agent 10's `graphic_band_*`.

## Catalog rows (verbatim from `DSP_LIBRARY.md` @ track/briefs-v5)
```
| DSP-031 | Rotary speaker (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | Modulated stereo amplitude and pitch; shared module gate below |
| DSP-032 | Delay (Delay and reverb) | 1 | P | DSP-SYS-001; PROJECT-009 | Impulse timing/feedback/mix and bounded tail; shared module gate below |
| DSP-033 | Ping-pong delay (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | Alternating channel echoes and feedback stability; shared module gate below |
```

## DSP-032 — add a `feedback` slot to the EXISTING delay (status P, Phase 1)
Range 0–0.95, default **exactly** the legacy 0.25. Legacy projects, saved states and goldens stay **bit-exact**; the existing delay legacy-parity tests must remain unchanged and green. Acceptance: impulse timing/feedback/mix and a **bounded** tail.

## DSP-033 ping-pong delay (Phase 3)
Stereo cross-feedback, **click-safe** time changes (state the interpolation/ramp method), bounded feedback, preallocated buffers. Acceptance: alternating channel echoes and feedback stability under maximum feedback.

## DSP-031 rotary speaker (Phase 3)
Original crossover into horn and drum paths; each path is a **Doppler modulated delay** plus **opposite-phase L/R amplitude modulation**. Derive and document the modulation law (Doppler delay law + AM phase relationship). Acceptance: modulated stereo amplitude **and pitch** both measured.

## Required evidence
- `packages/project-engine/CATALOG-DELAYS.md`: catalog IDs, equations, parameter schema, latency/tail, state format, measured performance budget, limitations.
- Independent native oracle at **44.1/48/88.2/96/192 kHz** for each kind: mono + stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection, silence, finite/bounded output.
- Per-kind mutants exiting **42** with `GOLDEN_AUDIO_MISMATCH <kind>`.
- Exported CLAP/VST3/standalone goldens + state round trip via `tests/bc09-batch1-vectors.cjs`.
- Copy the precedent on `origin/track/catalog-utilities-scratch` @ d3cc1fc.

## Done when
All three gates green, existing delay legacy-parity tests unchanged, and each catalog acceptance line backed by a named test.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
