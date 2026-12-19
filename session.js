'use strict';
// Weight-training session: every exercise on one scrolling page, set rows with a tick, and a floating rest bar.

let sessionTick = null;
const RIR_HELP = 'RIR = ยังเหลือแรงทำต่อได้อีกกี่ครั้ง';

function workIndex(s, j) { return s.sets.slice(0, j).filter(r => r.type !== 'warm').length; }
function workRows(s) { return s.sets.filter(r => r.type !== 'warm'); }
function sessionCounts() {
  const rows = training.steps.filter(s => s.phase === 1).flatMap(s => workRows(s));
  const done = rows.filter(r => r.done);
  return {total: rows.length, done: done.length, volume: done.reduce((v, r) => v + (+r.kg || 0) * (+r.rep || 0), 0)};
}

function moveMedia(m, i) {
  if (training.video?.[i] && m.video) return moveClip(m);
  const frames = (m.frames || []).filter(f => f.src);
  if (frames.length >= 2) return `<div class="ex-visual ex-anim" role="img" aria-label="ภาพแนะนำท่า ${esc(m.name)}: ${esc(frames[0].label)} แล้ว ${esc(frames[1].label)}">
    <img src="${frames[0].src}" alt="" loading="lazy"><img src="${frames[1].src}" alt="" loading="lazy">
    <span class="ex-anim-label"><i>1 · ${esc(frames[0].label)}</i><i>2 · ${esc(frames[1].label)}</i></span></div>`;
  if (m.video) return `<video class="ex-visual" src="${m.video}" autoplay muted loop playsinline preload="metadata" aria-label="วิดีโอสาธิต ${esc(m.name)}"></video>`;
  const yt = typeof demonstrationVideos !== 'undefined' && demonstrationVideos[m.id];
  if (yt) return `<img class="ex-visual" src="https://i.ytimg.com/vi/${yt.id}/hqdefault.jpg" alt="ภาพแนะนำท่า ${esc(m.name)}" loading="lazy">`;
  return `<div class="ex-visual ex-empty">${icon('dumbbell')}<span>${esc(m.instructions?.[0] || m.name)}</span></div>`;
}

function swapChoices(s) {
  const group = Object.entries(strengthGroups).find(([name, ids]) => !name.startsWith('วอร์ม') && !name.startsWith('คูล') && ids.includes(s.move.id));
  const pool = [...new Set([...(group?.[1] || []), ...(strengthGroups['ท่าทางเลือก'] || [])])];
  const used = new Set(training.steps.map(x => x.move.id));
  const equipment = typeof strengthEquipment === 'function' ? strengthEquipment() : person.equipment || [];
  const available = id => moves[id] && moves[id].dose?.sets && moves[id].equipment.every(e => equipment.includes(e));
  const basic = pool.filter(id => available(id) && !used.has(id));
  // ท่าในแพ็ก: กลุ่มตามกล้ามเนื้อย่อย (อกบน/กลาง/ล่าง ฯลฯ) ท่าเดิมของแอปอยู่กลุ่มสุดท้าย
  const groups = typeof regionSwapGroups === 'function' ? regionSwapGroups(s.move, available, used) : [];
  return groups.length ? [...groups, ...(basic.length && !s.move.pack ? [['ท่าพื้นฐานในแอป', basic]] : [])] : basic.length ? [['', basic]] : [];
}

function swapSelect(i, swaps, attr = 'data-swap') {
  return `<label class="swap"><span class="sr-only">เปลี่ยนท่า</span><select ${attr}="${i}"><option value="">เปลี่ยนท่า…</option>${swaps.map(([label, ids]) => { const o = ids.map(id => `<option value="${id}">${esc(moves[id].name)}</option>`).join(''); return label ? `<optgroup label="${esc(label)}">${o}</optgroup>` : o; }).join('')}</select></label>`;
}

