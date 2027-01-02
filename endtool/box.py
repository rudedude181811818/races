import sys,json
sys.path.insert(0,'/tmp/db-2700-a/tool')
import numpy as np,cv2,new_ending as N
f,o=sys.argv[1:];n,cs=N.info(f);F=N.frames(f,0,n);print(n,cs)
q=[cv2.resize(x,(135,240),interpolation=cv2.INTER_AREA).astype(np.float32) for x in F]
d=[float(np.abs(a-b).mean()) for a,b in zip(q,q[1:])]
pick=list(range(max(0,n-330),n,12));cv2.imwrite(o+'-strip.jpg',np.vstack([np.hstack([cv2.cvtColor(cv2.resize(F[min(i,n-1)],(162,288)),cv2.COLOR_RGB2BGR) for i in (pick[r:r+10]+[n-1]*10)[:10]]) for r in range(0,len(pick),10)]))
best=[]
for cut in range(n-320,n-120,1):
    st=F[cut-1];e=[]
    for t in (2.6,):
        i=cut+round(t*30)
        if i<n: e.append(np.abs(F[i].astype(np.float32)-N.oldend('A',st,t).astype(np.float32))[600:1270,90:990].mean())
    if e: best.append((float(np.mean(e)),cut))
best.sort();json.dump(dict(n=n,cs=cs,best=best[:8],jumps=sorted(((round(x,1),i+1) for i,x in enumerate(d)),reverse=True)[:12]),open(o+'-find.json','w'));print(best[:8])
