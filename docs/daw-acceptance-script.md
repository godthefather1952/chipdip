# CHIPDIP owner-side DAW acceptance script (Windows)

**Status: not run.** No agent has run any of these tests. Only the owner, on a physical Windows x64 machine, can fill in the results below. Nothing in CI counts as DAW acceptance.

Scope: Windows MVP. Plugin formats: VST3 and CLAP. macOS, AUv2, signing and publishing are out of scope.

## 0. What you are testing

| Item | Value to record |
|---|---|
| Installer file | [Run 49014449829, ZIP 16633569324](https://github.com/godthefather1952/chipdip/actions/runs/49014449829/artifacts/16633569324), expires 19 December 2026 |
| Installer SHA-256 | `80f01878e7abb7adf74d34032be429ba92af353012506302b0b485dd0fb72361` |
| Source | `8f05be25dd49b2b7370c2a79d87051f3cefb49cd` includes W05 playback, W07 recovery, W01 layout v3 and the separate feedback_delay kind. |
| Windows version and build | |
| CPU / RAM / audio interface and driver (ASIO / WASAPI) | |
| DAW versions | FL Studio ____ · Ableton Live ____ · REAPER ____ |

The installer is unsigned. Windows SmartScreen will warn. Continue only on a test machine you control.

### Verify before installation

Run in PowerShell from the download directory. Use the GitHub ZIP name shown below (or rename the independently verified downloaded archive to that name). Choose a fresh extraction folder if the target already exists. Stop on any mismatch. The same EXE filename was used in earlier builds.

```powershell
$ErrorActionPreference = 'Stop'
$zip = 'chipdip-windows-x64-development-49014449829.zip'
if ((Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash -ne 'd0239633efef48520c8b55044a48f16a7b8f84dcb2357da5694bb8f8856a9a81') { throw 'Wrong ZIP' }
$dir = 'chipdip-49014449829'
if (Test-Path -LiteralPath $dir) { throw 'Choose an empty new destination' }
Expand-Archive -LiteralPath $zip -DestinationPath $dir
$record = Get-Content -LiteralPath (Join-Path $dir 'build-evidence.json') -Raw | ConvertFrom-Json
if ($record.sourceCommit -ne '8f05be25dd49b2b7370c2a79d87051f3cefb49cd' -or $record.workflowCommit -ne 'c2a2a81a08c72aa9b84a4052c2f7697afdd31040') { throw 'Wrong source or workflow' }
$exe = Join-Path $dir 'CHIPDIP Setup 0.4.0-alpha.4.exe'
$hash = (Get-FileHash -LiteralPath $exe -Algorithm SHA256).Hash
if ($hash -ne '80f01878e7abb7adf74d34032be429ba92af353012506302b0b485dd0fb72361' -or $hash -ne $record.installerSha256 -or (Get-Item -LiteralPath $exe).Length -ne 122639014) { throw 'Wrong installer' }
Write-Output "Verified development installer $exe"
```

## 1. Prerequisites

1. Visual Studio Build Tools (Desktop development with C++), CMake 3.20 or newer, and Git. CHIPDIP compiles plugins with the local compiler.
2. Install CHIPDIP from the installer. Record the install path.
3. Make a fresh test folder, for example `C:\chipdip-daw-test\`. Put each export or build in a new subfolder; CHIPDIP refuses existing folders.

## 2. Build the test plugin

1. Launch CHIPDIP. Set project name `DAW Test Gain`. Leave the test tone at 440 Hz and -18 dBFS.
2. DSP chain: add **Gain (dB)** and set it to **-6 dB**. Add **Low-pass (Hz)** and set it to **18000 Hz** (effectively transparent).
3. UI Designer: **Create / reset layout**, then add one control bound to Gain and one bound to Low-pass. Save the project (record the file path).
4. Click **Render native test tone**. Record the measured gain shown (expected about -6 dB).
5. Build & Export, native build: build format **VST3**, plugin ID `com.chipdip.dawtest`, new folder `vst3-build`. Wait for success, then **Reveal artifact**. Record the `.vst3` path.
6. Repeat with build format **CLAP**, folder `clap-build`. Record the `.clap` path.
7. Copy the `.vst3` bundle to `C:\Program Files\Common Files\VST3\` and the `.clap` file to `C:\Program Files\Common Files\CLAP\` (admin rights needed).

## 3. Test fixture

Use a 10-second stereo 48 kHz WAV of a steady 1 kHz sine at -18 dBFS. Any DAW's tone generator works too. Record peak/RMS on the track meter before inserting the plugin.

### Desktop checks before loading the DAW

- Import the fixture. Play, switch A/B, pause, seek and resume. Confirm one playhead and listen for discontinuities. Save, reopen and confirm the project opens without a stale preview. Record the result and audio device.
- In a disposable test folder, save two revisions to the same test project and confirm both saves succeed. Close CHIPDIP. Keep a separate intact copy before deliberately truncating only the disposable primary file. Reopen it and confirm the chooser leaves the damaged file untouched before selection. Select the latest valid revision. CHIPDIP restores in place and quarantines the damaged bytes. Verify the recovered controls and record which revision was restored.

### Expanded layout and delay checks

- In a separate disposable project add feedback_delay, bind a feedback control, resize it, save and reopen. Check its saved size, lock and hide flags. Export a visible resized layout and verify native UI proportions and parameter automation. Hidden-control warning must not silently change audio or parameter identity. Use legacy delay separately and confirm the original parameter list remains unchanged. Record observations; no physical result is implied by CI.

## 4. Checks (run in each DAW)

Format per DAW: FL Studio: VST3 and CLAP (CLAP needs FL Studio 2024 or newer). Ableton Live: VST3 only (enable "Use VST3 Plug-in System Folders" and rescan). REAPER: VST3 and CLAP.

| ID | Check | Steps | Pass when |
|---|---|---|---|
| D1 Load | Plugin is found and loads | Rescan plugins. Insert CHIPDIP `DAW Test Gain` on the fixture track | It shows in the plugin list under the expected name, loads without an error or crash, and the DAW does not block it |
| D2 UI | Editor opens and responds | Open the plugin window. Move each control with the mouse. Close and reopen the window | The window paints the designed layout, controls move, the DAW's parameter readout follows, and there are no blank or frozen windows |
| D3 Processing | Audio changes as designed | Play the fixture. Read the track meter with Gain at -6 dB, then set it to -12 dB | Output is about 6 dB below input, then about 12 dB below (±0.5 dB). No clicks, dropouts or noise |
| D4 Bypass | Bypass is clean | Toggle the DAW's bypass for the plugin while playing | Bypassed level equals the input level. No click or gap on toggle beyond normal DAW behaviour |
| D5 Automation | Host automation works both ways | Record or draw automation for Gain from 0 dB to -24 dB over 4 s. Play it back. Then move the plugin control while the DAW is in write/touch mode | Playback follows the curve on the meter and in the plugin UI. Moving the plugin control is recorded by the DAW |
| D6 Reopen | State is saved with the DAW project | Set Gain to -9 dB and Low-pass to 5000 Hz. Save the DAW project, close the DAW, reopen the project | Both values come back exactly, the UI shows them, and the sound matches before closing |
| D7 Offline | Works without a network | Disconnect the network (unplug or Airplane mode). Restart the DAW, load the project from D6 and play. Also bounce or render the track to a WAV | Loads and processes with no network prompts or errors. The rendered WAV shows the expected gain |
| D8 Multiple instances | Instances are independent | Insert a second instance on another track with different settings | Each instance keeps its own settings and audio. No crosstalk |
| D9 Sample rate | Works at 44.1, 48 and 96 kHz | Change the project/device rate and repeat D3 | Gain stays correct at each rate |

## 5. Results (owner fills in)

Write P (pass), F (fail) or N/A, plus a note for each F. Attach screenshots or meter readings where you can.

| ID | FL Studio VST3 | FL Studio CLAP | Ableton Live VST3 | REAPER VST3 | REAPER CLAP | Notes |
|---|---|---|---|---|---|---|
| D1 Load | | | | | | |
| D2 UI | | | | | | |
| D3 Processing | | | | | | |
| D4 Bypass | | | | | | |
| D5 Automation | | | | | | |
| D6 Reopen | | | | | | |
| D7 Offline | | | | | | |
| D8 Multiple instances | | | | | | |
| D9 Sample rate | | | | | | |

Tester: ________ Date: ________ Installer SHA-256: ________ sourceCommit: ________

## 6. If something fails

Record the DAW name and version, plugin format, check ID, exact steps, what you expected and what happened. Include the CHIPDIP build log (Build error log panel) and any DAW crash log. Do not edit the plugin binaries. Report to the integrator so it can be added to `docs/phase1-evidence-ledger.md`.
