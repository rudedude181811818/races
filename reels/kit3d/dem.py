# elevation mosaic from AWS terrain tiles: python3 dem.py
import math,io,os,time,numpy as np,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
import json
RACE=json.load(open('race.json'))   # every script runs inside a race folder that holds race.json
Z=RACE.get('zoom',14); N,S,W,E=RACE['bounds']
def xy(lat,lon,z=Z):
    n=256*2**z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
X0,Y0=map(int,xy(N,W)); X1,Y1=map(int,xy(S,E))
MPP=156543.034*math.cos(math.radians((N+S)/2))/2**Z
def tile(j):
    x,y=j;p=f'tiles/{Z}_{x}_{y}.png'
    for i in range(6):   # a dropped download is asked for again; a file is only kept when it is whole
        if os.path.exists(p): break
        try:
            os.makedirs('tiles',exist_ok=True); b=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',timeout=40).read(); Image.open(io.BytesIO(b)).load(); open(p+'.part','wb').write(b); os.replace(p+'.part',p)
        except Exception:
            if i==5: raise
            time.sleep(2**i)
    a=np.array(Image.open(p).convert('RGB')).astype(np.float32); return x,y,a[...,0]*256+a[...,1]+a[...,2]/256-32768
if __name__=='__main__':
    tx=range(X0//256,X1//256+1);ty=range(Y0//256,Y1//256+1)
    M=np.zeros((len(ty)*256,len(tx)*256),np.float32)
    with ThreadPoolExecutor(24) as ex:
        for x,y,a in ex.map(tile,[(x,y) for x in tx for y in ty]): r,c=(y-ty[0])*256,(x-tx[0])*256; M[r:r+256,c:c+256]=a
    h=M[Y0-ty[0]*256:Y1-ty[0]*256,X0-tx[0]*256:X1-tx[0]*256]; np.save('h.npy',h); print(h.shape,h.min(),h.max(),MPP)
