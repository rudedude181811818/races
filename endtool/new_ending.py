#!/usr/bin/env python3
"""Give a finished 100 Mile Coach Reel a new ending made from the real 1.0.6 score screen. Same length, same sound level, same look.
  new_ending.py detect a.mp4 ...            which ending, where it starts, how well the OLD ending could be rebuilt (error in grey levels)
  new_ending.py still  a.mp4 ... -o dir     six pictures of the new ending next to the old ones, no encoding
  new_ending.py make   a.mp4 ... -o dir     one encode per film -> dir/<name>-r106.mp4
Five endings exist: K phone with search bar (its words are true: only the phone's screen changes, sound is copied bit for bit),
C the race's number next to the runner's (sound copied), A / S 'How far could you finish today?', Q the same on the map-line background
(A, S, Q get new words on screen and a new voice line; everything before the cut stays). An unknown ending stops with an error."""
import sys,os,re,json,subprocess,shutil,tempfile,numpy as np,cv2,soundfile as sf
from concurrent.futures import ProcessPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__));P='/tmp/db-2700-a/';sys.path.insert(0,HERE)
import endlib as E
from scipy.signal import butter,sosfilt
from PIL import Image
cv2.setNumThreads(1);W,H,SR=1080,1920,48000;TTS=os.environ.get('KOKORO','/tmp/nd-1810-a/tts')
CAP=cv2.cvtColor(cv2.imread(P+'cap/score.png'),cv2.COLOR_BGR2RGB)          # the untouched 1.0.6 capture, 1320 x 2868
SCREEN=cv2.resize(CAP,(620,1348),interpolation=cv2.INTER_AREA)
MASK=np.array(E.rr(620,1348,80),np.float32)/255;PX,PY=230,732              # where the kit's phone shows its screen
FIT={'plain':np.float32([[1,0,0],[0,1,0]]),'crop':np.float32([[W/1036,0,-22*W/1036],[0,H/1842,-45*H/1842]])}  # 3d2 films were trimmed at the edges
NEW={'A':'How ready are you? Answer a few questions and see your score. One Hundred Mile Coach, on iPhone.','S':'How ready are you? Get your free score in One Hundred Mile Coach, on iPhone.','Q':'How ready are you? See your score. One Hundred Mile Coach, on iPhone.'}
OLD={k:v.replace('How ready are you?','How far could you finish today?') for k,v in NEW.items()}
LEN={'A':220,'C':198,'Q':196}                                              # frames, from the scripts that made them
SUB={'A':'Search it on the App Store. iPhone only.','S':'Free score. Search the App Store. iPhone.','C':'Search it on the App Store. iPhone only.'}
COULD={'run-rabbit':'rrr','speedgoat':'goat','handies':'hard','grindstone':'grind','wasatch-last':'was'}
_K=None
def say(s,sp,pre):
    global _K
    if _K is None:
        from kokoro_onnx import Kokoro
        _K=Kokoro(TTS+'/kokoro-v1.0.onnx',TTS+'/voices-v1.0.bin')
    a,_=_K.create(s,voice='am_michael',speed=sp,lang='en-us');nz=np.where(np.abs(a)>.01)[0];a=a[max(0,nz[0]-pre):nz[-1]+1500];return np.interp(np.arange(0,len(a)/24000,1/SR),np.arange(len(a))/24000,a)
def info(f):
    j=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,nb_frames,color_space','-of','json',f]));v=[s for s in j['streams'] if s['codec_type']=='video'][0];return int(v['nb_frames']),v.get('color_space','')
