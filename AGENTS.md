# Engineering rules
- Ship working vertical slices; clearly label unsupported capabilities.
- Maintain versioned unified project schema and shared native DSP implementation.
- No allocation, file/network access or blocking locks in real-time audio callbacks.
- Test independent DSP modules, sample rates, block sizes, silence, finite values and state restoration.
- OpenCode is the planned primary AI orchestrator. Restrict tools to authorized workspace; separate credentials and untrusted builds. Never send private audio or analysis without user consent.
- Never expose private data, API keys or signing certificates in Git.
- Reference analysis uses documented host APIs and input/output measurements; mark inferences explicitly.
- Exported plugins must not require CHIPDIP or an online AI service for normal operation.
- No release until tests and actual DAW compatibility checks pass.
