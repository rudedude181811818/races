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
    if SC[i]['type']!='end': put(T[str(i)][0]-.42,whoosh(.9),.10)
    if SC[i]['type'] in('reveal','peak','field','finish'): put(T[str(i)][0],boom(),.34)
    if SC[i]['type']=='app':  # soft key taps while the search types in
        t=np.arange(int(.05*sr))/sr; q=len(SC[i].get('search','100 Mile Coach'))
        for c in range(q): put(T[str(i)][0]+SC[i].get('type_at',1.5)+.9*(c+1)/q,(np.sin(2*np.pi*1900*t)+.6*r.normal(0,1,len(t)))*np.exp(-t*160),.05)
    if SC[i]['type']=='field':
        for o in np.sort(np.random.default_rng(4).random(SC[i]['start']-SC[i]['finish'])):
            t=np.arange(int(.12*sr))/sr; put(T[str(i)][0]+SC[i].get('drop_at',3.35)+o*1.6,np.sin(2*np.pi*1150*t)*np.exp(-t*45),.045*min(1,(40/(SC[i]['start']-SC[i]['finish']))**.5))
for i,s in enumerate(SC):
    if s['type']=='climb' and 'beat' in s: put(s['beat'],boom(),.3)
    if s['type']=='cd':
        a0,z0=T[str(i)]; q=np.arange(int(.05*sr))/sr; c=a0+.5; put(a0,boom(),.3)
        while c<z0-.3:
            put(c,np.sin(2*np.pi*(1500)*q)*np.exp(-q*130),.05); c+=.5 if c<a0+(z0-a0)*.7 else .25
        put(z0-.3,boom(),.3)
w=r.normal(0,1,n+sr); t=np.arange(n)/sr; low=sosfilt(butter(2,[90,420],'band',fs=sr,output='sos'),w)[sr:]; hi=sosfilt(butter(2,[500,1500],'band',fs=sr,output='sos'),w)[sr:]
g=.55+.25*np.sin(2*np.pi*t/7.3)+.2*np.sin(2*np.pi*t/4.1+1.3); wind=low/np.abs(low).max()*g+hi/np.abs(hi).max()*.35*g**2
wl=np.roll(wind,0);wr=np.roll(wind,int(.011*sr)); fade=np.minimum(1,t/.25)*np.minimum(1,(D-t)/1.2)
sub=np.zeros(n)
for a,b in T.values():
    pass
fx=np.c_[x+wl*fade*.16,x+wr*fade*.16]
sf.write('build/fx.wav',fx.astype(np.float32),sr)
subprocess.run(['ffmpeg','-y','-v','error','-i','build/v.wav','-i','build/fx.wav','-filter_complex','[0]highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:makeup=3,aresample=48000,aformat=channel_layouts=stereo[v];[v][1]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-15:TP=-1.5','-ar','48000','-c:a','aac','-b:a','192k','build/a.m4a'],check=True)
