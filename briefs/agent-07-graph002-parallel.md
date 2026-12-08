# AGENT 7 — GRAPH-002 parallel routing  [L]

Branch: `track/agent-07-graph002` from accepted develop **ea02814**.
Ownership: `packages/project-engine` graph schema/compiler plus the graph plumbing in `native/src/block_chain.hpp`. Shared hot file: append-only, minimal edits.

## Goal
**Contract first**, then implementation behind a versioned schema:
1. `GRAPH-002.md`: split/merge/nested-group schema, migration from the serial chain, deterministic compiler order, buffer strategy, branch latency alignment, export parity rules.
2. Implement it behind a versioned schema. Existing serial projects must render **bit-exact**.

## Constraints
- Serial projects, saved states and goldens stay bit-exact — that is the acceptance bar, not a nice-to-have.
- Reject invalid ports and cycles atomically, with a clear error; no partial graph.
- No allocation/locks/I-O on the real-time path; buffers preallocated from the actual sample rate.
- Do not change `.github/workflows` unless flagged for owner approval.

## Done when
- The branched gain fixture sums the expected signal (measured, not asserted by construction).
- Invalid port references and cycles are rejected.
- Exported parity tests pass (the same graph through preview and export).
- This unblocks later DSP-048 mixer, DSP-049 splitter, DSP-050 crossover, DSP-006 multiband compressor, DSP-009 ducker — do **not** implement those here.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
