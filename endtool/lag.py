import subprocess,numpy as np,glob,cv2
def A(f):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','48000','-f','f32le','-'],capture_output=True).stdout,np.float32)
for f in sorted(glob.glob('src/couldyou*.mp4')):
    n=f.replace('src/','new/').replace('.mp4','-r106.mp4');o,w=A(f),A(n);s=o[48000*4:48000*8];r=[(np.dot(s-0,w[48000*4+k:48000*8+k]),k) for k in range(-6000,6001,8)];k=max(r)[1];d=w[48000*4+k:48000*8+k]-s
    st=lambda x:subprocess.run(['ffprobe','-v','error','-show_entries','stream=codec_type,start_time,duration','-of','csv=p=0',x],capture_output=True,text=True).stdout.split()
    print(f,'lag',k,'rest dB',round(20*np.log10(d.std()/s.std())),st(f),st(n))