// การปรับท่าของผู้ใช้ (เปลี่ยนท่า เซ็ต ครั้ง) จำไว้ต่อวันฝึกและระดับ แล้วใช้ทุกครั้งที่แอปจัดวันนั้นใหม่
// เก็บโดยอ้างท่าที่แอปจัดให้เดิม (origin) เช่น {"p_Barbell_Chest_Barbell_Bench_Press": {id: "p_Dumbbell_...", dose: {sets: 4, reps: 10}}}
function strengthEditKey() { return (programs.strength.options[state.option]?.split || 'full') + ':' + state.strengthLevel; }
function strengthEdits() { person.strengthEdits ||= {}; return person.strengthEdits[strengthEditKey()] ||= {}; }
function editedStep(id, phase, dose) {
  const step = strengthStep(id, phase, state.strengthLevel);
  if (dose && step.move.dose.sets) { step.move = {...step.move, dose: {...step.move.dose, ...dose}}; step.seconds = setSeconds(step.move.dose); }
  return step;
}
function applyStrengthEdits(steps) {
  const edits = person.strengthEdits?.[strengthEditKey()];
  if (!edits) return steps;
  return steps.map(s => {
    const e = edits[s.move.id];
    if (s.phase !== 1 || !e || !moves[e.id] || (e.id !== s.move.id && steps.some(x => x.move.id === e.id))) return s;
    return {...editedStep(e.id, 1, e.dose), origin: s.move.id, focus: s.focus, edited: true};
  });
}
function strengthRows(move) { return Array.from({length: move.dose.sets || 0}, () => ({kg: usesLoad(move) ? '' : '0', rep: '', rir: '', type: 'work', done: false})); }
function replaceStep(i, id, dose) {
  const old = training.steps[i], origin = old.origin || old.move.id;
  const step = editedStep(id, old.phase, dose);
  training.steps[i] = prepareStrengthStep({...step, origin, focus: old.focus, edited: !(id === origin && !dose), left: step.seconds, done: false, sets: strengthRows(step.move)});
  if (training.video) delete training.video[i];
  if (state.mode === 'strength' && old.phase === 1) {
    const edits = strengthEdits();
    if (id === origin && !dose) delete edits[origin]; else edits[origin] = dose ? {id, dose} : {id};
    try { savePerson(); } catch {}
  }
}

// หน้าดูโปรแกรมก่อนเริ่ม: เปลี่ยนท่าและปรับเซ็ต/ครั้งของท่าฝึกหลัก
function previewEditable(s) { return state.mode === 'strength' && s.phase === 1 && !!s.move.dose?.sets && !training.started; }
function previewEdit(s, i) {
  const swaps = swapChoices(s), origin = s.origin || s.move.id;
  if (!swaps.length && !s.edited) return '';
  // ปุ่มไอคอนเล็กข้างท่า: select โปร่งใสวางทับไอคอน กดแล้วเปิดรายการท่าของเครื่องทันที
  const reset = s.edited && moves[origin] ? `<optgroup label="ท่าที่แอปจัด"><option value="${origin}">${esc(moves[origin].name)}</option></optgroup>` : '';
  return `<label class="step-swap" title="เปลี่ยนท่า">${icon('swap')}<span class="sr-only">เปลี่ยนท่า ${esc(s.move.name)}</span>
    <select data-pswap="${i}"><option value="">เปลี่ยนท่า…</option>${reset}${swapSelect(i, swaps).replace(/^.*?<option value="">เปลี่ยนท่า…<\/option>/s, '').replace(/<\/select><\/label>$/, '')}</select></label>`;
}
function rerenderPreview(focusSelector) {
  if (state.page !== 'preview') return;
  const y = window.scrollY;
  main.innerHTML = preview();
  window.scrollTo(0, y);
  if (focusSelector) main.querySelector(focusSelector)?.focus({preventScroll: true});
}