_S={}
def start(f):
    """second at which the picture starts (some films start two frames after their sound)"""
    if f not in _S: _S[f]=float(subprocess.check_output(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=start_time','-of','csv=p=0',f]).decode().strip().strip(','))
    return _S[f]
def frames(f,a,b):
    """frames a..b-1 as RGB, exact numbers"""
    z=start(f)*30;p=subprocess.run(['ffmpeg','-v','error','-ss',f'{max(0,(a+z)/30-2):.4f}','-copyts','-i',f,'-vf',f"select='between(t,{(a+z-.5)/30:.5f},{(b+z-.5)/30:.5f})'",'-fps_mode','passthrough','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    r=np.frombuffer(p,np.uint8).reshape(-1,H,W,3)
    if len(r)==b-a-1: r=np.concatenate([r,r[-1:]])                            # one film skips a time stamp before its last picture
    assert len(r)==b-a,(len(r),b-a);return r
def pyat(t,a): return int(H+40+(716-H-40)*E.out(E.seg(t,a,a+.75)))+16
def lay(img,scr,t,a,fit,q=1):
    """put the picture of a screen exactly where the kit's phone shows it at time t. q=4: quarter size, for searching"""
    M=FIT[fit]@np.float32([[1,0,PX],[0,1,pyat(t,a)],[0,0,1]]);s=np.float32([[1/q,0,.5/q-.5],[0,1/q,.5/q-.5]]);M=s@np.vstack([M,[0,0,1]]).astype(np.float32)
    fl=cv2.INTER_AREA if q>1 else cv2.INTER_LINEAR;c=cv2.warpAffine(scr,M,(W//q,H//q),flags=fl,borderMode=cv2.BORDER_REPLICATE);m=cv2.warpAffine(MASK,M,(W//q,H//q),flags=fl)[...,None]
    return (img*(1-m)+c*m+.5).astype(np.uint8) if img is not None else (c,m)
def fitK(f,n):
    lo=max(0,n-215);F=[cv2.resize(x,(W//4,H//4),interpolation=cv2.INTER_AREA).astype(np.float32) for x in frames(f,lo,n)]
    def err(a,fit,ks):
        s=c=0
        for t in ks:
            i=round((a+t)*30)-lo
            if not 0<=i<len(F): return 99
            tt=(i+lo)/30;o,m=lay(None,E.FR[min(149,max(0,int((tt-a+.10)*30)))],tt,a,fit,4);s+=(np.abs(F[i]-o)*m).sum();c+=m.sum()*3
        return s/max(c,1)
    best=min((err(a,fit,(.35,1.3)),a,fit) for fit in FIT for a in np.arange(max(.1,n/30-6.6),n/30-4.6,1/30));fit=best[2]
    best=min((err(a,fit,(.17,.27,.4,.54,.8,1.2,1.7,2.4)),a) for a in np.arange(best[1]-.07,best[1]+.07,.005));return best[0],best[1],fit
def back(still,t): return E.back(still,t)
def oldend(k,still,t,sp=4.943):
    if k=='Q': return Q(still,t,0,True)
    E.lockup.__defaults__=(1322,SUB[k])
    if k=='C': return E.C(still,t,dict(race='Leadville 100, Hope Pass',num='12,526 ft',unit='high, and you cross it twice'))
    return E.A(still,t,0)
def shot(y,w,h):
    """the camera on the capture: first the ring and the number, then the whole result. The capture itself is never changed"""
    def cam(t):
        k=E.ease(E.seg(t,1.15,2.0));full=h/1190;near=h/752;s=(near+(full-near)*k)*(1+.02*E.seg(t,2.,7.));return s,884+(1100-884)*k
    return cam
def panel(im,t,t0,y,h):
    a=E.out((t-t0)/.4);s,cy=shot(y,936,h)(t-t0);fr=E.FR;old=E.panel.__globals__['FR'];E.panel.__globals__['FR']=[CAP]
    try: E.panel(im,72,y+int((1-a)*60),936,h,0,660,cy,s,a)
    finally: E.panel.__globals__['FR']=old
def newend(k,still,t,sp):
    if k=='Q': return Q(still,t,sp,False)
    im=back(still,t);L=E.T()
    if k=='C':
        L.up(t,.32,72,292,'Leadville 100, Hope Pass',E.font(50,100,700));L.up(t,.4,72,430,'12,526 ft',E.fit('12,526 ft',160),E.OR);L.up(t,.5,74,496,'high, and you cross it twice',E.font(50,100,700));L.up(t,1.3,72,636,'And you?',E.font(112,84,850));L.onto(im);panel(im,t,1.4,676,610);n0=1.6;l0=2.9
    else: panel(im,t,.35,590,690);E.heads(L,t,.32,[('How ready',124,0),('are you?',146,1)],272);L.onto(im);n0=.8;l0=2.6
    L=E.T();L.t(76,1512,E.NOTE,E.font(30,100,500),E.DM,E.seg(t,n0,n0+.4));L.onto(im);E.lockup.__defaults__=(1322,SUB[k]);E.lockup(im,t,l0);return np.array(im)
_F3=None
def Q(st,u,sp,old):
    """st = (last picture before the cut, second of the cut)"""
    global _F3
    if _F3 is None:
        import film3;_F3=film3
    F=_F3;last,cs=st;im=F.back('D',cs+u)
    if old: F.END['lines']=[['How far could you',112],['finish today?',150,1]];F.endcard(im,u,4.943)
    else:
        F.END['lines']=[['How ready',130],['are you?',170,1]];wa=cv2.warpAffine;h=680;c=u-.12;v=u-.1-sp*.4;s,cy=shot(0,936,h)(c);s*=1+(.035*np.exp(-5*v) if v>0 else 0)
        def cam(f,M,*a,**k): return wa(CAP,np.float32([[s,0,468-660*s],[0,s,h/2-cy*s]]),(936,h),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
        cv2.warpAffine=cam
        try: F.endcard(im,u,sp)
        finally: cv2.warpAffine=wa
    if u<.23:                                                              # the same whip from the film into the ending
        d=int(1080*(1-F.out((u+.03)/.26)))
        if d>2: z=np.empty_like(im);z[:,:d]=last[:,1080-d:];z[:,d:]=im[:,:1080-d];im=cv2.blur(z,(max(1,d//7),1))
    return im
def lufs(x):
    f=tempfile.mktemp('.wav');sf.write(f,x.astype(np.float32),SR,subtype='FLOAT');s=subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;os.remove(f);return float(re.findall(r'I:\s+(-?[\d.]+) LUFS',s)[-1])
def detect(f):
    """style, first frame of the ending, exact second, error of the rebuilt old ending"""
    n,cs=info(f);name=os.path.basename(f);C=[]
    if any(x in name for x in COULD): a=n/30;C=[('S',int(a*30)-201-d) for d in range(-2,3)]
    elif cs=='bt709': C=[('Q',n-LEN['Q'])]
    else: C=[('A',n-LEN['A']),('C',n-LEN['C'])]
    best=(99,)
    if C[0][0]=='A':
        e,a,fit=fitK(f,n)
        if e<4: return dict(file=f,n=n,err=round(float(e),2),style='K',cut=int(np.floor(a*30)),a=round(float(a),3),fit=fit)
    T=[1.0,1.6,2.2,4.5]
    for k,cut in C:
        still=frames(f,cut-2,cut)[-1];e=[]
        for t in T:
            g=frames(f,cut+round(t*30),cut+round(t*30)+1)[0].astype(np.float32);o=oldend(k,(still,cut/30) if k=='Q' else still,round(t*30)/30).astype(np.float32);e.append(np.abs(g-o)[600:1270,90:990].mean())
        best=min(best,(max(e),k,cut,cut/30,''))
    if best[0]>6: raise SystemExit(f'{name}: unknown ending, best guess {best}')
    return dict(file=f,n=n,err=round(float(best[0]),2),style=best[1],cut=int(best[2]),a=round(float(best[3]),3),fit=best[4])
def proc(vx,fx):
    """voice and effects through the same chain as the films"""
    d=tempfile.mkdtemp();sf.write(d+'/v.wav',vx.astype(np.float32),SR);sf.write(d+'/f.wav',np.asarray(fx,np.float32),SR)
    subprocess.run(['ffmpeg','-y','-v','error','-i',d+'/v.wav','-i',d+'/f.wav','-filter_complex','[0]highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:makeup=3,aformat=channel_layouts=stereo[v];[1]aformat=channel_layouts=stereo[f];[v][f]amix=inputs=2:duration=first:normalize=0,aresample=48000','-c:a','pcm_f32le',d+'/o.wav'],check=True)
    o=sf.read(d+'/o.wav',dtype='float32')[0];shutil.rmtree(d);return o
def whoosh(r,d,m0=(200,700,500,1600,1200,3500)):
    m=int(d*SR);u=np.linspace(0,1,m);w=r.normal(0,1,m);o=np.zeros(m)
    for k,(lo,hi) in enumerate(((200,700),(500,1600),(1200,3500))): o+=sosfilt(butter(2,[lo,hi],'band',fs=SR,output='sos'),w)*np.exp(-((u-.45-.12*k)/.17)**2)
    return o/np.abs(o).max()
def add(x,t,s,g):
    i=int(max(0,t)*SR);e=min(len(x),i+len(s));x[i:e]+=s[:e-i]*g
def sound(q):
    """whole new sound track: the old one up to the cut, then the same kind of ending with the new line at the old ending's loudness"""
    f,k,cut,n=q['file'],q['style'],q['cut'],q['n'];old=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy();old=old[round(start(f)*SR):];c0=round(cut/30*SR);D=(n-cut)/30
    v=say(NEW[k],1.1 if k=='Q' else 1.13,500 if k=='S' else 300);sp=len(v)/SR;L=0.
    if k=='A':
        r=np.random.default_rng(1);N=round(D*SR);vx=np.zeros(N);add(vx,.2,v,1);fx=np.zeros(N);add(fx,0,whoosh(r,.9),.10);add(fx,2.45,whoosh(r,.6),.06);t=np.arange(N)/SR;w=r.normal(0,1,N+SR);w=sosfilt(butter(2,[90,420],'band',fs=SR,output='sos'),w)[SR:];fx+=w/np.abs(w).max()*.12*np.minimum(1,(D-t)/1.);new=proc(vx,fx)
    elif k=='Q':
        L=.4;N=round((D+L)*SR);vx=np.zeros(N);add(vx,L+.1,v,1);r=np.random.default_rng(3);fx=np.zeros(N);b=np.arange(int(1.2*SR))/SR;boom=np.sin(2*np.pi*(48*b+20*(1-np.exp(-b*9))/27))*np.exp(-b*4)*np.minimum(1,b*300)
        add(fx,L-.3,whoosh(r,.6),.12);add(fx,L,boom,.24);add(fx,L+.1+sp*.4,boom,.2);t=np.arange(N)/SR;w=sosfilt(butter(2,[90,420],'band',fs=SR,output='sos'),r.normal(0,1,N+SR))[SR:];fx+=w/np.abs(w).max()*.09*np.minimum(1,t/.4)*np.minimum(1,(D+L-t)/1.);new=proc(vx,fx)[int(L*SR):]
    else:                                                                  # S: rebuild the film's own effects track (same seed), so the wind goes on without a seam
        d=tempfile.mkdtemp();j=json.load(open(HERE+'/'+next(v for x,v in COULD.items() if x in f)+'.json'));json.dump(j,open(d+'/race.json','w'));open(d+'/dem.py','w').write("import json\nRACE=json.load(open('race.json'))\n");env={**os.environ,'KOKORO':TTS,'PYTHONPATH':d}
        for s in('s_voice.py','s_audio.py'): subprocess.run([sys.executable,HERE+'/'+s],cwd=d,env=env,check=True,capture_output=True)
        T=json.load(open(d+'/build/t.json'));a=T[str(len(T)-1)][0];q['a_audio']=a;z0=round(start(f)*SR);q['total_audio']=T[str(len(T)-1)][1];fx=sf.read(d+'/build/fx.wav')[0];vx=np.zeros(len(fx));add(vx,a+.1,v,1);new=proc(vx,fx);mine=sf.read(d+'/build/fx.wav')[0];shutil.rmtree(d);c0=round((a+.03)*SR);new=new[c0:];c0-=z0
    m=min(len(old)-c0,len(new));new=new[:m];new=new*10**((lufs(old[c0:c0+m])-lufs(new))/20);x=int(.05*SR);w=np.linspace(0,1,x)[:,None];o=old.copy();o[c0:]=0;o[c0:c0+m]=new;o[c0:c0+x]=old[c0:c0+x]*(1-w)+new[:x]*w
    pk=np.abs(o[c0:]).max();q['peak']=round(float(pk),3);q['voice_s']=round(sp,2)
    if pk>.82:                                                             # a soft limiter on the ending only, the film before the cut stays as it was
        f1,f2=tempfile.mktemp('.wav'),tempfile.mktemp('.wav');sf.write(f1,o[c0:],SR,subtype='FLOAT');subprocess.run(['ffmpeg','-y','-v','error','-i',f1,'-af','alimiter=limit=0.80:level=false:attack=3:release=60','-c:a','pcm_f32le',f2],check=True);z=sf.read(f2,dtype='float32')[0];o[c0:c0+len(z)]=z[:len(o)-c0];os.remove(f1);os.remove(f2)
    return o,sp
def pictures(q,ts=None):
    """the new ending, picture by picture (all, or only the frames in ts)"""
    f,k,cut,n=q['file'],q['style'],q['cut'],q['n']
    if k=='K':
        F=frames(f,cut,n)
        last=None
        for i in (ts if ts is not None else range(n-cut)):
            y=pyat((cut+i)/30,q['a'])
            if y!=last: c,m=lay(None,SCREEN,(cut+i)/30,q['a'],q['fit']);last=y;m16=(m*256+.5).astype(np.uint16)[...,None if m.ndim==2 else slice(None)];cm=c.astype(np.uint16)*m16;im16=256-m16
            yield ((F[i]*im16+cm+128)>>8).astype(np.uint8)
    else:
        still=frames(f,cut-1,cut)[0]
        for i in (ts if ts is not None else range(n-cut)): yield newend(k,(still,cut/30) if k=='Q' else still,i/30,q.get('sp',4.3))
def still(a):
    f,o=a;q=detect(f);m=q['n']-q['cut'];ts=[2,8,14,24,40,58,85,m-2];new=list(pictures(q,ts));old=[frames(f,q['cut']+i,q['cut']+i+1)[0] for i in ts];r=lambda L:np.hstack([cv2.resize(x,(216,384),interpolation=cv2.INTER_AREA) for x in L]);cv2.imwrite(f"{o}/{os.path.basename(f)[:-4]}.jpg",np.hstack([r(old),r(new)])[...,::-1]);return q
def make(a):
    try: return make_(a)
    except BaseException as x: return dict(file=a[0],FAILED=repr(x)[:300])
def make_(a):
    f,o=a;q=detect(f);k=q['style'];dst=f"{o}/{os.path.basename(f)[:-4]}-r106.mp4";wav=None;_,cs=info(f)
    if k in OLD: x,q['sp']=sound(q);wav=tempfile.mktemp('.wav');sf.write(wav,x,SR,subtype='FLOAT')
    tag=['-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv'] if cs=='bt709' else [];conv=',scale=out_color_matrix=bt709:out_range=tv' if tag else ''
    cmd=['ffmpeg','-y','-v','error','-i',f,'-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r','30','-i','-']+(['-i',wav] if wav else [])+['-filter_complex',f"[0:v]trim=end_frame={q['cut']},setpts=PTS-STARTPTS,setsar=1,format=yuv420p[a];[1:v]setsar=1{conv},format=yuv420p[b];[a][b]concat=n=2:v=1[v]",'-map','[v]','-map','2:a' if wav else '0:a']+(['-c:a','aac','-b:a','192k'] if wav else ['-c:a','copy'])+['-c:v','libx264','-threads','2','-preset','faster','-crf','18','-maxrate','9M','-bufsize','18M',*tag,'-r','30','-movflags','+faststart',dst+'.part.mp4']
    p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    for x in pictures(q): p.stdin.write(x.tobytes())
    p.stdin.close();assert p.wait()==0,f;os.replace(dst+'.part.mp4',dst)
    if wav: os.remove(wav)
    assert info(dst)[0]==q['n'],(f,'length changed',info(dst)[0],q['n']);q['new']=dst;return q
if __name__=='__main__':
    m,*r=sys.argv[1:];o='.'
    if '-o' in r: i=r.index('-o');o=r[i+1];r=r[:i]+r[i+2:];os.makedirs(o,exist_ok=True)
    fn=dict(detect=detect,still=still,make=make)[m]
    with ProcessPoolExecutor(int(os.environ.get('JOBS','3'))) as e:
        for q in e.map(fn,r if m=='detect' else [(f,o) for f in r]): print(json.dumps(q),flush=True)
