'use strict';
// Flow ฉบับใหม่: ถามข้อมูลร่างกายครั้งเดียว, ถามเฉพาะโหมดตอนเข้าโหมดครั้งแรก,
// เวทแยก 3 ทาง, เต้นกรองท่าตามข้อจำกัด, วิ่ง 5 กม. คำนวณแผน, กีฬาแบบเลือกแล้วเล่นได้เลย

let flowAfterBody = null;   // โหมดที่จะไปต่อหลังกรอกข้อมูลร่างกาย
let runDraft = null;        // ค่าที่กรอกในหน้าแผนวิ่งระหว่างคำนวณ

function flowData() {
  if (!person.flow) person.flow = {};
  const f = person.flow;
  f.sport ||= {}; f.painLog ||= {};
  return f;
}
function saveFlow() { try { savePerson(); } catch { problem('บันทึกข้อมูลในเครื่องไม่สำเร็จ'); } }
function choiceGroup(name, list, selected, multi = false, inline = true) {
  const picked = [].concat(selected ?? []);
  return `<div class="options${inline ? ' options-inline' : ''}">${list.map(([value, label, small]) => `<label class="option"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${value}" ${picked.includes(value) ? 'checked' : ''}><span><strong>${label}</strong>${small ? `<small>${small}</small>` : ''}</span></label>`).join('')}</div>`;
}
function flowButton(text, key, style = 'accent', extra = '') {
  return `<button type="button" class="button button-${style}" data-flow="${key}" ${extra}>${text}</button>`;
}

/* ---------- ข้อมูลร่างกาย (ถามครั้งเดียว ใช้ทุกโหมด) ---------- */
const screenItems = [['heart', 'โรคหัวใจ'], ['bp', 'ความดันสูง'], ['chest', 'เจ็บหน้าอกตอนออกแรง'], ['dizzy', 'เวียนหัวหรือหน้ามืดบ่อย'], ['pregnant', 'ตั้งครรภ์'], ['surgery', 'ผ่าตัดใน 6 เดือน'], ['none', 'ไม่มีข้อไหนเลย']];
const painSpots = [['knee', 'เข่า'], ['ankle', 'ข้อเท้า'], ['back', 'หลังล่าง'], ['shoulder', 'ไหล่'], ['wrist', 'ข้อมือ'], ['none', 'ไม่มี']];
const painLabel = Object.fromEntries(painSpots);
function bodyCaution() { return (person.body?.screen || []).some(v => v !== 'none'); }
/* ข้อที่เสี่ยงอันตรายตอนออกแรง: ต้องผ่านหน้าเตือนก่อนเริ่มฝึก แล้วฝึกได้แบบเบาเท่านั้น */
const redFlags = ['heart', 'chest', 'dizzy'];
let healthNext = null;      // โหมดที่จะไปต่อหลังผ่านหน้าเตือนสุขภาพ
function bodyRedFlag() { return (person.body?.screen || []).some(v => redFlags.includes(v)); }
function healthHold() { return bodyRedFlag() && !person.body.cleared; }
function healthStop() {
  const picked = screenItems.filter(([v]) => redFlags.includes(v) && person.body.screen.includes(v)).map(([, l]) => l).join(' · ');
  return screen('ปรึกษาแพทย์ก่อนเริ่ม', `<section class="panel stack health-stop">
    <p class="notice notice-warn">${icon('alert')}<span><b>${esc(picked)}</b> อาจอันตรายเมื่อออกแรง</span></p>
    <p>ถ้าแพทย์อนุญาตแล้ว แอปจะจัดแบบเบา ไม่มีท่ากระโดดหรือกระแทก</p>
    ${flowButton('แพทย์อนุญาตแล้ว · เริ่มแบบเบา', 'health-ok')}
    ${flowButton('ไว้ก่อน', 'health-later', 'soft')}
    ${flowButton('แก้ข้อมูลสุขภาพ', 'edit-body', 'link')}</section>`);
}
function bodyLimits() {
  const own = (person.body?.pain || []).filter(v => v !== 'none');
  return [...new Set([...own, ...(flowData().dance?.limits || [])])];
}
function bodyPage() {
  const b = person.body || {};
  const bmi = b.weight && b.height ? (b.weight / (b.height / 100) ** 2).toFixed(1) : '';
  return screen('ข้อมูลร่างกาย', `<form id="flow-body" class="panel stack">
    <p class="caption">แก้ได้ที่หน้าโปรไฟล์</p>
    <div class="flow-grid">
      <label class="field">น้ำหนัก (กก.)<input type="number" name="weight" min="25" max="250" step="0.1" required value="${esc(b.weight ?? '')}"></label>
      <label class="field">ส่วนสูง (ซม.)<input type="number" name="height" min="100" max="230" required value="${esc(b.height ?? '')}"></label>
      <label class="field">อายุ<input type="number" name="age" min="10" max="100" required value="${esc(b.age ?? '')}"></label>
    </div>
    <fieldset class="form-group"><legend>เพศ</legend>${tiles('sex', [['f', 'หญิง', 'female'], ['m', 'ชาย', 'male'], ['x', 'ไม่ระบุ', 'user']], b.sex || '')}</fieldset>
    ${bmi ? `<p class="chip-row">${chip('bolt', 'BMI ' + bmi)}</p>` : ''}
    <fieldset class="form-group"><legend>สุขภาพ</legend>${choiceGroup('screen', screenItems, b.screen || [], true)}</fieldset>
    <fieldset class="form-group"><legend>จุดที่เจ็บ</legend>${choiceGroup('pain', painSpots, b.pain || [], true)}</fieldset>
    <p id="problem" role="alert"></p>
    <button class="button button-accent">${flowAfterBody ? 'บันทึกแล้วไปต่อ' : 'บันทึก'}${icon('arrow')}</button></form>`);
}
function submitBody(fields) {
  const screenAns = fields.getAll('screen'), pain = fields.getAll('pain');
  if (!fields.get('sex')) { problem('เลือกเพศ'); return; }
  if (!screenAns.length) { problem('เลือกข้อคัดกรองสุขภาพอย่างน้อยหนึ่งข้อ (ถ้าไม่มีให้เลือก “ไม่มีข้อไหนเลย”)'); return; }
  person.body = { weight: +fields.get('weight'), height: +fields.get('height'), age: +fields.get('age'), sex: fields.get('sex'),
    screen: screenAns.includes('none') ? ['none'] : screenAns, pain: pain.includes('none') || !pain.length ? ['none'] : pain };
  saveFlow();
  const next = flowAfterBody; flowAfterBody = null;
  if (healthHold()) { healthNext = next && next !== '@home' ? next : null; show('healthStop', false); return; }
  if (next === '@home') root('home'); else if (next) enterMode(next, true); else root('profile');
}

/* ---------- ทางเข้าโหมด ---------- */
function enterMode(mode = state.mode, replace = false) {
  state.mode = mode;
  const go = page => show(page, !replace);
  if (!person.body) { flowAfterBody = mode; go('body'); return; }
  if (healthHold()) { healthNext = mode; go('healthStop'); return; }
  const f = flowData();
  if (mode === 'strength') {
    if (!f.strength) { go('intakeStrength'); return; }
    applyStrengthPlan(); go('setup'); return;
  }
  if (mode === 'dance') {
    if (!f.dance) { go('intakeDance'); return; }
    if (Number.isInteger(f.dance.style)) state.option = f.dance.style;
    go('setup'); return;
  }
  go('sportPick');
}
function cautionNote() {
  if (bodyRedFlag()) return `<p class="notice notice-warn">${icon('alert')}<span>โหมดเบาตามคำแนะนำแพทย์ · หยุดทันทีถ้าเจ็บหน้าอกหรือหน้ามืด</span></p>`;
  return bodyCaution() ? `<p class="notice">${icon('alert')}<span>ฝึกเบาๆ พอพูดเป็นประโยคได้</span></p>` : '';
}

