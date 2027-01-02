import sys,subprocess,glob,os,numpy as np,sherpa_onnx
from concurrent.futures import ProcessPoolExecutor
D='/tmp/db-2700-a/asr/sherpa-onnx-whisper-base.en/base.en-'
def one(a):
    f,sec=a;M=sherpa_onnx.OfflineRecognizer.from_whisper(encoder=D+'encoder.int8.onnx',decoder=D+'decoder.int8.onnx',tokens=D+'tokens.txt',num_threads=1)
    p=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ar','16000','-ac','1','-f','f32le','-'],capture_output=True).stdout,np.float32)
    s=M.create_stream();s.accept_waveform(16000,p[-int(sec*16000):]);M.decode_stream(s);return os.path.basename(f)[:-4]+' | '+s.result.text.strip()
if __name__=='__main__':
    with ProcessPoolExecutor(4) as e:
        for r in e.map(one,[(f,float(sys.argv[2])) for f in sorted(glob.glob(sys.argv[1]+'/*.mp4'))]):print(r,flush=True)
