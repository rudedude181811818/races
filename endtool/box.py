import sys,json,subprocess
sys.path.insert(0,'/tmp/db-2700-a/tool')
import numpy as np,cv2,new_ending as N
from faster_whisper import WhisperModel
f,o=sys.argv[1:];n,cs=N.info(f);F=N.frames(f,495,n)
def e(cut):
    return float(np.mean([np.abs(F[cut-495+round(t*30)].astype(np.float32)-N.oldend('A',F[cut-496],round(t*30)/30).astype(np.float32))[250:1400,60:1000].mean() for t in (.4,.5,.6,.9,1.3,2.7,2.8)]))
S=sorted((e(c),c) for c in range(503,521));cut=510;print(S[:4])
N.detect=lambda g:dict(file=g,n=n,err=round(S[0][0],2),style='A',cut=cut,a=cut/30,fit='')
q=N.make_((f,'endings-out'));new=q['new'];print(q)
pcm=lambda x:np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',x,'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,np.float32)
m=WhisperModel('small.en',compute_type='int8');h={}
for k,x in (('old',f),('new',new)):
    s,_=m.transcribe(pcm(x),word_timestamps=True);h[k]=[(round(w.start,2),w.word) for z in s for w in z.words]
def level(x,a,b): return subprocess.run(['ffmpeg','-hide_banner','-ss',str(a),'-t',str(b-a),'-i',x,'-af','volumedetect','-f','null','-'],capture_output=True,text=True).stderr.split('mean_volume:')[1].split()[0]
t=cut/30;L={k:[level(x,t-3,t),level(x,t,t+3),level(x,t+4,n/30)] for k,x in (('old',f),('new',new))}
json.dump(dict(S=S[:5],q={k:(v if isinstance(v,(int,float,str)) else str(v)) for k,v in q.items()},heard=h,levels=L),open(o+'-find.json','w'))
G=N.frames(new,0,n);p=[0,90,cut-2,cut+3,cut+10,cut+20,cut+40,cut+80,cut+120,n-1]
cv2.imwrite(o+'-strip.jpg',np.vstack([np.hstack([cv2.cvtColor(cv2.resize(G[i],(270,480),interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR) for i in p[r:r+5]]) for r in (0,5)]))
