#include <iostream>
#include <chrono>
#include <thread>
#include <cstdio>
#ifdef _WIN32
#include <windows.h>
#else
#include <sys/file.h>
#include <fcntl.h>
#include <unistd.h>
#include <cerrno>
#endif
int main(int argc,char** argv){
 if(argc!=2)return 2;
#ifdef _WIN32
 HANDLE h=CreateFileA(argv[1],GENERIC_READ|GENERIC_WRITE,FILE_SHARE_READ|FILE_SHARE_WRITE,nullptr,OPEN_ALWAYS,FILE_ATTRIBUTE_NORMAL|FILE_FLAG_OPEN_REPARSE_POINT,nullptr);
 if(h==INVALID_HANDLE_VALUE)return 2;
 BY_HANDLE_FILE_INFORMATION info{};if(!GetFileInformationByHandle(h,&info)||(info.dwFileAttributes&(FILE_ATTRIBUTE_REPARSE_POINT|FILE_ATTRIBUTE_DIRECTORY))){CloseHandle(h);return 2;}
 OVERLAPPED ov{};
 if(!LockFileEx(h,LOCKFILE_EXCLUSIVE_LOCK|LOCKFILE_FAIL_IMMEDIATELY,0,1,0,&ov)){auto e=GetLastError();CloseHandle(h);return e==ERROR_LOCK_VIOLATION?3:2;}
#else
 int h=open(argv[1],O_CREAT|O_RDWR|O_NOFOLLOW|O_CLOEXEC,0600);
 if(h<0)return 2;
 if(flock(h,LOCK_EX|LOCK_NB)){int e=errno;close(h);return e==EWOULDBLOCK?3:2;}
#endif
 std::cout<<"LOCKED"<<std::endl;
 // EOF when parent exits; OS also releases the handle if this helper dies.
 while(std::getchar()!=EOF){}
#ifdef _WIN32
 CloseHandle(h);
#else
 close(h);
#endif
 return 0;
}
