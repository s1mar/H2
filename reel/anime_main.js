// Composites the studio's anime stills into the Reel.
// Lyrics come only from reel/lyrics.lrc, supplied by the owner (none are written here).

// ---------- helpers ----------
function cover(img, a, z = 1, px = 0, py = 0, filter = 'none'){
  if (!img || a <= 0) return;
  const s = Math.max(W / img.width, H / img.height) * z;
  const w = img.width * s, h = img.height * s;
  g.save(); g.globalAlpha = a; g.filter = filter;
  g.drawImage(img, (W - w)/2 + px*(w - W)/2, (H - h)/2 + py*(h - H)/2, w, h);
  g.restore();
}

// Render a sprite with scene lighting into an offscreen canvas.
const sc1 = document.createElement('canvas'), s1 = sc1.getContext('2d');
const sc2 = document.createElement('canvas'), s2 = sc2.getContext('2d');
function lit(img, w, h, o){
  for (const cv of [sc1, sc2]){ cv.width = Math.ceil(w); cv.height = Math.ceil(h); }
  s1.clearRect(0,0,w,h); s1.globalCompositeOperation = 'source-over'; s1.drawImage(img, 0, 0, w, h);
  if (o.grade){
    s1.globalCompositeOperation = 'multiply'; s1.fillStyle = o.grade; s1.fillRect(0,0,w,h);
    s1.globalCompositeOperation = 'destination-in'; s1.drawImage(img, 0, 0, w, h); }
  if (o.rim){  // rim light on the edge facing the light source
    s2.clearRect(0,0,w,h); s2.globalCompositeOperation = 'source-over'; s2.drawImage(img, 0, 0, w, h);
    s2.globalCompositeOperation = 'source-in'; s2.fillStyle = o.rim; s2.fillRect(0,0,w,h);
    s2.globalCompositeOperation = 'destination-out'; s2.drawImage(img, o.rimDx || -10, o.rimDy || 0, w, h);
    s1.globalCompositeOperation = 'source-atop'; s1.globalAlpha = o.rimA || 0.8; s1.drawImage(sc2, 0, 0); s1.globalAlpha = 1; }
  if (o.sweep !== undefined && o.sweep > -0.5 && o.sweep < 1.5){
    const x = o.sweep * w * 1.6 - w*0.3, lg = s1.createLinearGradient(x - w*0.25, 0, x + w*0.25, h*0.3);
    lg.addColorStop(0,'rgba(255,255,255,0)'); lg.addColorStop(0.5, o.sweepCol || 'rgba(255,200,180,0.55)'); lg.addColorStop(1,'rgba(255,255,255,0)');
    s1.globalCompositeOperation = 'source-atop'; s1.fillStyle = lg; s1.fillRect(0,0,w,h); }
  if (o.topFade){ const fg = s1.createLinearGradient(0,0,0,h*o.topFade); fg.addColorStop(0,'#000'); fg.addColorStop(1,'rgba(0,0,0,0)');
    s1.globalCompositeOperation = 'destination-out'; s1.fillStyle = fg; s1.fillRect(0,0,w,h*o.topFade); }
  s1.globalCompositeOperation = 'source-over';
  return sc1;
}
// Draw a lit sprite in horizontal strips so the hair (top part) sways in the wind.
function drawWarped(cv, x, y, w, h, sway, hairY, alpha = 1){
  g.save(); g.globalAlpha = alpha;
  const N = 48, sh = h / N;
  for (let i = 0; i < N; i++){
    const yy = i / N, k = yy < hairY ? Math.pow(1 - yy/hairY, 1.5) : 0;
    g.drawImage(cv, 0, i*cv.height/N, cv.width, cv.height/N + 1, x + sway(yy) * k, y + i*sh, w, sh + 1);
  }
  g.restore();
}

const drops = Array.from({length: 420}, () => ({x: R()*W*1.4 - 200, y: R()*H, s: 2200 + R()*1600, l: 60 + R()*90, a: 0.2 + R()*0.45, w: 1.5 + R()*2, z: R()}));
function rain(t, a, slant, near){
  if (a <= 0) return;
  g.save(); g.lineCap = 'round';
  for (const d of drops){
    if (near ? d.z < 0.85 : d.z >= 0.85) continue;
    const sc = near ? 2.2 : 1, y = (d.y + d.s * sc * t) % (H + 300) - 150, x = d.x + y*slant;
    g.strokeStyle = `rgba(215,225,255,${d.a*a*(near ? 0.6 : 1)})`; g.lineWidth = d.w * sc;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + d.l*sc*slant, y + d.l*sc); g.stroke();
  }
  g.restore();
}
const splash = (x, y, p, a) => { if (p < 0 || p > 1) return;
  g.save(); g.strokeStyle = `rgba(220,230,255,${0.6*(1-p)*a})`; g.lineWidth = 3;
  g.beginPath(); g.ellipse(x, y, 20 + p*70, 5 + p*14, 0, 0, 7); g.stroke(); g.restore(); };

