/* ===== Sombreamento automático (luz de lâmpada) =====
   Adivinha o "volume" da forma (quanto mais longe da borda, mais alto),
   calcula a luz vinda de uma lâmpada que você arrasta e cria uma camada
   nova só com os pixels de sombra e de luz, em tons duros (pixel art). */
(function () {
  const panel = document.getElementById('shadePanel'), btn = document.getElementById('shadeBtn');
  if (!panel || !btn) return;
  const q = id => document.getElementById(id);
  const ui = { tones: q('shadeTones'), strength: q('shadeStrength'), size: q('shadeSize'), height: q('shadeHeight') };
  let open = false, bulb = { x: 0, y: 0 }, dragging = false, geo = null, geoKey = '', result = null;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const hex = (r, g, b) => [r, g, b];
  const mix = (c, t, k) => [c[0] + (t[0] - c[0]) * k, c[1] + (t[1] - c[1]) * k, c[2] + (t[2] - c[2]) * k];
  // Cor da sombra/luz: parte da própria cor do pixel (mesmo matiz), só escurece/clareia
  // e inclina o matiz um pouquinho para o azul (sombra) ou para o amarelo (luz).
  function rgb2hsl(r, g, b) { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = mx === r ? ((g - b) / d + (g < b ? 6 : 0)) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60 } return [h, s, l] }
  function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, v = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x]; return v.map(n => (n + m) * 255) }
  function towardHue(h, target, amt) { const d = ((target - h + 540) % 360) - 180; return h + clamp(d, -amt, amt) }
  function shadeColor(c, level, a) {
    const [h, s, l] = rgb2hsl(c[0], c[1], c[2]);
    if (level < 0) { const f = 1 - (level === -2 ? 0.55 : 0.32) * a; return hsl2rgb(towardHue(h, 250, 14 * a), Math.min(1, s * (1 + 0.15 * a)), Math.max(0.03, l * f)) }
    return hsl2rgb(towardHue(h, 55, 10 * a), s * (1 - 0.1 * a), Math.min(0.97, l + (1 - l) * 0.28 * a));
  }

  // Distância (ao quadrado) até o vazio mais próximo — Felzenszwalb, 1D em duas passadas
  function edt(mask, w, h) {
    const INF = 1e12, f = new Float64Array(Math.max(w, h)), d = new Float64Array(Math.max(w, h)), v = new Int32Array(Math.max(w, h)), z = new Float64Array(Math.max(w, h) + 1);
    const out = new Float64Array(w * h);
    for (let i = 0; i < w * h; i++) out[i] = mask[i] ? INF : 0;
    const pass = (n, get, set) => {
      for (let i = 0; i < n; i++) f[i] = get(i);
      let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
      for (let qd = 1; qd < n; qd++) {
        let s;
        for (;;) { const p = v[k]; s = ((f[qd] + qd * qd) - (f[p] + p * p)) / (2 * qd - 2 * p); if (s <= z[k] && k > 0) k--; else break; }
        if (s <= z[k]) { v[k] = qd; z[k] = -INF; z[k + 1] = INF } else { k++; v[k] = qd; z[k] = s; z[k + 1] = INF }
      }
      k = 0;
      for (let qd = 0; qd < n; qd++) { while (z[k + 1] < qd) k++; const p = v[k]; d[qd] = (qd - p) * (qd - p) + f[p] }
      for (let i = 0; i < n; i++) set(i, d[i]);
    };
    for (let x = 0; x < w; x++) pass(h, i => out[i * w + x], (i, val) => { out[i * w + x] = val });
    for (let y = 0; y < h; y++) pass(w, i => out[y * w + i], (i, val) => { out[y * w + i] = val });
    return out;
  }

  function buildGeometry() {
    storeActive();
    const w = canvas.width, h = canvas.height, src = frames[activeFrame].layers[activeLayer], sd = src.data;
    // mapa com 1px de margem transparente
    const W = w + 2, H = h + 2, mask = new Uint8Array(W * H);
    let any = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (sd[(y * w + x) * 4 + 3] >= 128) { mask[(y + 1) * W + x + 1] = 1; any = true }
    if (!any) return null;
    const d2 = edt(mask, W, H), dist = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) dist[i] = mask[i] ? Math.sqrt(d2[i]) : 0;
    // maior distância de cada forma separada
    const label = new Int32Array(W * H), maxes = [0];
    let n = 0; const stack = [];
    for (let i = 0; i < W * H; i++) {
      if (!mask[i] || label[i]) continue;
      n++; let m = 0; label[i] = n; stack.push(i);
      while (stack.length) { const p = stack.pop(); if (dist[p] > m) m = dist[p]; const x = p % W, y = (p - x) / W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const np = ny * W + nx; if (mask[np] && !label[np]) { label[np] = n; stack.push(np) } } }
      maxes[n] = m;
    }
    // altura em formato de "almofada" (perfil de círculo)
    let z = new Float32Array(W * H);
    for (let i = 0; i < W * H; i++) { if (!mask[i]) continue; const dm = Math.max(1, maxes[label[i]] - 0.5), dd = Math.min(dm, Math.max(0, dist[i] - 0.5)); z[i] = dm <= 0.75 ? 0.5 : dm * Math.sqrt(Math.max(0, 1 - Math.pow(1 - dd / dm, 2))) + 0.35 }
    // suaviza duas vezes para tirar o serrilhado
    for (let it = 0; it < 2; it++) { const t = new Float32Array(W * H); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { let s = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) s += z[(y + j) * W + x + i]; t[y * W + x] = s / 9 } z = t }
    // normais
    const nx = new Float32Array(w * h), ny = new Float32Array(w * h), nz = new Float32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const p = (y + 1) * W + x + 1, o = y * w + x;
      if (!mask[p]) continue;
      const gx = (z[p + 1] - z[p - 1]) / 2, gy = (z[p + W] - z[p - W]) / 2, len = Math.hypot(gx, gy, 1);
      nx[o] = -gx / len; ny[o] = -gy / len; nz[o] = 1 / len;
    }
    // caixa da forma (para pôr a lâmpada)
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (mask[(y + 1) * W + x + 1]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
    return { w, h, sd, nx, ny, nz, box: [x0, y0, x1, y1] };
  }

  function compute() {
    const key = `${activeFrame}:${activeLayer}:${canvas.width}x${canvas.height}`;
    if (!geo || geoKey !== key) { geo = buildGeometry(); geoKey = key; if (geo) { const [x0, y0, x1, y1] = geo.box; if (!bulb.set) { bulb = { x: x0 + (x1 - x0) * 0.2, y: y0 + (y1 - y0) * 0.15, set: true } } } }
    if (!geo) { result = null; return }
    const { w, h, sd, nx, ny, nz } = geo, tones = +ui.tones.value, strength = +ui.strength.value / 100;
    const S = 0.10 + 0.50 * (+ui.size.value / 100), H = S * 0.45, lz = Math.max(w, h) * (+ui.height.value / 100);
    const lamb = new Float32Array(w * h), vals = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = y * w + x;
      if (sd[o * 4 + 3] < 128) { lamb[o] = NaN; continue }
      const lx = bulb.x + 0.5 - (x + 0.5), ly = bulb.y + 0.5 - (y + 0.5), len = Math.hypot(lx, ly, lz);
      lamb[o] = (nx[o] * lx + ny[o] * ly + nz[o] * lz) / len; vals.push(lamb[o]);
    }
    const out = new ImageData(w, h), od = out.data;
    let count = 0;
    if (vals.length) {
      vals.sort((p, q2) => p - q2);
      const at = f => vals[Math.max(0, Math.min(vals.length - 1, Math.floor(vals.length * f)))];
      const shadowT = at(S), darkT = at(S * 0.4), lightT = at(1 - H);
      for (let o = 0; o < w * h; o++) {
        const v = lamb[o]; if (v !== v) continue;
        const i = o * 4;
        let level = 0; // 0 base, -1 sombra, -2 sombra forte, 1 luz
        if (v < shadowT) level = (tones >= 4 && v < darkT) ? -2 : -1;
        else if (tones >= 3 && v > lightT) level = 1;
        if (!level) continue;
        const c = shadeColor([sd[i], sd[i + 1], sd[i + 2]], level, strength / 0.45);
        od[i] = Math.round(c[0]); od[i + 1] = Math.round(c[1]); od[i + 2] = Math.round(c[2]); od[i + 3] = sd[i + 3]; count++;
      }
    }
    result = { image: out, count };
  }

  function draw() {
    const sp = document.getElementById('shapePreview'); if (sp.width !== canvas.width || sp.height !== canvas.height) { sp.width = canvas.width; sp.height = canvas.height }
    preview.clearRect(0, 0, canvas.width, canvas.height);
    if (!open) { shadeLive = null; return }
    compute();
    if (result) { const t = document.createElement('canvas'); t.width = canvas.width; t.height = canvas.height; t.getContext('2d').putImageData(result.image, 0, 0); preview.drawImage(t, 0, 0); shadeLive = t } else shadeLive = null;
    drawNavigator();
    const r = Math.max(1.6, 9 / zoom), bx = bulb.x + 0.5, by = bulb.y + 0.5;
    preview.save();
    preview.strokeStyle = 'rgba(255,230,120,.95)'; preview.lineWidth = Math.max(.25, 1.5 / zoom);
    for (let a = 0; a < 8; a++) { const an = a * Math.PI / 4; preview.beginPath(); preview.moveTo(bx + Math.cos(an) * r * 1.35, by + Math.sin(an) * r * 1.35); preview.lineTo(bx + Math.cos(an) * r * 2.05, by + Math.sin(an) * r * 2.05); preview.stroke() }
    preview.beginPath(); preview.arc(bx, by, r, 0, Math.PI * 2); preview.fillStyle = '#ffe98a'; preview.fill(); preview.strokeStyle = '#7a5a00'; preview.lineWidth = Math.max(.25, 1.2 / zoom); preview.stroke();
    preview.restore();
    q('shadeInfo').textContent = result ? '' : 'Esta camada está vazia.';
  }

  function toCanvas(e) { const r = canvas.getBoundingClientRect(); return { x: clamp((e.clientX - r.left) / r.width * canvas.width - 0.5, 0, canvas.width - 1), y: clamp((e.clientY - r.top) / r.height * canvas.height - 0.5, 0, canvas.height - 1) } }
  const onDown = e => { if (e.button !== 0) return; e.preventDefault(); e.stopImmediatePropagation(); dragging = true; canvas.setPointerCapture(e.pointerId); const p = toCanvas(e); bulb.x = p.x; bulb.y = p.y; draw() };
  const onMove = e => { if (!dragging) return; e.preventDefault(); e.stopImmediatePropagation(); const p = toCanvas(e); bulb.x = p.x; bulb.y = p.y; draw() };
  const onUp = e => { if (!dragging) return; e.stopImmediatePropagation(); dragging = false };
  const onLost = () => { setTimeout(() => { if (open) draw() }, 0) };

  function start() {
    if (open) return;
    if (typeof playback !== 'undefined' && playback !== null) return;
    open = true; geo = null; geoKey = ''; bulb = { x: 0, y: 0 };
    panel.hidden = false; btn.classList.add('active');
    canvas.addEventListener('pointerdown', onDown, true); canvas.addEventListener('pointermove', onMove, true); canvas.addEventListener('pointerup', onUp, true); canvas.addEventListener('lostpointercapture', onLost);
    draw();
  }
  function stop() {
    if (!open) return;
    open = false; dragging = false; panel.hidden = true; btn.classList.remove('active');
    canvas.removeEventListener('pointerdown', onDown, true); canvas.removeEventListener('pointermove', onMove, true); canvas.removeEventListener('pointerup', onUp, true); canvas.removeEventListener('lostpointercapture', onLost);
    preview.clearRect(0, 0, canvas.width, canvas.height);
    shadeLive = null; drawNavigator();
  }
  function apply() {
    compute();
    if (!result || !result.count) { statusNote('Nada para sombrear com esses ajustes'); return }
    if (isBig() && layers.length >= BIG_MAX_LAYERS) { bigWarn('Máximo de 8 camadas em imagens acima de 512×512'); return }
    const image = result.image, at = activeLayer;
    storeActive(); pushStructureUndo(); selectedLayers.clear();
    layers.splice(at, 0, { name: 'Sombra', visible: true, opacity: 1, locked: false });
    frames[activeFrame].layers.splice(at, 0, image);
    activeLayer = at; applyActiveLayerOpacity(); ctx.putImageData(activeImage(), 0, 0);
    stop(); renderLayers(); renderComposite(); renderFrames();
    statusNote('Camada "Sombra" criada. Apague a camada para desfazer.');
  }

  btn.onclick = () => (open ? stop() : start());
  q('shadeClose').onclick = stop; q('shadeCancel').onclick = stop; q('shadeApply').onclick = apply;
  Object.values(ui).forEach(el => el.addEventListener('input', () => { if (open) draw() }));
  document.addEventListener('keydown', e => { if (open && e.key === 'Escape') { e.preventDefault(); stop() } }, true);
  // se o usuário trocar de camada/quadro com o painel aberto, a prévia acompanha
  setInterval(() => { if (open && !dragging && geoKey !== `${activeFrame}:${activeLayer}:${canvas.width}x${canvas.height}`) draw() }, 250);
})();
