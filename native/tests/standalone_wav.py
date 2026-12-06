import math, wave, struct, subprocess, sys, pathlib
binary=sys.argv[1]
for channels in (1,2):
    src=f"input-{channels}.wav"; dst=f"output-{channels}.wav"
    values=[round(3000*math.sin(2*math.pi*1000*i/48000)) for i in range(4800)]
    samples=[v if c==0 else -v for v in values for c in range(channels)]
    with wave.open(src,"wb") as w:
        w.setparams((channels,2,48000,0,"NONE","not compressed"))
        w.writeframes(struct.pack("<"+"h"*len(samples),*samples))
    subprocess.run([binary,src,dst],check=True)
    with wave.open(dst,"rb") as w:
        assert (w.getnchannels(),w.getsampwidth(),w.getframerate(),w.getnframes())==(channels,2,48000,4800)
        out=struct.unpack("<"+"h"*len(samples),w.readframes(4800))
    # Fixture contains -6 dB gain then 3000 Hz one-pole lowpass.
    a=1-math.exp(-2*math.pi*3000/48000); states=[0.]*channels
    for i,(x,y) in enumerate(zip(samples,out)):
        c=i%channels; states[c]+=a*(x*10**(-6/20)-states[c])
        assert abs(y-round(states[c]))<=1,(i,y,states[c])
    print(f"PASS {channels} channel PCM16: {len(out)} samples match reference DSP")
    before=pathlib.Path(dst).read_bytes()
    assert subprocess.run([binary,src,dst]).returncode!=0
    assert pathlib.Path(dst).read_bytes()==before
pathlib.Path("bad.wav").write_bytes(b"invalid")
assert subprocess.run([binary,"bad.wav","bad-output.wav"]).returncode!=0
assert not pathlib.Path("bad-output.wav").exists()
