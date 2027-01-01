import math,io,numpy as np,urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
N,S,W,E,Z=38.02,37.72,-107.80,-107.42,13   # San Juan Mountains, Colorado
def xy(lat,lon):
    n=2**Z; return (lon+180)/360*n,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n
x0,y0=map(int,xy(N,W));x1,y1=map(int,xy(S,E))
def t(j):
    for k in range(4):
        try: b=urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{j[0]}/{j[1]}.png',timeout=40).read();break
        except Exception: pass
    a=np.array(Image.open(io.BytesIO(b)).convert('RGB')).astype(np.float32)
    return j,a[...,0]*256+a[...,1]+a[...,2]/256-32768
M=np.zeros(((y1-y0+1)*256,(x1-x0+1)*256),np.float32)
with ThreadPoolExecutor(12) as ex:
    for (x,y),a in ex.map(t,[(x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): M[(y-y0)*256:(y-y0+1)*256,(x-x0)*256:(x-x0+1)*256]=a
np.save('h.npy',M);print(M.shape,M.min(),M.max())
