# film.json -> data.js (the clock for every frame, smooth between the marks) and the sums, printed so a person can check them
import json,numpy as np
from scipy.interpolate import PchipInterpolator
F=json.load(open('film.json'))
t,m=np.array(F['clock'],float).T; n=int(F['length']*30)+2
F['clockf']=[round(float(x),2) for x in PchipInterpolator(t,m)(np.minimum(np.arange(n)/30,t[-1]))]
def miles(r,x):
    a=0
    for to,p in F['runners'][r]:
        if x<=(to-a)*p: return a+x/p
        x-=(to-a)*p; a=to
    return F['miles']
for r in F['runners']:
    tot=0;a=0
    for to,p in F['runners'][r]: tot+=(to-a)*p;a=to
    print(r,'finishes after %d:%02d'%divmod(tot,60),'| at the cutoff: mile %.1f'%miles(r,F['cutoff_h']*60))
if F.get('solo'):
    for s in F['words']:
        k=F['clockf'][int((s['t']+1.3)*30)]; print('%5.1f s  hour %5.2f  mile %.1f  %s %s'%(s['t'],k/60,miles('YOU',k),s['a'],s['b']))
else:
    x=next(x/10 for x in range(6000,20000) if miles('B',x/10)>miles('A',x/10)); print('B passes A after %d:%02d, mile %.1f'%(*divmod(x,60),miles('B',x)))
    for s in F['words'][1:]:
        k=F['clockf'][int(s['t']*30)]; print('%5.1f s  hour %5.2f  A %.1f B %.1f C %.1f  %s'%(s['t'],k/60,miles('A',k),miles('B',k),miles('C',k),s['b']))
open('data.js','w').write('const F='+json.dumps(F)+';')
