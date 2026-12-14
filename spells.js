// ============================================================
// СВИНСКАЯ МАФИЯ · spells.js
// База заговоров и заклинаний 1 круга (D&D 5e)
// type: attack | save | auto | heal | utility
// ============================================================

const SPELLS = {
  // ============ ЗАГОВОРЫ (0 уровень) ============
  fire_bolt:       { name: 'Огненный снаряд',    level: 0, school: 'Воплощение',      classes: ['sorcerer','wizard'],                 time: '1 действие', range: '120 фт', comp: 'В, С', duration: 'Мгновенно', type: 'attack', dmg: '1d10', dmgType: 'огонь', desc: 'Дальнобойная атака заклинанием. 1d10 урона огнём.' },
  ray_of_frost:    { name: 'Луч холода',         level: 0, school: 'Воплощение',      classes: ['sorcerer','wizard'],                 time: '1 действие', range: '60 фт',  comp: 'В, С', duration: 'Мгновенно', type: 'attack', dmg: '1d8',  dmgType: 'холод', desc: 'Атака. 1d8 холодом, скорость −10 фт.' },
  shocking_grasp:  { name: 'Электрошок',         level: 0, school: 'Воплощение',      classes: ['sorcerer','wizard'],                 time: '1 действие', range: 'Касание',comp: 'В, С', duration: 'Мгновенно', type: 'attack', dmg: '1d8',  dmgType: 'электричество', desc: 'Рукопашная атака. 1d8 электричеством, без реакции.' },
  mage_hand:       { name: 'Волшебная рука',     level: 0, school: 'Вызов',           classes: ['bard','sorcerer','warlock','wizard'], time: '1 действие', range: '30 фт',  comp: 'В, С', duration: '1 мин',     type: 'utility', desc: 'Призрачная рука манипулирует предметами до 10 фнт.' },
  minor_illusion:  { name: 'Малая иллюзия',      level: 0, school: 'Иллюзия',         classes: ['bard','sorcerer','warlock','wizard'], time: '1 действие', range: '30 фт',  comp: 'С, М', duration: '1 мин',     type: 'utility', desc: 'Звук или образ не больше куба 5×5×5 фт.' },
  prestidigitation:{ name: 'Малая магия',        level: 0, school: 'Преобразование',  classes: ['bard','sorcerer','warlock','wizard'], time: '1 действие', range: '10 фт',  comp: 'В, С', duration: 'До 1 ч',    type: 'utility', desc: 'Искры, звук, запах, очистка — мелкие фокусы.' },
  light:           { name: 'Свет',               level: 0, school: 'Воплощение',      classes: ['bard','cleric','sorcerer','wizard'], time: '1 действие', range: 'Касание',comp: 'В, М', duration: '1 час',     type: 'utility', desc: 'Яркий свет 20 фт + тусклый ещё 20 фт.' },
  sacred_flame:    { name: 'Священное пламя',    level: 0, school: 'Воплощение',      classes: ['cleric'],                            time: '1 действие', range: '60 фт',  comp: 'В, С', duration: 'Мгновенно', type: 'save', save: 'dex', dmg: '1d8', dmgType: 'излучение', desc: 'Спас. Ловкости или 1d8 излучением. Укрытие не помогает.' },
  guidance:        { name: 'Наставление',        level: 0, school: 'Прорицание',      classes: ['cleric','druid'],                    time: '1 действие', range: 'Касание',comp: 'В, С', duration: 'Конц. 1 мин', type: 'utility', desc: 'Цель +1d4 к одной проверке характеристики.' },
  druidcraft:      { name: 'Друидизм',           level: 0, school: 'Преобразование',  classes: ['druid'],                             time: '1 действие', range: '30 фт',  comp: 'В, С', duration: 'Мгновенно', type: 'utility', desc: 'Прогноз погоды, цветок, звук, огонёк.' },
  shillelagh:      { name: 'Дубинка',            level: 0, school: 'Преобразование',  classes: ['druid'],                             time: '1 бонусное', range: 'Касание',comp: 'В, С, М', duration: '1 мин',  type: 'utility', desc: 'Деревянное оружие = магическое 1d8 + Мдр.' },
  thorn_whip:      { name: 'Терновый кнут',      level: 0, school: 'Преобразование',  classes: ['druid'],                             time: '1 действие', range: '30 фт',  comp: 'В, С, М', duration: 'Мгновенно', type: 'attack', dmg: '1d6', dmgType: 'колющий', desc: 'Атака. 1d6 колющим и подтягиваешь на 10 фт.' },
  produce_flame:   { name: 'Сотворение пламени', level: 0, school: 'Воплощение',      classes: ['druid'],                             time: '1 действие', range: 'На себя',comp: 'В, С', duration: '10 мин',    type: 'utility', desc: 'Пламя в руке: свет и 1d8 огнём при метании.' },
  eldritch_blast:  { name: 'Мистический заряд',  level: 0, school: 'Воплощение',      classes: ['warlock'],                           time: '1 действие', range: '120 фт', comp: 'В, С', duration: 'Мгновенно', type: 'attack', dmg: '1d10', dmgType: 'силовое поле', desc: 'Дальнобойная атака. 1d10 силовым. 2 луча на 5 ур.' },
  vicious_mockery: { name: 'Колкое оскорбление', level: 0, school: 'Очарование',      classes: ['bard'],                              time: '1 действие', range: '60 фт',  comp: 'В', duration: 'Мгновенно', type: 'save', save: 'wis', dmg: '1d4', dmgType: 'психический', desc: 'Спас. Мдр или 1d4 + помеха на след. атаку.' },
  toll_the_dead:   { name: 'Погребальный звон',  level: 0, school: 'Некромантия',     classes: ['cleric','warlock','wizard'],         time: '1 действие', range: '60 фт',  comp: 'В, С', duration: 'Мгновенно', type: 'save', save: 'wis', dmg: '1d8', dmgType: 'некротический', desc: 'Спас. Мдр или 1d8 некротическим.' },
  chill_touch:     { name: 'Прикосновение холода', level: 0, school: 'Некромантия',   classes: ['sorcerer','warlock','wizard'],       time: '1 действие', range: '120 фт', comp: 'В, С', duration: '1 раунд',   type: 'attack', dmg: '1d8', dmgType: 'некротический', desc: 'Атака. 1d8 некротическим, цель не лечится до твоего след. хода.' },
  dancing_lights:  { name: 'Пляшущие огоньки',   level: 0, school: 'Воплощение',      classes: ['bard','sorcerer','wizard'],          time: '1 действие', range: '120 фт', comp: 'В, С, М', duration: 'Конц. 1 мин', type: 'utility', desc: 'До 4 факелов-огоньков, двигаешь бонусным.' },
  resistance:      { name: 'Сопротивление',      level: 0, school: 'Ограждение',      classes: ['cleric','druid'],                    time: '1 действие', range: 'Касание',comp: 'В, С, М', duration: 'Конц. 1 мин', type: 'utility', desc: 'Цель +1d4 к одному спасброску.' },

  // ============ 1 КРУГ ============
  magic_missile:   { name: 'Волшебная стрела',   level: 1, school: 'Воплощение',      classes: ['sorcerer','wizard'],                 time: '1 действие', range: '120 фт', comp: 'В, С', duration: 'Мгновенно', type: 'auto', dmg: '3d4+3', dmgType: 'силовое поле', desc: '3 дротика по 1d4+1, попадают автоматически. +1 дротик за круг выше.' },
  shield:          { name: 'Щит',                level: 1, school: 'Ограждение',      classes: ['sorcerer','wizard'],                 time: '1 реакция',  range: 'На себя',comp: 'В, С', duration: '1 раунд',   type: 'utility', desc: '+5 КД до начала след. хода. Реакция на атаку.' },
  burning_hands:   { name: 'Горящие руки',       level: 1, school: 'Воплощение',      classes: ['sorcerer','wizard'],                 time: '1 действие', range: '15 фт конус',comp: 'В, С', duration: 'Мгновенно', type: 'save', save: 'dex', dmg: '3d6', dmgType: 'огонь', desc: 'Конус 15 фт. Спас. Лов. или 3d6 огнём (половина при успехе).' },
  thunderwave:     { name: 'Волна грома',        level: 1, school: 'Воплощение',      classes: ['bard','sorcerer','wizard'],          time: '1 действие', range: '15 фт куб',comp: 'В, С', duration: 'Мгновенно', type: 'save', save: 'con', dmg: '2d8', dmgType: 'звук', desc: 'Куб 15 фт. Спас. Тел. или 2d8 звуком + отбрасывает 10 фт.' },
  sleep:           { name: 'Сон',                level: 1, school: 'Очарование',      classes: ['bard','sorcerer','wizard'],          time: '1 действие', range: '90 фт',  comp: 'В, С, М', duration: '1 мин',  type: 'utility', desc: 'Усыпляет существ с HP ≤ 5d8. Сначала слабейших.' },
  cure_wounds:     { name: 'Лечение ран',        level: 1, school: 'Воплощение',      classes: ['bard','cleric','druid'],             time: '1 действие', range: 'Касание',comp: 'В, С', duration: 'Мгновенно', type: 'heal',  heal: '1d8', desc: 'Касание лечит 1d8 + мод. заклинательной характеристики.' },
  healing_word:    { name: 'Слово исцеления',    level: 1, school: 'Воплощение',      classes: ['bard','cleric','druid'],             time: '1 бонусное', range: '60 фт', comp: 'В',   duration: 'Мгновенно', type: 'heal',  heal: '1d4', desc: 'Бонусным действием лечит 1d4 + мод. на расстоянии.' },
  bless:           { name: 'Благословение',      level: 1, school: 'Очарование',      classes: ['cleric'],                            time: '1 действие', range: '30 фт',  comp: 'В, С, М', duration: 'Конц. 1 мин', type: 'utility', desc: '3 существа: +1d4 к атакам и спасброскам.' },
  shield_of_faith: { name: 'Щит веры',           level: 1, school: 'Ограждение',      classes: ['cleric'],                            time: '1 бонусное', range: '60 фт', comp: 'В, С, М', duration: 'Конц. 10 мин', type: 'utility', desc: 'Цель +2 КД.' },
  guiding_bolt:    { name: 'Направленный снаряд',level: 1, school: 'Воплощение',      classes: ['cleric'],                            time: '1 действие', range: '120 фт', comp: 'В, С', duration: '1 раунд',   type: 'attack', dmg: '4d6', dmgType: 'излучение', desc: 'Атака. 4d6 излучением, преимущество на след. атаку по цели.' },
  inflict_wounds:  { name: 'Нанесение ран',      level: 1, school: 'Некромантия',     classes: ['cleric'],                            time: '1 действие', range: 'Касание',comp: 'В, С', duration: 'Мгновенно', type: 'attack', dmg: '3d10', dmgType: 'некротический', desc: 'Рукопашная атака. 3d10 некротическим.' },
  faerie_fire:     { name: 'Огонь фей',          level: 1, school: 'Воплощение',      classes: ['bard','druid'],                      time: '1 действие', range: '60 фт (20 фт куб)', comp: 'В', duration: 'Конц. 1 мин', type: 'save', save: 'dex', desc: 'Спас. Лов. или подсвечены: преимущество на атаки, не невидимы.' },
  entangle:        { name: 'Опутывание',         level: 1, school: 'Преобразование',  classes: ['druid'],                             time: '1 действие', range: '90 фт (20 фт кв.)', comp: 'В, С', duration: 'Конц. 1 мин', type: 'save', save: 'str', desc: 'Спас. Силы или опутаны (скорость 0, повтор каждый ход).' },
  fog_cloud:       { name: 'Облако тумана',      level: 1, school: 'Вызов',           classes: ['druid','ranger','sorcerer','wizard'],time: '1 действие', range: '120 фт (20 фт сф.)', comp: 'В, С', duration: 'Конц. 1 ч', type: 'utility', desc: 'Густой туман, сильно заслоняет местность.' },
  hex:             { name: 'Сглаз',              level: 1, school: 'Очарование',      classes: ['warlock'],                           time: '1 бонусное', range: '90 фт', comp: 'В, С, М', duration: 'Конц. 1 ч', type: 'utility', desc: '+1d6 некротического по цели, помеха на выбранную характеристику.' },
  armor_of_agathys:{ name: 'Доспех Агатиса',     level: 1, school: 'Ограждение',      classes: ['warlock'],                           time: '1 действие', range: 'На себя',comp: 'В, С, М', duration: '1 час',  type: 'utility', desc: '+5 временных HP. Атакующий получает 5 урона холодом.' },
  witch_bolt:      { name: 'Ведьмин снаряд',     level: 1, school: 'Воплощение',      classes: ['sorcerer','warlock','wizard'],       time: '1 действие', range: '30 фт',  comp: 'В, С, М', duration: 'Конц. 1 мин', type: 'attack', dmg: '1d12', dmgType: 'электричество', desc: 'Атака. При попадании 1d12 и каждый ход авто 1d12.' },
  charm_person:    { name: 'Очарование личности',level: 1, school: 'Очарование',      classes: ['bard','druid','sorcerer','warlock','wizard'], time: '1 действие', range: '30 фт', comp: 'В, С', duration: '1 час', type: 'save', save: 'wis', desc: 'Спас. Мдр или очарован (считает тебя другом).' },
  disguise_self:   { name: 'Маскировка',         level: 1, school: 'Иллюзия',         classes: ['bard','sorcerer','wizard'],          time: '1 действие', range: 'На себя',comp: 'В, С', duration: '1 час',  type: 'utility', desc: 'Меняешь облик, одежду и снаряжение.' },
  silent_image:    { name: 'Немая иллюзия',      level: 1, school: 'Иллюзия',         classes: ['bard','sorcerer','wizard'],          time: '1 действие', range: '60 фт (15 фт куб)', comp: 'В, С, М', duration: 'Конц. 10 мин', type: 'utility', desc: 'Немая визуальная иллюзия по твоему желанию.' },
  heroism:         { name: 'Героизм',            level: 1, school: 'Очарование',      classes: ['bard'],                              time: '1 действие', range: 'Касание',comp: 'В, С', duration: 'Конц. 1 мин', type: 'utility', desc: 'Иммунитет к страху, +мод. Хар временных HP в начале каждого хода.' },
  detect_magic:    { name: 'Обнаружение магии',  level: 1, school: 'Прорицание',      classes: ['bard','cleric','druid','sorcerer','warlock','wizard'], time: '1 действие', range: 'На себя (30 фт)', comp: 'В, С', duration: 'Конц. 10 мин', type: 'utility', desc: 'Чувствуешь магию в радиусе 30 фт.' },
  tashas_laughter: { name: 'Жуткий смех Таши',   level: 1, school: 'Очарование',      classes: ['bard','wizard'],                     time: '1 действие', range: '30 фт',  comp: 'В, С, М', duration: 'Конц. 1 мин', type: 'save', save: 'wis', desc: 'Спас. Мдр или упал и смеётся, недееспособен.' }
};

// Сколько заговоров/заклинаний 1 круга знает/готовит каждый класс на 1 ур.
const SPELL_PICKS = {
  bard:      { cantrips: 2, level1: 2 },
  cleric:    { cantrips: 3, level1: 4 },
  druid:     { cantrips: 2, level1: 3 },
  sorcerer:  { cantrips: 4, level1: 2 },
  warlock:   { cantrips: 2, level1: 1 },
  wizard:    { cantrips: 3, level1: 4 }
};

// Классы-кастеры (паладин и следопыт на 1 ур. не колдуют)
const CASTER_CLASSES = Object.keys(SPELL_PICKS);

// Стат для заклинательной характеристики
const CAST_STAT = {
  bard: 'cha', sorcerer: 'cha', warlock: 'cha',
  cleric: 'wis', druid: 'wis', wizard: 'int'
};

function getSpellsForClass(classKey, level) {
  return Object.entries(SPELLS)
    .filter(([_, s]) => s.level === level && s.classes.includes(classKey))
    .map(([id, s]) => ({ id, ...s }));
}