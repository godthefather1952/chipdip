# Catalog utilities — DSP-044 Pan, DSP-046 Mono conversion, DSP-047 Polarity inversion, DSP-051 Mid-side

Source of scope: Master Plan V4 `DSP_LIBRARY.md` (permanent 60-module catalog) and its Shared module gate.
These are CHIPDIP's own original implementations: exact, memoryless 2×2 stereo matrices processed in
`native/src/block_chain.hpp` (the same shared path used for preview and every export format).

## Parameter schema
Every module has the V2 `value` + `mix` controls; `mid_side` adds an independent `gain` (side level) control. `mix` is the wet mix, range 0–1, default 1, with 5 ms linear smoothing.

| Catalog ID | Kind | `value` meaning | Unit | Range | Default | Step | Smoothing |
|---|---|---|---|---|---|---|---|
| DSP-044 | `pan` | pan position, −1 = left, +1 = right | position | −1 … 1 | 0 | 0.01 | 5 ms linear |
| DSP-046 | `mono` | downmix source: 0 = (L+R)/2, 1 = left, 2 = right | selector | 0 … 2 | 0 | 1 | none (discrete) |
| DSP-047 | `polarity_invert` | 0 = none, 1 = left, 2 = right, 3 = both | selector | 0 … 3 | 3 | 1 | none (discrete) |
| DSP-051 | `mid_side` | `value` = mid level; `gain` = side level (independent) | dB | −18 … 18 each | 0 / 0 | 0.1 | 5 ms linear |

Selector values are rounded to the nearest integer, so a fractional host value is deterministic. Discrete
selectors switch immediately and can produce a discontinuity. Smoothing wet mix does not make a selector change inherently click-free.

## Algorithms (L, R input; L', R' wet output; output = dry + (wet − dry) · mix)
- **Pan (declared pan law):** constant power with unity at centre. θ = π/4 · (value + 1),
  L' = √2·cos θ · L and R' = √2·sin θ · R. Centre is bit-exact identity. At the endpoints the favoured
  channel gets +3.01 dB and the other is fully attenuated (endpoint routing). Coefficient squares sum to 2; arbitrary
  stereo input power need not be constant. The law acts on existing channels without crossfeed, distinct from linear
  `stereo_balance` (supplementary).
- **Mono conversion (documented downmix/routing):** mode 0 is L' = R' = (L + R)/2 (−6.02 dB per channel,
  so a centred mono source stays at unity). Mode 1 is L' = R' = L. Mode 2 is L' = R' = R.
- **Polarity inversion:** exact sign inversion of the selected channels. Mode 0 and the inverted samples are
  bit-exact.
- **Mid-side:** encode M = (L + R)/2 and S = (L − R)/2, apply M' = 10^(mid/20)·M and S' = 10^(side/20)·S,
  decode L' = M' + S' and R' = M' − S'. The mathematical transform is reversible; finite-precision reconstruction
  generally rounds. Neutral 0 dB/0 dB and dry mix 0 explicitly bypass arithmetic and are bit-exact identities.
- **Mono (single-channel) instances:** pan and mono are identity. Polarity inverts the single channel when any
  inverting mode (1–3) is selected. Mid-side treats the single channel as pure mid (gain 10^(mid/20)).

## Shared module gate declarations
- **Latency:** 0 samples. **Tail:** 0 (memoryless). **State:** V2 project schema; pan, mono and polarity use V2
  exported value/mix records. Mid-side uses extended V3 value/mix/gain records (VST3 additionally stores bypass).
  No DSP history is serialized; reset completes active ramps to their targets.
- **Silence and finite values:** silence in gives silence out. Output magnitude is bounded by √2 · |input|
  (pan endpoint), or 10^(18/20)·|input| for mid-side. Non-finite input or events are rejected atomically.
- **Rates and blocks:** valid at any supported rate. Tests use 44.1, 48, 88.2, 96 and 192 kHz with uneven
  blocks (61/257) and sample-offset automation across block boundaries.
- **Performance budget:** O(1) matrix core plus input validation, ramps, kind dispatch and pan trigonometric / mid-side
  power evaluations. `bc09_catalog_utilities_benchmark` measures median of five timed passes (1,024 stereo blocks of
  257 frames, including buffer fill and validation), at 48 and 192 kHz. Release CI budget ≤1,000 ns/stereo frame per
  single module (≤19.2% of one core at 192 kHz). The test prints actual ns/frame and estimated core fraction per
  module/rate. These are benchmark measurements, not production-host CPU guarantees or a 16-module budget.

## Evidence (tests)
- `native/tests/catalog_utilities.cpp`, which the CMake targets `catalog_utility_golden_<kind>` run. It is an
  independent closed-form oracle (not production code) covering all rates, mono/stereo, mix 1/0.65/0,
  immediate automation, bit-exact identities, reset, invalid configuration/event/NaN rejection, silence and
  full-scale bounds.
- `catalog_utility_defect_<kind>`: a per-kind production mutant must fail with exit 42 and
  `GOLDEN_AUDIO_MISMATCH <kind>`.
- `tests/catalog-midside-state.cjs`, run by the standalone batch script, covers the `mid_side` extended (EQ)
  state format: own save, independent edits, byte-identical re-save in a fresh process, strict rejection
  (truncated, out-of-range side, NaN mid, duplicate) and an independent stereo render from the restored state.
- Exported goldens: `tests/bc09-batch1-vectors.cjs` (`utilityKinds`) drives the CLAP, VST3 and standalone
  exported-binary goldens plus mutants and V2 state round trips for pan/mono/polarity; mid-side CLAP/VST3 hosts
  exercise V3 fresh-instance restore, byte-identical re-save, independent restored audio and atomic rejection of
  truncated, out-of-range, NaN, duplicate, missing and partially valid records. AUv2 goldens remain deferred with macOS.

## Not yet covered
- The designer QA scenario exercises independent mid (`value`) and side (`gain`) bindings, save/reopen and
  native pure-mid/pure-side stereo WAV preview. Evidence must be verified on the exact commit.
- Graph-facing separate M/S ports depend on GRAPH-004. AUv2 indexed selector metadata and macOS remain deferred.
