  //==================================== DROP FILE ====================================
  let droppedFile = null;
  const dropDialog = $('#dropChoiceDialog');

  function sendFileTo(inputSelector, file) {
    const input = $(inputSelector), transfer = new DataTransfer();
    transfer.items.add(file);
    input.files = transfer.files;
    input.dispatchEvent(new Event('change'));
  }

  const hasFiles = e => [...(e.dataTransfer?.types || [])].includes('Files');
  window.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  window.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if (document.querySelector('dialog[open]')) return; // a menu is already open
    const file = [...e.dataTransfer.files].find(f => /^image\//.test(f.type) || /\.(png|jpe?g|gif|bmp)$/i.test(f.name));
    if (!file) return alert('Solte uma imagem PNG, JPG, GIF ou BMP.');
    if (file.type === 'image/gif' || /\.gif$/i.test(file.name)) return sendFileTo('#fileInput', file);
    droppedFile = file;
    $('#dropChoiceName').textContent = file.name;
    dropDialog.showModal();
  });

  function chooseDrop(inputSelector) {
    const file = droppedFile;
    droppedFile = null;
    dropDialog.close();
    if (file) sendFileTo(inputSelector, file);
  }
  $('#dropAsImage').onclick = () => chooseDrop('#fileInput');
  $('#dropAsSheet').onclick = () => chooseDrop('#sheetInput');
  $('#dropCancel').onclick = () => { droppedFile = null; dropDialog.close(); };
  dropDialog.addEventListener('close', () => { droppedFile = null; });

    $$('[data-settings-tab]').forEach(t => t.addEventListener('click', () => {
    $('#settingsOtherPage').hidden = t.dataset.settingsTab !== 'other';
  }));

  function applyMaxFps() {
    const max = Math.max(1, Math.min(60, Math.round(+$('#maxFps').value) || 60));
    $('#fps').max = max;
    if (+$('#fps').value > max) $('#fps').value = max;
    refreshFps();
    return max;
  }
    const MAX_FPS_KEY = 'dukonpixl.maxFps';
  function saveMaxFps(max) { try { localStorage.setItem(MAX_FPS_KEY, String(max)); } catch {} }

  $('#maxFps').addEventListener('input', () => { if (+$('#maxFps').value >= 1) saveMaxFps(applyMaxFps()); });
  $('#maxFps').addEventListener('change', () => { const max = applyMaxFps(); $('#maxFps').value = max; saveMaxFps(max); });

  try {
    const saved = parseInt(localStorage.getItem(MAX_FPS_KEY), 10);
    if (saved >= 1 && saved <= 60) { $('#maxFps').value = saved; applyMaxFps(); }
  } catch {}

  // AUTO PALETTE FROM ART
  let autoAddedPaletteColors = [];
  let autoPaletteSyncTimer = null;

  function collectArtColors({ syncActive = true } = {}) {
    if (syncActive && typeof storeActive === 'function') {
      storeActive();
    }

    const found = new Set();

    for (const frame of frames || []) {
      for (const layerImg of frame.layers || []) {
        const d = layerImg?.data;
        if (!d) continue;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue; // ignore fully transparent pixels
          const hex =
            '#' +
            [d[i], d[i + 1], d[i + 2]]
              .map(v => v.toString(16).padStart(2, '0'))
              .join('')
              .toLowerCase();
          found.add(hex);
        }
      }
    }

    return found;
  }

  function syncAutoPalette({ syncActive = true } = {}) {
    const toggle = $('#autoPaletteFromArt');
    if (!toggle || !toggle.checked) return;

    const artColors = collectArtColors({ syncActive });
    let changed = false;

    // 1. Remove previously auto-added colors that no longer exist anywhere in the drawing
    if (autoAddedPaletteColors.length) {
      const stillPresent = [];
      const removed = new Set();

      for (const color of autoAddedPaletteColors) {
        if (artColors.has(color)) {
          stillPresent.push(color);
        } else {
          removed.add(color);
        }
      }

      if (removed.size) {
        paletteValues = paletteValues.filter(c => !removed.has(c));
        autoAddedPaletteColors = stillPresent;
        changed = true;
      }
    }

    // 2. Add any new colors present in the drawing
    for (const color of artColors) {
      if (paletteValues.length >= 64) break;
      if (!paletteValues.includes(color)) {
        paletteValues.push(color);
        autoAddedPaletteColors.push(color);
        changed = true;
      }
    }

    if (changed && typeof renderPalette === 'function') {
      renderPalette();
    }
  }

  function scheduleAutoPaletteSync(delay = 40) {
    const toggle = $('#autoPaletteFromArt');
    if (!toggle || !toggle.checked) return;

    clearTimeout(autoPaletteSyncTimer);
    autoPaletteSyncTimer = setTimeout(() => {
      syncAutoPalette({ syncActive: true });
    }, delay);
  }

  $('#autoPaletteFromArt')?.addEventListener('change', e => {
  if (e.target.checked) {
    syncAutoPalette({ syncActive: true });
    return;
  }
  if (autoAddedPaletteColors.length) {
    const toRemove = new Set(autoAddedPaletteColors);
    paletteValues = paletteValues.filter(color => !toRemove.has(color));
    autoAddedPaletteColors = [];
    renderPalette();
  }
  });
  // ==================================================================================
  // ============ SETTINGS "OUTROS": PNG SIZE AND AUTO-SAVE ============
  const PNG_SCALE_KEY = 'mirkonpixl.pngScale', AUTOSAVE_KEY = 'mirkonpixl.autoSave', DRAFT_KEY = 'mirkonpixl.autoSaveDraft';
  function readSetting(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function writeSetting(key, value) { try { localStorage.setItem(key, value); } catch {} }

  $('#settingsOtherPage').insertAdjacentHTML('beforeend', `
    <label class="max-fps-label" style="margin-top:12px">Tamanho do PNG
      <select id="pngScale" style="height:28px;border:1px solid var(--line);border-radius:4px;background:#111316;color:var(--text)">
        <option value="1">1× (original)</option>
        <option value="4">4×</option>
        <option value="8">8×</option>
      </select>
    </label>
    <label class="settings-grid-toggle" style="margin-top:12px">
      <input type="checkbox" id="autoSaveToggle"> Salvar automaticamente</label>
    <p>Guarda um rascunho neste navegador e oferece recuperar quando você voltar.</p>`);

  const pngScaleSelect = $('#pngScale'), autoSaveToggle = $('#autoSaveToggle');
  if (['1', '4', '8'].includes(readSetting(PNG_SCALE_KEY))) pngScaleSelect.value = readSetting(PNG_SCALE_KEY);
  pngScaleSelect.addEventListener('change', () => writeSetting(PNG_SCALE_KEY, pngScaleSelect.value));
  function pngScale() { return Number(pngScaleSelect.value) || 1; }
  function scaledCanvas(source, scale) {
    if (scale === 1) return source;
    const out = document.createElement('canvas');
    out.width = source.width * scale;
    out.height = source.height * scale;
    const c = out.getContext('2d');
    c.imageSmoothingEnabled = false;
    c.drawImage(source, 0, 0, out.width, out.height);
    return out;
  }

  let draftWritten = false, draftWarned = false, lastDraftRaw = null;
  function removeDraft() { try { localStorage.removeItem(DRAFT_KEY); } catch {} draftWritten = false; lastDraftRaw = null; }
  function autoSaveDraft() {
    if (!autoSaveToggle.checked || isBig() || drawing || panning || moveBaseImage || skel.drag) return;
    const project = makeProjectData(), raw = JSON.stringify(project);
    if (raw === lastSavedProjectSnapshot) { if (draftWritten) removeDraft(); return; }
    if (raw === lastDraftRaw && draftWritten) return; // nada mudou desde o último rascunho
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ name: $('#docName').textContent, localId: currentLocalProjectId, project: compactProject(project) }));
      draftWritten = true; lastDraftRaw = raw;
    } catch {
      if (!draftWarned) { draftWarned = true; alert('Não foi possível salvar automaticamente: o armazenamento local está cheio.'); }
    }
  }

  function restoreDraft(draft) {
    const p = draft.project;
    const nextFrames = p.frames.map(f => ({ meta: f.meta.map(l => ({ ...l })), layers: f.layers.map(b64 => base64ToImage(b64, p.width, p.height)), skeleton: copyPose(f.skeleton) }));
    frames = nextFrames;
    activeFrame = activeLayer = 0;
    layers = frames[0].meta;
    applyActiveLayerOpacity();
    canvas.width = composite.width = p.width;
    canvas.height = composite.height = p.height;
    ctx.putImageData(activeImage(), 0, 0);
    $('#widthInput').value = p.width;
    $('#heightInput').value = p.height;
    $('#fps').value = p.fps || 8;
    if (typeof rigLoad === 'function') rigLoad(p.rig);
    $('#primaryColor').value = p.primaryColor;
    $('#secondaryColor').value = p.secondaryColor;
    $('#docName').textContent = draft.name;
    currentLocalProjectId = draft.localId;
    setZoom(Math.min(12, Math.max(2, Math.floor(480 / Math.max(p.width, p.height)))));
    renderLayers();
    renderComposite();
    renderFrames();
    lastSavedProjectSnapshot = null; // restored work still counts as not saved
    draftWritten = true;
  }

  autoSaveToggle.checked = readSetting(AUTOSAVE_KEY) === 'on';
  autoSaveToggle.addEventListener('change', () => {
    writeSetting(AUTOSAVE_KEY, autoSaveToggle.checked ? 'on' : 'off');
    if (autoSaveToggle.checked) autoSaveDraft(); else removeDraft();
  });
  setInterval(autoSaveDraft, 3000);

  const openedByNewButton = new URLSearchParams(location.search).has('new');
  if (openedByNewButton) { try { history.replaceState(null, '', location.pathname); } catch {} }
  else if (autoSaveToggle.checked && readSetting(DRAFT_KEY)) {
    setTimeout(() => {
      try {
        const draft = JSON.parse(readSetting(DRAFT_KEY));
        if (confirm(`Recuperar o desenho não salvo “${draft.name}”?`)) restoreDraft(draft);
        else removeDraft();
      } catch (err) {
        alert(`Não foi possível recuperar o rascunho: ${err.message}`);
      }
    }, 100);
  }

