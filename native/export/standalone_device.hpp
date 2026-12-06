#pragma once
#include "standalone_audio.hpp"
#include "miniaudio.h"
#include <iostream>
#include <thread>
#include <chrono>
namespace standalone {
inline void deviceCallback(ma_device* d,void* output,const void* input,ma_uint32 frames){
 static_cast<Callback*>(d->pUserData)->process(static_cast<const float*>(input),static_cast<float*>(output),frames);
}
inline int physicalDevices(int captureIndex=-1,int playbackIndex=-1,unsigned seconds=0){
 ma_context ctx{};
 if(ma_context_init(nullptr,0,nullptr,&ctx)!=MA_SUCCESS)return 1;
 struct ContextGuard{ma_context* p;~ContextGuard(){ma_context_uninit(p);}} guard{&ctx};
 ma_device_info *playback=nullptr,*capture=nullptr;ma_uint32 np=0,nc=0;
 if(ma_context_get_devices(&ctx,&playback,&np,&capture,&nc)!=MA_SUCCESS)return 1;
 if(!seconds){for(ma_uint32 i=0;i<nc;++i)std::cout<<"capture "<<i<<" "<<capture[i].name<<"\n";for(ma_uint32 i=0;i<np;++i)std::cout<<"playback "<<i<<" "<<playback[i].name<<"\n";return 0;}
 if(captureIndex<0||playbackIndex<0||unsigned(captureIndex)>=nc||unsigned(playbackIndex)>=np||seconds>60)return 2;
 Callback callback(48000);
 ma_device_config config=ma_device_config_init(ma_device_type_duplex);
 config.capture.pDeviceID=&capture[captureIndex].id;config.playback.pDeviceID=&playback[playbackIndex].id;
 config.capture.format=config.playback.format=ma_format_f32;config.capture.channels=config.playback.channels=2;
 config.sampleRate=48000;config.dataCallback=deviceCallback;config.pUserData=&callback;
 ma_device device{};if(ma_device_init(&ctx,&config,&device)!=MA_SUCCESS)return 1;
 struct DeviceGuard{ma_device* p;~DeviceGuard(){ma_device_uninit(p);}} dg{&device};
 if(ma_device_start(&device)!=MA_SUCCESS)return 1;
 std::this_thread::sleep_for(std::chrono::seconds(seconds));
 return ma_device_stop(&device)==MA_SUCCESS?0:1;
}
}
