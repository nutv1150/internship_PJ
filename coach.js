'use strict';
// เสียงโค้ช (สรุปประชุม 18 ธ.ค.): ให้เหมือนมีเทรนเนอร์ยืนข้างๆ ไม่ต้องมองจอ
// นับจังหวะ + บอกการหายใจ · เตือนฟอร์มเฉพาะท่า · บิลด์ช่วงท้ายเซต · บอกเวลาพัก · เลือกเสียง AI ได้

/* ---------- ตั้งค่าเสียง: เลือกเสียง ความเร็ว ระดับเสียง ---------- */
const VOICE_PREFS_KEY = 'dabbleduck-voice-prefs';
function voicePrefs() {
  try { return {voice: '', rate: 1.05, pitch: 1, tempo: 'normal', ...JSON.parse(localStorage.getItem(VOICE_PREFS_KEY) || '{}')}; }
  catch { return {voice: '', rate: 1.05, pitch: 1, tempo: 'normal'}; }
}
function saveVoicePrefs(patch) { try { localStorage.setItem(VOICE_PREFS_KEY, JSON.stringify({...voicePrefs(), ...patch})); } catch {} }
function thaiVoices() {
  if (!('speechSynthesis' in window)) return [];
  return speechSynthesis.getVoices().filter(v => (v.lang || '').toLowerCase().startsWith('th'));
}
// เสียง AI = เสียงสังเคราะห์แบบ neural ของ Edge/Windows (Online / Natural) หรือของ Google
function isAiVoice(v) { return /natural|online|neural|google/i.test(v.name); }
function pickVoice() {
  const list = thaiVoices(), want = voicePrefs().voice;
  return list.find(v => v.voiceURI === want) || list.find(isAiVoice) || list[0] || null;
}
if ('speechSynthesis' in window) speechSynthesis.addEventListener?.('voiceschanged', () => { if (state.page === 'voice') show('voice', false); });

// พูดทันที (ตัดประโยคเก่า) หรือพูดต่อคิว
function coachSpeak(text, queue = false) {
  if (!voiceOn() || !('speechSynthesis' in window) || !text) return;
  try {
    if (!queue) speechSynthesis.cancel();
    const p = voicePrefs(), u = new SpeechSynthesisUtterance(text), v = pickVoice();
    u.lang = 'th-TH'; u.rate = +p.rate || 1; u.pitch = +p.pitch || 1;
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {}
}
coachSay = text => coachSpeak(text); // เสียงเดิมของแอป (คาร์ดิโอ/เช็กฟอร์ม) ใช้เสียงที่เลือกด้วย

/* ---------- จังหวะ การหายใจ และข้อเตือนตามแบบท่า ---------- */
const thaiDigits = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];
function thaiNum(n) {
  if (n < 10) return thaiDigits[n] || 'ศูนย์';
  const t = Math.floor(n / 10), u = n % 10;
  return (t === 1 ? '' : t === 2 ? 'ยี่' : thaiDigits[t]) + 'สิบ' + (u === 1 ? 'เอ็ด' : thaiDigits[u]);
}
// down = ช่วงผ่อน (หายใจเข้า) · up = ช่วงออกแรง (หายใจออก) · warn = เตือนฟอร์มกลางเซต
const coachPatterns = {
  press: {down: 'ผ่อนลง หายใจเข้า', up: 'ดันขึ้น หายใจออก', short: ['ลง', 'ดัน'], warn: 'ศอกไม่บานออก ดันบาร์ขึ้นตรงตามแนวแกน'},
  plank: {down: 'ลงช้าๆ หายใจเข้า', up: 'ดันขึ้น หายใจออก', short: ['ลง', 'ดัน'], warn: 'เกร็งท้าย สะโพกไม่ตก ลำตัวเป็นเส้นตรง'},
  squat: {down: 'ย่อลง หายใจเข้า', up: 'ดันขึ้น หายใจออก', short: ['ย่อ', 'ขึ้น'], warn: 'เข่าตามปลายเท้า หลังตรง อกเปิด'},
  hinge: {down: 'ผ่อนกลับ หายใจเข้า', up: 'ดึง หายใจออก', short: ['ผ่อน', 'ดึง'], warn: 'หลังตรง ไม่งอหลัง ดึงศอกชิดลำตัว'},
  raise: {down: 'ผ่อนลง หายใจเข้า', up: 'ยกขึ้น หายใจออก', short: ['ลง', 'ยก'], warn: 'ยกแค่ระดับไหล่ ไม่เหวี่ยงตัว'},
  arm: {down: 'ผ่อนลง หายใจเข้า', up: 'ยกขึ้น หายใจออก', short: ['ลง', 'ยก'], warn: 'ศอกนิ่ง แนบลำตัว ไม่แกว่งแขน'},
  stand: {down: 'ผ่อน หายใจเข้า', up: 'ออกแรง หายใจออก', short: ['ผ่อน', 'ขึ้น'], warn: 'ลำตัวตรง ควบคุมจังหวะ'},
};
function coachPattern(move) {
  const key = typeof fcAxisKey === 'function' ? fcAxisKey(move) : 'stand';
  const base = coachPatterns[key] || coachPatterns.stand;
  const n = `${move.english || ''} ${move.name}`.toLowerCase();
  // ท่าดึง (ดึงลง/โรว์/ดึงข้อ) หายใจออกตอนดึง
  if (/pull|row|ดึง|โรว์/.test(n)) return {...base, down: 'ผ่อนกลับ หายใจเข้า', up: 'ดึง หายใจออก', short: ['ผ่อน', 'ดึง'], warn: base.warn};
  return base;
}
// ข้อเตือนเฉพาะท่าจากข้อมูลท่า ถ้ามี ใช้ก่อนข้อเตือนทั่วไปของแบบท่า
function coachWarnings(move) {
  const list = (move.mistakes || []).map(([, fix]) => fix);
  if (move.caution) list.push(move.caution);
  list.push(coachPattern(move).warn);
  return list.filter(Boolean);
}
const tempoSec = {slow: [3, 2], normal: [2, 1.5], fast: [1.5, 1.1]};

