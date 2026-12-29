import sys,json,math,subprocess,os,numpy as np,cv2
from PIL import Image,ImageDraw,ImageFont,ImageFilter
from engine import *
FPS=30;W,H=1080,1920;SIDE=96  # tall phones cut about 53 px off each side, so no words closer than this
from dem import RACE
HERE=os.path.dirname(os.path.abspath(__file__)); SC=RACE['scenes']; T=json.load(open('build/t.json')); T=[T[str(i)] for i in range(len(SC))]; END=T[-1][1]; OB=bool(RACE.get('out_and_back')); WN=[w[0] for w in RACE['waypoints']]+['Finish']*OB; ST=RACE.get('start_hour',6)
ORANGE=(255,122,46);CREAM=(255,248,236);DIM=(214,218,226)
_f={}
def font(sz,wd=100,wg=800):
    k=(sz,wd,wg)
    if k not in _f: f=ImageFont.truetype(HERE+'/fonts/Archivo.ttf',sz); f.set_variation_by_axes([wg,wd]); _f[k]=f
    return _f[k]
def ease(x): x=min(1,max(0,x)); return x*x*x*(x*(6*x-15)+10)
def out(x): x=min(1,max(0,x)); return 1-(1-x)**4
def seg(t,a,b): return min(1,max(0,(t-a)/(b-a)))
def mix(a,b,k): return a+(b-a)*k
def keys(t,K):
    """smooth interpolation through (time, values)"""
    from scipy.interpolate import PchipInterpolator as P
    return P([k for k,_ in K],np.array([v for _,v in K],float))(min(max(t,K[0][0]),K[-1][0]))
F=None
class Text:
    """draws onto an RGBA layer; soft shadow comes from a blurred copy"""
    def __init__(s): s.im=Image.new('RGBA',(W,H),(0,0,0,0)); s.d=ImageDraw.Draw(s.im)
    def t(s,x,y,txt,f,col=CREAM,a=1.,anchor='ls',track=0):
        if a<=0: return
        c=tuple(col)+(int(255*min(1,a)),)
        if not track: s.d.text((x,y),txt,font=f,fill=c,anchor=anchor); return
        for ch in txt: s.d.text((x,y),ch,font=f,fill=c,anchor='ls'); x+=f.getlength(ch)+track
    def num(s,x,y,txt,f,col=CREAM,a=1.):
        """tabular figures so counters don't jitter"""
        w=max(f.getlength(c) for c in '0123456789'); c=tuple(col)+(int(255*min(1,a)),)
        for ch in txt:
            cw=w if ch.isdigit() else f.getlength(ch); s.d.text((x+cw/2,y),ch,font=f,fill=c,anchor='ms'); x+=cw
        return x
def rise(L,t,t0,x,y,txt,f,col=CREAM,tout=None):
    k=out((t-t0)/.45); a=k*(1 if tout is None else 1-seg(t,tout-.25,tout)); L.t(x,y+(1-k)*46,txt,f,col,a)
