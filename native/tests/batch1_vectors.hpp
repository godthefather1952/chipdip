#pragma once
// Test-only transfer matrices produced by an independent analytical oracle.
#include <array>
#include <cmath>
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <stdexcept>
#include <string>
#include <vector>
namespace batch1 {
constexpr double pi=3.14159265358979323846;
struct Mismatch:std::runtime_error{using std::runtime_error::runtime_error;};
struct Parameter{uint32_t id;double min,max;std::string key;};
struct Row{
 double rate,value,mix,gain,q,hz;std::array<double,8> matrix{};
 double plain(const std::string& key)const{if(key=="value")return value;if(key=="mix")return mix;if(key=="gain")return gain;if(key=="q")return q;throw std::runtime_error("unknown fixture parameter");}
 size_t settle()const{return static_cast<size_t>(rate*.4);}
 size_t frames()const{return settle()+2048;}
 double phase(size_t i)const{return 2*pi*hz*double(i)/rate;}
 double sample(size_t i,size_t ch)const{return ch?.055*std::cos(phase(i)+.8):.08*std::cos(phase(i));}
 double expected(size_t i,size_t ch)const{const auto w=phase(i);const auto k=ch*4;return .08*(matrix[k]*std::cos(w)-matrix[k+1]*std::sin(w))+.055*(matrix[k+2]*std::cos(w+.8)-matrix[k+3]*std::sin(w+.8));}
 void verify(size_t i,size_t ch,double actual,double tolerance)const{
  if(i<settle())return;const auto e=expected(i,ch);
  if(!std::isfinite(actual)||std::abs(actual-e)>tolerance){std::cerr<<"GOLDEN_AUDIO_MISMATCH batch rate="<<rate<<" value="<<value<<" gain="<<gain<<" Q="<<q<<" mix="<<mix<<" Hz="<<hz<<" frame="<<i<<" channel="<<ch<<" actual="<<actual<<" expected="<<e<<"\n";throw Mismatch("batch audio mismatch");}
 }
};
struct Fixture{
 std::string kind;std::vector<Parameter> params;std::vector<Row> rows;
 explicit Fixture(const std::filesystem::path& path){std::ifstream in(path);size_t n=0,m=0;if(!(in>>kind>>n>>m)||n<2||n>4||m<1||m>256)throw std::runtime_error("invalid vector header");
  params.resize(n);rows.resize(m);for(auto& p:params)if(!(in>>p.id>>p.min>>p.max>>p.key)||!(p.min<p.max))throw std::runtime_error("invalid vector metadata");
  for(auto& r:rows){if(!(in>>r.rate>>r.value>>r.mix>>r.gain>>r.q>>r.hz))throw std::runtime_error("invalid vector row");for(auto& x:r.matrix)if(!(in>>x)||!std::isfinite(x))throw std::runtime_error("invalid matrix");}
  std::string trailing;if(in>>trailing)throw std::runtime_error("trailing fixture data");
 }
 void passed()const{std::cout<<"PASS batch1 "<<kind<<" "<<rows.size()<<" independent audio cases\n";}
};
}
