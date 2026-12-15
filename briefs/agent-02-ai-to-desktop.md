# AGENT 2 — AI-to-desktop end-to-end  [M]

Branch: `track/agent-02-ai-desktop-e2e` from accepted develop **ea02814**.
Ownership: `qa/` AI end-to-end scenario plus the `apps/desktop` AI flow.

## Goal
One real Electron/xvfb scenario, end to end:
prompt → draft (direct Ollama in CI) → review → apply → **manual edit of a bound control** → native render with a **measured** change → save → reopen.

## Constraints
- The measured change must be an audio measurement from the native render, not a UI assertion.
- Reopened project must reproduce the saved state; assert on the re-rendered measurement.
- Ollama in CI only; no paid provider. Keep existing desktop QA green.
- Do not weaken any existing designer/QA check to make the new scenario pass.

## Done when
It passes on **Windows and Linux** CI. Report both run IDs.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