function setRow(s, i, row, j) {
  const warm = row.type === 'warm', n = workIndex(s, j);
  const last = warm ? null : lastSets(s.move.name)[n];
  const field = (key, label, attrs) => `<td><input aria-label="${label} ${warm ? 'วอร์มอัป' : 'เซ็ต ' + (n + 1)}" type="number" inputmode="decimal" data-sx="${i}" data-row="${j}" data-key="${key}" value="${esc(row[key] ?? '')}" placeholder="${key === 'rir' ? '–' : key === 'rep' ? s.move.dose.reps : '0'}" ${attrs}></td>`;
  return `<tr class="${row.done ? 'done' : ''}${warm ? ' warm' : ''}">
    <th scope="row"><span class="set-badge">${warm ? 'W' : n + 1}</span></th>
    <td class="prev">${last ? `${Number(last.kg)}×${Number(last.rep)}` : '—'}</td>
    ${field('kg', 'น้ำหนัก กก.', 'min="0" max="1000" step="0.5"')}
    ${field('rep', 'จำนวนครั้ง', 'min="1" max="200" step="1"')}
    ${field('rir', 'RIR', 'min="0" max="10" step="1"')}
    <td><button type="button" class="tick" data-tick="${i}" data-row="${j}" aria-pressed="${row.done}" aria-label="${row.done ? 'ยกเลิก' : 'ทำเสร็จ'} ${warm ? 'เซ็ตวอร์มอัป' : 'เซ็ต ' + (n + 1)}">${icon('check')}</button></td>
    <td>${s.sets.length > 1 ? `<button type="button" class="row-remove" data-remove-row="${i}" data-row="${j}" aria-label="ลบแถวนี้">×</button>` : ''}</td></tr>`;
}

function exerciseCard(s, i, number) {
  const m = s.move, d = m.dose, swaps = swapChoices(s);
  const finished = workRows(s).every(r => r.done);
  return `<article class="ex-card${finished ? ' finished' : ''}" id="ex-${i}">
    <div class="ex-media${training.video?.[i] && m.video ? ' has-reel' : ''}">${moveMedia(m, i)}
      ${number ? `<span class="ex-number">ท่า ${String(number).padStart(2, '0')}</span>` : ''}
      ${!m.video && typeof demonstrationVideos !== 'undefined' && demonstrationVideos[m.id] ? `<a class="ex-video-toggle" href="https://www.youtube.com/watch?v=${demonstrationVideos[m.id].id}" target="_blank" rel="noopener">${icon('play')}<span>วิดีโอ</span></a>` : ''}
      ${m.video ? `<button type="button" class="ex-video-toggle" data-ex-video="${i}">${icon(training.video?.[i] ? 'layers' : 'play')}<span>${training.video?.[i] ? 'ภาพท่า' : 'คลิปสอน'}</span></button>` : ''}
      ${typeof formCheckButton === 'function' ? formCheckButton(m) : ''}
    </div>
    <div class="ex-body">
      <div class="ex-head"><div><span class="eyebrow">${esc(m.muscles || 'เวทเทรนนิ่ง')}</span><h2>${esc(m.name)}</h2></div>
        ${finished ? `<span class="ex-done">${icon('check')} ครบ</span>` : ''}</div>
      <p class="ex-target">${chip('list', `${d.sets} × ${d.reps} ครั้ง`)}${chip('clock', `พัก ${d.restSeconds} วิ`)}${m.equipment.length ? chip('dumbbell', esc(m.equipment.join(' · '))) : chip('dumbbell', 'น้ำหนักตัว')}</p>
      <ol class="ex-cues">${(m.instructions || []).slice(0, 3).map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <details class="ex-more"><summary>ข้อควรระวังและท่าง่ายกว่า</summary>
        ${m.breathing ? `<p><b>หายใจ</b> ${esc(m.breathing)}</p>` : ''}
        ${(m.mistakes || []).map(([wrong, fix]) => `<p><b>ผิด:</b> ${esc(wrong)} → ${esc(fix)}</p>`).join('')}
        ${m.caution ? `<p><b>ระวัง</b> ${esc(m.caution)}</p>` : ''}${m.easier ? `<p><b>ง่ายกว่า</b> ${esc(m.easier)}</p>` : ''}</details>
      ${s.hint ? `<p class="load-hint">${icon('bolt')}<span>${esc(s.hint)}</span></p>` : ''}
      <table class="log-table"><thead><tr><th>เซ็ต</th><th>ครั้งก่อน</th><th>กก.</th><th>ครั้ง</th><th title="${RIR_HELP}">RIR</th><th><span class="sr-only">เสร็จ</span>${icon('check')}</th><th><span class="sr-only">ลบ</span></th></tr></thead>
        <tbody>${s.sets.map((row, j) => setRow(s, i, row, j)).join('')}</tbody></table>
      <div class="ex-actions">
        <button type="button" class="button button-soft" data-add-row="${i}" data-type="work">+ เซ็ต</button>
        <button type="button" class="button button-soft" data-add-row="${i}" data-type="warm">+ วอร์มอัป</button>
        ${typeof coachSetButton === 'function' ? coachSetButton(i) : ''}
        ${swaps.length ? swapSelect(i, swaps) : ''}
      </div>
    </div></article>`;
}

