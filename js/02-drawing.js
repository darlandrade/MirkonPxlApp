  const toolIcons={pencil:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 4.2-1 10.9-10.9a2.1 2.1 0 0 0-3-3L5.2 16 4 20Z"/><path d="m14.8 6.2 3 3M4 20l4-1"/></svg>',eraser:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 17-3-3a2 2 0 0 1 0-2.8l7.2-7.3a2 2 0 0 1 2.9 0l6 6a2 2 0 0 1 0 2.9L15 19H9l-2-2Z"/><path d="m8 8 8 8M9 19h11"/></svg>',fill:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 8-8 8 8-8 8-8-8Z"/><path d="m12 4 8 8M4 12h16"/><path d="M19 18c0 1.1-.9 2-2 2s-2-.9-2-2 2-3.2 2-3.2 2 2.1 2 3.2Z"/></svg>',smartFill:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v16H4z"/><path d="M4 13h8v7H4z"/><path d="M16 3v5M13.5 5.5h5M17 12v3M15.5 13.5h3"/></svg>',line:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5"/><path d="M5 16v3h3M16 5h3v3"/></svg>',rectangle:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="1"/></svg>',circle:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/></svg>',picker:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6 4 4M5 19l3.5-.7L20 6.8 17.2 4 5.7 15.5 5 19Z"/><path d="m13 7 4 4"/></svg>',select:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4H5v3M16 4h3v3M19 16v3h-3M5 16v3h3" stroke-dasharray="2 2"/><path d="M9 9h6v6H9z"/></svg>',move:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 9 6h2v5H6V9l-3 3 3 3v-2h5v5H9l3 3 3-3h-2v-5h5v2l3-3-3-3v2h-5V6h2l-3-3Z"/></svg>',magic:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 20 11.5-11.5 4 4L8 24" transform="translate(0 -2)"/><path d="m16 3 .7 2.3L19 6l-2.3.7L16 9l-.7-2.3L13 6l2.3-.7L16 3ZM6 3l.5 1.5L8 5l-1.5.5L6 7l-.5-1.5L4 5l1.5-.5L6 3Z"/></svg>'};
  // ===== Seleção: retângulo ou laço =====
  let selectMode = 'rect', lasso = null, selSub = false, selBase = null; // selSub: botão direito remove da seleção
  try { if (localStorage.getItem('mirkonpixl.selectMode') === 'lasso') selectMode = 'lasso'; } catch {}
  function syncSelectModeUi() {
    const box = document.getElementById('selectModeToggle');
    if (!box) return;
    box.hidden = tool !== 'select';
    box.querySelectorAll('[data-select-mode]').forEach(b => {
      const on = b.dataset.selectMode === selectMode;
      b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on));
    });
  }
  document.querySelectorAll('[data-select-mode]').forEach(b => b.addEventListener('click', () => {
    selectMode = b.dataset.selectMode;
    try { localStorage.setItem('mirkonpixl.selectMode', selectMode); } catch {}
    syncSelectModeUi();
  }));
  function selectionToMask() { // seleção atual (retângulo, laço ou varinha) como conjunto de pixels
    if (!selection) return new Set();
    if (selection.mask) return new Set(selection.mask);
    if (selection.points?.length) return new Set(selection.points);
    const m = new Set();
    if (selection.rect) { const [x0, y0, x1, y1] = selection.rect; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.add(y * canvas.width + x); }
    return m;
  }
  function setSelectionMask(m) { selection = { points: [...m], mask: m }; drawSelection(); }
  function rectSubtract(p) {
    const x0 = Math.min(start.x, p.x), y0 = Math.min(start.y, p.y), x1 = Math.max(start.x, p.x), y1 = Math.max(start.y, p.y), m = new Set(selBase);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m.delete(y * canvas.width + x);
    setSelectionMask(m);
  }
  function finishSubtract() {
    if (selection && !selection.points.length) selection = null;
    selSub = false; selBase = null; drawSelection();
  }
  // pixels cujo centro está dentro do polígono (varredura por linhas) + os pixels do próprio traço
  function lassoMask(pts, base) {
    const mask = base ? new Set(base) : new Set(), w = canvas.width, h = canvas.height;
    pts.forEach(([x, y]) => mask.add(y * w + x));
    if (pts.length >= 3) {
      let minY = h, maxY = -1;
      pts.forEach(([, y]) => { minY = Math.min(minY, y); maxY = Math.max(maxY, y); });
      for (let y = minY; y <= maxY; y++) {
        const yc = y + .5, xs = [];
        for (let i = 0; i < pts.length; i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], y0 = ay + .5, y1 = by + .5;
          if ((y0 <= yc && y1 > yc) || (y1 <= yc && y0 > yc)) xs.push(ax + .5 + (yc - y0) * (bx - ax) / (y1 - y0));
        }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          for (let x = Math.max(0, Math.ceil(xs[k] - .5)); x <= Math.min(w - 1, Math.floor(xs[k + 1] - .5)); x++) mask.add(y * w + x);
        }
      }
    }
    return mask;
  }
  function lassoUpdate() {
    let mask;
    if (selSub) { mask = new Set(lasso.base); lassoMask(lasso.pts, null).forEach(i => mask.delete(i)); }
    else mask = lassoMask(lasso.pts, lasso.base);
    selection = { points: [...mask], mask };
    drawSelection();
  }
  function lassoStart(p, add) {
    lasso = { pts: [[p.x, p.y]], base: selSub ? selBase : (add && selection ? selectionToMask() : null) };
    lassoUpdate();
  }
  function lassoMove(p) {
    if (!lasso) return;
    const last = lasso.pts[lasso.pts.length - 1];
    if (last[0] === p.x && last[1] === p.y) return;
    lasso.pts.push([p.x, p.y]);
    lassoUpdate();
  }
  function lassoEnd() {
    if (!lasso) return;
    lassoUpdate();
    if (!selection.points.length) selection = null;
    lasso = null; selSub = false; selBase = null;
    drawSelection();
  }
  function setTool(name){if(name!==tool)previousTool=tool;tool=name;$$('.tool').forEach(b=>b.classList.toggle('active',b.dataset.tool===name));$('#toolName').textContent=$(`.tool[data-tool="${name}"] span`).textContent;$('.context-icon').innerHTML=toolIcons[name];syncShapeFillUi()}
  let fillShapes = false;
  const shapeFillToggle = $('#shapeFillToggle');
  const shapeFillButtons = $$('[data-shape-fill]');
  const shapeFillIcons = {
    outline: {
      rectangle: '<rect x="4" y="5" width="16" height="14" rx="1.5"/>',
      circle: '<circle cx="12" cy="12" r="7.5"/>',
    },
    fill: {
      rectangle: '<rect x="4" y="5" width="16" height="14" rx="1.5" fill="currentColor" stroke="none"/>',
      circle: '<circle cx="12" cy="12" r="7.5" fill="currentColor" stroke="none"/>',
    },
  };
  function syncShapeFillUi() {
    syncSelectModeUi();
    const isShapeTool = tool === 'rectangle' || tool === 'circle';
    if (shapeFillToggle) shapeFillToggle.hidden = !isShapeTool;
    if (!isShapeTool) return;

    const kind = tool === 'circle' ? 'circle' : 'rectangle';
    const outlineBtn = $('#shapeModeOutline');
    const fillBtn = $('#shapeModeFill');
    if (outlineBtn) outlineBtn.querySelector('svg').innerHTML = shapeFillIcons.outline[kind];
    if (fillBtn) fillBtn.querySelector('svg').innerHTML = shapeFillIcons.fill[kind];

    shapeFillButtons.forEach(btn => {
      const active = (btn.dataset.shapeFill === 'true') === fillShapes;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  shapeFillButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      fillShapes = btn.dataset.shapeFill === 'true';
      syncShapeFillUi();
      if (drawing && ['rectangle', 'circle'].includes(tool)) {
        renderShapePreview(shapeEnd || start);
      }
    });
  });
  function point(e){const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(canvas.width-1,Math.floor((e.clientX-r.left)/r.width*canvas.width))),y:Math.max(0,Math.min(canvas.height-1,Math.floor((e.clientY-r.top)/r.height*canvas.height)))}}
  function drawCursorPreview(p){cursorPreview.width=canvas.width;cursorPreview.height=canvas.height;cursorCtx.clearRect(0,0,canvas.width,canvas.height);if(!['pencil','eraser','line','rectangle','circle'].includes(tool)||layers[activeLayer].locked)return;const n=+$('#brushSize').value,offset=Math.floor((n-1)/2),color=tool==='eraser'?'#ff6b6b':$('#primaryColor').value;cursorCtx.fillStyle=color;cursorCtx.globalAlpha=.42;for(const [x,y] of mirroredPoints(p.x,p.y)){const left=x-offset,top=y-offset;cursorCtx.fillRect(left,top,n,n);cursorCtx.globalAlpha=.95;cursorCtx.strokeStyle='#111316';cursorCtx.lineWidth=Math.min(.2,.8/zoom);cursorCtx.strokeRect(left,top,n,n);cursorCtx.globalAlpha=.42}cursorCtx.globalAlpha=1}
  function clearCursorPreview(){cursorCtx.clearRect(0,0,cursorPreview.width,cursorPreview.height)}
  function hexRgb(hex){return [parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16),255]}
  function isSelected(x,y){if(!selection)return true;if(selection.rect){const [x0,y0,x1,y1]=selection.rect;return x>=x0&&x<=x1&&y>=y0&&y<=y1}return !selection.mask||selection.mask.has(y*canvas.width+x)}
  function mirroredPoints(x,y){const pts=[[x,y]],mx=canvas.width-1-x,my=canvas.height-1-y;if(mirrorMode==='h')pts.push([mx,y]);if(mirrorMode==='v')pts.push([x,my]);if(mirrorMode==='both')pts.push([mx,y],[x,my],[mx,my]);return [...new Map(pts.map(([a,b])=>[`${a},${b}`,[a,b]])).values()]}
  function paint(x,y,color=$('#primaryColor').value){if(!isSelected(x,y))return;if(strokeErase){erase(x,y);return}const n=+$('#brushSize').value;ctx.fillStyle=color;for(const [px,py] of mirroredPoints(x,y))if(isSelected(px,py))ctx.fillRect(px-Math.floor((n-1)/2),py-Math.floor((n-1)/2),n,n)}
  function erase(x,y){if(!isSelected(x,y))return;const n=+$('#brushSize').value;for(const [px,py] of mirroredPoints(x,y))if(isSelected(px,py))ctx.clearRect(px-Math.floor((n-1)/2),py-Math.floor((n-1)/2),n,n)}
  function drawLine(x0,y0,x1,y1,color,collect=false,previewOnly=false){color=$('#primaryColor').value;let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){if(!previewOnly)paint(x0,y0,color);if(collect&&(strokePath.length===0||strokePath.at(-1).x!==x0||strokePath.at(-1).y!==y0))strokePath.push({x:x0,y:y0});if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx}if(e<=dx){err+=dx;y0+=sy}}}
  function eraseLine(x0,y0,x1,y1){let dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1,err=dx+dy;while(true){erase(x0,y0);if(x0===x1&&y0===y1)break;const e=2*err;if(e>=dy){err+=dy;x0+=sx}if(e<=dx){err+=dx;y0+=sy}}}
  function fill(x,y){if(!isSelected(x,y))return;const im=ctx.getImageData(0,0,canvas.width,canvas.height),d=im.data,w=canvas.width,h=canvas.height,first=(y*w+x)*4,target=[...d.slice(first,first+4)],replacement=strokeErase?[0,0,0,0]:hexRgb($('#primaryColor').value);if(target.every((v,i)=>v===replacement[i]))return;const stack=[x+y*w];while(stack.length){const i=stack.pop(),p=i*4,px=i%w,py=(i/w)|0;if(i<0||i>=w*h||!isSelected(px,py)||d[p]!==target[0]||d[p+1]!==target[1]||d[p+2]!==target[2]||d[p+3]!==target[3])continue;d.set(replacement,p);if(px)stack.push(i-1);if(px<w-1)stack.push(i+1);if(py)stack.push(i-w);if(py<h-1)stack.push(i+w)}ctx.putImageData(im,0,0)}
  function smartFill(x,y){if(!isSelected(x,y))return;const im=ctx.getImageData(0,0,canvas.width,canvas.height),d=im.data,p=(y*canvas.width+x)*4,target=[...d.slice(p,p+4)],replacement=strokeErase?[0,0,0,0]:hexRgb($('#primaryColor').value);if(target.every((v,i)=>v===replacement[i]))return;for(let i=0;i<d.length;i+=4){const x=(i/4)%canvas.width|0,y=(i/4/canvas.width)|0;if(isSelected(x,y)&&d[i]===target[0]&&d[i+1]===target[1]&&d[i+2]===target[2]&&d[i+3]===target[3])d.set(replacement,i)}ctx.putImageData(im,0,0)}
  function pixelPerfectPoints(){const p=strokePath.filter((v,i,a)=>i===0||v.x!==a[i-1].x||v.y!==a[i-1].y),removed=new Set();for(let i=1;i<p.length-1;i++){const a=p[i-1],b=p[i],c=p[i+1],abx=b.x-a.x,aby=b.y-a.y,bcx=c.x-b.x,bcy=c.y-b.y;if(Math.abs(abx)+Math.abs(aby)!==1||Math.abs(bcx)+Math.abs(bcy)!==1||Math.abs(c.x-a.x)!==1||Math.abs(c.y-a.y)!==1)continue;let touchesRemoved=false;for(let oy=-1;oy<=1&&!touchesRemoved;oy++)for(let ox=-1;ox<=1;ox++)if(removed.has(`${b.x+ox},${b.y+oy}`)){touchesRemoved=true;break}if(!touchesRemoved)removed.add(`${b.x},${b.y}`)}return p.filter(v=>!removed.has(`${v.x},${v.y}`))}
  function renderPixelPerfectPreview(commit=false){preview.clearRect(0,0,canvas.width,canvas.height);const color=$('#primaryColor').value,points=pixelPerfectPoints();if(commit){for(const p of points)paint(p.x,p.y,color);return}preview.fillStyle=strokeErase?'#ff5656':color;preview.globalAlpha=strokeErase?.55:1;for(const p of points)for(const [x,y] of mirroredPoints(p.x,p.y))if(isSelected(x,y))preview.fillRect(x,y,1,1);preview.globalAlpha=1}
  function selectionBounds(){if(!selection)return null;if(selection.rect)return [...selection.rect];if(!selection.points?.length)return null;let x0=canvas.width,y0=canvas.height,x1=-1,y1=-1;for(const i of selection.points){const x=i%canvas.width,y=(i/canvas.width)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return [x0,y0,x1,y1]}
  function drawSelection(bounds=null){const box=$('#selectionOutline'),maskOutline=$('#selectionMaskOutline'),maskPath=maskOutline.firstElementChild;if(selectionMask.width!==canvas.width)selectionMask.width=canvas.width;if(selectionMask.height!==canvas.height)selectionMask.height=canvas.height;selectionMaskCtx.clearRect(0,0,canvas.width,canvas.height);selectionMask.hidden=true;maskPath.setAttribute('d','');maskOutline.setAttribute('viewBox',`0 0 ${canvas.width} ${canvas.height}`);if(!selection){box.hidden=true;maskOutline.hidden=true;return}let pointsSet=selection.mask;if(!pointsSet&&selection.points?.length)pointsSet=new Set(selection.points);if(!pointsSet&&selection.rect){const [rx0,ry0,rx1,ry1]=selection.rect,w=canvas.width,h=canvas.height;const x0=Math.max(0,Math.min(w-1,rx0)),y0=Math.max(0,Math.min(h-1,ry0));const x1=Math.max(0,Math.min(w-1,rx1)),y1=Math.max(0,Math.min(h-1,ry1));if(x1>=x0&&y1>=y0){pointsSet=new Set();for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)pointsSet.add(y*w+x);}}
    if(!bounds&&pointsSet?.size){const w=canvas.width,h=canvas.height,path=[];selectionMask.hidden=false;selectionMaskCtx.fillStyle='rgba(0,0,0,.48)';selectionMaskCtx.fillRect(0,0,w,h);selectionMaskCtx.globalCompositeOperation='destination-out';for(const index of pointsSet){const x=index%w,y=(index/w)|0;selectionMaskCtx.clearRect(x,y,1,1);if(y===0||!pointsSet.has(index-w))path.push(`M${x} ${y}h1`);if(x===w-1||!pointsSet.has(index+1))path.push(`M${x+1} ${y}v1`);if(y===h-1||!pointsSet.has(index+w))path.push(`M${x+1} ${y+1}h-1`);if(x===0||!pointsSet.has(index-1))path.push(`M${x} ${y+1}v-1`);}selectionMaskCtx.globalCompositeOperation='source-over';maskPath.setAttribute('d',path.join(''));maskOutline.hidden=false;box.hidden=true;return;}
    maskOutline.hidden=true;bounds=bounds||selectionBounds();if(!bounds){box.hidden=true;return}const [x0,y0,x1,y1]=bounds;if(x1<x0||y1<y0){box.hidden=true;return}box.hidden=false;box.style.left=`${x0/canvas.width*100}%`;box.style.top=`${y0/canvas.height*100}%`;box.style.width=`${(x1-x0+1)/canvas.width*100}%`;box.style.height=`${(y1-y0+1)/canvas.height*100}%`;}
  function buildMoveGhost(){const ghost=document.createElement('canvas');ghost.width=canvas.width;ghost.height=canvas.height;const g=ghost.getContext('2d');if(selection?.points?.length){const source=ctx.getImageData(0,0,canvas.width,canvas.height),image=new ImageData(canvas.width,canvas.height);for(const i of selection.points){const p=i*4;image.data.set(source.data.subarray(p,p+4),p)}g.putImageData(image,0,0);moveGhostBounds=selectionBounds()}else{const image=ctx.getImageData(0,0,canvas.width,canvas.height);g.putImageData(image,0,0);let x0=canvas.width,y0=canvas.height,x1=-1,y1=-1;for(let i=3;i<image.data.length;i+=4)if(image.data[i]){const pixel=(i-3)/4,x=pixel%canvas.width,y=(pixel/canvas.width)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}moveGhostBounds=x1>=x0&&y1>=y0?[x0,y0,x1,y1]:null}return ghost}
  function renderMovePreview(p){if(!moveGhost)return;const dx=p.x-moveOrigin.x,dy=p.y-moveOrigin.y;preview.clearRect(0,0,canvas.width,canvas.height);preview.globalAlpha=.68;preview.drawImage(moveGhost,dx,dy);preview.globalAlpha=1;let bounds=moveGhostBounds;if(bounds){bounds=[Math.max(0,bounds[0]+dx),Math.max(0,bounds[1]+dy),Math.min(canvas.width-1,bounds[2]+dx),Math.min(canvas.height-1,bounds[3]+dy)];drawSelection(bounds)}else drawSelection()}
  function updateColorSwatches(){[['primaryColor','.color-main','mainHexLabel'],['secondaryColor','.color-secondary','secHexLabel']].forEach(([id,selector,label])=>{document.querySelector(selector).style.setProperty('--swatch-color',$('#'+id).value);const l=document.getElementById(label);if(l)l.textContent=$('#'+id).value.toUpperCase()});markPaletteSelection()}
  function setPrimaryColor(color){$('#primaryColor').value=color;updateColorSwatches()}
  function setSecondaryColor(color){$('#secondaryColor').value=color;updateColorSwatches()}
  function adjustColorBrightness(inputId,amount){const input=$('#'+inputId),hex=input.value.slice(1),r=parseInt(hex.slice(0,2),16)/255,g=parseInt(hex.slice(2,4),16)/255,b=parseInt(hex.slice(4,6),16)/255,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;let h=0;if(delta){if(max===r)h=60*(((g-b)/delta)%6);else if(max===g)h=60*((b-r)/delta+2);else h=60*((r-g)/delta+4)}if(h<0)h+=360;const s=max===0?0:delta/max,v=Math.max(0,Math.min(1,max+amount)),c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let rgb=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];input.value='#'+rgb.map(channel=>Math.round((channel+m)*255).toString(16).padStart(2,'0')).join('');updateColorSwatches()}
    $$('[data-color-adjust]').forEach(button=>button.addEventListener('click',()=>adjustColorBrightness(button.dataset.colorAdjust,+button.dataset.brightness)));
  function constrainShapeEnd(to,shift){if(!shift||!['line','rectangle','circle'].includes(tool))return to;const dx=to.x-start.x,dy=to.y-start.y;if(tool==='line'){const distance=Math.round(Math.hypot(dx,dy));if(!distance)return to;const angle=Math.atan2(dy,dx),snapped=Math.round(angle/(Math.PI/4))*(Math.PI/4);return {x:start.x+Math.round(Math.cos(snapped)*distance),y:start.y+Math.round(Math.sin(snapped)*distance)}}const size=Math.max(Math.abs(dx),Math.abs(dy));return {x:start.x+(dx<0?-size:size),y:start.y+(dy<0?-size:size)}}
  function shapePixels(to){const x0=Math.min(start.x,to.x),x1=Math.max(start.x,to.x),y0=Math.min(start.y,to.y),y1=Math.max(start.y,to.y),points=[];if(tool==='line'){let x=start.x,y=start.y,dx=Math.abs(to.x-x),sx=x<to.x?1:-1,dy=-Math.abs(to.y-y),sy=y<to.y?1:-1,err=dx+dy;while(true){points.push([x,y]);if(x===to.x&&y===to.y)break;const e=2*err;if(e>=dy){err+=dy;x+=sx}if(e<=dx){err+=dx;y+=sy}}return points}if(tool==='rectangle'){for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(fillShapes||x===x0||x===x1||y===y0||y===y1)points.push([x,y]);return points}if(tool==='circle'){const rx=(x1-x0)/2,ry=(y1-y0)/2,cx=(x0+x1)/2,cy=(y0+y1)/2,inside=(x,y)=>((x-cx)/(rx||.5))**2+((y-cy)/(ry||.5))**2<=1.15;for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(inside(x,y)&&(fillShapes||!inside(x-1,y)||!inside(x+1,y)||!inside(x,y-1)||!inside(x,y+1)))points.push([x,y])}return points}
  function shape(to){for(const [x,y] of shapePixels(to))paint(x,y)}
  const shapeStamp=document.createElement('canvas'),shapeStampCtx=shapeStamp.getContext('2d');
  function renderShapePreview(to){shapePreview.width=canvas.width;shapePreview.height=canvas.height;preview.clearRect(0,0,canvas.width,canvas.height);const n=+$('#brushSize').value,o=Math.floor((n-1)/2);shapeStamp.width=canvas.width;shapeStamp.height=canvas.height;shapeStampCtx.fillStyle=strokeErase?'#ff5656':$('#primaryColor').value;for(const [x,y] of shapePixels(to)){if(!isSelected(x,y))continue;for(const [mx,my] of mirroredPoints(x,y))if(isSelected(mx,my))shapeStampCtx.fillRect(mx-o,my-o,n,n)}preview.globalAlpha=.62;preview.drawImage(shapeStamp,0,0);preview.globalAlpha=1}
  function floodSelect(x,y){const d=ctx.getImageData(0,0,canvas.width,canvas.height).data,w=canvas.width,h=canvas.height,idx=(y*w+x)*4,target=[...d.slice(idx,idx+4)],seen=new Uint8Array(w*h),stack=[x+y*w],points=[];while(stack.length){const i=stack.pop();if(i<0||i>=w*h||seen[i])continue;const p=i*4;if(d[p]!==target[0]||d[p+1]!==target[1]||d[p+2]!==target[2]||d[p+3]!==target[3])continue;seen[i]=1;points.push(i);const px=i%w,py=(i/w)|0;if(px)stack.push(i-1);if(px<w-1)stack.push(i+1);if(py)stack.push(i-w);if(py<h-1)stack.push(i+w)}return points}
  function copySelection(){if(!selection)return;const image=ctx.getImageData(0,0,canvas.width,canvas.height),pixels=[];selection.points.forEach(i=>{const p=i*4;pixels.push([i%canvas.width,(i/canvas.width)|0,...image.data.slice(p,p+4)])});return pixels}
  function moveSelection(dx,dy){if(!selection)return;const pixels=copySelection();pushUndo();const im=ctx.getImageData(0,0,canvas.width,canvas.height);selection.points.forEach(i=>im.data.fill(0,i*4,i*4+4));ctx.putImageData(im,0,0);pixels.forEach(([x,y,r,g,b,a])=>{const nx=x+dx,ny=y+dy;if(nx>=0&&ny>=0&&nx<canvas.width&&ny<canvas.height)ctx.putImageData(new ImageData(new Uint8ClampedArray([r,g,b,a]),1,1),nx,ny)});selection=null;storeActive();renderComposite();renderFrames()}
  function copyToClipboard(){if(!selection)return false;const bounds=selectionBounds();if(!bounds)return false;const [x0,y0,x1,y1]=bounds,w=x1-x0+1,h=y1-y0+1,source=ctx.getImageData(0,0,canvas.width,canvas.height),image=new ImageData(w,h),mask=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)if(isSelected(x,y)){const from=(y*canvas.width+x)*4,to=((y-y0)*w+(x-x0))*4;image.data.set(source.data.subarray(from,from+4),to);mask.push((y-y0)*w+(x-x0))}selectionClipboard={width:w,height:h,image,mask};return true}
  function cutSelection(){if(layers[activeLayer].locked||!copyToClipboard())return;pushUndo();const image=ctx.getImageData(0,0,canvas.width,canvas.height);for(const i of selection.points)image.data.fill(0,i*4,i*4+4);ctx.putImageData(image,0,0);storeActive();renderComposite();renderFrames()}
  function pasteSelection(){if(layers[activeLayer].locked||!selectionClipboard)return;const anchor=selectionBounds(),w=selectionClipboard.width,h=selectionClipboard.height,x=anchor?anchor[0]:Math.floor((canvas.width-w)/2),y=anchor?anchor[1]:Math.floor((canvas.height-h)/2);pushUndo();const temp=document.createElement('canvas');temp.width=w;temp.height=h;const t=temp.getContext('2d');t.putImageData(selectionClipboard.image,0,0);ctx.drawImage(temp,x,y);const points=[];for(const i of selectionClipboard.mask){const px=i%w+x,py=(i/w|0)+y;if(px>=0&&py>=0&&px<canvas.width&&py<canvas.height)points.push(py*canvas.width+px)}selection={points,mask:new Set(points)};storeActive();renderComposite();renderFrames();drawSelection();setTool('move')}

  canvas.addEventListener('pointerdown',e=>{e.preventDefault();activeCanvasPointerId=e.pointerId;canvas.setPointerCapture(e.pointerId);if(e.button===1||(e.button===0&&spaceDown)){panning=true;panPoint={x:e.clientX,y:e.clientY};stage.classList.add('panning');return}const p=point(e);clearCursorPreview();start=p;last=p;shapeEnd=p;drawing=true;if(tool==='picker'){const d=ctx.getImageData(p.x,p.y,1,1).data;setPrimaryColor('#'+[...d].slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join(''));drawing=false;return}if(layers[activeLayer].locked&&!['magic','picker'].includes(tool)){drawing=false;return}if (tool === 'fill' || tool === 'smartFill') {pushUndo();tool === 'fill' ? fill(p.x, p.y) : smartFill(p.x, p.y);storeActive();renderComposite();renderFrames();scheduleAutoPaletteSync();drawing = false;return;}const sub=e.button===2&&['select','magic'].includes(tool);if(sub&&!selection){drawing=false;return}selSub=sub;if(sub)selBase=selectionToMask();if(tool==='magic'){const points=floodSelect(p.x,p.y);if(selSub){const m=selBase;points.forEach(i=>m.delete(i));selSub=false;selBase=null;if(m.size)setSelectionMask(m);else{selection=null;drawSelection()}drawing=false;return}if(e.shiftKey&&selection?.points){selection.points=[...new Set([...selection.points,...points])];selection.mask=new Set(selection.points)}else selection={points,mask:new Set(points)};drawSelection();drawing=false;return}if(tool==='select'&&selectMode==='lasso'){lassoStart(p,e.shiftKey);return}if(tool==='select'&&selSub){return}if(tool==='select'){selection={rect:[p.x,p.y,p.x,p.y],points:[]};drawSelection();return}if(tool==='move'){drawing=false;moveOrigin=p;moveBaseImage=ctx.getImageData(0,0,canvas.width,canvas.height);moveGhost=buildMoveGhost();moveStarted=false;return}pushUndo();pixelPerfectStroke=tool==='pencil'&&!strokeErase&&$('#pixelPerfect').checked&&+$('#brushSize').value===1;strokePath=tool==='pencil'?[p]:[];if(tool==='pencil'){if(pixelPerfectStroke)renderPixelPerfectPreview();else paint(p.x,p.y)}if(tool==='eraser')erase(p.x,p.y)});
  canvas.addEventListener('pointermove',e=>{if(panning){panX+=e.clientX-panPoint.x;panY+=e.clientY-panPoint.y;panPoint={x:e.clientX,y:e.clientY};wrap.style.transform=`translate(${panX}px,${panY}px)`;return}const p=point(e);$('#coords').textContent=`x: ${p.x}   y: ${p.y}`;if(!drawing&&tool!=='move')drawCursorPreview(p);if(tool==='move'&&moveOrigin){if(p.x!==moveOrigin.x||p.y!==moveOrigin.y){if(!moveStarted){if(selection?.points?.length){const cleared=ctx.getImageData(0,0,canvas.width,canvas.height);for(const i of selection.points)cleared.data.fill(0,i*4,i*4+4);ctx.putImageData(cleared,0,0)}else ctx.clearRect(0,0,canvas.width,canvas.height);moveStarted=true}renderMovePreview(p)}return}if(tool==='select'&&drawing&&selectMode==='lasso'){lassoMove(p);return}if(tool==='select'&&drawing&&selSub){rectSubtract(p);return}if(tool==='select'&&drawing){const x0=Math.min(start.x,p.x),y0=Math.min(start.y,p.y),x1=Math.max(start.x,p.x),y1=Math.max(start.y,p.y);selection.rect=[x0,y0,x1,y1];drawSelection();return}if(!drawing)return;if(['line','rectangle','circle'].includes(tool)){shapeEnd=constrainShapeEnd(p,e.shiftKey);renderShapePreview(shapeEnd);return}if(tool==='pencil'){drawLine(last.x,last.y,p.x,p.y,$('#primaryColor').value,true,pixelPerfectStroke);last=p;if(pixelPerfectStroke)renderPixelPerfectPreview()}else if(tool==='eraser'){eraseLine(last.x,last.y,p.x,p.y);last=p}});
  canvas.addEventListener('pointerup',e=>{activeCanvasPointerId=null;if(tool!=='move'&&!panning&&!['picker','magic','select'].includes(tool))drawCursorPreview(point(e))});
  canvas.addEventListener('pointerleave',clearCursorPreview);
  canvas.addEventListener('pointerup',e=>{if(panning){panning=false;panPoint=null;drawing=false;stage.classList.remove('panning');return}const p=point(e);if(tool==='move'&&moveOrigin){if(!moveStarted){moveGhost=null;moveGhostBounds=null;moveBaseImage=null;moveOrigin=null;drawing=false;return}const dx=p.x-moveOrigin.x,dy=p.y-moveOrigin.y;undo.push({kind:'image',frameIndex:activeFrame,layerIndex:activeLayer,image:moveBaseImage});if(undo.length>50)undo.shift();redo=[];ctx.drawImage(moveGhost,dx,dy);preview.clearRect(0,0,canvas.width,canvas.height);moveGhost=null;moveGhostBounds=null;moveBaseImage=null;moveOrigin=null;moveStarted=false;selection=null;drawing=false;pixelPerfectStroke=false;storeActive();renderComposite();renderFrames();drawSelection();return}if(tool==='select'&&selectMode==='lasso'){lassoEnd();drawing=false;return}if(tool==='select'&&selSub){rectSubtract(p);finishSubtract();drawing=false;return}if(tool==='select'&&selection){const x0=Math.min(start.x,p.x),y0=Math.min(start.y,p.y),x1=Math.max(start.x,p.x),y1=Math.max(start.y,p.y);selection={rect:[x0,y0,x1,y1],points:Array.from({length:(x1-x0+1)*(y1-y0+1)},(_,i)=>(y0+Math.floor(i/(x1-x0+1)))*canvas.width+x0+i%(x1-x0+1))};drawing=false;drawSelection();return}if(drawing&&['line','rectangle','circle'].includes(tool)){shape(constrainShapeEnd(p,e.shiftKey));preview.clearRect(0,0,canvas.width,canvas.height)}if (drawing) {if (pixelPerfectStroke) renderPixelPerfectPreview(true);drawing = false;pixelPerfectStroke = false;preview.clearRect(0, 0, canvas.width, canvas.height);storeActive();renderComposite();renderFrames();scheduleAutoPaletteSync();}});
  canvas.addEventListener('pointercancel',cancelPointerGesture);
  canvas.addEventListener('lostpointercapture',cancelPointerGesture);
  $('#tools').onclick=e=>{const b=e.target.closest('[data-tool]');if(b)setTool(b.dataset.tool)};
  $('#brushSize').oninput=e=>$('#brushOut').textContent=`${e.target.value} px`;
  $('#primaryColor').addEventListener('input',updateColorSwatches);$('#secondaryColor').addEventListener('input',updateColorSwatches);
