# AGENT 8 — Catalog utilities review fixes B, D, E  [M]

Branch: `track/agent-08-catalog-utilities-bde`, based on **`track/catalog-utilities-scratch` @ d3cc1fc** (not on develop — the DSP-044 pan, DSP-046 mono, DSP-047 polarity_invert, DSP-051 mid_side work and review fixes A and C are already there and DONE).
Ownership: catalog-utilities tests/docs, the golden hosts' `mid_side` state code, `qa/designer.cjs` mid/side scenario.

## Catalog rows (verbatim from `DSP_LIBRARY.md`)
```
| DSP-044 | Pan (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Declared pan law and endpoint routing; shared module gate below |
| DSP-046 | Mono conversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Documented downmix and channel routing; shared module gate below |
| DSP-047 | Polarity inversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Exact sign inversion; shared module gate below |
| DSP-051 | Mid-side processing (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | Encode/decode round-trip and independent controls; shared module gate below |
```

## Fix B — CLAP and VST3 `mid_side` extended-state lifecycle
Non-default mid, side and mix; restore into a **fresh instance**; **byte-identical re-save**; an **independent restored-audio check** (not a field echo); atomic rejection of truncated, duplicate, out-of-range and NaN records.

## Fix D — correct `packages/project-engine/CATALOG-UTILITIES.md`
- `mid_side` uses **V3 state** (say so explicitly).
- Selector switches are **not** inherently click-free (remove any such claim).
- M/S reconstruction is only bit-exact at the **documented identities** — state the identities.
- Give a realistic, **measured** performance budget and add a benchmark ctest that produces that number.

## Fix E — Electron designer QA for `mid` and `side`
Binding, preview, save, reopen. Fix generic gain-slot binding in the UI if that is what is broken (minimal diff, list it).

## Done when
All suites green, and B/D/E each have a test or doc evidence item the integrator can point at. Do not touch A's or C's work beyond what B/D/E require.

## Report
Branch, SHA, files changed, tests added, CI links and pass counts, implemented vs verified, open issues. Then stop.
