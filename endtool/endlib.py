"""Three endings built only from the real app recording (readiness.mp4) and our own type. No screen is drawn or edited; it is cropped and enlarged."""
import cv2,numpy as np,math
from PIL import Image,ImageDraw,ImageFont,ImageFilter
W,H=1080,1920;P='/tmp/db-2700-a/'
OR=(255,122,46);CR=(255,248,236);DM=(200,205,196);GR=(150,196,44)
_f={}
def font(z,wd=100,wg=800):
    k=(z,wd,wg)
    if k not in _f: f=ImageFont.truetype(P+'k/fonts/Archivo.ttf',z);f.set_variation_by_axes([wg,wd]);_f[k]=f
    return _f[k]
seg=lambda t,a,b:min(1,max(0,(t-a)/(b-a)));out=lambda x:1-(1-min(1,max(0,x)))**4
def ease(x): x=min(1,max(0,x));return x*x*x*(x*(6*x-15)+10)
def frames():
    c=cv2.VideoCapture(P+'k/app/readiness.mp4');r=[]
    while True:
        ok,f=c.read()
        if not ok:return r
        r.append(cv2.cvtColor(f,cv2.COLOR_BGR2RGB))
FR=frames()
ICON=Image.open(P+'k/app/icon.png').convert('RGBA')
def rr(w,h,r):
    m=Image.new('L',(w*3,h*3),0);ImageDraw.Draw(m).rounded_rectangle([0,0,w*3-1,h*3-1],r*3,fill=255);return m.resize((w,h),Image.LANCZOS)
