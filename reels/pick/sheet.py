import cv2,numpy as np,glob
f=[cv2.resize(cv2.imread(x),None,fx=.45,fy=.45,interpolation=cv2.INTER_AREA) for x in sorted(glob.glob('s[0-9][0-9].jpg'))]
for k in range(0,len(f),4): cv2.imwrite(f'sheet{k//4}.jpg',np.hstack(f[k:k+4]))
