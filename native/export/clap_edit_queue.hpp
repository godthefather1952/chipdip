#pragma once
// Single UI producer, single CLAP process/flush consumer. No allocation or locks.
#include <array>
#include <atomic>
#include <cstdint>
#include <cstddef>
namespace chipdip::ui {
enum class EditKind : std::uint8_t { begin, value, end };
struct Edit { EditKind kind; std::uint32_t id; double value; };
template<std::size_t Capacity=256> class EditQueue {
 static_assert(Capacity>=4 && Capacity<=65536);
 static_assert(std::atomic<std::uint32_t>::is_always_lock_free);
 std::array<Edit,Capacity> data{};
 std::atomic<std::uint32_t> read{0},write{0};
 bool held=false; std::uint32_t heldId=0;
 std::uint32_t freeSlots() const noexcept {
  auto w=write.load(std::memory_order_relaxed),r=read.load(std::memory_order_acquire);
  return (r+Capacity-w-1)%Capacity;
 }
 void push(Edit e) noexcept {
  auto w=write.load(std::memory_order_relaxed);data[w]=e;
  write.store((w+1)%Capacity,std::memory_order_release);
 }
public:
 bool begin(std::uint32_t id) noexcept {
  if(held||freeSlots()<3)return false;
  held=true;heldId=id;push({EditKind::begin,id,0});return true;
 }
 bool value(std::uint32_t id,double v) noexcept {
  if(!held||id!=heldId||freeSlots()<2)return false;
  push({EditKind::value,id,v});return true;
 }
 bool end(std::uint32_t id) noexcept {
  if(!held||id!=heldId)return false;
  push({EditKind::end,id,0});held=false;return true;
 }
 // Keep the event queued if the host output list refuses it.
 template<class Sink> void drain(Sink&& sink) noexcept {
  auto r=read.load(std::memory_order_relaxed);
  const auto limit=write.load(std::memory_order_acquire);
  while(r!=limit){if(!sink(data[r]))break;r=(r+1)%Capacity;read.store(r,std::memory_order_release);}
 }
};
}
