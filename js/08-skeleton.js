  function copyPose(pose) { return (pose || []).map(j => ({ ...j })); }
  function pose() { return frames[activeFrame].skeleton || []; }
  const JOINT_DEFAULT_NAMES = { };
  function jointLabel(j) { return j.name || JOINT_DEFAULT_NAMES[j.id] || `Ponto ${j.id}`; }
  // o nome vale para o mesmo ponto em todos os quadros
  function renameJoint(id, name) {
    name = (name || '').trim().slice(0, 30);
    pushStructureUndo();
    frames.forEach(f => {
      if (!f.skeleton) return;
      f.skeleton = f.skeleton.map(j => {
        if (j.id !== id) return j;
        const { name: _old, ...rest } = j;
        return name ? { ...rest, name } : rest;
      });
    });
    refreshSkeleton();
    if (typeof renderRigPins === 'function') renderRigPins();
  }
  function syncSkelName() {
    const input = $('#skelName');
    if (!input) return;
    const j = pose().find(p => p.id === skel.selected);
    input.disabled = !(skel.edit && j);
    if (document.activeElement !== input) input.value = j ? jointLabel(j) : '';
  }

  function drawSkeleton(frame, live) {
    if (!skel) return;
    const svg = $('#skeletonLayer'), joints = frames[frame].skeleton || [];
    svg.setAttribute('viewBox', `0 0 ${canvas.width} ${canvas.height}`);
    svg.innerHTML = '';
    if (!skel.show || !live) return;
    const line = (a, b, color, size) => {
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      Object.entries({ x1: a.x + .5, y1: a.y + .5, x2: b.x + .5, y2: b.y + .5, stroke: color, 'stroke-width': size })
        .forEach(([k, v]) => el.setAttribute(k, v));
      svg.append(el);
    };
    joints.forEach(j => {
      const parent = joints.find(p => p.id === j.parentId);
      if (parent) line(parent, j, '#00c8ff', 2);
    });
    joints.forEach(j => line(j, j, skel.edit && j.id === skel.selected ? '#ffe600' : '#ff2bd6', 9));
    const sel = skel.edit && joints.find(j => j.id === skel.selected);
    if (sel) { // mostra o nome do ponto escolhido
      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'), fs = 12 / zoom;
      Object.entries({ x: sel.x + 1.2, y: sel.y - .8, 'font-size': fs, fill: '#ffe600', stroke: '#000', 'stroke-width': fs / 4, 'paint-order': 'stroke', 'font-family': 'DM Sans, sans-serif', 'font-weight': 600 })
        .forEach(([k, v]) => t.setAttribute(k, v));
      t.textContent = jointLabel(sel);
      svg.append(t);
    }
  }

  function refreshSkeleton() {
    $('#skelShow').classList.toggle('on', skel.show);
    $('#skelEdit').classList.toggle('on', skel.edit);
    $('#skeletonMenuBtn').classList.toggle('editing', skel.edit);
    syncSkeletonStatus();
    syncSkelName();
    if (skel.edit) clearCursorPreview();
    drawSkeleton(activeFrame, playback === null);
    if (typeof rigLive === 'function') rigLive();
    if (typeof renderRigPins === 'function') renderRigPins();
  }
  function changePose(joints) {
    pushStructureUndo();
    frames[activeFrame].skeleton = joints;
    skel.show = true;
    refreshSkeleton();
  }

  // MOUSE WHEEL SCROLL FRAMES
  const framesStrip = $('#frames');
  framesStrip?.addEventListener('wheel', e => {
    if (!framesStrip || framesStrip.scrollWidth <= framesStrip.clientWidth) return;

    const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (!delta) return;

    e.preventDefault();
    framesStrip.scrollLeft += delta;
  }, { passive: false });
 // =========

  function syncSkeletonStatus(showBlockedWarning) {
    const notice = $('#statusNotice');
    if (!notice) return;

    if (!skel.edit) {
      notice.hidden = true;
      notice.textContent = '';
      return;
    }

    notice.hidden = false;
    notice.textContent = 'Desative "Editar pose" no menu Esqueleto para desenhar.';
  } 

  function personPose() {
    // [id, parent, x, y] as parts of the canvas size
    return [
      [1, null, .50, .55], [2, 1, .50, .33], [3, 2, .50, .17],
      [4, 2, .38, .36], [5, 4, .30, .47], [6, 5, .26, .58],
      [7, 2, .62, .36], [8, 7, .70, .47], [9, 8, .74, .58],
      [10, 1, .42, .73], [11, 10, .40, .91],
      [12, 1, .58, .73], [13, 12, .60, .91]
    ].map(([id, parentId, x, y]) => ({
      id, parentId, x: Math.round(x * (canvas.width - 1)), y: Math.round(y * (canvas.height - 1))
    }));
  }

  // a joint plus everything hanging from it
  function family(joints, id) {
    const ids = new Set([id]);
    let size = 0;
    while (size !== ids.size) {
      size = ids.size;
      joints.forEach(j => { if (ids.has(j.parentId)) ids.add(j.id); });
    }
    return ids;
  }

  $('#skelShow').onclick = () => { skel.show = !skel.show; if (!skel.show) skel.edit = false; refreshSkeleton(); };
  $('#skelEdit').onclick = () => { skel.edit = !skel.edit; if (skel.edit) skel.show = true; refreshSkeleton(); };
  $('#skelPerson').onclick = () => {
    if (pose().length && !confirm('Substituir o esqueleto deste quadro?')) return;
    skel.edit = true;
    changePose(personPose());
  };
  $('#skelCopy').onclick = () => {
    const previous = frames[activeFrame - 1]?.skeleton;
    if (!previous?.length) return alert('O quadro anterior não tem esqueleto.');
    if (pose().length && !confirm('Substituir o esqueleto deste quadro?')) return;
    changePose(copyPose(previous));
  };
  $('#skelDelete').onclick = () => {
    const target = pose().find(j => j.id === skel.selected);
    if (!target) return alert('Selecione um ponto no modo "Editar pose".');
    changePose(pose().filter(j => j !== target).map(j => ({ ...j, parentId: j.parentId === target.id ? target.parentId : j.parentId })));
    skel.selected = null;
    refreshSkeleton();
  };
  $('#skelClear').onclick = () => { if (pose().length && confirm('Apagar o esqueleto deste quadro?')) changePose([]); };

  canvas.addEventListener('pointerdown', e => {
    if (!skel.edit || e.button === 1 || spaceDown || playback !== null) { syncSkeletonStatus(); return; }
    e.preventDefault();
    e.stopImmediatePropagation();
    strokeErase = false; // the right click must not leave eraser mode on
    if (e.button !== 0 && e.button !== 2) return;
    const p = point(e), joints = pose();
    const reach = Math.max(.5, 8 / zoom);
    const hit = [...joints].reverse().find(j => Math.hypot(j.x - p.x, j.y - p.y) <= reach);
    if (e.button === 2) {
      if (!e.shiftKey || !hit) return;
      if (skel.selected === hit.id) skel.selected = null;
      changePose(joints.filter(j => j !== hit).map(j => ({ ...j, parentId: j.parentId === hit.id ? hit.parentId : j.parentId })));
      return;
    }
    if (e.shiftKey && !hit) {
      const id = Math.max(0, ...joints.map(j => j.id)) + 1;
      const parentId = joints.some(j => j.id === skel.selected) ? skel.selected : null;
      skel.selected = id;
      changePose([...copyPose(joints), { id, parentId, x: p.x, y: p.y }]);
      return;
    }
    skel.selected = hit?.id ?? null;
    if (hit) {
      canvas.setPointerCapture(e.pointerId);
      skel.drag = { start: p, original: copyPose(joints), ids: family(joints, hit.id), moved: false };
    }
    refreshSkeleton();
  }, true);

  // clique duplo num ponto: renomear
  canvas.addEventListener('dblclick', e => {
    if (!skel.edit || playback !== null) return;
    const p = point(e), reach = Math.max(.5, 8 / zoom);
    const hit = [...pose()].reverse().find(j => Math.hypot(j.x - p.x, j.y - p.y) <= reach);
    if (!hit) return;
    const name = prompt('Nome do ponto:', jointLabel(hit));
    if (name !== null) renameJoint(hit.id, name);
  });
  $('#skelName')?.addEventListener('change', e => {
    const j = pose().find(p => p.id === skel.selected);
    if (j) renameJoint(j.id, e.target.value);
  });
  $('#skelName')?.addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });

  canvas.addEventListener('pointermove', e => {
    if (!skel.edit || panning) return;
    e.stopImmediatePropagation();
    const drag = skel.drag;
    if (!drag) return;
    const p = point(e), dx = p.x - drag.start.x, dy = p.y - drag.start.y;
    if (!drag.moved) {
      if (!dx && !dy) return;
      pushStructureUndo();
      drag.moved = true;
    }
    frames[activeFrame].skeleton = drag.original.map(j => drag.ids.has(j.id) ? { ...j, x: j.x + dx, y: j.y + dy } : { ...j });
    refreshSkeleton();
  }, true);

  canvas.addEventListener('pointerup', e => {
    if (!skel.edit || panning) return;
    e.stopImmediatePropagation();
    skel.drag = null;
  }, true);
  canvas.addEventListener('pointercancel', () => { skel.drag = null; });

  const skeletonControl = document.querySelector('.skeleton-control');
  const skeletonMenuBtn = document.getElementById('skeletonMenuBtn');
  const skeletonMenu = document.querySelector('.skeleton-menu');

  // O menu fica aberto no canto superior esquerdo da área de trabalho; fecha só no X (ou clicando de novo no botão).
  function positionSkeletonMenu() {
    if (!skeletonMenu) return;
    const work = document.querySelector('.workspace').getBoundingClientRect(), left = document.querySelector('.leftbar').getBoundingClientRect();
    const top = Math.round(work.top + 8);
    skeletonMenu.style.left = `${Math.round(left.right + 8)}px`;
    skeletonMenu.style.top = `${top}px`;
    skeletonMenu.style.maxHeight = `${innerHeight - top - 8}px`;
  }
  function setSkeletonMenu(open) {
    skeletonControl.classList.toggle('open', open);
    skeletonMenuBtn.setAttribute('aria-expanded', String(open));
    if (open) {
      positionSkeletonMenu();
      if (typeof renderRigPins === 'function') renderRigPins();
    }
  }
  skeletonMenuBtn?.addEventListener('click', () => setSkeletonMenu(!skeletonControl.classList.contains('open')));
  $('#skeletonMenuClose')?.addEventListener('click', () => setSkeletonMenu(false));
  window.addEventListener('resize', () => { if (skeletonControl.classList.contains('open')) positionSkeletonMenu(); });
