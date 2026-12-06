#pragma once
#include <X11/Xlib.h>
#include "ui_model.hpp"
namespace chipdip::ui {
template<class Adapter> void paintX11(Display* d,Window w,GC g,const Canvas& canvas,Adapter& a){
 XSetForeground(d,g,canvas.background);XFillRectangle(d,w,g,0,0,canvas.width,canvas.height);
 for(const auto& q:canvas.controls){
  XSetForeground(d,g,canvas.accent);double v=a.read(q.id);
  if(q.kind==Kind::knob){XDrawArc(d,w,g,q.x+24,q.y+12,48,48,0,360*64);auto l=knobIndicator(q,v);XDrawLine(d,w,g,l.start.x,l.start.y,l.end.x,l.end.y);}
  else{XDrawLine(d,w,g,q.x+48,q.y+12,q.x+48,q.y+55);XFillRectangle(d,w,g,q.x+38,static_cast<int>(sliderThumbY(q,v))-3,20,6);}
  XSetForeground(d,g,0xffffff);XDrawString(d,w,g,q.x+4,q.y+80,q.label.data(),static_cast<int>(q.label.size()));
 }XFlush(d);
}
}
