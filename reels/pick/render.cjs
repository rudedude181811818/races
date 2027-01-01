// node render.cjs still|video [name]     (first: dem.py, terr.py all, prep.py, sound.py)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs');
(async () => {
  const [, , mode, name = 'film'] = process.argv, F = JSON.parse(fs.readFileSync('film.json')), LEN = F.length;
  const b = await chromium.launch({ args: ['--allow-file-access-from-files', '--disable-web-security'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + process.cwd() + '/film.html'); await p.evaluate(() => init());
  const shot = t => p.evaluate(t => { render(t); return c.toDataURL('image/jpeg', .93); }, t).then(u => Buffer.from(u.split(',')[1], 'base64'));
  if (mode === 'still') { let i = 0; for (const t of F.stills || [0, 3.0, 4.5, 7.2, 13, 16.5, 18.6, 19.6, 20.8, 22, 25.2, 28]) fs.writeFileSync(`s${String(i++).padStart(2, '0')}.jpg`, await shot(t)); }
  else {
    const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-i', 'a.wav', '-vf', 'scale=in_range=full:out_range=tv',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', name + '.mp4'], { stdio: ['pipe', 1, 2] });
    const done = new Promise((ok, no) => f.on('close', k => k ? no(new Error('ffmpeg ' + k)) : ok()));
    for (let i = 0; i < Math.round(LEN * 30); i++) if (!f.stdin.write(await shot(i / 30))) await new Promise(r => f.stdin.once('drain', r));
    f.stdin.end(); await done;
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
