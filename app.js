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
  try { localStorage.setItem('pigTab', name); } catch(e) {}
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
      html += `<div class="sb-attack" onclick="rollAttack(${bonus}, '${a.name.replace(/'/g, "\\'")}')">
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
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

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
let pendingClass = null;      // выбран, но не подтверждён
let classConfirmed = false;   // подтверждён и можно играть
let previousClass = null;     // для отмены "смены класса"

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
  // Обновляем превью, если класс уже выбран но не подтверждён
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
  const setup = document.getElementById('setupDetails');
  if (setup) setup.removeAttribute('open');
  saveCharState();
  renderAll();
  toast('✅ Класс подтверждён');
}
function cancelChangeClass() {
  if (previousClass) {
    // Отмена смены — возвращаем старый
    currentClass = previousClass;
    previousClass = null;
    classConfirmed = true;
    pendingClass = null;
    const setup = document.getElementById('setupDetails');
    if (setup) setup.removeAttribute('open');
    renderAll();
  } else {
    // Первый выбор — назад к сетке
    pendingClass = null;
    renderClassSection();
  }
}
function changeClass() {
  previousClass = currentClass;
  classConfirmed = false;
  pendingClass = null;
  const setup = document.getElementById('setupDetails');
  if (setup) setup.setAttribute('open', '');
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
    // Показываем сетку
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
    // Превью + подтверждение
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
    // Подтверждено — маленький бейдж
    const cls = CLASSES[currentClass];
    el.innerHTML = `
      <div class="class-badge">
        <span>${cls.icon} <b>${cls.name}</b> · 1 ур.</span>
        <button class="change-class-btn" onclick="changeClass()">⚙ Сменить</button>
      </div>
    `;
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

  // ATTACKS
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

  // SLOTS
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

  // RESOURCES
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

  // SAVES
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

  // SKILLS
  const skillsOpen = panelOpen('skills', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="skills" data-open="${skillsOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>📚 Навыки</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  char.skills.forEach(sk => {
    const dot = sk.prof ? '<span class="dot">●</span>' : '<span class="spacer-dot">●</span>';
    const expertMark = sk.expert ? ' ●●' : '';
    html += `<div class="cs-row cs-row-clickable" onclick="rollCheck(${sk.mod}, '${sk.name}')">
      <span class="cs-row-name">${dot}${esc(sk.name)}${expertMark ? `<span style="color:var(--green);font-size:11px">${expertMark}</span>` : ''} <span class="cs-row-abil">${ABIL_SHORT[sk.abil]}</span></span>
      <span class="cs-row-val ${sk.prof?'prof':''}">${fmtMod(sk.mod)}</span>
    </div>`;
  });
  html += '</div></div>';

  // INVENTORY
  const invOpen = panelOpen('inventory', true);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="inventory" data-open="${invOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)">
      <span>🎒 Инвентарь</span>
      <span style="display:flex; gap:6px; align-items:center;">
        <button class="mini-btn" onclick="event.stopPropagation(); addItem()" title="Добавить">+</button>
        <span class="cs-toggle">▾</span>
      </span>
    </div><div class="cs-panel-body">`;
  if (!S.inventory.length) {
    html += '<div class="cs-line" style="font-style:italic;">Пусто</div>';
  } else {
    S.inventory.forEach((it, i) => {
      html += `<div class="inv-item">
        <span class="inv-name">${esc(it.name)}</span>
        <button class="mini-x" onclick="editQty(${i}, -1)">−</button>
        <span class="inv-qty">×${it.qty}</span>
        <button class="mini-x" onclick="editQty(${i}, 1)">+</button>
        <button class="mini-x" onclick="removeItem(${i})" style="margin-left:4px;">×</button>
      </div>`;
    });
  }
  html += '</div></div>';

  // WALLET
  const walletOpen = panelOpen('wallet', true);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="wallet" data-open="${walletOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>💰 Кошелёк</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  const coins = [
    { key: 'gold', label: '🪙 Золото' },
    { key: 'silver', label: '⚪ Серебро' },
    { key: 'copper', label: '🟤 Медь' }
  ];
  coins.forEach(coin => {
    html += `<div class="wallet-row">
      <span class="wallet-label">${coin.label}</span>
      <div class="wallet-ctrl">
        <button onclick="event.stopPropagation(); changeWallet('${coin.key}', -1)">−</button>
        <span class="wallet-val" onclick="event.stopPropagation(); editWallet('${coin.key}')">${S.wallet[coin.key]}</span>
        <button onclick="event.stopPropagation(); changeWallet('${coin.key}', 1)">+</button>
      </div>
    </div>`;
  });
  html += '</div></div>';

  // FEATURES
  const featsOpen = panelOpen('features', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="features" data-open="${featsOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>🌟 Умения и черты</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  html += `<div class="cs-feature"><div class="feat-name">Железное брюхо</div><div class="feat-desc">Преимущество на спасброски от ядов и болезней.</div></div>`;
  html += `<div class="cs-feature"><div class="feat-name">Хрячье упрямство</div><div class="feat-desc">При 0 HP (если не убит сразу) реакцией встаёшь на колено. В следующий ход — одно действие, затем падаешь. 1/долг.</div></div>`;
  html += `<div class="cs-feature"><div class="feat-name">Норьё</div><div class="feat-desc">Копаешь мягкий грунт 5 фт/ход. Руками.</div></div>`;
  c.features.forEach(f => {
    html += `<div class="cs-feature"><div class="feat-name">${esc(f.name)}</div><div class="feat-desc">${esc(f.desc)}</div></div>`;
  });
  html += '</div></div>';

  // PROFICIENCIES
  const profOpen = panelOpen('profs', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="profs" data-open="${profOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>📖 Владения и языки</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">`;
  html += `<div class="cs-line"><b>Доспехи:</b> ${esc(c.armor)}</div>`;
  html += `<div class="cs-line"><b>Оружие:</b> ${esc(c.weapons)}</div>`;
  html += `<div class="cs-line"><b>Инструменты:</b> ${esc(c.tools)}</div>`;
  html += `<div class="cs-line"><b>Спасброски:</b> ${c.saves.map(a => ABIL_NAMES[a]).join(', ')}</div>`;
  html += `<div class="cs-line"><b>Языки:</b> Общий, Хрячный</div>`;
  html += '</div></div>';

  html += `<div class="cs-actions">
    <button onclick="longRest()">🌙 Долгий отдых</button>
    <button onclick="shortRest()">☕ Короткий отдых</button>
  </div>`;

  html += `<div class="cs-actions">
    <button class="primary" onclick="printChar()">🖨 PDF</button>
    <button onclick="copyShareLink()">🔗 Ссылка</button>
  </div>`;
  html += `<div class="cs-actions" style="margin-top:8px;">
    <button onclick="resetSheet()">↺ Сброс</button>
    <button onclick="copyChar()">📋 Текст</button>
  </div>`;

  html += '</div>';
  sheet.innerHTML = html;
}

// ===== RENDER ALL =====
function renderAll() {
  document.querySelectorAll('.method-btn[data-method]').forEach(b =>
    b.classList.toggle('active', b.dataset.method === currentMethod));
  const rr = document.getElementById('rerollRow');
  if (rr) rr.style.display = currentMethod === 'roll' ? 'block' : 'none';
  renderClassSection();
  renderCharacter();
}

// ===== PRINT =====
function buildPrintHTML(char, state) {
  const c = char.cls;
  const name = (document.getElementById('charName').value.trim()) || 'Хряк';
  const S = state;
  const fmt = fmtMod;
  const wrapStyle = 'border:1px solid #555; padding:4px 8px; margin-bottom:6px;';
  const titleStyle = 'font-weight:bold; font-size:10pt; border-bottom:1px solid #999; padding-bottom:2px; margin-bottom:4px;';

  let h = `<div style="font-family: Georgia, 'Times New Roman', serif; color:#000; max-width:190mm; margin:0 auto; font-size:9.5pt; line-height:1.35;">`;
  h += `<div style="border:2px solid #000; padding:8px 12px; text-align:center; margin-bottom:8px;">
    <div style="font-size:20pt; font-weight:bold; line-height:1.1;">${escapeHtml(name)}</div>
    <div style="font-size:10pt; margin-top:3px;">Хряк · ${c.name} · 1 уровень · Нейтральный</div>
  </div>`;

  h += `<div style="display:grid; grid-template-columns:repeat(6,1fr); gap:4px; margin-bottom:8px;">`;
  ['str','dex','con','int','wis','cha'].forEach(a => {
    const s = char.scores[a];
    h += `<div style="border:1px solid #555; padding:4px; text-align:center;">
      <div style="font-size:7.5pt; font-weight:bold;">${ABIL_SHORT[a]}</div>
      <div style="font-size:14pt; font-weight:bold; line-height:1;">${s.total}</div>
      <div style="font-size:9.5pt;">${fmt(s.mod)}</div></div>`;
  });
  h += `</div>`;

  h += `<div style="display:grid; grid-template-columns:repeat(4,1fr); gap:4px; margin-bottom:8px;">`;
  h += `<div style="border:1.5px solid #b00; padding:4px; text-align:center;">
    <div style="font-size:7.5pt; font-weight:bold;">ХИТЫ</div>
    <div style="font-size:14pt; font-weight:bold; color:#b00; line-height:1;">${S.hp} / ${S.maxHp}</div></div>`;
  h += `<div style="border:1.5px solid #0044aa; padding:4px; text-align:center;">
    <div style="font-size:7.5pt; font-weight:bold;">КД</div>
    <div style="font-size:14pt; font-weight:bold; color:#0044aa; line-height:1;">${char.ac}</div></div>`;
  h += `<div style="border:1px solid #555; padding:4px; text-align:center;">
    <div style="font-size:7.5pt; font-weight:bold;">ИНИЦ.</div>
    <div style="font-size:14pt; font-weight:bold; line-height:1;">${fmt(char.initMod)}</div></div>`;
  h += `<div style="border:1px solid #555; padding:4px; text-align:center;">
    <div style="font-size:7.5pt; font-weight:bold;">СКОРОСТЬ</div>
    <div style="font-size:14pt; font-weight:bold; line-height:1;">30</div></div>`;
  h += `</div>`;

  h += `<div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;"><div>`;
  h += `<div style="${wrapStyle}"><div style="${titleStyle}">Спасброски</div>`;
  ['str','dex','con','int','wis','cha'].forEach(a => {
    const sv = char.saves[a];
    h += `<div style="display:flex; justify-content:space-between; font-size:9pt;"><span>${sv.prof ? '● ' : '○ '}${ABIL_NAMES[a]}</span><b>${fmt(sv.mod)}</b></div>`;
  });
  h += `</div>`;
  h += `<div style="${wrapStyle}"><div style="${titleStyle}">Навыки</div>`;
  char.skills.forEach(sk => {
    h += `<div style="display:flex; justify-content:space-between; font-size:8.5pt; line-height:1.25;">
      <span>${sk.prof ? '● ' : '○ '}${sk.name} <small style="color:#444">(${ABIL_SHORT[sk.abil]})</small>${sk.expert ? ' ●●' : ''}</span><b>${fmt(sk.mod)}</b></div>`;
  });
  h += `</div>`;
  h += `<div style="${wrapStyle}"><div style="${titleStyle}">Инвентарь</div>`;
  if (!S.inventory.length) h += `<div style="font-style:italic; color:#444; font-size:9pt;">Пусто</div>`;
  else S.inventory.forEach(it => { h += `<div style="font-size:9pt;">• ${escapeHtml(it.name)}${it.qty > 1 ? ' ×' + it.qty : ''}</div>`; });
  h += `</div></div><div>`;

  h += `<div style="${wrapStyle}"><div style="${titleStyle}">Атаки</div>`;
  h += `<div style="font-size:9pt;"><b>${c.weapon}:</b> ${fmt(char.weaponBonus)} к атаке, ${char.weaponFull} ${c.weaponType}</div></div>`;

  if (S.resources.length) {
    h += `<div style="${wrapStyle}"><div style="${titleStyle}">Ресурсы</div>`;
    S.resources.forEach(r => {
      const dots = '●'.repeat(r.total - r.used) + '○'.repeat(r.used);
      h += `<div style="font-size:9pt;">${r.name}: ${dots}</div>`;
    });
    h += `</div>`;
  }
  if (S.slots.length) {
    h += `<div style="${wrapStyle}"><div style="${titleStyle}">Ячейки</div>`;
    S.slots.forEach(s => {
      const dots = '●'.repeat(s.total - s.used) + '○'.repeat(s.used);
      h += `<div style="font-size:9pt;">Круг ${s.level}: ${dots}</div>`;
    });
    h += `</div>`;
  }

  h += `<div style="${wrapStyle}"><div style="${titleStyle}">Кошелёк</div>
    <div style="font-size:10pt;">🪙 <b>${S.wallet.gold}</b> · ⚪ <b>${S.wallet.silver}</b> · 🟤 <b>${S.wallet.copper}</b></div></div>`;

  h += `<div style="${wrapStyle}"><div style="${titleStyle}">Ключевые умения</div>`;
  h += `<div style="font-size:8.5pt; color:#444; margin-bottom:2px;"><b style="color:#8a5a1a">Железное брюхо:</b> преим. на спас. от ядов/болезней.</div>`;
  h += `<div style="font-size:8.5pt; color:#444; margin-bottom:2px;"><b style="color:#8a5a1a">Хрячье упрямство:</b> при 0 HP — 1 действие, затем падаешь. 1/долг.</div>`;
  h += `<div style="font-size:8.5pt; color:#444; margin-bottom:2px;"><b style="color:#8a5a1a">Норьё:</b> копаешь мягкий грунт 5 фт/ход.</div>`;
  c.features.forEach(f => {
    h += `<div style="font-size:8.5pt; color:#444; margin-bottom:2px;"><b style="color:#8a5a1a">${f.name}:</b> ${f.desc}</div>`;
  });
  h += `</div></div></div>`;

  h += `<div style="margin-top:8px; padding-top:6px; border-top:1px solid #ccc; font-size:7.5pt; color:#666; text-align:center;">
    Свинская мафия · ${c.name} · ${name} · ${new Date().toLocaleDateString('ru-RU')}
  </div></div>`;
  return h;
}

function printChar() {
  if (!currentChar || !currentSheetState) { toast('Сначала выбери класс'); return; }
  const printEl = document.getElementById('printSheet');
  if (!printEl) return;
  printEl.innerHTML = buildPrintHTML(currentChar, currentSheetState);
  setTimeout(() => { try { window.print(); } catch(e) { toast('Не удалось открыть печать'); } }, 60);
}

// ===== SHARE / COPY =====
function formatCharAsText() {
  if (!currentChar || !currentSheetState) return '';
  const char = currentChar, S = currentSheetState;
  const name = (document.getElementById('charName').value.trim()) || 'Хряк';
  const c = char.cls;
  const lines = [];
  lines.push(`🐷 ${name}`);
  lines.push(`Хряк · ${c.name} · 1 уровень`);
  lines.push('');
  lines.push('— ХАРАКТЕРИСТИКИ —');
  ['str','dex','con','int','wis','cha'].forEach(a => {
    const s = char.scores[a];
    lines.push(`${ABIL_NAMES[a]}: ${s.total} (${fmtMod(s.mod)})`);
  });
  lines.push('');
  lines.push('— БОЙ —');
  lines.push(`HP: ${S.hp}/${S.maxHp}`);
  lines.push(`AC: ${char.ac}`);
  lines.push(`Инициатива: ${fmtMod(char.initMod)}`);
  lines.push(`Пассивное Восприятие: ${char.passivePerception}`);
  lines.push('');
  lines.push('— АТАКА —');
  lines.push(`${c.weapon}: ${fmtMod(char.weaponBonus)}, ${char.weaponFull}`);
  lines.push('');
  if (S.slots.length) {
    lines.push('— ЯЧЕЙКИ —');
    S.slots.forEach(s => lines.push(`Круг ${s.level}: ${'●'.repeat(s.total - s.used)}${'○'.repeat(s.used)}`));
    lines.push('');
  }
  if (S.resources.length) {
    lines.push('— РЕСУРСЫ —');
    S.resources.forEach(r => lines.push(`${r.name}: ${'●'.repeat(r.total - r.used)}${'○'.repeat(r.used)}`));
    lines.push('');
  }
  lines.push('— ИНВЕНТАРЬ —');
  S.inventory.forEach(it => lines.push(`• ${it.name}${it.qty > 1 ? ' ×' + it.qty : ''}`));
  lines.push('');
  lines.push('— КОШЕЛЁК —');
  lines.push(`🪙 ${S.wallet.gold} · ⚪ ${S.wallet.silver} · 🟤 ${S.wallet.copper}`);
  return lines.join('\n');
}

async function copyChar() {
  if (!currentChar) { toast('Сначала выбери класс'); return; }
  copyText(formatCharAsText());
}
function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => toast('Скопировано ✓'), () => fallbackCopy(text));
  } else fallbackCopy(text);
}
function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.position = 'fixed'; ta.style.left = '-9999px';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); toast('Скопировано ✓'); } catch(e) { toast('Не удалось'); }
  document.body.removeChild(ta);
}
function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => { t.style.transition = 'opacity 0.3s'; t.style.opacity = '0'; }, 1800);
  setTimeout(() => t.remove(), 2200);
}

