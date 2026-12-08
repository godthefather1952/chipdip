# Permanent requirements index V4

**284 individually identified requirements** including 60 DSP targets, 12 specialist roles and 25 initial templates. Status is the verified planning baseline, not a release claim. Domain documents contain full acceptance evidence, dependency context and status definitions.

**Status key:** `V` = verified for the stated scope; `I` = implemented, further acceptance evidence required; `P` = partial/prototype; `B` = blocked/failed gate; `N` = not implemented; `O` = proposed/optional, approval or later decision required. A passing unit test does not imply end-to-end acceptance. Phase: `1` vertical-slice MVP, `2` creator beta, `3` intelligence and advanced audio, `4` production hardening, `5` commercial/extension expansion. Security prerequisites apply in every phase.

Dependencies denote capabilities/interfaces to coordinate, not necessarily a strict DAG; resolve circular design relationships through joint vertical slices and preserve security gates. The simplified plan is the daily order.

| ID | Requirement | Phase | Status | Depends on | Specification |
|---|---|---:|---|---|---|
| CORE-001 | Desktop shell on Windows and macOS; Linux CI/support where applicable | 1 | P | QA-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-002 | Ten integrated workspace entry points and shared selection/context | 2 | P | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-003 | Local-first storage, bounded IO and offline editing | 1 | P | SEC-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-004 | Accessible controls, keyboard navigation, focus and scalable UI | 4 | N | UI-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-005 | Settings, provider health, diagnostic and job center | 2 | N | AI-004 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| CORE-006 | Typed IPC and background native jobs | 1 | P | SEC-002 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-001 | Versioned project schema with stable module/control/parameter IDs | 1 | P | CORE-003 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-002 | Open, save, duplicate and portable project bundles | 1 | P | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-003 | Undo/redo including AI draft application and graph/layout edits | 1 | N | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-004 | Autosave, version history, snapshots and crash recovery | 1 | N | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-005 | Project branching, compare/restore and change log | 2 | N | PROJECT-003 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-006 | Asset management with hashes, provenance and safe import | 2 | N | SEC-004 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-007 | Recent projects, search and reusable component library | 2 | N | PROJECT-002 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-008 | Explicit migrations, backup and corruption recovery | 1 | N | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-009 | Shared parameter metadata, units, ranges, defaults, smoothing and automation IDs | 1 | P | PROJECT-001 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| PROJECT-010 | Project manifest, dependencies and reproducible source revisions | 2 | N | CODE-006 | [PROJECT_SYSTEM.md](PROJECT_SYSTEM.md) |
| AI-001 | Provider-neutral engine with typed generate/repair contract | 1 | P | PROJECT-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-002 | Direct local Ollama adapter and bounded generation | 1 | V | SEC-002 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-003 | OpenCode orchestration via local Ollama only | 1 | B | AI-002 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-004 | Provider selection, health, model availability and explicit cost consent | 2 | N | AI-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-005 | Natural-language prompt-to-project and manual approval | 1 | P | AI-002; PROJECT-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-006 | Conversational editing with project context and targeted change plans | 2 | N | AI-005; PROJECT-003 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-007 | Generate and compare design/processing variations | 2 | N | AI-005; UI-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-008 | Bounded validation repair, diagnostics and compilation repair | 1 | P | AI-001; CODE-004 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-009 | Image-to-interface and reference-audio-to-original-DSP generation | 3 | N | UI-001; MATCH-001; SEC-005 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-010 | AI-generated algorithms, components and source edits | 2 | N | CODE-002; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-011 | Retrieval from private engineering knowledge with provenance | 3 | N | KNOWLEDGE-001 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-012 | Task-aware model choice and explicit resource budgets | 2 | N | AI-004 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-013 | AI critique, automated tests and documentation | 2 | N | QA-001; CODE-007 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-014 | Agent orchestration: DAG, shared snapshot, bounded tools, conflicts, retry/cancel | 2 | N | AI-001; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-015 | Audit trail, checkpoint/rollback and failure recovery | 2 | N | PROJECT-003; PROJECT-004 | [AI_AGENTS.md](AI_AGENTS.md) |
| AI-016 | Service packaging and production deployment decision | 4 | N | AI-004; SEC-007 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-001 | Architect | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-002 | DSP Engineer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-003 | UI Designer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-004 | Programmer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-005 | Debugger | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-006 | Optimizer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-007 | QA Engineer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-008 | Release Engineer | 2 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-009 | Plugin Analyst | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-010 | Preset Specialist | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-011 | DSP Modeling Engineer | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| AGENT-012 | Knowledge Curator | 3 | N | AI-014; SEC-006 | [AI_AGENTS.md](AI_AGENTS.md) |
| DSP-001 | Compressor (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-002 | Limiter (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-003 | Gate (Dynamics) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-004 | Expander (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-005 | De-esser (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-006 | Multiband compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-007 | Transient shaper (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-008 | Upward compressor (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-009 | Ducker (Dynamics) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-010 | Parametric EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-011 | Graphic EQ (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-012 | Low-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-013 | High-pass (Equalization and filters) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-014 | Band-pass (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-015 | Notch filter (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-016 | Low shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-017 | High shelf (Equalization and filters) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-018 | Saturation (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-019 | Soft clipping (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-020 | Hard clipping (Distortion) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-021 | Overdrive (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-022 | Waveshaper (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-023 | Bitcrusher (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-024 | Tube modeling (Distortion) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-025 | Chorus (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-026 | Flanger (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-027 | Phaser (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-028 | Tremolo (Modulation) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-029 | Vibrato (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-030 | Ring modulation (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-031 | Rotary speaker (Modulation) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-032 | Delay (Delay and reverb) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-033 | Ping-pong delay (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-034 | Plate reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-035 | Room reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-036 | Hall reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-037 | Convolution reverb (Delay and reverb) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-038 | Pitch correction (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-039 | Pitch shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-040 | Harmonizer (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-041 | Formant shifting (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-042 | Vocal doubler (Pitch and vocals) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-043 | Gain (Utilities) | 1 | P | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-044 | Pan (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-045 | Stereo width (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-046 | Mono conversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-047 | Polarity inversion (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-048 | Mixer (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-049 | Splitter (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-050 | Crossover (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-051 | Mid-side processing (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-052 | DC blocker (Utilities) | 2 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-053 | Oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-054 | Sampler (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-055 | Envelope generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-056 | LFO (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-057 | Noise generator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-058 | Wavetable oscillator (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-059 | MIDI processor (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-060 | Voice manager (Instruments and MIDI) | 3 | N | DSP-SYS-001; PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-001 | Shared native processing implementation used in preview and export | 1 | P | PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-002 | Multi-parameter modules with units, stable IDs and state | 1 | N | PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-003 | Sample-rate/buffer-size safe processing with reset and finite checks | 1 | P | QA-002 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-004 | No allocation/locks/network/file IO in audio callbacks | 1 | N | SEC-003 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-005 | Smoothing and sample-accurate parameter automation | 2 | N | PROJECT-009 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-006 | Wet/dry and bypass, gain staging and compensation | 2 | N | DSP-SYS-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-007 | Stereo-linked dynamics, multichannel processing and routing | 2 | N | GRAPH-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-008 | Oversampling and anti-aliasing | 3 | N | DSP-SYS-003 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-009 | Modulation matrix, macros, envelopes and audio-rate modulation | 2 | N | GRAPH-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-010 | Original custom mathematical expressions and C++ modules | 2 | N | CODE-002; SEC-006 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| DSP-SYS-011 | SIMD and performance tuning with numerical parity | 4 | N | QA-005 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-001 | Typed node graph: input, processing, output; serial edit and validation | 1 | P | PROJECT-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-002 | Parallel split/merge, nested groups and reordering | 2 | N | GRAPH-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-003 | Sidechains and multiband routing | 2 | N | GRAPH-002 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-004 | Mid-side and channel-aware routing | 2 | N | GRAPH-002 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-005 | Explicit feedback nodes with delay and stability guards | 3 | N | GRAPH-002; DSP-SYS-003 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-006 | Modulation/MIDI graph and real-time signal monitoring | 2 | N | DSP-SYS-009; AUDIO-004 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| GRAPH-007 | Graph compiler: deterministic order, buffers, latency, export parity | 1 | N | GRAPH-001; DSP-SYS-001 | [DSP_LIBRARY.md](DSP_LIBRARY.md) |
| UI-001 | Versioned layout model, fixed canvas and editable positioning | 1 | N | PROJECT-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-002 | Knobs and sliders bound to real parameter IDs | 1 | N | PROJECT-009; UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-003 | Buttons, toggles, switches, dropdowns and menus | 2 | N | UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-004 | Canvas zoom, grids, guides, snapping and alignment/distribution | 2 | N | UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-005 | Layer ordering, grouping, locking, duplication and copy/paste | 2 | N | UI-001; PROJECT-003 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-006 | Shapes, SVG/PNG, textures, image sequences and safe asset import | 2 | N | PROJECT-006; SEC-004 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-007 | Colors, gradients, shadows, glass/metal styling and typography | 2 | N | UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-008 | Custom knob arcs, filmstrips, sensitivity and numeric display | 2 | N | UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-009 | Animation/keyframes/transitions/hover states | 2 | N | UI-001; PERF-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-010 | Spectrum, waveform, meter, EQ curve and custom visualizers | 2 | N | AUDIO-006 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-011 | Reusable templates, components, themes and alternate skins | 2 | N | UI-001; TEMPLATE-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-012 | Multiple artboards, scaling and responsive layout | 2 | N | UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-013 | AI-generated editable interface from description or authorized image | 2 | N | AI-007; UI-001 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-014 | Native rendering/export independent of Electron/AI | 1 | N | EXPORT-001; UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| UI-015 | Live preview, validation, undo/redo and accessibility | 1 | N | PROJECT-003; UI-002 | [UI_DESIGNER.md](UI_DESIGNER.md) |
| CODE-001 | Project source tree, editor with syntax highlighting and search | 2 | N | PROJECT-010 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-002 | Original C++ generation and scoped AI diff editing | 1 | N | AI-010; SEC-006 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-003 | Autocomplete, symbols, diagnostics and navigation | 2 | N | CODE-001 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-004 | Error console and bounded automatic repair | 1 | N | AI-008; EXPORT-002 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-005 | Visual debugging and parameter/processing state inspection | 2 | N | GRAPH-001 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-006 | Git/version compare and controlled dependency/SDK management | 2 | N | PROJECT-010; SEC-008 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-007 | Portable source export and generated technical docs | 1 | N | EXPORT-001 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| CODE-008 | Custom DSP modules, extension interfaces and test harness | 3 | N | DSP-SYS-010; SEC-006 | [CODE_STUDIO.md](CODE_STUDIO.md) |
| AUDIO-001 | Native test tone, offline WAV import, dry/wet playback | 1 | P | DSP-SYS-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-002 | Audio file format expansion, loop regions and transport | 2 | N | AUDIO-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-003 | Microphone/interface selection and realtime low-latency audio | 2 | N | DSP-SYS-004; SEC-003 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-004 | MIDI input, controller mapping and virtual piano | 2 | N | GRAPH-006 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-005 | Recording, multitrack audition and plugin chaining | 2 | N | AUDIO-003; GRAPH-002 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-006 | Waveform, spectrum, oscilloscope, spectrogram and vectorscope | 2 | N | AUDIO-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-007 | Peak/RMS/LUFS, clipping and CPU monitoring | 2 | P | QA-005 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-008 | Latency measurement, compensation and loudness-matched A/B | 2 | N | AUDIO-001; GRAPH-007 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-009 | Authorized reference plugin comparison | 3 | N | HOST-005; AUDIO-008 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-010 | Processed audio export, format controls and tail handling | 2 | N | AUDIO-001 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| AUDIO-011 | Audio-device recovery, realtime controls and resource limits | 4 | N | AUDIO-003; SEC-003 | [AUDIO_PLAYGROUND.md](AUDIO_PLAYGROUND.md) |
| HOST-001 | Drag/drop and choose VST3, CLAP and AU inventory | 3 | P | SEC-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-002 | Trusted fixture CLAP host lifecycle, parameters, ports and measurements | 3 | V | QA-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-003 | Trusted VST3 and AU reference adapters and fixture tests | 3 | N | HOST-002; EXPORT-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-004 | Asynchronous worker supervisor and process-tree/resource isolation | 3 | P | SEC-009 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-005 | Authorized third-party execution under enforced OS sandbox | 3 | B | HOST-003; HOST-004; SEC-009 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-006 | Runtime parameter discovery, ranges/defaults, automatable flags and ports | 3 | P | HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-007 | State snapshots, accessible presets and parameter restore | 3 | N | HOST-005; PRESET-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| HOST-008 | Runtime host lifecycle, repeated sessions and realtime/offline modes | 3 | N | HOST-005; AUDIO-003 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-001 | Repeatable protocol and provenance with measured vs inferred labels | 1 | P | DSP-SYS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-002 | Frequency magnitude, phase, impulse response and group delay | 3 | P | ANALYSIS-001; HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-003 | Harmonics, THD, saturation transfer and IMD | 3 | P | ANALYSIS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-004 | Dynamics threshold, ratio, knee, attack/release and hysteresis | 3 | N | ANALYSIS-001; HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-005 | Transients, delay, modulation, latency and tail behavior | 3 | N | ANALYSIS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-006 | Stereo, crosstalk, phase, mid-side and correlation | 3 | N | ANALYSIS-001; HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-007 | Parameter sweeps and multi-parameter interaction | 3 | N | HOST-006; ANALYSIS-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-008 | CPU, memory and performance profiling | 3 | N | HOST-004; QA-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ANALYSIS-009 | Comparison reports, plots and export with uncertainty | 3 | N | ANALYSIS-001; MATCH-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-001 | Own project snapshot save/load/delete and versioned storage | 1 | V | PROJECT-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-002 | Enumerate accessible factory/user presets using authorized interfaces | 3 | N | HOST-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-003 | Capture parameter/state snapshots with provenance and schema | 3 | N | HOST-007 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-004 | Compare presets, identify relationships and sonic fingerprints | 3 | N | PRESET-003; ANALYSIS-007 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-005 | Natural-language search, recommendation and original variations | 3 | N | KNOWLEDGE-001; PRESET-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| PRESET-006 | Translate measured characteristics into original reusable recipes | 3 | N | MATCH-001; PRESET-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-001 | Aligned reference/candidate signal comparison and objective error metric | 3 | N | ANALYSIS-001; AUDIO-008 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-002 | Numerical fitting of parameters and frequency-response matching | 3 | N | MATCH-001; GRAPH-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-003 | Harmonic, dynamic, transient and stereo objectives | 3 | N | MATCH-001; ANALYSIS-004 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-004 | Bounded genetic/Bayesian optimization and search | 3 | O | MATCH-002 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-005 | Authorized IR/convolution modeling | 3 | N | MATCH-001; DSP-037 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| MATCH-006 | Listen, compare, iterate, save original model and uncertainty report | 3 | N | MATCH-001; KNOWLEDGE-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ML-001 | Optional consented dataset capture and train/validation/test separation | 3 | O | SEC-005; MATCH-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ML-002 | Optional original model training and inference integration | 3 | O | ML-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| ML-003 | Neural model portability, latency and fallback | 4 | O | ML-002; EXPORT-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-001 | Local searchable provenance-aware profiles and recipe records | 3 | P | ANALYSIS-001; PROJECT-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-002 | Store algorithms, settings relationships, design components and engineering history | 3 | N | KNOWLEDGE-001 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-003 | Semantic retrieval and deterministic metadata filters | 3 | N | KNOWLEDGE-001; SEC-005 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-004 | AI retrieval and application of original recipes | 3 | N | AI-011; KNOWLEDGE-003 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| KNOWLEDGE-005 | Knowledge export/import, retention, deletion and integrity | 4 | N | KNOWLEDGE-001; SEC-007 | [INTELLIGENCE_LAB.md](INTELLIGENCE_LAB.md) |
| TEMPLATE-001 | Versioned template manifest, original layout, parameter defaults and presets | 2 | N | PROJECT-001; UI-001 | [TEMPLATES.md](TEMPLATES.md) |
| TEMPLATE-002 | Template validation, preview, documentation and user variants | 2 | N | TEMPLATE-001; QA-001 | [TEMPLATES.md](TEMPLATES.md) |
| TEMPLATE-003 | Template catalog and search by category | 2 | N | TEMPLATE-001 | [TEMPLATES.md](TEMPLATES.md) |
| TPL-001 | Vocal compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-002 | Vocal pitch correction | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-003 | De-esser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-004 | Vocal doubler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-005 | Channel strip | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-006 | Parametric EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-007 | Graphic EQ | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-008 | Mastering limiter | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-009 | Multiband compressor | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-010 | Noise gate | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-011 | Tape saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-012 | Tube saturation | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-013 | Distortion | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-014 | Bitcrusher | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-015 | Stereo widener | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-016 | Transient shaper | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-017 | Chorus | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-018 | Flanger | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-019 | Phaser | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-020 | Delay | 2 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-021 | Plate reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-022 | Convolution reverb | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-023 | Sampler | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-024 | Synthesizer | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| TPL-025 | MIDI utility | 3 | N | TEMPLATE-002; DSP_LIBRARY.md | [TEMPLATES.md](TEMPLATES.md) |
| EXPORT-001 | Portable source generator from validated project, original DSP and native UI layout | 1 | N | PROJECT-009; GRAPH-007; UI-014 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-002 | Pinned native framework/SDK build pipeline with isolated builds | 1 | N | SEC-006; SEC-008 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-003 | VST3 effect export on Windows/macOS | 1 | N | EXPORT-001; EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-004 | CLAP effect/instrument export | 2 | N | EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-005 | AUv2 export on macOS | 2 | N | EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-006 | Standalone executable export | 2 | N | EXPORT-002; AUDIO-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-007 | Native plugin GUI, stable identity/vendor and parameter bindings | 1 | N | UI-014; PROJECT-009 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-008 | State serialization, automation and latency/tail reporting | 1 | N | DSP-SYS-005; PROJECT-009 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-009 | Debug/release build options, artifacts, logs and build history | 2 | N | EXPORT-002; CODE-004 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-010 | Offline plugin runtime without CHIPDIP or external inference | 1 | N | EXPORT-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| EXPORT-011 | Instrument/MIDI and multi-output export | 3 | N | AUDIO-004; GRAPH-006 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-001 | Windows x64 installer and macOS Intel/Apple Silicon development packages | 1 | P | QA-001; EXPORT-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-002 | Linux packages and supported plugin formats where applicable | 4 | N | EXPORT-002 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-003 | Reproducible dependency/license manifests and artifact hashes | 4 | N | SEC-008; EXPORT-009 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-004 | Code signing/notarization with explicitly authorized credentials | 4 | N | SEC-007 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-005 | Auto-update, rollback and migration across supported OS | 4 | N | PROJECT-008; DIST-004 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-006 | DAW compatibility matrix and support documentation | 4 | N | QA-008 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| DIST-007 | Release notes, approval and distribution workflow | 4 | N | QA-009; DIST-003 | [EXPORT_PIPELINE.md](EXPORT_PIPELINE.md) |
| SEC-001 | Local-first privacy and least privilege | 1 | P | CORE-003 | [SECURITY.md](SECURITY.md) |
| SEC-002 | Narrow IPC, sender and payload validation, renderer isolation | 1 | P | CORE-006 | [SECURITY.md](SECURITY.md) |
| SEC-003 | Realtime audio callback and bounded native resource safety | 1 | N | DSP-SYS-004 | [SECURITY.md](SECURITY.md) |
| SEC-004 | Safe file/bundle/asset import and private temporary storage | 1 | P | PROJECT-002 | [SECURITY.md](SECURITY.md) |
| SEC-005 | Data rights, provenance and explicit upload/training consent | 3 | P | KNOWLEDGE-001 | [SECURITY.md](SECURITY.md) |
| SEC-006 | Untrusted AI code/build isolation and human approval gates | 1 | N | AI-010; CODE-002 | [SECURITY.md](SECURITY.md) |
| SEC-007 | Credential storage, redaction, rotation and paid-provider controls | 1 | P | AI-004 | [SECURITY.md](SECURITY.md) |
| SEC-008 | Supply chain: reviewed pins/digests, licenses and dependency audit | 1 | P | EXPORT-002 | [SECURITY.md](SECURITY.md) |
| SEC-009 | OS-enforced third-party plugin sandbox and process-tree containment | 3 | B | HOST-004 | [SECURITY.md](SECURITY.md) |
| SEC-010 | Recovery, audit and security regression suite | 4 | N | QA-007; PROJECT-004 | [SECURITY.md](SECURITY.md) |
| QA-001 | Three-OS native compilation and regression CI on exact head | 1 | V | CORE-006 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-002 | DSP accuracy, silence, numerical stability, reset and rates/blocks | 1 | P | DSP-SYS-003 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-003 | Automation, parameter smoothing and state persistence | 1 | N | DSP-SYS-005; PROJECT-009 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-004 | Real AI inference, invalid-draft repair and desktop workflow | 1 | P | AI-002; AI-003 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-005 | CPU, memory, latency and long-run benchmarks | 4 | N | PERF-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-006 | Project migration, undo/redo, recovery and file/asset fuzz cases | 1 | P | PROJECT-004; PROJECT-008 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-007 | Security and permission regression, hostile owned fixtures | 1 | P | SEC-002; SEC-009 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-008 | Real DAW compatibility and native plugin validation | 4 | N | EXPORT-003; DIST-006 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-009 | Release acceptance and signed artifact/update checks | 4 | N | DIST-004; DIST-005 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-010 | Desktop interaction and installer acceptance tests | 1 | N | DIST-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-011 | Reference analysis and matching held-out benchmarks | 3 | N | MATCH-001; HOST-005 | [TEST_PLAN.md](TEST_PLAN.md) |
| QA-012 | Accessibility, responsive layout and cross-platform UX | 4 | N | CORE-004 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-001 | Realtime deadlines, bounded buffers and allocation tracking | 2 | N | DSP-SYS-004 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-002 | DSP CPU/SIMD profiling and optimization parity | 4 | N | DSP-SYS-011 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-003 | Memory, startup, project scale and UI responsiveness | 4 | N | PROJECT-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| PERF-004 | AI/worker timeouts, bounded concurrency, cancellation and recovery | 1 | P | SEC-006; AI-001 | [TEST_PLAN.md](TEST_PLAN.md) |
| COMMERCIAL-001 | Plugin branding and product identity tools | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-002 | Installer customization | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-003 | Product screenshots and box mockups | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-004 | User manual generation | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-005 | Preset bank packaging | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-006 | Version and changelog generation | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-007 | Optional licensing integration | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-008 | Product demonstration audio | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-009 | Marketing description generation | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| COMMERCIAL-010 | Optional distribution/business integrations | 5 | O | DIST-007; QA-009 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-001 | Custom DSP module SDK | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-002 | Custom UI component SDK | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-003 | Custom AI agent definitions | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-004 | Additional provider adapter SDK | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-005 | Importable DSP libraries and UI templates | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-006 | Community preset sharing | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-007 | Extension management and compatibility | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-008 | Documented internal extension APIs | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
| SDK-009 | Optional marketplace infrastructure | 5 | O | QA-009; SEC-006 | [COMMERCIAL_AND_EXTENSIBILITY.md](COMMERCIAL_AND_EXTENSIBILITY.md) |
