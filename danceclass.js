'use strict';
// คลาสเต้นเต็ม 30 นาที: ฝังเครื่องเล่น YouTube ทางการ (ไม่ดาวน์โหลดคลิป) พร้อมเครดิตช่องและป้ายบอกช่วงเวลา
// ช่วงเวลาเป็นค่าประมาณตามโครงคลาส: วอร์ม 0–4 · สอนจังหวะ 4–7 · เต้นหลัก 7–26:30 · คูลดาวน์ 26:30–จบ
const danceClass = {
  id: 'yBrt9jM9-KU',
  title: '30-Minute Low Impact Dance Workout',
  channel: 'Paul Eugene',
  channelUrl: 'https://www.youtube.com/@PaulEugene',
  length: 1891,
  segments: [
    { from: 0, name: 'วอร์มอัป', detail: 'เดินอยู่กับที่ ก้าวแตะ', icon: 'flame' },
    { from: 240, name: 'สอนจังหวะ', detail: 'ท่าพื้นฐานช้า ๆ พร้อมนับ', icon: 'music' },
    { from: 420, name: 'เต้นหลัก', detail: 'ชุดท่าค่อย ๆ เร็วขึ้น · แรงกระแทกต่ำ', icon: 'bolt' },
    { from: 1590, name: 'คูลดาวน์', detail: 'ลดจังหวะ หายใจ ยืดเหยียด', icon: 'wave' },
  ],
};
let danceClassTime = 0;
function danceClassMin(sec) { return Math.floor(sec / 60) + ':' + String(Math.floor(sec % 60)).padStart(2, '0'); }
function danceClassSegIndex(t) { let k = 0; danceClass.segments.forEach((s, i) => { if (t >= s.from) k = i; }); return k; }
function danceClassBar(cur = -1) {
  return `<div class="dc-bar">${danceClass.segments.map((s, i) => {
    const end = danceClass.segments[i + 1]?.from ?? danceClass.length;
    return `<button type="button" class="dc-seg dc-seg-${i}${i === cur ? ' on' : ''}" data-dance-seek="${s.from}" aria-label="${s.name} ${danceClassMin(s.from)}">${icon(s.icon)}<small>${Math.round((end - s.from) / 60)}′</small></button>`;
  }).join('')}</div>`;
}
function danceClassNow(k) {
  const s = danceClass.segments[k], end = danceClass.segments[k + 1]?.from ?? danceClass.length;
  return `${icon(s.icon)}<strong>${s.name}</strong><small>${danceClassMin(s.from)}–${danceClassMin(end)}</small>`;
}
function danceClassCard() {
  return `<section class="flow-card dance-class-card"><div class="flow-card-head"><span class="eyebrow">คลาสเต็ม</span><small class="dc-src">${icon('play')}${esc(danceClass.channel)}</small></div>
    <button type="button" class="button button-accent" data-dance-class>${icon('play')} 30 นาที</button></section>`;
}
function danceClassPage() {
  const lim = typeof danceLimitKeys === 'function' ? danceLimitKeys() : [];
  const cur = danceClassSegIndex(danceClassTime);
  return `<div class="page dance-class-page">${heading('คลาสเต้น 30 นาที', '', '', 'setup')}
    <section class="panel stack">
      <div class="dance-class-video" id="dc-stage"><button type="button" class="dc-poster" data-dance-play aria-label="เล่นคลาส" style="background-image:url('https://i.ytimg.com/vi/${danceClass.id}/hqdefault.jpg')"><span>${icon('play')}</span></button></div>
      <p class="dance-class-credit">${icon('play')}<a href="https://www.youtube.com/watch?v=${danceClass.id}" target="_blank" rel="noopener">${esc(danceClass.title)}</a> · <a href="${danceClass.channelUrl}" target="_blank" rel="noopener">${esc(danceClass.channel)}</a></p>
      <div class="dc-now" id="dc-now">${danceClassNow(cur)}</div>
      ${danceClassBar(cur)}
      ${typeof danceRules === 'function' ? danceRules(lim, true) : ''}
    </section>
    <div class="start-dock dc-finish"><button type="button" class="button button-accent wide" data-dance-finish>${icon('check')} เต้นเสร็จ · บันทึกผล</button></div></div>`;
}
// สร้างเครื่องเล่นตอนกดเล่น (แบบเดียวกับคลิปท่าในแอป) ให้ iframe โหลดหลังกรอบมีขนาดจริงแล้ว
function danceClassEmbed(start = 0) {
  if (training && !training.started) { training.started = true; training.startedAt = Date.now(); }
  const stage = document.getElementById('dc-stage'); if (!stage) return;
  const origin = location.origin && location.origin !== 'null' ? '&origin=' + encodeURIComponent(location.origin) : '';
  const frame = document.createElement('iframe');
  frame.id = 'dance-class-frame'; frame.title = danceClass.title;
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; frame.allowFullscreen = true; frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.src = `https://www.youtube-nocookie.com/embed/${danceClass.id}?enablejsapi=1&autoplay=1&rel=0&playsinline=1&start=${Math.floor(start)}${origin}`;
  // ใส่ขนาดจริงเป็น attribute และกระตุ้นให้เครื่องเล่นคำนวณขนาดใหม่หลังโหลด (โหมดมือถือบางแบบวัดขนาดผิดตอนเริ่ม)
  const box = stage.getBoundingClientRect();
  frame.width = Math.round(box.width) || 640; frame.height = Math.round(box.height) || 360;
  const nudge = () => { frame.style.width = 'calc(100% - 1px)'; requestAnimationFrame(() => setTimeout(() => { frame.style.width = ''; }, 60)); };
  frame.addEventListener('load', () => {
    frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'dance-class' }), '*');
    [300, 1200, 3000].forEach(ms => setTimeout(nudge, ms));
  });
  stage.replaceChildren(frame);
}
function danceClassSend(func, args = []) {
  const f = document.getElementById('dance-class-frame');
  f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
}
function danceClassMark() {
  const k = danceClassSegIndex(danceClassTime);
  document.querySelectorAll('.dc-bar .dc-seg').forEach((b, i) => b.classList.toggle('on', i === k));
  const now = document.getElementById('dc-now'); if (now && now.dataset.k !== String(k)) { now.dataset.k = k; now.innerHTML = danceClassNow(k); }
}
// ใช้ระบบบันทึกผลเดิมของแอป: สร้างรอบฝึก 1 ท่า (ทั้งคลาส) แล้วไปหน้าก่อนบันทึกผล
let danceClassMax = 0;
function danceClassTraining() {
  danceClassMax = 0;
  training = { index: 0, set: 0, started: false, partial: false, cycle: 1, actual: {}, speed: 1, prs: [], flash: '',
    steps: [{ move: { id: 'danceClass30', name: 'คลาสเต้น 30 นาที · ' + danceClass.channel, dose: {}, muscles: 'ทั้งตัว' }, phase: 1, seconds: danceClass.length, left: danceClass.length, done: false, sets: [] }],
    flowResult: { flow: 'danceClass', video: danceClass.id } };
  draftFeedback = { fatigue: '', pain: '', minutes: '' };
}
function danceClassFinish() {
  if (!training?.flowResult || training.flowResult.flow !== 'danceClass') danceClassTraining();
  if (!training.started) { training.started = true; training.startedAt = Date.now() - 60000; }
  training.steps[0].done = true;
  // ถ้ารู้เวลาที่เล่นจริงและยังไม่ถึง 80% ของคลาส ให้นับเป็นฝึกบางส่วน
  const partial = danceClassMax > 0 && danceClassMax < danceClass.length * 0.8;
  if (danceClassMax > 0) draftFeedback.minutes = String(Math.max(1, Math.round(danceClassMax / 60)));
  showFeedback(partial);
}
if (typeof flowPages !== 'undefined') flowPages.danceClass = danceClassPage;
document.addEventListener('click', e => {
  const open = e.target.closest('[data-dance-class]');
  if (open) { e.preventDefault(); danceClassTime = 0; danceClassTraining(); show('danceClass'); return; }
  if (e.target.closest('[data-dance-finish]') && state.page === 'danceClass') { danceClassFinish(); return; }
  if (e.target.closest('[data-dance-play]') && state.page === 'danceClass') { danceClassEmbed(danceClassTime); return; }
  const seek = e.target.closest('[data-dance-seek]');
  if (seek && state.page === 'danceClass') { danceClassTime = +seek.dataset.danceSeek; if (document.getElementById('dance-class-frame')) { danceClassSend('seekTo', [danceClassTime, true]); danceClassSend('playVideo'); } else danceClassEmbed(danceClassTime); danceClassMark(); }
});
// ฟังเวลาปัจจุบันจากเครื่องเล่น เพื่อไฮไลต์ช่วงที่กำลังเล่น
window.addEventListener('message', e => {
  if (!/youtube(-nocookie)?\.com$/.test(new URL(e.origin || 'http://x').hostname)) return;
  let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
  const t = d?.info?.currentTime;
  if (typeof t === 'number' && state.page === 'danceClass') { danceClassTime = t; danceClassMax = Math.max(danceClassMax, t); danceClassMark(); }
});
