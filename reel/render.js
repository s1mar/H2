const { chromium } = require('playwright');
const { spawn } = require('child_process');
const http = require('http'), fs = require('fs'), path = require('path');
// serve this folder over http so the canvas can read the art without tainting
const server = http.createServer((q, r) => { const f = path.join(__dirname, decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.end(d); }); });
(async () => {
  const [,, out, fpsArg, only, pageArg] = process.argv;
  const fps = +fpsArg || 30;
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 540, height: 960 } });
  await new Promise(r => server.listen(0, r));
  await p.goto('http://127.0.0.1:' + server.address().port + '/' + (pageArg || 'scene.html') + '?capture');
  await p.evaluate(() => window.ready);
  const dur = await p.evaluate(() => DURATION);
  if (only) { // stills for checking
    for (const t of only.split(',')) {
      await p.evaluate(t => render(+t), t);
      const d = await p.evaluate(() => document.getElementById('c').toDataURL('image/jpeg', 0.85));
      require('fs').writeFileSync(`${out}_${t}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    }
    server.close(); return b.close();
  }
  const ff = spawn('ffmpeg', ['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-i','-',
    '-c:v','libx264','-pix_fmt','yuv420p','-crf','19','-preset','medium', out], { stdio: ['pipe','inherit','inherit'] });
  const n = Math.round(dur * fps);
  for (let i = 0; i < n; i++) {
    const d = await p.evaluate(t => { render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.92); }, i / fps);
    if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close(); server.close();
  console.log('frames', n, 'dur', dur);
})();
