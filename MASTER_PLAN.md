# CHIPDIP master plan v3 — parallel engineering
One integrated production release, independent implementation tracks, centralized test gates. Version numbers are integration checkpoints, not a claim that earlier tracks are finished.

## Tracks
| Track | Ownership | Next deliverables |
| --- | --- | --- |
| Native | native/audio, native/host-tests | asynchronous supervision; OS-enforced filesystem/network and resource isolation; trusted VST3/CLAP/AU adapters; real-time audio/MIDI; 60 DSP modules |
| Creation | packages/project-engine, apps/desktop creation workspace | versioned project history, visual serial/parallel graph, UI layout and parameter binding, code editing, live preview |
| AI | packages/ai-engine | validated project proposal contract, OpenCode provider integration, capability-restricted specialist tools, generation/repair and knowledge retrieval |
| Intelligence | packages/preset-engine, packages/plugin-intelligence, knowledge and matching | local preset snapshots, provenance-aware measurements, parameter sweeps, authorized preset enumeration, retrieval and matching, optional neural models |
| Build | build/validation tooling and .github/workflows | fast three-platform CI, checkpoint installer workflow, native iPlug2 export and validation, signed releases only when authorized |

## Integration rules
- Work on independent tracks concurrently when execution resources permit; otherwise batch or rotate substantial deliverables, not status-only checks. Use a track branch for concurrent writers, based on a verified develop SHA. One integrator advances develop using an expected-head lease; never force overwrite.
- Every integration commit needs Windows, macOS and Linux native compilation and automated tests. Build failures are repaired before advancing that integration gate. Pending CI is not a failure, and does not require duplicate work. Independent feature-branch work may proceed without merging until the gate is green.
- Installer packaging is a distinct acceptance gate on manual checkpoint dispatch and main, not required for every routine develop change. Run it before claiming a downloadable build or merging a release. Never claim skipped packaging passed.
- Security requirements in SECURITY.md are non-negotiable. No user-imported native code before verified OS sandboxing, resource/process containment and authorization. Trusted reference fixtures are not arbitrary compatibility.
- Every eligible run should implement a tested substantial increment, document scope, commit and inspect CI. If write access or execution capability is unavailable, explicitly report that blocker; never report a status-only check as development. Do not repeatedly churn documentation.
- No changes to main, release publishing, signing, paid services or secrets without authorization.

## Current baseline
Alpha 4: desktop project editor, native offline built-in DSP, measured profiles and local library, static VST3/CLAP/AU inventory, test-only trusted CLAP worker and bounded synchronous supervisor. No external execution. The v0.4 integration line starts creation and intelligence work while native security remains unfinished.

## Product requirements preserved
Target 60 DSP modules across dynamics, EQ, distortion, modulation, delay/reverb, pitch, utilities and instruments. Advanced DSP requires independent quality tests. Creation includes native UI rendering, graph, editor and live audio/MIDI. Research includes VST3/CLAP/AU hosting, authorized preset enumeration, parameter sweeps, measurement provenance, sound matching and optional neural modeling. AI uses OpenCode, provider choices and 12 specialist roles (architect, DSP engineer, UI designer, programmer, debugger, optimizer, QA, release engineer, plugin analyst, preset specialist, modeling engineer, curator). Export uses iPlug2, VST3/AUv2/CLAP, portable source, validators, local/isolated remote builds, signing, installers and updates.
Keep observations, measurements and inferences separate; use only authorized references, no license bypass, proprietary source extraction or unauthorized redistribution. Store private data outside Git.
Release acceptance: prompt-to-plugin, manual design, native processing, repeatable third-party analysis, preset capture/retrieval, recipe application, measured matching, recovery, Windows/macOS builds, real DAW tests, offline generated plugins and security validation. No release until all applicable gates pass.

## AI testing decision
Use OpenCode Big Pickle as the first official-server integration and Ollama Qwen2.5 Coder 3B as an independent local-inference test path. Do not assume promotional free access is guaranteed; if unavailable, report the blocker without paid fallback. Both use the same data-only project generation interface. Cloud CI exercises synthetic prompts only, then validates and renders actual model output. Provider selection and real customer consent/authentication are later checkpoints.

## MVP batch alpha 3
Prioritize working prompt-to-project (Ollama), reusable shared DSP modules, local WAV A/B preview, then native export and persisted layout editor. OpenCode stays an independently verified provider track; investigate HTTP failures without paid fallback or access bypass. Live model tests and actual native render checks are mandatory for claims about each provider.

