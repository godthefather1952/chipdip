#pragma once
// Generated from packages/project-engine/module-registry.json; checked by JS test.
#include <array>
#include <string_view>
namespace chipdip::v2 {
struct ParameterSpec { double min,max,initial,smoothingMs; };
struct ModuleSpec { std::string_view kind; ParameterSpec value,mix; };
inline constexpr ParameterSpec eqGain{-18,18,6,5},eqQ{0.25,8,0.7071067811865476,5};
inline constexpr std::array<ModuleSpec,20> registry{{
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
}};
}
