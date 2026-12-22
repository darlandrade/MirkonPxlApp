// ===== Rig 2D simples: prende camadas a pontos do esqueleto =====
// O quadro base guarda a arte original. Nos outros quadros, cada camada presa é refeita
// a partir do quadro base, movida e girada conforme a pose (esqueleto) daquele quadro.
// pins: { idDaCamada: idDoPonto }. Cada camada presa recebe um rigId (guardado nos dados da camada),
// assim criar, apagar ou reordenar camadas não troca os pontos presos.
const rig = { on: false, base: 0, rotate: true, snap: 0, pins: {} };

const RIG_NAMES = { };

function rigData() { return { on: rig.on, base: rig.base, rotate: rig.rotate, snap: rig.snap, pins: { ...rig.pins } }; }

function rigLoad(r) {
  rig.on = !!r?.on;
  rig.base = Number.isInteger(r?.base) && r.base >= 0 ? r.base : 0;
  rig.rotate = r?.rotate !== false;
  rig.snap = [0, 15, 45].includes(r?.snap) ? r.snap : 0;
  rig.pins = {};
  if (r?.pins && typeof r.pins === 'object') Object.entries(r.pins).forEach(([k, v]) => { if (k && Number.isInteger(v)) rig.pins[k] = v; });
  syncRigUi();
}

// ângulo do osso que começa em "id" (para o primeiro filho que existe nas duas poses; ponto final: pai → ponto)
function rigBone(B, P, id) {
  const bj = B.find(j => j.id === id), pj = P.find(j => j.id === id);
  if (!bj || !pj) return null;
  const child = B.find(c => c.parentId === id && P.some(q => q.id === c.id));
  if (child) { const pc = P.find(q => q.id === child.id); return [Math.atan2(child.y - bj.y, child.x - bj.x), Math.atan2(pc.y - pj.y, pc.x - pj.x)]; }
  const par = B.find(p => p.id === bj.parentId), ppar = par && P.find(q => q.id === par.id);
  if (par && ppar) return [Math.atan2(bj.y - par.y, bj.x - par.x), Math.atan2(pj.y - ppar.y, pj.x - ppar.x)];
  return [0, 0];
}

// mapeia cada pixel de destino de volta para a imagem base (vizinho mais próximo, sem buracos)
function rigTransform(src, bj, pj, ang) {
  const w = src.width, h = src.height, out = new ImageData(w, h), s = src.data, d = out.data;
  const cos = Math.cos(ang), sin = Math.sin(ang);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x - pj.x, py = y - pj.y;
      const qx = Math.floor(bj.x + .5 + px * cos + py * sin), qy = Math.floor(bj.y + .5 - px * sin + py * cos);
      if (qx < 0 || qy < 0 || qx >= w || qy >= h) continue;
      const si = (qy * w + qx) * 4, di = (y * w + x) * 4;
      d[di] = s[si]; d[di + 1] = s[si + 1]; d[di + 2] = s[si + 2]; d[di + 3] = s[si + 3];
    }
  }
  return out;
}

function rigApplyFrame(t) {
  if (!rig.on || t === rig.base) return false;
  const bf = frames[rig.base], f = frames[t];
  if (!bf || !f) return false;
  const B = bf.skeleton || [], P = f.skeleton || [];
  if (!B.length || !P.length) return false;
  let changed = false;
  Object.entries(rig.pins).forEach(([rigId, jid]) => {
    const bi = bf.meta.findIndex(m => m.rigId === rigId), li = f.meta.findIndex(m => m.rigId === rigId);
    if (bi < 0 || li < 0 || !bf.layers[bi] || !f.layers[li] || f.meta[li].locked) return;
    const bone = rigBone(B, P, jid);
    if (!bone) return;
    let ang = 0;
    if (rig.rotate) {
      ang = bone[1] - bone[0];
      if (rig.snap) { const step = rig.snap * Math.PI / 180; ang = Math.round(ang / step) * step; }
    }
    f.layers[li] = rigTransform(bf.layers[bi], B.find(j => j.id === jid), P.find(j => j.id === jid), ang);
    changed = true;
  });
  return changed;
}

function rigRefreshScreen() {
  ctx.putImageData(activeImage(), 0, 0);
  renderLayers(); renderComposite(); renderFrames();
}

let rigQueued = false;
function rigLive() { // chamado a cada mudança do esqueleto
  if (!rig.on || rigQueued) return;
  rigQueued = true;
  requestAnimationFrame(() => {
    rigQueued = false;
    if (!rig.on || activeFrame === rig.base) return;
    storeActive();
    if (rigApplyFrame(activeFrame)) rigRefreshScreen();
  });
}

