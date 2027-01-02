# compare old/new sound: identical before the cut? level steps around the cut?
import subprocess,numpy as np,sys,json,re
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32).reshape(-1,2)
db=lambda x:20*np.log10(np.sqrt((x.astype(float)**2).mean())+1e-9)
for l in open(sys.argv[1]):
    if not l.startswith('{'): continue
    q=json.loads(l);a,b=pcm(q['file']),pcm(q['new']);c=round(q['cut']/30*48000);m=min(len(a),len(b));d=a[:m]-b[:m]
    w=4800;tr=lambda x:[round(db(x[c+k*w:c+(k+1)*w])) for k in range(-4,6)]
    print(q['file'][4:40],q['style'],'len',len(a)-len(b),'diff before cut dB',round(db(d[:c-2400])),'(film',round(db(a[:c])),') around cut old',tr(a),'new',tr(b),'jump',round(float(np.abs(np.diff(b[c-200:c+4800],axis=0)).max()),3))
