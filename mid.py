# Name line in the middle of a Reel: python3 mid.py in.mp4 out.mp4 [start] [length]. Sound is copied, the file stays the same length.
import subprocess,sys
from PIL import Image,ImageDraw,ImageFont,ImageFilter
K='/tmp/nd-2040-e/k/' # reels/kit3d has the same icon and font
def font(sz,w):
    f=ImageFont.truetype(K+'fonts/Archivo.ttf',sz)
    try:
        ax=f.get_variation_axes(); f.set_variation_by_axes([w if b'eight' in (a.get('name') or b'') else a['default'] for a in ax])
    except OSError: pass
    return f
def chip(p):
    W,H=800,150; im=Image.new('RGBA',(W+40,H+40),(0,0,0,0))
    sh=Image.new('RGBA',im.size,(0,0,0,0)); ImageDraw.Draw(sh).rounded_rectangle((20,26,20+W,26+H),30,fill=(0,0,0,120)); im=sh.filter(ImageFilter.GaussianBlur(9))
    d=ImageDraw.Draw(im); d.rounded_rectangle((20,20,20+W,20+H),30,fill=(16,20,14,225))
    ic=Image.open(K+'app/icon.png').convert('RGBA').resize((106,106),Image.LANCZOS); m=Image.new('L',(106,106),0); ImageDraw.Draw(m).rounded_rectangle((0,0,105,105),24,fill=255); im.paste(ic,(42,42),m)
    d.text((172,40),'How far could you finish today?',font=font(38,700),fill='white')
    d.text((172,97),'100 Mile Coach',font=font(36,800),fill=(163,214,60)); x=172+d.textlength('100 Mile Coach',font=font(36,800))
    d.text((x+12,101),'on the App Store',font=font(31,600),fill=(235,235,235)); im.save(p); return im.size
if __name__=='__main__':
    a,b=sys.argv[1:3]; s=float(sys.argv[3]) if len(sys.argv)>3 else 4.0; L=float(sys.argv[4]) if len(sys.argv)>4 else 5.0
    c=b+'.png'; chip(c)
    fc=f"[1:v]format=rgba,fade=in:st={s}:d=0.3:alpha=1,fade=out:st={s+L-0.3}:d=0.3:alpha=1[c];[0:v][c]overlay=x=34:y='1205+30*max(0,1-(t-{s})/0.3)':enable='between(t,{s},{s+L})':eof_action=pass[v]"
    subprocess.run(['ffmpeg','-v','error','-y','-i',a,'-loop','1','-framerate','30','-t',str(s+L+0.1),'-i',c,'-filter_complex',fc,'-map','[v]','-map','0:a','-c:v','libx264','-preset','medium','-crf','18','-maxrate','10M','-bufsize','20M','-pix_fmt','yuv420p','-r','30','-c:a','copy','-map_metadata','0','-movflags','+faststart',b],check=True)
