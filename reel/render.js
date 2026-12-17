const { chromium } = require('playwright');
const { spawn } = require('child_process');
(async () => {
  const [,, out, fpsArg, only] = process.argv;
  const fps = +fpsArg || 30;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 960 } });
  await p.goto('file://' + __dirname + '/scene.html?capture');
  const dur = await p.evaluate(() => DURATION);
  if (only) { // stills for checking
    for (const t of only.split(',')) {
      await p.evaluate(t => render(+t), t);
      const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.85));
      require('fs').writeFileSync(`${out}_${t}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    }
    return b.close();
  }
  const ff = spawn('ffmpeg', ['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-i','-',
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-preset','medium', out], { stdio: ['pipe','inherit','inherit'] });
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    const d = await p.evaluate(t => { render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.92); }, i / fps);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
  console.log('frames', n, 'dur', dur);
})();
