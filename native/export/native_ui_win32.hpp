#pragma once
#include <windows.h>
#include "ui_model.hpp"
namespace chipdip::ui {
inline COLORREF nativeRgb(unsigned v){return RGB((v>>16)&255,(v>>8)&255,v&255);}
template<class Adapter> void paintWin32(HWND w,HDC dc,const Canvas& canvas,Adapter& a){
RECT rc;GetClientRect(w,&rc);auto bg=CreateSolidBrush(nativeRgb(canvas.background));FillRect(dc,&rc,bg);DeleteObject(bg);
 auto pen=CreatePen(PS_SOLID,2,nativeRgb(canvas.accent));auto old=SelectObject(dc,pen);auto brush=SelectObject(dc,GetStockObject(NULL_BRUSH));SetBkMode(dc,TRANSPARENT);SetTextColor(dc,RGB(255,255,255));
 for(const auto& q:canvas.controls){double v=a.read(q.id);if(q.kind==Kind::knob){Ellipse(dc,q.x+24,q.y+12,q.x+72,q.y+60);auto l=knobIndicator(q,v);MoveToEx(dc,int(l.start.x),int(l.start.y),nullptr);LineTo(dc,int(l.end.x),int(l.end.y));}else{MoveToEx(dc,q.x+48,q.y+12,nullptr);LineTo(dc,q.x+48,q.y+55);int y=int(sliderThumbY(q,v));Rectangle(dc,q.x+38,y-3,q.x+58,y+3);}TextOutA(dc,q.x+4,q.y+65,q.label.data(),int(q.label.size()));}
 SelectObject(dc,brush);SelectObject(dc,old);DeleteObject(pen);}
}
