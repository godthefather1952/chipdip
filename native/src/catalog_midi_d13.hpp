#pragma once
#include "catalog_midi_voices.hpp"
#include "catalog_instruments.hpp"
namespace chipdip::midi {
namespace src=chipdip::instruments;
inline bool tonalNote(unsigned n,double rate)noexcept{return n<=127&&src::noteHz(double(n)-2)>=20&&src::noteHz(double(n)+2)<=std::min(20000.,.45*rate);}
class OscSource{
 double sr;src::Wave wave;src::Oscillator osc;
public:
 OscSource(double r,src::Wave w=src::Wave::sine):sr(r),wave(w),osc(r){if(!src::waveOK(w))throw std::invalid_argument("wave");}
 bool supports(unsigned n)const noexcept{return tonalNote(n,sr);}void bend(unsigned n,double b)noexcept{osc.set(src::noteHz(n+b),wave,1);}void start(unsigned n,double b)noexcept{osc.reset();bend(n,b);}void reset()noexcept{osc.reset();}bool ended()const noexcept{return false;}Frame tick()noexcept{const double x=osc.tick();return {x,x};}
};
class TableSource{
 double sr;src::Wavetable osc;
public:
 TableSource(const src::Table& t,double r):sr(r),osc(t,r){}TableSource(const src::Table&&,double)=delete;
 bool supports(unsigned n)const noexcept{return tonalNote(n,sr);}void bend(unsigned n,double b)noexcept{osc.set(src::noteHz(n+b),1);}void start(unsigned n,double b)noexcept{osc.reset();bend(n,b);}void reset()noexcept{osc.reset();}bool ended()const noexcept{return false;}Frame tick()noexcept{const double x=osc.tick();return {x,x};}
};
class SampleSource{
 const src::Sample& asset;double sr;unsigned root;bool loop;size_t begin,end;src::Sampler sample;
public:
 SampleSource(const src::Sample& a,double r,unsigned key,bool looping,size_t first,size_t last):asset(a),sr(r),root(key),loop(looping),begin(first),end(last),sample(a,r){if(root>127||!sample.set(0,1,loop,begin,end))throw std::invalid_argument("sample settings");}SampleSource(const src::Sample&&,double,unsigned,bool,size_t,size_t)=delete;
 bool supports(unsigned n)const noexcept{const double st=double(n)-root,ratio=asset.rate()/sr;return n<=127&&st>=-22&&st<=22&&ratio*std::exp2((st-2)/12)>=1./64&&ratio*std::exp2((st+2)/12)<=4;}
 void bend(unsigned n,double b)noexcept{sample.set(double(n)-root+b,1,loop,begin,end);}void start(unsigned n,double b)noexcept{sample.reset();bend(n,b);sample.trigger();}void reset()noexcept{sample.reset();}bool ended()const noexcept{return !sample.playing();}Frame tick()noexcept{return sample.tick();}
};
class NoiseSource{
 src::Noise noise;
public:
 explicit NoiseSource(uint32_t seed):noise(seed){}bool supports(unsigned n)const noexcept{return n<=127;}void bend(unsigned,double)noexcept{}void start(unsigned,double)noexcept{noise.reset();}void reset()noexcept{noise.reset();}bool ended()const noexcept{return false;}Frame tick()noexcept{const double x=noise.tick();return {x,x};}
};
template<class Source>class D13Voice{
 Source source;src::Envelope env;
public:
 D13Voice(Source s,double r,src::ADSR a):source(std::move(s)),env(r){if(!env.set(a))throw std::invalid_argument("voice envelope");}
 bool supports(unsigned n)const noexcept{return source.supports(n);}void start(unsigned n,double b)noexcept{env.reset();source.start(n,b);env.gate(true);}void bend(unsigned n,double b)noexcept{source.bend(n,b);}void release()noexcept{env.gate(false);}void reset()noexcept{source.reset();env.reset();}bool idle()const noexcept{return env.idle()||source.ended();}Frame tick()noexcept{if(idle())return {};auto x=source.tick();const double e=env.tick();if(idle())reset();return {x[0]*e,x[1]*e};}
};
}