_m={}
def panel(im,x,y,w,h,src,cx,cy,sc,a=1.,r=52):
    """show the recording frame `src` in a rounded window: source point (cx,cy) in the middle, sc times larger"""
    if a<=0:return
    k=(w,h,r)
    if k not in _m:_m[k]=rr(w,h,r),rr(w+8,h+8,r+4)
    M=np.float32([[sc,0,w/2-cx*sc],[0,sc,h/2-cy*sc]]);v=cv2.warpAffine(FR[max(0,min(len(FR)-1,src))],M,(w,h),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
    gl=Image.new('L',(W//8,H//8),0);ImageDraw.Draw(gl).rounded_rectangle([(x-8)//8,(y-8)//8,(x+w+8)//8,(y+h+8)//8],8,fill=int(95*a));im.paste(GR,(0,0),gl.filter(ImageFilter.GaussianBlur(8)).resize((W,H),Image.BICUBIC))
    q=lambda m:m.point(lambda c:int(c*a));im.paste((92,98,88),(x-4,y-4),q(_m[k][1]));im.paste(Image.fromarray(v),(x,y),q(_m[k][0]))
class T:
    def __init__(s): s.im=Image.new('RGBA',(W,H),(0,0,0,0));s.d=ImageDraw.Draw(s.im)
    def t(s,x,y,txt,f,c=CR,a=1.,an='ls'):
        if a>0:s.d.text((x,y),txt,font=f,fill=tuple(c)+(int(255*min(1,a)),),anchor=an)
    def up(s,t,t0,x,y,txt,f,c=CR,to=None):
        k=out((t-t0)/.45);s.t(x,y+(1-k)*40,txt,f,c,k*(1 if to is None else 1-seg(t,to-.2,to)))
    def onto(s,im):
        al=s.im.getchannel('A');sh=al.resize((W//4,H//4)).filter(ImageFilter.GaussianBlur(5)).resize((W,H)).point(lambda c:int(c*.6));im.paste((0,0,0),(0,0),sh);im.paste(s.im,(0,0),s.im)
def fit(txt,z,wd=84,wg=850,mx=W-72-120):
    while font(z,wd,wg).getlength(txt)>mx:z-=2
    return font(z,wd,wg)
def heads(L,t,t0,rows,y,to=None):
    for i,(s,z,o) in enumerate(rows):
        f=fit(s,z);y+=int(f.size*1.03);L.up(t,t0+.1*i,72,y,s,f,OR if o else CR,to)
    return y
def lockup(im,t,t0,y=1322,sub='Free score. Search the App Store. iPhone.'):
    k=out((t-t0)/.5)
    if k<=0:return
    ic=ICON.resize((132,132),Image.LANCZOS);al=rr(132,132,30).point(lambda c:int(c*k));yy=y+int((1-k)*40);im.paste(ic,(72,yy),al)
    L=T();L.t(232,yy+66,'100 Mile Coach',fit('100 Mile Coach',84,92,820,720),CR,k);L.t(234,yy+118,sub,fit(sub,42,96,600,722),CR,k);L.onto(im)
def back(still,t):
    k=ease(seg(t,0,.38));z=1+.035*t/6;s=cv2.resize(cv2.GaussianBlur(cv2.resize(still,(W//6,H//6),interpolation=cv2.INTER_AREA),(0,0),9),(W,H),interpolation=cv2.INTER_CUBIC)
    v=cv2.addWeighted(still,1-k,(s*.42).astype(np.uint8),k,0);M=np.float32([[z,0,W/2*(1-z)],[0,z,H/2*(1-z)]]);return Image.fromarray(cv2.warpAffine(v,M,(W,H),borderMode=cv2.BORDER_REPLICATE))
SRC=lambda t,t0:15+int(max(0,t-t0)*30)      # the score starts counting at 0.5 s in the recording
def score(im,t,t0,y,h):
    """score counts up in a window that keeps the whole result in view: ring, number, sentence"""
    a=out((t-t0)/.4);k=h/525;panel(im,72,y+int((1-a)*60),936,h,SRC(t,t0+.1),310,498,k*(1+.02*seg(t,t0,t0+5)),a)
NOTE='Real app screen. Your score will be different.'
def A(still,t,D):
    im=back(still,t);score(im,t,.35,590,690);L=T();heads(L,t,.32,[('How far could you',112,0),('finish today?',134,1)],290);L.t(76,1512,NOTE,font(30,100,500),DM,seg(t,.8,1.2));L.onto(im);lockup(im,t,2.6);return np.array(im)
def tapmark(im,x,y,q):
    if 0<q<1.6:
        L=T();r=int(74-28*ease(q));L.d.ellipse([x-r,y-r,x+r,y+r],fill=(255,255,255,int(90*min(1,q))),outline=(255,255,255,int(230*min(1,q))),width=5);im.paste(L.im,(0,0),L.im)
def B(still,t,D):
    """the last setup question, two taps, then the score"""
    im=back(still,t);sw=3.;a=out((t-.35)/.4);cy=250+ease(seg(t,1.75,2.3))*880
    if t<sw: panel(im,72,590+int((1-a)*60),936,690,0,310,cy,1.5,a)
    else: score(im,t,sw-.35,590,690)
    if t<1.75: tapmark(im,540,935+int((345-250)*1.5),(t-1.2)/.35)
    elif t<sw: tapmark(im,540,935+int((1230-cy)*1.5),(t-2.45)/.35)
    L=T();heads(L,t,.32,[('Your first run:',112,0),('today or tomorrow?',134,1)],290,sw)
    if t>=sw: heads(L,t,sw,[('Then see how',112,0),('ready you are',134,1)],290)
    L.t(76,1512,'Real app screens. '+NOTE[17:],font(30,100,500),DM,seg(t,.8,1.2));L.onto(im);lockup(im,t,2.6);return np.array(im)
def C(still,t,D):
    """the race's number next to the runner's own"""
    im=back(still,t);L=T()
    L.up(t,.32,72,292,D['race'],font(50,100,700),CR);f=fit(D['num'],160);L.up(t,.4,72,430,D['num'],f,OR);L.up(t,.5,74,496,D['unit'],font(50,100,700),CR)
    L.up(t,1.3,72,636,'And you?',font(112,84,850),CR);L.onto(im);score(im,t,1.4,676,610)
    L=T();L.t(76,1512,NOTE,font(30,100,500),DM,seg(t,1.6,2.));L.onto(im);lockup(im,t,2.9);return np.array(im)