/* ---------- ปุ่มเริ่มฝึกบนหน้าแรก: เข้าหน้าฝึกของแผนวันนี้ทันที ---------- */
function quickStart(mode) {
  if (mode === 'pick') { document.getElementById('dashboard-programs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  const p = heroPlan();
  const locked = !Object.hasOwn(plans, state.membership.plan) && (!state.membership.trialEnd || trialExpired());
  if (!p || p.mode !== mode || locked) { choose(mode); return; }
  if (healthHold()) { healthNext = mode; show('healthStop'); return; }
  state.mode = mode; state.option = p.option; state.length = 0; state.day = 1; state.setupFrom = 'home';
  if (mode === 'strength') applyStrengthPlan();
  if (mode === 'sport') { state.flowSport = true; training = null; show('sportCard'); return; }
  state.flowSport = false; newTraining(); show('preview');
}

/* ---------- เวท ---------- */
const strengthFocus = {
  chest: ['อก', ['bench', 'push', 'kneePush']], back: ['หลัง', ['row', 'pulldown', 'selfRow']], shoulder: ['ไหล่', ['raise', 'press', 'proneW']],
  arms: ['แขน', ['curl', 'extension']], legs: ['ขา', ['goblet', 'lunge', 'squat']], glutes: ['ก้น', ['bridge', 'rdl', 'hinge']], core: ['แกนกลาง', ['plank', 'deadbug', 'bird']],
};
const splitFocus = { full: Object.keys(strengthFocus), upper: ['chest', 'back', 'shoulder', 'arms', 'core'], lower: ['legs', 'glutes', 'core'], push: ['chest', 'shoulder', 'arms'], pull: ['back', 'arms', 'core'] };
const splitOption = { full: 0, upper: 1, lower: 2, push: 3, pull: 4, legs: 2 };
const splitName = { full: 'Full body', upper: 'Upper', lower: 'Lower', push: 'Push', pull: 'Pull', legs: 'Legs' };
const ownPrograms = { ppl: ['PPL', ['push', 'pull', 'legs']], ul: ['Upper / Lower', ['upper', 'lower']], full: ['Full body', ['full']], bro: ['Bro split', ['push', 'pull', 'legs']] };
function strengthSchedule(s = flowData().strength) {
  if (!s) return ['full'];
  if (s.exp === 'none') return ['full'];
  if (s.program && ownPrograms[s.program]) return ownPrograms[s.program][1];
  return s.days <= 3 ? ['full'] : s.days === 4 ? ['upper', 'lower'] : ['push', 'pull', 'legs'];
}
function strengthPath(s = flowData().strength) {
  if (!s) return '';
  if (s.exp === 'none') return 'มือใหม่ · แอปเลือกโปรแกรมให้';
  if (s.program && ownPrograms[s.program]) return 'ใช้โปรแกรมเดิม · ' + ownPrograms[s.program][0];
  return 'แอปจัดให้ตามวันว่าง ' + s.days + ' วัน';
}
function strengthToday() {
  const s = flowData().strength, list = strengthSchedule(s);
  const done = state.sessions.filter(x => x.mode === 'strength' && !x.example && x.date >= (s?.start || 0)).length;
  return list[done % list.length];
}
function applyStrengthPlan() {
  const s = flowData().strength;
  if (!s) return;
  state.option = splitOption[strengthToday()];
  state.strengthLevel = s.exp === 'long' && !bodyRedFlag() ? 'intermediate' : 'beginner';
}
// อุปกรณ์ที่บ้าน: ค่าตรงกับ equipment ของท่าใน moves.js เพื่อให้แอปเลือกท่าได้จริง
const homeGear = [['none', 'ตัวเปล่า', 'user'], ['ดัมเบล', 'ดัมเบล', 'dumbbell'], ['ม้านั่งเวท', 'ม้านั่ง', 'bench'], ['เสื่อ', 'เสื่อ', 'mat'], ['ราวหรือเก้าอี้มั่นคง', 'เก้าอี้', 'chair'], ['แท่นสเต็ปมั่นคง', 'สเต็ป', 'step'], ['ยางยืด', 'ยางยืด', 'wave'], ['บาร์โหนหรือราวดิป', 'บาร์โหน', 'line'], ['TRX', 'TRX', 'layers'], ['บาร์เบล', 'บาร์เบล', 'strength']];
const gymGear = ['น้ำหนักตัว', 'ดัมเบล', 'เสื่อ', 'ม้านั่งเวท', 'เครื่องดึงหลัง', 'แท่นสเต็ปมั่นคง', 'ผนัง', 'ราวหรือเก้าอี้มั่นคง', 'บาร์เบล', 'เคเบิล', 'เครื่องยิม', 'สมิธแมชชีน', 'ยางยืด', 'TRX', 'บาร์โหนหรือราวดิป', 'เชือกกระโดด'];
// อุปกรณ์ที่ใช้จัดท่าเวท: ตามคำตอบ บ้าน/ยิม ถ้ายังไม่ตอบใช้อุปกรณ์จากแบบสอบถามเดิม
function strengthEquipment() {
  const s = person.flow?.strength;
  if (s?.place === 'gym') return gymGear;
  if (s?.place === 'home') return ['น้ำหนักตัว', 'ผนัง', ...(s.gear || []).filter(g => g !== 'none')];
  return person.equipment || [];
}
function intakeStrength() {
  const s = flowData().strength || runDraftStrength || {};
  const exp = s.exp || '';
  return screen('เริ่มเวท', `<form id="flow-strength" class="panel stack">
    <fieldset class="form-group"><legend>เคยเล่นเวทไหม</legend>${tiles('exp', [['none', 'ไม่เคย', 'sprout'], ['short', 'ไม่ถึง 6 เดือน', 'trendUp'], ['long', 'เกิน 6 เดือน', 'medal']], exp)}</fieldset>
    ${exp && exp !== 'none' ? `<fieldset class="form-group"><legend>มีโปรแกรมของตัวเองไหม</legend>${tiles('program', [['auto', 'ให้แอปจัด', 'compass'], ['full', 'ทั้งตัว', 'user'], ['ul', 'บน / ล่าง', 'split'], ['ppl', 'ดัน·ดึง·ขา', 'layers'], ['bro', 'แยกวัน', 'calendar']], s.program || '')}</fieldset>` : ''}
    <fieldset class="form-group"><legend>ฝึกที่ไหน</legend>${tiles('place', [['home', 'ที่บ้าน', 'home'], ['gym', 'ยิม', 'pulley']], s.place || '', false, 'tiles-2')}</fieldset>
    <fieldset class="form-group" id="home-gear" ${s.place === 'home' ? '' : 'hidden'}><legend>ที่บ้านมีอะไรบ้าง <span class="legend-count">เลือกได้หลายอย่าง</span></legend>${tiles('gear', homeGear.map(([v, l, ic]) => [v, l, ic]), s.gear || [], true)}</fieldset>
    <fieldset class="form-group"><legend>ว่างกี่วันต่อสัปดาห์</legend>${choiceGroup('days', [2, 3, 4, 5, 6].map(n => [String(n), n + ' วัน']), String(s.days || ''))}</fieldset>
    <fieldset class="form-group"><legend>เป้าหมาย</legend>${tiles('goal', [['muscle', 'สร้างกล้าม', 'dumbbell'], ['strength', 'เพิ่มแรง', 'kettlebell'], ['fat', 'ลดไขมัน', 'flame'], ['health', 'สุขภาพ', 'heart']], s.goal || '', false, 'tiles-4')}</fieldset>
    <fieldset class="form-group"><legend>อยากเน้นตรงไหน <span class="legend-count" id="focus-count">เลือกได้ 2</span></legend>${tiles('focus', Object.entries(strengthFocus).map(([k, [l]]) => [k, l, bodyIcon(k)]), s.focus || [], true, 'tiles-body')}</fieldset>
    <fieldset class="form-group"><legend>เสริมคาร์ดิโอไหม</legend>${tiles('cardio', [['none', 'ไม่เสริม', 'ban'], ['walk', 'เดินเร็ว', 'walk'], ['run', 'วิ่ง', 'run'], ['dance', 'เต้น', 'music']], s.cardio || 'none', false, 'tiles-4')}</fieldset>
    <p id="problem" role="alert"></p><button class="button button-accent">ดูโปรแกรมของฉัน${icon('arrow')}</button></form>`);
}
let runDraftStrength = null;
function submitStrength(fields) {
  const exp = fields.get('exp'), days = +fields.get('days'), focus = fields.getAll('focus');
  const place = fields.get('place'), gear = fields.getAll('gear');
  if (!place) { problem('เลือกว่าฝึกที่บ้านหรือยิม'); return; }
  if (place === 'home' && !gear.length) { problem('เลือกอุปกรณ์ที่บ้าน หรือเลือก "ตัวเปล่า"'); return; }
  if (!exp || !days || !fields.get('goal')) { problem('ตอบประสบการณ์ วันว่าง และเป้าหมายให้ครบ'); return; }
  if (exp !== 'none' && !fields.get('program')) { problem('เลือกว่ามีโปรแกรมของตัวเองไหม'); return; }
  if (focus.length > 2) { problem('เลือกจุดที่อยากเน้นได้ไม่เกิน 2 จุด'); return; }
  const program = exp === 'none' ? '' : fields.get('program') === 'auto' ? '' : fields.get('program');
  flowData().strength = { exp, place, gear: place === 'home' ? gear : [], program, days: exp === 'none' ? Math.min(days, 3) : days, goal: fields.get('goal'), focus, cardio: fields.get('cardio') || 'none', start: Date.now() };
  runDraftStrength = null; saveFlow(); applyStrengthPlan(); show('setup', false);
}
// เพิ่มท่าเน้นและคาร์ดิโอเสริมให้ตารางเวท (เรียกจาก strengthRoutine)
function flowStrengthExtras(steps, split, level, available) {
  const s = person.flow?.strength;
  if (!s) return steps;
  const out = [...steps];
  const extra = [];
  (s.focus || []).filter(k => (splitFocus[split] || []).includes(k)).forEach(k => {
    const taken = [...out, ...extra].map(x => x.move.id);
    const id = typeof useRegionPlan === 'function' && useRegionPlan() ? packPick(regionFocus[k], available, taken)
      : strengthFocus[k][1].find(id => available(id) && !taken.includes(id));
    if (id) extra.push({ ...strengthStep(id, 1, level), focus: strengthFocus[k][0] });
  });
  // แผนตามกล้ามเนื้อย่อย: วางท่าเสริมต่อจากท่าสุดท้ายของกล้ามเนื้อกลุ่มเดียวกัน เช่น อกฟลายต่อจากท่าอก
  extra.forEach(x => {
    const fam = typeof packRegions !== 'undefined' && packRegions[moveRegion(x.move)]?.[1];
    const last = fam ? out.findLastIndex(y => y.phase === 1 && packRegions[moveRegion(y.move)]?.[1] === fam) : -1;
    out.splice(last >= 0 ? last + 1 : out.findLastIndex(y => y.phase === 1) + 1, 0, x);
  });
  const cardio = { walk: ['walk', 'เดินเร็วเสริมคาร์ดิโอ', 600], run: ['runSteady', 'วิ่งเบาเสริมคาร์ดิโอ', 600], dance: ['stepTouch', 'เต้นเบา ๆ เสริมคาร์ดิโอ', 300] }[s.cardio];
  if (cardio && !(cardio[0] === 'runSteady' && split === 'lower')) {
    const [id, name, seconds] = cardio;
    const at = out.findIndex(x => x.phase === 2);
    out.splice(at < 0 ? out.length : at, 0, { move: { ...moves[id], name, dose: { seconds, restSeconds: 0 } }, phase: 2, seconds, cardio: true });
  }
  return out;
}
function flowSetupCard() {
  const f = person.flow || {};
  if (state.mode === 'strength' && f.strength) {
    const list = strengthSchedule(), today = strengthToday();
    const weekOne = f.strength.exp === 'none' && Date.now() - f.strength.start < 7 * dayMs;
    return `<section class="flow-card"><div class="flow-card-head"><span class="eyebrow">โปรแกรมของฉัน</span>${flowButton('ตอบใหม่', 'redo-strength', 'link')}</div>
      <strong>${strengthPath()}</strong>
      <div class="chip-row">${list.map(x => chip(x === today ? 'play' : '', splitName[x], x === today ? 'chip-on' : '')).join('')}</div>
      <p class="caption">${f.strength.place ? (f.strength.place === 'gym' ? 'ยิม' : 'ที่บ้าน') + ' · ' : ''}วันนี้: ${splitName[today]}${(f.strength.focus || []).length ? ' · เน้น ' + f.strength.focus.map(k => strengthFocus[k][0]).join(' ') : ''}${f.strength.cardio !== 'none' ? ' · มีคาร์ดิโอท้ายรอบ' : ''}</p>
      ${weekOne ? `<p class="notice">สัปดาห์แรกเน้นท่า ใช้น้ำหนักเบา</p>` : ''}${cautionNote()}</section>`;
  }
  if (state.mode === 'dance' && f.dance) {
    const lim = danceLimitKeys();
    return `<section class="flow-card"><div class="flow-card-head"><span class="eyebrow">ข้อจำกัดของฉัน</span>${flowButton('แก้ไข', 'redo-dance', 'link')}</div>
      ${lim.length ? danceRules(lim) : `<div class="chip-row">${chip('check', 'ไม่มีข้อจำกัด')}</div>`}${cautionNote()}</section>${typeof danceClassCard === 'function' ? danceClassCard() : ''}`;
  }
  return '';
}
function flowPreviewNote() {
  if (state.mode === 'dance' && training?.steps.some(s => s.swappedFrom || s.classWarn)) {
    const n = training.steps.filter(s => s.swappedFrom).length;
    return `<div class="dance-preview-note">${n ? chip('repeat', n + ' ท่า', 'chip-accent') : ''}${danceRules(danceLimitKeys(), true)}</div>`;
  }
  return '';
}

/* ---------- เต้น ---------- */
const danceLimitLabel = { knee: 'เข่า', ankle: 'ข้อเท้า', back: 'หลังล่าง', shoulder: 'ไหล่', wrist: 'ข้อมือ', neck: 'คอ', heart: 'หัวใจ / ความดัน', pregnant: 'ตั้งครรภ์', space: 'ห้องเล็ก / ห้ามเสียงดัง' };
// ลักษณะการเคลื่อนไหวของท่าเต้นแต่ละท่า (ใช้ตัดสินว่าท่าไหนเสี่ยงกับอาการเจ็บไหน)
const danceTags = {
  march: [], merengue: [], stepTouch: [], guard: [],
  salsa: ['pivot'], cumbia: ['pivot'], stomp: ['impact', 'deepSquat'], zumbaEight: ['pivot'], zumba: ['jump', 'pivot', 'impact', 'twistFast'],
  bounce: ['deepSquat', 'impact'], rock: ['arch'], twoStep: ['travel'], runningMan: ['impact', 'pivot'], hiphopEight: ['deepSquat', 'impact', 'arch'], hiphop: ['jump', 'impact', 'pivot', 'deepSquat'],
  armPop: ['shoulderFast'], chestPop: ['arch'], neckPop: ['neck'], legPop: ['kneeSnap'], armWave: ['overhead', 'wrist'], poppingEight: ['shoulderFast', 'arch', 'kneeSnap'], popping: ['overhead', 'shoulderFast', 'arch', 'kneeSnap', 'neck', 'wrist'],
  jab: ['punch'], cross: ['punch', 'twistFast'], hook: ['punch', 'twistFast'], uppercut: ['punch', 'overhead'], frontKick: ['kick', 'impact'], combatEight: ['punch', 'kick', 'impact', 'twistFast'], combat: ['punch', 'kick', 'impact', 'twistFast', 'jump'],
};
const danceTagLabel = { jump: 'กระโดด', pivot: 'หมุนหรือบิดบนเท้า', deepSquat: 'ย่อเข่าซ้ำ ๆ', kick: 'เตะ', kneeSnap: 'ดีดเข่า', impact: 'ลงเท้ากระแทก', arch: 'แอ่นหรือโยกลำตัว',
  twistFast: 'บิดลำตัวเร็ว', overhead: 'ยกแขนเหนือศีรษะ', punch: 'ชกหรือยื่นแขนเร็ว', shoulderFast: 'กระตุกไหล่', wrist: 'สะบัดข้อมือ', neck: 'ขยับศีรษะ', travel: 'เคลื่อนที่ไกล' };
// เจ็บตรงไหน → เลี่ยงการเคลื่อนไหวแบบไหน
const danceAvoid = {
  knee: ['jump', 'pivot', 'deepSquat', 'kick', 'kneeSnap', 'impact'], ankle: ['jump', 'impact', 'pivot'], back: ['arch', 'twistFast', 'kick', 'jump'],
  shoulder: ['overhead', 'punch', 'shoulderFast'], wrist: ['punch', 'wrist'], neck: ['neck'],
  heart: ['jump', 'impact', 'kick'], pregnant: ['jump', 'impact', 'kick', 'twistFast', 'arch'], space: ['jump', 'travel', 'impact'] };
// วิธีเต้นตามคลาสวิดีโอให้ปลอดภัย (คลาสเปลี่ยนท่าแทนไม่ได้ จึงบอกวิธีปรับ)
const danceClassCue = { knee: 'ไม่กระโดด ไม่หมุนบนเข่า ย่อแค่นิดเดียว', ankle: 'ย่ำเท้าแทนกระโดด ไม่หมุนบนปลายเท้า', back: 'ลำตัวตั้งตรง ไม่แอ่น ไม่บิดเร็ว ไม่เตะ',
  shoulder: 'แขนต่ำกว่าไหล่ ชกเบา ๆ ระดับอก', wrist: 'กำมือหลวม ๆ ไม่สะบัดข้อมือ', neck: 'คงศีรษะนิ่ง ขยับแค่ลำตัว', heart: 'ย่ำแทนกระโดด เบาพอพูดเป็นประโยคได้',
  pregnant: 'ย่ำแทนกระโดด ไม่เตะ ไม่บิดตัว', space: 'ย่ำอยู่กับที่ ไม่กระโดด' };
// ไอคอนส่วนเต้น: รูปคนพร้อมจุดที่เจ็บ และไอคอนท่าที่ห้าม (แทนข้อความยาว)
const dancePartDot = { knee: '<circle cx="9.6" cy="17.6" r="1.5"/><circle cx="14.4" cy="17.6" r="1.5"/>', ankle: '<circle cx="9.3" cy="20.6" r="1.4"/><circle cx="14.7" cy="20.6" r="1.4"/>',
  back: '<rect x="10.3" y="9.6" width="3.4" height="4" rx="1"/>', shoulder: '<circle cx="8" cy="7.4" r="1.6"/><circle cx="16" cy="7.4" r="1.6"/>',
  wrist: '<circle cx="5.1" cy="13.2" r="1.4"/><circle cx="18.9" cy="13.2" r="1.4"/>', neck: '<rect x="10.8" y="5.3" width="2.4" height="2.2" rx=".9"/>' };
const dancePartSym = { heart: 'heart', pregnant: 'female', space: 'quiet' };
function dancePartIcon(k) {
  if (dancePartSym[k]) return icon(dancePartSym[k]);
  return `<svg class="icon body-icon dance-part" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="M8 7h8l-1 7H9z"/><path d="m8 7-3 6m11-6 3 6M10 14l-.6 7M14 14l.6 7"/><g class="dance-part-hi" stroke="none">${dancePartDot[k] || ''}</g></svg>`;
}
const danceTagIcon = { jump: 'trendUp', pivot: 'rotate', deepSquat: 'trendDown', kick: 'run', kneeSnap: 'bolt', impact: 'step', arch: 'wave', twistFast: 'repeat',
  overhead: 'height', punch: 'fist', shoulderFast: 'bolt', wrist: 'swap', neck: 'rotate', travel: 'arrow' };
function danceBan(t) { return `<span class="dance-ban" title="ห้าม${danceTagLabel[t]}" role="img" aria-label="ห้าม${danceTagLabel[t]}">${icon(danceTagIcon[t] || 'ban')}</span>`; }
// แสดงไม่เกิน 4 ไอคอนต่อจุด ที่เหลือรวมเป็น +n (ชี้ค้างเพื่อดูชื่อ)
function danceBans(k) {
  const all = danceAvoid[k].filter(t => t !== 'travel' || k === 'space'), more = all.slice(4);
  return all.slice(0, 4).map(danceBan).join('') + (more.length ? `<span class="dance-ban-more" title="${more.map(t => 'ห้าม' + danceTagLabel[t]).join(' · ')}">+${more.length}</span>` : '');
}
function danceRuleRow(k) {
  return `<div class="dance-rule"><span class="dance-rule-part">${dancePartIcon(k)}<small>${danceLimitLabel[k]}</small></span><span class="dance-rule-bans">${danceBans(k)}</span></div>`;
}
function danceRules(keys, mini = false) { return keys.length ? `<div class="dance-rules${mini ? ' dance-rules-mini' : ''}">${keys.map(danceRuleRow).join('')}</div>` : ''; }
const danceSafe = ['stepTouch', 'march', 'merengue', 'guard'];
function danceLimitKeys() {
  const d = person.flow?.dance || {};
  const keys = new Set(d.limits || []);
  (person.body?.pain || []).forEach(k => { if (danceAvoid[k]) keys.add(k); });
  const scr = person.body?.screen || [];
  if (scr.some(v => ['heart', 'bp', 'chest', 'dizzy'].includes(v))) keys.add('heart');
  if (scr.includes('pregnant')) keys.add('pregnant');
  if (d.space) keys.add('space');
  return [...keys].filter(k => danceAvoid[k]);
}
function danceAvoidText(k) { return danceAvoid[k].filter(t => t !== 'travel' || k === 'space').map(t => danceTagLabel[t]).join(' · '); }
function flowFilterDance(steps) {
  const lim = danceLimitKeys(); if (!lim.length) return steps;
  const avoid = new Set(lim.flatMap(k => danceAvoid[k]));
  const risky = id => (danceTags[id] || []).some(t => avoid.has(t));
  const used = new Set(steps.map(s => s.move.id));
  return steps.map(s => {
    const bad = (danceTags[s.move.id] || []).filter(t => avoid.has(t));
    if (!bad.length || s.phase !== 1) return s;
    const why = lim.filter(k => bad.some(t => danceAvoid[k].includes(t)));
    const reason = 'เลี่ยง' + [...new Set(bad)].map(t => danceTagLabel[t]).join(' ') + ' (' + why.map(k => danceLimitLabel[k]).join(', ') + ')';
    if (s.video) return { ...s, classWarn: true, classCue: why.map(k => danceClassCue[k]), classKeys: why };
    const sub = danceSafe.find(id => !used.has(id) && !risky(id)) || 'march';
    used.add(sub);
    return { ...s, move: moves[sub], swappedFrom: s.move.name, swappedWhy: reason, swapBans: [...new Set(bad)] };
  });
}
function intakeDance() {
  const d = person.flow?.dance || {};
  const pre = d.limits || bodyLimits().filter(k => danceAvoid[k]);
  return screen('เริ่มเต้น', `<form id="flow-dance" class="panel stack">
    <fieldset class="form-group"><legend>เจ็บตรงไหน</legend>${tiles('limits', ['knee', 'ankle', 'back', 'shoulder', 'wrist', 'neck', 'heart', 'pregnant'].map(k => [k, k === 'heart' ? 'หัวใจ' : danceLimitLabel[k], dancePartIcon(k)]), pre, true, 'tiles-4 dance-limit-tiles')}</fieldset>
    <fieldset class="form-group"><legend>พื้นที่</legend>${tiles('space', [['', 'ปกติ', 'home'], ['small', 'ห้องเล็ก · เงียบ', 'quiet']], d.space ? 'small' : '', false, 'tiles-2')}</fieldset>
    <fieldset class="form-group"><legend>ระดับ</legend>${tiles('level', [['new', 'ไม่เคย', 'sprout'], ['some', 'เคยบ้าง', 'trendUp'], ['often', 'ประจำ', 'medal']], d.level || '')}</fieldset>
    <fieldset class="form-group"><legend>สไตล์</legend>${tiles('style', programs.dance.options.map((o, i) => [String(i), o.name === 'BODYCOMBAT' ? 'BodyCombat' : o.name, ['music', 'mic', 'wave', 'fist'][i] || 'music']), String(d.style ?? ''), false, 'tiles-4')}</fieldset>
    <p id="problem" role="alert"></p><button class="button button-accent">ดูคลาสของฉัน${icon('arrow')}</button></form>`);
}
function submitDance(fields) {
  if (!fields.get('level') || fields.get('style') === null) { problem('เลือกระดับและสไตล์'); return; }
  flowData().dance = { limits: fields.getAll('limits'), space: fields.get('space') === 'small', level: fields.get('level'), style: +fields.get('style') };
  saveFlow(); state.option = flowData().dance.style; show('setup', false);
}
// อาการเจ็บหลังฝึก → เพิ่มเป็นข้อจำกัด และนับซ้ำ
const painMap = { 'ไหล่': 'shoulder', 'หลัง': 'back', 'เข่า': 'knee', 'ข้อเท้า': 'ankle', 'ข้อมือ': 'wrist', 'คอ': 'neck' };
function notePain(pain) {
  const key = painMap[pain]; if (!key) return;
  const f = flowData();
  f.painLog[key] = (f.painLog[key] || 0) + 1;
  if (f.dance) { f.dance.limits ||= []; if (!f.dance.limits.includes(key)) f.dance.limits.push(key); }
  saveFlow();
}
function flowSummaryNote(session) {
  const key = painMap[session.pain];
  const count = key ? person.flow?.painLog?.[key] || 0 : 0;
  let html = '';
  if (key) html += `<p class="notice">${count >= 2 ? `เจ็บ${session.pain}ซ้ำ ${count} ครั้งแล้ว แนะนำพักและปรึกษาผู้เชี่ยวชาญ` : `บันทึกอาการเจ็บ${session.pain}แล้ว ครั้งหน้าจะตัดท่าที่เกี่ยวข้องให้`}</p>`;
  if (session.flow === 'sport') html += sportSummaryCard(session);
  return html;
}

/* ---------- กีฬา: เลือกแล้วเล่นได้เลย ---------- */
const sportChallenges = {
  running: { solo: 'วิ่งเบาให้นานที่สุดโดยยังพูดได้', unit: 'นาที', pass: [10, 20, 30], seconds: 600 },
  football: { solo: 'แตะบอลสลับเท้าใน 1 นาที', partner: 'ส่ง-รับบอลกับคู่ใน 1 นาที', unit: 'ครั้ง', pass: [30, 50, 70] },
  basketball: { solo: 'เลี้ยงลูกไม่หลุดใน 1 นาที', partner: 'ส่งลูกระดับอกกับคู่ใน 1 นาที', unit: 'ครั้ง', pass: [40, 60, 80] },
  padel: { solo: 'ตีลูกลงเป้า 10 ลูก', partner: 'ตีโต้กับคู่ให้ได้ติดกันมากที่สุด', unit: 'ลูก', pass: [5, 7, 8] },
  muayThai: { solo: 'ฟุตเวิร์กก้าวหน้า-หลังครบรอบใน 1 นาที ไม่เสียหลัก', unit: 'รอบ', pass: [20, 30, 40] },
  waterSki: { solo: 'ค้างท่าย่อทรงตัวบนบก', unit: 'วินาที', pass: [30, 45, 60] },
};
const sportPhoto = { running: 'sport.jpg', football: 'sport.jpg', basketball: 'sport.jpg', padel: 'sport.jpg', muayThai: 'sport.jpg', waterSki: 'sport.jpg' };
function sportState(path = activeSportPath()) {
  const f = flowData();
  return f.sport[path] ||= { level: 0, half: false, rounds: 0, partner: false };
}
function sportBookends(path) {
  if (path === 'running') return ['walk', 'easy'];
  return sportGuides[path]?.bookends || ['warm', 'shoulder'];
}
function sportLevelTitle(path, level) { return sportPathLevels(path)[level]?.title || ''; }
function flowSportSteps(path) {
  const plan = path === 'running' && person.flow?.run?.plan;
  if (plan) return runPlanSteps(plan);
  const st = sportState(path), levels = sportPathLevels(path), level = Math.min(st.level, levels.length - 1);
  const skills = levels[level].skills, r = st.rounds;
  const drills = [...new Set([skills[r % skills.length], skills[(r + 1) % skills.length]])];
  const scale = st.half ? 0.75 : 1;
  const [warm, cool] = sportBookends(path);
  const ch = sportChallenges[path] || { solo: 'ทำท่าหลักให้ได้มากที่สุดใน 2 นาที', unit: 'ครั้ง', pass: [10, 15, 20] };
  const chBase = moves[drills.at(-1)];
  const chText = st.partner && ch.partner ? ch.partner : ch.solo;
  const chSeconds = ch.seconds || 150;
  const steps = [
    { move: moves[warm], phase: 0, seconds: 180 },
    ...drills.map(id => {
      const move = moves[id];
      const step = { move, phase: 1, seconds: Math.round(270 * scale) };
      if (id === 'runWalk') { const interval = { run: 60 + level * 30, walk: 90, rounds: 3 }; return { ...step, interval, seconds: (interval.run + interval.walk) * 3 }; }
      return step;
    }),
    { move: { ...chBase, name: 'ชาเลนจ์ · ' + chText, instructions: [chText, 'นับผลไว้ แล้วกรอกตอนจบรอบ', ...(chBase.instructions || []).slice(0, 1)], dose: { seconds: chSeconds, restSeconds: 0 } }, phase: 1, seconds: chSeconds, challenge: true },
    { move: moves[cool], phase: 2, seconds: 120 },
  ];
  return steps.map(s => ({ ...s, video: s.move.video }));
}
function sportPick() {
  return `<div class="page">${heading('เลือกกีฬา', '', 'แตะแล้วเล่นได้เลย', 'home')}
    <div class="sport-pick">${programs.sport.options.map((o, i) => {
      const st = person.flow?.sport?.[o.path];
      return `<button type="button" class="sport-tile" data-flow="pick" data-index="${i}"><span><strong>${o.name}</strong><small>${st ? 'ระดับ ' + (st.level + 1) + ' · เล่นแล้ว ' + st.rounds + ' รอบ' : o.detail}</small></span>${icon('chevron')}</button>`;
    }).join('')}</div></div>`;
}
function sportCard() {
  const o = programs.sport.options[state.option], path = o.path, st = sportState(path);
  if (path === 'running' && person.flow?.run?.plan && typeof runGapAdjust === 'function' && runGapAdjust(person.flow.run.plan)) training = null;
  if (!training) { state.flowSport = true; newTraining(); }
  const plan = path === 'running' && person.flow?.run?.plan;
  const equipment = [...new Set(training.steps.flatMap(s => s.move.equipment))];
  const minutes = Math.round(trainingSeconds() / 60);
  const today = plan ? runToday(plan) : null;
  return `<div class="page narrow">${heading(o.name, 'พร้อมเล่น', '', 'sportPick')}
    <section class="panel ready-card">
      <div class="ready-stats">${chip('clock', minutes + ' นาที')}${plan ? chip('bolt', 'สัปดาห์ ' + (today.week + 1) + '/' + plan.weeks) : chip('layers', 'ระดับ ' + (Math.min(st.level, 2) + 1) + ' · ' + esc(sportLevelTitle(path, st.level)))}</div>
      ${plan ? `<h2>${esc(today.title)}</h2><p class="caption">${esc(today.detail)}</p>${typeof runGapNotice === 'function' ? runGapNotice(plan) : ''}` : ''}
      <div class="ready-row"><span class="caption">ต้องมี</span><div class="chip-row">${equipment.length ? equipment.map(e => chip('check', esc(e))).join('') : chip('check', 'ตัวเปล่า')}</div></div>
      ${!plan && sportChallenges[path]?.partner ? `<div class="segmented" role="group" aria-label="เล่นกับใคร">${flowButton('เล่นคนเดียว', 'solo', st.partner ? 'soft' : 'primary', `aria-pressed="${!st.partner}"`)}${flowButton('มีคู่', 'partner', st.partner ? 'primary' : 'soft', `aria-pressed="${st.partner}"`)}</div>` : ''}
      <ol class="ready-steps">${training.steps.map(s => `<li><span>${esc(s.move.name)}</span><small>${durationText(adjustedSeconds(s))}</small></li>`).join('')}</ol>
      ${cautionNote()}
      <button type="button" class="button button-accent wide ready-go" data-flow="play">${icon('play')} เล่นเลย</button>
      ${path === 'running' ? flowButton(plan ? 'ดูหรือแก้แผน 5 กม.' : 'ตั้งเป้า 5 กม. (ไม่บังคับ)', 'run-plan', 'link') : ''}
      ${!plan && st.rounds >= 3 && path !== 'running' ? `<p class="caption">เล่นครบ ${st.rounds} รอบแล้ว ระดับปัจจุบันคือ ${esc(sportLevelTitle(path, st.level))}</p>` : ''}
    </section></div>`;
}
function startFlowSport() {
  training.started = true; training.startedAt = Date.now(); training.flowSport = true;
  training.steps.forEach(s => s.left = adjustedSeconds(s));
  show('lesson', false);
}
function sportRate() {
  const path = activeSportPath(), plan = path === 'running' && person.flow?.run?.plan;
  const ch = sportChallenges[path], st = sportState(path);
  const chStep = training.steps.find(s => s.challenge);
  return screen('รอบนี้เป็นไง?', `<form id="flow-rate" class="panel stack">
    ${chStep ? `<label class="field">${esc(chStep.move.name.replace('ชาเลนจ์ · ', 'ผลชาเลนจ์: '))} (${ch?.unit || 'ครั้ง'})<input type="number" name="result" min="0" max="999" inputmode="numeric" value=""></label>
      <p class="caption">ผ่านระดับนี้เมื่อได้ ${ch?.pass[Math.min(st.level, 2)] ?? '—'} ${ch?.unit || ''} ขึ้นไป</p>` : ''}
    ${plan ? `<div class="flow-grid"><label class="field">ระยะที่วิ่งได้ (กม.)<input type="number" name="km" min="0" max="50" step="0.1"></label><label class="field">เวลา (นาที)<input type="number" name="min" min="0" max="400" step="0.1"></label></div>` : ''}
    <fieldset class="form-group"><legend>รู้สึกอย่างไร</legend>${tiles('feel', [['easy', 'ง่าย', 'faceEasy'], ['ok', 'พอดี', 'faceOk'], ['hard', 'ยาก', 'faceHard']], '')}</fieldset>
    <p id="problem" role="alert"></p><button class="button button-accent">ถัดไป · บันทึกผล${icon('arrow')}</button></form>`);
}
function submitRate(fields) {
  const feel = fields.get('feel');
  if (!feel) { problem('เลือกว่ารอบนี้ง่าย พอดี หรือยาก'); return; }
  const path = activeSportPath(), st = sportState(path), plan = path === 'running' && person.flow?.run?.plan;
  const result = fields.get('result') === null || fields.get('result') === '' ? null : +fields.get('result');
  const before = st.level;
  let note = '';
  if (plan) {
    const week = Math.floor(plan.done / plan.perWeek);
    if (feel === 'hard') { plan.done = week * plan.perWeek; note = 'ทำสัปดาห์ที่ ' + (week + 1) + ' ซ้ำอีกรอบ'; }
    else { plan.done++; note = plan.done >= plan.weeks * plan.perWeek ? 'ครบแผนแล้ว พร้อมวิ่ง 5 กม.' : 'ไปต่อ · ' + runToday(plan).title; }
    plan.lastDate = Date.now(); delete plan.gapNote;
    const km = +fields.get('km'), min = +fields.get('min');
    if (km > 0 && min > 0) { plan.lastKm = km; plan.lastMin = min; }
  } else {
    const ch = sportChallenges[path], max = sportPathLevels(path).length - 1;
    const pass = ch && result !== null && result >= ch.pass[Math.min(st.level, 2)];
    if (feel === 'easy' && (pass || !ch || result === null)) { st.level = Math.min(max, st.level + 1); st.half = false; }
    else if (feel === 'hard') { if (st.half && st.level > 0) { st.level--; st.half = false; } else st.half = true; }
    else st.half = false;
    st.rounds++;
    if (path === 'running' && result !== null) flowData().runTest = result;
    note = st.level > before ? 'ขึ้นระดับ ' + (st.level + 1) + ' · ' + sportLevelTitle(path, st.level) : st.level < before ? 'ถอยไประดับ ' + (st.level + 1) + ' ก่อน' : st.half ? 'รอบหน้าเบาลงและช้าลง' : 'รอบหน้าเพิ่มดริลใหม่';
  }
  saveFlow();
  training.rated = true;
  training.flowResult = { flow: 'sport', path, level: st.level, feel, ...(result !== null ? { challenge: result } : {}), note };
  showFeedback(training.partial);
}
function sportSummaryCard(session) {
  const path = session.path, st = person.flow?.sport?.[path];
  const idx = programs.sport.options.findIndex(o => o.path === path);
  const offerGoal = path === 'running' && !person.flow?.run?.plan && (st?.rounds || 0) >= 3;
  return `<section class="panel flow-card"><span class="eyebrow">รอบถัดไปพร้อมแล้ว</span><strong>${esc(session.note || '')}</strong>
    <div class="button-row">${flowButton('เล่นรอบถัดไป', 'again', 'accent', `data-index="${idx}"`)}${offerGoal ? flowButton('อยากให้แอปวางแผนวิ่ง 5 กม. ไหม', 'run-plan', 'soft') : ''}</div></section>`;
}

/* ---------- วิ่ง 5 กม.: ตั้งเป้า คำนวณ ---------- */
function paceText(minPerKm) { const m = Math.floor(minPerKm), s = Math.round((minPerKm - m) * 60); return m + ':' + String(s === 60 ? 0 : s).padStart(2, '0'); }
function minText(min) { const h = Math.floor(min / 60), m = Math.round(min % 60); return h ? `${h} ชม. ${m} นาที` : `${m} นาที`; }
function calcRun(d) {
  const r = { ...d };
  if (d.ran === 'yes') {
    r.pace = d.min / d.km;
    r.predict = d.min * (5 / d.km) ** 1.06;
    r.weeksDist = d.km >= 5 ? 1 : Math.ceil(Math.log(5 / d.km) / Math.log(1.1));
    r.weeks = r.weeksDist;
    if (d.goal === 'time' && d.target && d.target < r.predict) r.weeks = Math.max(r.weeks, Math.ceil(Math.log(r.predict / d.target) / Math.log(1.015)));
  } else {
    const m = Math.max(0, d.test || 0);
    r.weeks = m >= 30 ? 2 : Math.max(3, Math.ceil((30 - m) / 3));
  }
  r.weeks = Math.min(r.weeks, 16);
  if (d.goal === 'date' && d.date) {
    r.available = Math.floor((new Date(d.date) - Date.now()) / (7 * dayMs));
    r.feasible = r.available >= r.weeks;
    if (!r.feasible) { const later = new Date(Date.now() + r.weeks * 7 * dayMs); r.later = later.toLocaleDateString('th-TH', { dateStyle: 'medium' }); }
  }
  r.perWeek = 3;
  return r;
}
function runWeek(p, w) {
  if (p.ran === 'yes') {
    const long = Math.min(5, Math.round(p.km * 1.1 ** (w + 1) * 2) / 2);
    return { easy: Math.max(1, Math.round(long * 0.6 * 2) / 2), quality: 4 + Math.floor(w / 2), long };
  }
  const total = Math.min(30, Math.round((p.test || 1) + (30 - (p.test || 1)) * (w + 1) / p.weeks));
  const run = w === p.weeks - 1 ? 30 : Math.min(10, 1 + Math.floor(w * 9 / Math.max(1, p.weeks - 1)));
  return { run, walk: run >= 8 ? 1 : 2, rounds: Math.max(1, Math.ceil(total / run)), total };
}
function runToday(p) {
  const week = Math.min(p.weeks - 1, Math.floor(p.done / p.perWeek)), kind = p.done % p.perWeek, w = runWeek(p, week);
  const retest = week > 0 && week % 2 === 0 && kind === 0;
  if (p.ran === 'yes') {
    const t = [['วิ่งเบา ' + w.easy + ' กม.', 'เพซราว ' + paceText(p.pace * 1.1) + ' นาที/กม. ยังพูดได้'], ['ช่วงเร็ว ' + w.quality + ' รอบ', 'วิ่งเร็ว 1 นาที สลับจ๊อก 2 นาที'], ['วิ่งยาว ' + w.long + ' กม.', 'เพซสบาย ' + paceText(p.pace * 1.15) + ' นาที/กม.']][kind];
    return { week, kind, title: t[0], detail: t[1] + (retest ? ' · ทดสอบใหม่: จับเวลาแล้วกรอกตอนจบรอบ' : '') };
  }
  const t = w.run >= 30 ? ['วิ่งต่อเนื่อง 30 นาที', 'ช้าแค่ไหนก็ได้ ขอให้ไม่หยุด'] : [`วิ่ง ${w.run} นาที เดิน ${w.walk} นาที × ${w.rounds}`, 'รวมวิ่งราว ' + w.run * w.rounds + ' นาที'];
  return { week, kind, title: kind === 2 && w.run < 30 ? t[0] + ' (+1 รอบ)' : t[0], detail: t[1] + (retest ? ' · ทดสอบใหม่: วิ่งต่อเนื่องได้กี่นาที' : '') };
}
function runPlanSteps(p) {
  const today = runToday(p), w = runWeek(p, today.week);
  const warm = { move: moves.walk, phase: 0, seconds: 300 };
  const coolSteps = [{ move: moves.easy, phase: 2, seconds: 300 }, { move: moves.cool, phase: 2, seconds: 45 }];
  let main;
  if (p.ran === 'yes') {
    if (today.kind === 1) { const interval = { run: 60, walk: 120, rounds: w.quality }; main = { move: { ...moves.runWalk, name: 'ช่วงเร็วสลับจ๊อก' }, phase: 1, interval, seconds: 180 * w.quality }; }
    else { const km = today.kind === 0 ? w.easy : w.long; const sec = Math.round(km * p.pace * (today.kind === 0 ? 1.1 : 1.15) * 60); main = { move: { ...moves.runSteady, name: today.title, dose: { seconds: sec, restSeconds: 0 } }, phase: 1, seconds: sec }; }
  } else if (w.run >= 30) {
    main = { move: { ...moves.runSteady, name: 'วิ่งต่อเนื่อง 30 นาที', dose: { seconds: 1800, restSeconds: 0 } }, phase: 1, seconds: 1800 };
  } else {
    const rounds = w.rounds + (today.kind === 2 ? 1 : 0), interval = { run: w.run * 60, walk: w.walk * 60, rounds };
    main = { move: { ...moves.runWalk, name: today.title }, phase: 1, interval, seconds: (interval.run + interval.walk) * rounds };
  }
  return [warm, main, ...coolSteps];
}
function runPlanPage() {
  const saved = person.flow?.run || {};
  const d = runDraft || { ran: saved.ran || (person.flow?.runTest ? 'no' : ''), km: saved.km || '', min: saved.min || '', times: saved.times || 2, test: saved.test ?? person.flow?.runTest ?? '', goal: saved.goal || 'finish', target: saved.target || '', date: saved.date || '' };
  const r = d.ready ? calcRun(d) : null;
  return screen('ตั้งเป้าวิ่ง 5 กม.', `<form id="flow-run" class="panel stack">
    <fieldset class="form-group"><legend>เคยวิ่งไหม</legend>${tiles('ran', [['no', 'ยังไม่เคย', 'sprout'], ['yes', 'เคยวิ่ง', 'run']], d.ran, false, 'tiles-2')}</fieldset>
    ${d.ran === 'yes' ? `<div class="flow-grid"><label class="field">ระยะล่าสุด (กม.)<input type="number" name="km" min="0.5" max="42" step="0.1" required value="${esc(d.km)}"></label><label class="field">ใช้เวลา (นาที)<input type="number" name="min" min="2" max="400" step="0.1" required value="${esc(d.min)}"></label><label class="field">วิ่งกี่ครั้ง/สัปดาห์<input type="number" name="times" min="0" max="7" value="${esc(d.times)}"></label></div>` : ''}
    ${d.ran === 'no' ? `<p class="caption">เดินเร็ว 15 นาที แล้ววิ่งเบาให้นานที่สุด</p><label class="field">วิ่งต่อเนื่องได้กี่นาที<input type="number" name="test" min="0" max="60" required value="${esc(d.test)}"></label>` : ''}
    <fieldset class="form-group"><legend>เป้าหมาย</legend>${tiles('goal', [['finish', 'วิ่งไม่หยุด', 'flag'], ['time', 'ทำเวลา', 'clock'], ['date', 'มีงานวิ่ง', 'calendar']], d.goal)}</fieldset>
    ${d.goal === 'time' ? `<label class="field">เวลาเป้าหมาย (นาที)<input type="number" name="target" min="15" max="120" required value="${esc(d.target)}"></label>` : ''}
    ${d.goal === 'date' ? `<label class="field">วันงานวิ่ง<input type="date" name="date" required value="${esc(d.date)}"></label>` : ''}
    <p id="problem" role="alert"></p><button class="button button-accent">${r ? 'คำนวณใหม่' : 'คำนวณแผน'}</button></form>
    ${r ? runResult(r) : ''}`);
}
function runResult(r) {
  const rows = Array.from({ length: r.weeks }, (_, w) => {
    const x = runWeek(r, w);
    return `<tr><th>${w + 1}</th>${r.ran === 'yes' ? `<td>${x.easy} กม.</td><td>${x.quality} รอบ</td><td>${x.long} กม.</td>` : `<td colspan="3">${x.run >= 30 ? 'วิ่งต่อเนื่อง 30 นาที' : `วิ่ง ${x.run} / เดิน ${x.walk} นาที × ${x.rounds}`}</td>`}</tr>`;
  }).join('');
  return `<section class="panel stack run-result"><h2>ผลคำนวณ</h2>
    <div class="flow-stats">${r.ran === 'yes' ? `<div><b>${paceText(r.pace)}</b><small>เพซตอนนี้ (นาที/กม.)</small></div><div><b>${minText(r.predict)}</b><small>คาดเวลา 5 กม.</small></div>` : `<div><b>${r.test || 0} นาที</b><small>วิ่งต่อเนื่องได้ตอนนี้</small></div>`}<div><b>${r.weeks} สัปดาห์</b><small>ถึงเป้า · 3 วัน/สัปดาห์</small></div></div>
    ${r.ran === 'yes' ? `<p class="caption">เพซ = ${r.min} ÷ ${r.km} · คาดเวลา = ${r.min} × (5 ÷ ${r.km})^1.06 · ระยะเพิ่มไม่เกินราว 10%/สัปดาห์</p>` : '<p class="caption">วิ่งสลับเดิน แล้วเพิ่มช่วงวิ่งทีละสัปดาห์ จนวิ่งต่อเนื่องได้ 30 นาที</p>'}
    ${r.goal === 'date' && r.date ? (r.feasible ? `<p class="notice">${icon('check')} ทันวันงาน (เหลือ ${r.available} สัปดาห์)</p>` : `<p class="notice">ไม่ทันวันงาน (เหลือ ${Math.max(0, r.available)} สัปดาห์ แต่ต้องใช้ ${r.weeks}) · เลื่อนเป็นราว ${r.later} หรือวิ่งสลับเดินให้ครบ 5 กม. ในวันงาน</p>`) : ''}
    <table class="set-table run-table"><thead><tr><th>สัปดาห์</th>${r.ran === 'yes' ? '<th>วิ่งเบา</th><th>ช่วงเร็ว</th><th>วิ่งยาว</th>' : '<th colspan="3">แต่ละครั้ง</th>'}</tr></thead><tbody>${rows}</tbody></table>
    <p class="caption">เหนื่อยหรือปวด ให้ทำสัปดาห์เดิมซ้ำ</p>
    <div class="button-row">${flowButton('ใช้แผนนี้', 'run-save')}${person.flow?.run?.plan ? flowButton('ยกเลิกแผน กลับไปเล่นแบบไม่ตั้งเป้า', 'run-clear', 'link') : ''}</div></section>`;
}
function submitRun(fields) {
  const d = Object.fromEntries(fields);
  if (!d.ran) { problem('เลือกว่าเคยวิ่งไหม'); return; }
  ['km', 'min', 'times', 'test', 'target'].forEach(k => { if (d[k] !== undefined && d[k] !== '') d[k] = +d[k]; });
  runDraft = { ...runDraft, ...d, ready: true };
  show('runPlan', false);
  main.querySelector('.run-result')?.scrollIntoView({ block: 'start' });
}

// เลือกจุดเน้นได้ไม่เกิน 2: ครบแล้วปิดการ์ดที่เหลือ
function focusLimit(form) {
  const boxes = [...form.querySelectorAll('input[name=focus]')], n = boxes.filter(b => b.checked).length;
  boxes.forEach(b => { b.disabled = !b.checked && n >= 2; });
  const c = form.querySelector('#focus-count'); if (c) c.textContent = n ? `เลือกแล้ว ${n}/2` : 'เลือกได้ 2';
}

/* ---------- เชื่อมกับแอปเดิม ---------- */
const flowPages = { healthStop, body: bodyPage, intakeStrength, intakeDance, sportPick, sportCard, sportRate, runPlan: runPlanPage };

document.addEventListener('click', e => {
  const b = e.target.closest('button[data-flow]');
  if (!b || b.disabled) return;
  const k = b.dataset.flow;
  switch (k) {
    case 'pick': case 'again':
      state.mode = 'sport'; state.option = +b.dataset.index; state.flowSport = true; training = null;
      if (k === 'again') root('home');
      show('sportCard'); break;
    case 'solo': case 'partner': sportState().partner = k === 'partner'; saveFlow(); training = null; show('sportCard', false); break;
    case 'play': startFlowSport(); break;
    case 'run-plan': runDraft = null; show('runPlan'); break;
    case 'run-save': {
      const r = calcRun(runDraft); delete r.ready;
      flowData().run = { ...r, plan: { ...r, done: 0, start: Date.now() } }; saveFlow(); runDraft = null; training = null;
      state.mode = 'sport'; state.option = programs.sport.options.findIndex(o => o.path === 'running'); show('sportCard', false); break;
    }
    case 'run-clear': if (person.flow?.run) delete person.flow.run.plan; saveFlow(); runDraft = null; training = null; show('sportCard', false); break;
    case 'redo-strength': runDraftStrength = person.flow.strength; delete person.flow.strength; show('intakeStrength'); break;
    case 'redo-dance': show('intakeDance'); break;
    case 'edit-body': flowAfterBody = healthNext; healthNext = null; show('body'); break;
    case 'health-ok': {
      person.body.cleared = true; saveFlow();
      const m = healthNext; healthNext = null;
      if (m) enterMode(m, true); else root('home');
      break;
    }
    case 'health-later': healthNext = null; root('home'); break;
  }
});
document.addEventListener('change', e => {
  const f = e.target.form;
  if (!f) return;
  if (f.id === 'flow-strength' && e.target.name === 'place') { const g = f.querySelector('#home-gear'); if (g) g.hidden = e.target.value !== 'home'; }
  if (f.id === 'flow-strength' && e.target.name === 'gear') {
    const boxes = [...f.querySelectorAll('[name=gear]')];
    if (e.target.value === 'none' && e.target.checked) boxes.forEach(b => { if (b !== e.target) b.checked = false; });
    else if (e.target.checked) boxes.find(b => b.value === 'none').checked = false;
  }
  if (f.id === 'flow-strength' && e.target.name === 'exp') { runDraftStrength = { ...runDraftStrength, ...Object.fromEntries(new FormData(f)), focus: new FormData(f).getAll('focus'), gear: new FormData(f).getAll('gear') }; show('intakeStrength', false); }
  if (f.id === 'flow-run' && ['ran', 'goal'].includes(e.target.name)) { runDraft = { ...runDraft, ...Object.fromEntries(new FormData(f)), ready: false }; show('runPlan', false); }
  if (f.id === 'flow-strength' && e.target.name === 'focus') focusLimit(f);
  if (f.id === 'flow-body' && e.target.checked && ['screen', 'pain'].includes(e.target.name)) {
    f.querySelectorAll(`input[name=${e.target.name}]:checked`).forEach(x => { if (x !== e.target && (x.value === 'none' || e.target.value === 'none')) x.checked = false; });
  }
});
document.addEventListener('submit', e => {
  const form = e.target, fields = new FormData(form);
  if (form.id === 'feedback' && fields.get('pain')) notePain(fields.get('pain'));
  if (!form.id.startsWith('flow-')) return;
  e.preventDefault();
  ({ 'flow-body': submitBody, 'flow-strength': submitStrength, 'flow-dance': submitDance, 'flow-rate': submitRate, 'flow-run': submitRun })[form.id]?.(fields);
});
