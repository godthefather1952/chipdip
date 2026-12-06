# Local macOS development bundle only. Do not install, codesign or notarize.
if(NOT APPLE)
  message(FATAL_ERROR "AUv2 requires macOS")
endif()
if(NOT EXISTS "${CHIPDIP_AUDIOUNIT_SDK}/include/AudioUnitSDK/AUBase.h")
  message(FATAL_ERROR "Supply the complete pinned Apple AudioUnitSDK via CHIPDIP_AUDIOUNIT_SDK")
endif()
execute_process(COMMAND "${GIT_EXECUTABLE}" -C "${CHIPDIP_AUDIOUNIT_SDK}" rev-parse HEAD
  OUTPUT_VARIABLE au_sdk_sha OUTPUT_STRIP_TRAILING_WHITESPACE RESULT_VARIABLE au_status)
if(NOT au_status EQUAL 0 OR NOT au_sdk_sha STREQUAL "bd98b31feff57a15989fcfab4cd86dc63382b1ac")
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
add_library(chipdip-generated-auv2 MODULE "${au_wrapper}/auwrapper.mm"
  "${au_wrapper}/aucocoaview.mm" "${au_wrapper}/NSDataIBStream.mm")
set_target_properties(chipdip-generated-auv2 PROPERTIES BUNDLE TRUE BUNDLE_EXTENSION component
  PREFIX "" OUTPUT_NAME "chipdip-generated-auv2"
  OBJCXX_STANDARD 23 OBJCXX_STANDARD_REQUIRED ON
  MACOSX_BUNDLE_INFO_PLIST "${CMAKE_CURRENT_SOURCE_DIR}/Info.plist")
target_compile_features(chipdip-generated-auv2 PRIVATE cxx_std_23)
target_compile_definitions(chipdip-generated-auv2 PRIVATE
  SMTG_AUWRAPPER_USES_AUSDK CA_USE_AUDIO_PLUGIN_ONLY=0
  SMTG_AUCocoaUIBase_CLASS_NAME=CHIPDIP_AUCocoaUIBase)
target_include_directories(chipdip-generated-auv2 PRIVATE "${CHIPDIP_VST3_SDK}")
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
