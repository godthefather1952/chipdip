# Shared rules — paste section for every one of the 12 briefs (2026-12-08)

Verified starting facts (check them, do not trust them blindly):
- Repo: `godthefather1952/chipdip`, local clone `C:/Users/two.wav/chipdip`, checked out at `develop`.
- Accepted develop: **ea02814** "QA: identify Windows build processes by PID and creation time".
- The registry currently holds **46** modules (`packages/project-engine/module-registry.json`).
- `.github/workflows` contains 24 workflow files; the routine gate is the 18 required workflows + 48 Linux/Windows jobs (auv2 macOS job is skipped by design).
- A8 branch `track/catalog-utilities-scratch` is at **d3cc1fc** and holds `native/tests/catalog_utilities.cpp`, `packages/project-engine/CATALOG-UTILITIES.md`.
- Lane 1 branch `track/lane-1-opencode` already exists; do not create a second one.
- MISSING from the repo at ea02814: `DSP_LIBRARY.md`, `SIMPLIFIED_EXECUTION_PLAN.md`, `ENGINEERING_RULES.md`. `MASTER_PLAN.md` in the repo is v3, not v4. If your brief needs the exact DSP catalog row or the "Shared module gate" wording, ask the owner for that file/row before finalizing acceptance evidence.

## HARD RULES (owner instruction, chipdip v5)
1. Branch from current accepted develop (ea02814). Work only on your own branch. Never push to `develop`, `main` or another agent's branch. Never force-push.
2. No releases, signing, secrets or paid services. Local-only AI providers.
3. Do not edit `.github/workflows` unless your brief explicitly allows it. If unavoidable, do it on your branch only and flag it for owner approval.
4. Never weaken, skip or delete tests or tolerances. Keep existing serial projects, saved states and goldens bit-exact unless your brief says otherwise.
5. Use only CHIPDIP's own original algorithms from first principles: no third-party DSP code, no AI-generated code compiled at runtime. Real-time path: no allocation, locks or I/O; buffers preallocated from the actual sample rate within the history budget.
6. Respect file ownership. If you must touch another agent's file, keep the diff minimal and list it in your report.
7. When done, report in your chat: branch, exact SHA, files changed, tests added, CI run links and pass counts, what is implemented vs verified, and open issues. Then stop. The integrator does a merge-only integration and runs the 18/18 + 48/48 gate.

## Shared module gate (verbatim from `DSP_LIBRARY.md`, applies to every DSP module in A9-A12)
> Every named module requires a documented original algorithm, precise parameter schema (units/defaults/ranges), finite output, silence behavior, reset, state serialization, automation compatibility, supported sample rates and blocks, latency/tail declaration, quality fixture, and performance budget. Use test rates 44.1/48/96 kHz as baseline, add 88.2/192 and host-supported rates as targets; define acceptance per algorithm. Current prototypes have fixed ratios, times or wet mix as applicable. Do not label a hard clipper as lookahead limiter or single comb as full reverb. Quality thresholds are proposed engineering acceptance criteria to refine with evidence, not measurements already achieved.

- Written contract in `packages/project-engine/CATALOG-<AREA>.md`: catalog ID, original algorithm with equations, parameter schema (units/defaults/ranges/steps/smoothing), latency/tail, state format, realistic performance budget, limitations.
- Implementation on the shared native path, so preview and every export use the same code.
- Independent native oracle test (never calling production code) at 44.1/48/88.2/96/192 kHz: mono + stereo, uneven blocks, sample-offset automation, 5 ms ramps, partition invariance, reset, atomic rejection of invalid input, silence, finite/bounded output, catalog acceptance evidence.
- A per-kind production mutant that must exit 42 with `GOLDEN_AUDIO_MISMATCH <kind>`.
- Exported CLAP/VST3/standalone goldens with mutants and a state round trip, via `tests/bc09-batch1-vectors.cjs` (AUv2 kept consistent, its runs deferred).
- All suites green. Copy the precedent on `origin/track/catalog-utilities-scratch`: `CATALOG-UTILITIES.md`, `native/tests/catalog_utilities.cpp`, and the "catalog utilities" CMake block.
- Registry append order is fixed for deterministic merges: `transient_shaper, upward_compressor, graphic_eq, rotary_speaker, ping_pong_delay, plate_reverb, room_reverb, hall_reverb`. New `Parameter` enum slots are appended in agent-number order (Agent 10 `graphic_band_*`, then Agent 11 `feedback`, then Agent 12's reverb slot if needed).
