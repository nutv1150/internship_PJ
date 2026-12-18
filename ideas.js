'use strict';
// ไอเดียจากแอปอื่น: เสียงโค้ชวิ่ง (Nike Run Club), ปรับแผนวิ่งเมื่อหยุดไป (Runna),
// การ์ดเวิร์กเอาต์ถัดไป (Fitbod), คะแนนเช็คฟอร์ม (HomeCourt), มุมมือใหม่ (Les Mills+)

/* ---------- เสียงโค้ชภาษาไทย ---------- */
const VOICE_KEY = 'dabbleduck-voice';
function voiceOn() { try { return localStorage.getItem(VOICE_KEY) !== 'off'; } catch { return true; } }
function coachSay(text) {
  if (!voiceOn() || !('speechSynthesis' in window) || !text) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'th-TH';
    const th = speechSynthesis.getVoices().find(v => (v.lang || '').toLowerCase().startsWith('th'));
    if (th) u.voice = th;
    speechSynthesis.speak(u);
  } catch {}
}
function cueSpeech(label) { return String(label).replace(/(\d+)\/(\d+)/, '$1 จาก $2').replace(' · ', ' '); }
function voiceLabel(on) { return on ? 'เสียงโค้ช: เปิด' : 'เสียงโค้ช: ปิด'; }
function voiceToggle() {
  if (!('speechSynthesis' in window)) return '';
  const on = voiceOn();
  return `<button type="button" class="button button-link voice-toggle" data-voice aria-pressed="${on}">${voiceLabel(on)}</button>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-voice]');
  if (!b) return;
  const on = !voiceOn();
  try { localStorage.setItem(VOICE_KEY, on ? 'on' : 'off'); } catch {}
  b.setAttribute('aria-pressed', String(on));
  b.textContent = voiceLabel(on);
  if (on) coachSay('เปิดเสียงโค้ชแล้ว'); else try { speechSynthesis.cancel(); } catch {}
});

/* ---------- แผนวิ่ง: หยุดไปนานแล้วปรับแผนให้เอง ---------- */
function runGapAdjust(plan) {
  const last = plan.lastDate || plan.start;
  if (!last || !plan.done || plan.gapSeen === last) return false;
  const days = Math.floor((Date.now() - last) / dayMs);
  if (days < 7) return false;
  const week = Math.floor(plan.done / plan.perWeek), back = days >= 14 ? 1 : 0, to = Math.max(0, week - back);
  plan.done = to * plan.perWeek;
  plan.gapSeen = last;
  plan.gapNote = `หยุดวิ่งไป ${days} วัน แอปจึง${back ? 'ถอยกลับไป 1 สัปดาห์' : 'ให้เริ่มสัปดาห์นี้ใหม่'} · ตอนนี้อยู่สัปดาห์ที่ ${to + 1}`;
  saveFlow();
  return true;
}
function runGapNotice(plan) { return plan?.gapNote ? `<p class="notice">${icon('alert')}<span>${esc(plan.gapNote)}</span></p>` : ''; }

/* ---------- หลังจบเวท: บอกเวิร์กเอาต์ครั้งหน้า + ปุ่มเริ่ม ---------- */
function nextWorkoutCard(session) {
  if (session.mode !== 'strength' || !person.flow?.strength || session.example) return '';
  const option = splitOption[strengthToday()];
  const name = programs.strength.options[option]?.name;
  if (!name) return '';
  let minutes = 0;
  try { minutes = Math.round(planSeconds(routineFor('strength', option)) / 60); } catch {}
  return `<section class="panel flow-card next-card"><span class="eyebrow">ครั้งหน้า</span>
    <strong>${esc(name)}${minutes ? ` · ราว ${minutes} นาที` : ''}</strong>
    <p class="caption">${esc(strengthPath())} · เป้าหมายน้ำหนักแต่ละท่าอยู่ในการ์ดผลการยก</p>
    <div class="button-row">${button('เริ่มเวิร์กเอาต์ถัดไป', 'data-hero="strength"', 'accent', 'play')}</div></section>`;
}

/* ---------- เช็คฟอร์ม: คะแนนและสถิติผ่านฟอร์ม ---------- */
const FC_PASS_KEY = 'dabbleduck-formpass';
function fcPasses() { try { return JSON.parse(localStorage.getItem(FC_PASS_KEY) || '{}'); } catch { return {}; } }
function fcPassBadge(id) { const n = fcPasses()[id] || 0; return n ? `<em class="fc-pass">ผ่าน ${n}</em>` : ''; }
function fcScoreText(done, total, passes) {
  if (!total) return '';
  if (done < total) return `ผ่าน ${done}/${total} ข้อ`;
  return `ฟอร์มผ่านครบทุกข้อ · ผ่านท่านี้แล้ว ${passes} ครั้ง`;
}
document.addEventListener('change', e => {
  if (!e.target.matches?.('.fc [data-fc-tick]') || typeof fc === 'undefined' || !fc) return;
  const boxes = [...document.querySelectorAll('.fc [data-fc-tick]')];
  const done = boxes.filter(b => b.checked).length, out = document.querySelector('.fc-score');
  let passes = fcPasses()[fc.move.id] || 0;
  if (done === boxes.length && !fc.passed) {
    fc.passed = true; passes++;
    try { localStorage.setItem(FC_PASS_KEY, JSON.stringify({ ...fcPasses(), [fc.move.id]: passes })); } catch {}
    coachSay('ฟอร์มผ่านครบทุกข้อ');
  }
  if (out) { out.textContent = fcScoreText(done, boxes.length, passes); out.classList.toggle('all', done === boxes.length); out.style.setProperty('--p', done / boxes.length); }
});

/* ---------- มุมมือใหม่ (แสดงจนกว่าจะฝึกครบ 3 ครั้ง) ---------- */
const beginnerTips = [
  ['เริ่ม 2–3 วันต่อสัปดาห์', 'เว้นวันพักระหว่างวันเวท ให้กล้ามเนื้อได้ฟื้นตัว'],
  ['เลือกน้ำหนักที่ยังเหลือแรง', 'ทำครบจำนวนครั้งแล้วยังยกต่อได้อีก 2–3 ครั้ง ถือว่าพอดี'],
  ['คาร์ดิโอและเต้นแบบยังพูดได้', 'ถ้ายังพูดเป็นประโยคได้ คือความหนักที่เหมาะกับช่วงแรก'],
  ['วอร์มอัปก่อน ยืดหลังฝึก', 'อย่างละ 5 นาที แอปใส่ไว้ให้ทุกครั้งแล้ว อย่าข้าม'],
  ['ปวดเมื่อยกับเจ็บไม่เหมือนกัน', 'เมื่อย 1–2 วันเป็นเรื่องปกติ แต่เจ็บแปลบหรือเจ็บข้อต่อ ให้หยุดท่านั้น'],
  ['นอนและดื่มน้ำให้พอ', 'ช่วยให้ร่างกายฟื้นตัวและเห็นผลเร็วกว่าการฝึกเพิ่ม'],
];
function beginnerCorner() {
  const real = state.sessions.filter(s => !s.example).length;
  if (real >= 3) return '';
  return `<details class="panel beginner-corner"${real ? '' : ' open'}><summary><span>มือใหม่เริ่มตรงนี้</span><small>${beginnerTips.length} เรื่องสั้นๆ ก่อนฝึก</small></summary>
    <ol>${beginnerTips.map(([t, d]) => `<li><strong>${t}</strong><span>${d}</span></li>`).join('')}</ol></details>`;
}
