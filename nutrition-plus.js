'use strict';
// โภชนาการ (สรุปประชุม 18 ธ.ค.): บันทึกมื้อเร็วจากชื่อเมนูหรือรูป · เป้าวันเล่น/วันพัก (โปรตีนคงเดิม)
// · สตรีควันที่กินถึงเป้า · สรุปท้ายวันว่าขาดอะไร แล้วแปลงเป็นของกินหาง่าย (เซเว่น ร้านสะดวกซื้อ)

/* ---------- ของกินหาง่าย: ค่าประมาณต่อ 1 หน่วย จากฉลากสินค้าทั่วไปและตารางคุณค่าอาหาร ---------- */
// [id, ชื่อ, หน่วย, kcal, โปรตีน, คาร์บ, ไขมัน]
const everydayFoods = [
  ['chicken-breast', 'อกไก่พร้อมทาน (เซเว่น)', 'ซอง', 120, 25, 2, 1.5],
  ['boiled-egg', 'ไข่ต้ม', 'ฟอง', 72, 6.3, 0.4, 4.8],
  ['onsen-egg', 'ไข่ออนเซ็น', 'ฟอง', 75, 6.5, 0.5, 5],
  ['milk', 'นมจืด UHT', 'กล่อง 225 มล.', 140, 7.5, 10.5, 7.5],
  ['soy-milk', 'นมถั่วเหลืองหวานน้อย', 'กล่อง 230 มล.', 110, 7, 12, 4],
  ['protein-milk', 'นมโปรตีนสูง', 'ขวด', 160, 20, 12, 3],
  ['greek-yogurt', 'กรีกโยเกิร์ต', 'ถ้วย', 110, 10, 9, 3.5],
  ['meatball', 'ลูกชิ้นหมูปิ้ง', 'ไม้ (4 ลูก)', 110, 7, 6, 6],
  ['sausage', 'ไส้กรอกไก่', 'ชิ้น', 90, 5, 3, 6.5],
  ['tuna', 'ทูน่าในน้ำแร่', 'กระป๋อง', 100, 22, 0, 1],
  ['whey', 'เวย์โปรตีน', 'สกู๊ป', 120, 24, 3, 1.5],
  ['tofu', 'เต้าหู้ไข่', 'หลอด', 150, 12, 4, 9],
  ['onigiri', 'ข้าวปั้น', 'ชิ้น', 180, 4, 37, 2],
  ['banana', 'กล้วยหอม', 'ลูก', 105, 1.3, 27, 0.4],
  ['wholewheat', 'ขนมปังโฮลวีต', 'แผ่น', 70, 3.5, 12, 1],
  ['rice-scoop', 'ข้าวสวย', 'ทัพพี', 80, 1.6, 17.5, 0.2],
  ['sweet-potato', 'มันหวานเผา', 'หัวกลาง', 130, 2.5, 30, 0.2],
  ['almond', 'อัลมอนด์อบ', 'ซองเล็ก 30 ก.', 175, 6, 6, 15],
].map(([id, name, unit, calories, protein, carbs, fat]) => ({id: 'easy-' + id, name, unit, basis: 'serving', calories, protein, carbs, fat, easy: true}));

const _foodCatalog = foodCatalog;
foodCatalog = () => [..._foodCatalog(), ...everydayFoods];
const _foodOptions = foodOptions;
foodOptions = () => _foodOptions().replace('<optgroup label="วัตถุดิบตัวอย่าง">', foodOptionGroup('ของหาง่าย · ร้านสะดวกซื้อ', everydayFoods) + '<optgroup label="วัตถุดิบตัวอย่าง">');

