#pragma once
#import <Cocoa/Cocoa.h>
#include "ui_model.hpp"
namespace chipdip::ui {
template<class Adapter> void paintCocoa(NSRect bounds,const Canvas& canvas,Adapter& a){
 auto color=[](unsigned v){return [NSColor colorWithSRGBRed:((v>>16)&255)/255.0 green:((v>>8)&255)/255.0 blue:(v&255)/255.0 alpha:1];};
 [color(canvas.background) setFill];NSRectFill(bounds);
 for(const auto& q:canvas.controls){[color(canvas.accent) set];double v=a.read(q.id);
 NSBezierPath* line=[NSBezierPath bezierPath];[line setLineWidth:2];
 if(q.kind==Kind::knob){auto k=knobGeometry(q);[[NSBezierPath bezierPathWithOvalInRect:NSMakeRect(k.cx-k.r,k.cy-k.r,2*k.r,2*k.r)] stroke];auto l=knobIndicator(q,v);[line moveToPoint:NSMakePoint(l.start.x,l.start.y)];[line lineToPoint:NSMakePoint(l.end.x,l.end.y)];}
 else{auto s=sliderGeometry(q);[line moveToPoint:NSMakePoint(s.x,s.top)];[line lineToPoint:NSMakePoint(s.x,s.bottom)];NSRectFill(NSMakeRect(s.x-s.thumbWidth/2,sliderThumbY(q,v)-3,s.thumbWidth,6));}[line stroke];
 NSString* label=[[[NSString alloc] initWithBytes:q.label.data() length:q.label.size() encoding:NSUTF8StringEncoding] autorelease];[label drawAtPoint:NSMakePoint(q.x+4,q.y+q.height-35) withAttributes:@{NSForegroundColorAttributeName:color(foregroundColor(canvas.background))}];
 }
}
}
