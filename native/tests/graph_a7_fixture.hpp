#pragma once
#include "graph_runtime.hpp"
namespace graph_generated {
inline constexpr size_t channels=2;
inline constexpr std::array<chipdip::graph::Node,8> nodes{{
{chipdip::graph::Kind::input,0,0,{}},
{chipdip::graph::Kind::relay,0,1,{0}},
{chipdip::graph::Kind::effect,0,1,{1}},
{chipdip::graph::Kind::relay,0,1,{1}},
{chipdip::graph::Kind::effect,1,1,{3}},
{chipdip::graph::Kind::relay,0,1,{4}},
{chipdip::graph::Kind::merge,0,2,{2,5}},
{chipdip::graph::Kind::output,0,1,{6}}
}};
}
