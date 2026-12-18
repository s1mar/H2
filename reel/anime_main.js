// Composites the studio's anime stills into the Reel: smooth camera, no shake, no pixelation.
function hud(t){
  const mins = 17*60 + 12 + (t / DURATION) * (6*60 + 36);
  const hh = String(Math.floor(mins/60)).padStart(2,'0'), mm = String(Math.floor(mins%60)).padStart(2,'0');
  const x = 60, y = 170;
  g.save(); g.globalAlpha = clamp(t/1.2) * (1 - clamp((t - 9*BAR)/0.5));
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(x, y, 150, 100);
  g.strokeRect(x+22, y+26, 106, 40); g.beginPath(); g.arc(x+50, y+46, 10, 0, 7); g.arc(x+100, y+46, 10, 0, 7); g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 38px "DejaVu Sans Mono"'; g.textBaseline = 'top';
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8;
  g.fillText('▶ ON THE WAY HOME', x + 175, y + 4);
  g.font = 'bold 54px "DejaVu Sans Mono"'; g.fillText(hh + ':' + mm, x + 175, y + 48);
  g.restore();
}

// draw image to cover the frame, with zoom z and normalised pan (px, py in -1..1)
function cover(img, a, z = 1, px = 0, py = 0){
  if (!img || a <= 0) return;
  const s = Math.max(W / img.width, H / img.height) * z;
  const w = img.width * s, h = img.height * s;
  g.save(); g.globalAlpha = a;
  g.drawImage(img, (W - w)/2 + px*(w - W)/2, (H - h)/2 + py*(h - H)/2, w, h);
  g.restore();
}

// tinted sprite: lighting matched to the background
const tintCanvas = document.createElement('canvas'), tctx = tintCanvas.getContext('2d');
function sprite(img, x, y, h, tint, tintA, alpha = 1, flipRim = null, topFade = 0){
  if (!img) return;
  const s = h / img.height, w = img.width * s;
  tintCanvas.width = Math.ceil(w); tintCanvas.height = Math.ceil(h);
  tctx.clearRect(0,0,w,h); tctx.globalCompositeOperation = 'source-over'; tctx.drawImage(img, 0, 0, w, h);
  if (topFade > 0){ const fg = tctx.createLinearGradient(0,0,0,h*topFade); fg.addColorStop(0,'rgba(0,0,0,1)'); fg.addColorStop(1,'rgba(0,0,0,0)'); tctx.globalCompositeOperation = 'destination-out'; tctx.fillStyle = fg; tctx.fillRect(0,0,w,h*topFade); }
  if (tintA > 0){ tctx.globalCompositeOperation = 'source-atop'; tctx.globalAlpha = tintA; tctx.fillStyle = tint; tctx.fillRect(0,0,w,h); tctx.globalAlpha = 1; }
  g.save(); g.globalAlpha = alpha;
  if (flipRim){ g.shadowColor = flipRim; g.shadowBlur = 30; }
  g.drawImage(tintCanvas, x - w/2, y - h, w, h);
  g.restore();
}

const drops = Array.from({length: 380}, () => ({x: R()*W*1.4 - 200, y: R()*H, s: 2200 + R()*1600, l: 60 + R()*90, a: 0.2 + R()*0.45, w: 1.5 + R()*2}));
function rain(t, a, slant = 0.16){
  if (a <= 0) return;
  g.save(); g.lineCap = 'round';
  for (const d of drops){
    const y = (d.y + d.s * t) % (H + 200) - 100, x = d.x + y*slant;
    g.strokeStyle = `rgba(215,225,255,${d.a*a})`; g.lineWidth = d.w;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + d.l*slant, y + d.l); g.stroke();
  }
  g.restore();
}

