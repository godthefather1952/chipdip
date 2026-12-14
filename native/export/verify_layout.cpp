// Compile the actual generated layout from each format; no plugin binary is loaded.
#include "generated_project.hpp"
#include "generated_layout.hpp"
#include <array>
#include <cmath>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <vector>
using namespace chipdip::ui;
void check(bool v,const char* m){if(!v)throw std::runtime_error(m);}
struct Host{
 double value=.5;bool allowed=true;std::vector<char> events;std::uint32_t id=0;
 bool begin(std::uint32_t p){if(!allowed)return false;id=p;events.push_back('b');return true;}
 double read(std::uint32_t p){check(id==p,"read id");return value;}
 void perform(std::uint32_t p,double v){check(id==p&&v>=0&&v<=1,"perform id/range");events.push_back('p');value=v;}
 void end(std::uint32_t p){check(id==p,"end id");events.push_back('e');}
};
int main(){try{
 constexpr auto c=generated::canvas;
 check(foregroundColor(0xffffff)==0&&foregroundColor(0)==0xffffff&&foregroundColor(0xeeeeee)==0&&foregroundColor(0x202024)==0xffffff,"contrast-aware native label color");
 static_assert(valid(c)&&c.enabled&&c.width==720&&c.height==400);
 static_assert(c.background==0x202024&&c.accent==0xdcef48&&c.controls.size()==2);
 static_assert(c.controls[0].id==generated::params[1].id&&c.controls[1].id==generated::params[0].id);
 static_assert(c.controls[0].min==40&&c.controls[0].max==18000&&c.controls[0].initial==3000);
 static_assert(c.controls[1].label=="Output Gain"&&c.controls[1].kind==Kind::slider);
 check(hit(c,{120,80})==&c.controls[0]&&hit(c,{216,80})==nullptr,"hit boundaries");
 check(hit(c,{-1,0})==nullptr&&hit(c,{720,0})==nullptr&&hit(c,{NAN,0})==nullptr,"invalid point");
 check(physical(c.controls[1],0)==-36&&physical(c.controls[1],1)==12&&normalized(c.controls[1],-12)==.5,"gain conversion");
 check(std::abs(physical(c.controls[0],normalized(c.controls[0],3000))-3000)<1e-9,"filter conversion");
 auto line=knobIndicator(c.controls[0],.5);check(std::abs(line.end.x-168)<1e-9&&std::abs(line.end.y-95)<1e-9,"indicator geometry");
 check(sliderThumbY(c.controls[1],0)==135&&sliderThumbY(c.controls[1],1)==92,"slider geometry");
 Host host;Surface s(c);check(!s.down(host,{0,0}),"empty click");host.allowed=false;check(!s.down(host,{130,90})&&!s.dragging(),"host rejection");
 host.allowed=true;check(s.down(host,{130,100})&&host.id==c.controls[0].id,"knob down");
 check(!s.down(host,{230,100})&&!s.step(host,c.controls[1].id,.1),"one gesture at a time");
 check(s.move(host,{130,40})&&host.value==1,"knob max");check(s.move(host,{130,220})&&host.value==0,"knob min");
 check(!s.move(host,{130,std::numeric_limits<double>::quiet_NaN()}),"invalid movement");
 check(s.cancel(host)&&!s.dragging()&&!s.up(host),"cancel once");
 check(host.events==std::vector<char>({'b','p','p','e'}),"balanced knob gestures");
 host.events.clear();check(s.down(host,{230,96})&&host.value==1,"slider top");check(s.move(host,{230,139})&&host.value==0,"slider bottom");
 check(s.up(host)&&host.events==std::vector<char>({'b','p','p','e'}),"balanced slider gestures");
 host.events.clear();check(s.step(host,c.controls[1].id,.25)&&host.value==.25&&host.events==std::vector<char>({'b','p','e'}),"keyboard step");
 check(!s.step(host,0xffffffff,.1),"unknown control");
 // Layout v3 sizes: legacy 96x100 geometry is exact; larger boxes scale it; undrawable sizes are invalid.
 static_assert(drawableSize(Kind::knob,48,48)&&drawableSize(Kind::knob,400,400)&&!drawableSize(Kind::knob,47,100)&&!drawableSize(Kind::knob,96,401));
 static_assert(drawableSize(Kind::slider,24,64)&&drawableSize(Kind::slider,400,800)&&!drawableSize(Kind::slider,23,100)&&!drawableSize(Kind::slider,96,63));
 {const Control big{1u,Kind::knob,"Big","",10,20,192,200,0,1,0},tall{2u,Kind::slider,"Tall","",300,0,48,320,0,1,0};
  const auto k=knobGeometry(big);check(k.cx==106&&k.cy==92&&k.r==48,"scaled knob geometry");
  const auto l=knobIndicator(big,.5),legacy=knobIndicator(c.controls[0],.5);
  check(std::abs((l.end.x-k.cx)-2*(legacy.end.x-c.controls[0].x-48))<1e-9&&std::abs((l.end.y-k.cy)-2*(legacy.end.y-c.controls[0].y-36))<1e-9,"scaled indicator");
  const auto sg=sliderGeometry(tall);auto near=[](double a,double b){return std::abs(a-b)<1e-9;};check(near(sg.x,324)&&near(sg.top,38.4)&&near(sg.bottom,176)&&near(sg.thumbWidth,10),"scaled slider geometry");
  check(near(sliderThumbY(tall,0),176)&&std::abs(sliderThumbY(tall,1)-38.4)<1e-9,"scaled slider travel");
  const std::array<Control,2> controls{big,tall};const Canvas canvas{true,720,400,0,0xffffff,controls};check(valid(canvas),"v3 canvas valid");
  auto bad=controls;bad[1].height=63;check(!valid(Canvas{true,720,400,0,0xffffff,bad}),"undrawable size rejected");
  Host h;Surface sv(canvas);check(sv.down(h,{324,188.8})&&near(h.value,0),"scaled slider bottom");check(sv.move(h,{324,188.8-3.2*43})&&std::abs(h.value-1)<1e-9,"scaled slider top");sv.up(h);
  check(hit(canvas,{201,219})==&controls[0]&&hit(canvas,{202,221})==nullptr,"scaled hit box");}
 std::cout<<"Generated native layout: geometry, stable format binding, normalized conversion, pointer/keyboard gestures and host rejection passed.\n";return 0;
 }catch(const std::exception& e){std::cerr<<e.what()<<"\n";return 1;}}
