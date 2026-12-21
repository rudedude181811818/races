# one narration line per scene -> build/v.wav + build/t.json (scene start/end seconds)
import json,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
import os
from dem import RACE
os.makedirs('build',exist_ok=True); S=RACE['scenes']; L=[(str(i),s['say'],.15 if i==0 else .1,s.get('hold',2.1 if i==len(S)-1 else .45)) for i,s in enumerate(S)]
TT=os.environ.get('KOKORO','../tts')
k=Kokoro(TT+'/kokoro-v1.0.onnx',TT+'/voices-v1.0.bin');t=0;b=[];T={}
for n,s,pre,post in L:
    a,_=k.create(s,voice='am_michael',speed=1.13,lang='en-us');nz=np.where(np.abs(a)>.01)[0];a=a[max(0,nz[0]-500):nz[-1]+1500]
    seg=np.concatenate([np.zeros(int(pre*24000)),a,np.zeros(int(post*24000))]); T[n]=(round(t,2),round(t+len(seg)/24000,2)); t+=len(seg)/24000;b.append(seg)
sf.write('build/v.wav',np.concatenate(b).astype(np.float32),24000);json.dump(T,open('build/t.json','w'));print(T)
