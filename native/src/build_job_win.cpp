#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <string>
#include <vector>
#include <cstdio>
static std::wstring quote(const std::wstring& s){
 std::wstring out=L"\"";unsigned n=0;for(wchar_t c:s){if(c==L'\\'){++n;continue;}if(c==L'"'){out.append(n*2+1,L'\\');out+=c;}else{out.append(n,L'\\');out+=c;}n=0;}out.append(n*2,L'\\');return out+L"\"";
}
int wmain(int argc,wchar_t** argv){
 if(argc<2)return 125;
 HANDLE job=CreateJobObjectW(nullptr,nullptr);if(!job)return 125;
 JOBOBJECT_EXTENDED_LIMIT_INFORMATION limits{};limits.BasicLimitInformation.LimitFlags=JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
#ifdef CHIPDIP_REFERENCE_TEST_JOB
 // Test-only resource containment, never used to authorize external plugins.
 limits.BasicLimitInformation.LimitFlags|=JOB_OBJECT_LIMIT_ACTIVE_PROCESS|JOB_OBJECT_LIMIT_PROCESS_MEMORY|JOB_OBJECT_LIMIT_PROCESS_TIME;
 limits.BasicLimitInformation.ActiveProcessLimit=1;
 limits.ProcessMemoryLimit=128ull*1024*1024;
 limits.BasicLimitInformation.PerProcessUserTimeLimit.QuadPart=20000000LL;
#endif
 if(!SetInformationJobObject(job,JobObjectExtendedLimitInformation,&limits,sizeof(limits))){CloseHandle(job);return 125;}
 std::wstring cmd;for(int i=1;i<argc;++i){if(i>1)cmd+=L" ";cmd+=quote(argv[i]);}
 STARTUPINFOW si{};si.cb=sizeof(si);si.dwFlags=STARTF_USESTDHANDLES;si.hStdInput=GetStdHandle(STD_INPUT_HANDLE);si.hStdOutput=GetStdHandle(STD_OUTPUT_HANDLE);si.hStdError=GetStdHandle(STD_ERROR_HANDLE);
 PROCESS_INFORMATION pi{};
 if(!CreateProcessW(argv[1],cmd.data(),nullptr,nullptr,TRUE,CREATE_SUSPENDED|CREATE_NO_WINDOW,nullptr,nullptr,&si,&pi)){CloseHandle(job);return 125;}
 if(!AssignProcessToJobObject(job,pi.hProcess)||ResumeThread(pi.hThread)==DWORD(-1)){TerminateProcess(pi.hProcess,125);CloseHandle(pi.hThread);CloseHandle(pi.hProcess);CloseHandle(job);return 125;}
 CloseHandle(pi.hThread);WaitForSingleObject(pi.hProcess,INFINITE);DWORD code=125;GetExitCodeProcess(pi.hProcess,&code);CloseHandle(pi.hProcess);CloseHandle(job);return int(code);
}
