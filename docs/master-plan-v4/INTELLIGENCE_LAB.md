# Plugin Intelligence, Preset Intelligence, Sound Matching and Knowledge

Master Plan V4 · planning baseline · 2026-12-06

Authorized black-box measurement, not proprietary source recovery. Do not load arbitrary user binaries until OS-level isolation, resource containment and explicit authorization are proven. Observation, declared metadata, measured evidence and inferred behavior are separate.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Reference hosting
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| HOST-001 | Drag/drop and choose VST3, CLAP and AU inventory | 3 | P | SEC-004 | Static inspection only; bounded metadata and provenance; no binary execution |
| HOST-002 | Trusted fixture CLAP host lifecycle, parameters, ports and measurements | 3 | V | QA-002 | Repository-built gain fixture passed on all three OS; not arbitrary CLAP compatibility |
| HOST-003 | Trusted VST3 and AU reference adapters and fixture tests | 3 | N | HOST-002; EXPORT-002 | Official ABI lifecycle with owned fixtures and known gain/parameter state |
| HOST-004 | Asynchronous worker supervisor and process-tree/resource isolation | 3 | P | SEC-009 | Crash, timeout, memory/CPU/IO limits, child-tree termination and recovery |
| HOST-005 | Authorized third-party execution under enforced OS sandbox | 3 | B | HOST-003; HOST-004; SEC-009 | Per-OS filesystem/network restrictions and hostile fixture tests; explicit consent; no imported code before gate |
| HOST-006 | Runtime parameter discovery, ranges/defaults, automatable flags and ports | 3 | P | HOST-005 | Enumerate documented host APIs; validate on trusted and authorized fixtures |
| HOST-007 | State snapshots, accessible presets and parameter restore | 3 | N | HOST-005; PRESET-002 | Round-trip accessible state and verify measured result; do not bypass licenses |
| HOST-008 | Runtime host lifecycle, repeated sessions and realtime/offline modes | 3 | N | HOST-005; AUDIO-003 | Lifecycle, sample-rate/block changes, crashes, resets and state isolation |
## Behavioral measurement
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| ANALYSIS-001 | Repeatable protocol and provenance with measured vs inferred labels | 1 | P | DSP-SYS-001 | Record rate, block, level, stimulus, revision, reset, protocol and raw output evidence |
| ANALYSIS-002 | Frequency magnitude, phase, impulse response and group delay | 3 | P | ANALYSIS-001; HOST-005 | Known linear fixture compared to analytic response; coherent tones and IR |
| ANALYSIS-003 | Harmonics, THD, saturation transfer and IMD | 3 | P | ANALYSIS-001 | Known nonlinear and two-tone fixtures; partial harmonic ratio not full THD+N |
| ANALYSIS-004 | Dynamics threshold, ratio, knee, attack/release and hysteresis | 3 | N | ANALYSIS-001; HOST-005 | Controlled level step and sweep; fit against known compressor |
| ANALYSIS-005 | Transients, delay, modulation, latency and tail behavior | 3 | N | ANALYSIS-001 | Impulse/step/time-varying test; distinguish steady and fixed-window results |
| ANALYSIS-006 | Stereo, crosstalk, phase, mid-side and correlation | 3 | N | ANALYSIS-001; HOST-005 | Known stereo matrix and channel fixture |
| ANALYSIS-007 | Parameter sweeps and multi-parameter interaction | 3 | N | HOST-006; ANALYSIS-001 | Bounded sweep plans, isolated resets and reproducible results |
| ANALYSIS-008 | CPU, memory and performance profiling | 3 | N | HOST-004; QA-005 | Repeat benchmark across block/rate; measured overhead separated |
| ANALYSIS-009 | Comparison reports, plots and export with uncertainty | 3 | N | ANALYSIS-001; MATCH-001 | Evidence-linked report with units, protocol and limitations |
## Preset intelligence
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| PRESET-001 | Own project snapshot save/load/delete and versioned storage | 1 | V | PROJECT-001 | Persistence, concurrency, validation and snapshot tests passed |
| PRESET-002 | Enumerate accessible factory/user presets using authorized interfaces | 3 | N | HOST-005 | List only accessible presets; report unsupported ones; no extraction bypass |
| PRESET-003 | Capture parameter/state snapshots with provenance and schema | 3 | N | HOST-007 | Reapply supported settings and compare measured result |
| PRESET-004 | Compare presets, identify relationships and sonic fingerprints | 3 | N | PRESET-003; ANALYSIS-007 | Known profiles cluster/compare repeatably; uncertainty labeled |
| PRESET-005 | Natural-language search, recommendation and original variations | 3 | N | KNOWLEDGE-001; PRESET-004 | Retrieve relevant records and generate valid own preset variations |
| PRESET-006 | Translate measured characteristics into original reusable recipes | 3 | N | MATCH-001; PRESET-004 | Original chain passes held-out matching benchmark |
## Original sound matching
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| MATCH-001 | Aligned reference/candidate signal comparison and objective error metric | 3 | N | ANALYSIS-001; AUDIO-008 | Same authorized input; held-out fixture error, alignment and baseline logged |
| MATCH-002 | Numerical fitting of parameters and frequency-response matching | 3 | N | MATCH-001; GRAPH-001 | Known filter fixture fit within declared tolerance and budget |
| MATCH-003 | Harmonic, dynamic, transient and stereo objectives | 3 | N | MATCH-001; ANALYSIS-004 | Per-domain metrics and held-out material, not just one training tone |
| MATCH-004 | Bounded genetic/Bayesian optimization and search | 3 | O | MATCH-002 | Compare against simpler optimizer; record seeds, budgets and improvement |
| MATCH-005 | Authorized IR/convolution modeling | 3 | N | MATCH-001; DSP-037 | Authorized IR and held-out convolution parity; license/provenance retained |
| MATCH-006 | Listen, compare, iterate, save original model and uncertainty report | 3 | N | MATCH-001; KNOWLEDGE-001 | Blind or level-matched A/B and explicit error/limitations; no exact-clone guarantee |
## Neural modeling
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| ML-001 | Optional consented dataset capture and train/validation/test separation | 3 | O | SEC-005; MATCH-001 | Document rights and held-out dataset; no training private data by default |
| ML-002 | Optional original model training and inference integration | 3 | O | ML-001 | Reproducible model, held-out metrics, bounded realtime inference |
| ML-003 | Neural model portability, latency and fallback | 4 | O | ML-002; EXPORT-001 | Offline supported target, CPU/latency limits and clear unsupported platforms |
## Persistent intelligence library
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| KNOWLEDGE-001 | Local searchable provenance-aware profiles and recipe records | 3 | P | ANALYSIS-001; PROJECT-001 | Existing measured records migrate; record protocol/source/version and permissions |
| KNOWLEDGE-002 | Store algorithms, settings relationships, design components and engineering history | 3 | N | KNOWLEDGE-001 | Deduplicate/version records; track failures and successful repairs |
| KNOWLEDGE-003 | Semantic retrieval and deterministic metadata filters | 3 | N | KNOWLEDGE-001; SEC-005 | Relevant records returned with evidence and access filtering; no secret transfer |
| KNOWLEDGE-004 | AI retrieval and application of original recipes | 3 | N | AI-011; KNOWLEDGE-003 | Draft references authorized evidence; user approves application |
| KNOWLEDGE-005 | Knowledge export/import, retention, deletion and integrity | 4 | N | KNOWLEDGE-001; SEC-007 | Bounded import; rights metadata and private data deletion verified |
## Measurement record minimum
Record ID, source class (declared/observed/measured/inferred), format/vendor/version where authorized, plugin identity hash if permitted, preset state/parameter IDs, stimulus, sample rate, block size, reset/settling, level, measurement windows, algorithm/protocol version, channel, raw and derived measurements, units, uncertainty and limitations, timestamp, rights/consent, project revision. Keep private assets and measurements outside Git. Library retrieval is not model retraining. An estimate of an internal algorithm is a hypothesis, never a claim of source-code knowledge. Optional neural modeling and optimizer approaches are research work, not promised accuracy.
