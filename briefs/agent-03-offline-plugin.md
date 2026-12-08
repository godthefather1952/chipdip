# AGENT 3 — Offline plugin operation  [M]

Branch: `track/agent-03-offline-plugin` from accepted develop **ea02814**.
Ownership: the offline test harness (new files under `qa/` or `native/host-tests/` — keep it out of other agents' files).

## Goal
Export a **VST3** and a **CLAP**, then load and process them in the trusted host with networking disabled (Linux `unshare -n`; documented Windows method) and with **CHIPDIP and AI absent**. Verify audio, automation and state.

## Constraints
- Prove absence/isolation explicitly in the log (no CHIPDIP process, no network). A test that only says "offline" in the name is not evidence.
- Use the existing export path; no workflow-file changes without flagging them.
- Fixed fixtures and measured expectations, not tolerances loosened to fit.

## Done when
Passes on **Linux and Windows** CI, and the isolation limits (what is and is not actually cut off) are documented — a `qa/` doc or a section in your report that the integrator can copy into docs.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, isolation evidence, implemented vs verified, open issues. Then stop.