/* ---------- โค้ชนับเซ็ต ---------- */
let coachRun = null; // {i, j, token}
function coachSetButton(i) {
  if (!('speechSynthesis' in window)) return '';
  const on = coachRun?.i === i;
  return `<button type="button" class="button ${on ? 'button-accent' : 'button-soft'} coach-start" data-coach-set="${i}">${icon(on ? 'stop' : 'mic')}${on ? 'หยุดโค้ช' : 'โค้ชนับให้'}</button>`;
}
function coachBar() {
  if (!coachRun) return '';
  return `<aside class="coach-bar" role="status" aria-live="off"><span class="coach-rep"><b id="coach-rep">${coachRun.rep || 0}</b><small>/ ${coachRun.reps}</small></span>
    <span class="coach-text"><small>${esc(coachRun.name)} · เซ็ต ${coachRun.setNo}</small><strong id="coach-cue">${esc(coachRun.cue || 'เตรียมตัว')}</strong></span>
    <button type="button" class="coach-stop" data-coach-stop aria-label="หยุดโค้ช">${icon('stop')}</button></aside>`;
}
function coachPaint() {
  document.querySelector('.coach-bar')?.remove();
  if (coachRun) document.body.insertAdjacentHTML('beforeend', coachBar());
  document.querySelectorAll('[data-coach-set]').forEach(b => { b.outerHTML = coachSetButton(+b.dataset.coachSet); });
}
function coachCue(text, say = text) {
  if (!coachRun) return;
  coachRun.cue = text;
  const c = document.getElementById('coach-cue'); if (c) c.textContent = text;
  const r = document.getElementById('coach-rep'); if (r) r.textContent = coachRun.rep;
  coachSpeak(say);
}
const wait = ms => new Promise(res => setTimeout(res, ms));
function coachStop(silent) {
  if (!coachRun) return;
  coachRun.token.stop = true; coachRun = null;
  if (!silent) try { speechSynthesis.cancel(); } catch {}
  coachPaint();
}
async function coachSet(i) {
  const s = training?.steps[i];
  if (!s?.sets?.length) return;
  const j = s.sets.findIndex(r => !r.done && r.type !== 'warm');
  if (j < 0) { coachSpeak('ท่านี้ครบทุกเซ็ตแล้ว'); return; }
  coachStop(true);
  const row = s.sets[j], move = s.move, reps = Math.max(1, +row.rep || +move.dose.reps || 10);
  const pat = coachPattern(move), warns = coachWarnings(move), [down, up] = tempoSec[voicePrefs().tempo] || tempoSec.normal;
  const token = {}, run = coachRun = {i, j, token, reps, rep: 0, name: move.name, setNo: workIndex(s, j) + 1, cue: ''};
  coachPaint();
  const alive = () => !token.stop && state.page === 'session' && training?.steps[i] === s;
  const load = +row.kg > 0 ? `${Number(row.kg)} กิโล ` : '';
  coachCue('เตรียมตัว', `${move.name} เซ็ตที่ ${run.setNo} ${load}${thaiNum(reps)} ครั้ง พร้อมนะ เริ่ม`);
  await wait(3800);
  let warned = 0;
  for (let k = 1; k <= reps; k++) {
    if (!alive()) return;
    const left = reps - k + 1;
    // ช่วงผ่อน: สองครั้งแรกบอกการหายใจเต็ม กลางเซตเตือนฟอร์ม ท้ายเซตบิลด์ให้ฮึด
    let text = k <= 2 ? pat.down : pat.short[0];
    if (left === 3 && reps >= 5) text = 'อีกสามครั้ง';
    else if (left === 2 && reps >= 4) text = 'อีกสอง สู้ๆ';
    else if (left === 1 && reps >= 3) text = 'ครั้งสุดท้าย เต็มที่';
    else if (reps >= 6 && (k === Math.ceil(reps / 2) || (reps >= 12 && k === 4)) && warned < warns.length) text = warns[warned++];
    coachCue(text);
    await wait((down + (text.length > 14 ? 1 : 0)) * 1000);
    if (!alive()) return;
    run.rep = k;
    coachCue(`${k <= 2 ? pat.up : pat.short[1]} · ${k}`, k <= 2 ? `${pat.up} ${thaiNum(k)}` : thaiNum(k));
    await wait(up * 1000);
  }
  if (!alive()) return;
  coachCue('เยี่ยมมาก จบเซ็ต', 'เยี่ยมมาก! จบเซ็ต');
  await wait(1600);
  if (!alive()) return;
  coachRun = null; coachPaint();
  if (!row.rep) row.rep = String(reps);
  tickSet(i, j); // ติ๊กเซ็ตให้เอง แล้วแอปเริ่มเวลาพัก
}

