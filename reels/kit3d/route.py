import numpy as np, json
from scipy.ndimage import gaussian_filter as G, zoom, map_coordinates
from skimage.graph import MCP_Geometric, route_through_array
from PIL import Image, ImageDraw, ImageFont
from dem import *
h=np.load('h.npy'); s=RACE.get('route_step',2); hs=h[::s,::s]; mp=MPP*s
# name, lat, lon, elevation ft, kind (a = point, p = pass, x = exact), mile
WP=[tuple(w) for w in RACE['waypoints']]
hg=G(hs,2); gy,gx=np.gradient(hg,mp); slope=np.hypot(gx,gy); wet=(G(np.hypot(*np.gradient(hs,mp)),70/mp)<.0009)*20.   # lakes are dead flat in the data: go around them
pts=[]
for n,la,lo,ft,k,mi in WP:
    x,y=xy(la,lo); c,r=(x-X0)/s,(y-Y0)/s
    if k!='x':
        R=int(RACE.get('snap_m',1400)/mp); r0,c0=int(r)-R,int(c)-R; sub=hg[r0:r0+2*R,c0:c0+2*R]; yy,xx=np.mgrid[-R:R,-R:R]*mp
        e=(np.abs(sub/.3048-ft)/120 if ft else 0)+np.hypot(yy,xx)/900
        if k=='p': # saddle: low gradient and mixed curvature
            a=np.gradient(gx,mp,axis=1)[r0:r0+2*R,c0:c0+2*R]; b=np.gradient(gy,mp,axis=0)[r0:r0+2*R,c0:c0+2*R]; ab=np.gradient(gx,mp,axis=0)[r0:r0+2*R,c0:c0+2*R]
            e=e+slope[r0:r0+2*R,c0:c0+2*R]*3+(a*b-ab*ab>0)*1.0
        else: e=e+slope[r0:r0+2*R,c0:c0+2*R]*2
        i=np.unravel_index(e.argmin(),e.shape); moved=np.hypot(yy[i],xx[i]); r,c=r0+i[0],c0+i[1]
    else: moved=0
    if k=='t': # summit: climb to the local top 
        R=20; i=np.unravel_index(hs[int(r)-R:int(r)+R,int(c)-R:int(c)+R].argmax(),(2*R,2*R)); r,c=int(r)-R+i[0],int(c)-R+i[1]
    pts.append((int(r),int(c))); print(f'{n:16s} want {ft or 0:6d} got {hs[int(r),int(c)]/.3048:7.0f} moved {moved:5.0f} m')
P=[];marks=[]
from numba import njit
import heapq
def leg(a,b):
    m=90; r0=max(0,min(a[0],b[0])-m);r1=max(a[0],b[0])+m;c0=max(0,min(a[1],b[1])-m);c1=max(a[1],b[1])+m
    H=hg[r0:r1,c0:c1]; 
    return [(p[0]+r0,p[1]+c0) for p in astar(H,wet[r0:r1,c0:c1],(a[0]-r0,a[1]-c0),(b[0]-r0,b[1]-c0))]
@njit
def dj(H,wet,sr,sc,mp):
    n,m=H.shape; D=np.full((n,m),1e18); pr=np.full((n,m),-1,np.int64); D[sr,sc]=0; q=[(0.0,sr*m+sc)]
    N=[(a,b) for a in range(-3,4) for b in range(-3,4) if (a,b)!=(0,0) and not (abs(a)%3==0 and abs(b)%3==0) and not (abs(a)%2==0 and abs(b)%2==0)]
    while q:
        d,i=heapq.heappop(q); r,c=i//m,i%m
        if d>D[r,c]: continue
        for a,b in N:
            u,v=r+a,c+b
            if u<0 or v<0 or u>=n or v>=m: continue
            L=mp*math.hypot(a,b); g=abs(H[u,v]-H[r,c])/L; w=d+L*(1+(g/.17)**2.2+wet[u,v])
            if w<D[u,v]: D[u,v]=w; pr[u,v]=i; heapq.heappush(q,(w,u*m+v))
    return pr
def astar(H,wt,a,b):
    pr=dj(H.astype(np.float64),wt,a[0],a[1],mp); m=H.shape[1]; o=[b]
    while o[-1]!=a: i=pr[o[-1]]; o.append((i//m,i%m))
    return o[::-1]
for a,b in zip(pts,pts[1:]): marks.append(len(P)); P+=leg(a,b)[:-1]
marks.append(len(P)); P.append(pts[-1]); 
if RACE.get('out_and_back'): P+=P[-2::-1]; marks.append(len(P)-1)   # same trail home; film.py calls the last mark 'Finish'
P=np.array(P,float)
# smooth, resample every 10 m
from scipy.ndimage import gaussian_filter1d as g1
L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]*mp; u=np.arange(0,L[-1],10.); Q=np.c_[np.interp(u,L,P[:,0]),np.interp(u,L,P[:,1])]; Q=g1(Q,3,axis=0,mode='nearest'); mk=[int(L[i]/10) for i in marks]
z=map_coordinates(G(h,1),(Q*s).T,order=1); zz=g1(z,3); d=np.diff(zz)
print('length mi',L[-1]/1609.34,'gain ft',d[d>0].sum()/.3048,'max ft',z.max()/.3048,'mean ft',z.mean()/.3048)
dm=[float(L[m]/1609.34) for m in marks]
for i,w in enumerate(WP):
    if w[5] is not None: print(f'{w[0]:16s} official mile {w[5]:6.1f}  drawn {L[marks[i]]/1609.34:6.1f}')
np.savez('route.npz',rc=Q*s,z=z,marks=np.minimum(mk,len(u)-1)); json.dump([w[0] for w in WP],open('names.json','w'))
json.dump(dict(high_ft=float(z.max()/.3048),stops=[dict(name=w[0],want_ft=w[3],got_ft=float(hs[p]/.3048),official_mi=w[5],drawn_mi=d) for w,p,d in zip(WP,pts,dm)]),open('route.json','w'))
sh=np.clip(.6+.5*(gx+gy)/np.sqrt(1+slope**2)*1.3,0,1)*255; im=Image.fromarray(sh.astype(np.uint8)).convert('RGB'); D=ImageDraw.Draw(im); D.line([(c,r) for r,c in Q],fill=(255,90,0),width=6)
f=ImageFont.truetype(__file__.replace('route.py','fonts/Archivo.ttf'),40)
for (r,c),w in zip(pts,WP): D.ellipse([c-9,r-9,c+9,r+9],fill=(255,255,0)); D.text((c+12,r-20),w[0],font=f,fill=(255,255,0),stroke_width=4,stroke_fill=(0,0,0))
im.resize((1400,int(1400*im.height/im.width))).save('route.jpg')
