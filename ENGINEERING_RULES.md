# Engineering execution rules — proposed AGENTS.md companion
Preserve and reconcile existing repository AGENTS.md and SECURITY.md; this plan is not permission to override them.

1. At session start read MASTER_PLAN, SIMPLIFIED_EXECUTION_PLAN, relevant domain spec, SECURITY and DEVELOPMENT_STATUS; check exact develop SHA and CI for that SHA. Treat pending as pending, not failure. Inspect failed logs and repair required gates before dependent integration.
2. Select a coherent, testable vertical slice or substantial batch of compatible changes. Prioritize actual source, UI, native processing or verified workflows; no repeated documentation-only progress. Independent work may use `track/*` branches from verified head without merging until integration gate passes.
3. Maintain single integrator; use normal commits, expected-head SHA lease, no force overwrite. Do not modify main, publish, sign, deploy paid resources or handle secrets without explicit approval. Never claim background agents are working unless actually started.
4. Implement tests and documentation with code. Validate input, safe failure, resource caps and state restore. Record precise requirement IDs and acceptance evidence. Run available tests before advancing; check actual new CI status. No invented results, downloads or percentages.
5. Keep AI providers interchangeable and zero hosted model fees by default; no paid fallback. Only synthetic CI prompts; private user data requires consent. Do not bypass provider limits or protections. Do not execute arbitrary imported plugin binaries before sandbox acceptance. User machine setup not required for development; don't confuse ephemeral cloud runners with production hosting.
6. Never confuse static metadata with plugin behavior, mocks with live inference, prototype stages with complete DSP, compiled plugin with DAW compatibility, or routine CI with packaging. Preserve failed gates even when independent tracks advance.
7. Stop at actual capability/authorization blockers; report them, not promises. Preserve scope via stable IDs; mark deferments, not deletions. Update status evidence with exact SHA/build links, date, pass/fail, next deliverable and known limits. Do not automatically resume paused progress automations.

## Definition of done
An ID is accepted only when implementation is present, dependencies met, acceptance tests have evidence, security boundaries respected, and scope/limitations documented. Status P/I is valid progress, not completion. Production release needs applicable test gates and user approval. Commercial tooling remains Phase 5.
