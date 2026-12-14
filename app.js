// ===== MODE =====
const isGM = document.body.dataset.mode === 'gm';

// ===== TABS (GM only) =====
function showTab(name, btn) {
  const el = document.getElementById('tab-' + name);
  if (!el) return;
  document.querySelectorAll('main section').forEach(s => s.classList.remove('active'));
  el.classList.add('active');
  document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  window.scrollTo(0, 0);
  if (name === 'map') {
    applyMapTransform();
    drawBattleMap();
  }
  try { localStorage.setItem('pigTab', name); } catch(e) {}
}

// ===== TOAST =====
function toast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

// ===== CHECKBOXES =====
function toggleCheck(btn, ev) {
  if (ev) { ev.stopPropagation(); ev.preventDefault(); }
  const key = btn.dataset.check;
  if (!key) return;
  const checked = !btn.classList.contains('checked');
  applyCheck(key, checked);
  try { if (checked) localStorage.setItem('pigdone:' + key, '1'); else localStorage.removeItem('pigdone:' + key); } catch(e) {}
}
function applyCheck(key, checked) {
  document.querySelectorAll(`.check[data-check="${key}"]`).forEach(b => b.classList.toggle('checked', checked));
  document.querySelectorAll(`[data-check="${key}"]`).forEach(el => {
    const d = el.closest('details'); if (d) d.classList.toggle('done', checked);
    const c = el.closest('.path-card'); if (c) c.classList.toggle('done', checked);
  });
}
function restoreChecks() {
  document.querySelectorAll('.check').forEach(btn => {
    const key = btn.dataset.check;
    if (!key) return;
    try { if (localStorage.getItem('pigdone:' + key)) applyCheck(key, true); } catch(e) {}
  });
}

// ===== ENEMIES =====
function renderEnemyGrid() {
  const grid = document.getElementById('enemyGrid');
  if (!grid) return;
  grid.innerHTML = '';
  Object.entries(ENEMIES).forEach(([id, e]) => {
    const count = e.count ? ` ×${e.count}` : '';
    const div = document.createElement('div');
    div.className = 'enemy-card';
    div.onclick = () => openEnemy(id);
    div.innerHTML = `<div class="ec-name">${e.name}${count}</div>
      <div class="ec-quick"><span class="q-hp">HP ${e.hp}</span><span class="q-ac">AC ${e.ac}</span></div>`;
    grid.appendChild(div);
  });
}
function openEnemy(id) {
  const e = ENEMIES[id];
  const modal = document.getElementById('modalBackdrop');
  if (!e || !modal) return;

  let html = `<div class="sb-header">
    <div class="sb-name">${e.name}</div>
    ${e.count ? `<div class="sb-count">×${e.count}</div>` : ''}
  </div>`;
  html += `<div class="sb-stats">
    <div class="sb-stat hp"><div class="sb-stat-label">Хиты</div><div class="sb-stat-val">${e.hp}</div></div>
    <div class="sb-stat ac"><div class="sb-stat-label">КД</div><div class="sb-stat-val">${e.ac}</div></div>
  </div>`;
  if (e.attacks && e.attacks.length) {
    html += '<div class="sb-section"><div class="sb-section-title">Атаки</div>';
    e.attacks.forEach(a => {
      const bonus = parseInt(a.bonus, 10) || 0;
      html += `<div class="sb-attack" onclick="rollAttack(${bonus}, '${a.name.replace(/'/g, "\'")}')">
        <div class="sb-atk-name">${a.name}</div>
        <div class="sb-atk-math">${a.bonus} · ${a.dmg}</div>
      </div>`;
    });
    html += '</div>';
  }
  if (e.traits && e.traits.length) {
    html += '<div class="sb-section"><div class="sb-section-title">Черты</div>';
    e.traits.forEach(t => { html += `<div class="sb-trait">${t}</div>`; });
    html += '</div>';
  }
  document.getElementById('modalContent').innerHTML = html;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(e) {
  if (e && e.target !== e.currentTarget) return;
  const m = document.getElementById('modalBackdrop');
  if (m) m.classList.remove('open');
  document.body.style.overflow = '';
}
document.addEventListener('click', (ev) => {
  const ref = ev.target.closest('.eref');
  if (ref) { ev.stopPropagation(); openEnemy(ref.dataset.enemy); return; }
  const chk = ev.target.closest('.check');
  if (chk) { toggleCheck(chk, ev); return; }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
    const wrap = document.getElementById('mapBoardWrap');
    if (wrap && wrap.classList.contains('presenting')) wrap.classList.remove('presenting');
  }
});

// ===== BATTLE MAP, MULTI-FLOOR (1F/2F), LIVING INTERIORS & FURNITURE =====
let mapCols = 30;
let mapRows = 20;
let currentFloor = 1;

let mapState = {
  sceneType: 'casino',
  cols: 30,
  rows: 20,
  title: 'Казино дона · 2 этажа',
  desc: 'Зал казино с покерными столами, баром, кассой и VIP-этажом наверху.',
  floorsData: {
    1: { floors: {}, cells: {}, npcs: [], lines: [] },
    2: { floors: {}, cells: {}, npcs: [], lines: [] }
  }
};

let mapTool = 'pan';
let mapFurnitureSub = 'table';
let mapNpcKind = 'patron';
let mapPenColor = '#e3b36b';
let mapDrawingLine = null;
let mapPaintingCell = false;

let mapScale = 1;
let mapPanX = 0;
let mapPanY = 0;
let mapPanning = false;
let mapPanStart = { x: 0, y: 0 };
let mapPinchStartDist = null;
let mapPinchStartScale = 1;

function getActiveFloorData(state = mapState, floor = currentFloor) {
  if (!state.floorsData) {
    state.floorsData = {
      1: { floors: {}, cells: {}, npcs: [], lines: [] },
      2: { floors: {}, cells: {}, npcs: [], lines: [] }
    };
  }
  if (!state.floorsData[floor]) {
    state.floorsData[floor] = { floors: {}, cells: {}, npcs: [], lines: [] };
  }
  const fd = state.floorsData[floor];
  fd.floors = fd.floors || {};
  fd.cells = fd.cells || {};
  fd.npcs = fd.npcs || [];
  fd.lines = fd.lines || [];
  return fd;
}

function setActiveFloor(floor) {
  currentFloor = floor === 2 ? 2 : 1;
  updateMapTexts();
  drawBattleMap();
}

function clampMapPan() {
  const viewport = document.getElementById('mapViewport');
  const canvas = document.getElementById('battleCanvas');
  if (!viewport || !canvas) return;
  const vw = viewport.clientWidth;
  const vh = viewport.clientHeight;
  const cw = vw * mapScale;
  const ch = (vw * (canvas.height / canvas.width)) * mapScale;
  if (cw <= vw) mapPanX = 0;
  else mapPanX = Math.max(vw - cw, Math.min(0, mapPanX));
  if (ch <= vh) mapPanY = 0;
  else mapPanY = Math.max(vh - ch, Math.min(0, mapPanY));
}

function applyMapTransform() {
  clampMapPan();
  const canvas = document.getElementById('battleCanvas');
  if (canvas) {
    canvas.style.transform = `translate(${mapPanX}px, ${mapPanY}px) scale(${mapScale})`;
    canvas.style.cursor = mapTool === 'pan' ? (mapPanning ? 'grabbing' : 'grab') : 'crosshair';
  }
  const pct = `${Math.round(mapScale * 100)}%`;
  const lbl = document.getElementById('mapZoomLabel');
  const plbl = document.getElementById('mapPresentZoom');
  if (lbl) lbl.textContent = pct;
  if (plbl) plbl.textContent = pct;
}

function setMapZoom(newScale, anchorClientX = null, anchorClientY = null) {
  const viewport = document.getElementById('mapViewport');
  const clamped = Math.max(1, Math.min(3.5, Number(newScale.toFixed(2))));
  if (!viewport) {
    mapScale = clamped;
    applyMapTransform();
    return;
  }
  const rect = viewport.getBoundingClientRect();
  const ax = anchorClientX !== null ? anchorClientX - rect.left : rect.width / 2;
  const ay = anchorClientY !== null ? anchorClientY - rect.top : rect.height / 2;
  const prevScale = mapScale;
  const contentX = (ax - mapPanX) / prevScale;
  const contentY = (ay - mapPanY) / prevScale;
  mapScale = clamped;
  if (mapScale <= 1) {
    mapScale = 1;
    mapPanX = 0;
    mapPanY = 0;
  } else {
    mapPanX = ax - contentX * mapScale;
    mapPanY = ay - contentY * mapScale;
  }
  applyMapTransform();
}

function stepMapZoom(delta) { setMapZoom(mapScale + delta); }
function resetMapZoom() { mapScale = 1; mapPanX = 0; mapPanY = 0; applyMapTransform(); }

function loadMapState() {
  try {
    const s = localStorage.getItem('pigBattleMapV5');
    if (s) {
      const parsed = JSON.parse(s);
      if (parsed && parsed.floorsData && parsed.cols && parsed.rows) {
        mapState = parsed;
        mapCols = parsed.cols;
        mapRows = parsed.rows;
        currentFloor = 1;
        syncCanvasAspect();
        return true;
      }
    }
  } catch (e) {}
  return false;
}

function saveMapState() {
  try { localStorage.setItem('pigBattleMapV5', JSON.stringify(mapState)); } catch (e) {}
}

function syncCanvasAspect() {
  const canvas = document.getElementById('battleCanvas');
  if (!canvas) return;
  const cellPx = 32;
  canvas.width = mapCols * cellPx;
  canvas.height = mapRows * cellPx;
}

function updateMapTexts() {
  const descEl = document.getElementById('mapSceneDesc');
  const titleEl = document.getElementById('mapPresentTitle');
  if (descEl) descEl.textContent = `[${currentFloor}-й этаж] ${mapState.desc}`;
  if (titleEl) titleEl.textContent = `${mapState.title} · ${currentFloor} эт. (${mapCols}×${mapRows})`;
  document.querySelectorAll('.map-size-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.size === `${mapCols}x${mapRows}`);
  });
  document.querySelectorAll('.map-floor-btn').forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.floor) === currentFloor);
  });
}