/* ---------- เป้าวันเล่น / วันพัก ---------- */
// วันเล่น +10% (เพิ่มคาร์บ) · วันพัก −10% (ลดคาร์บและไขมัน) · โปรตีนเท่าเดิมทุกวัน
const dayShift = {train: .10, rest: -.10};
function dayType(date) {
  const set = nutrition.dayTypes?.[date];
  if (set) return set;
  return state.sessions.some(s => localDay(s.date) === date) ? 'train' : 'rest';
}
function dayGoals(date) {
  const g = nutrition.goals;
  if (!g.calories) return g;
  const type = dayType(date), delta = Math.round(g.calories * dayShift[type] / 10) * 10;
  const out = {...g, calories: g.calories + delta};
  if (type === 'train') { if (g.carbs) out.carbs = Math.round(g.carbs + delta / 4); }
  else {
    // วันพัก: ลดคาร์บ 70% ของส่วนต่าง ลดไขมัน 30% ของส่วนต่าง
    if (g.carbs) out.carbs = Math.max(0, Math.round(g.carbs + delta * .7 / 4));
    if (g.fat) out.fat = Math.max(0, Math.round(g.fat + delta * .3 / 9));
  }
  return out;
}
function dayTypeBar(date) {
  if (!nutrition.goals.calories) return '';
  const t = dayType(date), auto = !nutrition.dayTypes?.[date];
  const btn = (k, ic, label) => `<button type="button" data-day-type="${k}" aria-pressed="${t === k}">${icon(ic)}<span>${label}</span></button>`;
  return `<div class="day-type"><div class="seg" role="group" aria-label="ชนิดของวัน">${btn('train', 'dumbbell', 'วันเล่น')}${btn('rest', 'moon', 'วันพัก')}</div>
    <small>${t === 'train' ? 'เป้าพลังงาน +10% เพิ่มคาร์บไว้มีแรงเล่น' : 'เป้าพลังงาน −10% แต่โปรตีนเท่าเดิม'}${auto ? ' · แอปเลือกให้จากประวัติฝึก' : ''}</small></div>`;
}

/* ---------- สตรีค: วันที่กินถึงเป้า (พลังงาน 85–110% และโปรตีน ≥ 90%) ---------- */
function dayHit(date) {
  const entries = foodEntries(date);
  if (!entries.length || !nutrition.goals.calories) return false;
  const t = foodTotals(entries), g = dayGoals(date);
  const kcalOk = t.calories >= g.calories * .85 && t.calories <= g.calories * 1.1;
  const proteinOk = !g.protein || t.protein >= g.protein * .9;
  return kcalOk && proteinOk;
}
function shiftDay(date, k) { const d = new Date(date + 'T12:00:00'); d.setDate(d.getDate() + k); return localDay(d); }
function foodStreak(today = localDay(new Date())) {
  let d = dayHit(today) ? today : shiftDay(today, -1), n = 0;
  while (dayHit(d) && n < 999) { n++; d = shiftDay(d, -1); }
  return n;
}
function streakCard() {
  if (!nutrition.goals.calories) return '';
  const today = localDay(new Date()), n = foodStreak(today), best = Math.max(n, nutrition.bestStreak || 0);
  if (best !== (nutrition.bestStreak || 0)) changeNutrition(d => { d.bestStreak = best; });
  const week = Array.from({length: 7}, (_, k) => shiftDay(today, k - 6));
  const msg = n >= 7 ? 'ไฟลุกแล้ว รักษาไว้' : n >= 3 ? 'กำลังมา อีกนิดครบสัปดาห์' : n ? 'เริ่มติดแล้ว ทำต่อพรุ่งนี้' : dayHit(today) ? '' : 'กินให้ถึงเป้าวันนี้ เริ่มนับวันแรก';
  return `<section class="panel streak-card"><span class="streak-flame${n ? ' lit' : ''}">${icon('flame')}</span>
    <div><strong>${n ? `ติดต่อกัน ${n} วัน` : 'ยังไม่มีสตรีค'}</strong><small>${msg}${best > n ? ` · ดีที่สุด ${best} วัน` : ''}</small></div>
    <ol class="streak-week" aria-label="7 วันล่าสุด">${week.map(d => `<li class="${dayHit(d) ? 'hit' : ''}${d === today ? ' today' : ''}" title="${d}"><i></i><small>${new Date(d + 'T12:00:00').toLocaleDateString('th-TH', {weekday: 'narrow'})}</small></li>`).join('')}</ol></section>`;
}

