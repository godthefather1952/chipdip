# Phase 1 evidence ledger (W08)

Branch: `track/phase1-windows-integration`. Base: `develop` `ea02814` (v0.4.0-alpha.4).
Scope: **Windows MVP release candidate** (Linux CI as the second platform). macOS is deferred: the AUv2 job is skipped by design and no macOS runs were made. This is not the full V4 MVP.
Promotion to `develop` or `main` needs owner approval. Nothing here has been promoted.

## Expanded Windows candidate · 12 December 2026

[Installer ZIP](https://github.com/godthefather1952/chipdip/actions/runs/49014449829/artifacts/16633569324) · [Installer build job](https://github.com/godthefather1952/chipdip/actions/runs/49014449829/job/150761144005) · [Manual acceptance](daw-acceptance-script.md)

- Source `8f05be25dd49b2b7370c2a79d87051f3cefb49cd` (19/19 workflows, 52 successful jobs, one owner-deferred AUv2 job 150749415300); packaging `c2a2a81a08c72aa9b84a4052c2f7697afdd31040` (20/20 workflows, 53 successful jobs, one owner-deferred AUv2 job 150761199318). Compare confirms packaging is one commit ahead, only workflow pin and authorization note changed.
- Includes W01 layout v3 and W03 feedback_delay, W05 playback and W07 recovery and prior A1/A2/A3/A6. No main/develop promotion.
- Artifact 16633569324, 122644401 bytes, expires 2026-12-19 19:20 UTC. SHA-256 `d0239633efef48520c8b55044a48f16a7b8f84dcb2357da5694bb8f8856a9a81`.
- EXE 122639014 bytes, SHA-256 `80f01878e7abb7adf74d34032be429ba92af353012506302b0b485dd0fb72361`. Downloaded archive and streamed EXE were independently hashed, CRC checked, and matched build-evidence.json and SHA256SUMS.txt. Manifest confirms NotSigned, Windows x64, developmentOnly=true, physicalAcceptanceVerified=false. No binary executed.
- Installer tests: 153 JS passed, 3 skipped; 172/172 native passed. Expanded source [desktop QA](https://github.com/godthefather1952/chipdip/actions/runs/49010816054), [native Windows VST3 editor](https://github.com/godthefather1952/chipdip/actions/runs/49010815994), [offline exports](https://github.com/godthefather1952/chipdip/actions/runs/49010816001), [local AI](https://github.com/godthefather1952/chipdip/actions/runs/49010816122). Physical acceptance is pending. Keep old run 49003801657 as fallback.
- Two isolated repair candidates opened, no merge: A10 `63be6dd06adc9f21bcadedfa3b7904563b6d20f3` (fixture reader and unity test); A8 `985e44b32fe71d6371eaf60d873884d2ad15c03a` (stage overflow and two-width QA). Both awaiting exact-commit CI. No workflow changes.
- Existing tracking issues #8 (Windows), #9 (Creator Beta), #10 (Intelligence). A8/A10 are also tracked by #6. Do not duplicate.

## Earlier Windows fallback · 12 December 2026

[Installer ZIP](https://github.com/godthefather1952/chipdip/actions/runs/49003801657/artifacts/16629755929) · [Build log](https://github.com/godthefather1952/chipdip/actions/runs/49003801657/job/150726497266) · [Manual acceptance](daw-acceptance-script.md)

- Workflow commit `6219f1c6b3176abcdae1e70c8cc994a049469c1a` pins source `1edc275df489095f060da7c6a0c4164884d29b4b`. The only differences are the workflow pin and R4.03 approval notes.
- Includes production distribution, A1, A2, A3, A6, W05 `b081d23` and W07 `d9c6de2`. This supersedes the original source-pin blocker below.
- GitHub ZIP 16629755929 · 122,622,632 bytes · expires 19 December 2026 · SHA-256 `a784427f90c71c8a0405283c187031b934cbd95c4da3db5dfcdc473069757980`.
- Unsigned Windows x64 `CHIPDIP Setup 0.4.0-alpha.4.exe` · 122,617,035 bytes · build log SHA-256 `8f4f1c90264036e81a6582a6715db6005b9d6fd148407073d496c79920966d6c`. The runner compared the staged copy with its original. Verify downloaded bytes using the guide.
- 20 successful workflows, 53 passed jobs, one deferred AUv2 job. Windows and Ubuntu designer logs confirm shared playback position, seek/pause, invalid WAV rejection, save/reopen and damaged-project recovery. The dedicated A3 jobs ran on both platforms. The separate Node wrapper gap below remains.
- Local production tests passed 7/7, including a relocated Linux standalone measured at −6 dB. Windows installation, listening and actual DAW acceptance remain open. No release approval.

## Interrupted feature branches outside this installer

- W01 `track/w01-designer-canva` at `ada6b74ee450fc9f2638a8f1684e4a84db3f7dff` passed 12 workflows and 33 jobs. Windows and Ubuntu Electron logs confirm resize, hide/lock and v3 save/export/reopen. Local designer and layout suites passed 16/16. Scope filters skipped worker, probe and VST3 Windows editor host. The host filter omits the changed VST3 generator. Require full Windows host coverage before accepting a combined candidate. AUv2 deferred.
- W03 `track/w03-a11-feedback-delay` at `f2d6326f2833460ed678f75014263b63716bbe20` passed 12 workflows and 38 jobs with AUv2 deferred. Local delay and V2 export checks passed 2/2, including legacy parameter identities. The new kind retains variable feedback separately from legacy delay.
- Trial merges found conflicts with the Windows candidate in desktop HTML, CSS and designer QA for W01, and desktop main for W03. Preserve W05 and W07 interactions when resolving these in a future consolidation. No feature branch was promoted.

## Exact push runs

### Windows integration

| Workflow | Passed jobs | Skipped jobs |
|---|---:|---|
| [CHIPDIP CLAP Linux editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003801655) | 2 | — |
| [CHIPDIP Windows development installer](https://github.com/godthefather1952/chipdip/actions/runs/49003801657) | 1 | — |
| [CHIPDIP integrated CLAP compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003801669) | 3 | — |
| [CHIPDIP integrated standalone and AUv2 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003801675) | 3 | auv2 |
| [CHIPDIP A3 offline exported plugins](https://github.com/godthefather1952/chipdip/actions/runs/49003801681) | 2 | — |
| [CHIPDIP SDK integrity](https://github.com/godthefather1952/chipdip/actions/runs/49003801682) | 2 | — |
| [CHIPDIP controlled build worker](https://github.com/godthefather1952/chipdip/actions/runs/49003801689) | 3 | — |
| [CHIPDIP AI live smoke](https://github.com/godthefather1952/chipdip/actions/runs/49003801691) | 2 | — |
| [CHIPDIP VST3 Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003801696) | 2 | — |
| [Verify vendored miniaudio](https://github.com/godthefather1952/chipdip/actions/runs/49003801703) | 1 | — |
| [CHIPDIP integrated VST3 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003801713) | 3 | — |
| [CHIPDIP CLAP Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003801717) | 2 | — |
| [CHIPDIP standalone export](https://github.com/godthefather1952/chipdip/actions/runs/49003801719) | 2 | — |
| [CHIPDIP packaged resource inventory](https://github.com/godthefather1952/chipdip/actions/runs/49003801735) | 2 | — |
| [CHIPDIP VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49003801749) | 11 | — |
| [CHIPDIP CLAP GUI gesture queue](https://github.com/godthefather1952/chipdip/actions/runs/49003801757) | 1 | — |
| [CHIPDIP npm security audit](https://github.com/godthefather1952/chipdip/actions/runs/49003801758) | 1 | — |
| [CHIPDIP toolchain detection](https://github.com/godthefather1952/chipdip/actions/runs/49003801769) | 3 | — |
| [CHIPDIP Virtual QA Lab](https://github.com/godthefather1952/chipdip/actions/runs/49003801773) | 4 | — |
| [CHIPDIP CI](https://github.com/godthefather1952/chipdip/actions/runs/49003801781) | 3 | — |

### Designer

| Workflow | Passed jobs | Skipped jobs |
|---|---:|---|
| [CHIPDIP integrated CLAP compilation](https://github.com/godthefather1952/chipdip/actions/runs/49004589310) | 3 | — |
| [CHIPDIP integrated VST3 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49004589331) | 3 | — |
| [CHIPDIP CLAP Linux editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49004589349) | 2 | — |
| [CHIPDIP VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49004589358) | 11 | — |
| [CHIPDIP Virtual QA Lab](https://github.com/godthefather1952/chipdip/actions/runs/49004589363) | 2 | — |
| [CHIPDIP toolchain detection](https://github.com/godthefather1952/chipdip/actions/runs/49004589364) | 1 | probe |
| [CHIPDIP controlled build worker](https://github.com/godthefather1952/chipdip/actions/runs/49004589374) | 1 | worker |
| [CHIPDIP VST3 Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49004589375) | 1 | windows-editor-host |
| [CHIPDIP CLAP GUI gesture queue](https://github.com/godthefather1952/chipdip/actions/runs/49004589379) | 1 | — |
| [CHIPDIP CI](https://github.com/godthefather1952/chipdip/actions/runs/49004589396) | 3 | — |
| [CHIPDIP CLAP Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49004589402) | 2 | — |
| [CHIPDIP integrated standalone and AUv2 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49004589445) | 3 | auv2 |

### Feedback delay

| Workflow | Passed jobs | Skipped jobs |
|---|---:|---|
| [CHIPDIP CI](https://github.com/godthefather1952/chipdip/actions/runs/49003904988) | 3 | — |
| [CHIPDIP VST3 Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003905005) | 2 | — |
| [CHIPDIP Virtual QA Lab](https://github.com/godthefather1952/chipdip/actions/runs/49003905007) | 2 | — |
| [CHIPDIP CLAP Linux editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003905008) | 2 | — |
| [CHIPDIP controlled build worker](https://github.com/godthefather1952/chipdip/actions/runs/49003905010) | 3 | — |
| [CHIPDIP integrated VST3 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003905030) | 3 | — |
| [CHIPDIP integrated CLAP compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003905032) | 3 | — |
| [CHIPDIP toolchain detection](https://github.com/godthefather1952/chipdip/actions/runs/49003905034) | 3 | — |
| [CHIPDIP CLAP GUI gesture queue](https://github.com/godthefather1952/chipdip/actions/runs/49003905042) | 1 | — |
| [CHIPDIP integrated standalone and AUv2 compilation](https://github.com/godthefather1952/chipdip/actions/runs/49003905066) | 3 | auv2 |
| [CHIPDIP CLAP Windows editor interaction](https://github.com/godthefather1952/chipdip/actions/runs/49003905149) | 2 | — |
| [CHIPDIP VST3 export](https://github.com/godthefather1952/chipdip/actions/runs/49003905158) | 11 | — |

## Historical baseline before W05, W07 and the pin update

The following results and blockers describe the previous build only.

Earlier merged SHA: `db8f132` (merges of production-distribution `cf8c469`, A1 `0afb89d`, A2 `7002cc9`, A3 `d520db7`, A6 `8d43b4f`, plus the installer trigger line).
Run list: https://github.com/godthefather1952/chipdip/actions?query=branch%3Atrack%2Fphase1-windows-integration

| Gate | SHA | Jobs | Evidence | Result | Next |
|---|---|---|---|---|---|
| Distribution (R4.01-R4.03 merge) | `28e839d` | 18 workflows on the merge-only SHA: 16 passed, 2 cancelled by the next push (superseded) | https://github.com/godthefather1952/chipdip/actions/runs/48945599044 | Passed. CLAP Linux editor failed once because `packages.microsoft.com` returned 403 during `apt-get update` (runner mirror, not code). Rerun attempt 2 passed: https://github.com/godthefather1952/chipdip/actions/runs/48945599041 | None |
| A1 OpenCode intent repair | `db8f132` (branch `0afb89d`) | CI `test` on Windows and Linux; AI live smoke | https://github.com/godthefather1952/chipdip/actions/runs/48946714391, https://github.com/godthefather1952/chipdip/actions/runs/48946714274 | Passed. `tests/ai-intent-repair.test.cjs` runs in `npm test` | None |
| A2 AI-to-desktop E2E | `db8f132` (branch `7002cc9`) | Virtual QA Lab `ai-desktop-e2e` on windows-latest and ubuntu-24.04; actionlint | https://github.com/godthefather1952/chipdip/actions/runs/48946714282 | Passed on both platforms: live local Ollama generation, two-stage chain, measured -6 dB net gain, save | None |
| A3 offline exported plugins | `db8f132` (branch `d520db7`) | `offline-export` on windows-latest and ubuntu-24.04 | https://github.com/godthefather1952/chipdip/actions/runs/48946714369 | Passed: 47/47 on each platform | A3 handoff: the `npm test` wrapper `tests/offline-plugin.test.cjs` is always skipped (see Known gaps) |
| A6 synchronized A/B | `db8f132` (branch `8d43b4f`) | Virtual QA Lab `designer` on windows-latest and ubuntu-24.04 | https://github.com/godthefather1952/chipdip/actions/runs/48946714282 (branch-only run: https://github.com/godthefather1952/chipdip/actions/runs/48930817953) | Passed: real imported PCM, RMS match, rendered crossfade continuity, play/switch/stop. Close/relaunch/reopen of a persisted layout passes | W05 closes the rest of A6 (shared playhead, seek/pause, latency alignment, guards) |
| Project recovery | n/a | none yet | n/a | Not covered. Only save, relaunch and reopen exist. There is no corrupt or interrupted save test | W07 (`track/w07-recovery`). Not merged until the coordinator approves |
| Regression (`npm test` + ctest) | `db8f132` | CI `test` on windows-latest and ubuntu-latest; local Linux | https://github.com/godthefather1952/chipdip/actions/runs/48946714391 | Passed. Linux: 97 passed, 1 skipped (A3 wrapper), ctest 160/160 and 152/152. Windows: 95 passed, 3 skipped (2 Windows-only skips that already exist on develop: metadata symlinks, signal termination; plus the A3 wrapper). Local Linux on the same tree: 97 passed, 1 skipped, ctest 160/160 | Fix the A3 wrapper skip |
| Native export and compilation | `db8f132` | VST3 export, standalone export, integrated CLAP/VST3/standalone compilation, CLAP and VST3 Windows editor interaction, CLAP Linux editor, CLAP GUI gesture queue, build worker, toolchain, SDK integrity, packaged resources, npm audit, miniaudio | Runs 48946714301, 48946714387, 48946714291, 48946714295, 48946714436, 48946714419, 48946714390, 48946714628, 48946714422, 48946714303, 48946714392, 48946714293, 48946714312, 48946714336, 48946714420 (each at `https://github.com/godthefather1952/chipdip/actions/runs/<id>`) | Passed. The `auv2` job is skipped: it is macOS only and deferred | None for Windows MVP |
| Windows installer | workflow `db8f132`, **app source `ea02814`** | CHIPDIP Windows development installer | https://github.com/godthefather1952/chipdip/actions/runs/48946714287, artifact `chipdip-windows-x64-development-48946714287` (id 16605351418, expires 2026-12-19) | Built. `CHIPDIP Setup 0.4.0-alpha.4.exe`, 122,607,100 bytes, SHA-256 `2686edee409ba22d068456ea6f84d77cafa7a7468e931eef401f53234ec96a1a`, NotSigned, x64 PE. Not published | **Blocker:** R4.03 pins the source to `ea02814`, so this EXE does **not** contain A1, A2, A3 or A6. To build from the merged SHA, `CHIPDIP_SOURCE_SHA` and the checkout `ref` must move to it. R4.03 needs reviewed owner authorization for that |
| DAW acceptance (FL Studio, Ableton Live, REAPER) | n/a | owner-side, manual | `docs/daw-acceptance-script.md` | **Not run.** No DAW test has been run by any agent | Owner runs the script on Windows and fills in the results table |

## Earlier test coverage notes

- `tests/offline-plugin.test.cjs` (A3) sets `{ skip: !nativeBuilt }` when it defines the test. That is before its `before()` hook sets `nativeBuilt`, so the real test is always skipped. It also looks for `build/native/bin/chipdip-clap-worker`, which the native build does not produce. The real offline acceptance is in `offline-plugin.yml` and passes. The wrapper should be fixed or removed by A3, the file's owner. It was not changed here.
- A1's commit `0afb89d` adds a `test:offline` script that calls A3's `qa/offline-test/verify-offline.cjs`. On this branch both are present, so the script resolves.
