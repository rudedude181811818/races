"""film3.py still <name> <out.jpg> | render <name> | cover <name> <out.jpg>. Moving scenes with one runner figure; every number comes from scripts/<name>.json."""
import sys,json,os,subprocess,math,numpy as np,cv2
sys.path.insert(0,'/tmp/db-2700-a/tools')
END={'type':'score','theme':'D','say':'How far could you finish today? See your score. One Hundred Mile Coach, on iPhone.','lines':[['How far could you',112],['finish today?',150,1]],'then':{'at':.4,'lines':[['See your',130],['own score',170,1]]}}
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1)
R='/tmp/db-2700-a/';W,H=1080,1920;sin,pi=math.sin,math.pi
TH={'D':dict(bg=(15,21,16),ln=(34,48,36),fg=(255,248,236),ac=(255,122,46),mu=(92,106,92),sm=(200,205,196),on=(18,20,18)),
    'C':dict(bg=(250,241,224),ln=(236,222,198),fg=(24,30,24),ac=(222,78,14),mu=(190,180,158),sm=(84,86,74),on=(255,248,236)),
    'O':dict(bg=(255,122,46),ln=(244,108,32),fg=(22,22,18),ac=(255,250,238),mu=(198,84,22),sm=(60,32,14),on=(22,22,18))}
_f={}
def font(z,wd=84,wg=850):
    k=(int(z),wd,wg)
    if k not in _f: f=ImageFont.truetype(R+'k/fonts/Archivo.ttf',int(z));f.set_variation_by_axes([wg,wd]);_f[k]=f
    return _f[k]
seg=lambda t,a,b:min(1,max(0,(t-a)/(b-a)));out=lambda x:1-(1-min(1,max(0,x)))**4
def ease(x): x=min(1,max(0,x));return x*x*(3-2*x)
def pop(x): return 1+.28*math.exp(-9*max(0,x))*math.cos(14*max(0,x)) if x>0 else 1.28
_s={}
def txt(s,z,c,wd=84,wg=850,mx=888):
    """cached text picture: rgb, alpha, offset of the baseline-left point"""
    k=(s,z,c,wd,wg,mx)
    if k not in _s:
        while font(z,wd,wg).getlength(s)>mx: z-=2
        f=font(z,wd,wg);l,t,r,b=f.getbbox(s,anchor='ls');im=Image.new('L',(r-l+8,b-t+8),0);ImageDraw.Draw(im).text((4-l,4-t),s,font=f,fill=255,anchor='ls');_s[k]=(np.array(im),c,l-4,t-4,f.getlength(s),z)
    return _s[k]
def blit(im,m,c,x,y,a=1.):
    x,y=int(round(x)),int(round(y));h,w=m.shape;x0,y0,x1,y1=max(0,x),max(0,y),min(im.shape[1],x+w),min(im.shape[0],y+h)
    if x1<=x0 or y1<=y0 or a<=0:return
    r=im[y0:y1,x0:x1];k=m[y0-y:y1-y,x0-x:x1-x].astype(np.uint16)[...,None]*int(256*min(1,a))>>8
    r[:]=((r*(255-k)+np.array(c,np.uint16)*k)/255).astype(np.uint8)
def text(im,s,x,y,z,c,a=1.,an='l',sc=1.,**k):
    m,c,l,t,w,z=txt(s,z,c,**k)
    if sc!=1: m=cv2.resize(m,None,fx=sc,fy=sc,interpolation=cv2.INTER_LINEAR);l*=sc;t*=sc;w*=sc
    blit(im,m,c,x+l-(w/2 if an=='m' else w if an=='r' else 0),y+t,a);return z