/* ---------- สรุปท้ายวัน + แปลงส่วนที่ขาดเป็นของกินหาง่าย ---------- */
// เลือกของกินให้เติมโปรตีนก่อน (โปรตีนต่อ kcal สูงสุด ที่ยังไม่ทำให้เกินพลังงาน) แล้วค่อยเติมพลังงานที่ขาด
function fillGap(gap) {
  const picks = new Map(), add = f => picks.set(f, (picks.get(f) || 0) + 1);
  let p = gap.protein, kcal = gap.calories, guard = 0;
  const proteinFoods = everydayFoods.filter(f => f.protein >= 6).sort((a, b) => b.protein / b.calories - a.protein / a.calories);
  while (p > 4 && guard++ < 8) {
    const used = f => picks.get(f) || 0;
    const kinds = picks.size;
    const fits = f => f.calories <= Math.max(kcal, 0) + 60;
    const f = proteinFoods.find(f => !used(f) && kinds < 3 && fits(f)) || proteinFoods.find(f => used(f) === 1 && fits(f));
    if (!f) break;
    add(f); p -= f.protein; kcal -= f.calories;
  }
  const carbFoods = ['easy-banana', 'easy-onigiri', 'easy-sweet-potato', 'easy-rice-scoop'].map(id => everydayFoods.find(f => f.id === id));
  guard = 0;
  while (kcal >= 150 && guard++ < 4) {
    const f = carbFoods.find(f => f.calories <= kcal + 30 && (picks.get(f) || 0) < 2);
    if (!f) break;
    add(f); kcal -= f.calories;
  }
  return [...picks].map(([food, n]) => ({food, n}));
}
function gapSummary(date) {
  const g = dayGoals(date);
  if (!g.calories) return '';
  const entries = foodEntries(date), t = foodTotals(entries);
  const gap = Object.fromEntries(['calories', 'protein', 'carbs', 'fat'].map(k => [k, Math.max(0, (g[k] || 0) - t[k])]));
  const over = t.calories - g.calories;
  const late = date !== localDay(new Date()) || new Date().getHours() >= 17 || nutrition.completeDates.includes(date);
  const title = late ? 'สรุปปิดวัน' : 'ระหว่างวัน ยังขาดอีก';
  const fmt = v => foodNumber.format(Math.round(v));
  const rows = [['calories', 'พลังงาน', 'kcal'], ['protein', 'โปรตีน', 'ก.'], ['carbs', 'คาร์บ', 'ก.'], ['fat', 'ไขมัน', 'ก.']].filter(([k]) => g[k]).map(([k, label, unit]) => {
    const left = gap[k], done = left <= (k === 'calories' ? 50 : 3);
    return `<li class="${done ? 'ok' : ''}"><span>${label}</span><b>${done ? 'ครบ' : 'ขาด ' + fmt(left) + ' ' + unit}</b><small>${fmt(t[k])} / ${fmt(g[k])}</small></li>`;
  }).join('');
  let advice = '';
  if (!entries.length) advice = '<p class="caption">ยังไม่มีรายการวันนี้ บันทึกมื้อแรกแล้วแอปจะบอกว่าขาดอะไร</p>';
  else if (over > 150) advice = `<p class="gap-note">${icon('alert')}<span>เกินเป้า ${fmt(over)} kcal ไม่เป็นไร พรุ่งนี้กลับมาตามเป้า${gap.protein > 3 ? ` แต่โปรตีนยังขาด ${fmt(gap.protein)} ก. เลือกอกไก่หรือไข่ต้มแทนของว่าง` : ''}</span></p>`;
  else if (gap.protein <= 4 && gap.calories <= 150) advice = `<p class="gap-note ok">${icon('check')}<span>ถึงเป้าแล้ว นับเป็นวันติดสตรีค</span></p>`;
  else if (!late && gap.calories > 700) {
    const plates = Math.max(1, Math.round(gap.calories / 550));
    advice = `<p class="gap-note">${icon('clock')}<span>ยังเหลืออีกราว ${plates} มื้อหลัก (ข้าวจานเดียว ~550 kcal) เลือกเมนูที่มีเนื้อสัตว์ให้ได้โปรตีน ${fmt(gap.protein)} ก. สรุปปิดวันจะแนะนำของหาง่ายให้หลัง 5 โมงเย็น</span></p>`;
  } else {
    const picks = fillGap(gap);
    if (picks.length) {
      const sum = picks.reduce((s, {food, n}) => ({p: s.p + food.protein * n, k: s.k + food.calories * n}), {p: 0, k: 0});
      advice = `<div class="gap-fix"><p>กินเพิ่มแบบหาซื้อง่าย</p><ul>${picks.map(({food, n}) => `<li><b>${n} ${esc(food.unit.split(' ')[0])}</b><span>${esc(food.name)}</span><small>โปรตีน ${fmt(food.protein * n)} ก. · ${fmt(food.calories * n)} kcal</small></li>`).join('')}</ul>
        <p class="caption">รวมได้โปรตีน ~${fmt(sum.p)} ก. · ${fmt(sum.k)} kcal</p>
        <button type="button" class="button button-soft" data-gap-add="${esc(picks.map(({food, n}) => food.id + ':' + n).join(','))}">${icon('plus')}บันทึกชุดนี้เป็นมื้อว่าง</button></div>`;
    }
  }
  return `<section class="panel gap-card"><div class="section-heading"><h2>${title}</h2><small>${dayType(date) === 'train' ? 'เป้าวันเล่น' : 'เป้าวันพัก'}</small></div>
    <ul class="gap-list">${rows}</ul>${advice}</section>`;
}

