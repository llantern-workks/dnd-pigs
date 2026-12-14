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

  // Header (Имя + Класс + Кнопки действий)
  html += `<div class="cs-header">
    <div class="cs-name">${esc(name)}</div>
    <div class="cs-meta">Хряк · <b>${c.name}</b> · 1 уровень · Нейтральный</div>
    <div class="cs-header-actions">
      <button class="change-class-btn" onclick="changeClass()">⚙ Сменить</button>
      <button class="change-class-btn danger" onclick="recreateCharacter()">↺ Пересоздать</button>
    </div>
  </div>`;

  // HP + AC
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

  // Quick strip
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

  // Abilities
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

  // Attacks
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

  // Spell slots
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

  // Resources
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

  // ЗАКЛИНАНИЯ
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

  // Saves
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

  // Skills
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

  // Inventory (collapsible)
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

  // Wallet (collapsible)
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

  // Features (class + race)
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

  // Proficiencies (collapsible)
  const profsOpen = panelOpen('profs', false);
  html += `<div class="cs-panel cs-collapsible" data-panel-key="profs" data-open="${profsOpen}">
    <div class="cs-panel-title" onclick="togglePanel(this)"><span>📋 Владение</span><span class="cs-toggle">▾</span></div>
    <div class="cs-panel-body">
      <div class="cs-line"><b>Оружие:</b> ${c.weapons}</div>
      <div class="cs-line"><b>Доспехи:</b> ${c.armor}</div>
      <div class="cs-line"><b>Инструменты:</b> ${c.tools}</div>
    </div>
  </div>`;

  // Rest actions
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

// Универсальный парсер "3d4+3", "1d8-2", "5"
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