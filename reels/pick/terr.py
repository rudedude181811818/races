import numpy as np,cv2
from scipy.ndimage import map_coordinates
h=np.load('h.npy');mpp=15.1;Q=1.4; W,H=1512,2688   # 1.4 times the film, so the camera can go closer
C0,CW=770,800; FR,BK=2290,620            # columns, front row, back row
S=W/CW; rows=np.arange(FR,BK,-.5); cols=C0+np.arange(W)/S
g=cv2.GaussianBlur(h,(0,0),1.0)
Z=map_coordinates(g,np.meshgrid(rows,cols,indexing='ij'),order=1,mode='nearest')-2700
d=FR-rows
Dd=1100.; gr=1.36*Q*Dd*(1-np.exp(-d/Dd))      # ground rise on screen, flattening toward the horizon
ez=S/mpp*2.1*np.exp(-d/2600)
Y=2015*Q-gr[:,None]-Z*ez[:,None]
M=np.minimum.accumulate(Y,0)
# source row per pixel
src=np.full((H,W),np.nan,np.float32)
ys=np.arange(H)
for x in range(W):
    m=-M[:,x]; i=np.searchsorted(m,-ys.astype(float)); ok=i<len(rows); src[ok,x]=rows[i[ok]]
    k=(ok)&(i>0)
    a=m[i[k]-1];b=m[i[k]];t=(-ys[k]-a)/np.maximum(b-a,1e-6); src[k,x]=rows[i[k]-1]+(rows[i[k]]-rows[i[k]-1])*t
land=~np.isnan(src); R=np.where(land,src,0);XX=np.broadcast_to(cols,(H,W))
gy,gx=np.gradient(cv2.GaussianBlur(h,(0,0),1.1),mpp)
sm=lambda a:map_coordinates(a,[R,XX],order=1,mode='nearest')
nx,ny,hh=-sm(gx)*1.5,-sm(gy)*1.5,sm(h)
n=np.dstack([nx,ny,np.ones_like(nx)]);n/=np.linalg.norm(n,axis=2,keepdims=True)
dist=np.clip((FR-R)/(FR-BK),0,1)
np.savez('geo.npz',land=land,n=n.astype('f4'),hh=hh.astype('f4'),dist=dist.astype('f4'))
np.savez('proj.npz',Y=Y.astype('f4'),M=M.astype('f4'),rows=rows,cols=cols)
def lerp(a,b,t):return a+(b-a)*t
c=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)/255
yy=(np.arange(H)/Q/760)[:,None,None]
rng=np.random.default_rng(5); st=np.zeros((H,W)); 
for _ in range(340):
    a,b=rng.integers(0,1300),rng.integers(0,W); st[a,b]=rng.random()*.9+.1
st=cv2.GaussianBlur(st,(0,0),.9)*5
def sky(hr):   # hour of day -> top, bottom, sun light colour, ambient
    K=[(0,'#070b18','#14203a'),(5,'#0c1328','#3a3550'),(6.3,'#25335a','#f09a62'),(8,'#3f6f9e','#e9cfa4'),(12,'#3a78b0','#b9d3df'),(16,'#3f74a6','#dcd0b0'),(18.6,'#33406e','#ff8f55'),(20,'#131a36','#5b3f5e'),(21.5,'#080c1a','#17223d'),(24,'#070b18','#14203a')]
    for a,b in zip(K,K[1:]):
        if a[0]<=hr<=b[0]: t=(hr-a[0])/(b[0]-a[0]); return lerp(c(a[1]),c(b[1]),t),lerp(c(a[2]),c(b[2]),t)
def frame(hr):
    hr%=24; top,bot=sky(hr); day=np.clip((hr-5.3)/1.6,0,1)*np.clip((20-hr)/1.6,0,1)
    az=(hr-6.)/13*np.pi; el=np.sin(np.clip(az,0.05,np.pi-.05))*.95+.16
    L=np.array([np.cos(az),.35,el]) ; L/=np.linalg.norm(L)       # sun from east (right) over south to west
    dif=np.clip(n@L,0,1)
    warm=np.clip(1-abs(el-.16)/.6,0,1); sun=lerp(np.array([1,.97,.9]),np.array([1.15,.66,.36]),warm)
    mo=np.array([-.5,.3,.7]);mo/=np.linalg.norm(mo); moon=np.clip(n@mo,0,1)**1.3
    t=np.clip((hh-2850)/900,0,1)[...,None]
    alb=lerp(np.array([.20,.27,.17]),np.array([.52,.46,.39]),t); alb=lerp(alb,np.array([.80,.83,.88]),np.clip((hh-3860)/330,0,1)[...,None]*np.clip((n[...,2]-.52)*4,0,1)[...,None])
    col=alb*(dif[...,None]*sun*1.45*day+lerp(np.array([.05,.07,.13]),np.array([.20,.25,.33]),day)+moon[...,None]*np.array([.36,.46,.72])*(1-day))
    haze=lerp(top,bot,.75)
    f=(dist**2.0*.62)[...,None]; col=lerp(col,haze,f)
    s=lerp(top,bot,np.clip(yy*1.1,0,1)**1.3)*np.ones((H,W,1))+st[...,None]*(1-day)
    o=np.where(land[...,None],col,s)
    return (np.clip(o,0,1)**.92*255).astype('uint8')[...,::-1]
if __name__=='__main__':
    import sys,os,json
    os.makedirs('bg',exist_ok=True)
    if len(sys.argv)>1:
        for i in range(0,61): cv2.imwrite(f'bg/{i:02d}.jpg',frame(json.load(open('film.json'))['start_hour']+i/2),[1,92])
    else: cv2.imwrite('t.jpg',cv2.resize(np.hstack([frame(x) for x in(7,13,18.5,1)]),None,fx=.32,fy=.32,interpolation=cv2.INTER_AREA))
