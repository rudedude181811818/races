// node render.cjs still|video <film in films.json>     (needs playwright and ffmpeg; run python3 sound.py once first)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), LEN = 19.2;
(async () => {
  const [, , mode, name = 'zero'] = process.argv, film = JSON.parse(fs.readFileSync('films.json'))[name];
  if (!film) throw new Error('no film ' + name);
  const b = await chromium.launch({ args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + process.cwd() + `/${film.page || 'film'}.html`);
  await p.evaluate(async f => { await init(f); await document.fonts.load('20px BC'); await document.fonts.load('20px SS'); }, film);
  const shot = t => p.evaluate(t => { render(t); return c.toDataURL('image/jpeg', .93); }, t).then(u => Buffer.from(u.split(',')[1], 'base64'));
  if (mode === 'still') { let i = 0; for (const t of [0, 1.5, 4.6, 7.4, 9.9, 12.6, 14.6, 18]) fs.writeFileSync(`${name}-s${i++}.jpg`, await shot(t)); }
  else {
    const f = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', '30', '-i', '-', '-i', 'a.wav', '-vf', 'scale=in_range=full:out_range=tv',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '11', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', name + '.mp4'], { stdio: ['pipe', 1, 2] });
    const done = new Promise((ok, no) => f.on('close', k => k ? no(new Error('ffmpeg ' + k)) : ok()));
    for (let i = 0; i < Math.round(LEN * 30); i++) if (!f.stdin.write(await shot(i / 30))) await new Promise(r => f.stdin.once('drain', r));
    f.stdin.end(); await done;
  }
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