function hud(t){
  const x = 60, y = 170;
  g.save(); g.globalAlpha = clamp(t/1.2) * (1 - clamp((t - 9*BAR)/0.5));
  g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 8;
  g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(x, y, 150, 100);
  g.strokeRect(x+22, y+26, 106, 40);
  const r = t * 3; g.beginPath(); g.arc(x+50, y+46, 10, r, r+5.5); g.stroke(); g.beginPath(); g.arc(x+100, y+46, 10, r, r+5.5); g.stroke();
  g.fillStyle = '#fff'; g.font = 'bold 40px "DejaVu Sans Mono"'; g.textBaseline = 'top';
  g.fillText('▶ BENEATH THE MASK', x + 175, y + 28);
  g.restore();
}

// ---------- lyrics from an LRC file (owner-supplied) ----------
let LRC = [];
function parseLRC(txt){
  let clip = 0; const out = [];
  for (const line of txt.split(/\r?\n/)){
    const c = line.match(/^\[clip:(\d+):(\d+(?:\.\d+)?)\]/i); if (c){ clip = +c[1]*60 + +c[2]; continue; }
    const tags = [...line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)]; const text = line.replace(/\[[^\]]*\]/g, '').trim();
    for (const m of tags) out.push({t: +m[1]*60 + +m[2], text});
  }
  out.sort((a,b) => a.t - b.t);
  return out.map((l, i) => ({t: l.t - clip, end: (out[i+1] ? out[i+1].t : l.t + 4) - clip, text: l.text})).filter(l => l.text && l.end > 0 && l.t < DURATION);
}
function wrap(text, max = 16){
  const words = text.toUpperCase().split(/\s+/), lines = [''];
  for (const w of words){ const cur = lines[lines.length-1]; if (cur && (cur + ' ' + w).length > max) lines.push(w); else lines[lines.length-1] = cur ? cur + ' ' + w : w; }
  return lines.slice(0, 3);
}
function lyric(t){
  for (const [k, L] of LRC.entries()){
    if (t < L.t - 0.05 || t > L.end + 0.4) continue;
    const outP = clamp((t - (L.end - 0.1)) / 0.35);
    const grid = BEAT/2, first = Math.ceil(L.t / grid - 0.25) * grid;   // letters land on the 8th-note grid
    const lines = wrap(L.text);
    const nChars = lines.join('').length, per = Math.min(grid/2, Math.max(0.03, (L.end - first - 0.3) / Math.max(1, nChars)));
    let n = 0;
    lines.forEach((line, li) => {
      const size = line.length > 12 ? 92 : 116, chars = [...line];
      const widths = chars.map((ch, i) => { const st = tileFor(k+'-'+li+'-'+i); g.font = st.font.replace('{s}', size*st.scale); return ch === ' ' ? size*0.35 : g.measureText(ch).width + 26; });
      const total = widths.reduce((a,b)=>a+b, 0), fit = Math.min(1, 960/total);
      let x = W/2 - total*fit/2;
      const baseY = 420 + li * 160;
      chars.forEach((ch, i) => {
        const w = widths[i], appear = first + (n++) * per, p = (t - appear) / 0.16;
        if (p > 0 && ch !== ' '){
          const st = tileFor(k+'-'+li+'-'+i), sc = back(p) * (1 - outP), fs = size*st.scale;
          g.save();
          g.translate(x + w*fit/2 + outP * (li % 2 ? 1 : -1) * 900, baseY + st.dy);
          g.rotate(st.rot + (1-ease(p))*0.6); g.scale(sc*fit, sc*fit);
          g.font = st.font.replace('{s}', fs);
          g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(-w/2 + 8, -fs*0.62 + 10, w - 4, fs*1.12);
          g.fillStyle = st.bg; g.fillRect(-w/2 + 2, -fs*0.62, w - 4, fs*1.12);
          if (st.bg !== '#fff'){ g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(-w/2 + 2, -fs*0.62, w-4, fs*1.12); }
          g.fillStyle = st.fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, 0, fs*0.02);
          g.restore();
        }
        x += w*fit;
      });
    });
  }
}
function slash(t){
  for (const L of LRC){
    const p = (t - (L.t - 0.25)) / 0.5;
    if (p <= 0 || p >= 1) continue;
    g.save(); g.translate(-W*0.6 + p * W*2.4, H/2); g.rotate(-0.38);
    g.fillStyle = RED; g.fillRect(-160, -H, 320, H*2);
    g.fillStyle = INK; g.fillRect(170, -H, 40, H*2);
    g.fillStyle = '#fff'; g.fillRect(-200, -H, 22, H*2);
    g.restore();
  }
}