function render(t){
  const beatPos = t / BEAT, beatFrac = beatPos % 1;
  const onBeat = Math.pow(1 - beatFrac, 4);
  const downbeat = (Math.floor(beatPos) % 4 === 0) ? onBeat : 0;
  const night = smooth((t - 12) / 10);
  const rainA = smooth((t - 12.5) / 4);
  g.setTransform(1,0,0,1,0,0);
  g.fillStyle = '#000'; g.fillRect(0,0,W,H);

  // ---- shot plan ----
  const closeA = smooth((t - (5*BAR - 0.4)) / 0.8) * (1 - smooth((t - (7*BAR - 0.4)) / 0.8));   // bars 5-6 close-up
  const fin    = smooth((t - (9*BAR - 0.4)) / 0.8);                                          // finale close-up
  const close  = Math.max(closeA, fin);

  // wide shot: backgrounds cross-fade sunset -> dusk -> night, slow pan for the walk
  const pan = -1 + 2 * clamp(t / DURATION);
  const wz = 1.04 + 0.03*smooth(t/DURATION);
  const kSun = 1, kDusk = smooth((t - 7) / 4), kNight = smooth((t - 13) / 4);
  if (close < 1){
    cover(IMG.bg_sunset, 1, wz, pan*0.8, 0.2);
    cover(IMG.bg_dusk, kDusk, wz, pan*0.8, 0.2);
    cover(IMG.bg_night_rain, kNight, wz, pan*0.8, 0.2);
    // walking character: one step per beat, a -> pass -> b -> pass
    const ph = Math.floor(beatPos * 2) % 4;
    const fr = [IMG.walk_a, IMG.walk_pass, IMG.walk_b, IMG.walk_pass][ph] || IMG.walk_a;
    const bob = Math.abs(Math.sin(beatPos * Math.PI)) * 10;
    const tint = night > 0.5 ? '#1a1030' : '#ff9a70';
    const tintA = night > 0.5 ? 0.35*night : 0.12*(1 - night);
    const sh = H*0.74, feet = H*0.92;                    // walk frames: feet sit at y=1133 of 1216
    sprite(fr, W*0.46, feet + sh*(1216-1133)/1216 - bob, sh, tint, tintA, 1, night > 0.6 ? 'rgba(255,40,70,0.55)' : null);
    rain(t, rainA);
  }
  // close-up shots
  if (close > 0){
    g.save(); g.globalAlpha = close;
    const cz = 1.05 + 0.08*smooth((t - 5*BAR)/(2*BAR)) + 0.1*fin;
    g.save(); g.filter = 'blur(14px) brightness(0.8)'; cover(IMG.bg_night_rain, 1, cz*1.1, 0.3, 0); g.restore();
    g.save(); g.globalCompositeOperation = 'screen'; cover(IMG.bg_closeup_night, 0.55, cz, 0, 0); g.restore();
    const reveal = smooth((t - (9*BAR + BEAT*1.5)) / (BEAT*1.2));
    const faceH = H*0.56 * (1 + 0.06*fin + 0.04*smooth((t - 5*BAR)/(2*BAR)));
    sprite(IMG.face_mask, W*0.5, H*1.0, faceH, '#1a1030', 0.15, 1 - reveal, null, 0.22);
    sprite(IMG.face_nomask, W*0.5, H*1.0, faceH, '#1a1030', 0.15, reveal, null, 0.22);
    // mask falls away
    if (IMG.mask_alone && reveal > 0 && reveal < 1.2){
      const f = clamp((t - (9*BAR + BEAT*1.5)) / (BEAT*3));
      g.save(); g.globalAlpha = 1 - f; g.translate(W*0.5 + f*160, H*0.62 + f*f*1400); g.rotate(f*2.5);
      const mw = 420; g.drawImage(IMG.mask_alone, -mw/2, -mw*IMG.mask_alone.height/IMG.mask_alone.width/2, mw, mw*IMG.mask_alone.height/IMG.mask_alone.width);
      g.restore();
    }
    rain(t, 1, 0.1);
    g.restore();
  }
  // gentle beat pulse (no shake): soft red bloom at night
  g.fillStyle = `rgba(229,0,28,${0.07*downbeat*night})`; g.fillRect(0,0,W,H);
  const vg = g.createRadialGradient(W/2, H*0.55, H*0.3, W/2, H*0.55, H*0.85);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,`rgba(10,0,20,${0.3 + 0.3*night})`);
  g.fillStyle = vg; g.fillRect(0,0,W,H);

  if (t < BAR + 0.3){
    const a = clamp(t/0.6) * (1 - clamp((t - BAR + 0.4)/0.5));
    g.save(); g.globalAlpha = a; g.textAlign = 'center';
    g.fillStyle = 'rgba(20,10,40,0.5)'; g.fillRect(W/2-330, 300, 660, 200);
    g.font = 'bold 46px "DejaVu Sans Mono"'; g.fillStyle = '#fff';
    g.fillText('17:12  ·  AFTER SCHOOL', W/2, 370);
    g.fillStyle = RED; g.fillRect(W/2 - 200, 398, 400, 6);
    g.font = 'italic 40px "DejaVu Serif"'; g.fillStyle = '#fff';
    g.fillText('another day of pretending', W/2, 465);
    g.restore();
  }
  hud(t);
  lyric(t);
  slash(t);
  const lb = ease(clamp((t - 9*BAR)/0.4)) * 150;
  g.fillStyle = '#000'; g.fillRect(0,0,W,lb); g.fillRect(0,H-lb,W,lb);
  const fo = clamp((t - (DURATION - 1.0)) / 1.0);
  if (fo > 0){ g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0,0,W,H); }
}

// ---- asset loading ----
const NAMES = ['bg_sunset','bg_dusk','bg_night_rain','bg_closeup_night','walk_a','walk_b','walk_pass','face_mask','face_nomask','mask_alone'];
const IMG = {};
window.ready = Promise.all(NAMES.map(n => new Promise(res => {
  const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = () => res(); im.src = 'art/' + n + '.png';
})));
window.render = render; window.DURATION = DURATION;
if (!location.search.includes('capture')) window.ready.then(() => {
  const st = performance.now();
  (function loop(){ render(((performance.now()-st)/1000) % DURATION); requestAnimationFrame(loop); })();
});
