# Local macOS development bundle only. Do not install, codesign or notarize.
if(NOT APPLE)
  message(FATAL_ERROR "AUv2 requires macOS")
endif()
if(NOT EXISTS "${CHIPDIP_AUDIOUNIT_SDK}/include/AudioUnitSDK/AUBase.h")
  message(FATAL_ERROR "Supply the complete pinned Apple AudioUnitSDK via CHIPDIP_AUDIOUNIT_SDK")
endif()
if(NOT CHIPDIP_AUDIOUNIT_REVISION STREQUAL "bd98b31feff57a15989fcfab4cd86dc63382b1ac")
  message(FATAL_ERROR "Unexpected AudioUnitSDK revision")
endif()
file(GLOB au_sdk_sources "${CHIPDIP_AUDIOUNIT_SDK}/src/AudioUnitSDK/*.cpp")
if(NOT au_sdk_sources)
  message(FATAL_ERROR "AudioUnitSDK sources missing")
endif()
add_library(chipdip-au-sdk STATIC ${au_sdk_sources})
target_include_directories(chipdip-au-sdk PUBLIC "${CHIPDIP_AUDIOUNIT_SDK}/include")
target_compile_features(chipdip-au-sdk PUBLIC cxx_std_23)
target_link_libraries(chipdip-au-sdk PUBLIC "-framework AudioToolbox" "-framework CoreAudio" "-framework CoreMIDI")
set(au_wrapper "${CHIPDIP_VST3_SDK}/public.sdk/source/vst/auwrapper")
# CHIPDIP-owned, fixed compatibility correction for pinned VST3 3.8.0 wrapper.
# Its restoreState ignores the processor result. The processor validates the
# entire record set before applying it, so propagate rejection before any
# controller/bypass synchronization. Never modify the verified SDK checkout.
set(au_wrapper_input "${au_wrapper}/auwrapper.mm")
file(SHA256 "${au_wrapper_input}" au_wrapper_sha)
if(NOT au_wrapper_sha STREQUAL "5da841fd9447a793c2eb311135a1364449931fb3caaf0bd71377e39a0aae6fa9")
  message(FATAL_ERROR "Unexpected pinned AU wrapper content; review state error propagation before building")
endif()
file(READ "${au_wrapper_input}" au_wrapper_text)
set(au_restore_before [=[FUnknownPtr<IComponent> (audioProcessor)->setState (&stream);]=])
set(au_restore_after [=[if (FUnknownPtr<IComponent> (audioProcessor)->setState (&stream) != kResultOk)
                return kAudioUnitErr_InvalidPropertyValue;]=])
string(FIND "${au_wrapper_text}" "${au_restore_before}" au_restore_pos)
if(au_restore_pos EQUAL -1)
  message(FATAL_ERROR "Pinned AU restore anchor missing")
endif()
string(LENGTH "${au_wrapper_text}" au_wrapper_old_length)
string(REPLACE "${au_restore_before}" "${au_restore_after}" au_wrapper_text "${au_wrapper_text}")
string(LENGTH "${au_wrapper_text}" au_wrapper_new_length)
string(LENGTH "${au_restore_before}" au_restore_old_length)
string(LENGTH "${au_restore_after}" au_restore_new_length)
math(EXPR au_expected_length "${au_wrapper_old_length} - ${au_restore_old_length} + ${au_restore_new_length}")
if(NOT au_wrapper_new_length EQUAL au_expected_length)
  message(FATAL_ERROR "Pinned AU restore anchor must occur exactly once")
endif()
set(chipdip_au_wrapper_source "${CMAKE_CURRENT_BINARY_DIR}/chipdip-auwrapper.mm")
# Pin the exact transformed bytes before writing, then verify the actual file.
string(SHA256 au_wrapper_patched_sha "${au_wrapper_text}")
if(NOT au_wrapper_patched_sha STREQUAL "385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0")
  message(FATAL_ERROR "Patched AU wrapper output hash mismatch")
