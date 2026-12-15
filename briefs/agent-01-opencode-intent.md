# AGENT 1 — OpenCode multi-stage intent fix  [M]  (EXISTING lane, do not duplicate)

Branch: `track/lane-1-opencode` (already exists — continue it; the chat "LANE 1 - OpenCode multi-stage intent fix" already exists).
Base: current accepted develop **ea02814**. Ownership: `packages/ai-engine` plus AI CI-side scripts only.

## Goal
Fix multi-stage generation reliability (structured output, bounded validated repair) **without weakening the schema or intent validation**. The current failure is real and correct behaviour: the MVP creator checkpoint 5ed8487 is 17/18 because OpenCode multi-stage output had the wrong `inputDb` and intent validation rejected it. Keep that rejection — make the generation right, not the validator lenient.

## Constraints
- No schema relaxation, no tolerance change, no skipped test, no "retry until it passes" that hides a wrong `inputDb`.
- Local inference only: OpenCode + Ollama, and the direct-Ollama control path must stay working.
- No paid inference, no hosted fallback, no credentials.
- Deterministic given the same model output; bounded repair attempts with a documented limit.

## Done when
The real OpenCode + Ollama single-stage **and** multi-stage live jobs pass, with the wrong-`inputDb` case still rejected by intent validation (add or keep a test proving that rejection). Report run IDs.

## Report
Branch, SHA, files changed, tests added, live-job run links and pass counts, implemented vs verified, open issues. Then stop.