function timedCard(s, i) {
  const running = training.rest?.timer === i;
  return `<article class="ex-mini${s.done ? ' finished' : ''}" id="ex-${i}">${stepThumb(s.move)}
    <div><strong>${esc(s.move.name)}</strong><span>${durationText(s.seconds)}${s.move.instructions?.[0] ? ' · ' + esc(s.move.instructions[0]) : ''}</span></div>
    <div class="ex-mini-actions">${s.done ? '' : `<button type="button" class="button button-soft" data-timed="${i}">${running ? 'กำลังจับเวลา' : icon('play') + ' จับเวลา'}</button>`}
    <button type="button" class="tick" data-step-done="${i}" aria-pressed="${s.done}" aria-label="${s.done ? 'ยกเลิก' : 'ทำแล้ว'} ${esc(s.move.name)}">${icon('check')}</button></div></article>`;
}

function restBar() {
  const r = training.rest;
  if (!r) return '';
  const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
  const pct = Math.min(100, Math.round((1 - left / r.total) * 100));
  return `<aside class="rest-bar" aria-label="${r.timer !== undefined ? 'ตัวจับเวลา' : 'เวลาพัก'}">
    <span class="rest-progress" aria-hidden="true"><i style="--p:${pct/100}"></i></span>
    <div class="rest-time"><small>${esc(r.label)}</small><b id="rest-clock">${clockText(left)}</b></div>
    ${r.next ? `<div class="rest-upnext">${stepThumb(r.next.move)}<span><small>ถัดไป</small><strong>${esc(r.next.move.name)}</strong><em>${esc(r.next.text)}</em></span></div>` : ''}
    <div class="rest-ctrl"><button type="button" data-rest-shift="-15" aria-label="ลด 15 วินาที">−15</button><button type="button" data-rest-shift="15" aria-label="เพิ่ม 15 วินาที">+15</button><button type="button" class="skip" data-rest-skip>ข้าม</button></div></aside>`;
}