// ---------- the film ----------
const hex = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
const mixc = (a,b,k) => { const A = hex(a), B = hex(b); return '#' + A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join(''); };
const lampTimes = [3.2, 8.4, 12.9, 24.6, 27.8];          // foreground lamp posts sweeping past the camera
function render(t){
  const beatPos = t / BEAT, beatFrac = beatPos % 1, onBeat = Math.pow(1 - beatFrac, 4);
  const downbeat = (Math.floor(beatPos) % 4 === 0) ? onBeat : 0;
  const night = smooth((t - 12) / 10), rainA = smooth((t - 12.5) / 4);
  g.setTransform(1,0,0,1,0,0); g.filter = 'none';
  g.fillStyle = '#000'; g.fillRect(0,0,W,H);

  const closeA = smooth((t - (5*BAR - 0.4)) / 0.8) * (1 - smooth((t - (7*BAR - 0.4)) / 0.8));
  const fin = smooth((t - (9*BAR - 0.4)) / 0.8);
  const close = Math.max(closeA, fin);
  const wind = u => Math.sin(t*2.3 + u*9) * 7 + Math.sin(t*5.1 + u*17) * 3;

  // ===== wide tracking shot =====
  if (close < 1){
    const pan = -0.9 + 1.8 * clamp(t / (9*BAR)), wz = 1.05 + 0.04*smooth(t/DURATION);
    cover(IMG.bg_sunset, 1, wz, pan, 0.2);
    cover(IMG.bg_dusk, smooth((t - 7) / 4), wz, pan, 0.2);
    cover(IMG.bg_night_rain, smooth((t - 13) / 4), wz, pan, 0.2);
    rain(t, rainA, 0.16, false);

    const ph = Math.floor(beatPos * 2) % 4;                 // walk cycle on twos: a, pass, b, pass
    const fr = [IMG.walk_a, IMG.walk_pass, IMG.walk_b, IMG.walk_pass][ph] || IMG.walk_a;
    const sh = H*0.74, sw = sh * fr.width / fr.height, cx = W*0.47;
    const feetY = H*0.92, top = feetY - sh*1130/1216;
    const bob = (ph % 2 ? -8 : 4) + Math.sin(beatPos*Math.PI*2)*2;
    const grade = night > 0.5 ? mixc('#8a86b8', '#6d6a9a', clamp((night-0.5)*2)) : mixc('#ffe9d6', '#a9a8d8', smooth((t-7)/5));
    const rim = night > 0.4 ? 'rgba(255,50,80,1)' : 'rgba(255,190,120,1)';
    const lamp = lampTimes.reduce((m, lt) => Math.max(m, 1 - Math.abs(t - lt - 0.3)/0.6), 0);
    const cv = lit(fr, sw, sh, {grade, rim, rimA: 0.55 + 0.3*night, rimDx: night > 0.4 ? 9 : -9,
                                sweep: lamp > 0 ? (t % 1) : -1, sweepCol: 'rgba(255,225,170,0.45)'});
    g.save(); g.fillStyle = `rgba(10,5,20,${0.35 + 0.15*night})`; g.beginPath(); g.ellipse(cx, feetY + 6, sw*0.32, 22, 0, 0, 7); g.fill(); g.restore();
    if (rainA > 0){ g.save(); g.globalAlpha = 0.28*rainA; g.filter = 'blur(6px)'; g.translate(0, feetY*2 + 10); g.scale(1, -0.6);
      g.drawImage(cv, cx - sw/2, top + bob, sw, sh); g.restore(); }
    drawWarped(cv, cx - sw/2, top + bob, sw, sh, wind, 0.2);
    if (rainA > 0){ const fp = (beatPos % 1) / 0.6; splash(cx + (Math.floor(beatPos) % 2 ? 90 : -40), feetY + 4, fp, rainA); }
    rain(t, rainA, 0.16, true);
    for (const lt of lampTimes){
      const p = (t - lt) / 0.9; if (p < 0 || p > 1) continue;
      const x = W*1.25 - p * W*1.6;
      g.save(); g.filter = 'blur(10px)'; g.fillStyle = '#07060c'; g.fillRect(x, -50, 70, H+100); g.restore();
      if (t > 13){ const gl = g.createRadialGradient(x+35, 260, 10, x+35, 260, 260); gl.addColorStop(0,'rgba(255,220,170,0.5)'); gl.addColorStop(1,'rgba(255,220,170,0)'); g.fillStyle = gl; g.fillRect(x-240, 0, 560, 520); }
    }
  }

  // ===== close-ups =====
  if (close > 0){
    g.save(); g.globalAlpha = close;
    const push = smooth((t - 5*BAR)/(2*BAR)), cz = 1.08 + 0.06*push + 0.08*fin;
    cover(IMG.bg_night_rain, 1, cz*1.12, 0.35 - 0.2*push, 0, 'blur(16px) brightness(0.75)');
    g.save(); g.globalCompositeOperation = 'screen'; cover(IMG.bg_closeup_night, 0.5, cz, 0.1*Math.sin(t*0.3), 0); g.restore();
    rain(t, 1, 0.1, false);
    const breathe = 1 + 0.008*Math.sin(t*2.1);
    const img = fin > 0.5 ? IMG.face_nomask : IMG.face_mask;
    const fh = H*0.56 * (1 + 0.05*fin + 0.04*push) * breathe, fw = fh * img.width / img.height;
    const fx = W/2 - fw/2 + Math.sin(t*0.7)*6, fy = H*1.0 - fh;
    const sweepP = ((t - 16.2) % 3.2) / 1.4;
    const cv = lit(img, fw, fh, {grade: '#a7a3cf', rim: 'rgba(255,40,70,1)', rimA: 0.75, rimDx: 8, topFade: 0.22,
                                 sweep: sweepP, sweepCol: 'rgba(160,190,255,0.45)'});
    drawWarped(cv, fx, fy, fw, fh, u => wind(u) * 1.3, 0.3);
    if (fin > 0.5 && IMG.mask_alone){                        // the mask, over the bare face, lifted off on the beat
      const m = IMG.mask_alone, s = fw / img.width;
      const lift = clamp((t - (9*BAR + BEAT*2)) / (BEAT*0.8)), drop = clamp((t - (9*BAR + BEAT*2.8)) / (BEAT*2.5));
      const mw = 370 * s * (m.width / 734), mx = fx + 605*s, my = fy + 358*s;
      g.save(); g.globalAlpha = 1 - clamp((drop - 0.7)/0.3);
      g.translate(mx + ease(lift)*60*s + drop*220, my - ease(lift)*140*s + drop*drop*1500);
      g.rotate(-ease(lift)*0.25 + drop*2.6);
      g.drawImage(m, -mw/2, -mw*(428/m.height), mw, mw * m.height / m.width);
      g.restore();
      const fl = clamp(1 - (t - (9*BAR + BEAT*2.6)) / 0.35); if (fl > 0 && fl < 1){ g.fillStyle = `rgba(255,255,255,${0.35*fl})`; g.fillRect(0,0,W,H); }
    }
    rain(t, 1, 0.1, true);
    g.restore();
  }

  g.fillStyle = `rgba(229,0,28,${0.06*downbeat*night})`; g.fillRect(0,0,W,H);
  const vg = g.createRadialGradient(W/2, H*0.55, H*0.3, W/2, H*0.55, H*0.85);
  vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,`rgba(10,0,20,${0.3 + 0.3*night})`);
  g.fillStyle = vg; g.fillRect(0,0,W,H);

  hud(t);
  lyric(t);
  slash(t);
  const lb = ease(clamp((t - 9*BAR)/0.4)) * 150;
  g.fillStyle = '#000'; g.fillRect(0,0,W,lb); g.fillRect(0,H-lb,W,lb);
  const fi = 1 - clamp(t/0.8); if (fi > 0){ g.fillStyle = `rgba(0,0,0,${fi})`; g.fillRect(0,0,W,H); }
  const fo = clamp((t - (DURATION - 1.0)) / 1.0);
  if (fo > 0){ g.fillStyle = `rgba(0,0,0,${fo})`; g.fillRect(0,0,W,H); }
}

// ---------- loading ----------
const NAMES = ['bg_sunset','bg_dusk','bg_night_rain','bg_closeup_night','walk_a','walk_b','walk_pass','face_mask','face_nomask','mask_alone'];
const IMG = {};
window.ready = Promise.all([
  ...NAMES.map(n => new Promise(res => { const im = new Image(); im.onload = () => { IMG[n] = im; res(); }; im.onerror = () => res(); im.src = 'art/' + n + '.png'; })),
  fetch('lyrics.lrc').then(r => r.ok ? r.text() : '').then(txt => { LRC = parseLRC(txt); }).catch(() => {}),
]);
window.render = render; window.DURATION = DURATION;
if (!location.search.includes('capture')) window.ready.then(() => {
  const st = performance.now();
  (function loop(){ render(((performance.now()-st)/1000) % DURATION); requestAnimationFrame(loop); })();
});
