'use strict';
// Camera form check: open the camera during a move and overlay guide lines (3x3 grid or one centre line).
// No pose detection: the user lines their own body up against the lines and ticks the move's checkpoints.

icons.camera = '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>';

const FC_KEY = 'dabbleduck-formcheck';
const fcGuides = {
  grid: {label: 'ตาราง 3×3', tip: 'ให้ทั้งตัวอยู่ในกรอบ ใช้เส้นแนวนอนเช็กว่าไหล่และสะโพกขนานกัน หันข้างเพื่อเช็กว่าหลังตรง'},
  center: {label: 'เส้นกลาง', tip: 'ยืนให้เส้นผ่านจมูก กลางอก และกึ่งกลางระหว่างเท้า ถ้าตัวเอียงออกจากเส้น แปลว่าลงน้ำหนักไม่เท่ากันสองข้าง'},
  off: {label: 'ไม่มีเส้น', tip: 'ดูท่าทางตัวเองแบบกระจก'},
};
let fc = null; // {move, stream, guide, mirror, facing, opener}

function fcPrefs() {
  try { return {guide: 'center', mirror: true, ...JSON.parse(localStorage.getItem(FC_KEY) || '{}')}; }
  catch { return {guide: 'center', mirror: true}; }
}
function fcSave() {
  try { localStorage.setItem(FC_KEY, JSON.stringify({guide: fc.guide, mirror: fc.mirror})); } catch {}
}

// Button shown next to the demo clip; `extra` adds a class for placement.
function formCheckButton(move, extra = '') {
  if (!move || move.reviewOnly) return '';
  return `<button type="button" class="fc-open${extra ? ' ' + extra : ''}" data-formcheck="${esc(move.id)}">${icon('camera')}<span>เช็คฟอร์ม</span>${typeof fcPassBadge === 'function' ? fcPassBadge(move.id) : ''}</button>`;
}

function fcGuideSvg(guide) {
  if (guide === 'grid') return `<svg class="fc-lines" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
    <path d="M100 0V300M200 0V300M0 100H300M0 200H300"/></svg>`;
  if (guide === 'center') return `<svg class="fc-lines fc-center" viewBox="0 0 300 300" preserveAspectRatio="none" aria-hidden="true">
    <path d="M150 0V300"/><path class="fc-ticks" d="M138 75H162M138 150H162M138 225H162"/></svg>`;
  return '';
}

// ขั้นตอนตัวใหญ่ 1 → 2 → 3 อ่านจากระยะ 2 เมตรได้ แล้วจบด้วยภาพท่าที่ถูก
function fcSteps(move) { return (move.instructions || []).slice(0, 4); }
function fcRefImage(move) {
  const frames = (move.frames || []).filter(f => f.src);
  return frames.at(-1)?.src || '';
}
// ภาพท่าเป็นลำดับ 1 2 3 4 เรียงด้านข้างกล้อง ดูได้ทั้งหมดในครั้งเดียว ไม่มีเสียงพูด
function fcRailItems(move) {
  const frames = (move.frames || []).filter(f => f.src).slice(0, 4);
  if (frames.length) return frames.map(f => ({src: f.src, label: f.label || ''}));
  return fcSteps(move).map(text => ({src: '', label: text}));
}
function fcStepMarkup() {
  const items = fcRailItems(fc.move);
  if (!items.length) return '';
  return `<ol class="fc-rail-list">${items.map((it, k) => `<li class="fc-rail-item${it.src ? '' : ' text-only'}">
      <span class="fc-rail-num">${k + 1}</span>
      ${it.src ? `<img src="${it.src}" alt="">` : ''}
      <small>${esc(it.label)}</small></li>`).join('')}</ol>`;
}
function fcGo(step) { fc.step = step; }

function fcMarkup(move) {
  const tool = (attr, ic, label, pressed) => `<button type="button" class="fc-icon" ${attr} aria-label="${label}" title="${label}"${pressed === undefined ? '' : ` aria-pressed="${pressed}"`}>${icon(ic)}</button>`;
  return `<div class="fc" role="dialog" aria-modal="true" aria-labelledby="fc-title">
    <div class="fc-stage${fc.mirror ? ' mirrored' : ''}">
      <video class="fc-video" autoplay muted playsinline></video>
      <div class="fc-guide" data-guide="${fc.guide}">${fcGuideSvg(fc.guide)}</div>
      <p class="fc-status" role="status">กำลังเปิดกล้อง…</p>
      <header class="fc-top">
        <h2 id="fc-title">${esc(move.name)}</h2>
        <div class="fc-tools" role="group" aria-label="เส้นไกด์และกล้อง">
          ${tool('data-fc-guide="grid"', 'grid', 'ตาราง 3×3', fc.guide === 'grid')}${tool('data-fc-guide="center"', 'line', 'เส้นกลาง', fc.guide === 'center')}${tool('data-fc-guide="off"', 'noline', 'ไม่มีเส้น', fc.guide === 'off')}
          <span class="fc-sep" aria-hidden="true"></span>
          ${tool('data-fc-mirror', 'mirror', 'กระจก', fc.mirror)}${tool('data-fc-flip', 'swap', 'สลับกล้อง')}
          ${tool('data-fc-close', 'x', 'ปิดกล้อง')}
        </div>
      </header>
      <section class="fc-rail" aria-label="ลำดับท่า">${fcStepMarkup()}</section>
    </div>
  </div>`;
}