def shadow_comp(img,L,dark_top=0.,y1=820):
    if dark_top>0:
        g=np.clip(1-np.arange(H)/y1,0,1)**1.1*dark_top; img=(img*(1-g[:,None,None])).astype(np.uint8)
    a=np.array(L.im); al=a[...,3]
    if al.max()==0: return img
    sm_=cv2.resize(al,(W//4,H//4),interpolation=cv2.INTER_AREA); sh=np.maximum(cv2.GaussianBlur(sm_,(0,0),3),cv2.GaussianBlur(sm_,(0,0),9)); sh=cv2.resize(sh,(W,H)).astype(np.float32)/255*.55
    al=al.astype(np.float32)[...,None]/255; return (img*(1-sh[...,None])*(1-al)+a[...,:3]*al+.5).astype(np.uint8)
# ---- cameras
def orbit(x,y,z,dist,yaw,up,aim=0.,off=0.):
    ya=math.radians(yaw); return (x-math.sin(ya)*dist/MPP,y+math.cos(ya)*dist/MPP,z+up,ya+math.radians(off),-math.atan2(up-aim,dist))
def smooth_at(i,w=260):
    q=[F.at(i+k) for k in range(-w*3,w*3+1,w)]; return tuple(np.mean(q,0))
O=RACE['over']; OD,OU=O['dist'],O['up']
def over(yaw,d=1.,u=1.): return orbit(F.cx,F.cy,F.cz,OD*d,yaw,OU*u)
GR=None
def lights(img,hr,k=1.):
    n=F.li['night']; tw=max(n,float(np.clip((-F.li['el'])/4,0,1)))*k
    if tw<=0: return
    for x,y,z,b in F.town:
        p=F.project(x,y,z,1.02)
        if p and p[3]: r=max(.8,9*F.foc/p[2]); splat(img,p[0],p[1],min(3,r),np.array([3.2,2.0,.9])*b*tw)
def head(img,i,b=1.):
    x,y,z=F.at(i); p=F.project(x,y,z+6,1.02)
    if p and p[3]:
        r=max(5.5,min(11,40*F.foc/p[2])); splat(img,p[0],p[1],r,np.array([14,9.5,5.5])*b); splat(img,p[0],p[1],r*3.2,np.array([1.3,.55,.18])*b)
PRO=None
def profile(L,t,t0,t1,lim=12000,a=1.):
    """elevation profile, the part above 12,000 ft lit up"""
    x0,x1,yb,yt=104,900,1500,1330; z=F.rz/EX/.3048; n=x1-x0; v=np.interp(np.linspace(0,F.n-1,n),np.arange(F.n),z); lo,hi=v.min()-300,v.max()+150
    yy=yb-(v-lo)/(hi-lo)*(yb-yt); k=int(n*seg(t,t0,t1)); d=L.d; A=int(255*a); y12=yb-((lim or lo)-lo)/(hi-lo)*(yb-yt)
    for i in range(k):
        d.line([x0+i,yy[i],x0+i,yb],fill=(255,248,236,int(A*.20)))
        if lim and yy[i]<y12: d.line([x0+i,yy[i],x0+i,y12],fill=ORANGE+(int(A*.95),))
    if k>1: d.line([(x0+i,yy[i]) for i in range(k)],fill=CREAM+(A,),width=4)
    if not lim: return
    d.line([x0,y12,x1,y12],fill=(255,248,236,int(A*.7)),width=2); L.t(x1+12,y12+9,f'{lim:,} ft',font(26,100,600),CREAM,a)
def pin(L,x,y,z,k,up,l1,l2):
    p=F.project(x,y,z,1.05)
    if not p or k<=0: return
    sx,sy=p[0],p[1]; h=up*out(k); L.d.line([sx,sy,sx,sy-h],fill=CREAM+(255,),width=4); L.d.ellipse([sx-9,sy-9,sx+9,sy+9],fill=ORANGE+(255,),outline=CREAM+(255,),width=3)
    a=seg(k,.4,1); hw=font(40,100,700).getlength(l1)/2+SIDE; L.t(min(max(sx,hw),W-hw),sy-h-(24 if not l2 else 92),l1,font(40,100,700),CREAM,a,'ms')
    if l2: hw=font(80,88,850).getlength(l2)/2+SIDE; L.t(min(max(sx,hw),W-hw),sy-h-20,l2,font(80,88,850),ORANGE,a,'ms')
def wp(n): return int(F.m['marks'][WN.index(n)])
def fits(s,z,w,g):
    """the font for a small line, shrunk until it stays off the edge"""
    while font(z,w,g).getlength(s)>W-2*SIDE-4: z-=1
    return font(z,w,g)
def head_lines(L,t,a,lines,y=330,anim=True):
    """[text, size, orange?] stacked; size 100 = 100 px, shrunk to fit the safe width"""
    for q,ln in enumerate(lines):
        s,z,o=(list(ln)+[0,0])[:3]; z=z or 100; f=font(z,84,850)
        while f.getlength(s)>W-2*SIDE: z-=2; f=font(z,84,850)
        if q: y+=int(z*1.04)
        rise(L,t,a+.05+q*.12 if anim else -9,SIDE,y,s,f,ORANGE if o else CREAM)
    return y
APP=None
def rrect(w,h,r,q=4):
    m=Image.new('L',(w*q,h*q),0); ImageDraw.Draw(m).rounded_rectangle([0,0,w*q-1,h*q-1],r*q,fill=255); return m.resize((w,h),Image.LANCZOS)
def app_card(img,t,a,s):
    """closing card: the real app screen in a phone, and the App Store search typing itself in"""
    global APP
    if APP is None:
        c=cv2.VideoCapture(HERE+'/app/'+s.get('footage','readiness.mp4')); fr=[]
        while True:
            ok,f=c.read()
            if not ok: break
            fr.append(cv2.cvtColor(f,cv2.COLOR_BGR2RGB))
        h,w=fr[0].shape[:2]; bz=16; body=Image.new('RGBA',(w+2*bz,h+2*bz),(0,0,0,0)); body.paste((86,90,88,255),(0,0),rrect(w+2*bz,h+2*bz,96)); body.paste((8,9,8,255),(3,3),rrect(w+2*bz-6,h+2*bz-6,93)); ic=Image.open(HERE+'/app/icon.png').convert('RGBA').resize((124,124),Image.LANCZOS); ic.putalpha(rrect(124,124,28)); APP=(fr,rrect(w,h,80),body,ic,bz)
    fr,mask,body,ic,bz=APP; k=ease(seg(t,a-.05,a+.5)); sm=cv2.resize(img,(W//4,H//4),interpolation=cv2.INTER_AREA); bl_=cv2.resize(cv2.GaussianBlur(sm,(0,0),3.2),(W,H)); img=cv2.addWeighted(img,1-k,bl_,k*.42,0)
    im=Image.fromarray(img).convert('RGBA'); u=out(seg(t,a,a+.75)); px=(W-body.width)//2; py=int(mix(H+40,s.get('phone_y',716),u))
    if u>0:
        gl=Image.new('L',(W//8,H//8),0); ImageDraw.Draw(gl).rounded_rectangle([(px-10)//8,(py-10)//8,(px+body.width+10)//8,H//8+20],12,fill=int(105*u)); gl=gl.filter(ImageFilter.GaussianBlur(9)).resize((W,H),Image.BICUBIC); im.paste((150,196,44,255),(0,0),gl)
        im.paste(body,(px,py),body); im.paste(Image.fromarray(fr[min(len(fr)-1,max(0,int((t-a-.35+s.get('footage_from',.45))*FPS)))]),(px+bz,py+bz),mask)
    L=Text(); y=head_lines(L,t,a+.1,s['lines'],s.get('y',322)); im.alpha_composite(L.im)
    # search bar
    v=out(seg(t,a+.55,a+1.)); 
    if v>0:
        S=Text(); y0=y+52+int((1-v)*40); S.im.alpha_composite(ic,(SIDE,y0)); D=S.d; D.rounded_rectangle([240,y0+4,984,y0+120],58,fill=(255,255,255,255)); D.ellipse([276,y0+38,312,y0+74],outline=(120,124,130,255),width=6); D.line([307,y0+69,323,y0+85],fill=(120,124,130,255),width=7)
        ta=a+s.get('type_at',1.5); q=s.get('search','100 Mile Coach'); n=int(len(q)*seg(t,ta,ta+.9)); f=font(60,92,750)
        if n==0: S.t(346,y0+84,'Search the App Store',font(48,96,550),(142,146,152))
        else: S.t(346,y0+85,q[:n],f,(16,18,20))
        if n: S.t(956,y0+80,'App Store',font(36,92,600),(120,124,130),seg(t,ta+.9,ta+1.15),'rs')
        if n and (n<len(q) or int((t-ta)*2.2)%2==0): x=330+f.getlength(q[:n]); D.rectangle([x+4,y0+34,x+9,y0+92],fill=(120,170,20,255))
        al=S.im.getchannel('A').point(lambda c:int(c*v)); S.im.putalpha(al); im.alpha_composite(S.im)
    return np.array(im.convert('RGB'))
ICON=None
def open_card(img,L,t,a,s):
    """open ending: the race stays on screen and the question stays up, only the App Store search is added under it"""
    global ICON
    if ICON is None: ICON=Image.open(HERE+'/app/icon.png').convert('RGBA').resize((124,124),Image.LANCZOS); ICON.putalpha(rrect(124,124,28))
    y=head_lines(L,t,a,s['lines'],350,anim=False); v=out(seg(t,a,a+.35))
    if v<=0: return
    L.t(SIDE+4,y+104,s.get('over','See how ready you are'),fits(s.get('over','See how ready you are'),54,100,700),CREAM,v)
    S=Text(); y0=y+150+int((1-v)*30); D=S.d; S.im.alpha_composite(ICON,(SIDE,y0)); D.rounded_rectangle([240,y0+4,984,y0+120],58,fill=(255,255,255,255)); D.ellipse([276,y0+38,312,y0+74],outline=(120,124,130,255),width=6); D.line([307,y0+69,323,y0+85],fill=(120,124,130,255),width=7)
    ta=a+s.get('type_at',.35); q=s.get('search','100 Mile Coach'); n=int(len(q)*seg(t,ta,ta+.7)); f=font(60,92,750)
    if n==0: S.t(346,y0+84,'Search the App Store',font(48,96,550),(142,146,152))
    else: S.t(346,y0+85,q[:n],f,(16,18,20)); S.t(956,y0+80,'App Store',font(36,92,600),(120,124,130),seg(t,ta+.7,ta+.95),'rs')
    S.im.putalpha(S.im.getchannel('A').point(lambda c:int(c*v))); return S.im
def frame(t):
    n=F.n-1; L=Text(); big=lambda s:font(s,84,850); grain=GR[int(t*FPS)%8]; i=0
    while i<len(SC)-1 and t>=T[i][1]: i+=1
    s=SC[i]; a,z=T[i]; k=seg(t,a,z); ty=s['type']; dark=s.get('dark',.24); y0,y1=s.get('yaw',[0,30]); hr=mix(*s.get('hour',[7,8]),k); fog=s.get('fog',.045)
    if ty=='climb':          # the light runs up to a high point while a counter climbs
        i0,i1=wp(s['from']),wp(s['to']); i0=int(mix(i0,i1,s.get('skip',.1))); pr=mix(i0,i1,min(1,k*1.05)); q=smooth_at(pr); h=F.at(i1); w=s.get('aim',.55); d0,d1=s.get('dist',[7600,5600]); u0,u1=s.get('up',[1900,1250])
        img=F.scene(orbit(*[mix(q[c],h[c],w) for c in range(3)],mix(d0,d1,k),mix(y0,y1,k),mix(u0,u1,k),150),hr,pr,lamp=.8,fog=fog); head(img,pr); img=finish(img,1.05,grain)
        y=head_lines(L,t,a,s['lines'],anim=i>0)
        if 'count' in s:
            c=s['count']; f=font(92,100,800); te=min(3.3,(z-a)*.75); g=c['to']*(ease(seg(t,a,a+te))*.6+.4*seg(t,a,a+te)); wd=max(f.getlength(ch) for ch in '0123456789'); L.num(SIDE,y+130,f'{int(g):,}',f); L.t(SIDE+sum(wd if ch.isdigit() else f.getlength(ch) for ch in f"{c['to']:,}")+18,y+130,c['unit'],font(50,100,650))
            if 'mark' in c:
                gx,gb,gt=948,1330,760; D=L.d; D.rounded_rectangle([gx-9,gt,gx+9,gb],9,fill=(255,248,236,70)); D.rounded_rectangle([gx-9,min(mix(gb,gt,g/c['to']),gb-18),gx+9,gb],9,fill=ORANGE+(255,)); ye=mix(gb,gt,c['mark'][1]/c['to']); D.line([gx-34,ye,gx+34,ye],fill=CREAM+(255,),width=5); L.t(gx-44,ye+8,f"{c['mark'][0]} {c['mark'][1]:,}",font(34,100,700),CREAM,1,'rs')
        dark=s.get('dark',.36)
    elif ty=='reveal':       # from the start line up to the whole course, line drawing itself
        s0=F.at(0); u=ease(min(1,k*1.3)); lg=lambda p,q:math.exp(mix(math.log(p),math.log(q),u)); w=u**1.6; pr=n*(.5 if OB else 1)*ease(seg(t,a+.2,z-.55))
        img=F.scene(orbit(mix(s0[0],F.cx,w),mix(s0[1],F.cy,w),mix(s0[2],F.cz,w),lg(5600,OD),mix(y0,y1,ease(k)),lg(2300,OU)),hr,pr,fog=mix(.03,O.get('fog',.022),u)); head(img,pr); img=finish(img,1.,grain)
        y=head_lines(L,t,a+.2,s['lines'],360); rise(L,t,a+.45,SIDE+4,y+76,s.get('sub',''),fits(s.get('sub',''),48,100,600)); pin(L,*s0,seg(t,a+.1,a+.7),120,s.get('start_label','Start'),'')
        if s.get('finish_label'): pin(L,*F.at(n*(.5 if OB else 1)),seg(t,z-1.3,z-.8),120,s['finish_label'],'')
    elif ty=='stat':         # travel along a stretch, one number, course profile
        i0=mix(wp(s['from']),wp(s['to']),k); q=smooth_at(i0,300); d0,d1=s.get('dist',[7200,6200]); u0,u1=s.get('up',[2300,1900]); pr=i0+s.get('lead',250); img=F.scene(orbit(*q,mix(d0,d1,k),mix(y0,y1,k),mix(u0,u1,k),100),hr,pr,fog=fog); head(img,pr); img=finish(img,1.,grain)
        v=int(round(s['number']*out(seg(t,a,a+.9)))); f=font(s.get('size',330),84,850); L.num(SIDE-6,s.get('num_y',520),f'{max(1,v):,}',f,ORANGE); head_lines(L,t,a,s['lines'],s.get('num_y',520)+(104 if s['number']>999 else 80)); profile(L,t,a+.1,a+1.6,s.get('above_ft')); L.t(SIDE+4,1552,s.get('profile_label','Course profile, approximate'),font(28,100,500),CREAM,.9)
    elif ty=='peak':         # circle a summit
        i1=wp(s['at']); h=F.at(i1); kk=mix(k,ease(k),.5); d0,d1=s.get('dist',[7000,5400]); u0,u1=s.get('up',[1700,1250]); img=F.scene(orbit(*h,mix(d0,d1,kk),mix(y0,y1,kk),mix(u0,u1,kk),250),hr,n,fog=fog); img=finish(img,1.05,grain); head_lines(L,t,a,s['lines'],360); pin(L,*h,seg(t,a+.35,a+.95),150,s['label'],''); dark=s.get('dark',.28)
    elif ty=='clock':        # the whole time limit, sun and moon included
        lim=s['hours']; hh=lim*seg(t,a+.15,z-.35); pr=n*hh/lim; img=F.scene(over(mix(y0,y1,k)),ST+hh,pr,fog=O.get('fog',.022)); lights(img,ST+hh); head(img,pr); img=finish(img,1.,grain)
        x=L.num(SIDE-6,480,f'{int(hh):02d}',font(290,84,850),ORANGE); L.t(x+22,480,'hours',big(120)); rise(L,t,a+.1,SIDE+4,580,f'of the {lim} you get',big(84)); N=s.get('nights',1); nn=min(N,sum(ST+hh>20.6+24*q for q in range(N)))
        for q in range(N):
            cx=SIDE+28+q*64; on=nn>q; L.d.ellipse([cx-22,618,cx+22,662],fill=(CREAM+(255,)) if on else (255,248,236,60))
            if on: L.d.ellipse([cx-6,612,cx+34,652],fill=(0,0,0,0))
        if nn: L.t(SIDE+12+N*64,654,f"{nn} night{'s' if nn>1 else ''}",font(44,100,650))
    elif ty=='field':        # one light per starter, then the ones who did not finish go out
        img=F.scene(over(mix(y0,y1,k),mix(1,.98,k)),mix(22.6,23.6,k),n,lin=.20,fog=O.get('fog',.022)); lights(img,23,.8); go=ease(seg(t,a+.1,a+1.9)); dim=min(1,150/s['start']*(.6 if OB else 1)); rad=5.2*max(.55,dim**.35); q0=a+s.get('drop_at',3.35); lost=0
        for u,b,o in F.dots:
            p=F.project(*[c+(15 if q==2 else 0) for q,c in enumerate(F.at(n*u*go))],1.03); al=1.
            if o>=0: q=q0+o*1.6; al=1-ease(seg(t,q,q+.5)); lost+=t>q+.1
            if p:
                fl=1 if p[3] else .30; splat(img,p[0],p[1],rad,dim**.6*(np.array([13,9,5.0]) if al==1 else np.array([5+12*al,2.2*al,1.2*al]))*fl*al*b)
                if o>=0 and 0<al<1: splat(img,p[0],p[1],5+26*(1-al),np.array([2.4,.35,.2])*al*fl)
        img=finish(img,1.,grain); L.num(SIDE-6,440,str(s['start']-lost if t>q0 else int(round(s['start']*out(seg(t,a,a+1.5))))),font(210,84,850)); rise(L,t,a+.1,SIDE+4,530,(s['started'] if t<q0 else 'still in the race' if t<q0+1.72 else s['finished']),big(84))
        if t>q0: L.t(SIDE+4,622,f"{lost} didn't" if t>=q0+1.72 else f"{lost} out",big(76),ORANGE,seg(t,q0,q0+.25))
        L.t(SIDE+4,1552,'Each light is one runner. Spots are illustrative.',font(28,100,500),CREAM,.9)
    else:                    # 'finish', 'end' and 'app' share one unbroken shot of the finish line
        j=max(q for q in range(i+1) if SC[q]['type']=='finish'); b=T[j][0]; sh=SC[j]; kk=seg(t,b,END); u=mix(kk,ease(kk),.4); s0=F.at(n); y0,y1=sh.get('yaw',[90,108]); d0,d1=sh.get('dist',[6200,8400]); u0,u1=sh.get('up',[2700,3900]); pr=mix(n-900,n,ease(seg(t,b,b+2.4)))
        hr=mix(*sh.get('hour',[4.9,6.5]),kk); img=F.scene(orbit(*s0,mix(d0,d1,u),mix(y0,y1,u),mix(u0,u1,u),0),hr,pr,lamp=1.,fog=sh.get('fog',.045)); lights(img,hr); head(img,pr); img=finish(img,1.05,grain)
        if ty=='finish': head_lines(L,t,a,s['lines'],340); pin(L,*s0,seg(t,a+.3,a+.9),130,s['label'],'')
        elif ty=='app' and s.get('open'):
            bar=open_card(img,L,t,a,s); img=shadow_comp(img,L,dark)
            if bar is not None: im=Image.fromarray(img).convert('RGBA'); im.alpha_composite(bar); img=np.array(im.convert('RGB'))
            return img
        elif ty=='app': return app_card(img,t,a,s)
        else:
            y=head_lines(L,t,a,s['lines'],350); [rise(L,t,a+.45+.05*q,SIDE+4,y+104+62*q,x,fits(x,50,100,700)) for q,x in enumerate(s.get('small',[]))]
            q=seg(t,a+.6,a+.9); [L.t(SIDE+4,1440+c*38,x,font(28,100,500),CREAM,q) for c,x in enumerate(s['fine_print'])]
    return shadow_comp(img,L,dark)
def init():
    global F,GR
    F=Film(); m=F.m['marks']; F.cx=float((F.rc[:,1].min()+F.rc[:,1].max())/2); F.cy=float((F.rc[:,0].min()+F.rc[:,0].max())/2); F.cz=float(F.rz.mean()); F.cx+=O.get('shift_m',[0,0])[0]/MPP; F.cy+=O.get('shift_m',[0,0])[1]/MPP; F.cz=float(F.rz.mean())
    r=np.random.default_rng(4); GR=[cv2.resize(r.normal(0,.011,(H//1,W//1)).astype(np.float32),(W,H))[...,None] for _ in range(8)]
    F.town=[]
    for w,sp,nn in RACE.get('towns',[]):
        x,y,z=F.at(wp(w)); k=0
        for _ in range(nn*8):
            if k>=nn: break
            u,v=x+r.normal(0,sp/MPP),y+r.normal(0,sp/MPP)
            if math.hypot(float(bl(F.m['gx'],v,u)),float(bl(F.m['gy'],v,u)))<.22: F.town.append((u,v,F.ground(u,v)+4,r.uniform(.3,1))); k+=1
    F.dots=[]
    for s in SC:
        if s['type']=='field':
            S=s['start']; u=np.clip((np.arange(S)+r.uniform(-.8,.8,S))/S,.004,.996); o=np.full(S,-1.); o[r.choice(S,S-s['finish'],False)]=np.sort(r.random(S-s['finish'])); F.dots=list(zip(u,r.uniform(.75,1.15,S),o))
if __name__=='__main__':
    init()
    if sys.argv[1]=='still':
        ts=[float(x) for x in sys.argv[3:]]; ims=[]
        for t in ts: ims.append(Image.fromarray(frame(t)).resize((540,960),Image.LANCZOS))
        c=min(4,len(ims)); g=Image.new('RGB',(540*c,960*((len(ims)-1)//c+1))); [g.paste(p,((i%c)*540,(i//c)*960)) for i,p in enumerate(ims)]; g.save(sys.argv[2],quality=90)
    else:
        a,b=int(sys.argv[3]),int(sys.argv[4]); p=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','12','-pix_fmt','yuv420p',sys.argv[2]],stdin=subprocess.PIPE)
        for i in range(a,min(b,int(END*FPS))): p.stdin.write(frame(i/FPS).tobytes())
        p.stdin.close();p.wait()
