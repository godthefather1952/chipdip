#pragma once
#include <X11/Xlib.h>
#include "ui_model.hpp"
namespace chipdip::ui {
template<class Adapter> void paintX11(Display* d,Window w,GC g,const Canvas& canvas,Adapter& a){
 XSetForeground(d,g,canvas.background);XFillRectangle(d,w,g,0,0,canvas.width,canvas.height);
 for(const auto& q:canvas.controls){
  XSetForeground(d,g,canvas.accent);double v=a.read(q.id);
  if(q.kind==Kind::knob){auto k=knobGeometry(q);XDrawArc(d,w,g,pixel(k.cx-k.r),pixel(k.cy-k.r),pixel(2*k.r),pixel(2*k.r),0,360*64);auto l=knobIndicator(q,v);XDrawLine(d,w,g,l.start.x,l.start.y,l.end.x,l.end.y);}
  else{auto s=sliderGeometry(q);XDrawLine(d,w,g,pixel(s.x),pixel(s.top),pixel(s.x),pixel(s.bottom));XFillRectangle(d,w,g,pixel(s.x-s.thumbWidth/2),static_cast<int>(sliderThumbY(q,v))-3,pixel(s.thumbWidth),6);}
  XSetForeground(d,g,foregroundColor(canvas.background));XDrawString(d,w,g,q.x+4,q.y+q.height-20,q.label.data(),static_cast<int>(q.label.size()));
 }XFlush(d);
}
}
