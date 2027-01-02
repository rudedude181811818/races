# facts per film from the sources again, for the sheets and the sound check
import sys,json,glob,os;sys.path.insert(0,'tool');import new_ending as N
from concurrent.futures import ProcessPoolExecutor
def d(f): q=N.detect(f);q['new']='new/'+os.path.basename(f)[:-4]+'-r106.mp4';return q
if __name__=='__main__':
    fs=[f for f in sys.argv[2:]]
    with ProcessPoolExecutor(3) as e: open(sys.argv[1],'w').write(''.join(json.dumps(q)+'\n' for q in e.map(d,fs)))
