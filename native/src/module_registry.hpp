#pragma once
// Generated from packages/project-engine/module-registry.json; checked by JS test.
#include <array>
#include <cstddef>
#include <string_view>
namespace chipdip::v2 {
struct ParameterSpec { double min,max,initial,smoothingMs; };
struct ModuleSpec { std::string_view kind; ParameterSpec value,mix; };
inline constexpr std::size_t maxChainParameters=96;
inline constexpr ParameterSpec dynRatio{1,20,4,5},expRatio{1,8,2,5},dynAttack{0.1,100,10,5},dynRelease{5,1000,100,5},dynMakeup{-12,24,0,5},dynRange{0,80,80,5};
inline constexpr ParameterSpec detectorFrequency{2000,12000,6000,5};
inline constexpr ParameterSpec eqGain{-18,18,0,5},eqQ{0.25,8,0.7071067811865476,5};
inline constexpr ParameterSpec delayFeedbackSpec{0,0.95,0.25,5};
inline constexpr ParameterSpec upwardRange{0,24,12,5};
inline constexpr ParameterSpec reverbDamping{0,1,0.35,5};
inline constexpr ParameterSpec graphicBandGain{-12,12,0,5};
inline constexpr std::array<double,8> graphicCenters{62.5,125,250,500,1000,2000,4000,8000};
inline constexpr double graphicQ=1.4142135623730950488;
inline constexpr std::array<ModuleSpec,59> registry{{
 {"gain",{-36,12,0,5},{0,1,1,5}},
 {"lowpass",{40,18000,1500,5},{0,1,1,5}},
 {"saturation",{1,8,2,5},{0,1,1,5}},
 {"highpass",{40,18000,100,5},{0,1,1,5}},
 {"compressor",{-60,0,-18,5},{0,1,1,5}},
 {"limiter",{-24,0,-1,5},{0,1,1,5}},
 {"gate",{-60,0,-45,5},{0,1,1,5}},
 {"delay",{1,100,75,5},{0,1,1,5}},
 {"tremolo",{0.1,10,3,5},{0,1,1,5}},
 {"chorus",{0.1,10,0.8,5},{0,1,1,5}},
 {"ambience",{0,0.75,0.5,5},{0,1,1,5}},
 {"dc_blocker",{5,100,20,5},{0,1,1,5}},
 {"stereo_width",{0,2,1,5},{0,1,1,5}},
 {"stereo_balance",{-1,1,0,5},{0,1,1,5}},
 {"low_shelf",{40,18000,250,5},{0,1,1,5}},
 {"high_shelf",{40,18000,4000,5},{0,1,1,5}},
 {"parametric_bell",{40,18000,1000,5},{0,1,1,5}},
 {"notch",{40,18000,1000,5},{0,1,1,5}},
 {"bandpass",{40,18000,1000,5},{0,1,1,5}},
 {"allpass",{40,18000,1000,5},{0,1,1,5}},
 {"studio_compressor",{-60,0,-18,5},{0,1,1,5}},
 {"lookahead_limiter",{-24,0,-1,5},{0,1,1,5}},
 {"studio_gate",{-80,0,-45,5},{0,1,1,5}},
 {"downward_expander",{-80,0,-35,5},{0,1,1,5}},
 {"resonant_lowpass",{40,18000,1500,5},{0,1,1,5}},
 {"resonant_highpass",{40,18000,100,5},{0,1,1,5}},
 {"tilt_eq",{40,18000,1000,5},{0,1,1,5}},
 {"lowpass_24",{40,18000,1500,5},{0,1,1,5}},
 {"highpass_24",{40,18000,100,5},{0,1,1,5}},
 {"de_esser",{-60,0,-30,5},{0,1,1,5}},
 {"soft_clipper",{-24,0,-6,5},{0,1,1,5}},
 {"hard_clipper",{-24,0,-6,5},{0,1,1,5}},
 {"overdrive",{0,36,12,5},{0,1,1,5}},
 {"tube_saturation",{0,24,6,5},{0,1,1,5}},
 {"tape_saturation",{0,24,6,5},{0,1,1,5}},
 {"waveshaper",{0,0.95,0.5,5},{0,1,1,5}},
 {"bitcrusher",{1,16,8,5},{0,1,1,5}},
 {"sample_rate_reducer",{100,48000,8000,5},{0,1,1,5}},
 {"vibrato",{0.1,10,5,5},{0,1,1,5}},
 {"flanger",{0.05,5,0.3,5},{0,1,1,5}},
 {"phaser",{0.05,5,0.5,5},{0,1,1,5}},
 {"ring_modulator",{20,2000,440,5},{0,1,1,5}},
 {"auto_filter",{0.05,10,1,5},{0,1,1,5}},
 {"harmonic_tremolo",{0.1,10,3,5},{0,1,1,5}},
 {"auto_pan",{0.1,10,1,5},{0,1,1,5}},
 {"stereo_tremolo",{0.1,20,4,5},{0,1,1,5}},
 {"rotary_speaker",{0.1,8,1.5,5},{0,1,1,5}},
 {"ping_pong_delay",{10,1000,250,5},{0,1,1,5}},
 {"feedback_delay",{1,100,75,5},{0,1,1,5}},
 {"transient_shaper",{-18,18,0,5},{0,1,1,5}},
 {"upward_compressor",{-60,0,-30,5},{0,1,1,5}},
 {"plate_reverb",{0.2,6,1.8,5},{0,1,1,5}},
 {"room_reverb",{0.15,3,0.7,5},{0,1,1,5}},
 {"hall_reverb",{0.5,12,3.5,5},{0,1,1,5}},
 {"pan",{-1,1,0,5},{0,1,1,5}},
 {"mono",{0,2,0,0},{0,1,1,5}},
 {"polarity_invert",{0,3,3,0},{0,1,1,5}},
 {"mid_side",{-18,18,0,5},{0,1,1,5}},
 {"graphic_eq",{-12,12,0,5},{0,1,1,5}},
}};
}
