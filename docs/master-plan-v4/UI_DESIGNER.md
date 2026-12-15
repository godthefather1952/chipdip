# Canva-style native interface designer

Master Plan V4 · planning baseline · 2026-12-06

A no-code visual design tool that produces native plugin UI, not merely a web screenshot or mockup.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

## Visual design
| ID | Requirement | Phase | Status | Dependencies | Acceptance evidence |
|---|---|---:|---|---|---|
| UI-001 | Versioned layout model, fixed canvas and editable positioning | 1 | N | PROJECT-001 | Create, move, resize, save and reload layout with exact geometry |
| UI-002 | Knobs and sliders bound to real parameter IDs | 1 | N | PROJECT-009; UI-001 | Move knob and verify DSP change and automation state |
| UI-003 | Buttons, toggles, switches, dropdowns and menus | 2 | N | UI-002 | Each control changes bound state and renders correct value |
| UI-004 | Canvas zoom, grids, guides, snapping and alignment/distribution | 2 | N | UI-001 | Snap, align and zoom without changing saved coordinates |
| UI-005 | Layer ordering, grouping, locking, duplication and copy/paste | 2 | N | UI-001; PROJECT-003 | Layer operations persist and undo correctly |
| UI-006 | Shapes, SVG/PNG, textures, image sequences and safe asset import | 2 | N | PROJECT-006; SEC-004 | Render supported assets; reject unsafe resource paths |
| UI-007 | Colors, gradients, shadows, glass/metal styling and typography | 2 | N | UI-001 | Design renders consistently; licensed font handling |
| UI-008 | Custom knob arcs, filmstrips, sensitivity and numeric display | 2 | N | UI-002 | Control ranges match DSP; keyboard/input accessibility |
| UI-009 | Animation/keyframes/transitions/hover states | 2 | N | UI-001; PERF-001 | Animation rate bounded; no audio callback work |
| UI-010 | Spectrum, waveform, meter, EQ curve and custom visualizers | 2 | N | AUDIO-006 | Visual data reflects measured signal; UI updates throttled |
| UI-011 | Reusable templates, components, themes and alternate skins | 2 | N | UI-001; TEMPLATE-001 | Apply new skin without changing DSP values |
| UI-012 | Multiple artboards, scaling and responsive layout | 2 | N | UI-001 | Layout at supported sizes and DPI; no clipped controls |
| UI-013 | AI-generated editable interface from description or authorized image | 2 | N | AI-007; UI-001 | Produces valid editable layout; all bindings reviewed |
| UI-014 | Native rendering/export independent of Electron/AI | 1 | N | EXPORT-001; UI-002 | Compiled plugin displays real controls in host; no CHIPDIP runtime dependency |
| UI-015 | Live preview, validation, undo/redo and accessibility | 1 | N | PROJECT-003; UI-002 | Preview matches layout; invalid/missing parameter bindings prevented |
## MVP constraint
Start with one canvas, select/move/resize, text, background colors, knobs and sliders, numeric value display, stable parameter binding and persisted layout. Reuse the same model for native rendering. Advanced design tools remain in scope but must not block the first working export. No font binaries included in the planning package.
