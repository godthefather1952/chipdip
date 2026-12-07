#pragma once
// Generated from packages/project-engine/module-registry.json; checked by JS test.
#include <array>
#include <string_view>
namespace chipdip::v2 {
struct ParameterSpec { double min,max,initial,smoothingMs; };
struct ModuleSpec { std::string_view kind; ParameterSpec value,mix; };
inline constexpr std::array<ModuleSpec,11> registry{{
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
}};
}
