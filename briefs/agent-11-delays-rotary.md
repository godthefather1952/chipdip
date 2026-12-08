# AGENT 11 — DSP-032 delay feedback, DSP-033 ping_pong_delay, DSP-031 rotary_speaker  [L]

Branch: `track/agent-11-delays-rotary` from accepted develop **ea02814**.
Ownership: your DSP kinds in `native/src/dsp.hpp`, `native/src/block_chain.hpp`, your registry entries, tests and docs. Shared hot files append-only; your registry order is `rotary_speaker` then `ping_pong_delay`; your enum slot (`feedback`) is appended **after** Agent 10's `graphic_band_*`.

## DSP-032 — add a `feedback` slot to the EXISTING delay
Range 0–0.95, default **exactly** the legacy 0.25. Legacy projects, saved states and goldens stay **bit-exact** — the existing delay legacy-parity tests must remain unchanged and green.

## DSP-033 ping_pong_delay
Stereo cross-feedback, click-safe time changes (state the interpolation/ramp method), bounded feedback, preallocated buffers.

## DSP-031 rotary_speaker
Original crossover into horn and drum paths; each path is a **Doppler modulated delay** plus **opposite-phase L/R amplitude modulation**. Derive it yourself; document the modulation law.

## Requirements
- Full shared module gate for all three (RULES.md): contracts, native oracles at 44.1/48/88.2/96/192 kHz, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection, silence, finite/bounded output, per-kind mutants exiting 42 with `GOLDEN_AUDIO_MISMATCH <kind>`, exported goldens + state round trip.
- Catalog rows (DSP-031/032/033) are not in the repo at ea02814 — state your interpretation in the contract docs.

## Done when
Full module gate passes for all three, and the existing delay legacy-parity tests are unchanged and green.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
