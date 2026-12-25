  $('#zoomIn').onclick=()=>setZoom(zoom+1);$('#zoomOut').onclick=()=>setZoom(zoom-1);stage.addEventListener('wheel',e=>{e.preventDefault();setZoomAt(zoom+(e.deltaY<0?1:-1),e.clientX,e.clientY)},{passive:false});$('#resetView').onclick=()=>{panX=panY=0;wrap.style.transform='';setZoom(8)};$('#alignCenterBtn').onclick=e=>alignImageToCenter(e.shiftKey?'allFrames':(e.ctrlKey||e.metaKey)?'allLayers':'active');
  $('#gridBtn').onclick=e=>{gridOn=!gridOn;e.currentTarget.classList.toggle('grid-on',gridOn);$('#settingsGridToggle').checked=gridOn;drawGrid()};
  $('#settingsGridToggle').onchange=e=>{gridOn=e.target.checked;$('#gridBtn').classList.toggle('grid-on',gridOn);drawGrid()};
  const settingsPanel=$('#settingsPanel'),settingsBtn=$('#settingsBtn'),settingsControl=$('.settings-control');function closeSettings(){settingsPanel.hidden=true;settingsBtn.setAttribute('aria-expanded','false')}settingsBtn.onclick=()=>{settingsPanel.hidden=!settingsPanel.hidden;settingsBtn.setAttribute('aria-expanded',String(!settingsPanel.hidden))};$('#settingsClose').onclick=closeSettings;document.addEventListener('pointerdown',e=>{if(!settingsPanel.hidden&&!settingsControl.contains(e.target))closeSettings()});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!settingsPanel.hidden)closeSettings()});$$('[data-settings-tab]').forEach(tab=>tab.onclick=()=>{const page=tab.dataset.settingsTab;$$('[data-settings-tab]').forEach(b=>{b.classList.toggle('active',b===tab);b.setAttribute('aria-selected',String(b===tab))});$('#settingsGridPage').hidden=page!=='grid';$('#settingsTilePage').hidden=page!=='tile';$('#settingsLayerPage').hidden=page!=='layers'});
  $('#tileModeToggle').onchange=e=>{tileMode=e.target.checked;drawTileModePreview()};$('#tileMaskOpacity').oninput=e=>{tileMaskOpacity=+e.target.value;$('#tileMaskValue').textContent=tileMaskOpacity.toFixed(2);drawTileModePreview()};
  $$('.grid-presets button').forEach(b=>b.onclick=()=>{const [w,h]=b.dataset.gridSize.split(',').map(Number);$('#gridWidth').value=w;$('#gridHeight').value=h;drawGrid();$('#gridWidth').dispatchEvent(new Event('input',{bubbles:true}));$('#gridHeight').dispatchEvent(new Event('input',{bubbles:true}))});
  $('#gridWidth').addEventListener('input',drawGrid);$('#gridHeight').addEventListener('input',drawGrid);$('#gridColor').addEventListener('input',drawGrid);
  function setMirror(mode){mirrorMode=mode;[['mirrorH','h'],['mirrorV','v'],['mirrorD','both']].forEach(([id,m])=>$('#'+id).classList.toggle('mirror-active',mirrorMode===m));$('#mirrorOff').classList.toggle('mirror-active',mirrorMode==='none');drawGrid();if(pixelPerfectStroke)renderPixelPerfectPreview();if(drawing&&['line','rectangle','circle'].includes(tool))renderShapePreview(shapeEnd||start)}
  $('#mirrorH').onclick=()=>setMirror('h');$('#mirrorV').onclick=()=>setMirror('v');$('#mirrorD').onclick=()=>setMirror('both');$('#mirrorOff').onclick=()=>setMirror('none');
  $('#addFrame').onclick=()=>{if(isBig()){bigWarn();return}pushStructureUndo();const frame={meta:layers.map(l=>({...l})),layers:layers.map(()=>newLayerImage())};frames.splice(activeFrame+1,0,frame);selectFrame(activeFrame+1)};
  $('#duplicateFrame').onclick=()=>{if(isBig()){bigWarn();return}pushStructureUndo();const source=frames[activeFrame],copy={meta:source.meta.map(l=>({...l})),layers:source.layers.map(im=>new ImageData(new Uint8ClampedArray(im.data),canvas.width,canvas.height)),skeleton:copyPose(source.skeleton)};frames.splice(activeFrame+1,0,copy);selectFrame(activeFrame+1)};
  $('#deleteFrame').onclick=()=>{if(frames.length<2)return;pushStructureUndo();frames.splice(activeFrame,1);activeFrame=Math.max(0,activeFrame-1);layers=frames[activeFrame].meta;activeLayer=Math.min(activeLayer,layers.length-1);ctx.putImageData(activeImage(),0,0);renderLayers();renderComposite();renderFrames()};
  function shiftFrame(delta){const to=activeFrame+delta;if(to<0||to>=frames.length)return;pushStructureUndo();[frames[activeFrame],frames[to]]=[frames[to],frames[activeFrame]];activeFrame=to;layers=frames[to].meta;activeLayer=Math.min(activeLayer,layers.length-1);ctx.putImageData(activeImage(),0,0);renderLayers();renderComposite();renderFrames()}
  $('#frameLeft').onclick=()=>shiftFrame(-1);$('#frameRight').onclick=()=>shiftFrame(1);
  function shiftLayer(delta){const to=activeLayer+delta;if(to<0||to>=layers.length)return;pushStructureUndo();selectedLayers.clear();[layers[activeLayer],layers[to]]=[layers[to],layers[activeLayer]];[frames[activeFrame].layers[activeLayer],frames[activeFrame].layers[to]]=[frames[activeFrame].layers[to],frames[activeFrame].layers[activeLayer]];activeLayer=to;ctx.putImageData(activeImage(),0,0);renderLayers();renderComposite();renderFrames()}
  $('#mergeLayerDown').onclick = () => {
  selectedLayers.clear();
  if (activeLayer >= layers.length - 1) return; // já está na camada mais baixa
  const topLayer = layers[activeLayer];
  const bottomLayer = layers[activeLayer + 1];
  if (topLayer?.locked || bottomLayer?.locked) return;

  pushStructureUndo();

  const frameImages = frames[activeFrame].layers;
  const topImg = frameImages[activeLayer];
  const bottomImg = frameImages[activeLayer + 1];

  const outCanvas = document.createElement('canvas');
  outCanvas.width = canvas.width;
  outCanvas.height = canvas.height;
  const octx = outCanvas.getContext('2d');

  const drawLayerData = (imageData, opacity) => {
    const temp = document.createElement('canvas');
    temp.width = canvas.width;
    temp.height = canvas.height;
    temp.getContext('2d').putImageData(imageData, 0, 0);
    octx.globalAlpha = Math.max(0, Math.min(1, opacity ?? 1));
    octx.drawImage(temp, 0, 0);
  };

  // A opacidade reduzida das layers inativas é apenas visual; a mesclagem usa ambas a 100%.
  drawLayerData(bottomImg, 1);
  drawLayerData(topImg, 1);
  octx.globalAlpha = 1;

  frameImages[activeLayer + 1] = octx.getImageData(0, 0, canvas.width, canvas.height);
  frameImages.splice(activeLayer, 1);
  layers.splice(activeLayer, 1);
  applyActiveLayerOpacity();

  ctx.putImageData(activeImage(), 0, 0);
  renderLayers();
  renderComposite();
  renderFrames();
  };
  $('#layerUp').onclick=()=>shiftLayer(-1);$('#layerDown').onclick=()=>shiftLayer(1);
  $('#toggleOtherLayers').onclick = () => {const others = layers.filter((_, i) => i !== activeLayer);const show = !others.some(l => l.visible); // all hidden? then show
  others.forEach(l => l.visible = show);renderLayers();renderComposite();renderFrames();};
  function applyActiveLayerOpacity() {layers.forEach((layer, index) => {layer.opacity = index === activeLayer ? 1 : inactiveLayerOpacity;});}
  function syncInactiveOpacityUi() {const pct = Math.round(inactiveLayerOpacity * 100);$('#opacity').value = pct;$('#opacityOut').textContent = pct + '%';}
  $('#addLayer').onclick=()=>{if(isBig()&&layers.length>=BIG_MAX_LAYERS){bigWarn('Máximo de 8 camadas em imagens acima de 512×512');return}pushStructureUndo();selectedLayers.clear();layers.unshift({name:`Camada ${layers.length+1}`,visible:true,opacity:1,locked:false});frames[activeFrame].layers.unshift(newLayerImage());activeLayer=0;applyActiveLayerOpacity();ctx.putImageData(activeImage(),0,0);renderLayers();renderComposite();renderFrames()};
  $('#duplicateLayer').onclick=()=>{if(isBig()&&layers.length>=BIG_MAX_LAYERS){bigWarn('Máximo de 8 camadas em imagens acima de 512×512');return}pushStructureUndo();selectedLayers.clear();const source=frames[activeFrame].layers[activeLayer],meta={...layers[activeLayer],name:`${layers[activeLayer].name} cópia`,locked:false,rigId:undefined};layers.splice(activeLayer+1,0,meta);frames[activeFrame].layers.splice(activeLayer+1,0,new ImageData(new Uint8ClampedArray(source.data),canvas.width,canvas.height));activeLayer++;applyActiveLayerOpacity();ctx.putImageData(activeImage(),0,0);renderLayers();renderComposite();renderFrames()};
  $('#cloneLayerToFrames').onclick=()=>{if(frames.length<2)return;pushStructureUndo();selectedLayers.clear();const sourceMeta={...frames[activeFrame].meta[activeLayer],locked:false},sourcePixels=new Uint8ClampedArray(frames[activeFrame].layers[activeLayer].data);frames.forEach((frame,frameIndex)=>{if(frameIndex===activeFrame)return;const insertAt=Math.min(activeLayer,frame.layers.length);frame.layers.splice(insertAt,0,new ImageData(new Uint8ClampedArray(sourcePixels),canvas.width,canvas.height));frame.meta.splice(insertAt,0,{...sourceMeta})});layers=frames[activeFrame].meta;ctx.putImageData(activeImage(),0,0);renderLayers();renderComposite();renderFrames()};
  $('#opacity').oninput = e => {const pct = Math.max(0, Math.min(100, +e.target.value || 0));$('#opacityOut').textContent = pct + '%';inactiveLayerOpacity = pct / 100;applyActiveLayerOpacity();renderComposite();renderFrames();};
  $$('.anchor-option').forEach(button=>button.onclick=()=>{$$('.anchor-option').forEach(option=>{const active=option===button;option.classList.toggle('active',active);option.setAttribute('aria-pressed',String(active))})});
  $('#resizeBtn').onclick=()=>{syncResizeState();const w=Math.max(1,Math.min(1024,Math.round(+$('#widthInput').value||1))),h=Math.max(1,Math.min(1024,Math.round(+$('#heightInput').value||1))),oldW=canvas.width,oldH=canvas.height,anchor=$('.anchor-option.active')?.dataset.anchor||'top-left';if(w===oldW&&h===oldH)return;if(isBig(w,h)&&frames.length>1){bigWarn('Com vários quadros o limite é 512×512. Apague os quadros extras antes.');return}pushStructureUndo();$('#widthInput').value=w;$('#heightInput').value=h;storeActive();frames.forEach(f=>f.layers=f.layers.map(image=>{const src=document.createElement('canvas');src.width=oldW;src.height=oldH;src.getContext('2d').putImageData(image,0,0);const out=document.createElement('canvas');out.width=w;out.height=h;const ox=out.getContext('2d');ox.imageSmoothingEnabled=false;const dx=anchor.endsWith('left')?0:anchor.endsWith('right')?w-oldW:Math.floor((w-oldW)/2),dy=anchor.startsWith('top')?0:anchor.startsWith('bottom')?h-oldH:Math.floor((h-oldH)/2);ox.drawImage(src,dx,dy);return ox.getImageData(0,0,w,h)}));canvas.width=w;canvas.height=h;composite.width=w;composite.height=h;syncResizeState();ctx.putImageData(activeImage(),0,0);setZoom(zoom);renderComposite();renderFrames()};
  // Virar / girar: com várias camadas escolhidas, todas recebem a MESMA transformação (como um só desenho).
  function transform(type,scope){
    let group=groupLayers();
    if(scope==='allLayers'||scope==='allFrames')group=null;
    if(!scope&&!group&&layers[activeLayer]?.locked)return;
    if(group&&!group.length)return;
    const hasSelection=!!(selection?.points?.length||selection?.rect),bounds=hasSelection?selectionBounds():[0,0,canvas.width-1,canvas.height-1];
    if(!bounds)return;
    const [x0,y0,x1,y1]=bounds,boxW=x1-x0+1,boxH=y1-y0+1,rotate=type==='rotateL'||type==='rotateR',outW=rotate?boxH:boxW,outH=rotate?boxW:boxH;
    const targetX=rotate?Math.floor(x0+boxW/2-outW/2):x0,targetY=rotate?Math.floor(y0+boxH/2-outH/2):y0;
    let sourcePoints;
    if(selection?.points?.length)sourcePoints=[...selection.points];
    else if(selection?.rect){sourcePoints=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)sourcePoints.push(y*canvas.width+x)}
    else sourcePoints=Array.from({length:canvas.width*canvas.height},(_,i)=>i);
    const apply=image=>{
      const transformed=new ImageData(outW,outH),next=[];
      for(const index of sourcePoints){const sx=index%canvas.width,sy=(index/canvas.width)|0;if(sx<x0||sx>x1||sy<y0||sy>y1)continue;const lx=sx-x0,ly=sy-y0;let tx,ty;if(type==='flipH'){tx=boxW-1-lx;ty=ly}else if(type==='flipV'){tx=lx;ty=boxH-1-ly}else if(type==='rotateR'){tx=boxH-1-ly;ty=lx}else{tx=ly;ty=boxW-1-lx}const dx=targetX+tx,dy=targetY+ty,p=index*4;if(dx<0||dy<0||dx>=canvas.width||dy>=canvas.height)continue;transformed.data.set(image.data.subarray(p,p+4),(ty*outW+tx)*4);image.data.fill(0,p,p+4);next.push(dy*canvas.width+dx)}
      const off=document.createElement('canvas');off.width=canvas.width;off.height=canvas.height;const oc=off.getContext('2d');oc.putImageData(image,0,0);
      const temp=document.createElement('canvas');temp.width=outW;temp.height=outH;temp.getContext('2d').putImageData(transformed,0,0);oc.drawImage(temp,targetX,targetY);
      return{image:oc.getImageData(0,0,canvas.width,canvas.height),next};
    };
    let nextPoints=[];
    if(scope||group){
      storeActive();pushStructureUndo();
      const jobs=[];
      if(scope==='allFrames')frames.forEach((f,fi)=>f.layers.forEach((_,li)=>{if(!f.meta?.[li]?.locked)jobs.push([fi,li])}));
      else if(scope==='allLayers')frames[activeFrame].layers.forEach((_,li)=>{if(!frames[activeFrame].meta?.[li]?.locked)jobs.push([activeFrame,li])});
      else group.forEach(li=>jobs.push([activeFrame,li]));
      jobs.forEach(([fi,li])=>{const r=apply(new ImageData(new Uint8ClampedArray(frames[fi].layers[li].data),canvas.width,canvas.height));frames[fi].layers[li]=r.image;if(fi===activeFrame)nextPoints=r.next});
      ctx.putImageData(activeImage(),0,0);
    }else{
      pushUndo();
      const r=apply(ctx.getImageData(0,0,canvas.width,canvas.height));ctx.putImageData(r.image,0,0);nextPoints=r.next;storeActive();
    }
    if(hasSelection){selection={points:nextPoints,mask:new Set(nextPoints)};drawSelection()}
    renderComposite();renderFrames()
  }
  $$('.transform-grid button').forEach(b=>b.onclick=e=>transform(b.dataset.transform,e.shiftKey?'allFrames':(e.ctrlKey||e.metaKey)?'allLayers':null));


  const colorShiftBtn = $('#colorShiftBtn'), colorShiftPanel = $('#colorShiftPanel'), shiftToleranceInput = $('#shiftTolerance');
  let toolBeforePick = null;
  const EYEDROPPER_CURSOR = (() => {
    const p = '<path d="m2 22 1-1h3l9-9M3 21v-3l9-9m3-3 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g stroke="#fff" stroke-width="4.2">${p}</g><g stroke="#111" stroke-width="1.8">${p}</g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 2 22, crosshair`;
  })();

  function placeColorShiftPanel() { // abre à esquerda do botão "Trocar cor"
    if (colorShiftPanel.hidden) return;
    const r = colorShiftBtn.getBoundingClientRect(), w = colorShiftPanel.offsetWidth, h = colorShiftPanel.offsetHeight;
    colorShiftPanel.style.left = Math.max(8, r.left - w - 10) + 'px';
    colorShiftPanel.style.top = Math.max(8, Math.min(r.bottom - h, innerHeight - h - 8)) + 'px';
  }
  window.addEventListener('resize', placeColorShiftPanel);
  $('.rightbar')?.addEventListener('scroll', placeColorShiftPanel);

  let statusTimer = 0;
  function csStatus(msg, ok = false) { // aviso pequeno dentro do painel (não trava a tela)
    const el = $('#csStatus');
    el.textContent = msg; el.classList.toggle('ok', ok); el.hidden = false;
    placeColorShiftPanel();
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { el.hidden = true; placeColorShiftPanel(); }, 4000);
  }

  function startPicking() {
    toolBeforePick ??= tool;
    setTool('picker');
    canvas.style.cursor = EYEDROPPER_CURSOR;
    $('#shiftSourceColor').classList.add('picking');
    $('#shiftPickHint').hidden = false;
    placeColorShiftPanel();
  }
  function stopPicking() {
    if (!toolBeforePick) return;
    setTool(toolBeforePick);
    toolBeforePick = null;
    canvas.style.cursor = '';
    $('#shiftSourceColor').classList.remove('picking');
    $('#shiftPickHint').hidden = true;
    placeColorShiftPanel();
  }
  function closeColorShiftPanel() {
    stopPicking();
    colorShiftPanel.hidden = true;
    colorShiftBtn.setAttribute('aria-expanded', 'false');
  }
  colorShiftBtn.addEventListener('click', () => {
    if (!colorShiftPanel.hidden) return closeColorShiftPanel();
    colorShiftPanel.hidden = false;
    colorShiftBtn.setAttribute('aria-expanded', 'true');
    placeColorShiftPanel();
  });
  $('#colorShiftClose').addEventListener('click', closeColorShiftPanel);
  shiftToleranceInput.addEventListener('input', () => {
    $('#shiftToleranceOut').textContent = `${shiftToleranceInput.value}°`;
  });
  document.addEventListener('pointerdown', e => {
    if (!colorShiftPanel.hidden && !colorShiftPanel.contains(e.target) && !colorShiftBtn.contains(e.target) && !$('#colorHexEditor').contains(e.target)) closeColorShiftPanel();
  });
  // clicar na cor "De" liga o Conta-gotas
  $('#shiftSourceColor').addEventListener('click', e => { e.preventDefault(); startPicking(); });
  window.addEventListener('keydown', e => { // Esc cancela o Conta-gotas
    if (e.key !== 'Escape' || !toolBeforePick) return;
    e.preventDefault(); e.stopImmediatePropagation(); stopPicking();
  }, true);
  canvas.addEventListener('pointerdown', e => {
    if (!toolBeforePick || spaceDown) return;
    if (e.button === 2) { e.preventDefault(); e.stopImmediatePropagation(); return stopPicking(); } // botão direito cancela
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopImmediatePropagation(); // keeps the box open
    const p = point(e), [r, g, b, a] = ctx.getImageData(p.x, p.y, 1, 1).data;
    if (!a) return; // empty pixel, try again
    $('#shiftSourceColor').value = '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
    window.addEventListener('pointerup', stopPicking, { once: true });
  }, true);

  function rgbToHsv(r, g, b) {return hexToHsv('#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join(''));}

  function shiftImageDataColor(imageData, source, target, tolerance) {const d = imageData.data;const w = imageData.width;let changed = false;for (let i = 0; i < d.length; i += 4) {const x = (i / 4) % w;const y = Math.floor(i / 4 / w);if (!d[i + 3] || !isSelected(x, y)) continue;const hsv = rgbToHsv(d[i], d[i + 1], d[i + 2]);const diff = Math.abs(hsv.h - source.h);if (hsv.s < 0.12 || Math.min(diff, 360 - diff) > tolerance) continue;const hue = (hsv.h + target.h - source.h + 360) % 360;const sat = Math.min(1, hsv.s * target.s / source.s);const rgb = hexRgb(hsvToHex(hue, sat, hsv.v));for (let c = 0; c < 3; c++) {if (d[i + c] !== rgb[c]) changed = true;d[i + c] = rgb[c];}}return changed;}

  function applyLayerColorShift() {
    const allLayers = !!$('#shiftAllLayers')?.checked;
    const source = hexToHsv($('#shiftSourceColor').value);
    const target = hexToHsv($('#shiftTargetColor').value);
    if (source.s < 0.12) return csStatus('Escolha uma cor de origem que não seja cinza, preto ou branco.');
    const tolerance = +shiftToleranceInput.value;
    if (!allLayers) {if (layers[activeLayer].locked) return csStatus('A camada está bloqueada.');const image = ctx.getImageData(0, 0, canvas.width, canvas.height);if (!shiftImageDataColor(image, source, target, tolerance)) {return csStatus('Nenhum pixel mudou. Tente outra cor ou mais tolerância.');}pushUndo();ctx.putImageData(image, 0, 0);storeActive();renderComposite();renderFrames();csStatus('Cor trocada ✓', true);return;}
    storeActive();
    const frameImages = frames[activeFrame].layers;
    const candidates = [];
    for (let idx = 0; idx < frameImages.length; idx++) {if (layers[idx]?.locked) continue;      const copy = new ImageData(new Uint8ClampedArray(frameImages[idx].data), canvas.width, canvas.height);if (shiftImageDataColor(copy, source, target, tolerance)) {candidates.push({ idx, image: copy });}}

    if (!candidates.length) {return csStatus('Nenhum pixel mudou nas camadas desbloqueadas. Tente outra cor ou mais tolerância.');}

    pushStructureUndo();
    for (const { idx, image } of candidates) {frameImages[idx] = image;if (idx === activeLayer) ctx.putImageData(image, 0, 0);}
    renderComposite();
    renderFrames();
    csStatus('Cor trocada ✓', true);
  }       
  $('#applyColorShiftBtn').addEventListener('click', applyLayerColorShift);

  // ===== PIXEL NÍTIDO: reduz as cores escolhendo a melhor paleta para a imagem =====
  const CRISP_COLORS_KEY = 'mirkonpixl.crispColors';
  const crispColorsInput = $('#crispColors');
  try { const saved = parseInt(localStorage.getItem(CRISP_COLORS_KEY), 10); if (saved >= 2 && saved <= 64) crispColorsInput.value = saved; } catch {}
  $('#crispColorsOut').textContent = crispColorsInput.value;
  crispColorsInput.addEventListener('input', () => {
    $('#crispColorsOut').textContent = crispColorsInput.value;
    try { localStorage.setItem(CRISP_COLORS_KEY, crispColorsInput.value); } catch {}
  });

  const srgbToLinear = Float64Array.from({ length: 256 }, (_, v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  function toOklab(r, g, b) { // distância em Oklab combina com o que o olho percebe
    const lr = srgbToLinear[r], lg = srgbToLinear[g], lb = srgbToLinear[b];
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  }

  function countUniqueColors(imageData) {
    const d = imageData.data, colors = new Set();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) colors.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    return colors.size;
  }

  // Agrupa as cores parecidas (k-means em Oklab) e devolve um mapa cor -> cor da paleta.
  function buildReducedPalette(counts, maxColors) {
    const keys = [...counts.keys()], n = keys.length, map = new Map();
    if (n <= maxColors) { keys.forEach(k => map.set(k, k)); return map; }
    const L = new Float64Array(n), A = new Float64Array(n), B = new Float64Array(n), W = new Float64Array(n);
    keys.forEach((k, i) => { [L[i], A[i], B[i]] = toOklab(k >> 16, (k >> 8) & 255, k & 255); W[i] = Math.sqrt(counts.get(k)); });
    const k = maxColors, cl = new Float64Array(k), ca = new Float64Array(k), cb = new Float64Array(k), minD = new Float64Array(n).fill(Infinity);
    let next = 0; for (let i = 1; i < n; i++) if (W[i] > W[next]) next = i;
    for (let c = 0; c < k; c++) { // começa espalhando os centros pelas cores bem diferentes
      cl[c] = L[next]; ca[c] = A[next]; cb[c] = B[next];
      let best = -1, bestScore = -1;
      for (let i = 0; i < n; i++) { const d = (L[i] - cl[c]) ** 2 + (A[i] - ca[c]) ** 2 + (B[i] - cb[c]) ** 2; if (d < minD[i]) minD[i] = d; const score = minD[i] * W[i]; if (score > bestScore) { bestScore = score; best = i; } }
      next = best;
    }
    const assign = new Int32Array(n).fill(-1);
    for (let round = 0; round < 25; round++) {
      let moved = false;
      for (let i = 0; i < n; i++) {
        let best = 0, bestD = Infinity;
        for (let c = 0; c < k; c++) { const d = (L[i] - cl[c]) ** 2 + (A[i] - ca[c]) ** 2 + (B[i] - cb[c]) ** 2; if (d < bestD) { bestD = d; best = c; } }
        if (assign[i] !== best) { assign[i] = best; moved = true; }
      }
      if (!moved) break;
      const sl = new Float64Array(k), sa = new Float64Array(k), sb = new Float64Array(k), sw = new Float64Array(k);
      for (let i = 0; i < n; i++) { const c = assign[i]; sl[c] += L[i] * W[i]; sa[c] += A[i] * W[i]; sb[c] += B[i] * W[i]; sw[c] += W[i]; }
      for (let c = 0; c < k; c++) if (sw[c]) { cl[c] = sl[c] / sw[c]; ca[c] = sa[c] / sw[c]; cb[c] = sb[c] / sw[c]; }
    }
    const sr = new Float64Array(k), sg = new Float64Array(k), sbl = new Float64Array(k), sw = new Float64Array(k);
    keys.forEach((key, i) => { const c = assign[i], w = counts.get(key); sr[c] += (key >> 16) * w; sg[c] += ((key >> 8) & 255) * w; sbl[c] += (key & 255) * w; sw[c] += w; });
    keys.forEach((key, i) => { const c = assign[i]; map.set(key, (Math.round(sr[c] / sw[c]) << 16) | (Math.round(sg[c] / sw[c]) << 8) | Math.round(sbl[c] / sw[c])); });
    return map;
  }

  // Muda as imagens no lugar. Todas usam a mesma paleta. Devolve true se algo mudou.
  function crispImages(images, maxColors, alphaThreshold = 128) {
    const counts = new Map();
    for (const image of images) {
      const d = image.data, w = image.width;
      for (let i = 0; i < d.length; i += 4) {
        if (d[i + 3] < alphaThreshold || !isSelected((i / 4) % w, Math.floor(i / 4 / w))) continue;
        const key = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        counts.set(key, (counts.get(key) || 0) + 1);
      }
    }
    const palette = buildReducedPalette(counts, maxColors);
    let changed = false;
    for (const image of images) {
      const d = image.data, w = image.width;
      for (let i = 0; i < d.length; i += 4) {
        if (!isSelected((i / 4) % w, Math.floor(i / 4 / w))) continue;
        if (d[i + 3] < alphaThreshold) { // fiapos quase invisíveis somem
          if (d[i] || d[i + 1] || d[i + 2] || d[i + 3]) { d[i] = d[i + 1] = d[i + 2] = d[i + 3] = 0; changed = true; }
          continue;
        }
        const out = palette.get((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
        const r = out >> 16, g = (out >> 8) & 255, b = out & 255;
        if (d[i] !== r || d[i + 1] !== g || d[i + 2] !== b || d[i + 3] !== 255) { d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; changed = true; }
      }
    }
    return changed;
  }

  function applyCrispPixelCleanup() {
    const maxColors = +crispColorsInput.value, allLayers = !!$('#shiftAllLayers')?.checked;
    if (!allLayers) {
      if (layers[activeLayer]?.locked) return csStatus('A camada está bloqueada.');
      const image = ctx.getImageData(0, 0, canvas.width, canvas.height), before = countUniqueColors(image);
      if (!crispImages([image], maxColors)) return csStatus('Nenhum pixel mudou.');
      pushUndo(); ctx.putImageData(image, 0, 0); storeActive(); renderComposite(); renderFrames();
      csStatus(`Cores: antes ${before} → agora ${countUniqueColors(image)}`, true);
      return;
    }
    storeActive();
    const frameImages = frames[activeFrame].layers, copies = [];
    for (let idx = 0; idx < frameImages.length; idx++) if (!layers[idx]?.locked) copies.push({ idx, image: new ImageData(new Uint8ClampedArray(frameImages[idx].data), canvas.width, canvas.height) });
    const before = new Set(), after = new Set();
    copies.forEach(({ image }) => { const d = image.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) before.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); });
    if (!crispImages(copies.map(c => c.image), maxColors)) return csStatus('Nenhum pixel mudou nas camadas desbloqueadas.');
    copies.forEach(({ image }) => { const d = image.data; for (let i = 0; i < d.length; i += 4) if (d[i + 3]) after.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); });
    pushStructureUndo();
    for (const { idx, image } of copies) { frameImages[idx] = image; if (idx === activeLayer) ctx.putImageData(image, 0, 0); }
    renderComposite(); renderFrames();
    csStatus(`Cores: antes ${before.size} → agora ${after.size}`, true);
  }

  $('#crispPixelBtn')?.addEventListener('click', () => applyCrispPixelCleanup());

/* ===== Limpar camada / Limpar quadro ===== */
function clearActiveLayer(){
  if(layers[activeLayer].locked){bigWarn('A camada está bloqueada');return}
  pushUndo();ctx.clearRect(0,0,canvas.width,canvas.height);storeActive();
  renderLayers();renderComposite();renderFrames();statusNote('Camada limpa');
}
function clearActiveFrame(){
  storeActive();
  const targets=selectedFrames.size>1?[...selectedFrames,activeFrame].filter((v,i,a)=>a.indexOf(v)===i):[activeFrame];
  const jobs=[];targets.forEach(fi=>frames[fi]?.layers.forEach((_,li)=>{if(!frames[fi].meta[li]?.locked)jobs.push([fi,li])}));
  if(!jobs.length){bigWarn('Todas as camadas estão bloqueadas');return}
  pushStructureUndo();
  jobs.forEach(([fi,li])=>{frames[fi].layers[li]=new ImageData(canvas.width,canvas.height)});
  ctx.putImageData(activeImage(),0,0);
  renderLayers();renderComposite();renderFrames();statusNote(targets.length>1?'Quadros limpos':'Quadro limpo');
}
$('#clearLayerBtn').onclick=clearActiveLayer;
$('#clearFrameBtn').onclick=clearActiveFrame;
document.addEventListener('keydown',e=>{
  if(e.key!=='Delete'||selection||e.ctrlKey||e.metaKey||e.altKey)return;
  const t=document.activeElement;if(t&&(['INPUT','TEXTAREA','SELECT'].includes(t.tagName)||t.isContentEditable))return;
  if(document.querySelector('dialog[open]')||playback!==null)return;
  e.preventDefault();if(e.shiftKey)clearActiveFrame();else clearActiveLayer();
});
