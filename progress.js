'use strict';
// Weight-training progress: suggested loads, personal records, rest controls and the session summary.

function loadIncrement(move) { return move.equipment.some(e => ['เครื่องดึงหลัง', 'บาร์เบล', 'เคเบิล', 'เครื่องยิม', 'สมิธแมชชีน'].includes(e)) ? 2.5 : 1; }
function estimatedMax(kg, rep) { return kg * (1 + rep / 30); }
function roundKg(kg) { return Math.round(kg * 2) / 2; }

// Logged sets of one exercise across strength sessions, newest first.
function strengthHistory(name) {
  return state.sessions.filter(s => s.mode === 'strength').flatMap(s =>
    (s.exercises || []).filter(e => e.name === name && e.sets?.length).map(e => ({date: s.date, sets: e.sets})));
}

function bestOf(sets) {
  return sets.reduce((best, r) => ({
    kg: Math.max(best.kg, +r.kg),
    rep: Math.max(best.rep, +r.rep),
    e1rm: Math.max(best.e1rm, estimatedMax(+r.kg, +r.rep)),
  }), {kg: 0, rep: 0, e1rm: 0});
}

// Next session's target: add load (or one rep without load) once every set reached the planned reps.
function suggestedSet(move) {
  const target = move.dose.reps, loaded = usesLoad(move);
  const last = strengthHistory(move.name)[0];
  if (!last) return {kg: loaded ? '' : '0', rep: String(target), hint: loaded ? 'ครั้งแรกของท่านี้ เลือกน้ำหนักที่ทำได้ครบ ' + target + ' ครั้งแบบฟอร์มดี' : ''};
  const best = bestOf(last.sets);
  const hit = last.sets.every(r => +r.rep >= target);
  if (loaded) {
    const step = loadIncrement(move);
    const prev = strengthHistory(move.name)[1];
    if (!hit && prev && !prev.sets.every(r => +r.rep >= target) && best.kg > 0) {
      const lower = roundKg(best.kg * 0.9);
      return {kg: String(lower), rep: String(target), hint: `ไม่ครบ ${target} ครั้ง 2 ครั้งติด ลดเหลือ ${lower} กก. (−10%) แล้วไต่ขึ้นใหม่`};
    }
    return hit
      ? {kg: String(roundKg(best.kg + step)), rep: String(target), hint: `ครั้งก่อนทำครบทุกเซ็ตที่ ${best.kg} กก. วันนี้ลองเพิ่มเป็น ${roundKg(best.kg + step)} กก.`}
      : {kg: String(best.kg), rep: String(target), hint: `ครั้งก่อนยังไม่ครบ ${target} ครั้งทุกเซ็ต ใช้ ${best.kg} กก. เท่าเดิมก่อน`};
  }
  return hit
    ? {kg: '0', rep: String(best.rep + 1), hint: `ครั้งก่อนทำได้ ${best.rep} ครั้ง วันนี้ลองเพิ่มอีก 1 ครั้ง`}
    : {kg: '0', rep: String(target), hint: ''};
}

function prepareStrengthStep(step) {
  if (state.mode !== 'strength' || !step.sets.length) return step;
  const {kg, rep, hint} = suggestedSet(step.move);
  step.hint = hint;
  step.sets.forEach(row => { row.kg = kg; row.rep = rep; });
  return step;
}

// Called when a set is confirmed. Compares it with every earlier logged set of the same exercise.
function checkRecord(step, setIndex) {
  if (state.mode !== 'strength') return;
  const history = strengthHistory(step.move.name);
  if (!history.length) return;
  const row = step.sets[setIndex];
  const earlier = [...history.flatMap(h => h.sets), ...step.sets.filter((r, i) => r.done && r.type !== 'warm' && i !== setIndex)];
  const best = bestOf(earlier), kg = +row.kg, rep = +row.rep;
  let text = '';
  if (kg > 0 && kg > best.kg) text = `น้ำหนักสูงสุดใหม่ ${kg} กก.`;
  else if (kg > 0 && estimatedMax(kg, rep) > best.e1rm + 0.01) text = `1RM โดยประมาณใหม่ ${roundKg(estimatedMax(kg, rep))} กก.`;
  else if (kg === 0 && best.kg === 0 && rep > best.rep) text = `ทำได้มากที่สุดใหม่ ${rep} ครั้ง`;
  if (!text) return;
  training.prs = (training.prs || []).filter(p => p.name !== step.move.name);
  training.prs.push({name: step.move.name, text});
  training.flash = `${step.move.name} · ${text}`;
}

function prFlash() {
  const text = training?.flash;
  if (!text) return '';
  training.flash = '';
  return `<p class="pr-flash" role="status">${icon('trophy')}<span><b>สถิติใหม่ ·</b> ${esc(text)}</span></p>`;
}