/* ---------- บอกเวลาพัก: เริ่มพัก · เหลือ 10 วิ · 3 2 1 · ไปต่อ ---------- */
const _startRest = startRest;
startRest = function (seconds, label, extra = {}) {
  _startRest(seconds, label, extra);
  if (!training?.rest) return;
  training.rest.said = {};
  if (extra.timer !== undefined) return; // ตัวจับเวลาของท่าแบบจับเวลา ไม่ใช่เวลาพัก
  const n = extra.next;
  coachSpeak(`พัก ${thaiNum(seconds)} วินาที${n ? ` ถัดไป ${n.move.name}` : ''}`);
};
setInterval(() => {
  const r = training?.rest;
  if (!r || state.page !== 'session' || r.timer !== undefined) return;
  r.said ||= {};
  const left = Math.ceil((r.end - Date.now()) / 1000);
  const once = (k, text) => { if (!r.said[k]) { r.said[k] = 1; coachSpeak(text); } };
  if (left === 10 && r.total > 15) once(10, 'อีกสิบวินาที เตรียมตัว');
  else if (left <= 3 && left >= 1) once(left, thaiNum(left));
}, 250);
const _finishRest = finishRest;
finishRest = function (ended) {
  const r = training?.rest;
  _finishRest(ended);
  if (ended && r && r.timer === undefined) coachSpeak(r.next ? `ไปต่อ ${r.next.move.name}` : 'ไปต่อ');
};

/* ---------- ปุ่มระหว่างพัก: เปลี่ยนท่า เปลี่ยนโปรแกรม หยุด ---------- */
function restOptions() {
  return `<div class="rest-more"><button type="button" data-rest-swap>${icon('swap')}เปลี่ยนท่า</button><button type="button" data-rest-program>${icon('list')}เปลี่ยนโปรแกรม</button><button type="button" data-rest-stop>${icon('stop')}หยุด</button></div>`;
}
const _restBar = restBar;
restBar = function () {
  const html = _restBar();
  return html && training.rest && training.rest.timer === undefined ? html.replace(/<\/aside>$/, restOptions() + '</aside>') : html;
};

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.coachSet !== undefined) { coachRun?.i === +d.coachSet ? coachStop() : coachSet(+d.coachSet); return; }
  if ('coachStop' in d) { coachStop(); return; }
  if ('restSwap' in d && training?.rest) {
    const idx = Math.max(0, training.steps.findIndex(s => s.move === training.rest.next?.move));
    const card = [...document.querySelectorAll('.ex-card')].find(c => +c.id.slice(3) >= idx && c.querySelector('[data-swap]')) || document.querySelector('.ex-card');
    card?.scrollIntoView({behavior: 'smooth', block: 'center'});
    setTimeout(() => card?.querySelector('[data-swap]')?.focus(), 400);
    coachSpeak('เลือกท่าใหม่จากรายการเปลี่ยนท่า');
    return;
  }
  if ('restProgram' in d && training) { coachStop(); leave('programs'); return; }
  if ('restStop' in d && training) { coachStop(); finishRest(false); finishSession(); return; }
  if (d.voiceTest !== undefined) { coachSpeak(voiceSamples[+d.voiceTest] || voiceSamples[0]); return; }
  if ('openVoice' in d) { show('voice'); return; }
});
// ออกจากหน้าฝึกแล้วหยุดโค้ช
const _stopTimers = stopTimers;
stopTimers = function () { _stopTimers(); if (coachRun) coachStop(); };

