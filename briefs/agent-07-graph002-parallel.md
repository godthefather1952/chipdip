# AGENT 7 — GRAPH-002 parallel routing  [L]

Branch: `track/agent-07-graph002` from accepted develop **ea02814**.
Ownership: `packages/project-engine` graph schema/compiler plus the graph plumbing in `native/src/block_chain.hpp`. Shared hot file: append-only, minimal edits.

## Catalog rows (verbatim from `DSP_LIBRARY.md`)
```
| GRAPH-001 | Typed node graph: input, processing, output; serial edit and validation | 1 | P | PROJECT-001 | Existing chain migrates; invalid ports/cycles rejected |
| GRAPH-002 | Parallel split/merge, nested groups and reordering | 2 | N | GRAPH-001 | Branched gain fixture sums expected signal |
| GRAPH-007 | Graph compiler: deterministic order, buffers, latency, export parity | 1 | N | GRAPH-001; DSP-SYS-001 | Compiled serial graph matches existing renderer; branch/latency acceptance as added |
```
You satisfy GRAPH-002 and, because branches force a real compiler, GRAPH-007's acceptance line as well (existing serial renderer must still match). Do not implement the modules A7 unblocks.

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