function fcError(err) {
  if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia)
    return 'เบราว์เซอร์เปิดกล้องได้เฉพาะเมื่อเข้าผ่าน localhost หรือ https เท่านั้น';
  if (err?.name === 'NotAllowedError') return 'ยังไม่ได้อนุญาตให้ใช้กล้อง · กดไอคอนกล้องที่แถบที่อยู่แล้วเลือก "อนุญาต"';
  if (err?.name === 'NotFoundError' || err?.name === 'OverconstrainedError') return 'ไม่พบกล้องบนเครื่องนี้';
  if (err?.name === 'NotReadableError') return 'กล้องถูกแอปอื่นใช้อยู่ · ปิดแอปนั้นแล้วลองใหม่';
  return 'เปิดกล้องไม่ได้ · ลองใหม่อีกครั้ง';
}

async function fcStart() {
  const root = document.querySelector('.fc');
  if (!root) return;
  const status = root.querySelector('.fc-status');
  fcStopStream();
  status.hidden = false;
  status.textContent = 'กำลังเปิดกล้อง…';
  try {
    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) throw new Error('insecure');
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {facingMode: fc.facing, width: {ideal: 1280}, height: {ideal: 720}},
    });
    if (!fc || !document.querySelector('.fc')) { stream.getTracks().forEach(t => t.stop()); return; }
    fc.stream = stream;
    root.querySelector('.fc-video').srcObject = stream;
    status.hidden = true;
  } catch (err) {
    status.textContent = fcError(err);
  }
}

function fcStopStream() {
  fc?.stream?.getTracks().forEach(t => t.stop());
  if (fc) fc.stream = null;
}

function openFormCheck(move, opener) {
  if (!move) return;
  closeFormCheck();
  const prefs = fcPrefs();
  fc = {move, stream: null, guide: fcGuides[prefs.guide] ? prefs.guide : 'center', mirror: !!prefs.mirror, facing: 'user', opener, step: 0};
  document.body.insertAdjacentHTML('beforeend', fcMarkup(move));
  document.body.classList.add('fc-lock');
  document.querySelector('.fc [data-fc-close]').focus();
  fcStart();
}

function closeFormCheck() {
  if (!fc) return;
  fcStopStream();
  document.querySelector('.fc')?.remove();
  document.body.classList.remove('fc-lock');
  const opener = fc.opener;
  fc = null;
  if (opener?.isConnected) opener.focus();
}

function fcSetGuide(guide) {
  fc.guide = guide;
  const root = document.querySelector('.fc');
  root.querySelector('.fc-guide').dataset.guide = guide;
  root.querySelector('.fc-guide').innerHTML = fcGuideSvg(guide);
  root.querySelectorAll('[data-fc-guide]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.fcGuide === guide)));
  fcSave();
}

document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.formcheck !== undefined) { e.preventDefault(); openFormCheck(moves[b.dataset.formcheck], b); return; }
  if (!fc || !b.closest('.fc')) return;
  if (fc.swiped && (b.dataset.fcNext !== undefined || b.dataset.fcPrev !== undefined)) return;
  if (b.dataset.fcClose !== undefined) closeFormCheck();
  else if (b.dataset.fcNext !== undefined) fcGo(fc.step + 1);
  else if (b.dataset.fcPrev !== undefined) fcGo(fc.step - 1);
  else if (b.dataset.fcRestart !== undefined) { fc.passed = false; fcGo(0); }
  else if (b.dataset.fcGuide) fcSetGuide(b.dataset.fcGuide);
  else if (b.dataset.fcMirror !== undefined) {
    fc.mirror = !fc.mirror;
    b.setAttribute('aria-pressed', String(fc.mirror));
    document.querySelector('.fc-stage').classList.toggle('mirrored', fc.mirror);
    fcSave();
  } else if (b.dataset.fcFlip !== undefined) {
    fc.facing = fc.facing === 'user' ? 'environment' : 'user';
    fcStart();
  }
});
document.addEventListener('keydown', e => {
  if (!fc) return;
  if (e.key === 'Escape') { e.preventDefault(); closeFormCheck(); return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); fcGo(fc.step + (e.key === 'ArrowRight' ? 1 : -1)); return; }
  if (e.key === 'Tab') { // keep focus inside the dialog
    const items = [...document.querySelectorAll('.fc button:not(:disabled)')];
    const first = items[0], last = items[items.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
// Free the camera when the tab is hidden or the user navigates away.
document.addEventListener('visibilitychange', () => { if (document.hidden) closeFormCheck(); });
window.addEventListener('popstate', closeFormCheck);
window.addEventListener('pagehide', closeFormCheck);

// ปัดซ้าย/ขวาบนการ์ดขั้นตอน
let fcSwipeX = null;
document.addEventListener('pointerdown', e => { if (fc && e.target.closest('.fc-steps')) fcSwipeX = e.clientX; });
document.addEventListener('pointerup', e => {
  if (!fc || fcSwipeX === null) return;
  const dx = e.clientX - fcSwipeX; fcSwipeX = null;
  if (Math.abs(dx) > 50) { fc.swiped = true; fcGo(fc.step + (dx < 0 ? 1 : -1)); setTimeout(() => { if (fc) fc.swiped = false; }, 0); }
});
