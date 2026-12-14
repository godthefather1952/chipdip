#pragma once
#include <windows.h>
#include "ui_model.hpp"
namespace chipdip::ui {
inline COLORREF nativeRgb(unsigned v){return RGB((v>>16)&255,(v>>8)&255,v&255);}
template<class Adapter> void paintWin32(HWND w,HDC dc,const Canvas& canvas,Adapter& a){
RECT rc;GetClientRect(w,&rc);auto bg=CreateSolidBrush(nativeRgb(canvas.background));FillRect(dc,&rc,bg);DeleteObject(bg);
 auto pen=CreatePen(PS_SOLID,2,nativeRgb(canvas.accent));auto old=SelectObject(dc,pen);auto brush=SelectObject(dc,GetStockObject(NULL_BRUSH));SetBkMode(dc,TRANSPARENT);auto oldTextColor=SetTextColor(dc,nativeRgb(foregroundColor(canvas.background)));
 for(const auto& q:canvas.controls){double v=a.read(q.id);if(q.kind==Kind::knob){auto k=knobGeometry(q);Ellipse(dc,pixel(k.cx-k.r),pixel(k.cy-k.r),pixel(k.cx+k.r),pixel(k.cy+k.r));auto l=knobIndicator(q,v);MoveToEx(dc,int(l.start.x),int(l.start.y),nullptr);LineTo(dc,int(l.end.x),int(l.end.y));}else{auto s=sliderGeometry(q);MoveToEx(dc,pixel(s.x),pixel(s.top),nullptr);LineTo(dc,pixel(s.x),pixel(s.bottom));int y=int(sliderThumbY(q,v));Rectangle(dc,pixel(s.x-s.thumbWidth/2),y-3,pixel(s.x+s.thumbWidth/2),y+3);}TextOutA(dc,q.x+4,q.y+q.height-35,q.label.data(),int(q.label.size()));}
 SetTextColor(dc,oldTextColor);SelectObject(dc,brush);SelectObject(dc,old);DeleteObject(pen);}
}
