import json,sys,os,numpy as np,cv2
sys.path.insert(0,'tool');import new_ending as N
from concurrent.futures import ProcessPoolExecutor
def one(q):
    f=q['new'];n=q['n'];c=q['cut'];ks=[c-6,c-1,c,c+1,c+3,c+7,c+13,n-120,n-90,n-60,n-30,n-2];A=N.frames(f,c-6,c+14);B=N.frames(f,n-121,n);g=lambda k:A[k-c+6] if k<c+14 else B[k-n+121];r=[]
    for k in ks:
        x=cv2.resize(g(k),(144,256),interpolation=cv2.INTER_AREA);x=x.copy();cv2.putText(x,f'{(k-c)/30:+.2f}',(3,250),0,.42,(255,255,0),1);r.append(x)
    # body frame drift: new against old just before the cut
    o=N.frames(q['file'],c-3,c)[-1].astype(float);d=np.abs(o-A[5]).mean();s=np.hstack(r);cv2.putText(s,os.path.basename(f)[:-9]+f' {q["style"]} body {d:.1f}',(4,14),0,.45,(255,255,255),1);return s
if __name__=='__main__':
    Q=[json.loads(l) for f in sys.argv[2:] for l in open(f) if l.startswith('{')];Q.sort(key=lambda q:q['new'])
    with ProcessPoolExecutor(4) as e:R=list(e.map(one,Q))
    for i in range(0,len(R),7):cv2.imwrite(f'{sys.argv[1]}{i//7}.jpg',np.vstack(R[i:i+7])[...,::-1])