// หน้าวอร์มอัปแยกจากหน้าท่าฝึก: แสดงก่อน แล้วไปหน้าท่าฝึกเมื่อกดเริ่มหรือข้าม
// วอร์มอัปแบบเล่นต่อเนื่องในจอเดียว: ภาพท่า + นับถอยหลัง แล้วไปท่าถัดไปเอง
let warmTimer = null;
function warmState(warm) {
  if (!training.warm) training.warm = {i: Math.max(0, warm.findIndex(([s]) => !s.done)), left: 0, playing: false};
  const w = training.warm;
  if (w.i >= warm.length) w.i = warm.length;
  if (w.i < warm.length && !w.left) w.left = Math.round(warm[w.i][0].left || warm[w.i][0].seconds || 30);
  return w;
}
function warmMedia(move) {
  if (move.video && move.video.endsWith('.mp4')) return `<video src="${move.video}" autoplay loop muted playsinline aria-hidden="true"></video>`;
  const frames = (move.frames || []).filter(f => f.src);
  if (frames.length) return `<div class="warm-frames n${Math.min(frames.length, 2)}">${frames.slice(0, 2).map(f => `<img src="${f.src}" alt="">`).join('')}</div>`;
  return stepThumb(move);
}
function warmPage(program, warm) {
  const w = warmState(warm), finished = w.i >= warm.length;
  const cur = finished ? null : warm[w.i][0], next = warm[w.i + 1]?.[0];
  const segs = warm.map(([s], k) => `<i class="${k < w.i || s.done && k !== w.i ? 'done' : k === w.i ? 'on' : ''}" style="--p:${k === w.i && cur ? 1 - w.left / Math.max(1, cur.left || cur.seconds || 30) : k < w.i ? 1 : 0}"></i>`).join('');
  const stage = finished
    ? `<div class="warm-stage warm-done">${icon('check')}<strong>วอร์มเสร็จแล้ว</strong></div>`
    : `<div class="warm-stage">${warmMedia(cur.move)}
        <div class="warm-overlay"><small>ท่า ${w.i + 1} จาก ${warm.length}</small>
          <b id="warm-clock">${clockText(w.left)}</b><strong>${esc(cur.move.name)}</strong>
          ${next ? `<small>ถัดไป · ${esc(next.move.name)}</small>` : '<small>ท่าสุดท้าย</small>'}</div></div>`;
  return `<div class="page session-page warm-page">${heading('วอร์มอัป', program.name, '', 'programs')}
    <div class="warm-segs" aria-hidden="true">${segs}</div>
    ${stage}
    ${finished ? '' : `<div class="warm-ctrl">
      <button type="button" class="warm-btn" data-warm-prev aria-label="ท่าก่อนหน้า" ${w.i ? '' : 'disabled'}>${icon('back')}</button>
      <button type="button" class="warm-btn warm-play" data-warm-play aria-label="${w.playing ? 'หยุด' : 'เล่น'}">${icon(w.playing ? 'pause' : 'play')}</button>
      <button type="button" class="warm-btn" data-warm-next aria-label="ท่าถัดไป">${icon('arrow')}</button></div>`}
    <div class="warm-actions">${button(state.mode === 'dance' ? (finished ? 'ไปเต้นจริง' : 'เริ่มเต้นจริง') : finished ? 'ไปท่าฝึก' : 'เริ่มท่าฝึก', 'data-to-work', 'accent', 'arrow')}${finished ? '' : `<button type="button" class="button button-link" data-skip-warm>ข้ามวอร์มอัป</button>`}</div></div>`;
}
function warmGo(i) {
  const warm = training.steps.map((s, k) => [s, k]).filter(([s]) => s.phase === 0);
  const w = training.warm;
  if (i > w.i) for (let k = w.i; k < Math.min(i, warm.length); k++) warm[k][0].done = true;
  w.i = Math.max(0, Math.min(warm.length, i)); w.left = 0;
  if (w.i >= warm.length) { w.playing = false; clearInterval(warmTimer); }
  rerenderSession();
}
function warmToggle() {
  const w = training.warm; w.playing = !w.playing;
  clearInterval(warmTimer);
  if (w.playing) warmTimer = setInterval(() => {
    if (state.page !== 'session' || training?.view !== 'warm' || !training.warm?.playing) { clearInterval(warmTimer); return; }
    const t = training.warm; t.left--;
    if (t.left <= 0) { warmGo(t.i + 1); return; }
    const c = document.getElementById('warm-clock'); if (c) c.textContent = clockText(t.left);
    const seg = document.querySelector('.warm-segs i.on'), cur = training.steps.filter(s => s.phase === 0)[t.i];
    if (seg && cur) seg.style.setProperty('--p', 1 - t.left / Math.max(1, cur.left || cur.seconds || 30));
  }, 1000);
  rerenderSession();
}