def box(im,x0,y0,x1,y1,r,c,a=1.):
    x0,y0,x1,y1=map(int,(x0,y0,x1,y1))
    if x1-x0<4 or a<=0:return
    r=min(r,(x1-x0)//2,(y1-y0)//2);k=('b',x1-x0,y1-y0,r)
    if k not in _s:
        if len(_s)>1500:[_s.pop(q) for q in [q for q in _s if q[0]=='b']]
        i=Image.new('L',((x1-x0)*2,(y1-y0)*2),0);ImageDraw.Draw(i).rounded_rectangle([0,0,i.width-1,i.height-1],r*2,fill=255);_s[k]=np.array(i.resize((x1-x0,y1-y0),Image.BOX))
    blit(im,_s[k],c,x0,y0,a)
# ---------- the runner
def runner(ph,h,pose='run'):
    """side view, phase 0..11, h pixels tall; returns alpha mask, foot at the bottom centre"""
    k=('r',ph,h,pose)
    if k in _s:return _s[k]
    q=4 if h<200 else 2;fat=1.4 if h<130 else 1.1;S=h*q;im=np.zeros((int(S*1.1),int(S*1.0)),np.uint8);f=ph/12*2*pi
    P=lambda p:(int((.45+p[0])*S),int((.56+p[1])*S));go=lambda p,a,l:(p[0]+l*sin(a),p[1]+l*math.cos(a))
    def limb(ps,w):
        for a,b in zip(ps,ps[1:]):cv2.line(im,P(a),P(b),255,max(1,int(w*fat*S)),cv2.LINE_AA)
        for a in ps:cv2.circle(im,P(a),max(1,int(w*fat*S/2)),255,-1,cv2.LINE_AA)
    if pose=='stop':
        br=.008*sin(f);hip=(-.07,.03);sh=(.19,-.17+br);limb([hip,(.0,.26),(-.05,.50),(.02,.50)],.085);limb([hip,(-.10,.27),(-.17,.50),(-.10,.50)],.085);limb([hip,sh],.14);limb([sh,(.15,.03),(.03,.22)],.055);hd=(.31,-.20+br)
    else:
        A,B,lean,ar=(.72,1.15,.10,.75) if pose=='run' else (.42,.45,.03,.42);bob=(-.025 if pose=='run' else -.01)*abs(sin(f));hip=(0,bob);sh=(lean,-.29+bob)
        for o in(0,pi):
            t=.12+A*sin(f+o);kn=.18+B*max(0,math.cos(f+o));K=go(hip,t,.245);F=go(K,t-kn,.245);limb([hip,K,F,go(F,t-kn+1.45,.07)],.082)
            u=-.12-ar*sin(f+o);E=go(sh,u,.16);limb([sh,E,go(E,u+(1.5 if pose=='run' else .5),.15)],.055)
        limb([hip,sh],.135);hd=(sh[0]+.045,sh[1]-.125)
    cv2.circle(im,P(hd),int((.098 if h<130 else .08)*S),255,-1,cv2.LINE_AA);_s[k]=cv2.resize(im,None,fx=1/q,fy=1/q,interpolation=cv2.INTER_AREA);return _s[k]
def put(im,x,foot,h,t,c,a=1.,pose='run',ph=0):
    sp={'run':17,'walk':10,'stop':4}[pose];m=runner(int(t*sp+ph)%12,int(h),pose);blit(im,m,c,x-.45*h,foot-1.08*h,a)
# ---------- backgrounds
def topo():
    r=np.random.default_rng(11);h,w=2500,1500;z=np.zeros((h,w),np.float32)
    for q,a in((5,1),(9,.5),(17,.2)):z+=a*cv2.resize(r.normal(0,1,(q+3,q)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC)
    z=cv2.GaussianBlur(z,(0,0),6);v=(z-z.min())/(z.max()-z.min())*22;g=np.hypot(cv2.Sobel(v,5,1,0)/8,cv2.Sobel(v,5,0,1)/8)+1e-3;return np.clip(2.2-np.abs(v-np.round(v))/g,0,1)[...,None]
LN=topo();BG={k:(np.array(v['bg'])*(1-LN)+np.array(v['ln'])*LN).astype(np.uint8) for k,v in TH.items()}
def back(th,t): x=int(20+26*t%380);y=int(18*t%500);return BG[th][y:y+H,x:x+W].copy()
def ridge(seed,y,amp):
    r=np.random.default_rng(seed);x=np.arange(4096);z=sum(a*np.sin(2*pi*x*n/4096+r.uniform(0,6)) for n,a in((3,1),(7,.6),(13,.35),(29,.12)));return (y-amp*z/2).astype(int)
RG=[ridge(3,1190,90),ridge(8,1300,55)]
Y0=1440
def fmt(v): return f'{v:,}'
# ---------- scenes
def graph(im,x,u,D,sp,first):
    c=TH[x['theme']];ty=x['type'];st=x.get('late',0)*sp+.1;w=u-st+(.45 if first else 0)
    mix=lambda a,b,k:tuple(int(p+(q-p)*k) for p,q in zip(a,b))
    if ty=='crowd':
        n,stop,was=x['n'],x.get('stop','hit'),x.get('was',0);r=np.random.default_rng(5);ph=r.integers(0,12,100)
        for i in range(100):
            k=ease((w+(.25 if first else 0)-i/max(n,1)*.8)/.2) if i<n else 0;hit=i<n;X=72+47+(i%10)*94+4*sin(u*1.7+ph[i]);F=736+(i//10)*78
            pre=i<was;col=mix(mix(c['mu'],c['ac'],.45) if pre else c['mu'],c['ac'],k);tired=(stop=='hit' and hit and k>.5) or (stop=='rest' and not hit and w>1.);hh=76*(1+.3*sin(pi*k))
            if x.get('ghost') and hit and k>.5: put(im,X+15*sin(u*3+i),F-7,hh,u+.2,c['fg'],.32*k,'run',ph[i])
            put(im,X,F,hh,u,col,1,'stop' if tired else 'run',ph[i])
    elif ty=='road':
        T=x['to'];k=ease((u+.45)/1.3) if first else ease((u-.05)/1.6);arr=k>=1;mile=T*k;fin=x['unit']=='miles';dist=mile*(2600/T)+(max(0,u-1.6)*330 if fin else 0)
        for j,(q,sc) in enumerate(((RG[0],.22),(RG[1],.5))):
            o=int(dist*sc+300);col=mix(c['bg'],c['mu'],.30+.25*j);xs=np.arange(0,W+8,8);p=np.stack([xs,q[(xs+o)%4096]],1);cv2.fillPoly(im,[np.vstack([p,[[W,Y0],[0,Y0]]]).astype(np.int32)],col,cv2.LINE_AA)
        cv2.rectangle(im,(0,Y0),(W,Y0+14),c['fg'],-1)
        for j in range(-1,8):
            X=int(j*260-dist%260);cv2.rectangle(im,(X,Y0-70),(X+12,Y0),c['mu'],-1);cv2.rectangle(im,(X-26,Y0-112),(X+38,Y0-62),c['mu'],-1)
        s=fmt(max(1,round(mile)));sc=pop(u-(.85 if first else 1.6)) if u>.85 or not first else 1
        text(im,s,540,930,400,c['ac'],1,'m',1+(sc-1)*.35 if arr else 1);text(im,x['unit'],540,1015,84,c['fg'],1,'m',wd=100,wg=750)
        tired=not fin and arr and u>1.1;put(im,540,Y0+4,350,u,c['ac'] if tired else c['fg'],1,'stop' if tired else 'run')
        for j in range(5):
            if not tired:q=(u*1.9+j*.37)%1;cv2.line(im,(int(380-q*330),1200+j*48),(int(330-q*330),1200+j*48),c['mu'],7,cv2.LINE_AA)
    elif ty=='dial':
        k=out(w/1.5) if not first else out((w)/1.3);v=x['number']*k;tr=x['turn'];cx,cy,r=540,1015,318;full=v/tr
        for j in range(60):
            a=j/60*2*pi;q=30 if j%5==0 else 14;cv2.line(im,(int(cx+(r+62)*sin(a)),int(cy-(r+62)*math.cos(a))),(int(cx+(r+62+q)*sin(a)),int(cy-(r+62+q)*math.cos(a))),c['mu'],7 if q>20 else 4,cv2.LINE_AA)
        cv2.circle(im,(cx,cy),r,mix(c['bg'],c['mu'],.55),62,cv2.LINE_AA)
        lap=int(full);fr=full-lap
        if lap>=1 and fr<1e-6:lap-=1;fr=1
        if lap>=1:cv2.circle(im,(cx,cy),r,mix(c['mu'],c['ac'],.55),62,cv2.LINE_AA)
        if fr>0:
            pt=np.array([[cx+r*sin(a),cy-r*math.cos(a)] for a in np.linspace(0,fr*2*pi,max(2,int(fr*140)))]);cv2.polylines(im,[(pt*16).astype(np.int32)],False,c['ac'],62,cv2.LINE_AA,4)
        a=fr*2*pi;put(im,cx+(r+0)*sin(a),cy-r*math.cos(a)+62,150,u,c['fg'],1,'walk' if 'WALKED' in str(x['lines']) else 'run')
        text(im,x.get('pre','')+str(round(v)) if w>0 or first else '?',cx,cy+70,250 if len(str(x['number']))+len(x.get('pre',''))<3 else 215,c['ac'] if x['theme']!='O' else c['fg'],1,'m',1+.05*math.exp(-4*max(0,w-1.2))*(w>1.2)*math.cos(w*9),mx=470);text(im,x['unit'],cx,cy+150,66,c['fg'],1,'m',wd=96,wg=760,mx=440)
    elif ty=='cal':
        n=x['n'];big=n<30;rows=4 if big else 16;y0=655 if big else 640;ch=(1440-y0)/rows;cw=936/7
        if not big:                                                     # 16 weeks, two columns
            for i in range(16):
                X=72+(i//8)*474;Y=640+(i%8)*100;k=ease((w-i*.11)/.16);box(im,X,Y,X+462,Y+90,20,mix(mix(c['bg'],c['mu'],.55),c['ac'],k));text(im,f'week {i+1}',X+28,Y+64,58,c['fg'],1,wd=96,wg=760)
            i=min(15,max(0,int(w/.11)));put(im,72+(i//8)*474+385+(12*sin(u*3)),640+(i%8)*100+88,94,u,c['fg']);return
        for i in range(rows*7):
            X=72+(i%7)*cw;Y=y0+(i//7)*ch;box(im,X+5,Y+4,X+cw-5,Y+ch-4,18 if big else 10,mix(c['bg'],c['mu'],.55))
            k=ease((w-i*(1.3/n))/.16) if i<n else 0
            if k>0:
                q=1+.05*sin(u*4-i*.35)*(k>=1);g=(1-min(1,.6+.4*k)*q)*20;box(im,X+5+g,Y+4+g*.5,X+cw-5-g,Y+ch-4-g*.5,18 if big else 10,c['ac'],k)
                if big:
                    a,b,e=(X+cw/2,Y+ch/2,34);cv2.line(im,(int(a-e),int(b-e)),(int(a-e+2*e*k),int(b-e+2*e*k)),c['on'],13,cv2.LINE_AA)
                    if k>.6:cv2.line(im,(int(a+e),int(b-e)),(int(a-e),int(b+e)),c['on'],13,cv2.LINE_AA)
            if big and k<=0:text(im,str(i+1),X+cw/2,Y+ch/2+22,62,c['sm'],1,'m',wd=96,wg=700)
        if big:put(im,72+cw*(1.5),y0+ch*4-6,185,u,c['fg'],1,'stop')
        else:
            i=min(111,max(0,w/1.3*112));j=int(i);put(im,72+(j%7+.5)*cw if w<1.4 else 540+300*sin(u*.8-1.5),y0+(j//7+1)*ch,150,u,c['fg'])
    elif ty=='lanes':
        B=x['bars'];hv=x.get('have',0);y=655 if len(B)>1 else 790
        for i,b in enumerate(B):
            k=1 if i<hv else out((u-.2-.55*(i-hv))/1.1);wd=936*b[1]/x['top']*k;col=c['ac'] if b[3] else mix(c['mu'],c['fg'],.35)
            by=y+190;box(im,72,by,1008,by+104,26,mix(c['bg'],c['mu'],.5));box(im,72,by,72+max(wd,8),by+104,26,col)
            done=k>.985;pose='walk' if 'slowest' in b[0] else 'stop' if b[0]=='quit' and done else 'run';put(im,min(930,max(135,72+wd-40)),by+4,196,u,c['fg'],1,pose,i*4)
            tw=txt(b[2],74,c['fg'])[4];ins=wd>tw+60;a=1 if i<hv else seg(u,.55+.55*(i-hv),.8+.55*(i-hv))
            dark=sum(col)<430;text(im,b[2],72+wd-26 if ins else 72+max(wd,8)+26,by+78,74,((255,248,236) if dark else (22,22,18)) if ins else c['fg'],a,'r' if ins else 'l')
            text(im,b[0],74,by+166,56,c['fg'],1,wd=96,wg=720);y+=372
    elif ty=='week':
        for i,ch in enumerate('MTWTFSS'):
            X=72+i*135;on=i in x['days'];k=out((w-.3*x['days'].index(i))/.35) if on else 0;l=26*sin(pi*min(1,k))+(22*max(0,sin(u*5-i*.8)) if w<0 else 0)
            box(im,X,800-l,X+124,1240-l,28,mix(mix(c['bg'],c['mu'],.55),c['ac'],k));text(im,ch,X+62,890-l,72,c['on'] if k>.5 else c['sm'],1,'m')
            if k>.3:put(im,X+58,1205-l,215,u,c['on'],1,'run',i*3)
    elif ty=='words':
        for j in range(6):put(im,(j*230+u*210)%1380-150,1432,210+(j%3)*22,u,c['ac'] if j==2 else c['mu'],1,'run',j*5)
        cv2.rectangle(im,(0,1432),(W,1442),c['mu'],-1)
def heads(im,x,u,sp,first):
    c=TH[x['theme']];big=x['type']=='words';th=x.get('then');sw=.1+sp*th['at'] if th else 1e9
    rows,t0,late=(th['lines'],sw,1) if u>=sw else (x['lines'],0,0);y=235;n=len(rows)
    for i,(s,z,*o) in enumerate(rows):
        z=txt(s,z,c['fg'])[5];y+=int(z*(.86 if big else .84))+(0 if i==0 else int(.12*z)+10);st=t0+(i*(sp*(.75 if not th else th['at']*.75))/n if big and not late else .09*i)
        k=1 if first and not late else seg(u,st,st+.12)
        if k>0:
            q=pop(u-st) if not(first and not late) else 1+.05*math.exp(-6*u);text(im,s,72,y+(1-k)*30,z,c['ac'] if o else c['fg'],k,sc=min(q,1.3) if z*q<1e9 else 1)
CV=cv2.VideoCapture(R+'k/app/readiness.mp4');FR=[]
while True:
    ok,f=CV.read()
    if not ok:break
    FR.append(f[...,::-1].copy())
IC=np.array(Image.open(R+'k/app/icon.png').convert('RGB').resize((150,150),Image.LANCZOS));m_=Image.new('L',(600,600),0);ImageDraw.Draw(m_).rounded_rectangle([0,0,599,599],136,fill=255);IM=np.array(m_.resize((150,150),Image.LANCZOS))
def pic(im,p,m,x,y,a):
    x,y=int(x),int(y);h,w=m.shape;k=(m*float(a)/255)[...,None];r=im[y:y+h,x:x+w];r[:]=(r*(1-k)+p*k).astype(np.uint8)
def endcard(im,u,sp):
    c=TH['D'];g=(150,196,44);k=out((u-.12)/.4);v=u-.1-sp*END['then']['at'];sc=1.44*(1+.02*ease(u/5)+(.035*math.exp(-5*v) if v>0 else 0));w,h=936,680;y=600+int((1-k)*160)
    if ('p',) not in _s:
        i=Image.new('L',(w*2,h*2),0);ImageDraw.Draw(i).rounded_rectangle([0,0,w*2-1,h*2-1],100,fill=255);_s[('p',)]=np.array(i.resize((w,h),Image.LANCZOS))
    b=6+int(4*sin(u*3.2));box(im,72-b,y-b,72+w+b,y+h+b,56,g,k if k>.25 else 0)
    f=FR[max(0,min(len(FR)-1,15+int(max(0,u-.2)*34)))];pic(im,cv2.warpAffine(f,np.float32([[sc,0,w/2-310*sc],[0,sc,h/2-465*sc]]),(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE),_s[('p',)],72,y,min(1,k*4))
    heads(im,END,u,sp,False);q=out((u-1.7)/.45)
    if q>0:
        yy=1326+int((1-q)*50);pic(im,IC,IM,72,yy,q);text(im,'100 Mile Coach',246,yy+72,92,c['fg'],q,wd=88,wg=850,mx=730);text(im,'Search it on the App Store. iPhone.',248,yy+130,48,c['fg'],q,wd=96,wg=640,mx=730)
    text(im,'Real app screen. Your score will be different.',76,1512,36,c['sm'],seg(u,.6,1),wd=100,wg=560)
def scene(i,t,s,SC,T,cover=False):
    x=SC[i];a,b,sp=T[i];u=t-a if not cover else 3.;D=b-a;c=TH[x['theme']];im=back(x['theme'],t)
    if i==len(SC)-1:endcard(im,u,sp);return im
    graph(im,x,u,D,sp,i==0)
    o=.6*(1-out((u+.1)/.9)) if i==0 and x['type']=='crowd' and not cover else 0;v=u-.1-sp*x['then']['at'] if 'then' in x and not cover else -1;z=1+.03*u/D+o+(.04*math.exp(-5*v)*min(1,v*15) if v>0 else 0);pv=655 if o>.002 or (i==0 and x['type']=='crowd') else 1000
    if cover:z=1.
    if x['type'] not in('words','road'):                    # slow push-in; the headline stays still
        w=cv2.warpAffine(im,np.float32([[z,0,540*(1-z)],[0,z,pv*(1-z)]]),(W,H),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE);im[640:1458]=w[640:1458];m=np.linspace(0,1,40)[:,None,None];im[600:640]=(im[600:640]*(1-m)+w[600:640]*m).astype(np.uint8)
    heads(im,x,u if not cover else 0,sp,i==0 or cover)
    if not cover:text(im,s['fine_print'],76,1490,36,c['sm'],1,wd=100,wg=600);text(im,'General information, not medical advice.',76,1530,32,c['sm'],1,wd=100,wg=560)
    return im
_L={}
def frame(t,s,SC,T):
    i=max(j for j in range(len(SC)) if t>=T[j][0]-1e-6);im=scene(i,t,s,SC,T);u=t-T[i][0]
    if i and u<.23:                                                             # whip to the next scene
        if i not in _L:_L[i]=scene(i-1,T[i][0]-1/30,s,SC,T)
        d=int(W*(1-out((u+.03)/.26)))
        if d>2:
            z=np.empty_like(im);z[:,:d]=_L[i][:,W-d:];z[:,d:]=im[:,:W-d];im=cv2.blur(z,(max(1,d//7),1))
    return im
def load(n):
    s=json.load(open(R+f'scripts/{n}.json'));return s,s['scenes']+[END],json.load(open(R+f'work/{n}.json'))
if __name__=='__main__':
    m=sys.argv[1]
    if m=='render':
        for n in sys.argv[2:]:
            s,SC,T=load(n);D=T[-1][1];_L.clear()
            p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-i',R+f'work/{n}.wav','-c:v','libx264','-preset','veryfast','-crf','18','-maxrate','10M','-bufsize','20M','-vf','scale=out_color_matrix=bt709:out_range=tv','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-shortest','-movflags','+faststart',R+f'work/{n}-new.mp4'],stdin=subprocess.PIPE)
            for i in range(round(D*30)):p.stdin.write(frame(i/30,s,SC,T).tobytes())
            p.stdin.close();assert p.wait()==0;os.replace(R+f'work/{n}-new.mp4',R+f'ready/{n}.mp4');print(n,D,flush=True)
    elif m=='cover':
        s,SC,T=load(sys.argv[2]);Image.fromarray(scene(0,0,s,SC,T,True)).save(sys.argv[3],quality=92)
    else:
        s,SC,T=load(sys.argv[2]);ts=[0,.5];P=[]
        for x,(a,b,sp) in zip(SC[:-1],T):
            if a:ts+=[a+.3]
            if 'then' in x:ts+=[a+sp*x['then']['at']-.1]
            ts+=[b-.1]
        ts+=[T[-1][0]+1,T[-1][1]-.1]
        P=[cv2.resize(frame(t,s,SC,T),(270,480),interpolation=cv2.INTER_AREA) for t in ts];P+=[P[0]*0]*(12-len(P));Image.fromarray(np.vstack([np.hstack(P[:6]),np.hstack(P[6:12])]) if len(P)==12 else np.hstack(P)).save(sys.argv[3],quality=88)