/* ---------- หน้าเสียงโค้ช: เลือกเสียง AI และทดลองฟัง ---------- */
const voiceSamples = [
  'สควอท เซ็ตที่หนึ่ง สิบครั้ง พร้อมนะ เริ่ม',
  'ย่อลง หายใจเข้า ดันขึ้น หายใจออก หนึ่ง',
  'ศอกไม่บานออก ดันบาร์ขึ้นตรงตามแนวแกน',
  'อีกสอง สู้ๆ ครั้งสุดท้าย เต็มที่! เยี่ยมมาก',
  'พัก หกสิบ วินาที ถัดไป เบนช์เพรส',
];
function voicePage() {
  if (!('speechSynthesis' in window)) return screen('เสียงโค้ช', '<section class="panel"><p>เบราว์เซอร์นี้ไม่รองรับเสียงพูด</p></section>');
  const p = voicePrefs(), list = thaiVoices(), cur = pickVoice();
  const opts = list.length ? list.map(v => `<label class="voice-opt"><input type="radio" name="voice" value="${esc(v.voiceURI)}" ${cur?.voiceURI === v.voiceURI ? 'checked' : ''}><span><strong>${esc(v.name.replace(/^Microsoft\s+/, '').replace(/\s*-\s*Thai.*$/, ''))}</strong><small>${isAiVoice(v) ? 'เสียง AI (neural)' : 'เสียงในเครื่อง'}${v.localService ? '' : ' · ต้องต่อเน็ต'}</small></span></label>`).join('')
    : '<p class="caption">ยังไม่พบเสียงภาษาไทยในเครื่องนี้ · ใน Edge มีเสียง AI "Premwadee/Niwat Online" ให้เลือก ส่วน Chrome มี "Google ไทย"</p>';
  const range = (name, label, min, max, step, val) => `<label class="field"><span>${label} <b data-out="${name}">${val}</b></span><input type="range" name="${name}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
  return screen('เสียงโค้ช', `<form class="panel stack" id="voice-form">
    <label class="check"><input type="checkbox" name="on" ${voiceOn() ? 'checked' : ''}> เปิดเสียงโค้ชระหว่างฝึก</label>
    <fieldset class="form-group"><legend>เลือกเสียง</legend><div class="voice-list">${opts}</div></fieldset>
    ${range('rate', 'ความเร็วพูด', 0.7, 1.5, 0.05, p.rate)}${range('pitch', 'ระดับเสียง', 0.6, 1.6, 0.05, p.pitch)}
    <fieldset class="form-group"><legend>จังหวะนับต่อครั้ง</legend>${tiles('tempo', [['slow', 'ช้า 3-2 วิ', 'clock'], ['normal', 'ปกติ 2-1.5 วิ', 'bolt'], ['fast', 'เร็ว', 'flame']], p.tempo)}</fieldset>
  </form>
  <section class="panel stack"><h2>ทดลองฟัง</h2><div class="voice-tests">${voiceSamples.map((t, k) => `<button type="button" class="button button-soft" data-voice-test="${k}">${icon('play')}${esc(t)}</button>`).join('')}</div></section>`);
}
pages.voice = voicePage;
document.addEventListener('change', e => {
  const f = e.target.closest?.('#voice-form');
  if (!f) return;
  const t = e.target;
  if (t.name === 'on') { try { localStorage.setItem(VOICE_KEY, t.checked ? 'on' : 'off'); } catch {} return; }
  if (t.name === 'voice' || t.name === 'tempo') { saveVoicePrefs({[t.name]: t.value}); if (t.name === 'voice') coachSpeak(voiceSamples[0]); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (!t.closest?.('#voice-form') || t.type !== 'range') return;
  saveVoicePrefs({[t.name]: +t.value});
  const out = document.querySelector(`[data-out="${t.name}"]`); if (out) out.textContent = t.value;
});
document.addEventListener('submit', e => { if (e.target.id === 'voice-form') e.preventDefault(); }, true);