function sessionPage() {
  const program = programs[state.mode].options[state.option];
  const {total, done, volume} = sessionCounts();
  let number = 0;
  const card = ([s, i]) => s.sets.length ? exerciseCard(s, i, s.phase === 1 ? ++number : 0) : timedCard(s, i);
  const indexed = training.steps.map((s, i) => [s, i]);
  const warm = indexed.filter(([s]) => s.phase === 0), work = indexed.filter(([s]) => s.phase === 1), cool = indexed.filter(([s]) => s.phase === 2);
  const warmDone = warm.filter(([s]) => s.done).length, warmFinished = warm.length && warmDone === warm.length;
  if ((training.view === 'warm' || state.mode === 'dance') && warm.length) return warmPage(program, warm);
  const block = (cls, title, sym, list, extra = '', body = list.map(card).join('')) => list.length ? `<section class="session-block ${cls}" id="block-${cls}">
      <div class="block-head"><h2>${icon(sym)}${title}</h2>${extra}</div>${body}</section>` : '';
  const cards = (warm.length ? `<button type="button" class="block-reopen warm-back" data-reopen-warm>${icon('flame')}วอร์มอัป ${warmFinished ? (training.warmSkipped ? '· ข้ามแล้ว' : '· เสร็จแล้ว') : warmDone + '/' + warm.length}${icon('chevron')}</button>` : '')
    + block('work', 'ท่าฝึก', 'dumbbell', work, `<span class="block-meta">${work.length} ท่า</span>`)
    + block('cool', 'คูลดาวน์', 'wave', cool);
  const strip = training.steps.map((s, i) => s.phase === 0 ? '' : `<button type="button" class="strip-item${s.done ? ' done' : ''}" data-jump="${i}" aria-label="ไปที่ ${esc(s.move.name)}">${stepThumb(s.move)}${s.done ? `<span class="strip-check">${icon('check')}</span>` : ''}</button>`).join('');
  return `<div class="page session-page">${heading(program.name, 'กำลังฝึก · ' + strengthLevels[state.strengthLevel], '', 'programs')}
    <section class="session-top">
      <div class="session-stats"><div><b id="session-elapsed">0:00</b><small>เวลา</small></div><div><b>${done}/${total}</b><small>เซ็ต</small></div><div><b>${volume.toLocaleString('th-TH')}</b><small>กก. รวม</small></div></div>
      <span class="bar" aria-hidden="true"><i style="--p:${total ? done / total : 0}"></i></span>
      <nav class="session-strip" aria-label="ท่าในวันนี้">${strip}</nav>
    </section>
    <div class="session-list">${cards}</div>
    <p id="problem" role="alert"></p>
    <div class="session-finish">${act('จบการฝึก · บันทึกผล', 'finish-session')}${act('ออกจากการฝึก', 'leave', 'link')}</div>
    <div id="rest-slot">${restBar()}</div></div>`;
}

function rerenderSession(focusSelector) {
  if (state.page !== 'session') return;
  const y = window.scrollY;
  main.innerHTML = sessionPage();
  window.scrollTo(0, y);
  updateSessionClock();
  if (focusSelector) main.querySelector(focusSelector)?.focus({preventScroll: true});
}

function updateSessionClock() {
  const el = document.querySelector('#session-elapsed');
  if (el && training?.startedAt) {
    const sec = Math.floor((Date.now() - training.startedAt) / 1000);
    el.textContent = sec >= 3600 ? Math.floor(sec / 3600) + ':' + clockText(sec % 3600).padStart(5, '0') : clockText(sec);
  }
  const r = training?.rest;
  if (!r) return;
  const left = Math.max(0, Math.ceil((r.end - Date.now()) / 1000));
  const clock = document.querySelector('#rest-clock');
  if (clock) clock.textContent = clockText(left);
  const bar = document.querySelector('.rest-progress i');
  if (bar) bar.style.setProperty('--p', Math.min(1, 1 - left / r.total));
  if (!left) finishRest(true);
}

function startSessionTick() {
  clearInterval(sessionTick);
  updateSessionClock();
  sessionTick = setInterval(updateSessionClock, 250);
}

function sessionToast(text) {
  document.querySelectorAll('.pr-toast').forEach(old => old.remove());
  const node = document.createElement('div');
  node.className = 'pr-toast';
  node.setAttribute('role', 'status');
  node.innerHTML = `${icon('trophy')}<span><b>สถิติใหม่ ·</b> ${esc(text)}</span>`;
  document.body.append(node);
  setTimeout(() => node.remove(), 4000);
}

function finishRest(ended) {
  const r = training.rest;
  if (!r) return;
  training.rest = null;
  if (ended) {
    try { navigator.vibrate?.([200, 100, 200]); } catch {}
    try {
      audioContext ??= new AudioContext();
      const tone = audioContext.createOscillator(), gain = audioContext.createGain();
      tone.frequency.value = 880; tone.connect(gain).connect(audioContext.destination);
      gain.gain.value = .06; tone.start(); tone.stop(audioContext.currentTime + .25);
    } catch {}
  }
  if (r.timer !== undefined && ended) { training.steps[r.timer].done = true; rerenderSession(); return; }
  const slot = document.querySelector('#rest-slot');
  if (slot) slot.innerHTML = '';
}

