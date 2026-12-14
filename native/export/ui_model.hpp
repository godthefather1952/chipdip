#pragma once
// UI-thread-only data and gesture behavior shared by native format adapters.
// No platform handles, code generation, host calls from the audio thread, or allocation.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <numbers>
#include <span>
#include <string_view>
namespace chipdip::ui {
enum class Kind {knob,slider};
struct Control{
 std::uint32_t id;Kind kind;std::string_view label,unit;
 int x,y,width,height;double min,max,initial;
};
struct Canvas{
 bool enabled;int width,height;std::uint32_t background,accent;
 std::span<const Control> controls;
};
// Drawable control sizes (layout v3; v1/v2 controls are 96x100). Keep equal to
// packages/project-engine/layout.cjs SIZE; the export preflight refuses anything else.
constexpr bool drawableSize(Kind k,int w,int h){
 return k==Kind::knob?(w>=48&&w<=400&&h>=48&&h<=400):(w>=24&&w<=400&&h>=64&&h<=800);
}
constexpr bool valid(Canvas c){
 if(!c.enabled)return c.width==0&&c.height==0&&c.controls.empty();
 if(c.width<320||c.width>1200||c.height<240||c.height>1200||c.background>0xffffff||c.accent>0xffffff||c.controls.size()>96)return false;
 for(size_t i=0;i<c.controls.size();++i){
  const auto& q=c.controls[i];
  if(q.id==0xffffffff||q.label.empty()||!drawableSize(q.kind,q.width,q.height)||q.x<0||q.y<0||q.x>c.width-q.width||q.y>c.height-q.height||!(q.min<q.max&&q.initial>=q.min&&q.initial<=q.max))return false;
  for(size_t j=0;j<i;++j)if(q.id==c.controls[j].id)return false;
 }
 return true;
}
// Choose black or white text against the authored solid background using relative luminance.
// The cutoff is the equal-contrast point for black versus white.
inline std::uint32_t foregroundColor(std::uint32_t rgb)noexcept{
 auto linear=[](unsigned v){const double s=v/255.;return s<=.04045?s/12.92:std::pow((s+.055)/1.055,2.4);};
 const double l=.2126*linear((rgb>>16)&255)+.7152*linear((rgb>>8)&255)+.0722*linear(rgb&255);
 return l>.179128784747792?0x000000u:0xffffffu;
}
inline double clamp(double v)noexcept{return std::isfinite(v)?std::clamp(v,0.,1.):0.;}
inline double normalized(const Control& c,double plain)noexcept{return clamp((plain-c.min)/(c.max-c.min));}
inline double physical(const Control& c,double value)noexcept{return std::clamp(c.min+(c.max-c.min)*clamp(value),c.min,c.max);}
struct Point{double x,y;};
struct Line{Point start,end;};
// Geometry scales from the legacy 96x100 box; at 96x100 every value equals the v1/v2 constants exactly.
inline double scaleX(const Control& c)noexcept{return c.width/96.;}
inline double scaleY(const Control& c)noexcept{return c.height/100.;}
struct Knob{double cx,cy,r,scale;};
inline Knob knobGeometry(const Control& c)noexcept{const double s=std::min(scaleX(c),scaleY(c));return {c.x+c.width/2.,c.y+36*scaleY(c),24*s,s};}
struct Slider{double x,top,bottom,thumbWidth,thumbHeight;};
inline Slider sliderGeometry(const Control& c)noexcept{return {c.x+c.width/2.,c.y+12*scaleY(c),c.y+55*scaleY(c),20*scaleX(c),6};}
inline Line knobIndicator(const Control& c,double value)noexcept{
 const double a=(-135+270*clamp(value))*std::numbers::pi/180;
 const auto k=knobGeometry(c);
 return {{k.cx+11*k.scale*std::sin(a),k.cy-11*k.scale*std::cos(a)},{k.cx+21*k.scale*std::sin(a),k.cy-21*k.scale*std::cos(a)}};
}
inline double sliderThumbY(const Control& c,double value)noexcept{return c.y+55*scaleY(c)-43*scaleY(c)*clamp(value);}
inline int pixel(double v)noexcept{return static_cast<int>(std::lround(v));}
inline const Control* hit(Canvas c,Point p)noexcept{
 if(!c.enabled||!std::isfinite(p.x)||!std::isfinite(p.y)||p.x<0||p.y<0||p.x>=c.width||p.y>=c.height)return nullptr;
 // Last drawn control wins for overlapping rectangles.
 for(auto i=c.controls.rbegin();i!=c.controls.rend();++i)if(p.x>=i->x&&p.x<i->x+i->width&&p.y>=i->y&&p.y<i->y+i->height)return &*i;
 return nullptr;
}
// Host adapter uses normalized values (CLAP converts to/from physical values).
// begin(id)->bool, read(id)->double, perform(id,normalized)->void, end(id)->void.
// Canvas data must outlive Surface. All interactions are on the UI thread.
class Surface{
 Canvas canvas;const Control* held=nullptr;double startY=0,startValue=0,lastValue=0;
public:
 explicit Surface(Canvas c):canvas(c){}
 Surface(const Surface&)=delete;Surface& operator=(const Surface&)=delete;
 bool dragging()const noexcept{return held!=nullptr;}
 template<class Host>bool down(Host& host,Point p){
  if(held)return false;auto* q=hit(canvas,p);if(!q)return false;
  if(!host.begin(q->id))return false;
  held=q;startY=p.y;startValue=lastValue=clamp(host.read(q->id));
  if(q->kind==Kind::slider)move(host,p);
  return true;
 }
 template<class Host>bool move(Host& host,Point p){
  if(!held||!std::isfinite(p.y))return false;
  const double v=held->kind==Kind::knob?clamp(startValue+(startY-p.y)/120.):clamp((held->y+59*scaleY(*held)-p.y)/(43*scaleY(*held)));
  if(v!=lastValue){host.perform(held->id,v);lastValue=v;}return true;
 }
 template<class Host>bool up(Host& host){if(!held)return false;const auto id=held->id;held=nullptr;host.end(id);return true;}
 template<class Host>bool cancel(Host& host){return up(host);}
 template<class Host>bool step(Host& host,std::uint32_t id,double delta){
  if(held||!std::isfinite(delta)||!canvas.enabled)return false;
  for(const auto& q:canvas.controls)if(q.id==id){
   if(!host.begin(id))return false;const double v=clamp(host.read(id));const double next=clamp(v+delta);
   if(next!=v)host.perform(id,next);host.end(id);return true;
  }
  return false;
 }
};
}