// ===== Lembrar configurações (grade, máscara do Tile mode, camadas inativas) =====
(function rememberSettings() {
  const KEY = 'mirkonpixl.settings.v1', ids = ['gridWidth', 'gridHeight', 'gridColor', 'tileMaskOpacity', 'opacity'];
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch {}
  const save = () => {
    const out = {};
    ids.forEach(id => { out[id] = $('#' + id).value; });
    try { localStorage.setItem(KEY, JSON.stringify(out)); } catch {}
  };
  ids.forEach(id => {
    const el = $('#' + id);
    if (!el) return;
    const v = saved[id];
    if (typeof v === 'string' && v !== '') {
      el.value = v; // o navegador ajusta valores fora do limite
      el.dispatchEvent(new Event('input', { bubbles: true })); // aplica (redesenha a grade, atualiza o rótulo...)
    }
    el.addEventListener('input', save);
  });
})();

/* Painel Propriedades: recolher/abrir (lembra a escolha) */
(function(){const p=document.querySelector('.panel'),b=document.getElementById('docFold');if(!p||!b)return;const K='mirkonpixl.docFolded';const set=f=>{p.classList.toggle('folded',f);b.setAttribute('aria-expanded',String(!f));try{localStorage.setItem(K,f?'1':'0')}catch(e){}};try{if(localStorage.getItem(K)==='1')set(true)}catch(e){}b.onclick=()=>set(!p.classList.contains('folded'))})();