// The next set still to do, starting from row j of exercise i.
function nextTarget(i, j) {
  for (let a = i; a < training.steps.length; a++) {
    const s = training.steps[a];
    const start = a === i ? j : 0;
    if (!s.sets.length) { if (a !== i && !s.done) return {move: s.move, text: durationText(s.seconds)}; continue; }
    for (let b = start; b < s.sets.length; b++) {
      const row = s.sets[b];
      if (row.done) continue;
      const load = +row.kg > 0 ? `${Number(row.kg)} กก. × ` : '';
      return {move: s.move, text: `${row.type === 'warm' ? 'วอร์มอัป' : 'เซ็ต ' + (workIndex(s, b) + 1) + '/' + workRows(s).length} · ${load}${Number(row.rep) || s.move.dose.reps} ครั้ง`};
    }
  }
  return null;
}

function startRest(seconds, label, extra = {}) {
  training.rest = {end: Date.now() + seconds * 1000, total: seconds, label, ...extra};
  const slot = document.querySelector('#rest-slot');
  if (slot) slot.innerHTML = restBar();
}

function tickSet(i, j) {
  const s = training.steps[i], row = s.sets[j];
  if (row.done) { row.done = false; s.done = false; rerenderSession(`[data-tick="${i}"][data-row="${j}"]`); return; }
  const kg = row.kg === '' ? (usesLoad(s.move) ? '' : '0') : row.kg;
  const rep = row.rep === '' ? '' : row.rep;
  if (kg === '' || !(+kg >= 0)) { problem('ใส่น้ำหนักของ ' + s.move.name + ' ก่อนติ๊ก (ใส่ 0 ถ้าไม่ใช้น้ำหนัก)'); main.querySelector(`[data-sx="${i}"][data-row="${j}"][data-key="kg"]`)?.focus(); return; }
  if (!(Number.isInteger(+rep) && +rep > 0)) { problem('ใส่จำนวนครั้งของ ' + s.move.name + ' อย่างน้อย 1 ครั้ง'); main.querySelector(`[data-sx="${i}"][data-row="${j}"][data-key="rep"]`)?.focus(); return; }
  row.kg = String(kg); row.rep = String(rep); row.done = true;
  if (row.type !== 'warm') checkRecord(s, j);
  if (workRows(s).every(r => r.done)) s.done = true;
  if (training.flash) { sessionToast(training.flash); training.flash = ''; }
  const next = nextTarget(i, j + 1);
  const seconds = row.type === 'warm' ? 30 : s.move.dose.restSeconds || 60;
  rerenderSession(`[data-tick="${i}"][data-row="${j}"]`);
  if (next) startRest(seconds, 'พัก', {next});
}

function addRow(i, type) {
  const s = training.steps[i];
  const template = [...s.sets].reverse().find(r => r.type === type) || s.sets.at(-1) || {kg: '', rep: String(s.move.dose.reps)};
  const row = {kg: template.kg, rep: type === 'warm' ? String(Math.max(5, s.move.dose.reps)) : template.rep, rir: '', type, done: false};
  if (type === 'warm') {
    row.kg = template.kg && +template.kg > 0 ? String(roundKg(+template.kg / 2)) : template.kg;
    s.sets.splice(s.sets.findIndex(r => r.type !== 'warm'), 0, row);
  } else s.sets.push(row);
  s.done = false;
  rerenderSession();
}

function removeRow(i, j) {
  const s = training.steps[i];
  if (s.sets.length <= 1) return;
  s.sets.splice(j, 1);
  s.done = workRows(s).length > 0 && workRows(s).every(r => r.done);
  rerenderSession();
}

function swapExercise(i, id) {
  replaceStep(i, id);
  rerenderSession();
}

function finishSession() {
  const any = training.steps.some(s => s.done || s.sets.some(r => r.done));
  if (!any) { problem('ติ๊กอย่างน้อยหนึ่งเซ็ตหรือหนึ่งท่าก่อนบันทึกผล'); return; }
  training.rest = null;
  training.partial = training.steps.some(s => !s.done && s.phase === 1);
  showFeedback(training.partial);
}

