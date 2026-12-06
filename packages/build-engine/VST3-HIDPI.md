# VST3 high-DPI track

Independent of BC-04 integration. Preserve 720x400 logical fixture dimensions and VST3 platform coordinate contracts.

## Acceptance
- Windows: query IPlugViewContentScaleSupport and call setContentScaleFactor at 1.5 and 2.0; assert success, host resize negotiation, physical client dimensions 1080x600 and 1440x800, logical layout unchanged, scaled pointer gestures and measured audio change. Restore 1.0 and repeat. Do not change global display settings.
- macOS: inspect actual NSView backing conversion and test 1.5/2.0 via an injectable test-only backing-scale adapter; verify real Retina backing scale separately. Do not claim simulated backing scale is actual monitor coverage. Preserve host logical point geometry.
- Verify scale changes after attachment, clipping, hit testing, balanced gestures and detach cleanup.
- Reuse pinned VSTGUI scale implementation where possible; do not double-scale.
- Keep 100% integrated regression green. No production scaling changes until pinned SDK interfaces and host behavior are inspected.
