// Owned hostile-behavior fixture, no external path or arbitrary command.
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <string>
#include <cwchar>
int wmain(int argc,wchar_t** argv){
 if(argc!=2)return 10;
 if(!std::wcscmp(argv[1],L"noop"))return 0;
 if(!std::wcscmp(argv[1],L"child")){
  wchar_t self[32768];DWORD n=GetModuleFileNameW(nullptr,self,32768);if(!n||n>=32768)return 11;
  std::wstring cmd=L"\""+std::wstring(self,n)+L"\" noop";
  STARTUPINFOW si{};si.cb=sizeof(si);PROCESS_INFORMATION pi{};
  if(CreateProcessW(self,cmd.data(),nullptr,nullptr,FALSE,CREATE_NO_WINDOW,nullptr,nullptr,&si,&pi)){
   WaitForSingleObject(pi.hProcess,1000);CloseHandle(pi.hThread);CloseHandle(pi.hProcess);return 12;
  }
  return GetLastError()==ERROR_ACCESS_DENIED||GetLastError()==ERROR_NOT_ENOUGH_QUOTA?0:13;
 }
 if(!std::wcscmp(argv[1],L"memory")){
  void* p=VirtualAlloc(nullptr,256ull*1024*1024,MEM_RESERVE|MEM_COMMIT,PAGE_READWRITE);
  if(p){VirtualFree(p,0,MEM_RELEASE);return 14;}return 0;
 }
 if(!std::wcscmp(argv[1],L"cpu")){
  const auto until=GetTickCount64()+12000;while(GetTickCount64()<until){YieldProcessor();}
  return 0; // A functioning per-process CPU limit must terminate before this.
 }
 return 15;
}