// เต้น: จบหน้าวอร์มอัปแล้วไปหน้าเต้นจริง (หน้าทีละท่า) ที่ท่าแรกหลังวอร์ม
function danceToWork() {
  if (state.mode !== 'dance') return false;
  clearInterval(warmTimer); if (training.warm) training.warm.playing = false;
  training.view = 'work'; training.set = 0;
  training.index = Math.max(0, training.steps.findIndex(s => s.phase !== 0));
  show('lesson', false); window.scrollTo(0, 0); return true;
}
function backToDanceWarm() {
  stopTimers(); training.view = 'warm';
  if (training.warm) { training.warm.playing = false; training.warm.left = 0; if (training.warmSkipped) training.warm.i = 0; }
  if (training.warmSkipped) { training.steps.forEach(s => { if (s.phase === 0) s.done = false; }); training.warmSkipped = false; }
  show('session', false); window.scrollTo(0, 0);
}

document.addEventListener('click', e => {
  if (state.page !== 'session' || !training) return;
  const b = e.target.closest('button');
  if (!b) return;
  const d = b.dataset;
  if (d.tick !== undefined) { tickSet(+d.tick, +d.row); return; }
  if ('skipWarm' in d) {
    clearInterval(warmTimer); if (training.warm) training.warm.playing = false;
    training.steps.forEach(s => { if (s.phase === 0) s.done = true; });
    training.warmSkipped = true;
    if (training.rest && training.steps[training.rest.timer]?.phase === 0) training.rest = null;
    if (danceToWork()) return;
    training.view = 'work'; rerenderSession(); window.scrollTo(0, 0); return;
  }
  if ('warmPlay' in d) { warmToggle(); return; }
  if ('warmNext' in d) { warmGo(training.warm.i + 1); return; }
  if ('warmPrev' in d) { warmGo(training.warm.i - 1); return; }
  if ('toWork' in d) { if (danceToWork()) return; clearInterval(warmTimer); if (training.warm) training.warm.playing = false; training.view = 'work'; if (training.rest && training.steps[training.rest.timer]?.phase === 0) training.rest = null; rerenderSession(); window.scrollTo(0, 0); return; }
  if ('reopenWarm' in d) { training.view = 'warm'; if (training.warm) { training.warm.playing = false; if (training.warmSkipped) { training.warm.i = 0; training.warm.left = 0; } } if (training.warmSkipped) { training.steps.forEach(s => { if (s.phase === 0) s.done = false; }); training.warmSkipped = false; } rerenderSession(); window.scrollTo(0, 0); return; }
  if (d.addRow !== undefined) { addRow(+d.addRow, d.type); return; }
  if (d.removeRow !== undefined) { removeRow(+d.removeRow, +d.row); return; }
  if (d.exVideo !== undefined) { training.video = {...training.video, [d.exVideo]: !training.video?.[d.exVideo]}; rerenderSession(); return; }
  if (d.jump !== undefined) { document.querySelector('#ex-' + d.jump)?.scrollIntoView({behavior: 'smooth', block: 'start'}); return; }
  if (d.restShift !== undefined && training.rest) { training.rest.end = Math.max(Date.now() + 1000, training.rest.end + d.restShift * 1000); training.rest.total = Math.max(training.rest.total, Math.ceil((training.rest.end - Date.now()) / 1000)); updateSessionClock(); return; }
  if ('restSkip' in d) { const r = training.rest; finishRest(false); if (r?.timer !== undefined) { training.steps[r.timer].done = true; rerenderSession(); } return; }
  if (d.timed !== undefined) { const i = +d.timed, s = training.steps[i]; startRest(s.seconds, phases[s.phase] + ' · ' + s.move.name, {timer: i, next: nextTarget(i + 1, 0)}); rerenderSession(); return; }
  if (d.stepDone !== undefined) { const s = training.steps[+d.stepDone]; s.done = !s.done; if (training.rest?.timer === +d.stepDone) training.rest = null; rerenderSession(`[data-step-done="${d.stepDone}"]`); return; }
  if (d.act === 'finish-session') { finishSession(); }
});

document.addEventListener('input', e => {
  const t = e.target;
  if (!t.hasAttribute('data-sx') || !training) return;
  training.steps[+t.dataset.sx].sets[+t.dataset.row][t.dataset.key] = t.value;
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.hasAttribute('data-swap') && t.value && training) swapExercise(+t.dataset.swap, t.value);
  if (t.hasAttribute('data-pswap') && t.value && training) { replaceStep(+t.dataset.pswap, t.value); rerenderPreview(`[data-pswap="${t.dataset.pswap}"]`); }
});