/* ---------- บันทึกมื้อเร็ว: พิมพ์ชื่อเมนู หรือถ่ายรูปแล้วเลือกเมนู ---------- */
let quickQuery = '', quickPhoto = '', quickMeal = '';
function mealNow() { const h = new Date().getHours(); return h < 10 ? 'เช้า' : h < 15 ? 'กลางวัน' : h < 21 ? 'เย็น' : 'ว่าง'; }
function quickMatches(q) {
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = foodCatalog().filter(f => !f.sample);
  if (!words.length) {
    // ยังไม่พิมพ์: เมนูที่บันทึกบ่อย แล้วตามด้วยของหาง่าย
    const count = {};
    nutrition.entries.forEach(e => { count[e.food.id] = (count[e.food.id] || 0) + 1; });
    const freq = Object.keys(count).sort((a, b) => count[b] - count[a]).map(id => all.find(f => f.id === id) || nutrition.entries.find(e => e.food.id === id)?.food).filter(Boolean);
    return [...new Set([...freq, ...everydayFoods.slice(0, 4)])].slice(0, 6);
  }
  const pos = f => f.name.toLowerCase().replace(/\(.*\)/, '').indexOf(words[0]);
  return all.filter(f => words.every(w => f.name.toLowerCase().includes(w)))
    .sort((a, b) => (pos(a) < 0 ? 99 : pos(a)) - (pos(b) < 0 ? 99 : pos(b)) || a.name.length - b.name.length).slice(0, 8);
}
function quickResults() {
  const list = quickMatches(quickQuery);
  if (!list.length) return `<p class="caption">ไม่พบ "${esc(quickQuery)}" · ${button('+ สร้างเมนูนี้เอง', 'data-act="food-add"', 'link')}</p>`;
  const one = f => f.basis === '100g' ? '100 กรัม' : '1 ' + (f.unit || 'หน่วย');
  return `<ul class="quick-list">${list.map(f => `<li><button type="button" class="quick-item" data-quick-add="${esc(f.id)}">
    <span class="quick-name"><strong>${esc(f.name)}</strong><small>${one(f)} · ${foodNumber.format(f.calories)} kcal</small></span>
    <span class="quick-macros"><i class="p">P ${foodNumber.format(f.protein)}</i><i class="c">C ${foodNumber.format(f.carbs)}</i><i class="f">F ${foodNumber.format(f.fat)}</i></span>
    <span class="quick-plus" aria-label="เพิ่ม">${icon('plus')}</span></button></li>`).join('')}</ul>`;
}
function quickLog() {
  const meal = quickMeal || mealNow();
  return `<section class="panel quick-log" aria-labelledby="quick-title"><div class="section-heading"><h2 id="quick-title">บันทึกเร็ว</h2>
      <div class="quick-meals" role="group" aria-label="มื้อ">${meals.map(m => `<button type="button" data-quick-meal="${m}" aria-pressed="${m === meal}">${m}</button>`).join('')}</div></div>
    <div class="quick-search"><label class="quick-field">${icon('search')}<span class="sr-only">ชื่อเมนู</span><input id="quick-q" type="search" placeholder="พิมพ์ชื่อเมนู เช่น กะเพรา อกไก่" value="${esc(quickQuery)}" autocomplete="off"></label>
      <label class="quick-cam" title="ถ่ายรูปมื้อ">${icon('camPhoto')}<span class="sr-only">ถ่ายรูปมื้ออาหาร</span><input id="quick-photo" type="file" accept="image/*" capture="environment" hidden></label></div>
    ${quickPhoto ? `<div class="quick-photo"><img src="${quickPhoto}" alt="รูปมื้อที่ถ่าย"><p>เลือกเมนูที่ตรงกับรูป แอปจะแตกคาร์บ โปรตีน ไขมันให้ และเก็บรูปไว้กับรายการ</p><button type="button" class="button button-link" data-quick-photo-clear>ลบรูป</button></div>` : ''}
    <div id="quick-results">${quickResults()}</div></section>`;
}
function quickAdd(id, n = 1, meal = quickMeal || mealNow()) {
  const food = foodCatalog().find(f => f.id === id);
  if (!food) return false;
  const amount = food.basis === '100g' ? 100 * n : n, photo = quickPhoto;
  return changeNutrition(data => {
    data.entries.push({id: nutritionId(), date: foodDate, meal, amount, food: {...food}, ...(photo ? {photo} : {})});
    data.completeDates = data.completeDates.filter(d => d !== foodDate);
  });
}
function quickToast(text) {
  document.querySelectorAll('.pr-toast').forEach(t => t.remove());
  const node = document.createElement('div');
  node.className = 'pr-toast'; node.setAttribute('role', 'status');
  node.innerHTML = `${icon('check')}<span>${esc(text)}</span>`;
  document.body.append(node); setTimeout(() => node.remove(), 2600);
}
function resizePhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const max = 320, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .72));
    };
    img.onerror = rej; img.src = url;
  });
}

