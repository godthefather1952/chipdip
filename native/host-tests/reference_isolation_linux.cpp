// Test-only: a forked repository-owned fixture, no plugin loader or user path.
// Verifies narrow Linux Landlock and seccomp denials; not a general sandbox.
#include <linux/landlock.h>
#include <linux/seccomp.h>
#include <linux/filter.h>
#include <linux/audit.h>
#include <sys/prctl.h>
#include <sys/syscall.h>
#include <sys/socket.h>
#include <sys/wait.h>
#include <unistd.h>
#include <fcntl.h>
#include <cerrno>
#include <cstddef>
#include <cstdio>
#include <cstdlib>
#include <string>
static bool restrictFiles(){
 const int abi=int(syscall(SYS_landlock_create_ruleset,nullptr,0,LANDLOCK_CREATE_RULESET_VERSION));
 if(abi<1)return false;
 landlock_ruleset_attr a{};
 a.handled_access_fs=LANDLOCK_ACCESS_FS_EXECUTE|LANDLOCK_ACCESS_FS_WRITE_FILE|LANDLOCK_ACCESS_FS_READ_FILE|LANDLOCK_ACCESS_FS_READ_DIR|LANDLOCK_ACCESS_FS_REMOVE_DIR|LANDLOCK_ACCESS_FS_REMOVE_FILE|LANDLOCK_ACCESS_FS_MAKE_CHAR|LANDLOCK_ACCESS_FS_MAKE_DIR|LANDLOCK_ACCESS_FS_MAKE_REG|LANDLOCK_ACCESS_FS_MAKE_SOCK|LANDLOCK_ACCESS_FS_MAKE_FIFO|LANDLOCK_ACCESS_FS_MAKE_BLOCK|LANDLOCK_ACCESS_FS_MAKE_SYM;
 const int fd=int(syscall(SYS_landlock_create_ruleset,&a,sizeof(a),0));if(fd<0)return false;
 const bool ok=syscall(SYS_landlock_restrict_self,fd,0)==0;close(fd);return ok;
}
static bool restrictSockets(){
#if defined(__x86_64__)
 constexpr unsigned arch=AUDIT_ARCH_X86_64;
#elif defined(__aarch64__)
 constexpr unsigned arch=AUDIT_ARCH_AARCH64;
#else
 return false;
#endif
#define DENY(n) BPF_JUMP(BPF_JMP|BPF_JEQ|BPF_K,n,0,1),BPF_STMT(BPF_RET|BPF_K,SECCOMP_RET_ERRNO|EPERM)
#if defined(__x86_64__) || defined(__aarch64__)
 sock_filter f[]={
 BPF_STMT(BPF_LD|BPF_W|BPF_ABS,offsetof(seccomp_data,arch)),BPF_JUMP(BPF_JMP|BPF_JEQ|BPF_K,arch,1,0),BPF_STMT(BPF_RET|BPF_K,SECCOMP_RET_KILL_PROCESS),
 BPF_STMT(BPF_LD|BPF_W|BPF_ABS,offsetof(seccomp_data,nr)),
#if defined(__x86_64__)
 BPF_JUMP(BPF_JMP|BPF_JGE|BPF_K,0x40000000,0,1),BPF_STMT(BPF_RET|BPF_K,SECCOMP_RET_KILL_PROCESS),
#endif
 DENY(__NR_socket),DENY(__NR_socketpair),DENY(__NR_connect),DENY(__NR_bind),DENY(__NR_listen),DENY(__NR_accept),DENY(__NR_accept4),DENY(__NR_sendto),DENY(__NR_sendmsg),
 BPF_STMT(BPF_RET|BPF_K,SECCOMP_RET_ALLOW)};
 sock_fprog p{static_cast<unsigned short>(sizeof(f)/sizeof(f[0])),f};
 return prctl(PR_SET_SECCOMP,SECCOMP_MODE_FILTER,&p)==0;
#endif
#undef DENY
}
int main(){
 char dir[]="/tmp/chipdip-reference-isolation-XXXXXX";if(!mkdtemp(dir))return 1;
 const std::string existing=std::string(dir)+"/owned",newFile=std::string(dir)+"/new";
 int fd=open(existing.c_str(),O_CREAT|O_EXCL|O_WRONLY,0600);
 if(fd<0){rmdir(dir);return 2;}if(write(fd,"x",1)!=1){close(fd);unlink(existing.c_str());rmdir(dir);return 3;}close(fd);
 int baseline=socket(AF_INET,SOCK_STREAM,0);if(baseline<0){unlink(existing.c_str());rmdir(dir);return 4;}close(baseline);
 const pid_t child=fork();
 if(child==0){
  if(prctl(PR_SET_NO_NEW_PRIVS,1,0,0,0)||!restrictFiles()||!restrictSockets())_exit(5);
  int f=open(existing.c_str(),O_RDONLY);if(f>=0||errno!=EACCES)_exit(6);
  f=open(newFile.c_str(),O_CREAT|O_WRONLY,0600);if(f>=0||errno!=EACCES)_exit(7);
  f=socket(AF_INET,SOCK_STREAM,0);if(f>=0||errno!=EPERM)_exit(8);
  f=socket(AF_UNIX,SOCK_STREAM,0);if(f>=0||errno!=EPERM)_exit(9);
  _exit(0);
 }
 int status=0;const bool ok=child>0&&waitpid(child,&status,0)==child&&WIFEXITED(status)&&WEXITSTATUS(status)==0;
 unlink(existing.c_str());unlink(newFile.c_str());rmdir(dir);
 if(!ok){std::fprintf(stderr,"owned isolation fixture failed status=%d\n",status);return 10;}
 std::puts("Owned Linux fixture: Landlock denied read/create; seccomp denied INET/UNIX socket creation.");return 0;
}
