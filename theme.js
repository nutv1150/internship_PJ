'use strict';
// ธีมสี (สรุปประชุม 18 ธ.ค.): ค่าเริ่มต้นคงโทนเขียวดำ ทำตัวอย่างเหลือง/นีออนให้เทียบ แล้วเลือกใช้ทั้งแอปได้
const THEME_KEY = 'dabbleduck-theme';
const appThemes = {
  lime: {name: 'เขียวดำ', note: 'ธีมปัจจุบัน · แน่น อ่านง่าย', accent: '#a3e635'},
  yellow: {name: 'เหลือง', note: 'ฟีลยิม สายพาวเวอร์', accent: '#facc15'},
  neon: {name: 'นีออน', note: 'เหลืองอมเขียว จัดจ้าน', accent: '#d9ff00'},
};
function currentTheme() { try { return appThemes[localStorage.getItem(THEME_KEY)] ? localStorage.getItem(THEME_KEY) : 'lime'; } catch { return 'lime'; } }
function applyTheme(t) {
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#111112');
}
applyTheme(currentTheme());

function themePreview(key) {
  const t = appThemes[key], on = currentTheme() === key;
  return `<button type="button" class="theme-card" data-theme-pick="${key}" data-t="${key}" aria-pressed="${on}">
    <span class="theme-mock" aria-hidden="true">
      <span class="tm-head"><i class="tm-logo"></i><b>Dabble<em>Duck</em></b></span>
      <span class="tm-ring"><b>1,240</b><small>kcal เหลือ</small></span>
      <span class="tm-bars"><i style="--p:.8"></i><i style="--p:.5"></i><i style="--p:.3"></i></span>
      <span class="tm-btn">เริ่มฝึก</span>
      <span class="tm-nav"><i class="on"></i><i></i><i></i><i></i></span>
    </span>
    <span class="theme-name"><strong>${t.name}</strong><small>${t.note}</small>${on ? '<em>ใช้อยู่</em>' : ''}</span></button>`;
}
function themePage() {
  return screen('ธีมสี', `<section class="panel stack"><p class="caption">เทียบสามสีบนหน้าจอเดียวกัน แตะเพื่อใช้ทั้งแอป เปลี่ยนกลับได้ตลอด</p>
    <div class="theme-grid">${Object.keys(appThemes).map(themePreview).join('')}</div></section>`);
}
document.addEventListener('DOMContentLoaded', () => { if (typeof pages !== 'undefined') pages.theme = themePage; });
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.themePick) {
    try { localStorage.setItem(THEME_KEY, b.dataset.themePick); } catch {}
    applyTheme(b.dataset.themePick); show('theme', false);
  } else if ('openTheme' in b.dataset) show('theme');
});
