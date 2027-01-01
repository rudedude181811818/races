"""One-time: how does every waiting film end? 3 frames of the last seconds + the words heard at the end."""
import json, subprocess, sys, urllib.request, os
import cv2, numpy as np
from faster_whisper import WhisperModel
BASE="https://qgwbrwqyeyvrilwemtvy.supabase.co/storage/v1/object/public/social-100mc/clips/"
k=int(sys.argv[1]); films=[l.strip() for l in open("reels/bot/films.txt") if l.strip()][k::10]
ear=WhisperModel("small.en",compute_type="int8"); os.makedirs("tail-out",exist_ok=True); rep={}; rows=[]; SAVE={l.strip() for l in open("reels/bot/save.txt")}
for n in films:
    try:
        urllib.request.urlretrieve(BASE+n,"a.mp4"); c=cv2.VideoCapture("a.mp4"); fps=c.get(5); N=int(c.get(7)); cells=[]
        want=[N-1-int(fps*s) for s in (5.5,3,.3)]
        i=0
        while True:
            if not c.grab(): break
            if i==N-4 and n in SAVE: cv2.imwrite(f"tail-out/{n[:-4]}-last.png",c.retrieve()[1])
            if i in want: cells.append(cv2.resize(c.retrieve()[1],(300,533),interpolation=cv2.INTER_AREA))
            i+=1
        while len(cells)<3: cells.append(np.zeros((533,300,3),np.uint8))
        im=np.hstack([cv2.resize(x,(300,533)) for x in cells[:3]]); cv2.putText(im,n[:-4][:60],(6,526),cv2.FONT_HERSHEY_SIMPLEX,.5,(0,255,255),1); rows.append(im)
        D=N/fps; raw=subprocess.run(["ffmpeg","-v","error","-ss",str(max(0,D-10)),"-i","a.mp4","-vn","-ac","1","-ar","16000","-f","f32le","-"],capture_output=True).stdout
        rep[n]={"D":round(D,2),"heard":[[round(D-10+s.start,1),s.text] for s in ear.transcribe(np.frombuffer(raw,np.float32).copy())[0]]}
    except Exception as x: rep[n]={"problem":str(x)[:200]}
json.dump(rep,open(f"tail-out/{k}.json","w"),indent=0)
for j in range(0,len(rows),6):
    r=rows[j:j+6]
    while len(r)%2: r.append(np.zeros_like(r[0]))
    cv2.imwrite(f"tail-out/{k}-{j//6}.jpg",np.vstack([np.hstack(r[q:q+2]) for q in range(0,len(r),2)]),[1,82])