function shiftRest(seconds) {
  clockEnd = Math.max(Date.now() + 1000, clockEnd + seconds * 1000);
  const clock = document.querySelector('#clock');
  if (clock) clock.textContent = clockText(Math.ceil((clockEnd - Date.now()) / 1000));
}

function restEnded() {
  try { navigator.vibrate?.([200, 100, 200]); } catch {}
  try {
    audioContext ??= new AudioContext();
    const tone = audioContext.createOscillator(), gain = audioContext.createGain();
    tone.frequency.value = 880; tone.connect(gain).connect(audioContext.destination);
    gain.gain.value = .06; tone.start(); tone.stop(audioContext.currentTime + .25);
  } catch {}
  show('lesson', false);
}

function nextSetText() {
  const s = training.steps[training.index], row = s.sets[training.set];
  if (!training.restBetweenSets || !row) return '';
  const load = +row.kg > 0 ? `${Number(row.kg)} กก. × ` : '';
  return `<div class="rest-next"><small>ถัดไป · เซ็ต ${training.set + 1}/${s.sets.length}</small><strong>${esc(s.move.name)}</strong><span>${load}${Number(row.rep) || s.move.dose.reps} ครั้ง</span></div>`;
}

function strengthRecords() {
  const names = [...new Set(state.sessions.filter(s => s.mode === 'strength').flatMap(s => (s.exercises || []).filter(e => e.sets?.length).map(e => e.name)))];
  if (!names.length) return screen('สถิติส่วนตัว', '<section class="panel"><p class="caption">ยังไม่มีเซ็ตที่บันทึก</p></section>');
  const rows = names.map(name => {
    const history = strengthHistory(name), best = bestOf(history.flatMap(h => h.sets));
    const main = best.kg > 0 ? `${best.kg} กก.` : `${best.rep} ครั้ง`;
    const extra = best.kg > 0 ? `1RM ประมาณ ${roundKg(best.e1rm)} กก. · ` : '';
    return `<li><span><strong>${esc(name)}</strong><small>${extra}ฝึกแล้ว ${history.length} ครั้ง · ล่าสุด ${dateFormat.format(history[0].date)}</small></span><b class="record-value">${main}</b></li>`;
  });
  return screen('สถิติส่วนตัว', `<section class="panel"><p class="caption">1RM = น้ำหนักที่ยกได้ 1 ครั้ง (ประมาณ)</p><ol class="records-list">${rows.join('')}</ol></section>`);
}

function strengthSummary(session) {
  const sets = (session.exercises || []).flatMap(e => e.sets || []);
  const reps = sets.reduce((sum, r) => sum + r.rep, 0);
  const previous = state.sessions.find(s => s !== session && s.mode === 'strength' && s.option === session.option && s.date < session.date);
  let compare = '';
  if (previous && volume(previous) > 0) {
    const change = Math.round((volume(session) - volume(previous)) / volume(previous) * 100);
    compare = `<p class="caption">เทียบกับครั้งก่อน (${dateFormat.format(previous.date)}): น้ำหนักรวม ${change >= 0 ? '+' : ''}${change}%</p>`;
  }
  const prs = session.prs || [];
  return `<section class="panel strength-summary"><h2>ผลการยกครั้งนี้</h2>
    <div class="stats"><div class="stat"><strong>${volume(session).toLocaleString('th-TH')}</strong><span>กก. รวมที่ยก</span></div>
    <div class="stat"><strong>${sets.length}</strong><span>เซ็ต</span></div><div class="stat"><strong>${reps}</strong><span>ครั้ง</span></div></div>
    ${compare}
    ${prs.length ? `<h3>สถิติใหม่ ${prs.length} รายการ</h3><ul class="pr-list">${prs.map(p => `<li>${icon('trophy')}${esc(p.name)} · ${esc(p.text)}</li>`).join('')}</ul>` : '<p class="caption">ครั้งนี้ยังไม่มีสถิติใหม่</p>'}
    ${nextTargets(session)}
    ${button('ดูสถิติส่วนตัวทุกท่า', 'data-act="records"', 'soft', 'arrow')}</section>`;
}

// Targets for the next session, worked out from the session just saved.
function nextTargets(session) {
  const byName = Object.fromEntries(Object.values(moves).map(m => [m.name, m]));
  const items = (session.exercises || []).filter(e => e.sets?.length && byName[e.name]?.dose?.sets).map(e => {
    const move = byName[e.name], next = suggestedSet(move);
    const load = +next.kg > 0 ? `${next.kg} กก. × ` : '';
    return `<li><span>${esc(e.name)}</span><b>${load}${next.rep} ครั้ง</b></li>`;
  });
  return items.length ? `<h3>เป้าหมายครั้งหน้า</h3><ul class="next-targets">${items.join('')}</ul>` : '';
}
