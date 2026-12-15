# Development status — verified snapshot 2026-12-06
Repository: [godthefather1952/chipdip](https://github.com/godthefather1952/chipdip) · branch `develop` · version `0.4.0-alpha.3`.
Current checked head: [`9115d37a4f0931c3664af493d956ac1ba9c6e11a`](https://github.com/godthefather1952/chipdip/commit/9115d37a4f0931c3664af493d956ac1ba9c6e11a), Connect OpenCode to Ollama on isolated CI inference network.

## Exact-commit gates
| Gate | Actual status | Evidence |
|---|---|---|
| Windows regression | Passed | [CI run 47613328914](https://github.com/godthefather1952/chipdip/actions/runs/47613328914), job 145967769013 |
| macOS regression | Passed | Same run, job 145967769247 |
| Linux regression | Passed | Same run, job 145967769252 |
| Direct Ollama real inference | Passed | [AI run 47613328893](https://github.com/godthefather1952/chipdip/actions/runs/47613328893), job 145967769125 |
| OpenCode via Ollama | Failed | Same run, job 145967768915; failed step: Start OpenCode with local-only provider and test real inference |
| Combined AI workflow | Failed | One provider job failed; direct Ollama success does not turn workflow green |
| Desktop interactive smoke / current installer packages | Not verified | Routine CI is not packaging or GUI launch |
| Native user-project export / real DAWs | Not implemented/verified | No generated plugin artifact |

Earlier hosted Big Pickle failure was HTTP 503 during generation in run 47610554145. Do not assume that is the cause of the newer combined failure; inspect its logs separately. This planning turn checked jobs, not the latest failed job logs, and did not repair or modify code.

## Implementation scope
- Desktop shell, save/open validated v1 projects, drag-reorder serial modules, local project preset snapshots, measured intelligence records and metadata-only plugin intake: implemented with regression coverage. Real desktop workflow not separately verified.
- Eleven basic native stages: gain, low-pass, high-pass, saturation, compressor, peak clipper, gate, feedback delay, tremolo, chorus, comb ambience. Ten map to the 60 named module targets as prototypes; comb ambience is extra. No full 60-library completion claim. Fixed controls, independent stereo channel processing, no professional limiter/reverb claim.
- Test tone/native measurements: RMS, peak, coherent frequency/phase, partial H2–H8 ratio, level sweep. Time-varying/echo stages labeled fixed-window. Existing measurements do not cover full IMD, dynamic timing, stereo or reference catalog.
- PCM16 WAV preview: mono/stereo at 44.1/48/96 kHz, up to 30 seconds/12 MiB, dry/wet UI and native processing, malformed-file tests. Interactive playback and synchronized/loudness-matched A/B not verified.
- AI: direct Ollama live synthetic gain prompt, validated project, native render, measured -6 dB; desktop connection exists for a trusted local Ollama server but no bundled service/desktop e2e test. Bounded correction supported, not universal auto-repair. OpenCode local-only configuration committed; live failed. No need for hosted key for intended local path.
- Plugin intelligence: VST3 declared module metadata (bounded), CLAP/AU extension-only inventory. Trusted repository-built CLAP fixture loaded by test worker with real parameter/measurement tests. Sync test-only supervisor; no OS sandbox or arbitrary user plugin execution. Preset enumeration and matching pending.
- Visual layout editor, graph beyond serial, realtime audio/MIDI, Code Studio, agent orchestration, production export, advanced intelligence, production distribution and commercial tools pending.

## Immediate blockers and actions
1. Inspect latest OpenCode failed job logs, reproduce and fix bounded configuration/network/API issue; rerun actual inference. Keep direct Ollama as working development control. No paid fallback.
2. Start export track with pinned framework and owned gain fixture; generate real VST3 from project, validate and measure. Parallel creation track builds persisted native layout and parameter binding. Do not wait for all modules or OpenCode.
3. Add desktop e2e and packaging checkpoints; separate native test success from actual DAW acceptance. Need authorized DAW environment eventually.
4. Keep external hosting blocked until async supervision, resource/process containment and OS sandbox gates verified.

No files in the repository were changed by creating this package. Update this status only from live evidence; phases are planning priorities and not completion percentages.