## Revised AI development provider
Replace the failing promotional hosted Big Pickle path with OpenCode plus local Ollama Qwen2.5 Coder 3B. Keep direct Ollama as independent control. No paid inference or credentials. Validate both paths through native audio smoke tests before marking them working. User-selectable models and secure production deployment remain subsequent work.

## OpenCode local readiness gate
Run 47613328893 refused host loopback connection before inference. Repair the CI-only network and configuration startup boundary without changing the working direct Ollama path. The combined path remains unverified until a real generated project passes native rendering and gain verification.

## Verified AI and creation milestone
Commit d1cd7de passed Windows/macOS/Linux and both live AI paths (47618114002, 47618113965); OpenCode repaired invalid JSON and rendered the requested measured gain. Advance the independent creation track with persisted data-only UI layouts, bound knobs/sliders and editing history. Next build track: actual native plugin export and independent host validation; do not equate desktop SVG preview with an exported plugin.

## Desktop interaction acceptance gate
Following verified Alpha 4 regression and AI tests, use the Virtual QA Lab to test the running Linux Electron designer with synthetic projects and native measured output. Require the report and screenshots before claiming interaction acceptance; OS file chooser interaction, other desktop platforms and DAWs remain separate gates. Native plugin export is the next implementation track after this gate.

## Verified Linux designer and native export slice
3e39042 passed actual Electron designer interaction under Virtual QA Lab (47620418174), with all three regression jobs green (47620418195). Start native export with gain-only CLAP source generation, fixed template, stable parameter IDs, explicit identity, state and independent host validation. This does not waive the broader iPlug2, VST3, AU, native GUI, advanced DSP or actual DAW requirements. Windows/macOS desktop interaction remains pending.

## Expanded export gate
Gain export passed all three OS jobs on f2fc335; Linux desktop QA remained green. Extend the export allowlist to seven existing prototype non-buffered stages using the shared DSP implementation and a separate mixed fixture host. Do not claim VST3 or buffered stages until independently tested; keep the original gain automation and state checks.

## Time-dependent DSP export checkpoint
After all six jobs passed on bba1573, extend the fixed-template CLAP exporter to the four remaining prototype stages and verify the generated time-domain chain against independent reference equations. Maintain all existing tests, bounded feedback and preallocated buffers. The next format milestone is VST3/iPlug2 integration after the new gate is green; no native GUI or DAW release claim.

## VST3 initial gate
All eleven prototype CLAP stages verified on fbc07e5, with all six jobs green. Start independent headless VST3 gain-chain source generation and official Linux SDK validator gate. The direct SDK slice establishes format boundaries, without cancelling iPlug2/native GUI, all DSP export, Windows/macOS format tests or independent DAW acceptance. Do not equate a passing validator with measured gain parity or actual DAW compatibility.

## VST3 measured audio gate
f73342c passed official Linux VST3 validator (47/47) and all standard regression and desktop gates. Add independent SDK host audio measurements for the fixed generated gain fixture; preserve validator as a separate test. After this gate, expand VST3 to shared prototype DSP stages and additional OS validation. No native UI or DAW claim.

## VST3 shared DSP expansion
2e192fb passed Linux official and independent gain audio gates (47625226262). Extend VST3 to the eleven prototype stages with the original gain fixture preserved, plus independently measured mixed and time-domain fixtures. Require all three Linux VST3 jobs and cross-platform regression before claiming expanded support. Then extend native VST3 validation to Windows/macOS, integrate exported UI and build workspace. Keep the complete 60-module target and iPlug2 requirement.

## Cross-platform VST3 format gate
Expanded Linux VST3 fixtures passed official and independent gates on a461b8b (47626126949); standard regression and desktop acceptance passed. Extend the unchanged three fixture tests to Windows and macOS using the SDK native loaders. Require all nine OS/fixture jobs before claiming full cross-platform prototype VST3 coverage. Then implement native exported UI and integrated Build & Export, preserving iPlug2 and actual DAW acceptance requirements.

## Isolated native layout track
While cross-platform VST3 CI runs, use track/native-layout-contract from verified a461b8b. Add shared C++ layout and control interaction contract for generated CLAP/VST3 source, then connect native OS editor surfaces and format gesture adapters after integration. Do not claim a working native editor until host-attached drawing and real interactions are tested. No main changes.

## Native editor interaction gate
a3120b6 passed Linux X11 attachment, painting and VST3 host gesture checks, plus Windows/macOS editor contracts and all existing VST3, CI and Virtual QA jobs (47665463813, 47665463762, 47665463733). Integrate with the verified desktop source export, then test Windows/macOS host attachment independently. AUv2, standalone export and CLAP native GUI remain separate milestones; no DAW acceptance or signed release claim.
