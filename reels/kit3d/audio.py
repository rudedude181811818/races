import os
from dem import RACE
import json,numpy as np,soundfile as sf,subprocess
from scipy.signal import butter,sosfilt
T=json.load(open('build/t.json'));SC=RACE['scenes'];D=T[str(len(SC)-1)][1];sr=48000;n=int(D*sr);x=np.zeros(n);r=np.random.default_rng(1)
def put(t,s,g):
    i=int(max(0,t)*sr);e=min(n,i+len(s)); x[i:e]+=s[:e-i]*g
def whoosh(d):
    m=int(d*sr);u=np.linspace(0,1,m);w=r.normal(0,1,m);o=np.zeros(m)
    for k,(lo,hi) in enumerate(((200,700),(500,1600),(1200,3500))): o+=sosfilt(butter(2,[lo,hi],'band',fs=sr,output='sos'),w)*np.exp(-((u-.45-.12*k)/.17)**2)
    return o/np.abs(o).max()
def boom():
    t=np.arange(int(1.6*sr))/sr; return np.sin(2*np.pi*(44*t+18*(1-np.exp(-t*9))/9*3))*np.exp(-t*3.2)*np.minimum(1,t*300)
for i in range(1,len(SC)):
    if SC[i]['type']!='end' and not SC[i].get('open'): put(T[str(i)][0]-.42,whoosh(.9),.10)
    if SC[i]['type'] in('reveal','peak','field','finish'): put(T[str(i)][0],boom(),.34)
    if SC[i]['type']=='app':  # soft key taps while the search types in
        t=np.arange(int(.05*sr))/sr; q=len(SC[i].get('search','100 Mile Coach'))
        for c in range(q): put(T[str(i)][0]+SC[i].get('type_at',1.5)+(.7 if SC[i].get('open') else .9)*(c+1)/q,(np.sin(2*np.pi*1900*t)+.6*r.normal(0,1,len(t)))*np.exp(-t*160),.05)
    if SC[i]['type']=='field':
        for o in np.sort(np.random.default_rng(4).random(SC[i]['start']-SC[i]['finish'])):
            t=np.arange(int(.12*sr))/sr; put(T[str(i)][0]+SC[i].get('drop_at',3.35)+o*1.6,np.sin(2*np.pi*1150*t)*np.exp(-t*45),.045*min(1,(40/(SC[i]['start']-SC[i]['finish']))**.5))
sf.write('build/fx.wav',np.c_[x,x].astype(np.float32),sr)
subprocess.run(['ffmpeg','-y','-v','error','-i','build/v.wav','-stream_loop','-1','-i',os.environ.get('MUSIC','../kitv3/kit-v3/music')+'/'+RACE.get('music','tip-4-tokyo-dreams')+'.m4a','-i','build/fx.wav','-filter_complex',f'[0]highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:makeup=3,aresample=48000,aformat=channel_layouts=stereo,asplit[v][k];[1]volume=-15dB,atrim=0:{D},afade=t=out:st={D-1.3}:d=1.3[m0];[m0][k]sidechaincompress=threshold=0.03:ratio=4:attack=30:release=350[m];[v][m][2]amix=inputs=3:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5','-ar','48000','-c:a','aac','-b:a','192k','build/a.m4a'],check=True)