function setMapGridSize(cols, rows, btn) {
  mapCols = cols;
  mapRows = rows;
  resetMapZoom();
  syncCanvasAspect();
  generateMapScene(mapState.sceneType || 'casino');
  document.querySelectorAll('.map-size-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function setMapTool(tool, btn) {
  mapTool = tool;
  document.querySelectorAll('.map-tool-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  const penBar = document.getElementById('mapPenColors');
  const furnBar = document.getElementById('mapFurnitureBar');
  const npcBar = document.getElementById('mapNpcBar');
  if (penBar) penBar.style.display = tool === 'pen' ? 'flex' : 'none';
  if (furnBar) furnBar.style.display = tool === 'cover' ? 'flex' : 'none';
  if (npcBar) npcBar.style.display = tool === 'npc' ? 'flex' : 'none';
  applyMapTransform();
}

function setFurnitureSub(sub, btn) {
  mapFurnitureSub = sub;
  document.querySelectorAll('#mapFurnitureBar .map-sub-chip').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function setNpcKind(kind, btn) {
  mapNpcKind = kind;
  document.querySelectorAll('#mapNpcBar .map-sub-chip').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function setPenColor(color, btn) {
  mapPenColor = color;
  document.querySelectorAll('.color-dot').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

function clearPenLines() {
  getActiveFloorData().lines = [];
  saveMapState();
  drawBattleMap();
}

function clearMapAll() {
  resetMapZoom();
  currentFloor = 1;
  mapState = {
    sceneType: 'custom',
    cols: mapCols,
    rows: mapRows,
    title: 'Свободный холст',
    desc: `Пустая сетка ${mapCols}×${mapRows} на 2 этажа (1 кл. = 5 фт).`,
    floorsData: {
      1: { floors: {}, cells: {}, npcs: [], lines: [] },
      2: { floors: {}, cells: {}, npcs: [], lines: [] }
    }
  };
  updateMapTexts();
  saveMapState();
  drawBattleMap();
}

function toggleMapPresent() {
  const wrap = document.getElementById('mapBoardWrap');
  if (!wrap) return;
  wrap.classList.toggle('presenting');
  setTimeout(() => {
    applyMapTransform();
    drawBattleMap();
  }, 30);
}

function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function putCell(fd, x, y, type, sub = '', cols = mapCols, rows = mapRows) {
  if (x >= 0 && x < cols && y >= 0 && y < rows) {
    if (type === null) delete fd.cells[`${x},${y}`];
    else fd.cells[`${x},${y}`] = { type, sub };
  }
}

function fillFloorArea(fd, x1, y1, x2, y2, floorType, cols = mapCols, rows = mapRows) {
  for (let x = x1; x <= x2; x++) {
    for (let y = y1; y <= y2; y++) {
      if (x >= 0 && x < cols && y >= 0 && y < rows) {
        fd.floors[`${x},${y}`] = floorType;
      }
    }
  }
}

function buildRoom(fd, x1, y1, x2, y2, floorType = 'wood', doors = [], windows = [], cols = mapCols, rows = mapRows) {
  fillFloorArea(fd, x1, y1, x2, y2, floorType, cols, rows);
  for (let x = x1; x <= x2; x++) {
    for (let y = y1; y <= y2; y++) {
      const isBorder = (x === x1 || x === x2 || y === y1 || y === y2);
      putCell(fd, x, y, isBorder ? 'wall' : null, '', cols, rows);
    }
  }
  doors.forEach(([dx, dy]) => putCell(fd, dx, dy, 'door', '', cols, rows));
  windows.forEach(([wx, wy]) => putCell(fd, wx, wy, 'window', '', cols, rows));
}

function linkStairs(f1, f2, x, y, cols = mapCols, rows = mapRows) {
  putCell(f1, x, y, 'stairs', '▲2эт', cols, rows);
  putCell(f2, x, y, 'stairs', '▼1эт', cols, rows);
}

function buildSceneData(type, cols, rows) {
  const f1 = { floors: {}, cells: {}, npcs: [], lines: [] };
  const f2 = { floors: {}, cells: {}, npcs: [], lines: [] };
  let title = '';
  let desc = '';

  fillFloorArea(f1, 0, 0, cols - 1, rows - 1, 'street', cols, rows);

  if (cols >= 30) {
    const canalY = rows - 2;
    for (let x = 0; x < cols; x++) {
      const isBridge = (x >= Math.floor(cols * 0.42) && x <= Math.floor(cols * 0.52));
      if (!isBridge) putCell(f1, x, canalY, 'water', '', cols, rows);
      else putCell(f1, x, canalY, 'cover', 'bridge', cols, rows);
    }
    f1.npcs.push({ x: Math.floor(cols * 0.47), y: canalY - 1, kind: 'passerby', label: '🚶' });
  }

  if (type === 'casino') {
    title = 'Казино дона · 2 этажа';
    const x1 = 2, y1 = 1, x2 = cols - 3, y2 = rows - 4;
    const vaultX = Math.max(x1 + 12, x2 - 7);

    buildRoom(f1, x1, y1, x2, y2, 'wood', [[x1, Math.floor((y1 + y2) / 2)]], [[x1 + 5, y1], [x1 + 11, y1]], cols, rows);
    for (let y = y1 + 1; y < y2; y++) {
      if (y >= Math.floor((y1 + y2) / 2) - 1 && y <= Math.floor((y1 + y2) / 2) + 1) {
        putCell(f1, vaultX, y, 'door', '', cols, rows);
      } else {
        putCell(f1, vaultX, y, 'wall', '', cols, rows);
      }
    }
    fillFloorArea(f1, vaultX + 1, y1 + 1, x2 - 1, y2 - 1, 'stone', cols, rows);

    const pokerCols = [x1 + 3, x1 + 8, x1 + 13].filter(px => px + 2 < vaultX - 3);
    const pokerRows = [y1 + 3, y1 + 7, y1 + 11].filter(py => py + 2 < y2 - 3);
    pokerRows.forEach((py, rIdx) => {
      pokerCols.forEach((px, cIdx) => {
        putCell(f1, px, py, 'cover', 'poker', cols, rows);
        putCell(f1, px + 1, py, 'cover', 'poker', cols, rows);
        if ((rIdx + cIdx) % 2 === 0) {
          f1.npcs.push({ x: px, y: py - 1, kind: 'shuler', label: '🃏' });
        } else {
          f1.npcs.push({ x: px + 1, y: py - 1, kind: 'shuler', label: '🃏' });
        }
        f1.npcs.push({ x: px, y: py + 1, kind: 'patron', label: '🐷' });
        if ((rIdx + cIdx) % 2 === 0) f1.npcs.push({ x: px + 1, y: py + 1, kind: 'patron', label: '🐷' });
      });
    });

    const barX = vaultX - 3;
    for (let y = y1 + 2; y <= y2 - 2; y++) {
      putCell(f1, barX, y, 'cover', 'bar', cols, rows);
      if (y % 3 === 0) f1.npcs.push({ x: barX + 1, y, kind: 'patron', label: '🐷' });
    }

    const loungeY = y2 - 3;
    if (loungeY > y1 + 8) {
      pokerCols.forEach(px => {
        putCell(f1, px, loungeY, 'cover', 'table', cols, rows);
        putCell(f1, px + 1, loungeY, 'cover', 'table', cols, rows);
        f1.npcs.push({ x: px - 1, y: loungeY, kind: 'patron', label: '🐷' });
        f1.npcs.push({ x: px, y: loungeY + 1, kind: 'patron', label: '🐷' });
      });
    }

    for (let y = y1 + 1; y < y2; y++) {
      if (y < Math.floor((y1 + y2) / 2) - 1 || y > Math.floor((y1 + y2) / 2) + 1) {
        putCell(f1, vaultX + 1, y, 'cover', 'shelf', cols, rows);
      }
    }
    putCell(f1, x2 - 2, y1 + 2, 'cover', 'crate', cols, rows);
    putCell(f1, x2 - 2, y2 - 2, 'cover', 'crate', cols, rows);
    f1.npcs.push({ x: vaultX + 2, y: Math.floor((y1 + y2) / 2), kind: 'guard', label: '🛡' });

    const stairX = vaultX + 3;
    const stairY = y1 + 3;
    linkStairs(f1, f2, stairX, stairY, cols, rows);
    linkStairs(f1, f2, stairX, stairY + 1, cols, rows);

    buildRoom(f2, x1, y1, x2, y2, 'wood', [], [[x1 + 5, y1], [x1 + 11, y1], [x2 - 4, y1]], cols, rows);
    fillFloorArea(f2, x1 + 2, y1 + 2, vaultX - 2, y2 - 2, 'carpet', cols, rows);
    for (let y = y1 + 1; y < y2; y++) {
      if (y === Math.floor((y1 + y2) / 2)) putCell(f2, vaultX, y, 'door', '', cols, rows);
      else putCell(f2, vaultX, y, 'wall', '', cols, rows);
    }
    putCell(f2, x1 + 4, y1 + 3, 'cover', 'sofa', cols, rows);
    putCell(f2, x1 + 5, y1 + 3, 'cover', 'sofa', cols, rows);
    putCell(f2, x1 + 4, y1 + 5, 'cover', 'table', cols, rows);
    putCell(f2, x1 + 5, y1 + 5, 'cover', 'table', cols, rows);
    putCell(f2, x1 + 2, y1 + 2, 'cover', 'plant', cols, rows);
    putCell(f2, x1 + 2, y2 - 2, 'cover', 'plant', cols, rows);

    putCell(f2, x2 - 3, Math.floor((y1 + y2) / 2), 'cover', 'table', cols, rows);
    putCell(f2, x2 - 3, Math.floor((y1 + y2) / 2) + 1, 'cover', 'table', cols, rows);
    putCell(f2, x2 - 2, y2 - 2, 'cover', 'shelf', cols, rows);
    putCell(f2, x2 - 3, y2 - 2, 'cover', 'shelf', cols, rows);
    f2.npcs.push({ x: x2 - 2, y: Math.floor((y1 + y2) / 2), kind: 'don', label: '👑' });
    f2.npcs.push({ x: vaultX - 2, y: Math.floor((y1 + y2) / 2), kind: 'guard', label: '🛡' });

    desc = '🎰 Казино дона (1–2 эт.): зал с покером, бар, касса и VIP-этаж дона наверху.';
  } else if (type === 'tavern') {
    title = 'Бар «Три копыта» · 2 этажа';
    const x1 = 2, y1 = 1, x2 = cols - 3, y2 = rows - 4;
    buildRoom(f1, x1, y1, x2, y2, 'wood', [[x1, Math.floor((y1 + y2) / 2)], [x2, y1 + 3]], [[x1 + 4, y1], [x1 + 10, y1]], cols, rows);

    for (let x = x1 + 5; x <= x2 - 6; x++) putCell(f1, x, y1 + 2, 'cover', 'bar', cols, rows);
    putCell(f1, x1 + 2, y1 + 1, 'hazard', 'hearth', cols, rows);
    putCell(f1, x1 + 3, y1 + 1, 'hazard', 'hearth', cols, rows);
    putCell(f1, x1 + 1, y1 + 2, 'cover', 'barrel', cols, rows);
    putCell(f1, x1 + 1, y2 - 2, 'cover', 'plant', cols, rows);

    for (let x = x1 + 3; x <= x2 - 7; x += 4) {
      for (let y = y1 + 5; y <= y2 - 3; y += 3) {
        putCell(f1, x, y, 'cover', 'table', cols, rows);
        putCell(f1, x + 1, y, 'cover', 'table', cols, rows);
        f1.npcs.push({ x, y: y + 1, kind: 'patron', label: '🐷' });
        if ((x + y) % 2 === 0) f1.npcs.push({ x: x + 1, y: y - 1, kind: 'patron', label: '🐷' });
      }
    }
    f1.npcs.push({ x: Math.floor((x1 + x2) / 2), y: y1 + 1, kind: 'don', label: '👑' });

    const sx = x2 - 3, sy = y2 - 3;
    linkStairs(f1, f2, sx, sy, cols, rows);
    linkStairs(f1, f2, sx + 1, sy, cols, rows);

    buildRoom(f2, x1, y1, x2, y2, 'wood', [], [[x1 + 4, y1], [x2 - 4, y1]], cols, rows);
    const midY2 = Math.floor((y1 + y2) / 2);
    for (let x = x1 + 1; x < x2 - 4; x++) {
      if (x === x1 + 4 || x === x1 + 10) putCell(f2, x, midY2 - 1, 'door', '', cols, rows);
      else putCell(f2, x, midY2 - 1, 'wall', '', cols, rows);
    }
    putCell(f2, x1 + 7, y1 + 1, 'wall', '', cols, rows);
    putCell(f2, x1 + 7, y1 + 2, 'wall', '', cols, rows);
    putCell(f2, x1 + 7, y1 + 3, 'wall', '', cols, rows);

    putCell(f2, x1 + 2, y1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, x1 + 3, y1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, x1 + 9, y1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, x1 + 10, y1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, x1 + 3, y2 - 2, 'cover', 'sofa', cols, rows);
    putCell(f2, x1 + 4, y2 - 2, 'cover', 'sofa', cols, rows);
    f2.npcs.push({ x: x1 + 5, y: y2 - 2, kind: 'patron', label: '🐷' });

    desc = '🍺 Бар «Три копыта» (1–2 эт.): общий зал со столами внизу, комнаты и гостиница наверху.';
  } else if (type === 'shop') {
    title = 'Лавка бабки Хавроньи · 2 этажа';
    const x1 = 3, y1 = 2, x2 = cols - 4, y2 = rows - 4;
    const splitX = Math.floor((x1 + x2) * 0.56);

    buildRoom(f1, x1, y1, x2, y2, 'wood', [[x1, Math.floor((y1 + y2) / 2)], [x2, y2 - 2]], [[x1 + 3, y1]], cols, rows);
    for (let y = y1 + 1; y < y2; y++) {
      if (y === Math.floor((y1 + y2) / 2)) putCell(f1, splitX, y, 'door', '', cols, rows);
      else putCell(f1, splitX, y, 'wall', '', cols, rows);
    }
    for (let y = y1 + 2; y <= y2 - 2; y += 2) {
      putCell(f1, x1 + 2, y, 'cover', 'shelf', cols, rows);
      putCell(f1, splitX - 2, y, 'cover', 'bar', cols, rows);
    }
    for (let x = splitX + 2; x <= x2 - 2; x += 2) {
      putCell(f1, x, y1 + 2, 'cover', 'crate', cols, rows);
      putCell(f1, x, y2 - 2, 'cover', 'barrel', cols, rows);
    }
    f1.npcs.push({ x: splitX - 1, y: Math.floor((y1 + y2) / 2), kind: 'babka', label: '🧹' });
    f1.npcs.push({ x: x1 - 1, y: Math.floor((y1 + y2) / 2) + 1, kind: 'passerby', label: '🚶' });
    linkStairs(f1, f2, splitX + 2, y1 + 2, cols, rows);
    linkStairs(f1, f2, splitX + 3, y1 + 2, cols, rows);

    buildRoom(f2, x1, y1, x2, y2, 'wood', [], [[x1 + 3, y1], [x2 - 3, y1]], cols, rows);
    fillFloorArea(f2, x1 + 2, y1 + 2, splitX - 1, y2 - 2, 'carpet', cols, rows);
    putCell(f2, x1 + 2, y1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, x1 + 3, y1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, x1 + 2, y2 - 2, 'hazard', 'hearth', cols, rows);
    putCell(f2, x1 + 5, y2 - 3, 'cover', 'table', cols, rows);
    putCell(f2, x1 + 6, y2 - 3, 'cover', 'table', cols, rows);
    putCell(f2, x1 + 4, y1 + 2, 'cover', 'plant', cols, rows);

    desc = '🧹 Лавка бабки Хавроньи (1–2 эт.): лавка и подсобка внизу, уютная мансарда бабки наверху.';
  } else if (type === 'warehouse') {
    title = 'Склад Клыкастых · 2 этажа';
    const x1 = 2, y1 = 1, x2 = cols - 3, y2 = rows - 4;
    buildRoom(f1, x1, y1, x2, y2, 'stone', [[x1, Math.floor((y1 + y2) / 2)], [x2, Math.floor((y1 + y2) / 2)]], [], cols, rows);
    for (let x = x1 + 2; x <= x2 - 4; x += 3) {
      for (let y = y1 + 2; y <= y2 - 2; y += 3) {
        if (Math.abs(y - Math.floor((y1 + y2) / 2)) <= 1) continue;
        putCell(f1, x, y, 'cover', 'crate', cols, rows);
        putCell(f1, x + 1, y, 'cover', 'barrel', cols, rows);
      }
    }
    putCell(f1, x1 + 5, Math.floor((y1 + y2) / 2) - 1, 'hazard', 'fire', cols, rows);
    f1.npcs.push({ x: Math.floor((x1 + x2) * 0.68), y: Math.floor((y1 + y2) / 2), kind: 'klyk', label: '🦷' });
    f1.npcs.push({ x: x1 + 3, y: Math.floor((y1 + y2) / 2) + 1, kind: 'guard', label: '🛡' });

    const sx = x2 - 3, sy = y1 + 2;
    linkStairs(f1, f2, sx, sy, cols, rows);
    linkStairs(f1, f2, sx, sy + 1, cols, rows);

    buildRoom(f2, Math.floor((x1 + x2) * 0.45), y1, x2, y2, 'wood', [], [[x2 - 4, y1]], cols, rows);
    putCell(f2, x2 - 4, y2 - 3, 'cover', 'crate', cols, rows);
    putCell(f2, x2 - 3, y2 - 3, 'cover', 'crate', cols, rows);
    putCell(f2, Math.floor((x1 + x2) * 0.45) + 2, y1 + 2, 'cover', 'table', cols, rows);
    f2.npcs.push({ x: Math.floor((x1 + x2) * 0.45) + 3, y: y1 + 2, kind: 'guard', label: '🛡' });

    desc = '📦 Склад Клыкастых (1–2 эт.): завалы ящиков и бочек внизу, антресоль с товаром наверху.';
  } else if (type === 'district') {
    title = 'Квартал мафии · 2 этажа';
    const b1x2 = Math.floor(cols * 0.42), b1y2 = Math.floor(rows * 0.43);
    buildRoom(f1, 1, 1, b1x2, b1y2, 'wood', [[b1x2, b1y2 - 2], [3, b1y2]], [], cols, rows);
    putCell(f1, 3, 3, 'cover', 'table', cols, rows);
    putCell(f1, 4, 3, 'cover', 'table', cols, rows);
    f1.npcs.push({ x: 3, y: 4, kind: 'patron', label: '🐷' });
    linkStairs(f1, f2, b1x2 - 2, 2, cols, rows);
    buildRoom(f2, 1, 1, b1x2, b1y2, 'wood', [], [[4, 1]], cols, rows);
    putCell(f2, 2, 2, 'cover', 'bed', cols, rows);
    putCell(f2, 3, 2, 'cover', 'bed', cols, rows);

    const b2x1 = Math.floor(cols * 0.54), b2x2 = cols - 2, b2y2 = Math.floor(rows * 0.45);
    buildRoom(f1, b2x1, 1, b2x2, b2y2, 'stone', [[b2x1, b2y2 - 2], [b2x1 + 3, b2y2]], [], cols, rows);
    putCell(f1, b2x2 - 2, 3, 'cover', 'crate', cols, rows);
    linkStairs(f1, f2, b2x1 + 2, 2, cols, rows);
    buildRoom(f2, b2x1, 1, b2x2, b2y2, 'wood', [], [[b2x2 - 3, 1]], cols, rows);
    putCell(f2, b2x2 - 3, 3, 'cover', 'sofa', cols, rows);

    f1.npcs.push({ x: Math.floor(cols * 0.48), y: Math.floor(rows * 0.48), kind: 'passerby', label: '🚶' });
    f1.npcs.push({ x: Math.floor(cols * 0.5), y: Math.floor(rows * 0.65), kind: 'passerby', label: '🚶' });
    putCell(f1, Math.floor(cols * 0.48), 2, 'cover', 'plant', cols, rows);

    desc = '🏘 Квартал мафии (1–2 эт.): жилые дома с мебелью, вторыми этажами и прохожими.';
  } else {
    title = 'Переулок с двухэтажным домом';
    const midY = Math.floor(rows * 0.48);
    const rx1 = 3, ry1 = 1, rx2 = Math.min(cols - 4, 18), ry2 = Math.max(6, midY - 2);
    buildRoom(f1, rx1, ry1, rx2, ry2, 'wood', [[rx1 + 3, ry2], [rx2, ry1 + 3]], [[rx1 + 6, ry1]], cols, rows);
    putCell(f1, rx1 + 2, ry1 + 2, 'cover', 'crate', cols, rows);
    putCell(f1, rx1 + 3, ry1 + 2, 'cover', 'barrel', cols, rows);
    putCell(f1, rx1 + 6, ry1 + 3, 'cover', 'table', cols, rows);
    linkStairs(f1, f2, rx2 - 2, ry1 + 2, cols, rows);
    linkStairs(f1, f2, rx2 - 2, ry1 + 3, cols, rows);

    buildRoom(f2, rx1, ry1, rx2, ry2, 'wood', [], [[rx1 + 6, ry1], [rx1 + 10, ry1]], cols, rows);
    putCell(f2, rx1 + 2, ry1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, rx1 + 3, ry1 + 2, 'cover', 'bed', cols, rows);
    putCell(f2, rx1 + 6, ry1 + 2, 'cover', 'sofa', cols, rows);
    f2.npcs.push({ x: rx1 + 7, y: ry1 + 3, kind: 'patron', label: '🐷' });

    const lx1 = 2, ly1 = midY + 2, lx2 = Math.floor(cols * 0.65), ly2 = rows - 4;
    if (ly2 - ly1 >= 3) {
      buildRoom(f1, lx1, ly1, lx2, ly2, 'stone', [[lx1 + 4, ly1]], [], cols, rows);
      putCell(f1, lx1 + 2, ly1 + 2, 'cover', 'crate', cols, rows);
    }
    f1.npcs.push({ x: Math.floor(cols * 0.25), y: midY, kind: 'passerby', label: '🚶' });
    f1.npcs.push({ x: Math.floor(cols * 0.72), y: midY + 1, kind: 'passerby', label: '🚶' });
    putCell(f1, Math.floor(cols * 0.5), midY, 'hazard', 'fire', cols, rows);

    desc = '🧱 Переулок (1–2 эт.): живой переулок с двухэтажным домом, мебелью и прохожими.';
  }

  return {
    sceneType: type,
    cols,
    rows,
    title,
    desc,
    floorsData: { 1: f1, 2: f2 }
  };
}

function generateMapScene(type) {
  if (!type || type === 'random') {
    type = pickOne(['alley', 'tavern', 'shop', 'casino', 'warehouse', 'district']);
  }
  resetMapZoom();
  currentFloor = 1;
  mapState = buildSceneData(type, mapCols, mapRows);
  updateMapTexts();
  saveMapState();
  drawBattleMap();
}

function drawFurnitureDetail(ctx, px, py, cw, ch, sub) {
  const pad = Math.min(cw, ch) * 0.1;

  if (sub !== 'rug' && sub !== 'bridge') {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.beginPath();
    ctx.roundRect(px + pad + 1.5, py + pad + 2, cw - pad * 2, ch - pad * 2, 4);
    ctx.fill();
  }

  if (sub === 'rug') {
    ctx.fillStyle = '#6e2824';
    ctx.fillRect(px, py, cw, ch);
    ctx.strokeStyle = '#d9a55e';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 2, py + 2, cw - 4, ch - 4);
  } else if (sub === 'sofa') {
    ctx.fillStyle = '#7d2f2b';
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 3, cw - 4, ch - 6, 5);
    ctx.fill();
    ctx.fillStyle = '#9e3e38';
    ctx.beginPath();
    ctx.roundRect(px + 4, py + 6, cw - 8, ch - 10, 3);
    ctx.fill();
    ctx.strokeStyle = '#d9a55e';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 2.5, py + 3.5, cw - 5, ch - 7);
  } else if (sub === 'bed') {
    ctx.fillStyle = '#6e4523';
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 2, cw - 4, ch - 4, 4);
    ctx.fill();
    ctx.fillStyle = '#cbbba0';
    ctx.fillRect(px + 4, py + 4, cw - 8, ch - 8);
    ctx.fillStyle = '#4c6d8a';
    ctx.fillRect(px + 4, py + ch * 0.36, cw - 8, ch * 0.52);
    ctx.fillStyle = '#f5efe4';
    ctx.beginPath();
    ctx.roundRect(px + 5, py + 5, cw - 10, ch * 0.24, 2);
    ctx.fill();
  } else if (sub === 'plant') {
    const cx = px + cw / 2;
    const cy = py + ch / 2;
    const r = Math.min(cw, ch) * 0.34;
    ctx.fillStyle = '#7d4d27';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4e8249';
    ctx.beginPath();
    ctx.arc(cx - r * 0.2, cy - r * 0.1, r * 0.55, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.25, cy + r * 0.1, r * 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#79b372';
    ctx.beginPath();
    ctx.arc(cx, cy - r * 0.15, r * 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (sub === 'crate') {
    ctx.fillStyle = '#9c6635';
    ctx.beginPath();
    ctx.roundRect(px + pad, py + pad, cw - pad * 2, ch - pad * 2, 3);
    ctx.fill();
    ctx.strokeStyle = '#d4a36a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px + pad + 2, py + pad + 2, cw - pad * 2 - 4, ch - pad * 2 - 4);
    ctx.beginPath();
    ctx.moveTo(px + pad + 2, py + pad + 2);
    ctx.lineTo(px + cw - pad - 2, py + ch - pad - 2);
    ctx.stroke();
  } else if (sub === 'barrel') {
    const cx = px + cw / 2;
    const cy = py + ch / 2;
    const r = Math.min(cw, ch) * 0.36;
    ctx.fillStyle = '#7d4d27';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#b9bcc2';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#e5b87b';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  } else if (sub === 'poker') {
    ctx.fillStyle = '#5a361d';
    ctx.beginPath();
    ctx.roundRect(px + 2, py + 3, cw - 4, ch - 6, 5);
    ctx.fill();
    ctx.fillStyle = '#25613d';
    ctx.beginPath();
    ctx.roundRect(px + 4.5, py + 5.5, cw - 9, ch - 11, 3);
    ctx.fill();
    ctx.fillStyle = '#f2d06b';
    ctx.beginPath();
    ctx.arc(px + cw * 0.38, py + ch * 0.5, Math.min(cw, ch) * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e06c53';
    ctx.beginPath();
    ctx.arc(px + cw * 0.62, py + ch * 0.5, Math.min(cw, ch) * 0.11, 0, Math.PI * 2);
    ctx.fill();
  } else if (sub === 'bar') {
    ctx.fillStyle = '#7c4c28';
    ctx.fillRect(px + 1, py + 3, cw - 2, ch - 6);
    ctx.fillStyle = '#b06d38';
    ctx.fillRect(px + 2, py + 4, cw - 4, 3);
    ctx.fillStyle = '#f4e6c8';
    ctx.fillRect(px + cw * 0.28, py + ch * 0.44, cw * 0.16, ch * 0.24);
    ctx.fillRect(px + cw * 0.62, py + ch * 0.44, cw * 0.16, ch * 0.24);
  } else if (sub === 'shelf') {
    ctx.fillStyle = '#6e4726';
    ctx.fillRect(px + 2, py + 2, cw - 4, ch - 4);
    ctx.strokeStyle = '#d2a26a';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(px + 3, py + 3, cw - 6, ch - 6);
    ctx.fillStyle = '#86b575';
    ctx.fillRect(px + 5, py + 5, cw * 0.25, ch * 0.25);
    ctx.fillStyle = '#78a5d8';
    ctx.fillRect(px + cw * 0.55, py + ch * 0.55, cw * 0.25, ch * 0.25);
  } else if (sub === 'bridge') {
    ctx.fillStyle = '#8c5e35';
    ctx.fillRect(px, py + 1, cw, ch - 2);
    ctx.strokeStyle = '#c99863';
    ctx.lineWidth = 1.2;
    for (let i = 1; i < 4; i++) {
      const bx = px + (cw * i) / 4;
      ctx.beginPath();
      ctx.moveTo(bx, py + 2);
      ctx.lineTo(bx, py + ch - 2);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#9d6b3b';
    ctx.beginPath();
    ctx.roundRect(px + 3, py + 3, cw - 6, ch - 6, 4);
    ctx.fill();
    ctx.strokeStyle = '#cfa06b';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 244, 224, 0.72)';
    ctx.beginPath();
    ctx.arc(px + cw * 0.38, py + ch * 0.5, Math.min(cw, ch) * 0.12, 0, Math.PI * 2);
    ctx.arc(px + cw * 0.65, py + ch * 0.5, Math.min(cw, ch) * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawNpcTokens(ctx, npcs, cw, ch) {
  if (!npcs || !npcs.length) return;
  npcs.forEach(npc => {
    const cx = (npc.x + 0.5) * cw;
    const cy = (npc.y + 0.5) * ch;
    const r = Math.min(cw, ch) * 0.37;
    const isKey = ['don', 'babka', 'klyk', 'shuler'].includes(npc.kind);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.arc(cx + 1, cy + 1.5, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isKey ? '#c97a2b' : npc.kind === 'guard' ? '#4a6b8c' : npc.kind === 'passerby' ? '#5e7d52' : '#9c6644';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = isKey ? '#ffe3a3' : '#f2eadc';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = '#fff8eb';
    ctx.font = `bold ${Math.max(9, Math.round(r * 1.15))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(npc.label || '🐷', cx, cy + 0.5);
  });
}

function renderSceneOnCanvas(canvas, state, floorNum = currentFloor) {
  if (!canvas || !state) return;
  const fd = getActiveFloorData(state, floorNum);
  const ctx = canvas.getContext('2d');
  const cols = state.cols;
  const rows = state.rows;
  const w = canvas.width;
  const h = canvas.height;
  const cw = w / cols;
  const ch = h / rows;

  ctx.fillStyle = floorNum === 2 ? '#120e0a' : '#1b150f';
  ctx.fillRect(0, 0, w, h);

  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      const fType = fd.floors[`${x},${y}`];
      const px = x * cw;
      const py = y * ch;
      if (!fType && floorNum === 2) continue;

      if (fType === 'wood') {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#2b2016' : '#261c13';
        ctx.fillRect(px, py, cw, ch);
      } else if (fType === 'stone') {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#262422' : '#211f1d';
        ctx.fillRect(px, py, cw, ch);
      } else if (fType === 'carpet') {
        ctx.fillStyle = '#5c211d';
        ctx.fillRect(px, py, cw, ch);
      } else if (floorNum === 1 && (x + y) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 236, 204, 0.022)';
        ctx.fillRect(px, py, cw, ch);
      }
    }
  }

  Object.entries(fd.cells || {}).forEach(([key, cell]) => {
    const [x, y] = key.split(',').map(Number);
    const type = typeof cell === 'string' ? cell : cell.type;
    const sub = typeof cell === 'object' ? (cell.sub || '') : '';
    const px = x * cw;
    const py = y * ch;

    if (type === 'wall') {
      ctx.fillStyle = floorNum === 2 ? '#6e5c49' : '#5c5042';
      ctx.fillRect(px + 0.5, py + 0.5, cw - 1, ch - 1);
      ctx.fillStyle = 'rgba(255, 235, 200, 0.16)';
      ctx.fillRect(px + 0.5, py + 0.5, cw - 1, 2.5);
      ctx.strokeStyle = 'rgba(20, 15, 10, 0.65)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, cw - 1, ch - 1);
    } else if (type === 'window') {
      ctx.fillStyle = '#384c5c';
      ctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
      ctx.strokeStyle = '#9ec7e8';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(px + 2, py + 2, cw - 4, ch - 4);
    } else if (type === 'cover') {
      drawFurnitureDetail(ctx, px, py, cw, ch, sub);
    } else if (type === 'door') {
      ctx.fillStyle = '#2d4732';
      ctx.fillRect(px + 2, py + 2, cw - 4, ch - 4);
      ctx.strokeStyle = '#73b37e';
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 3, py + 3, cw - 6, ch - 6);
      ctx.strokeStyle = '#b9e0bf';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(px + 4, py + ch - 4);
      ctx.lineTo(px + cw - 5, py + 5);
      ctx.stroke();
    } else if (type === 'stairs') {
      ctx.fillStyle = '#4f3a1f';
      ctx.fillRect(px + 2, py + 2, cw - 4, ch - 4);
      ctx.strokeStyle = '#e3b36b';
      ctx.lineWidth = 1.4;
      for (let i = 1; i < 4; i++) {
        const sy = py + 2 + ((ch - 4) * i) / 4;
        ctx.beginPath();
        ctx.moveTo(px + 3, sy);
        ctx.lineTo(px + cw - 3, sy);
        ctx.stroke();
      }
      const label = sub || (floorNum === 1 ? '▲2эт' : '▼1эт');
      ctx.fillStyle = '#ffe5b4';
      ctx.font = `bold ${Math.max(8, Math.round(ch * 0.28))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, px + cw / 2, py + ch / 2);
    } else if (type === 'hazard') {
      ctx.fillStyle = 'rgba(184, 91, 74, 0.36)';
      ctx.fillRect(px + 1, py + 1, cw - 2, ch - 2);
      const cx = px + cw / 2;
      const cy = py + ch / 2;
      const rad = Math.min(cw, ch) * 0.28;
      ctx.fillStyle = sub === 'hearth' ? '#e59344' : '#e8785e';
      ctx.beginPath();
      ctx.moveTo(cx, cy - rad * 1.15);
      ctx.quadraticCurveTo(cx + rad * 0.9, cy, cx, cy + rad);
      ctx.quadraticCurveTo(cx - rad * 0.9, cy, cx, cy - rad * 1.15);
      ctx.fill();
    } else if (type === 'water') {
      ctx.fillStyle = 'rgba(62, 103, 138, 0.55)';
      ctx.fillRect(px, py, cw, ch);
      ctx.strokeStyle = 'rgba(155, 206, 245, 0.32)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(px + 3, py + ch * 0.38);
      ctx.quadraticCurveTo(px + cw * 0.5, py + ch * 0.2, px + cw - 3, py + ch * 0.38);
      ctx.moveTo(px + 3, py + ch * 0.72);
      ctx.quadraticCurveTo(px + cw * 0.5, py + ch * 0.54, px + cw - 3, py + ch * 0.72);
      ctx.stroke();
    }
  });

  drawNpcTokens(ctx, fd.npcs, cw, ch);

  ctx.strokeStyle = 'rgba(242, 234, 220, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= cols; x++) {
    ctx.beginPath();
    ctx.moveTo(x * cw, 0);
    ctx.lineTo(x * cw, h);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y++) {
    ctx.beginPath();
    ctx.moveTo(0, y * ch);
    ctx.lineTo(w, y * ch);
    ctx.stroke();
  }

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  (fd.lines || []).forEach(line => {
    if (!line.points || line.points.length < 2) return;
    ctx.strokeStyle = line.color || '#e3b36b';
    ctx.lineWidth = Math.max(2.5, cw * 0.12);
    ctx.beginPath();
    ctx.moveTo(line.points[0].x * w, line.points[0].y * h);
    for (let i = 1; i < line.points.length; i++) {
      ctx.lineTo(line.points[i].x * w, line.points[i].y * h);
    }
    ctx.stroke();
  });
}

function drawBattleMap() {
  const canvas = document.getElementById('battleCanvas');
  renderSceneOnCanvas(canvas, mapState, currentFloor);
}

function openScenePreview(sceneType) {
  const modal = document.getElementById('modalBackdrop');
  if (!modal) return;
  const previewData = buildSceneData(sceneType, 30, 20);
  const html = `
    <div class="sb-header">
      <div class="sb-name">${previewData.title}</div>
      <div class="sb-count">1–2 эт. · 5 фт</div>
    </div>
    <p class="hint" style="margin:0;">${previewData.desc}</p>
    <div class="preview-canvas-box">
      <canvas id="scenePreviewCanvas" width="900" height="600"></canvas>
    </div>
    <div class="cs-actions">
      <button class="primary" onclick="loadSceneIntoMap('${sceneType}')">Открыть на боевой карте</button>
      <button onclick="closeModal()">Закрыть</button>
    </div>
  `;
  document.getElementById('modalContent').innerHTML = html;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  setTimeout(() => {
    renderSceneOnCanvas(document.getElementById('scenePreviewCanvas'), previewData, 1);
  }, 20);
}

function loadSceneIntoMap(sceneType) {
  closeModal();
  const mapBtn = document.querySelector("nav button[onclick*='map']");
  showTab('map', mapBtn);
  generateMapScene(sceneType);
}

function getCanvasCoordsFromClient(clientX, clientY) {
  const viewport = document.getElementById('mapViewport');
  const rect = viewport.getBoundingClientRect();
  const baseWidth = rect.width;
  const baseHeight = rect.width * (mapRows / mapCols);
  const localX = (clientX - rect.left - mapPanX) / mapScale;
  const localY = (clientY - rect.top - mapPanY) / mapScale;
  const nx = Math.max(0, Math.min(0.9999, localX / baseWidth));
  const ny = Math.max(0, Math.min(0.9999, localY / baseHeight));
  return {
    nx,
    ny,
    col: Math.floor(nx * mapCols),
    row: Math.floor(ny * mapRows)
  };
}

function applyCellTool(col, row) {
  const fd = getActiveFloorData();
  const key = `${col},${row}`;
  if (mapTool === 'wall') {
    fd.cells[key] = { type: 'wall' };
  } else if (mapTool === 'cover') {
    fd.cells[key] = { type: 'cover', sub: mapFurnitureSub };
  } else if (mapTool === 'door') {
    fd.cells[key] = { type: 'door' };
  } else if (mapTool === 'stairs') {
    fd.cells[key] = { type: 'stairs', sub: currentFloor === 1 ? '▲2эт' : '▼1эт' };
  } else if (mapTool === 'npc') {
    const icons = { patron: '🐷', passerby: '🚶', guard: '🛡', don: '👑', babka: '🧹', klyk: '🦷', shuler: '🃏' };
    fd.npcs = (fd.npcs || []).filter(n => !(n.x === col && n.y === row));
    fd.npcs.push({ x: col, y: row, kind: mapNpcKind, label: icons[mapNpcKind] || '🐷' });
  } else if (mapTool === 'erase') {
    delete fd.cells[key];
    fd.npcs = (fd.npcs || []).filter(n => !(n.x === col && n.y === row));
    fd.lines = fd.lines.filter(line =>
      !line.points.some(p => Math.floor(p.x * mapCols) === col && Math.floor(p.y * mapRows) === row)
    );
  }
  drawBattleMap();
}

function setupBattleMapEvents() {
  const viewport = document.getElementById('mapViewport');
  if (!viewport) return;

  viewport.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const delta = ev.deltaY < 0 ? 0.2 : -0.2;
    setMapZoom(mapScale + delta, ev.clientX, ev.clientY);
  }, { passive: false });

  viewport.addEventListener('mousedown', (ev) => {
    if (ev.button !== 0) return;
    ev.preventDefault();
    if (mapTool === 'pan' || (mapScale > 1 && ev.shiftKey)) {
      mapPanning = true;
      mapPanStart = { x: ev.clientX - mapPanX, y: ev.clientY - mapPanY };
      applyMapTransform();
      return;
    }
    const pos = getCanvasCoordsFromClient(ev.clientX, ev.clientY);
    if (mapTool === 'pen') {
      const fd = getActiveFloorData();
      mapDrawingLine = { color: mapPenColor, points: [{ x: pos.nx, y: pos.ny }] };
      fd.lines.push(mapDrawingLine);
      drawBattleMap();
    } else {
      mapPaintingCell = true;
      applyCellTool(pos.col, pos.row);
    }
  });

  window.addEventListener('mousemove', (ev) => {
    if (mapPanning) {
      mapPanX = ev.clientX - mapPanStart.x;
      mapPanY = ev.clientY - mapPanStart.y;
      applyMapTransform();
      return;
    }
    if (!mapDrawingLine && !mapPaintingCell) return;
    const pos = getCanvasCoordsFromClient(ev.clientX, ev.clientY);
    if (mapDrawingLine) {
      mapDrawingLine.points.push({ x: pos.nx, y: pos.ny });
      drawBattleMap();
    } else if (mapPaintingCell && mapTool !== 'npc') {
      applyCellTool(pos.col, pos.row);
    }
  });

  window.addEventListener('mouseup', () => {
    if (mapPanning) {
      mapPanning = false;
      applyMapTransform();
    }
    if (mapDrawingLine || mapPaintingCell) {
      mapDrawingLine = null;
      mapPaintingCell = false;
      saveMapState();
    }
  });

  viewport.addEventListener('touchstart', (ev) => {
    if (ev.touches.length === 2) {
      ev.preventDefault();
      mapDrawingLine = null;
      mapPaintingCell = false;
      mapPanning = false;
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      mapPinchStartDist = Math.hypot(dx, dy);
      mapPinchStartScale = mapScale;
      return;
    }
    if (ev.touches.length === 1) {
      ev.preventDefault();
      const t = ev.touches[0];
      if (mapTool === 'pan') {
        mapPanning = true;
        mapPanStart = { x: t.clientX - mapPanX, y: t.clientY - mapPanY };
        return;
      }
      const pos = getCanvasCoordsFromClient(t.clientX, t.clientY);
      if (mapTool === 'pen') {
        const fd = getActiveFloorData();
        mapDrawingLine = { color: mapPenColor, points: [{ x: pos.nx, y: pos.ny }] };
        fd.lines.push(mapDrawingLine);
        drawBattleMap();
      } else {
        mapPaintingCell = true;
        applyCellTool(pos.col, pos.row);
      }
    }
  }, { passive: false });

  viewport.addEventListener('touchmove', (ev) => {
    if (ev.touches.length === 2 && mapPinchStartDist) {
      ev.preventDefault();
      const dx = ev.touches[0].clientX - ev.touches[1].clientX;
      const dy = ev.touches[0].clientY - ev.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const midX = (ev.touches[0].clientX + ev.touches[1].clientX) / 2;
      const midY = (ev.touches[0].clientY + ev.touches[1].clientY) / 2;
      setMapZoom(mapPinchStartScale * (dist / mapPinchStartDist), midX, midY);
      return;
    }
    if (ev.touches.length === 1) {
      const t = ev.touches[0];
      if (mapPanning) {
        ev.preventDefault();
        mapPanX = t.clientX - mapPanStart.x;
        mapPanY = t.clientY - mapPanStart.y;
        applyMapTransform();
        return;
      }
      if (mapDrawingLine || mapPaintingCell) {
        ev.preventDefault();
        const pos = getCanvasCoordsFromClient(t.clientX, t.clientY);
        if (mapDrawingLine) {
          mapDrawingLine.points.push({ x: pos.nx, y: pos.ny });
          drawBattleMap();
        } else if (mapPaintingCell && mapTool !== 'npc') {
          applyCellTool(pos.col, pos.row);
        }
      }
    }
  }, { passive: false });

  viewport.addEventListener('touchend', () => {
    mapPinchStartDist = null;
    if (mapPanning) {
      mapPanning = false;
      applyMapTransform();
    }
    if (mapDrawingLine || mapPaintingCell) {
      mapDrawingLine = null;
      mapPaintingCell = false;
      saveMapState();
    }
  });
}

// ===== DICE (GM tools) =====
function roll(sides) {
  const r = Math.floor(Math.random() * sides) + 1;
  const el = document.getElementById('diceResult');
  if (!el) return;
  el.querySelector('.big').textContent = r;
  el.querySelector('.small').textContent = 'd' + sides;
}
function rollAdv(mode) {
  const a = Math.floor(Math.random() * 20) + 1;
  const b = Math.floor(Math.random() * 20) + 1;
  const r = mode === 1 ? Math.max(a, b) : Math.min(a, b);
  const el = document.getElementById('diceResult');
  if (!el) return;
  el.querySelector('.big').textContent = r;
  el.querySelector('.small').textContent = (mode === 1 ? 'преимущество' : 'помеха') + ' · ' + a + ' / ' + b;
}

// ===== CLICKABLE ROLLS =====
function rollCheck(mod, label) {
  mod = parseInt(mod, 10) || 0;
  const d = Math.floor(Math.random() * 20) + 1;
  const total = d + mod;
  const crit = d === 20 ? ' · 🎯 КРИТ!' : d === 1 ? ' · 💀 ПРОВАЛ' : '';
  toast(`${label}: 🎲 ${d}${mod >= 0 ? '+' : ''}${mod} = ${total}${crit}`);
}
function rollAttack(bonus, name) {
  bonus = parseInt(bonus, 10) || 0;
  const d = Math.floor(Math.random() * 20) + 1;
  const total = d + bonus;
  const crit = d === 20 ? ' · 🎯 КРИТ!' : d === 1 ? ' · 💀 ПРОВАЛ' : '';
  toast(`⚔ ${name}: 🎲 ${d}${bonus >= 0 ? '+' : ''}${bonus} = ${total}${crit}`);
}
function rollDamage(diceStr, name) {
  const m = String(diceStr).match(/^(\d+)d(\d+)([+-]\d+)?$/);
  if (!m) { toast('Не могу разобрать: ' + diceStr); return; }
  const count = parseInt(m[1], 10);
  const sides = parseInt(m[2], 10);
  const bonus = m[3] ? parseInt(m[3], 10) : 0;
  let total = bonus;
  const parts = [];
  for (let i = 0; i < count; i++) {
    const r = Math.floor(Math.random() * sides) + 1;
    parts.push(r);
    total += r;
  }
  const bonusStr = bonus !== 0 ? (bonus > 0 ? '+' + bonus : bonus) : '';
  toast(`💥 ${name}: [${parts.join('+')}]${bonusStr} = ${total}`);
}

// ===== INITIATIVE (GM only) =====
let initiative = [], turnIndex = 0;
function loadInit() { try { const s = localStorage.getItem('pigInit'); if (s) initiative = JSON.parse(s); } catch(e) {} renderInit(); }
function saveInit() { try { localStorage.setItem('pigInit', JSON.stringify(initiative)); } catch(e) {} }
function addInit() {
  const inp = document.getElementById('initName');
  if (!inp) return;
  const raw = inp.value.trim();
  if (!raw) return;
  const m = raw.match(/^(.*?)[\s,]*(-?\d+)$/);
  let name, init;
  if (m) { name = m[1].trim(); init = parseInt(m[2], 10); }
  else { name = raw; init = Math.floor(Math.random() * 20) + 1; }
  initiative.push({ name, init, hp: 10, maxHp: 10, id: Date.now() + Math.random() });
  initiative.sort((a, b) => b.init - a.init);
  inp.value = ''; saveInit(); renderInit();
}
function renderInit() {
  const ul = document.getElementById('initList');
  if (!ul) return;
  ul.innerHTML = '';
  if (!initiative.length) { ul.innerHTML = '<div class="init-empty">Добавь бойцов выше</div>'; return; }
  initiative.forEach((item, i) => {
    const li = document.createElement('li');
    li.className = 'init-item' + (i === turnIndex ? ' turn' : '');
    const hpClass = item.hp <= item.maxHp / 3 ? 'hp-val low' : 'hp-val';
    li.innerHTML = `<div class="name">${item.name}<small>(${item.init})</small></div>
      <div class="hp-ctrl"><button onclick="changeHpInit(${i}, -1)">−</button><span class="${hpClass}">${item.hp}</span><button onclick="changeHpInit(${i}, 1)">+</button></div>
      <button class="del" onclick="removeInit(${i})">×</button>`;
    ul.appendChild(li);
  });
}
function changeHpInit(i, d) { initiative[i].hp = Math.max(0, initiative[i].hp + d); saveInit(); renderInit(); }
function removeInit(i) { initiative.splice(i, 1); if (turnIndex >= initiative.length) turnIndex = 0; saveInit(); renderInit(); }
function nextTurn() { if (!initiative.length) return; turnIndex = (turnIndex + 1) % initiative.length; renderInit(); }
function clearInit() { if (!confirm('Очистить инициативу?')) return; initiative = []; turnIndex = 0; saveInit(); renderInit(); }

// ===== TIMER (GM only) =====
let timerSeconds = 3600, timerRunning = false, timerInterval = null;
function setTimer(min) {
  if (timerInterval) { clearInterval(timerInterval); timerInterval = null; }
  timerRunning = false; timerSeconds = min * 60;
  const b = document.getElementById('timerBtn'); if (b) b.textContent = 'Старт';
  updateTimerDisplay();
}
function toggleTimer() {
  if (timerSeconds <= 0) { setTimer(60); return; }
  const b = document.getElementById('timerBtn');
  if (timerRunning) {
    clearInterval(timerInterval); timerInterval = null; timerRunning = false;
    if (b) b.textContent = 'Старт';
  } else {
    timerRunning = true; if (b) b.textContent = 'Пауза';
    timerInterval = setInterval(tick, 1000);
  }
}
function tick() {
  timerSeconds--;
  if (timerSeconds <= 0) {
    timerSeconds = 0; clearInterval(timerInterval); timerInterval = null; timerRunning = false;
    const b = document.getElementById('timerBtn'); if (b) b.textContent = 'Старт';
    if (navigator.vibrate) navigator.vibrate([200, 100, 200, 100, 400]);
  }
  updateTimerDisplay();
}
function updateTimerDisplay() {
  const el = document.getElementById('timerDisplay');
  if (!el) return;
  const m = Math.floor(timerSeconds / 60), s = timerSeconds % 60;
  el.textContent = String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  el.classList.remove('warning', 'done');
  if (timerSeconds <= 0) el.classList.add('done');
  else if (timerSeconds < 300) el.classList.add('warning');
}

// ===== CHARACTER STATE =====
let currentMethod = 'standard';
let currentClass = null;
let currentRolls = null;
let currentChar = null;
let currentSheetState = null;
let pendingClass = null;
let classConfirmed = false;
let previousClass = null;

function roll4d6() {
  const dice = [1,2,3,4].map(() => Math.floor(Math.random() * 6) + 1);
  dice.sort((a, b) => b - a);
  return dice[0] + dice[1] + dice[2];
}
function setMethod(m) {
  currentMethod = m;
  document.querySelectorAll('.method-btn[data-method]').forEach(b => b.classList.toggle('active', b.dataset.method === m));
  const rr = document.getElementById('rerollRow');
  if (rr) rr.style.display = m === 'roll' ? 'block' : 'none';
  if (m === 'roll' && !currentRolls) {
    currentRolls = [];
    for (let i = 0; i < 6; i++) currentRolls.push(roll4d6());
    currentRolls.sort((a, b) => b - a);
  }
  if (pendingClass) renderClassSection();
  if (classConfirmed) renderCharacter();
  saveCharState();
}
function rerollStats() {
  currentRolls = [];
  for (let i = 0; i < 6; i++) currentRolls.push(roll4d6());
  currentRolls.sort((a, b) => b - a);
  if (pendingClass) renderClassSection();
  if (classConfirmed) {
    currentSheetState = null;
    try { localStorage.removeItem('pigSheetState'); } catch(e) {}
    renderCharacter();
  }
  saveCharState();
}

function selectPendingClass(cls) {
  pendingClass = cls;
  renderClassSection();
}
function confirmClass() {
  if (!pendingClass) return;
  currentClass = pendingClass;
  pendingClass = null;
  previousClass = null;
  classConfirmed = true;
  if (!currentSheetState || currentSheetState.classKey !== currentClass) {
    currentSheetState = null;
    try { localStorage.removeItem('pigSheetState'); } catch(e) {}
  }
  saveCharState();
  renderAll();
  toast('✅ Класс подтверждён');
  if (typeof CASTER_CLASSES !== 'undefined' && CASTER_CLASSES.includes(currentClass)) {
    setTimeout(openSpellPicker, 150);
  }
}
function cancelChangeClass() {
  if (previousClass) {
    currentClass = previousClass;
    previousClass = null;
    classConfirmed = true;
    pendingClass = null;
    renderAll();
  } else {
    pendingClass = null;
    renderClassSection();
  }
}
function changeClass() {
  previousClass = currentClass;
  classConfirmed = false;
  pendingClass = null;
  renderAll();
}

function generateCharacter(className, method) {
  const cls = CLASSES[className];
  if (!cls) return null;
  let raw = {};
  if (method === 'standard') {
    cls.priority.forEach((a, i) => raw[a] = STANDARD_ARRAY[i]);
  } else {
    const rolls = currentRolls || [];
    cls.priority.forEach((a, i) => raw[a] = rolls[i] || 10);
  }
  const scores = {};
  ['str','dex','con','int','wis','cha'].forEach(a => {
    const total = raw[a] + (RACE_BONUS[a] || 0);
    scores[a] = { base: raw[a], bonus: RACE_BONUS[a] || 0, total, mod: Math.floor((total - 10) / 2) };
  });
  const hp = Math.max(1, cls.hitDie + scores.con.mod);
  const ac = cls.acFn(scores);
  const profBonus = 2;
  const saves = {};
  ['str','dex','con','int','wis','cha'].forEach(a => {
    saves[a] = { mod: scores[a].mod + (cls.saves.includes(a) ? profBonus : 0), prof: cls.saves.includes(a) };
  });
  const isRogue = className === 'rogue';
  const expertise = isRogue ? cls.skills.slice(0, 2) : [];
  const skills = ALL_SKILLS.map(sk => {
    const abilMod = scores[sk.abil].mod;
    const isProf = cls.skills.includes(sk.name);
    const isExpert = expertise.includes(sk.name);
    let total = abilMod;
    if (isProf) total += profBonus;
    if (isExpert) total += profBonus;
    return { ...sk, mod: total, prof: isProf, expert: isExpert };
  });
  const perceptionSkill = skills.find(s => s.name === 'Восприятие');
  const passivePerception = 10 + perceptionSkill.mod;
  const weaponMod = scores[cls.weaponStat].mod;
  const weaponBonus = weaponMod + profBonus;
  const dmgBonus = weaponMod !== 0 ? (weaponMod > 0 ? '+' + weaponMod : weaponMod) : '';
  const weaponFull = cls.weaponDmg + dmgBonus;
  const initMod = scores.dex.mod;
  return { cls, classKey: className, scores, hp, ac, saves, skills, passivePerception, profBonus,
    weaponBonus, weaponFull, initMod };
}

function fmtMod(n) { return n >= 0 ? '+' + n : '' + n; }
function escapeHtml(s) { return String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

// ===== SHEET STATE =====
function initSlots(classKey) {
  const casters = ['wizard', 'sorcerer', 'bard', 'cleric', 'druid'];
  if (casters.includes(classKey)) return [{ level: 1, total: 2, used: 0, reset: 'long' }];
  if (classKey === 'warlock') return [{ level: 1, total: 1, used: 0, reset: 'short' }];
  return [];
}
function initResources(classKey, char) {
  const r = [];
  if (classKey === 'barbarian') r.push({ name: 'Ярость', total: 2, used: 0, reset: 'long' });
  if (classKey === 'bard') r.push({ name: 'Вдохновение', total: Math.max(1, char.scores.cha.mod), used: 0, reset: 'long' });
  if (classKey === 'fighter') r.push({ name: 'Второе дыхание', total: 1, used: 0, reset: 'short' });
  if (classKey === 'paladin') r.push({ name: 'Божественное чувство', total: Math.max(1, 1 + char.scores.cha.mod), used: 0, reset: 'long' });
  if (classKey === 'wizard') r.push({ name: 'Вост. магии', total: 1, used: 0, reset: 'long' });
  return r;
}
function buildSheetState(char, classKey) {
  return {
    classKey,
    hp: char.hp, maxHp: char.hp, tempHp: 0,
    slots: initSlots(classKey),
    resources: initResources(classKey, char),
    spells: { cantrips: [], level1: [] },
    inventory: char.cls.equipment.split(',').map(s => ({ name: s.trim(), qty: 1 })),
    wallet: { gold: 50, silver: 0, copper: 0 },
    panels: {}
  };
}
function saveSheetState() {
  try { if (currentSheetState) localStorage.setItem('pigSheetState', JSON.stringify(currentSheetState)); } catch(e) {}
}
function loadSheetState() {
  try { const s = localStorage.getItem('pigSheetState'); if (s) return JSON.parse(s); } catch(e) {}
  return null;
}

// ===== CHAR STATE PERSIST =====
function saveCharState() {
  try {
    const nameEl = document.getElementById('charName');
    localStorage.setItem('pigCharState', JSON.stringify({
      currentClass, currentMethod, currentRolls, classConfirmed, pendingClass,
      name: (nameEl && nameEl.value) || ''
    }));
  } catch(e) {}
}
function loadCharState() {
  try {
    const s = localStorage.getItem('pigCharState');
    if (!s) return null;
    return JSON.parse(s);
  } catch(e) { return null; }
}

// ===== DYNAMIC ACTIONS =====
function changeHp(d) {
  if (!currentSheetState) return;
  currentSheetState.hp = Math.max(0, Math.min(currentSheetState.maxHp, currentSheetState.hp + d));
  saveSheetState(); renderCharacter();
}
function toggleSlot(si, di) {
  if (!currentSheetState) return;
  const s = currentSheetState.slots[si];
  if (di < s.used) s.used = di;
  else s.used = Math.min(s.total, di + 1);
  saveSheetState(); renderCharacter();
}
function toggleResource(ri, di) {
  if (!currentSheetState) return;
  const r = currentSheetState.resources[ri];
  if (di < r.used) r.used = di;
  else r.used = Math.min(r.total, di + 1);
  saveSheetState(); renderCharacter();
}
function togglePanel(el) {
  const panel = el.closest('.cs-collapsible');
  if (!panel) return;
  const key = panel.dataset.panelKey;
  const isOpen = panel.dataset.open !== 'false';
  panel.dataset.open = isOpen ? 'false' : 'true';
  if (currentSheetState && key) {
    if (!currentSheetState.panels) currentSheetState.panels = {};
    currentSheetState.panels[key] = !isOpen;
    saveSheetState();
  }
}
function addItem() {
  const name = prompt('Название предмета:');
  if (!name || !name.trim() || !currentSheetState) return;
  currentSheetState.inventory.push({ name: name.trim(), qty: 1 });
  saveSheetState(); renderCharacter();
}
function removeItem(i) {
  if (!currentSheetState) return;
  currentSheetState.inventory.splice(i, 1);
  saveSheetState(); renderCharacter();
}
function editQty(i, delta) {
  if (!currentSheetState) return;
  const it = currentSheetState.inventory[i];
  it.qty = Math.max(1, it.qty + delta);
  saveSheetState(); renderCharacter();
}
function changeWallet(coin, delta) {
  if (!currentSheetState) return;
  currentSheetState.wallet[coin] = Math.max(0, currentSheetState.wallet[coin] + delta);
  saveSheetState(); renderCharacter();
}
function editWallet(coin) {
  if (!currentSheetState) return;
  const v = prompt('Сколько ' + (coin === 'gold' ? 'золотых' : coin === 'silver' ? 'серебряных' : 'медных') + '?', currentSheetState.wallet[coin]);
  if (v === null) return;
  const n = parseInt(v, 10);
  if (isNaN(n) || n < 0) return;
  currentSheetState.wallet[coin] = n;
  saveSheetState(); renderCharacter();
}
function longRest() {
  if (!currentSheetState) return;
  currentSheetState.hp = currentSheetState.maxHp;
  currentSheetState.tempHp = 0;
  currentSheetState.slots.forEach(s => s.used = 0);
  currentSheetState.resources.forEach(r => r.used = 0);
  saveSheetState(); renderCharacter();
  toast('🌙 Долгий отдых — всё восстановлено');
}
function shortRest() {
  if (!currentSheetState) return;
  currentSheetState.slots.forEach(s => { if (s.reset === 'short') s.used = 0; });
  currentSheetState.resources.forEach(r => { if (r.reset === 'short') r.used = 0; });
  saveSheetState(); renderCharacter();
  toast('☕ Короткий отдых');
}
function resetSheet() {
  if (!confirm('Сбросить всё состояние листа (HP, инвентарь, кошелёк)?')) return;
  if (currentClass) {
    const char = generateCharacter(currentClass, currentMethod);
    currentSheetState = buildSheetState(char, currentClass);
    saveSheetState();
    renderCharacter();
    toast('↺ Сброшено');
  }
}

// ===== RENDER: CLASS SECTION =====
function renderClassSection() {
  const el = document.getElementById('classSection');
  if (!el) return;

  if (!classConfirmed && !pendingClass) {
    let html = '<div class="field-label">Выбери класс</div><div class="class-grid">';
    Object.entries(CLASSES).forEach(([key, cls]) => {
      html += `<button class="class-btn" data-class="${key}" onclick="selectPendingClass('${key}')">
        <div class="class-icon">${cls.icon}</div>
        <div class="class-name">${cls.name}</div>
      </button>`;
    });
    html += '</div>';
    el.innerHTML = html;
  } else if (!classConfirmed && pendingClass) {
    const cls = CLASSES[pendingClass];
    const preview = generateCharacter(pendingClass, currentMethod);
    const cancelLabel = previousClass ? 'Отмена' : 'Другой';
    el.innerHTML = `
      <div class="field-label">Подтверди выбор</div>
      <div class="class-preview">
        <div class="class-preview-icon">${cls.icon}</div>
        <div class="class-preview-name">${cls.name}</div>
        <div class="class-preview-stats">
          <span>❤ ${preview.hp} HP</span>
          <span>🛡 ${preview.ac} КД</span>
          <span>⚔ ${fmtMod(preview.weaponBonus)}</span>
        </div>
        <div class="class-preview-saves">Спасброски: ${cls.saves.map(a => ABIL_SHORT[a]).join(' · ')}</div>
      </div>
      <div class="class-preview-actions">
        <button class="confirm-btn primary" onclick="confirmClass()">✅ Подтвердить</button>
        <button class="confirm-btn" onclick="cancelChangeClass()">↩ ${cancelLabel}</button>
      </div>
    `;
  } else {
    el.innerHTML = '';
  }
}

// ===== RENDER: CHARACTER =====
function panelOpen(key, def) {
  if (!currentSheetState || !currentSheetState.panels) return def;
  const v = currentSheetState.panels[key];
  return v === undefined ? def : v;
}

function renderCharacter() {
  const sheet = document.getElementById('charSheet');
  if (!sheet) return;

  if (!classConfirmed || !currentClass) {
    sheet.innerHTML = '<div class="empty-sheet">Выбери и подтверди класс ↑</div>';
    currentChar = null;
    return;
  }

  const char = generateCharacter(currentClass, currentMethod);
  currentChar = char;
  if (!char) return;

  if (!currentSheetState || currentSheetState.classKey !== currentClass) {
    const saved = loadSheetState();
    if (saved && saved.classKey === currentClass) currentSheetState = saved;
    else currentSheetState = buildSheetState(char, currentClass);
  }
  currentSheetState.maxHp = char.hp;
  if (currentSheetState.hp > currentSheetState.maxHp) currentSheetState.hp = currentSheetState.maxHp;
  if (!currentSheetState.spells) currentSheetState.spells = { cantrips: [], level1: [] };
  saveSheetState();

  const nameEl = document.getElementById('charName');
  const name = (nameEl && nameEl.value.trim()) || 'Хряк';
  const c = char.cls;
  const S = currentSheetState;
  const esc = escapeHtml;

  let html = '<div class="cs">';

  html += `<div class="cs-header">
    <div class="cs-name">${esc(name)}</div>
    <div class="cs-meta">Хряк · <b>${c.name}</b> · 1 уровень · Нейтральный</div>
    <div class="cs-header-actions">
      <button class="change-class-btn" onclick="changeClass()">⚙ Сменить</button>
      <button class="change-class-btn danger" onclick="recreateCharacter()">↺ Пересоздать</button>
    </div>
  </div>`;

  const hpClass = S.hp <= S.maxHp / 3 ? 'hp-current low' : 'hp-current';
  html += '<div class="cs-combat-bar">';
  html += `<div class="cs-combat-box">
    <div class="cs-combat-label">❤ Хиты</div>
    <div class="hp-tracker">
      <button onclick="changeHp(-1)">−</button>
      <div class="hp-display"><span class="${hpClass}">${S.hp}</span><span class="hp-max">/${S.maxHp}</span></div>
      <button onclick="changeHp(1)">+</button>
    </div>
    ${S.tempHp > 0 ? `<div class="temp-hp">+${S.tempHp} временных</div>` : ''}
  </div>`;
  html += `<div class="cs-combat-box">
    <div class="cs-combat-label">🛡 КД</div>
    <div class="cs-combat-val ac">${char.ac}</div>
    <div class="cs-combat-note">${c.acNote}</div>
  </div>`;
  html += '</div>';

  html += '<div class="cs-quick">';
  html += `<div class="cs-quick-box" onclick="rollCheck(${char.initMod}, 'Инициатива')">
    <div class="cs-quick-label">Инициатива</div><div class="cs-quick-val">${fmtMod(char.initMod)}</div></div>`;
  html += `<div class="cs-quick-box">
    <div class="cs-quick-label">Скорость</div><div class="cs-quick-val">30 фт</div></div>`;
  html += `<div class="cs-quick-box">
    <div class="cs-quick-label">Проф.</div><div class="cs-quick-val">+${char.profBonus}</div></div>`;
  html += `<div class="cs-quick-box">
    <div class="cs-quick-label">Пасс.воспр.</div><div class="cs-quick-val">${char.passivePerception}</div></div>`;
  html += '</div>';

  html += '<div class="cs-abilities">';
  ['str','dex','con','int','wis','cha'].forEach(a => {
    const s = char.scores[a];
    html += `<div class="cs-ability" onclick="rollCheck(${s.mod}, '${ABIL_NAMES[a]}')">
      <div class="cs-ability-name">${ABIL_SHORT[a]}</div>
      <div class="cs-ability-val">${s.total}</div>
      <div class="cs-ability-mod">${fmtMod(s.mod)}</div>
    </div>`;
  });
  html += '</div>';

  html += '<div class="cs-panel"><div class="cs-panel-title">⚔ Атаки</div><div class="cs-panel-body">';
  html += `<div class="cs-attack-row">
    <div class="atk-main">
      <div class="atk-name">${c.weapon}</div>
      <div class="atk-meta">${char.weaponFull} · ${c.weaponType}</div>
    </div>
    <div class="atk-actions">
      <button class="atk-btn" onclick="rollAttack(${char.weaponBonus}, '${c.weapon}')">🎲 ${fmtMod(char.weaponBonus)}</button>
      <button class="atk-btn dmg" onclick="rollDamage('${char.weaponFull}', '${c.weapon}')">💥</button>
    </div>
  </div>`;
  html += '</div></div>';

  if (S.slots.length) {
    html += '<div class="cs-panel"><div class="cs-panel-title">✨ Ячейки заклинаний</div><div class="cs-panel-body">';
    S.slots.forEach((s, si) => {
      let dots = '';
      for (let i = 0; i < s.total; i++) {
        const used = i < s.used ? ' used' : '';
        const shortCls = s.reset === 'short' && !used ? ' res-short' : '';
        dots += `<button class="slot-dot${used}${shortCls}" onclick="toggleSlot(${si}, ${i})"></button>`;
      }
      html += `<div class="slot-row"><span>Круг ${s.level} <small style="color:var(--text-dim);font-size:10px;">(${s.reset==='short'?'кор.':'долг.'})</small></span><div class="slot-dots">${dots}</div></div>`;
    });
    html += '</div></div>';
  }

  if (S.resources.length) {
    html += '<div class="cs-panel"><div class="cs-panel-title">🔥 Ресурсы</div><div class="cs-panel-body">';
    S.resources.forEach((r, ri) => {
      let dots = '';
      for (let i = 0; i < r.total; i++) {
        const used = i < r.used ? ' used' : '';
        dots += `<button class="slot-dot${used}" onclick="toggleResource(${ri}, ${i})"></button>`;
      }
      html += `<div class="slot-row"><span>${r.name} <small style="color:var(--text-dim);font-size:10px;">(${r.reset==='short'?'кор.':'долг.'})</small></span><div class="slot-dots">${dots}</div></div>`;
    });
    html += '</div></div>';
  }

  if (typeof CASTER_CLASSES !== 'undefined' && CASTER_CLASSES.includes(currentClass)) {
    const picks = SPELL_PICKS[currentClass] || { cantrips: 0, level1: 0 };
    const knownCantrips = (S.spells.cantrips || []).map(id => SPELLS[id] ? { id, ...SPELLS[id] } : null).filter(Boolean);
    const knownLevel1 = (S.spells.level1 || []).map(id => SPELLS[id] ? { id, ...SPELLS[id] } : null).filter(Boolean);
    const hasSpells = knownCantrips.length > 0 || knownLevel1.length > 0;
    const castStat = CAST_STAT[currentClass];
    const spellMod = char.scores[castStat].mod;
    const saveDC = 8 + char.profBonus + spellMod;

    html += `<div class="cs-panel">
      <div class="cs-panel-title">
        <span>🔮 Заклинания <span style="color:var(--text-dim);font-weight:500;font-size:10px;">DC ${saveDC}</span></span>
        <button class="mini-btn" style="width:auto;padding:0 10px;height:24px;font-size:11px;margin-left:auto;" onclick="openSpellPicker()">
          ${hasSpells ? 'Изменить' : 'Выбрать'}
        </button>
      </div>
      <div class="cs-panel-body">`;

    if (!hasSpells) {
      html += `<div class="cs-line" style="text-align:center;color:var(--text-dim);">
        Заклинания не выбраны — нажми «Выбрать»<br>
        <small style="font-size:11px;">Доступно: ${picks.cantrips} заговоров, ${picks.level1} заклинаний 1 круга</small>
      </div>`;
    } else {
      knownCantrips.forEach(sp => {
        html += `<div class="cs-attack-row spell-row" onclick="openSpellDetail('${sp.id}')">
          <div class="atk-main">
            <div class="atk-name">${sp.name} <span class="spell-tag">· заговор</span></div>
            <div class="atk-meta">${sp.school} · ${sp.range}${sp.dmg ? ` · ${sp.dmg} ${sp.dmgType || ''}` : ''}</div>
          </div>
          <div class="spell-arrow">›</div>
        </div>`;
      });
      knownLevel1.forEach(sp => {
        html += `<div class="cs-attack-row spell-row" onclick="openSpellDetail('${sp.id}')">
          <div class="atk-main">
            <div class="atk-name">🔥 ${sp.name} <span class="spell-tag">· 1 круг</span></div>
            <div class="atk-meta">${sp.school} · ${sp.range}${sp.dmg ? ` · ${sp.dmg} ${sp.dmgType || ''}` : ''}</div>
          </div>
          <div class="spell-arrow">›</div>
        </div>`;
      });
    }
    html += '</div></div>';
  }

  const savesOpen = panelOpen('saves', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="saves" data-open="${savesOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>🛡 Спасброски</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  ['str','dex','con','int','wis','cha'].forEach(a => {
    const sv = char.saves[a];
    const dot = sv.prof ? '<span class="dot">●</span>' : '<span class="spacer-dot">●</span>';
    html += `<div class="cs-row cs-row-clickable" onclick="rollCheck(${sv.mod}, 'Спас. ${ABIL_NAMES[a]}')">
      <span class="cs-row-name">${dot}${ABIL_NAMES[a]}</span>
      <span class="cs-row-val ${sv.prof?'prof':''}">${fmtMod(sv.mod)}</span>
    </div>`;
  });
  html += '</div></div>';

  const skillsOpen = panelOpen('skills', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="skills" data-open="${skillsOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>📚 Навыки</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  char.skills.forEach(sk => {
    const dot = sk.prof ? '<span class="dot">●</span>' : '<span class="spacer-dot">●</span>';
    const expertMark = sk.expert ? ' ●●' : '';
    html += `<div class="cs-row cs-row-clickable" onclick="rollCheck(${sk.mod}, '${esc(sk.name)}')">
      <span class="cs-row-name">${dot}${esc(sk.name)}${expertMark ? `<span style="color:var(--green);font-size:11px">${expertMark}</span>` : ''} <span class="cs-row-abil">${ABIL_SHORT[sk.abil]}</span></span>
      <span class="cs-row-val ${sk.prof ? 'prof' : ''}">${fmtMod(sk.mod)}</span>
    </div>`;
  });
  html += '</div></div>';

  const invOpen = panelOpen('inventory', true);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="inventory" data-open="${invOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)">
      <span>🎒 Инвентарь</span>
      <span style="display:flex;align-items:center;gap:6px;margin-left:auto;">
        <button class="mini-btn" onclick="event.stopPropagation(); addItem()">+</button>
        <span class="cs-toggle">▾</span>
      </span>
    </div>
    <div class="cs-panel-body">`;
  if (!S.inventory.length) {
    html += '<div class="cs-line" style="text-align:center;color:var(--text-dim);">Пусто</div>';
  }
  S.inventory.forEach((it, i) => {
    html += `<div class="inv-item">
      <span class="inv-name">${esc(it.name)}</span>
      <button class="mini-btn" onclick="editQty(${i}, -1)">−</button>
      <span class="inv-qty">${it.qty}</span>
      <button class="mini-btn" onclick="editQty(${i}, 1)">+</button>
      <button class="mini-x" onclick="removeItem(${i})">×</button>
    </div>`;
  });
  html += '</div></div>';

  const walletOpen = panelOpen('wallet', true);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="wallet" data-open="${walletOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>💰 Кошелёк</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  [{k:'gold',l:'Золото',i:'🟡'},{k:'silver',l:'Серебро',i:'⚪'},{k:'copper',l:'Медь',i:'🟤'}].forEach(co => {
    html += `<div class="wallet-row">
      <span class="wallet-label">${co.i} ${co.l}</span>
      <div class="wallet-ctrl">
        <button onclick="changeWallet('${co.k}', -1)">−</button>
        <span class="wallet-val" onclick="editWallet('${co.k}')">${S.wallet[co.k]}</span>
        <button onclick="changeWallet('${co.k}', 1)">+</button>
      </div>
    </div>`;
  });
  html += '</div></div>';

  html += '<div class="cs-panel"><div class="cs-panel-title">🌟 Умения</div><div class="cs-panel-body">';
  c.features.forEach(f => {
    html += `<div class="cs-feature"><div class="feat-name">${f.name}</div><div class="feat-desc">${f.desc}</div></div>`;
  });
  if (typeof RACE_FEATURES !== 'undefined') {
    RACE_FEATURES.forEach(f => {
      html += `<div class="cs-feature"><div class="feat-name">${f.name}</div><div class="feat-desc">${f.desc}</div></div>`;
    });
  }
  html += '</div></div>';

  const profsOpen = panelOpen('profs', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="profs" data-open="${profsOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>📋 Владение</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">
      <div class="cs-line"><b>Оружие:</b> ${c.weapons}</div>
      <div class="cs-line"><b>Доспехи:</b> ${c.armor}</div>
      <div class="cs-line"><b>Инструменты:</b> ${c.tools}</div>
    </div>
  </div>`;

  html += `<div class="cs-actions">
    <button onclick="shortRest()">☕ Короткий</button>
    <button onclick="longRest()">🌙 Долгий</button>
    <button onclick="resetSheet()">↺ Сброс</button>
  </div>`;

  html += '</div>';
  sheet.innerHTML = html;
}

// ===== SPELL DETAIL MODAL =====
function openSpellDetail(spellId) {
  const sp = SPELLS[spellId];
  if (!sp || !currentChar || !currentSheetState) return;
  const modal = document.getElementById('modalBackdrop');
  if (!modal) return;

  const castStat = CAST_STAT[currentClass];
  const spellMod = currentChar.scores[castStat].mod;
  const saveDC = 8 + currentChar.profBonus + spellMod;
  const atkBonus = currentChar.profBonus + spellMod;

  const isLvl1 = sp.level === 1;
  const slot = isLvl1 ? currentSheetState.slots.find(s => s.level === 1) : null;
  const hasSlot = !isLvl1 || (slot && slot.used < slot.total);

  const typeLabels = {
    attack: '⚔ Атака заклинанием',
    save: '🌀 Спасбросок',
    auto: '✨ Авто-попадание',
    heal: '💚 Лечение',
    utility: '✦ Утилита'
  };
  const levelLabel = sp.level === 0 ? 'Заговор · ' + sp.school : '1-й круг · ' + sp.school;

  let html = `<div class="spell-detail">`;
  html += `<div class="sd-icon">${isLvl1 ? '🔥' : '✨'}</div>`;
  html += `<div class="sd-name">${sp.name}</div>`;
  html += `<div class="sd-sub">${levelLabel}</div>`;
  html += `<div class="sd-type-badge">${typeLabels[sp.type] || '✦'}</div>`;

  html += `<div class="sd-grid">`;
  html += `<div class="sd-cell"><div class="sd-cell-label">Время</div><div class="sd-cell-val">${sp.time}</div></div>`;
  html += `<div class="sd-cell"><div class="sd-cell-label">Дистанция</div><div class="sd-cell-val">${sp.range}</div></div>`;
  html += `<div class="sd-cell"><div class="sd-cell-label">Компоненты</div><div class="sd-cell-val">${sp.comp || '—'}</div></div>`;
  html += `<div class="sd-cell"><div class="sd-cell-label">Длительность</div><div class="sd-cell-val">${sp.duration}</div></div>`;
  html += `</div>`;

  html += `<div class="sd-desc">${sp.desc}</div>`;

  if (sp.type === 'attack') {
    html += `<div class="sd-math"><b>Атака:</b> 🎲 d20 ${fmtMod(atkBonus)}${sp.dmg ? ` · <b>Урон:</b> 💥 ${sp.dmg} ${sp.dmgType || ''}` : ''}</div>`;
  } else if (sp.type === 'save') {
    html += `<div class="sd-math"><b>Спас. DC:</b> ${saveDC}${sp.save ? ` (${ABIL_SHORT[sp.save]})` : ''}${sp.dmg ? ` · <b>Урон:</b> 💥 ${sp.dmg} ${sp.dmgType || ''}` : ''}</div>`;
  } else if (sp.type === 'auto') {
    html += `<div class="sd-math"><b>Урон:</b> 💥 ${sp.dmg} ${sp.dmgType || ''} <span style="color:var(--green)">(без броска атаки)</span></div>`;
  } else if (sp.type === 'heal') {
    const healExpr = sp.heal + (spellMod >= 0 ? '+' + spellMod : String(spellMod));
    html += `<div class="sd-math"><b>Лечение:</b> 💚 ${healExpr} HP</div>`;
  }

  if (isLvl1) {
    if (hasSlot) {
      html += `<div class="sd-slot-info ok">🔥 Тратит 1 ячейку · осталось ${slot.total - slot.used}/${slot.total}</div>`;
    } else {
      html += `<div class="sd-slot-info bad">❌ Нет свободных ячеек 1 круга</div>`;
    }
  } else {
    html += `<div class="sd-slot-info free">✨ Заговор · ячейка не тратится</div>`;
  }

  html += `<div class="sd-actions">`;
  if (hasSlot) {
    html += `<button class="sd-cast-btn" onclick="castFromDetail('${sp.id}')">${isLvl1 ? '🔥' : '✨'} Произнести</button>`;
  } else {
    html += `<button class="sd-cast-btn" disabled>Нет ячеек</button>`;
  }
  html += `<button class="sd-close-btn" onclick="closeModal()">Закрыть</button>`;
  html += `</div>`;

  html += `</div>`;

  document.getElementById('modalContent').innerHTML = html;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function castFromDetail(spellId) {
  closeModal();
  setTimeout(() => castAndRoll(spellId), 80);
}

// ===== SPELL PICKER =====
function openSpellPicker() {
  if (!currentClass || !currentSheetState) return;
  if (typeof SPELL_PICKS === 'undefined' || !SPELL_PICKS[currentClass]) return;
  if (!currentSheetState.spells) currentSheetState.spells = { cantrips: [], level1: [] };
  const modal = document.getElementById('modalBackdrop');
  if (!modal) return;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  renderSpellPicker();
}

function closeSpellPicker() {
  closeModal();
  renderCharacter();
}

function renderSpellPicker() {
  const S = currentSheetState;
  if (!S || !S.spells) S.spells = { cantrips: [], level1: [] };
  const picks = SPELL_PICKS[currentClass];
  const chosenCantrips = S.spells.cantrips || [];
  const chosenLevel1 = S.spells.level1 || [];
  const cls = CLASSES[currentClass];

  let html = `<div class="sb-header">
    <div class="sb-name">Заклинания</div>
    <div class="sb-count">${cls.icon} ${cls.name}</div>
  </div>`;

  html += `<p class="hint" style="margin:0 0 4px;">
    Заговоры: <b style="color:var(--accent)">${chosenCantrips.length}/${picks.cantrips}</b> ·
    1 круг: <b style="color:var(--accent)">${chosenLevel1.length}/${picks.level1}</b>
  </p>`;

  const cantrips = getSpellsForClass(currentClass, 0);
  if (cantrips.length) {
    html += '<div class="sb-section-title" style="margin-top:14px;">Заговоры (бесплатно)</div>';
    cantrips.forEach(s => {
      const picked = chosenCantrips.includes(s.id);
      const full = !picked && chosenCantrips.length >= picks.cantrips;
      html += spellPickCard(s, picked, full, 0);
    });
  }

  const lvl1 = getSpellsForClass(currentClass, 1);
  if (lvl1.length) {
    html += '<div class="sb-section-title" style="margin-top:18px;">1-й круг (тратит ячейку)</div>';
    lvl1.forEach(s => {
      const picked = chosenLevel1.includes(s.id);
      const full = !picked && chosenLevel1.length >= picks.level1;
      html += spellPickCard(s, picked, full, 1);
    });
  }

  html += `<div class="cs-actions" style="margin-top:20px;">
    <button class="primary" onclick="closeSpellPicker()">Готово</button>
  </div>`;

  document.getElementById('modalContent').innerHTML = html;
}

function spellPickCard(sp, picked, full, level) {
  const disabled = full ? 'disabled' : '';
  const cls = picked ? 'picked' : '';
  return `<div class="sb-attack spell-pick ${cls} ${disabled}"
    onclick="${full ? '' : `toggleSpellPick('${sp.id}', ${level})`}">
    <div style="flex:1;min-width:0;">
      <div class="sb-atk-name">${sp.name}</div>
      <div style="font-size:11px;color:var(--text-muted);margin-top:2px;line-height:1.35;">
        <b style="color:var(--accent);font-weight:600;">${sp.school}</b> · ${sp.time} · ${sp.range}
        ${sp.dmg ? ` · <b style="color:var(--enemy);">${sp.dmg} ${sp.dmgType || ''}</b>` : ''}
      </div>
      <div style="font-size:11px;color:var(--text-dim);margin-top:3px;line-height:1.35;">${sp.desc}</div>
    </div>
    <div class="sb-atk-math" style="min-width:32px;text-align:center;">${picked ? '✓' : '+'}</div>
  </div>`;
}

function toggleSpellPick(id, level) {
  if (!currentSheetState) return;
  if (!currentSheetState.spells) currentSheetState.spells = { cantrips: [], level1: [] };
  const picks = SPELL_PICKS[currentClass];
  const key = level === 0 ? 'cantrips' : 'level1';
  const max = level === 0 ? picks.cantrips : picks.level1;
  const arr = currentSheetState.spells[key];
  const idx = arr.indexOf(id);
  if (idx >= 0) {
    arr.splice(idx, 1);
  } else if (arr.length < max) {
    arr.push(id);
  }
  saveSheetState();
  renderSpellPicker();
}

// ===== CAST =====
function castAndRoll(spellId) {
  const sp = SPELLS[spellId];
  if (!sp || !currentSheetState) return;
  const S = currentSheetState;

  if (sp.level === 1) {
    const slot = S.slots.find(s => s.level === 1);
    if (!slot || slot.used >= slot.total) {
      toast('❌ Нет ячеек 1-го круга');
      return;
    }
    slot.used++;
    saveSheetState();
  }

  const castStat = CAST_STAT[currentClass];
  const char = currentChar;
  if (!char) return;
  const spellMod = char.scores[castStat].mod;
  const saveDC = 8 + char.profBonus + spellMod;
  const atkBonus = char.profBonus + spellMod;
  const slotMark = sp.level === 1 ? ' 🔥' : '';

  if (sp.type === 'attack' && sp.dmg) {
    const d = Math.floor(Math.random() * 20) + 1;
    const total = d + atkBonus;
    const crit = d === 20 ? ' 🎯' : d === 1 ? ' 💀' : '';
    const dmg = rollDiceExpr(sp.dmg);
    toast(`⚔ ${sp.name}${slotMark}: 🎲 ${d}${fmtMod(atkBonus)}=${total}${crit} · 💥 ${dmg.total}`);
  } else if (sp.type === 'save' && sp.dmg) {
    const dmg = rollDiceExpr(sp.dmg);
    toast(`🌀 ${sp.name}${slotMark}: спас. DC ${saveDC} · 💥 ${dmg.total}`);
  } else if (sp.type === 'auto' && sp.dmg) {
    const dmg = rollDiceExpr(sp.dmg);
    toast(`✨ ${sp.name}${slotMark}: 💥 ${dmg.total}`);
  } else if (sp.type === 'heal') {
    const expr = sp.heal + (spellMod >= 0 ? '+' + spellMod : String(spellMod));
    const heal = rollDiceExpr(expr);
    toast(`💚 ${sp.name}${slotMark}: +${heal.total} HP`);
  } else if (sp.type === 'save') {
    toast(`🌀 ${sp.name}${slotMark}: спас. DC ${saveDC}`);
  } else {
    toast(`✨ ${sp.name}${slotMark}`);
  }

  renderCharacter();
}

function rollDiceExpr(expr) {
  let total = 0;
  const parts = [];
  const tokens = String(expr).replace(/\s+/g, '').match(/[+-]?[^+-]+/g) || [];
  for (const tok of tokens) {
    const sign = tok.startsWith('-') ? -1 : 1;
    const body = tok.replace(/^[+-]/, '');
    const m = body.match(/^(\d+)d(\d+)$/);
    if (m) {
      const cnt = +m[1], sides = +m[2];
      const rolls = [];
      let sub = 0;
      for (let i = 0; i < cnt; i++) {
        const r = Math.floor(Math.random() * sides) + 1;
        rolls.push(r);
        sub += r;
      }
      parts.push((sign < 0 ? '−' : '+') + '[' + rolls.join('+') + ']');
      total += sign * sub;
    } else if (/^\d+$/.test(body)) {
      parts.push((sign < 0 ? '−' : '+') + body);
      total += sign * parseInt(body, 10);
    }
  }
  return { total, display: parts.join('').replace(/^\+/, '') + ' = ' + total };
}

// ===== RECREATE =====
function recreateCharacter() {
  if (!confirm('Пересоздать персонажа? Текущий лист, заклинания и броски будут потеряны.')) return;
  currentClass = null;
  classConfirmed = false;
  pendingClass = null;
  previousClass = null;
  currentSheetState = null;
  currentRolls = null;
  currentChar = null;
  currentMethod = 'standard';
  try { localStorage.removeItem('pigSheetState'); } catch(e) {}
  const nameEl = document.getElementById('charName');
  if (nameEl) nameEl.value = '';
  document.querySelectorAll('.method-btn[data-method]').forEach(b => b.classList.toggle('active', b.dataset.method === 'standard'));
  const rr = document.getElementById('rerollRow');
  if (rr) rr.style.display = 'none';
  saveCharState();
  renderAll();
  toast('🔄 Персонаж сброшен');
}

// ===== RENDER ALL =====
function renderAll() {
  const nameSection = document.getElementById('nameSection');
  if (nameSection) {
    nameSection.style.display = (classConfirmed && currentClass) ? 'none' : '';
  }
  renderClassSection();
  renderCharacter();
}

// ===== INIT =====
function initApp() {
  restoreChecks();

  if (isGM) {
    renderEnemyGrid();
    loadInit();
    updateTimerDisplay();
    setupBattleMapEvents();
    if (!loadMapState()) {
      syncCanvasAspect();
      generateMapScene('casino');
    } else {
      updateMapTexts();
      applyMapTransform();
      drawBattleMap();
    }
    const savedTab = localStorage.getItem('pigTab');
    if (savedTab) {
      const tabBtn = document.querySelector(`nav button[onclick*="'${savedTab}'"]`);
      if (tabBtn) showTab(savedTab, tabBtn);
    }
  }

  const saved = loadCharState();
  if (saved) {
    currentMethod = saved.currentMethod || 'standard';
    currentRolls = saved.currentRolls || null;
    const nameEl = document.getElementById('charName');
    if (nameEl && saved.name) nameEl.value = saved.name;
    document.querySelectorAll('.method-btn[data-method]').forEach(b => b.classList.toggle('active', b.dataset.method === currentMethod));
    const rr = document.getElementById('rerollRow');
    if (rr) rr.style.display = currentMethod === 'roll' ? 'block' : 'none';
    if (saved.classConfirmed && saved.currentClass && CLASSES[saved.currentClass]) {
      currentClass = saved.currentClass;
      classConfirmed = true;
    }
  }

  renderAll();

  const nameEl = document.getElementById('charName');
  if (nameEl) nameEl.addEventListener('input', () => {
    saveCharState();
    if (classConfirmed) renderCharacter();
  });
}

document.addEventListener('DOMContentLoaded', initApp);