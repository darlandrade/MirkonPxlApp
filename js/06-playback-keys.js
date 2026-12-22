  $('#newBtn').onclick = () => {  currentLocalProjectId = null;  window.open('index.html?new', '_blank', 'noopener,noreferrer');};
  function setPlaybackIcon(playing){const button=$('#playBtn');button.innerHTML=playing?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM15 5h4v14h-4z"/></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 12 7-12 7V5Z"/></svg>';button.title=playing?'Pausar':'Reproduzir';button.setAttribute('aria-label',button.title)}
  $('#playBtn').onclick=e=>{if(playback!==null){clearTimeout(playback);playback=null;playbackTick=null;setPlaybackIcon(false);ctx.putImageData(activeImage(),0,0);renderComposite();$$('.frame').forEach((f,j)=>f.classList.toggle('active',j===activeFrame));return}storeActive();canvas.style.visibility='hidden';setPlaybackIcon(true);let i=activeFrame;renderComposite(i,false,true);playbackDirection=activeFrame===playList().at(-1)?-1:1;playbackTick=()=>{if(playback===null)return;const list=playList();let at=list.indexOf(i);if(at<0)at=0;else if(pingPong&&list.length>1){at+=playbackDirection;if(at>=list.length-1){at=list.length-1;playbackDirection=-1}else if(at<=0){at=0;playbackDirection=1}}else{at=(at+1)%list.length}i=list[at];renderComposite(i,false,true);$$('.frame').forEach((f,j)=>f.classList.toggle('active',j===i));playback=setTimeout(playbackTick,1000/currentFps())};playback=setTimeout(playbackTick,1000/currentFps())};
  $('#onionBtn').onclick=()=>toggleOnionSkin();

  function updateOnionDirectionButton(){
    const button=$('#onionDirectionBtn'),previous=onionDirection==='previous';
    button.innerHTML=previous
    ?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5 7 12l7 7M7 12h13"/></svg>'
    :'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 5 7 7-7 7m7-7H4"/></svg>';
    button.title=`Onion skin: quadro ${previous?'anterior':'seguinte'} · clique para alternar`;
    button.setAttribute('aria-label',button.title);
  }
  $('#onionDirectionBtn').onclick=()=> {
    setOnionDirection(onionDirection==='previous'?'next':'previous');
  };
  updateOnionDirectionButton();
  $('#pingPongBtn').onclick=e=>{pingPong=!pingPong;e.currentTarget.classList.toggle('pingpong-active',pingPong);e.currentTarget.setAttribute('aria-pressed',String(pingPong));e.currentTarget.title=`PingPong ${pingPong?'ativado':'desativado'}`};
 
  document.addEventListener('keydown', e => {
  if (e.code === 'Space' && !['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)) {
    spaceDown = true;
    e.preventDefault();
    return;
  }
  const command = e.ctrlKey || e.metaKey;
  const key = e.key.toLowerCase();
  const historyShortcut = command && (key === 'z' || key === 'y');
  const typing = document.activeElement.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color])');
  if (['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName) && (!historyShortcut || typing)) return;

  if (!command && !e.altKey && e.key === '?' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
    e.preventDefault();
    document.querySelector('#shortcutsBtn')?.click();
    return;
  }
  
  if (!command && !e.altKey && !e.shiftKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable) {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const nextFrame = activeFrame + (e.key === 'ArrowLeft' ? -1 : 1);
      if (nextFrame >= 0 && nextFrame < frames.length) selectFrame(nextFrame);
      return;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    const nextLayer = activeLayer + (e.key === 'ArrowUp' ? -1 : 1);
    if (nextLayer >= 0 && nextLayer < layers.length) selectLayer(nextLayer);
    return;
    }
  }

  if (!command && !e.altKey && !e.shiftKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable && /^[1-9]$/.test(key)) {
    const paletteIndex = Number(key) - 1;
    if (paletteIndex < paletteValues.length) { e.preventDefault(); setPrimaryColor(paletteValues[paletteIndex]); return; }
  }

  if (!command && e.altKey && !['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) && !document.activeElement.isContentEditable && ['Minus', 'NumpadSubtract', 'Equal', 'NumpadAdd'].includes(e.code)) {
    e.preventDefault();
    adjustColorBrightness('primaryColor', e.code === 'Minus' || e.code === 'NumpadSubtract' ? -0.1 : 0.1);
    return;
  }

  if (!command && !e.altKey && !e.shiftKey && key === 'x') {
    $('#swapColors').click();
    return;
  }

  // ---- Atalhos extras ----
  {
    const tag = document.activeElement.tagName;
    const free = tag !== 'SELECT' && !document.activeElement.isContentEditable && !document.querySelector('dialog[open]');
    if (free && command && !e.shiftKey && !e.altKey && key === 'a') { // Ctrl+A: seleciona tudo
      e.preventDefault();
      const w = canvas.width, h = canvas.height;
      selection = { rect: [0, 0, w - 1, h - 1], points: Array.from({ length: w * h }, (_, i) => i) };
      drawSelection();
      return;
    }
    if (free && !command && !e.altKey) {
      if (!e.shiftKey && key === 'n') { e.preventDefault(); $('#addFrame').click(); return; } // novo quadro
      if (!e.shiftKey && (e.key === '[' || e.key === ']')) { // tamanho do pincel
        e.preventDefault();
        const s = $('#brushSize');
        s.value = Math.max(+s.min, Math.min(+s.max, +s.value + (e.key === ']' ? 1 : -1)));
        s.dispatchEvent(new Event('input', { bubbles: true }));
        return;
      }
      if (e.shiftKey && key === 'd') { e.preventDefault(); $('#duplicateFrame').click(); return; } // duplicar quadro
      if (e.shiftKey && key === 'g') { e.preventDefault(); $('#gridBtn').click(); return; } // grade
      if (e.shiftKey && key === 'h') { e.preventDefault(); document.querySelector('[data-transform="flipH"]')?.click(); return; }
      if (e.shiftKey && key === 'v') { e.preventDefault(); document.querySelector('[data-transform="flipV"]')?.click(); return; }
    }
  }

  const map = {
    p: 'pencil',
    e: 'eraser',
    b: 'fill',
    'shift+b': 'smartFill',
    l: 'line',
    r: 'rectangle',
    c: 'circle',
    g: 'picker',
    s: 'select',
    m: 'move',
    w: 'magic',
  };

  if (!command && !e.altKey) {
    const combo = `${e.shiftKey ? 'shift+' : ''}${key}`;
    if (map[combo]) {
      setTool(map[combo]);
      return;
    }
  }

  if (command && key === 'c' && selection) { e.preventDefault(); copyToClipboard(); return; }
  if (command && key === 'x' && selection) { e.preventDefault(); cutSelection(); return; }
  if (command && key === 'v' && selectionClipboard) { e.preventDefault(); pasteSelection(); return; }
  if (command && key === 'z' && !e.shiftKey) { e.preventDefault(); if (undo.length) restoreHistoryEntry(undo.pop(),redo); }
  if (command && key === 'z' && e.shiftKey) { e.preventDefault(); if (redo.length) restoreHistoryEntry(redo.pop(),undo); }
  if (command && key === 'y') { e.preventDefault(); if (redo.length) restoreHistoryEntry(redo.pop(),undo); }
  if (command && key === 's') { e.preventDefault(); $('#saveProjectBtn').click(); }
  if (e.key === 'Escape') { selection = null; drawSelection(); if (selectedFrames.size) { selectedFrames.clear(); renderFrames(); } }
  if (e.key === 'Delete' && selection && !layers[activeLayer].locked) {
    if (selection.rect) {
      const [x0, y0, x1, y1] = selection.rect;
      pushUndo();
      ctx.clearRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
    } else if (selection.points?.length) {
      pushUndo();
      const im = ctx.getImageData(0, 0, canvas.width, canvas.height);
      selection.points.forEach(i => im.data.fill(0, i * 4, i * 4 + 4));
      ctx.putImageData(im, 0, 0);
    }
    storeActive();
    selection = null;
    drawSelection();
    renderComposite();
    renderFrames();
  }
  const isEditable =
  ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName) ||
  document.activeElement.isContentEditable;
    if (!command && !e.altKey && !isEditable) {
      if (e.key === 'Home') {
      e.preventDefault();
      if (frames.length) selectFrame(0);
      return;
    }
    if (e.key === 'End') {
      e.preventDefault();
      if (frames.length) selectFrame(frames.length - 1);
      return;
    }
    if (e.key === '+' || e.code === 'NumpadAdd' || (key === '=' && e.shiftKey)) {
      e.preventDefault();
      adjustColorBrightness('primaryColor', 0.1);
      return;
    }
    if (e.key === '-' || e.code === 'Minus' || e.code === 'NumpadSubtract') {
      e.preventDefault();
      adjustColorBrightness('primaryColor', -0.1);
      return;
    }
  }
  // Ctrl + Enter (ou Cmd + Enter) para Play / Pause
  if (command && e.key === 'Enter') {
    e.preventDefault();
    $('#playBtn').click();
    return;
  }

  if (!command && !e.altKey && !e.shiftKey && !isEditable) {
    // Ativar / desativar Onion Skin com 'O'
    if (key === 'o') {
      e.preventDefault();
      toggleOnionSkin();
      return;
    }

    // Direção anterior com ','
    if (e.key === ',' || e.code === 'Comma') {
      e.preventDefault();
      setOnionDirection('previous');
      return;
    }

    // Direção posterior com '.'
    if (e.key === '.' || e.code === 'Period') {
      e.preventDefault();
      setOnionDirection('next');
      return;
    }
  }
  });
  window.addEventListener('beforeunload',e=>{cancelPointerGesture();autoSaveDraft();if(JSON.stringify(makeProjectData())!==lastSavedProjectSnapshot){e.preventDefault();e.returnValue=''}});
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
    if (document.querySelector('dialog[open]')) return;
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
    e.preventDefault();
    if (drawing || panning || !previousTool) return;
    setTool(previousTool);
  });
  document.addEventListener('keyup', e => {
    if (e.code === 'Space') spaceDown = false;
  });
  window.addEventListener('pointerup',()=>{strokeErase=false;activeCanvasPointerId=activeNavigatorPointerId=null});
  window.addEventListener('pointercancel',cancelPointerGesture);
  window.addEventListener('blur',cancelPointerGesture);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelPointerGesture();autoSaveDraft()}});
  $$('dialog').forEach(dialog=>{
    dialog.addEventListener('cancel',cancelPointerGesture);
    dialog.addEventListener('close',cancelPointerGesture);
    dialog.addEventListener('click',e=>{if(e.target===dialog){cancelPointerGesture();dialog.close()}});
  });

  document.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type === 'checkbox') {
      e.target.blur();
    }
  });
