#include "../export/clap_edit_queue.hpp"
#include <cstdlib>
#include <vector>
using namespace chipdip::ui;
void check(bool v){if(!v)std::abort();}
int main(){
 EditQueue<5> q;check(q.begin(7));check(!q.begin(8));check(q.value(7,.2));check(q.value(7,.3));check(!q.value(7,.4));check(!q.end(8));check(q.end(7));
 check(!q.begin(8));q.drain([](Edit){return false;});
 std::vector<Edit> events;q.drain([&](Edit e){events.push_back(e);return true;});
 check(events.size()==4&&events[0].kind==EditKind::begin&&events[3].kind==EditKind::end&&events[2].value==.3);
 for(int i=0;i<10000;++i){check(q.begin(9));check(q.value(9,.5));check(q.end(9));int n=0;q.drain([&](Edit e){check(e.id==9);++n;return true;});check(n==3);}
}
