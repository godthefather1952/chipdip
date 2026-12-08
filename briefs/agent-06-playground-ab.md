# AGENT 6 — Audio Playground A/B  [S-M]

Branch: `track/agent-06-playground-ab` from accepted develop **ea02814**.
Ownership: the Audio Playground files plus their QA (`apps/desktop`, `qa/`).

## Goal
Integrate the synchronized, **loudness-matched** WAV A/B with its PCM tests onto current develop, and add desktop A/B interaction QA (switch, level match, no clicks).

## Constraints
- Loudness matching must be measured (state the method and the tolerance); A/B switching must not click — assert sample-level continuity/ramp at the switch.
- The PCM tests must be real signal tests, not metadata assertions.
- Existing desktop QA stays green; no weakened assertions.

## Done when
Passes on **Windows and Linux** CI. Report both run IDs.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, measured loudness/click evidence, implemented vs verified, open issues. Then stop.