function rigApplyAll() {
  storeActive();
  pushStructureUndo();
  let any = false;
  frames.forEach((_, t) => { if (rigApplyFrame(t)) any = true; });
  if (any) rigRefreshScreen();
  return any;
}

// ---------- interface ----------
const rigOnEl = $('#rigOn'), rigBaseEl = $('#rigBase'), rigRotateEl = $('#rigRotate'), rigSnapEl = $('#rigSnap');

function renderRigPins() {
  const host = $('#rigPins');
  if (!host || host.contains(document.activeElement)) return; // não refaz a lista enquanto você usa um seletor
  const base = frames[rig.base] || frames[0], joints = base?.skeleton || [], metas = base.meta;
  const extra = (frames[activeFrame].skeleton || []).filter(j => !joints.some(b => b.id === j.id)).length;
  const sig = JSON.stringify([joints.map(j => [j.id, jointLabel(j)]), metas.map(m => [m.name, m.rigId]), rig.pins, extra]);
  if (host.dataset.sig === sig) return; // nada mudou
  host.dataset.sig = sig;
  host.innerHTML = '';
  if (!joints.length) { host.innerHTML = '<p class="rig-empty">O quadro base ainda não tem esqueleto. Use "Boneco" nele.</p>'; return; }
  metas.forEach((meta, li) => {
    const row = document.createElement('label'), name = document.createElement('span'), sel = document.createElement('select');
    name.textContent = meta.name; name.title = meta.name;
    sel.innerHTML = '<option value="">—</option>' + joints.map(j => `<option value="${j.id}">${jointLabel(j).replace(/</g, '&lt;')}</option>`).join('');
    sel.value = meta.rigId && rig.pins[meta.rigId] !== undefined ? rig.pins[meta.rigId] : '';
    sel.onchange = () => {
      if (sel.value === '') { if (meta.rigId) delete rig.pins[meta.rigId]; }
      else { rigTag(base, li); rig.pins[meta.rigId] = +sel.value; }
      rigLive();
    };
    row.append(name, sel);
    host.append(row);
  });
  if (extra) { const w = document.createElement('p'); w.className = 'rig-empty'; w.textContent = `Este quadro tem ${extra} ponto(s) que o quadro base não tem. Só pontos do quadro base aparecem aqui.`; host.append(w); }
}

// dá um rigId à camada (e às camadas de mesmo nome nos outros quadros que ainda não têm)
function rigTag(baseFrame, li) {
  const meta = baseFrame.meta[li];
  if (meta.rigId) return;
  const id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  meta.rigId = id;
  frames.forEach(f => { if (f !== baseFrame) { const m = f.meta.find(x => x.name === meta.name && !x.rigId); if (m) m.rigId = id; } });
}

function syncRigUi() {
  if (!rigOnEl) return;
  rigOnEl.checked = rig.on; rigBaseEl.value = rig.base + 1; rigRotateEl.checked = rig.rotate; rigSnapEl.value = String(rig.snap);
  renderRigPins();
}

rigOnEl?.addEventListener('change', () => {
  if (!rigOnEl.checked) { rig.on = false; return; }
  if (!Object.keys(rig.pins).length) { alert('Prenda pelo menos uma camada a um ponto antes de ativar o rig.'); rigOnEl.checked = false; return; }
  if (!confirm('Ativar o rig refaz as camadas presas em todos os quadros (menos o quadro base). Continuar?')) { rigOnEl.checked = false; return; }
  rig.on = true;
  rigApplyAll();
});
rigBaseEl?.addEventListener('change', () => {
  rig.base = Math.max(0, Math.min(frames.length - 1, (parseInt(rigBaseEl.value, 10) || 1) - 1));
  rigBaseEl.value = rig.base + 1; renderRigPins(); rigLive();
});
rigRotateEl?.addEventListener('change', () => { rig.rotate = rigRotateEl.checked; rigLive(); });
rigSnapEl?.addEventListener('change', () => { rig.snap = +rigSnapEl.value; rigLive(); });
$('#rigUpdateAll')?.addEventListener('click', () => {
  if (!rig.on) return alert('Ative o rig primeiro.');
  if (!rigApplyAll()) alert('Nada para atualizar. Confira se os quadros têm esqueleto.');
});
['mouseenter', 'focusin'].forEach(ev => document.querySelector('.skeleton-control')?.addEventListener(ev, e => { if (!e.target.closest?.('#rigPins')) renderRigPins(); })); // não refaz a lista enquanto você usa um seletor

// mantém a lista de camadas do rig atualizada quando você cria/apaga/reordena camadas
(function () {
  const original = renderLayers;
  renderLayers = function () { original.apply(this, arguments); if (document.querySelector('.skeleton-control.open')) renderRigPins(); };
})();
