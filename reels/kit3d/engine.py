"""Terrain film engine: real elevation, physically placed sun/moon with moving shadows, glowing course line.
World = z14 pixels (x east, y south), heights in metres. scene() returns a linear-light HDR frame."""
import numpy as np, math, os
from numba import njit, prange
from scipy.ndimage import gaussian_filter as G, zoom, distance_transform_edt as edt
import cv2
from dem import MPP,X0,Y0,xy,Z as DZ,RACE,N as LN,S as LS
LOOK=RACE.get('look',{}); TL=(LOOK.get('treeline_ft',11800)*.3048-3600); SNOW=LOOK.get('snow',1.); FALL=LOOK.get('fall',0.); DRY=LOOK.get('dry',0.); SAND=LOOK.get('sand',0.); DECL=LOOK.get('sun_declination',22.); EX=RACE.get('exaggeration',1.2)
FM=dict(fastmath=True,cache=True)
def noise(shape,cell,seed):
    r=np.random.default_rng(seed); return cv2.resize(r.random((shape[0]//cell+3,shape[1]//cell+3)).astype(np.float32),(shape[1],shape[0]),interpolation=cv2.INTER_CUBIC)
def sm(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def materials(h,mpp,seed=1,fine=True):
    gy,gx=np.gradient(h,mpp); sl=np.hypot(gx,gy)
    hb=G(h,60/mpp); hc=G(h,300/mpp); conv=(hc-h)/40
    n1=noise(h.shape,max(2,int(420/mpp)),seed); n2=noise(h.shape,max(2,int(90/mpp)),seed+1); n3=noise(h.shape,max(2,int(28/mpp)),seed+2)
    n=(n1-.5)*.75+(n2-.5)*.45+(n3-.5)*.55
    C=lambda r,g,b:np.array([r,g,b],np.float32)[None,None]
    h=h-TL; W=lambda w:w.astype(np.float32)[...,None]
    c=np.broadcast_to(C(.135,.150,.068),h.shape+(3,)).astype(np.float32)          # valley grass
    c=c+(C(.190,.185,.092)-c)*W(sm(3350,3600,h+n*160))                              # tundra
    c=c+(C(.265,.225,.155)-c)*W(sm(3620,3950,h+n*220))                              # high dry tundra
    fo=sm(3640,3480,h+n*230)*sm(.95,.62,sl+n*.12)*sm(.05,.17,sl+n*.10); fo=fo*(.55+.45*sm(-.30,-.05,n))
    c=c+(C(.022,.040,.024)-c)*W(fo)                                              # spruce forest
    asp=fo*sm(3050,2850,h+n*200)*sm(.05,.25,n1-.5); c=c+(C(.075,.105,.035)-c)*W(asp*.8)
    rk=np.maximum(sm(.62,.95,sl+n*.16),sm(3820,4050,h+n*200)*.75)
    red=sm(.45,.75,noise(h.shape,max(2,int(2600/mpp)),seed+5)+.15*(n2-.5))
    rock=C(.27,.235,.20)+(C(.33,.215,.145)-C(.27,.235,.20))*W(red*.8); band=.86+.28*noise((h.shape[0],h.shape[1]),max(2,int(50/mpp)),seed+6)
    c=c+(rock*W(band)-c)*W(rk)
    snow=sm(3650,3900,h+n*160)*sm(.42,.60,gy*.8+conv*.75+n*.38)*sm(1.35,.95,sl)
    if DRY: lowdry=sm(2500,1700,h+TL+n*200)*DRY*(1-fo*.6); c=c+(C(.185,.175,.095)-c)*W(lowdry*(1-rk))
    if FALL: fa=sm(.35,.75,n2+.3*(n1-.5))*fo*FALL; c=c+(C(.24,.135,.035)-c)*W(fa*.7)
    if SAND: dune=C(.43,.255,.125)+(C(.47,.30,.16)-C(.43,.255,.125))*W(sm(-.3,.5,n)); c=c+(dune*W(.96+.08*n2)-c)*W(np.full(h.shape,SAND)*(1-rk*.75)); fo=fo*(1-SAND);   # desert: orange sand, no trees, steep rock stays rock
    c=c+(C(.80,.84,.90)-c)*W(np.clip(snow*SNOW,0,1))
    flat=(G(sl,70/mpp)<.0009)&(SAND<.5); c[flat]=np.array([.035,.075,.11],np.float32); fo=np.where(flat,0,fo)
    f=np.clip(fo-rk,0,1)
    return np.clip(c,0,1),f.astype(np.float32),gx.astype(np.float32),gy.astype(np.float32)
os.makedirs('build',exist_ok=True)
def build(ex=EX,remat=False):
    if os.path.exists('build/map.npz'):
        o=dict(np.load('build/map.npz'))
        if remat:
            c,f,_,_=materials(o['h']/ex,MPP); o['c']=(np.sqrt(c)*255).astype(np.uint8);o['f']=(f*255).astype(np.uint8); fc,_,_,_=materials(o['F']/ex,MPP*8,9); o['fc']=(np.sqrt(fc)*255).astype(np.uint8); np.savez('build/map.npz',**o)
        return o
    h=np.load('h.npy').astype(np.float32); h=G(h,LOOK['smooth']) if LOOK.get('smooth') else h; hs=G(h,.8)
    c,f,gx,gy=materials(hs,MPP); 
    lo=cv2.resize(hs,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); ao=np.ones_like(lo)
    for r,k in ((60,.35),(220,.45),(800,.5)): ao*=np.clip(1-k*np.clip((G(lo,r/MPP/4)-lo)/(r*.42),0,1),.3,1)
    # far terrain, 8 px cells
    import io,urllib.request
    from PIL import Image
    z=DZ-3; pad=LOOK.get('pad',9000); x0,y0=(X0-pad)//8,(Y0-pad)//8; x1,y1=(X0+h.shape[1]+pad)//8,(Y0+h.shape[0]+pad)//8
    M=np.zeros(((y1//256-y0//256+1)*256,(x1//256-x0//256+1)*256),np.float32)
    for tx in range(x0//256,x1//256+1):
        for ty in range(y0//256,y1//256+1):
            p=f'tiles/{z}_{tx}_{ty}.png'
            if not os.path.exists(p): os.makedirs('tiles',exist_ok=True); open(p,'wb').write(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{tx}/{ty}.png',timeout=40).read())
            a=np.array(Image.open(p).convert('RGB')).astype(np.float32); r,cc=(ty-y0//256)*256,(tx-x0//256)*256; M[r:r+256,cc:cc+256]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
    F=M[y0%256:y0%256+y1-y0,x0%256:x0%256+x1-x0]; fc,_,fgx,fgy=materials(F,MPP*8,9)
    R=np.load('route.npz'); rc=R['rc']; n=len(rc); m=np.ones((h.shape[0]//2+1,h.shape[1]//2+1),bool); idx=np.zeros(m.shape,np.int32)
    ii=np.linspace(0,n-1,n*4); rr=np.interp(ii,np.arange(n),rc[:,0])/2; cc=np.interp(ii,np.arange(n),rc[:,1])/2; a,b=np.round(rr).astype(int),np.round(cc).astype(int); m[a,b]=False; idx[a[::-1],b[::-1]]=ii[::-1].astype(int)   # where the course repeats a trail, the first pass lights it
    d,(ia,ib)=edt(m,return_indices=True); D=(d*2*MPP).astype(np.float32); S=idx[ia,ib].astype(np.int32); D[D>900]=900
    # finer distance: exact to the nearest segment points
    near=np.argwhere(D<60); si=S[near[:,0],near[:,1]]; best=np.full(len(near),1e9,np.float32)
    for k in range(-4,5): j=np.clip(si+k,0,n-1); best=np.minimum(best,np.hypot(rc[j,0]-near[:,0]*2,rc[j,1]-near[:,1]*2)*MPP)
    D[near[:,0],near[:,1]]=best
    o=dict(h=hs*ex,c=(np.sqrt(c)*255).astype(np.uint8),f=(f*255).astype(np.uint8),gx=gx*ex,gy=gy*ex,ao=ao.astype(np.float32),F=F*ex,fc=(np.sqrt(fc)*255).astype(np.uint8),fgx=fgx*ex,fgy=fgy*ex,fo=np.array([x0*8-X0,y0*8-Y0],np.float32),D=D,S=S,rc=rc.astype(np.float32),rz=(R['z']*ex).astype(np.float32),marks=R['marks'])
    np.savez('build/map.npz',**o); return o
FOGZ=float(LOOK.get('fog_base_m',3300))
@njit(**FM)
def bl(a,y,x):
    iy=int(y);ix=int(x);fy=y-iy;fx=x-ix
    return (a[iy,ix]*(1-fx)+a[iy,ix+1]*fx)*(1-fy)+(a[iy+1,ix]*(1-fx)+a[iy+1,ix+1]*fx)*fy
@njit(parallel=True,**FM)
def march(Z,h,F,fo,cx,cy,alt,az0,daz,el0,del_,mpp,zfar):
    H,W=Z.shape; mh,mw=h.shape; fh,fw=F.shape
    T=np.array([math.tan(max(-1.5690,el0-j*del_)) for j in range(H)])  # past straight down (-pi/2) the tangent flips sign and the whole column would stay empty
    for i in prange(W):
        a=az0+i*daz; dx=math.sin(a)/mpp; dy=-math.cos(a)/mpp
        for j in range(H): Z[j,i]=1e9
        j=H-1; d=8.0; ph=-1e9; pd=0.0
        while d<zfar and j>=0:
            x=cx+dx*d;y=cy+dy*d
            if x>1 and y>1 and x<mw-3 and y<mh-3: hh=bl(h,y,x)
            else:
                u=(x-fo[0])/8;v=(y-fo[1])/8
                if u<1 or v<1 or u>=fw-2 or v>=fh-2: break
                hh=bl(F,v,u)
            hh-=d*d/12742000.*.87
            while j>=0 and alt+T[j]*d<=hh:
                if ph<-1e8: Z[j,i]=d
                else:
                    D=d-pd; den=(hh-ph)-T[j]*D; t=(alt+T[j]*pd-ph)/den if abs(den)>1e-9 else 1.; Z[j,i]=pd+D*min(1.,max(0.,t))
                j-=1
            pd=d;ph=hh; d+=max(4.0,d*.0013)
@njit(parallel=True,**FM)
def shadow(S,h,sx,sy,te,cell):
    """h coarse heights; light comes from direction (sx,sy) in map coords, te=tan(elev). S = shadow ceiling height"""
    H,W=h.shape
    if abs(sx)>=abs(sy):
        st=1 if sx>0 else -1; k=sy/abs(sx); drop=cell*math.hypot(1,k)*te; c0=W-1 if st>0 else 0
        for r in range(H): S[r,c0]=h[r,c0]
        nb=64
        for q in range(1,W):
            c=c0-st*q
            for r in range(H):
                y=r+k
                if y<0 or y>=H-1: s=-1e9
                else: iy=int(y);f=y-iy; s=S[iy,c+st]*(1-f)+S[iy+1,c+st]*f-drop
                S[r,c]=max(h[r,c],s)
    else:
        st=1 if sy>0 else -1; k=sx/abs(sy); drop=cell*math.hypot(1,k)*te; r0=H-1 if st>0 else 0
        for c in range(W): S[r0,c]=h[r0,c]
        for q in range(1,H):
            r=r0-st*q
            for c in prange(W):
                x=c+k
                if x<0 or x>=W-1: s=-1e9
                else: ix=int(x);f=x-ix; s=S[r+st,ix]*(1-f)+S[r+st,ix+1]*f-drop
                S[r,c]=max(h[r,c],s)
@njit(**FM)
def hsh(ix,iy): 
    n=(ix*374761393+iy*668265263)&0xffffffff; n=((n^(n>>13))*1274126177)&0xffffffff; return ((n^(n>>16))&0xffff)/65535.
@njit(**FM)
def vn(x,y):
    ix=math.floor(x);iy=math.floor(y);fx=x-ix;fy=y-iy;ix=int(ix);iy=int(iy);fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy)
    return (hsh(ix,iy)*(1-fx)+hsh(ix+1,iy)*fx)*(1-fy)+(hsh(ix,iy+1)*(1-fx)+hsh(ix+1,iy+1)*fx)*fy
@njit(parallel=True,**FM)
def shade(out,Z,h,c,f,gx,gy,ao,SH,shs,F,fc,fgx,fgy,fo,D,S,cx,cy,alt,az0,daz,el0,del_,mpp,L,lc,amb,zen,hor,glow,sun,fogd,prog,ahead,lin,lamp,lampr,foc,stars):
    H,W=Z.shape;mh,mw=h.shape
    for j in prange(H):
        el=max(-1.5690,el0-j*del_); ce=math.cos(el);se=math.sin(el); te=se/ce
        for i in range(W):
            a=az0+i*daz; sa=math.sin(a);ca=math.cos(a); d=Z[j,i]
            # sky / fog colour in this direction
            mu=ce*(sa*sun[0]-ca*sun[1])+se*sun[2]; t=max(0.,min(1.,el/.75)); t=1-(1-t)**2.6
            g1=max(0.,mu); gl=(g1**6*.35+g1**60*.8); ho=math.exp(-abs(el)*3.2)
            s0=hor[0]*(1-t)+zen[0]*t+glow[0]*gl*(.35+.65*ho);s1=hor[1]*(1-t)+zen[1]*t+glow[1]*gl*(.35+.65*ho);s2=hor[2]*(1-t)+zen[2]*t+glow[2]*gl*(.35+.65*ho)
            if d>1e8:
                if stars>0 and el>0:
                    q=hsh(int(a*900)+5000,int(el*900)+77)
                    if q>.9975: b=stars*(q-.9975)*400*min(1.,el*6); b=b*b*1.2; s0+=b;s1+=b;s2+=b*1.1
                if sun[2]>-.05 and mu>.99990: s0+=glow[0]*14;s1+=glow[1]*14;s2+=glow[2]*14
                out[j,i,0]=s0;out[j,i,1]=s1;out[j,i,2]=s2;continue
            x=cx+sa*d/mpp;y=cy-ca*d/mpp; r=d/ce; px=r/foc
            fine= x>4 and y>4 and x<mw-6 and y<mh-6
            if fine:
                nx=-bl(gx,y,x);ny=-bl(gy,y,x);z=bl(h,y,x); iy=int(y);ix=int(x);fy=y-iy;fx=x-ix
                w00=(1-fx)*(1-fy);w01=fx*(1-fy);w10=(1-fx)*fy;w11=fx*fy
                c0=(c[iy,ix,0]*w00+c[iy,ix+1,0]*w01+c[iy+1,ix,0]*w10+c[iy+1,ix+1,0]*w11)/255.
                c1=(c[iy,ix,1]*w00+c[iy,ix+1,1]*w01+c[iy+1,ix,1]*w10+c[iy+1,ix+1,1]*w11)/255.
                c2=(c[iy,ix,2]*w00+c[iy,ix+1,2]*w01+c[iy+1,ix,2]*w10+c[iy+1,ix+1,2]*w11)/255.
                fr=(f[iy,ix]*w00+f[iy,ix+1]*w01+f[iy+1,ix]*w10+f[iy+1,ix+1]*w11)/255.
                AO=bl(ao,min(ao.shape[0]-2.01,y/4),min(ao.shape[1]-2.01,x/4)); sc=bl(SH,min(SH.shape[0]-2.01,y/shs),min(SH.shape[1]-2.01,x/shs))
                vis=1-min(1.,max(0.,(sc-z-2.)/(10.+d*.0012))); vis=vis*vis*(3-2*vis)
                # detail: canopy or rock grain, faded when smaller than a pixel
                wx=x*mpp;wy=y*mpp
                k1=min(1.,max(0.,2.2-px/4.));k2=min(1.,max(0.,2.0-px/1.6)); 
                if k1>0:
                    e=2.0; q=vn(wx/11,wy/11);qx=vn((wx+e)/11,wy/11)-q;qy=vn(wx/11,(wy+e)/11)-q; sn=1-min(1.,max(0.,(c2-.62)*5)); am=(2.4*fr+.55)*k1*(.15+.85*sn); nx-=qx*am;ny-=qy*am; m=1+(q-.5)*(.75*fr+.22)*k1*sn; c0*=m;c1*=m;c2*=m
                if k2>0:
                    e=.8; q=vn(wx/3.7+9,wy/3.7);qx=vn((wx+e)/3.7+9,wy/3.7)-q;qy=vn(wx/3.7+9,(wy+e)/3.7)-q; sn=1-min(1.,max(0.,(c2-.62)*5)); am=(1.5*fr+.40)*k2*(.15+.85*sn); nx-=qx*am;ny-=qy*am; m=1+(q-.5)*(.5*fr+.26)*k2*sn; c0*=m;c1*=m;c2*=m
            else:
                u=(x-fo[0])/8;v=(y-fo[1])/8; nx=-bl(fgx,v,u);ny=-bl(fgy,v,u);z=bl(F,v,u);iy=int(v);ix=int(u);fy=v-iy;fx=u-ix;w00=(1-fx)*(1-fy);w01=fx*(1-fy);w10=(1-fx)*fy;w11=fx*fy
                c0=(fc[iy,ix,0]*w00+fc[iy,ix+1,0]*w01+fc[iy+1,ix,0]*w10+fc[iy+1,ix+1,0]*w11)/255.;c1=(fc[iy,ix,1]*w00+fc[iy,ix+1,1]*w01+fc[iy+1,ix,1]*w10+fc[iy+1,ix+1,1]*w11)/255.;c2=(fc[iy,ix,2]*w00+fc[iy,ix+1,2]*w01+fc[iy+1,ix,2]*w10+fc[iy+1,ix+1,2]*w11)/255.
                AO=.9;vis=1.;fr=0.
            c0*=c0;c1*=c1;c2*=c2
            nn=1/math.sqrt(nx*nx+ny*ny+1); nl=max(0.,(nx*L[0]+ny*L[1]+L[2])*nn); up=.55+.45*nn; di=nl*vis
            bo=max(0.,(-nx*L[0]-ny*L[1])*nn)*.10
            l0=lc[0]*di+amb[0]*up*AO+lc[0]*bo*AO*.5;l1=lc[1]*di+amb[1]*up*AO+lc[1]*bo*AO*.4;l2=lc[2]*di+amb[2]*up*AO+lc[2]*bo*AO*.3
            e0=0.;e1=0.;e2=0.
            if fine:
                if lamp[3]>0:
                    q=math.hypot(x-lamp[0],y-lamp[1])*mpp/lampr
                    if q<4: q=lamp[3]*math.exp(-q*q); l0+=q*1.0;l1+=q*.72;l2+=q*.42
                yy=min(D.shape[0]-2.01,y/2);xx=min(D.shape[1]-2.01,x/2); dd=bl(D,yy,xx)
                if dd<700:
                    s=S[int(yy+.5),int(xx+.5)]; w=max(3.2,2.7*px); on=min(1.,max(0.,(prog-s)/12.)) if s>=ahead else 0.
                    if on>0:
                        co=1/(1+(dd/w)**4); ha=math.exp(-dd/(w*3.2))*.20+math.exp(-dd/(w*11))*.045
                        fresh=1+2.2*math.exp(-max(0.,prog-s)/260.); k=on*lin
                        e0=k*(co*3.0*fresh+ha*2.0);e1=k*(co*1.02*fresh+ha*.52);e2=k*(co*.22*fresh+ha*.07)
                        l0+=k*ha*1.2;l1+=k*ha*.4
                    elif lin>0 and s>=0:
                        co=1/(1+(dd/(w*.62))**4)*.16*lin; e0=co;e1=co*.93;e2=co*.8
            o0=c0*l0;o1=c1*l1;o2=c2*l2
            dn=fogd*math.exp(-max(0.,(z*.5+alt*.5)-FOGZ)/1500); fg=1-math.exp(-(r/1000*dn)**1.25)
            hz=.30+.70*fg
            o0=o0*(1-fg)+s0*fg;o1=o1*(1-fg*1.0)+s1*fg;o2=o2*(1-fg)+s2*fg
            fe=1-.75*fg
            out[j,i,0]=o0+e0*fe;out[j,i,1]=o1+e1*fe;out[j,i,2]=o2+e2*fe
# ---------- light by hour (0-24 local solar time, July, 38 N)
def lerpk(t,K):
    ks=[k for k,_ in K]; vs=np.array([v for _,v in K],np.float64); return np.array([np.interp(t,ks,vs[:,i]) for i in range(vs.shape[1])])
def sunpos(hr):
    H=math.radians((hr-12)*15);d=math.radians(DECL);p=math.radians((LN+LS)/2)
    sz=math.sin(p)*math.sin(d)+math.cos(p)*math.cos(d)*math.cos(H); e=-math.cos(d)*math.sin(H); n=math.cos(p)*math.sin(d)-math.sin(p)*math.cos(d)*math.cos(H); return np.array([e,-n,sz])
def light(hr):
    s=sunpos(hr%24); el=math.degrees(math.asin(s[2]))
    lc=lerpk(el,[(-4,(0,0,0)),(-.5,(.5,.13,.03)),(3,(2.6,1.05,.36)),(9,(4.0,2.35,1.25)),(22,(4.7,3.75,2.75)),(50,(4.9,4.4,3.7))])
    amb=lerpk(el,[(-14,(.030,.048,.105)),(-6,(.07,.095,.19)),(0,(.24,.27,.42)),(8,(.40,.48,.66)),(30,(.50,.64,.88)),(60,(.55,.70,.95))])
    zen=lerpk(el,[(-14,(.004,.008,.024)),(-6,(.022,.045,.13)),(0,(.10,.17,.36)),(8,(.10,.27,.78)),(30,(.12,.34,.92)),(60,(.12,.34,.95))])
    hor=lerpk(el,[(-14,(.012,.022,.052)),(-6,(.13,.12,.20)),(-1,(.62,.36,.30)),(5,(.95,.62,.42)),(18,(.50,.70,1.05)),(60,(.46,.70,1.10))])
    glow=lerpk(el,[(-14,(0,0,0)),(-7,(.25,.09,.04)),(0,(1.7,.62,.18)),(8,(1.5,.85,.40)),(30,(.6,.5,.38)),(60,(.3,.3,.28))])
    ex=float(np.interp(el,[-14,-7,-1,4,12,30,60],[2.5,2.1,1.45,1.05,.78,.54,.48])); night=float(np.clip((-el-3)/7,0,1)); L=s.copy()
    if el<-1.5: # moon takes over the light slot
        L=np.array([-.52,.50,.69]); L/=np.linalg.norm(L); lc=np.array([.16,.235,.42])*np.clip((-el-1.5)/7,0,1)
    else: L[2]=max(L[2],.02); L/=np.linalg.norm(L)
    return dict(L=L,lc=lc,amb=amb,zen=zen,hor=hor,glow=glow,sun=s,night=night,el=el,ex=ex)
class Film:
    def __init__(s,W=1080,H=1920,ss=1.25,foc=1500.):
        s.m=build(); s.W,s.H,s.ss,s.foc=W,H,ss,foc*W/1080.; m=s.m; s.sh=2; s.hl=cv2.resize(m['h'],None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA); s.SH=np.zeros_like(s.hl); s.shk=None
        s.rc,s.rz=m['rc'],m['rz']; s.n=len(s.rc)
        yy,xx=np.mgrid[0:H,0:W].astype(np.float32); s.u=(xx-W/2+.5)/s.foc; s.v=(H/2-yy-.5)/s.foc
    def ground(s,x,y): return float(bl(s.m['h'],y,x))
    def at(s,i): i=min(max(i,0),s.n-1); j=int(i);f=i-j;k=min(j+1,s.n-1); r,c=s.rc[j]*(1-f)+s.rc[k]*f; return float(c),float(r),float(s.rz[j]*(1-f)+s.rz[k]*f)
    def scene(s,cam,hr,prog=0,lin=1.,lamp=0.,ahead=-1,fog=.04,lampr=170,expo=1.):
        x,y,alt,yaw,pit=cam; m=s.m; li=light(hr); s.cam=cam; s.li=li
        cp,sp=math.cos(pit),math.sin(pit); X=s.u;Y=s.v*cp+sp;Zf=cp-s.v*sp # forward, up
        az=np.arctan2(X,Zf); el=np.arctan2(Y,np.hypot(X,Zf)); a0,a1,e0,e1=az.min(),az.max(),el.min(),el.max(); da=1/(s.foc*s.ss); 
        bw=int((a1-a0)/da)+4;bh=int((e1-e0)/da)+4; Zb=np.empty((bh,bw),np.float32)
        march(Zb,m['h'],m['F'],m['fo'],x,y,alt,yaw+a0-da,da,e1+da,da,MPP,float(LOOK.get('far_m',62000)))
        key=tuple(np.round(li['L'],4))
        if key!=s.shk: shadow(s.SH,s.hl,li['L'][0],li['L'][1],li['L'][2]/max(1e-6,math.hypot(li['L'][0],li['L'][1])),MPP*2); s.shk=key
        out=np.empty((bh,bw,3),np.float32); lx,ly,_=s.at(prog); lp=np.array([lx,ly,0.,lamp/li['ex']])
        shade(out,Zb,m['h'],m['c'],m['f'],m['gx'],m['gy'],m['ao'],s.SH,2.,m['F'],m['fc'],m['fgx'],m['fgy'],m['fo'],m['D'],m['S'],x,y,alt,yaw+a0-da,da,e1+da,da,MPP,li['L'],li['lc'],li['amb'],li['zen'],li['hor'],li['glow'],li['sun'],fog,float(prog),float(ahead),float(lin)/(expo*li['ex']),lp,float(lampr),s.foc,li['night'])
        mx=((az-a0)/da+1).astype(np.float32); my=((e1-el)/da+1).astype(np.float32)
        s.Zb,s.b=Zb,(a0-da,e1+da,da); return cv2.remap(out,mx,my,cv2.INTER_LINEAR)*(expo*li['ex'])
    def project(s,x,y,z,tol=1.01):
        """map point -> screen x,y,range,visible"""
        cx,cy,alt,yaw,pit=s.cam; dx=(x-cx)*MPP;dy=-(y-cy)*MPP; f=dx*math.sin(yaw)+dy*math.cos(yaw); r=dx*math.cos(yaw)-dy*math.sin(yaw); hd=math.hypot(f,r); u=z-alt-hd*hd/12742000.*.87
        Zc=f*math.cos(pit)+u*math.sin(pit); Yc=u*math.cos(pit)-f*math.sin(pit)
        if Zc<=1: return None
        sx=s.W/2+r/Zc*s.foc; sy=s.H/2-Yc/Zc*s.foc; a=math.atan2(r,f);e=math.atan2(u,hd); i=int((a-s.b[0])/s.b[2]);j=int((s.b[1]-e)/s.b[2]); v=False
        if 0<=j<s.Zb.shape[0] and 0<=i<s.Zb.shape[1]: v=hd<s.Zb[j,i]*tol+25
        return sx,sy,hd,v
def splat(img,x,y,r,col):
    H,W=img.shape[:2]; R=int(r*3)+1; x0,x1=max(0,int(x)-R),min(W,int(x)+R+1);y0,y1=max(0,int(y)-R),min(H,int(y)+R+1)
    if x0>=x1 or y0>=y1: return
    yy,xx=np.mgrid[y0:y1,x0:x1]; g=np.exp(-((xx-x)**2+(yy-y)**2)/(r*r)); img[y0:y1,x0:x1]+=g[...,None]*np.array(col,np.float32)
def finish(img,expo=1.,grain=None):
    H,W=img.shape[:2]; q=cv2.resize(img,(W//4,H//4),interpolation=cv2.INTER_AREA); b=np.maximum(q-1.0,0); b=np.minimum(b,12)
    bl_=cv2.GaussianBlur(b,(0,0),2.2)*.45+cv2.GaussianBlur(b,(0,0),7)*.30+cv2.GaussianBlur(b,(0,0),22)*.22
    img=img+cv2.resize(bl_,(W,H),interpolation=cv2.INTER_LINEAR); x=img*expo*.62
    x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1); np.power(x,1/2.2,out=x); 
    if grain is not None: x+=grain
    return (np.clip(x,0,1)*255+.5).astype(np.uint8)
