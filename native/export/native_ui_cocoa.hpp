#pragma once
#import <Cocoa/Cocoa.h>
#include "ui_model.hpp"
namespace chipdip::ui {
template<class Adapter> void paintCocoa(NSRect bounds,const Canvas& canvas,Adapter& a){
 auto color=[](unsigned v){return [NSColor colorWithSRGBRed:((v>>16)&255)/255.0 green:((v>>8)&255)/255.0 blue:(v&255)/255.0 alpha:1];};
 [color(canvas.background) setFill];NSRectFill(bounds);
 for(const auto& q:canvas.controls){[color(canvas.accent) set];double v=a.read(q.id);
 NSBezierPath* line=[NSBezierPath bezierPath];[line setLineWidth:2];
 if(q.kind==Kind::knob){[[NSBezierPath bezierPathWithOvalInRect:NSMakeRect(q.x+24,q.y+12,48,48)] stroke];auto l=knobIndicator(q,v);[line moveToPoint:NSMakePoint(l.start.x,l.start.y)];[line lineToPoint:NSMakePoint(l.end.x,l.end.y)];}
 else{[line moveToPoint:NSMakePoint(q.x+48,q.y+12)];[line lineToPoint:NSMakePoint(q.x+48,q.y+55)];NSRectFill(NSMakeRect(q.x+38,sliderThumbY(q,v)-3,20,6));}[line stroke];
 NSString* label=[[[NSString alloc] initWithBytes:q.label.data() length:q.label.size() encoding:NSUTF8StringEncoding] autorelease];[label drawAtPoint:NSMakePoint(q.x+4,q.y+65) withAttributes:@{NSForegroundColorAttributeName:NSColor.whiteColor}];
 }
}
}
