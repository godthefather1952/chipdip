# CHIPDIP
AI-assisted audio plugin creation and research studio. Windows and macOS are target platforms.

## Development checkpoint 0.4.0-alpha.2
The initial slice is a desktop project editor, native offline DSP renderer, reproducible tone measurement and reusable local recipe library. It is not yet a VST3 host or exporter. No external plugin is executed.

Prerequisites: Node.js 22+, CMake 3.20+, C++20 compiler (Visual Studio Build Tools on Windows, Xcode command line tools on macOS).
```sh
npm install
npm run native:build
npm test
npm start
```
Use the project editor to arrange gain, low-pass and saturation stages, render a generated test tone, listen to the result, and save its measured profile. Save and reopen a project using the native file dialogs. Use the library to restore a saved recipe.

`npm run package` creates an unsigned installer on the current OS after building the native engine. GitHub Actions validates Windows, macOS and Linux builds on routine commits. Installer packaging runs on manual workflow dispatch and main; artifacts are unsigned development builds, not signed releases.

See MASTER_PLAN.md, ARCHITECTURE.md, AGENTS.md and SECURITY.md. OpenCode, third-party hosting, user audio input, native plugin export, advanced matching and signed production packaging are planned, not implemented.

The second checkpoint adds native steady-tone measurement: 18 frequency points (fundamental gain and phase), 1 kHz harmonics H1–H8 and partial THD, and an eight-level input/output curve. The protocol and measurements are saved with the existing local recipe record. Measurements characterize built-in stages only, at 48 kHz; no external plugin hosting or algorithm inference yet.

Plugin Intelligence inventory: choose or drop a VST3, CLAP or AU component file/bundle. VST3 optional moduleinfo.json (JSON5) declarations can expose vendor, version and classes; current and legacy locations are supported. Other formats are registered by extension only. This is static inspection, not compatibility verification or DSP analysis. The local registry supports persistence, deduplication and removal. Native hosting, parameter/preset inspection and OS-level sandboxing remain outstanding.

Alpha 2 adds a test-only CLAP hosting worker using the official CLAP 1.2.10 headers pinned to commit 195b42a004144fab0b3cf95e9c067187d15365b7. CTest loads only the repository-built reference gain module in a separate process, discovers its parameter/ports, sets gain through CLAP events and measures stereo output at several sample rates and block sizes. The SDK is fetched during CMake configuration; Git and network access (or a prepopulated FetchContent source) are required. Test worker and fixture are outside packaged resources. Use -DCHIPDIP_CLAP_HOST_TESTS=OFF only for offline core builds, not the CI acceptance gate. Arbitrary CLAP/VST3/AU execution, OS sandboxing, real-time hosting and preset enumeration remain unavailable.

Alpha 3 connects the shared steady-tone analysis engine to actual samples returned by the repository-built CLAP reference fixture. The test-only worker has a 48 kHz profile mode measuring 18 frequency/phase points, partial THD and eight input levels; CTest checks known gain/phase and level-response values, stereo host regression and deterministic profiles. Measurements use the left channel, and the right channel is checked for finite output. No arbitrary plugin loading, user-facing analysis or profile persistence has been enabled.

Alpha 4 adds a test-only trusted worker supervisor used by actual CLAP integration tests. It validates requests and measurement result schemas, rejects malformed or mismatched results, runs with an allowlisted environment and bounded time/output, and reports typed errors without returning raw diagnostics. Node tests exercise process exit, signal termination where supported, timeout, output overflow and subsequent recovery. This is not an OS sandbox or production worker service; CPU/memory and descendant-process containment are still outstanding. The desktop cannot execute imported plugins.

V3 parallel plan / v0.4 alpha 1: create named local project presets, recall or remove them, drag to reorder the serial DSP chain, and import validated data-only project proposals. The proposal contract is the initial AI integration boundary; OpenCode is not connected. Presets capture user project settings, not external plugin presets or measured third-party behavior. Native external execution remains disabled. CI still compiles and tests all three operating systems; installer packaging is a separate manual checkpoint. Use the updated MASTER_PLAN.md to select independent work.

## AI development integration (alpha 2)
The provider-neutral generation engine accepts a bounded text description and validates the returned JSON through the existing project schema. The initial adapters target Ollama `qwen2.5-coder:3b` via its local structured-output API and the official OpenCode 2.4.5 server with `opencode/big-pickle`, using fresh deny-all sessions and only transient generation. No paid fallback or provider credentials are configured. `CHIPDIP AI live smoke` automatically runs on relevant develop pushes using two separate Linux runners, version-tagged Docker images and a synthetic reference gain prompt. Each job checks the actual model result, renders it using the native engine, and verifies the measured -6 dB gain. Unit tests use controlled HTTP responses; they do not prove live inference. Live jobs are separate from mandatory cross-platform regression CI and must pass before claiming a provider works. OpenCode free availability and terms may change; never bypass rejection or submit private data. No model weights or runtime binaries are committed. The live workflow is not production hosting; desktop provider controls and AI agents remain unfinished.
