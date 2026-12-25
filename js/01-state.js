  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const canvas = $('#canvas'), ctx = canvas.getContext('2d', { willReadFrequently: true });
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{if(e.button===2)strokeErase=true},true);
  canvas.addEventListener('pointerup',()=>setTimeout(()=>{strokeErase=false}));
  const composite = $('#composite'), comp = composite.getContext('2d');
  const tilePreview=$('#tilePreview'),tileCtx=tilePreview.getContext('2d');
  const overlay = $('#overlay'), over = overlay.getContext('2d');
  const selectionMask=$('#selectionMask'),selectionMaskCtx=selectionMask.getContext('2d');
  const shapePreview = $('#shapePreview'), preview = shapePreview.getContext('2d');
  const gridOverlay = $('#gridOverlay'), gridCtx = gridOverlay.getContext('2d');
  const gridPattern = $('#gridPattern');
  const cursorPreview = $('#cursorPreview'), cursorCtx = cursorPreview.getContext('2d');
  const wrap = $('.canvas-wrap'), stage = $('#stage');
  const navigatorCanvas=$('#navigatorCanvas'),navigatorCtx=navigatorCanvas.getContext('2d');
  let navigatorView=null,navigatorDrag=null;
  //let paletteValues = ['#a7f36b','#78d64a','#f1cf69','#f38b5f','#ed6785','#c28be9','#7a9cf2','#65d1cf','#f4f0df','#b4bac4','#626875','#30333a','#17191d','#ffffff','#bf6a43','#6b8c53'];
  let paletteValues = ['#000000', ];
  function statusNote(text){bigWarn(text);const m=document.getElementById('statusMain');if(m)m.style.color=''}
  function markPaletteSelection(){const p=$('#primaryColor').value.toLowerCase(),q=$('#secondaryColor').value.toLowerCase();document.querySelectorAll('#palette button[data-color]').forEach(b=>{b.classList.toggle('is-primary',b.dataset.color===p);b.classList.toggle('is-secondary',b.dataset.color===q)})}
  function addCurrentColorToPalette(){const color=$('#primaryColor').value.toLowerCase();if(paletteValues.includes(color)||paletteValues.length>=64)return;paletteValues.push(color);renderPalette()}
  function removePaletteColor(i){const removed=paletteValues[i];paletteValues.splice(i,1);if(removed)autoAddedPaletteColors=autoAddedPaletteColors.filter(c=>c!==removed);renderPalette()}
  function renderPalette(){const host=$('#palette');host.innerHTML='';paletteValues.forEach((color,i)=>{const b=document.createElement('button');b.type='button';b.style.background=color;b.dataset.index=i;b.dataset.color=color;b.draggable=true;if(i<9)b.dataset.shortcut=String(i+1);b.title=`${color.toUpperCase()}${i<9?` · tecla ${i+1}`:''}\nClique: cor principal · Botão direito: secundária\nShift+clique: remover · Arraste: reordenar`;b.onclick=e=>{if(e.shiftKey)removePaletteColor(Number(b.dataset.index));else setPrimaryColor(color)};b.oncontextmenu=e=>{e.preventDefault();setSecondaryColor(color)};b.ondragstart=e=>{e.dataTransfer.setData('text/plain',b.dataset.index);e.dataTransfer.effectAllowed='move'};b.ondragover=e=>{e.preventDefault();b.classList.add('drag-over')};b.ondragleave=()=>b.classList.remove('drag-over');b.ondrop=e=>{e.preventDefault();b.classList.remove('drag-over');const from=Number(e.dataTransfer.getData('text/plain')),to=Number(b.dataset.index);if(!Number.isInteger(from)||from===to||from<0||from>=paletteValues.length||to<0||to>=paletteValues.length)return;[paletteValues[from],paletteValues[to]]=[paletteValues[to],paletteValues[from]];renderPalette()};host.append(b)});
    if(paletteValues.length<64){const add=document.createElement('button');add.type='button';add.className='pal-add';add.textContent='+';add.title='Adicionar a cor principal à paleta';add.onclick=addCurrentColorToPalette;host.append(add)}
    markPaletteSelection()}
  renderPalette();
  const skel = { show: false, edit: false, selected: null, drag: null }; // change to var "var" if const bring any problem
  let layers = [{name:'Camada 1', visible:true, opacity:1,locked:false}];
  let frames = [{layers:layers.map(()=>newLayerImage()),meta:layers}], activeFrame = 0, activeLayer = 0;
  let tool = 'pencil', drawing = false, start = null, last = null, shapeEnd = null, zoom = 8, playback = null, playbackTick = null, playbackDirection = 1, pingPong = false, onion = false, onionDirection = 'previous', strokePath = [], pixelPerfectStroke = false, gridOn = false, tileMode = false, tileMaskOpacity = .3, mirrorMode = 'none';
  let undo = [], redo = [], selection = null, selectionClipboard = null, moveOrigin = null, moveGhost = null, moveGhostBounds = null, moveBaseImage = null, moveStarted = false, panX = 0, panY = 0, panning = false, panPoint = null, spaceDown = false;
  let strokeErase=false;
  const selectedLayers=new Set(); // camadas escolhidas juntas (Ctrl/Shift + clique) para transformar/centralizar como um só desenho
  function groupLayers(){return selectedLayers.size>1?[...selectedLayers].filter(i=>i<layers.length&&!layers[i].locked).sort((a,b)=>a-b):null}
  const selectedFrames=new Set(); // extra frames picked with Ctrl/Shift + click (the active one is always included)
  function isPicked(i){return i===activeFrame||selectedFrames.has(frames[i])}
  function playList(){const all=frames.map((_,i)=>i),picked=all.filter(isPicked);return picked.length>1?picked:all}
  function clickFrame(i,e){
    if(e.shiftKey){selectedFrames.clear();for(let j=Math.min(i,activeFrame);j<=Math.max(i,activeFrame);j++)selectedFrames.add(frames[j]);renderFrames();return}
    if(!e.ctrlKey&&!e.metaKey){selectFrame(i);return}
    if(i!==activeFrame){if(!selectedFrames.delete(frames[i]))selectedFrames.add(frames[i]);renderFrames();return}
    const next=frames.findIndex((f,j)=>j!==i&&selectedFrames.has(f));
    if(next<0)return;
    const keep=[...selectedFrames].filter(f=>f!==frames[i]);
    selectFrame(next);keep.forEach(f=>selectedFrames.add(f));renderFrames();
  }
  let previousTool=null;
  let inactiveLayerOpacity = 0.5;
  let currentLocalProjectId=null,selectedLocalProjectId=null,lastSavedProjectSnapshot=null,activeCanvasPointerId=null,activeNavigatorPointerId=null;
  function cancelPointerGesture(){const hadGesture=drawing||panning||!!moveBaseImage;if(moveBaseImage)ctx.putImageData(moveBaseImage,0,0);else if(drawing)ctx.putImageData(activeImage(),0,0);
    drawing=false;panning=false;panPoint=null;spaceDown=false;strokeErase=false;pixelPerfectStroke=false;strokePath=[];stage.classList.remove('panning');preview.clearRect(0,0,canvas.width,canvas.height);cursorCtx.clearRect(0,0,canvas.width,canvas.height);
    moveOrigin=null;moveGhost=null;moveGhostBounds=null;moveBaseImage=null;moveStarted=false;navigatorDrag=null;
    [[canvas,activeCanvasPointerId],[navigatorCanvas,activeNavigatorPointerId]].forEach(([element,pointerId])=>{if(pointerId!==null&&element.hasPointerCapture(pointerId)){try{element.releasePointerCapture(pointerId)}catch{}}});activeCanvasPointerId=activeNavigatorPointerId=null;
    if(hadGesture){renderComposite();drawSelection()}
  }
  function newLayerImage(w=canvas.width,h=canvas.height){return new ImageData(w,h)}
  function newFrame(copyMeta=true){return {layers:layers.map(()=>newLayerImage()),meta:copyMeta?layers.map(l=>({...l})):[]}}
  function activeImage(){return frames[activeFrame].layers[activeLayer]}
  function storeActive(){frames[activeFrame].layers[activeLayer]=ctx.getImageData(0,0,canvas.width,canvas.height)}
  function expandDocumentToFit(width,height){const nextWidth=Math.max(canvas.width,width),nextHeight=Math.max(canvas.height,height);if(nextWidth===canvas.width&&nextHeight===canvas.height)return false;storeActive();frames.forEach(frame=>{frame.layers=frame.layers.map(source=>{const expanded=new ImageData(nextWidth,nextHeight),copyWidth=Math.min(source.width,nextWidth)*4,copyHeight=Math.min(source.height,nextHeight);for(let y=0;y<copyHeight;y++)expanded.data.set(source.data.subarray(y*source.width*4,y*source.width*4+copyWidth),y*nextWidth*4);return expanded})});canvas.width=composite.width=nextWidth;canvas.height=composite.height=nextHeight;$('#widthInput').value=nextWidth;$('#heightInput').value=nextHeight;syncResizeState();ctx.putImageData(activeImage(),0,0);renderComposite();return true}
  function fitImageData(source,width,height){const fitted=new ImageData(width,height),copyWidth=Math.min(source.width,width)*4,copyHeight=Math.min(source.height,height);for(let y=0;y<copyHeight;y++)fitted.data.set(source.data.subarray(y*source.width*4,y*source.width*4+copyWidth),y*width*4);return fitted}
  function captureStructure(){storeActive();return {frames:frames.map(frame=>({meta:frame.meta.map(layer=>({...layer})),layers:frame.layers.slice(),skeleton:copyPose(frame.skeleton)})),activeFrame,activeLayer,width:canvas.width,height:canvas.height}}
  const BIG_LIMIT=512,BIG_MAX_LAYERS=8,BIG_UNDO=5;
  function isBig(w=canvas.width,h=canvas.height){return w>BIG_LIMIT||h>BIG_LIMIT}
  let bigMsgTimer=0;
  function bigWarn(text){const t=document.getElementById('statusMainText'),m=document.getElementById('statusMain');if(!t)return;t.textContent=text||'Você não pode fazer isso em imagens acima de 512×512';m.style.color='#ffb86b';clearTimeout(bigMsgTimer);bigMsgTimer=setTimeout(()=>{t.textContent='Pronto';m.style.color=''},4500)}
  function trimUndo(){const max=isBig()?BIG_UNDO:50;while(undo.length>max)undo.shift()}
  function pushStructureUndo(){undo.push({kind:'structure',state:captureStructure()});trimUndo();redo=[]}
  function pushUndo(){storeActive();undo.push({kind:'image',frameIndex:activeFrame,layerIndex:activeLayer,image:activeImage()});trimUndo();redo=[]}
  function centerLayerImage(image){const width=image.width,height=image.height,data=image.data;let left=width,top=height,right=-1,bottom=-1;for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(data[(y*width+x)*4+3]){if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y}if(right<left||bottom<top)return null;const offsetX=Math.round((width-(right-left+1))/2)-left,offsetY=Math.round((height-(bottom-top+1))/2)-top;if(offsetX===0&&offsetY===0)return null;const centered=new ImageData(width,height),startX=Math.max(0,-offsetX),endX=Math.min(width,width-offsetX),copyWidth=endX-startX;if(copyWidth<=0)return centered;for(let y=0;y<height;y++){const targetY=y+offsetY;if(targetY<0||targetY>=height)continue;const sourceStart=(y*width+startX)*4,targetStart=(targetY*width+startX+offsetX)*4;centered.data.set(data.subarray(sourceStart,sourceStart+copyWidth*4),targetStart)}return centered;}
  function offsetLayerImage(image,ox,oy){const w=image.width,h=image.height,out=new ImageData(w,h);for(let y=0;y<h;y++){const ty=y+oy;if(ty<0||ty>=h)continue;const sx0=Math.max(0,-ox),sx1=Math.min(w,w-ox);if(sx1<=sx0)continue;out.data.set(image.data.subarray((y*w+sx0)*4,(y*w+sx1)*4),(ty*w+sx0+ox)*4)}return out}
  function layersBounds(images){let l=Infinity,t=Infinity,r=-1,b=-1;images.forEach(img=>{const w=img.width,d=img.data;for(let i=3;i<d.length;i+=4)if(d[i]){const p=(i-3)>>2,x=p%w,y=(p/w)|0;if(x<l)l=x;if(x>r)r=x;if(y<t)t=y;if(y>b)b=y}});return r<l?null:[l,t,r,b]}
  // Centraliza o desenho como UMA imagem: o conjunto de camadas se move junto, sem empilhar as peças.
  function alignImageToCenter(scope){
    const group=groupLayers(),jobs=[];
    if(scope==='allFrames')frames.forEach((f,fi)=>jobs.push({fi,ls:f.layers.map((_,i)=>i)}));
    else if(scope==='allLayers')jobs.push({fi:activeFrame,ls:frames[activeFrame].layers.map((_,i)=>i)});
    else if(group)jobs.push({fi:activeFrame,ls:group});
    else jobs.push({fi:activeFrame,ls:[activeLayer]});
    storeActive();
    const changes=[];
    jobs.forEach(({fi,ls})=>{
      const f=frames[fi],visible=ls.filter(i=>f.meta[i]?.visible!==false||ls.length===1),bounds=layersBounds(visible.map(i=>f.layers[i]));
      if(!bounds)return;
      const w=canvas.width,h=canvas.height,ox=Math.round((w-(bounds[2]-bounds[0]+1))/2)-bounds[0],oy=Math.round((h-(bounds[3]-bounds[1]+1))/2)-bounds[1];
      if(!ox&&!oy)return;
      ls.forEach(i=>changes.push({fi,i,image:offsetLayerImage(f.layers[i],ox,oy)}));
    });
    if(!changes.length)return;
    if(scope==='active'&&!group)pushUndo();else pushStructureUndo();
    changes.forEach(({fi,i,image})=>{frames[fi].layers[i]=image});
    layers=frames[activeFrame].meta;ctx.putImageData(activeImage(),0,0);renderComposite();renderFrames();
  }
  function restoreStructure(state){selectedLayers.clear();frames=state.frames.map(frame=>({meta:frame.meta.map(layer=>({...layer})),layers:frame.layers.slice(),skeleton:copyPose(frame.skeleton)}));canvas.width=composite.width=state.width;canvas.height=composite.height=state.height;activeFrame=Math.max(0,Math.min(state.activeFrame,frames.length-1));layers=frames[activeFrame].meta;activeLayer=Math.max(0,Math.min(state.activeLayer,layers.length-1));ctx.putImageData(activeImage(),0,0);$('#widthInput').value=canvas.width;$('#heightInput').value=canvas.height;selection=null;drawSelection();setZoom(zoom);renderLayers();renderComposite();renderFrames()}
  function restoreHistoryEntry(entry,opposite){if(entry.kind==='structure'){opposite.push({kind:'structure',state:captureStructure()});restoreStructure(entry.state);return}storeActive();const {frameIndex,layerIndex}=entry;opposite.push({kind:'image',frameIndex,layerIndex,image:frames[frameIndex].layers[layerIndex]});activeFrame=frameIndex;layers=frames[activeFrame].meta;activeLayer=Math.min(layerIndex,layers.length-1);frames[frameIndex].layers[layerIndex]=entry.image;ctx.putImageData(activeImage(),0,0);selection=null;drawSelection();renderLayers();renderComposite();renderFrames()}
  function frameCanvas(index){const out=document.createElement('canvas');out.width=canvas.width;out.height=canvas.height;const c=out.getContext('2d'),meta=frames[index].meta;for(let i=frames[index].layers.length-1;i>=0;i--){if(!meta[i]?.visible)continue;const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;temp.getContext('2d').putImageData(frames[index].layers[i],0,0);c.globalAlpha=1;c.drawImage(temp,0,0)}c.globalAlpha=1;return out}
  let shadeLive=null; // prévia ao vivo do sombreamento automático (usada pelo navegador)
  const navBase=document.createElement('canvas'),navBaseCtx=navBase.getContext('2d'); // composição sem onion skin, só para a prévia
  function renderComposite(frame=activeFrame,includeOnion=true,fullLayerOpacity=false){composite.width=canvas.width;composite.height=canvas.height;overlay.width=canvas.width;overlay.height=canvas.height;comp.clearRect(0,0,canvas.width,canvas.height);navBase.width=canvas.width;navBase.height=canvas.height;over.clearRect(0,0,canvas.width,canvas.height);const onionFrame=activeFrame+(onionDirection==='previous'?-1:1);if(includeOnion&&onion&&frame===activeFrame&&onionFrame>=0&&onionFrame<frames.length){const ghost=frameCanvas(onionFrame),tint=document.createElement('canvas');tint.width=canvas.width;tint.height=canvas.height;const tc=tint.getContext('2d');tc.drawImage(ghost,0,0);tc.globalCompositeOperation='source-in';tc.fillStyle=onionDirection==='previous'?'#751179':'#08751a';tc.fillRect(0,0,tint.width,tint.height);comp.globalAlpha=.5;comp.drawImage(tint,0,0);comp.globalAlpha=1}const editing=includeOnion&&frame===activeFrame;const frameMeta=frames[frame].meta;for(let i=frames[frame].layers.length-1;i>=0;i--){if(editing&&i<=activeLayer)continue;if(!frameMeta[i]?.visible)continue;const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;temp.getContext('2d').putImageData(frames[frame].layers[i],0,0);comp.globalAlpha=fullLayerOpacity?1:frameMeta[i].opacity;comp.drawImage(temp,0,0);navBaseCtx.globalAlpha=fullLayerOpacity?1:frameMeta[i].opacity;navBaseCtx.drawImage(temp,0,0)}navBaseCtx.globalAlpha=1;comp.globalAlpha=1;if(editing){for(let i=activeLayer-1;i>=0;i--){if(!frameMeta[i]?.visible)continue;const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;temp.getContext('2d').putImageData(frames[frame].layers[i],0,0);over.globalAlpha=frameMeta[i].opacity;over.drawImage(temp,0,0)}over.globalAlpha=1;canvas.style.opacity=frameMeta[activeLayer].opacity;canvas.style.visibility=playback===null&&frameMeta[activeLayer].visible?'visible':'hidden';overlay.style.visibility=playback===null?'visible':'hidden'}else overlay.style.visibility='hidden';drawNavigator();drawTileModePreview();drawSkeleton(frame,includeOnion);}
  function toggleOnionSkin() {onion = !onion;  const btn = $('#onionBtn');if (btn) btn.style.color = onion ? 'var(--green)' : '';renderComposite();}
  function setOnionDirection(direction) {if (direction !== 'previous' && direction !== 'next') return;onionDirection = direction;updateOnionDirectionButton();renderComposite();}
  function renderFrames(){const host=$('#frames');host.innerHTML='';frames.forEach((f,i)=>{const b=document.createElement('button');b.className='frame'+(i===activeFrame?' active':'');b.innerHTML=`<canvas width="${canvas.width}" height="${canvas.height}"></canvas><span>Quadro ${String(i+1).padStart(2,'0')}</span>`;const fc=b.querySelector('canvas'),fx=fc.getContext('2d');for(let j=f.layers.length-1;j>=0;j--){const meta=f.meta[j];if(!meta?.visible)continue;const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;temp.getContext('2d').putImageData(f.layers[j],0,0);fx.globalAlpha=meta.opacity;fx.drawImage(temp,0,0)}fx.globalAlpha=1;if(selectedFrames.size&&isPicked(i)){b.style.borderColor='var(--green)';b.style.background='#34422a'}b.title='Ctrl + clique: escolher vários quadros · Shift + clique: intervalo';b.onclick=e=>clickFrame(i,e);host.append(b)});updateDimensions()}
  function selectLayer(i) {if (i < 0 || i >= layers.length) return;storeActive();activeLayer = i;applyActiveLayerOpacity();ctx.putImageData(activeImage(), 0, 0);syncInactiveOpacityUi();renderLayers();renderComposite();}
  function selectFrame(i){selectedFrames.clear();selectedLayers.clear();storeActive();activeFrame=i;layers=frames[i].meta;activeLayer=Math.min(activeLayer,layers.length-1);applyActiveLayerOpacity();ctx.putImageData(activeImage(),0,0);selection=null;renderLayers();if(playback===null)renderComposite();renderFrames(); const frameEl = $('#frames')?.children[i];frameEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });}
  function renderLayers() {const host = $('#layers');host.innerHTML = '';layers.forEach((l, i) => {const row = document.createElement('div');row.className = 'layer' + (i === activeLayer ? ' active' : '') + (l.locked ? ' locked' : '') + (selectedLayers.size > 1 && selectedLayers.has(i) ? ' picked' : '');row.innerHTML = `<input class="layer-visible" type="checkbox" ${l.visible ? 'checked' : ''} aria-label="Mostrar camada"><div class="layer-thumb"></div><span class="layer-name" title="Duplo clique para renomear"></span><button class="layer-lock" title="${l.locked ? 'Desbloquear' : 'Bloquear'} camada" aria-label="${l.locked ? 'Desbloquear' : 'Bloquear'} camada">${l.locked ? '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></svg>'}</button><button class="layer-delete" title="Excluir camada" aria-label="Excluir camada"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M7 7l1 14h8l1-14M10 11v6m4-6v6"/></svg></button>`;
    row.querySelector('.layer-name').textContent = l.name;
    row.querySelector('.layer-visible').onchange = e => {l.visible = e.target.checked;renderComposite();renderFrames();};
    row.querySelector('.layer-lock').onclick = e => {e.stopPropagation();l.locked = !l.locked;renderLayers();};
    row.querySelector('.layer-name').ondblclick = e => { // renomear direto na camada (duplo clique)
      e.stopPropagation();
      const nameEl = e.currentTarget, input = document.createElement('input');
      input.className = 'layer-name-input'; input.value = l.name; input.maxLength = 40;
      nameEl.replaceWith(input); input.focus(); input.select();
      let done = false;
      const finish = ok => { if (done) return; done = true; if (ok && input.value.trim()) l.name = input.value.trim(); renderLayers(); };
      input.onkeydown = ev => { ev.stopPropagation(); if (ev.key === 'Enter') finish(true); else if (ev.key === 'Escape') finish(false); };
      input.onblur = () => finish(true);
      input.ondblclick = ev => ev.stopPropagation();
    };
    row.querySelector('.layer-delete').onclick = e => {e.stopPropagation();if (layers.length === 1) return;pushStructureUndo();selectedLayers.clear();layers.splice(i, 1);frames[activeFrame].layers.splice(i, 1);activeLayer = Math.min(activeLayer, layers.length - 1);      applyActiveLayerOpacity();ctx.putImageData(activeImage(), 0, 0);      renderLayers();renderComposite();renderFrames();};
    row.onclick = e => {
      if (e.target.closest('button,input')) return;
      if (e.ctrlKey || e.metaKey) { // liga/desliga esta camada no grupo
        if (!selectedLayers.size) selectedLayers.add(activeLayer);
        if (selectedLayers.has(i)) selectedLayers.delete(i); else selectedLayers.add(i);
        if (selectedLayers.has(i)) selectLayer(i); else { const first = [...selectedLayers][0]; if (first !== undefined) selectLayer(first); else renderLayers(); }
        return;
      }
      if (e.shiftKey) { // intervalo da camada ativa até esta
        const lo = Math.min(activeLayer, i), hi = Math.max(activeLayer, i);
        selectedLayers.clear(); for (let k = lo; k <= hi; k++) selectedLayers.add(k);
        selectLayer(i);
        return;
      }
      if (i === activeLayer && !selectedLayers.size) return; // já ativa: não refaz a lista (permite o duplo clique de renomear)
      selectedLayers.clear(); selectLayer(i);
    };host.append(row);});host.querySelector('.layer.active')?.scrollIntoView({block:'nearest'});$('#layerCount').textContent = layers.length;syncInactiveOpacityUi();}
  function updateDimensions(){document.querySelector('.file-name .muted').textContent=`· ${canvas.width} × ${canvas.height} px`;document.querySelector('.statusbar span:last-child').textContent=`${canvas.width} × ${canvas.height} px`;shapePreview.width=gridOverlay.width=cursorPreview.width=canvas.width;shapePreview.height=gridOverlay.height=cursorPreview.height=canvas.height;drawGrid();updateColorSwatches();syncFpsDisplay();syncResizeState()}
  function currentFps(){return Math.max(1,Math.min(60,+$('#fps').value||8))}
  function syncFpsDisplay(){$('#fpsValue').textContent=currentFps()}
  function refreshFps(){syncFpsDisplay();if(playback!==null){clearTimeout(playback);playback=setTimeout(playbackTick,1000/currentFps())}}$('#fps').addEventListener('input',refreshFps);
  function setZoom(value){zoom=Math.max(2,Math.min(20,value));wrap.style.width=`${canvas.width*zoom}px`;wrap.style.height=`${canvas.height*zoom}px`;$('#zoomLabel').textContent=`${zoom*100}%`;drawGrid();drawNavigator();drawTileModePreview()}
  function setZoomAt(value,clientX,clientY){const nextZoom=Math.max(2,Math.min(20,value));if(nextZoom===zoom)return;const before=canvas.getBoundingClientRect(),pixelX=(clientX-before.left)/(before.width/canvas.width),pixelY=(clientY-before.top)/(before.height/canvas.height);setZoom(nextZoom);const after=canvas.getBoundingClientRect();panX+=clientX-(after.left+pixelX*(after.width/canvas.width));panY+=clientY-(after.top+pixelY*(after.height/canvas.height));wrap.style.transform=`translate(${panX}px,${panY}px)`;drawGrid();drawNavigator();drawTileModePreview()}
  function drawTileModePreview(){tilePreview.style.display=tileMode?'block':'none';if(!tileMode)return;const width=canvas.width*3,height=canvas.height*3;if(tilePreview.width!==width)tilePreview.width=width;if(tilePreview.height!==height)tilePreview.height=height;tileCtx.clearRect(0,0,width,height);for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){const x=(col+1)*canvas.width,y=(row+1)*canvas.height;tileCtx.globalAlpha=1;tileCtx.drawImage(composite,x,y);if(canvas.style.visibility!=='hidden'){tileCtx.globalAlpha=Number(canvas.style.opacity)||1;tileCtx.drawImage(canvas,x,y)}tileCtx.globalAlpha=1;tileCtx.drawImage(shapePreview,x,y);if(overlay.style.visibility!=='hidden')tileCtx.drawImage(overlay,x,y);if((col!==0||row!==0)&&tileMaskOpacity>0){tileCtx.fillStyle=`rgba(0,0,0,${tileMaskOpacity})`;tileCtx.fillRect(x,y,canvas.width,canvas.height)}}tileCtx.globalAlpha=1}
  function drawNavigator(){if(!navigatorCtx)return;const w=navigatorCanvas.width,h=navigatorCanvas.height,scale=Math.min((w-16)/canvas.width,(h-16)/canvas.height),drawW=canvas.width*scale,drawH=canvas.height*scale,x=(w-drawW)/2,y=(h-drawH)/2; navigatorCtx.clearRect(0,0,w,h);navigatorCtx.fillStyle='#272a30';navigatorCtx.fillRect(0,0,w,h);const check=Math.max(2,Math.min(8,Math.round(scale*4)));for(let cy=0;cy<drawH;cy+=check)for(let cx=0;cx<drawW;cx+=check){navigatorCtx.fillStyle=((Math.floor(cx/check)+Math.floor(cy/check))&1)?'#96999e':'#c4c6c8';navigatorCtx.fillRect(x+cx,y+cy,Math.min(check,drawW-cx),Math.min(check,drawH-cy))}navigatorCtx.imageSmoothingEnabled=false;navigatorCtx.globalAlpha=1;navigatorCtx.drawImage(navBase,x,y,drawW,drawH);if(canvas.style.visibility!=='hidden'){navigatorCtx.globalAlpha=Number(canvas.style.opacity)||1;navigatorCtx.drawImage(canvas,x,y,drawW,drawH);navigatorCtx.globalAlpha=1}if(shadeLive)navigatorCtx.drawImage(shadeLive,x,y,drawW,drawH);if(overlay.style.visibility!=='hidden')navigatorCtx.drawImage(overlay,x,y,drawW,drawH);const stageRect=stage.getBoundingClientRect(),artRect=canvas.getBoundingClientRect(),screenScaleX=artRect.width/canvas.width,screenScaleY=artRect.height/canvas.height,visibleLeft=Math.max(stageRect.left,artRect.left),visibleTop=Math.max(stageRect.top,artRect.top),visibleRight=Math.min(stageRect.right,artRect.right),visibleBottom=Math.min(stageRect.bottom,artRect.bottom),artLeft=Math.max(0,Math.min(canvas.width,(visibleLeft-artRect.left)/screenScaleX)),artTop=Math.max(0,Math.min(canvas.height,(visibleTop-artRect.top)/screenScaleY)),artRight=Math.max(artLeft,Math.min(canvas.width,(visibleRight-artRect.left)/screenScaleX)),artBottom=Math.max(artTop,Math.min(canvas.height,(visibleBottom-artRect.top)/screenScaleY)),vx=x+artLeft*scale,vy=y+artTop*scale,vw=(artRight-artLeft)*scale,vh=(artBottom-artTop)*scale;navigatorView={x,y,scale,screenScaleX,screenScaleY,viewport:{x:vx,y:vy,w:vw,h:vh}};navigatorCtx.fillStyle='rgba(167,243,107,.13)';navigatorCtx.fillRect(vx,vy,vw,vh);navigatorCtx.strokeStyle='#a7f36b';navigatorCtx.lineWidth=2;navigatorCtx.strokeRect(vx+1,vy+1,Math.max(0,vw-2),Math.max(0,vh-2));$('#navigatorDimensions').textContent=`${canvas.width} × ${canvas.height}`}
  function navigatorPoint(e){const r=navigatorCanvas.getBoundingClientRect();return{x:(e.clientX-r.left)*navigatorCanvas.width/r.width,y:(e.clientY-r.top)*navigatorCanvas.height/r.height}}
  function applyNavigatorPan(){wrap.style.transform=`translate(${panX}px,${panY}px)`;drawNavigator()}
    navigatorCanvas.addEventListener('pointerdown',e=>{e.preventDefault();activeNavigatorPointerId=e.pointerId;navigatorCanvas.setPointerCapture(e.pointerId);let p=navigatorPoint(e),v=navigatorView;if(!v)return;const r=v.viewport,inside=p.x>=r.x&&p.x<=r.x+r.w&&p.y>=r.y&&p.y<=r.y+r.h;if(!inside){const stageRect=stage.getBoundingClientRect(),artRect=canvas.getBoundingClientRect(),artX=Math.max(0,Math.min(canvas.width,(p.x-v.x)/v.scale)),artY=Math.max(0,Math.min(canvas.height,(p.y-v.y)/v.scale));panX+=stageRect.left+stageRect.width/2-(artRect.left+artX*v.screenScaleX);panY+=stageRect.top+stageRect.height/2-(artRect.top+artY*v.screenScaleY);applyNavigatorPan()}navigatorDrag={x:p.x,y:p.y,panX,panY,scale:v.scale,screenScaleX:v.screenScaleX,screenScaleY:v.screenScaleY}});
    navigatorCanvas.addEventListener('pointermove',e=>{if(!navigatorDrag)return;const p=navigatorPoint(e);panX=navigatorDrag.panX-(p.x-navigatorDrag.x)/navigatorDrag.scale*navigatorDrag.screenScaleX;panY=navigatorDrag.panY-(p.y-navigatorDrag.y)/navigatorDrag.scale*navigatorDrag.screenScaleY;applyNavigatorPan()});
    navigatorCanvas.addEventListener('pointerup',()=>{navigatorDrag=null;activeNavigatorPointerId=null});navigatorCanvas.addEventListener('pointercancel',cancelPointerGesture);navigatorCanvas.addEventListener('lostpointercapture',cancelPointerGesture);
    stage.addEventListener('pointermove',()=>{drawNavigator();drawTileModePreview()});stage.addEventListener('pointerdown',()=>{drawNavigator();drawTileModePreview()});stage.addEventListener('pointerup',()=>{drawNavigator();drawTileModePreview()});window.addEventListener('resize',()=>{drawNavigator();drawTileModePreview()});
  function drawGrid(){gridOverlay.width=canvas.width;gridOverlay.height=canvas.height;gridCtx.clearRect(0,0,canvas.width,canvas.height);const visible=gridOn&&zoom>=2;gridPattern.style.display=visible?'block':'none';if(visible){const cellW=Math.max(1,+$('#gridWidth').value||1),cellH=Math.max(1,+$('#gridHeight').value||1),rect=canvas.getBoundingClientRect(),stepX=rect.width/canvas.width*cellW,stepY=rect.height/canvas.height*cellH,color=$('#gridColor').value,rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)).join(',');gridPattern.style.backgroundSize=`${stepX}px ${stepY}px`;gridPattern.style.backgroundImage=`linear-gradient(to right, rgba(${rgb},.82) 1px, transparent 1px),linear-gradient(to bottom, rgba(${rgb},.82) 1px, transparent 1px)`}if(mirrorMode!=='none'){gridCtx.beginPath();gridCtx.strokeStyle='rgba(167,243,107,.9)';gridCtx.lineWidth=Math.max(.08,1/zoom);if(mirrorMode==='h'||mirrorMode==='both'){gridCtx.moveTo(canvas.width/2,0);gridCtx.lineTo(canvas.width/2,canvas.height)}if(mirrorMode==='v'||mirrorMode==='both'){gridCtx.moveTo(0,canvas.height/2);gridCtx.lineTo(canvas.width,canvas.height/2)}gridCtx.stroke()}}