/* ---------- ประกอบเข้าหน้าอาหาร ---------- */
const _foodPage = foodPage;
foodPage = function () {
  let html = _foodPage();
  html = html.replace('<section class="panel food-card">', dayTypeBar(foodDate) + streakCard() + '<section class="panel food-card">');
  html = html.replace('<section class="panel food-week"', gapSummary(foodDate) + '<section class="panel food-week"');
  html = html.replace('<section class="panel stack"><div class="section-heading"><h2>มื้ออาหาร</h2>', quickLog() + '<section class="panel stack"><div class="section-heading"><h2>มื้ออาหาร</h2>');
  return html;
};
pages.food = foodPage;
// แถวรายการแสดงรูปมื้อถ้ามี
const _foodEntryRow = foodEntryRow;
foodEntryRow = entry => entry.photo ? _foodEntryRow(entry).replace('<span><strong>', `<img class="entry-photo" src="${entry.photo}" alt=""><span><strong>`) : _foodEntryRow(entry);
function rerenderFood(focus) {
  if (state.page !== 'food') return;
  const y = window.scrollY;
  main.innerHTML = foodPage();
  window.scrollTo(0, y);
  if (focus) { const el = main.querySelector(focus); el?.focus({preventScroll: true}); if (el?.setSelectionRange) el.setSelectionRange(el.value.length, el.value.length); }
}

document.addEventListener('input', e => {
  if (e.target.id !== 'quick-q') return;
  quickQuery = e.target.value;
  const box = document.getElementById('quick-results'); if (box) box.innerHTML = quickResults();
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'quick-photo' || !e.target.files?.[0]) return;
  try { quickPhoto = await resizePhoto(e.target.files[0]); } catch { problem('เปิดรูปนี้ไม่ได้ ลองรูปอื่น'); return; }
  rerenderFood('#quick-q');
});
document.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b || state.page !== 'food') return;
  const d = b.dataset;
  if (d.quickAdd) {
    const food = foodCatalog().find(f => f.id === d.quickAdd), meal = quickMeal || mealNow();
    if (quickAdd(d.quickAdd)) { quickPhoto = ''; quickQuery = ''; rerenderFood(); quickToast(`เพิ่ม ${food.name} ในมื้อ${meal}`); }
  } else if (d.quickMeal) { quickMeal = d.quickMeal; rerenderFood(); }
  else if ('quickPhotoClear' in d) { quickPhoto = ''; rerenderFood(); }
  else if (d.dayType) {
    changeNutrition(data => { data.dayTypes = {...(data.dayTypes || {}), [foodDate]: d.dayType}; });
    rerenderFood();
  } else if (d.gapAdd) {
    const keep = quickPhoto; quickPhoto = '';
    d.gapAdd.split(',').forEach(x => { const [id, n] = x.split(':'); quickAdd(id, +n, 'ว่าง'); });
    quickPhoto = keep; rerenderFood(); quickToast('บันทึกของว่างแล้ว');
  }
});