// ===== SHARE LINK =====
function encodeState(obj) {
  const json = JSON.stringify(obj);
  return btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function decodeState(str) {
  try {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    return JSON.parse(decodeURIComponent(escape(atob(str))));
  } catch(e) { return null; }
}
function getShareBase() {
  if (location.protocol === 'file:') {
    return location.href.split('#')[0].replace(/gm\.html.*$/, 'index.html');
  }
  const url = new URL(location.href);
  url.hash = '';
  url.search = '';
  const parts = url.pathname.split('/');
  const last = parts[parts.length - 1];
  if (!last || !last.includes('.')) parts.push('index.html');
  else parts[parts.length - 1] = 'index.html';
  url.pathname = parts.join('/');
  return url.toString();
}
function buildShareLink() {
  if (!currentClass || !currentSheetState) { toast('Сначала выбери класс'); return ''; }
  const payload = {
    n: document.getElementById('charName').value.trim(),
    m: currentMethod,
    c: currentClass,
    r: currentRolls,
    s: currentSheetState
  };
  return getShareBase() + '#sheet=' + encodeState(payload);
}
async function copyShareLink() {
  const url = buildShareLink();
  if (!url) return;
  if (url.length > 8000) { toast('Лист слишком большой для ссылки'); return; }
  try {
    if (navigator.share) await navigator.share({ title: 'Хряк — лист', url });
    else copyText(url);
  } catch(e) { copyText(url); }
}
function applyStateFromHash() {
  const m = location.hash.match(/^#sheet=(.+)$/);
  if (!m) return false;
  const data = decodeState(m[1]);
  if (!data || !data.c || !CLASSES[data.c]) return false;

  currentClass = data.c;
  currentMethod = data.m || 'standard';
  currentRolls = data.r || null;
  classConfirmed = true;
  pendingClass = null;
  previousClass = null;
  if (data.n) {
    const nameEl = document.getElementById('charName');
    if (nameEl) nameEl.value = data.n;
  }
  const char = generateCharacter(currentClass, currentMethod);
  if (data.s && data.s.classKey === currentClass) currentSheetState = data.s;
  else currentSheetState = buildSheetState(char, currentClass);
  history.replaceState(null, '', location.pathname);
  toast('Лист загружен из ссылки');
  return true;
}

// ===== PERSIST CHARACTER =====
function saveCharState() {
  try {
    localStorage.setItem('pigCharState', JSON.stringify({
      method: currentMethod, cls: currentClass, rolls: currentRolls,
      name: document.getElementById('charName').value,
      confirmed: classConfirmed
    }));
  } catch(e) {}
}
function restoreCharState() {
  try {
    const s = localStorage.getItem('pigCharState');
    if (!s) return;
    const st = JSON.parse(s);
    const nameEl = document.getElementById('charName');
    if (st.name && nameEl) nameEl.value = st.name;
    if (st.method) currentMethod = st.method;
    if (st.rolls) currentRolls = st.rolls;
    if (st.cls && CLASSES[st.cls]) {
      currentClass = st.cls;
      classConfirmed = st.confirmed !== false;
    }
  } catch(e) {}
}

// ===== INIT =====
let hashApplied = applyStateFromHash();
if (!hashApplied) restoreCharState();

if (isGM) {
  renderEnemyGrid();
  loadInit();
  updateTimerDisplay();
  restoreChecks();
  const savedTab = (() => { try { return localStorage.getItem('pigTab'); } catch(e) { return null; } })();
  if (savedTab && savedTab !== 'plot') {
    const names = ['plot','scenes','enemies','npc','players','tools'];
    const idx = names.indexOf(savedTab);
    if (idx >= 0) {
      const btns = document.querySelectorAll('nav button');
      showTab(savedTab, btns[idx]);
    }
  }
  const initInp = document.getElementById('initName');
  if (initInp) initInp.addEventListener('keydown', e => { if (e.key === 'Enter') addInit(); });
}

renderAll();

if (classConfirmed) {
  const setup = document.getElementById('setupDetails');
  if (setup) setup.removeAttribute('open');
}

const charNameEl = document.getElementById('charName');
if (charNameEl) {
  charNameEl.addEventListener('input', () => {
    saveCharState();
    if (classConfirmed) renderCharacter();
  });
}