endif()
file(WRITE "${chipdip_au_wrapper_source}" "${au_wrapper_text}")
file(SHA256 "${chipdip_au_wrapper_source}" au_wrapper_written_sha)
if(NOT au_wrapper_written_sha STREQUAL "385869b6e116ee5a664cec03932d803b5888aab687dcd1f2d046806a2bd3a1c0")
  message(FATAL_ERROR "Written AU wrapper output hash mismatch")
endif()
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS "${au_wrapper_input}")
add_library(chipdip-generated-auv2 MODULE "${chipdip_au_wrapper_source}"
  "${au_wrapper}/aucocoaview.mm" "${au_wrapper}/NSDataIBStream.mm")
set_target_properties(chipdip-generated-auv2 PROPERTIES BUNDLE TRUE BUNDLE_EXTENSION component
  PREFIX "" OUTPUT_NAME "chipdip-generated-auv2"
  OBJCXX_STANDARD 23 OBJCXX_STANDARD_REQUIRED ON
  MACOSX_BUNDLE_INFO_PLIST "${CMAKE_CURRENT_SOURCE_DIR}/Info.plist")
target_compile_features(chipdip-generated-auv2 PRIVATE cxx_std_23)
target_compile_definitions(chipdip-generated-auv2 PRIVATE
  SMTG_AUWRAPPER_USES_AUSDK CA_USE_AUDIO_PLUGIN_ONLY=0
  SMTG_AUCocoaUIBase_CLASS_NAME=CHIPDIP_AUCocoaUIBase)
target_include_directories(chipdip-generated-auv2 PRIVATE "${CHIPDIP_VST3_SDK}" "${au_wrapper}")
target_link_libraries(chipdip-generated-auv2 PRIVATE chipdip-au-sdk sdk_hosting
  "-framework AudioUnit" "-framework AudioToolbox" "-framework CoreMIDI"
  "-framework CoreFoundation" "-framework Carbon" "-framework Cocoa" "-framework CoreAudio")
add_dependencies(chipdip-generated-auv2 chipdip-generated-vst3)
# Copy, rather than symlink, so the build tree's component is relocatable.
add_custom_command(TARGET chipdip-generated-auv2 POST_BUILD
  COMMAND "${CMAKE_COMMAND}" -E make_directory "$<TARGET_BUNDLE_DIR:chipdip-generated-auv2>/Contents/Resources"
  COMMAND "${CMAKE_COMMAND}" -E copy_directory "${package}"
    "$<TARGET_BUNDLE_DIR:chipdip-generated-auv2>/Contents/Resources/plugin.vst3"
  COMMAND "${CMAKE_COMMAND}" -E copy_if_different "${CHIPDIP_AUDIOUNIT_SDK}/LICENSE.txt"
    "$<TARGET_BUNDLE_DIR:chipdip-generated-auv2>/Contents/Resources/AudioUnitSDK-LICENSE.txt")
option(CHIPDIP_AUV2_FIXTURE_QA "Test fixed generated AU bundle without installation" OFF)
if(CHIPDIP_AUV2_FIXTURE_QA)
  if(NOT EXISTS "${CMAKE_CURRENT_SOURCE_DIR}/verify_auv2.cpp")
    message(FATAL_ERROR "Trusted AU fixture host missing")
  endif()
  file(GENERATE OUTPUT "${CMAKE_CURRENT_BINARY_DIR}/verify/$<CONFIG>/auv2_verify_path.hpp"
    CONTENT "#pragma once\n#define CHIPDIP_AUV2_VERIFY_PATH R\"aupath($<TARGET_BUNDLE_DIR:chipdip-generated-auv2>)aupath\"\n")
  add_executable(chipdip-auv2-verify verify_auv2.cpp)
  target_include_directories(chipdip-auv2-verify PRIVATE "${CMAKE_CURRENT_BINARY_DIR}/verify/$<CONFIG>")
  target_link_libraries(chipdip-auv2-verify PRIVATE "-framework CoreFoundation" "-framework AudioToolbox")
  add_dependencies(chipdip-auv2-verify chipdip-generated-auv2)
  add_test(NAME native_generated_auv2_bundle COMMAND chipdip-auv2-verify)
  set_tests_properties(native_generated_auv2_bundle PROPERTIES TIMEOUT 45)
endif()
