"""repair.py: three small repairs after the big run (old faults of the films, seen in qc.py and on the sheets). Writes <name>-r106b.mp4"""
import sys,subprocess,numpy as np,cv2,soundfile as sf,os
sys.path.insert(0,'/tmp/db-2700-a/tool');import new_ending as N
def peak(f):
    import re;return float(re.findall(r'Peak:\s+(-?[\d.]+)',subprocess.run(['ffmpeg','-hide_banner','-i',f,'-af','ebur128=peak=true','-vn','-f','null','-'],capture_output=True,text=True).stderr)[-1])
def onset(src,dst,wavsrc=None):
    """the first word starts with a click that the sound encoder turns into a crackle: softer for its first half second only"""
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',wavsrc or src,'-ac','2','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2).copy()
    for lim in (.6,.5,.4,.3):
        y=x.copy();a,b=int(.28*48000),int(.40*48000);w=np.interp(np.arange(len(x)),[a-960,a,b,b+960],[0,1,1,0])[:,None].astype(np.float32);y=x*(1-w)+np.tanh(x/lim)*lim*w
        sf.write('fix/t.wav',y,48000,subtype='FLOAT');subprocess.run(['ffmpeg','-y','-v','error','-i',src,'-i','fix/t.wav','-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','192k','-movflags','+faststart',dst],check=True);p=peak(dst);print(dst,lim,p)
        if p<=-.7:return
onset('new/2027-01-09-hardrock-5-percent-3d2-r106.mp4','fix/2027-01-09-hardrock-5-percent-3d2-r106b.mp4')
onset('new/2027-01-05-wasatch-nobody-finished-3d2-r106.mp4','fix/2027-01-05-wasatch-nobody-finished-3d2-r106b.mp4','src/2027-01-05-wasatch-nobody-finished-3d2.mp4')
# buckles: 1.2 s without movement, then one single picture with a "Comment PLAN" line that nobody answers any more
f='src/2027-01-15-leadville-buckles-3d2.mp4';q=N.detect(f);c=q['cut'];o='fix/2027-01-15-leadville-buckles-3d2-r106b.mp4';a=432;F=N.frames(f,a,c+1);S=np.hstack([cv2.resize(x,(200,356)) for x in F[-6:]]);cv2.imwrite('fix/plan.jpg',S[...,::-1])
G=[]
for i in range(len(F)):
    k=1+.02*i/len(F);x=F[min(i,len(F)-2)];G.append(cv2.warpAffine(x,np.float32([[k,0,540*(1-k)],[0,k,960*(1-k)]]),(1080,1920),flags=cv2.INTER_LINEAR))
p=subprocess.Popen(['ffmpeg','-y','-v','error','-i',f,'-f','rawvideo','-pix_fmt','rgb24','-s','1080x1920','-r','30','-i','-','-filter_complex',f"[0:v]trim=end_frame={a},setpts=PTS-STARTPTS,setsar=1,format=yuv420p[a];[1:v]setsar=1,format=yuv420p[b];[a][b]concat=n=2:v=1[v]",'-map','[v]','-map','0:a','-c:a','copy','-c:v','libx264','-preset','faster','-crf','18','-maxrate','9M','-bufsize','18M','-r','30','-movflags','+faststart',o],stdin=subprocess.PIPE)
for x in G:p.stdin.write(x.tobytes())
for i,x in enumerate(N.pictures(q)):
    if i>0:p.stdin.write(x.tobytes())
p.stdin.close();assert p.wait()==0;print(N.info(o),q['n'],c)
S=np.hstack([cv2.resize(x,(200,356)) for x in N.frames(o,c-4,c+5)]);cv2.imwrite('fix/after.jpg',S[...,::-1])
