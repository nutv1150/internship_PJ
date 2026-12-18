'use strict';
// หน้าเรกคอร์ดย้อนหลัง (สรุปประชุม 18 ธ.ค.): สถิติดีที่สุดรายท่า + ประวัติทุกครั้งที่ฝึกท่านั้น + กราฟแนวโน้ม
// เปิดได้จากหน้าประวัติ และจากการ์ดผลการยกหลังจบเวท

function topSet(sets) {
  return sets.reduce((b, r) => (estimatedMax(+r.kg, +r.rep) > estimatedMax(+b.kg, +b.rep) || (+r.kg === 0 && +b.kg === 0 && +r.rep > +b.rep)) ? r : b, sets[0]);
}
function sparkline(values) {
  if (values.length < 2) return '';
  const w = 120, h = 32, min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, k) => `${(k / (values.length - 1) * w).toFixed(1)},${(h - 4 - (v - min) / span * (h - 8)).toFixed(1)}`);
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts.join(' ')}"/><circle cx="${pts.at(-1).split(',')[0]}" cy="${pts.at(-1).split(',')[1]}" r="3"/></svg>`;
}
function monthBars() {
  const now = new Date(), months = Array.from({length: 6}, (_, k) => new Date(now.getFullYear(), now.getMonth() - 5 + k, 1));
  const real = state.sessions;
  const vals = months.map(m => real.filter(s => { const d = new Date(s.date); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); }).length);
  const max = Math.max(1, ...vals);
  return `<ol class="hbars month-bars" aria-label="จำนวนครั้งที่ฝึกรายเดือน">${months.map((m, k) => `<li class="${k === 5 ? 'today' : ''}${vals[k] ? '' : ' zero'}"><b>${vals[k] || ''}</b><span class="hbar" style="--h:${vals[k] / max}"></span><small>${m.toLocaleDateString('th-TH', {month: 'short'})}</small></li>`).join('')}</ol>`;
}
let recordSort = 'recent';
strengthRecords = function () {
  const strength = state.sessions.filter(s => s.mode === 'strength');
  const names = [...new Set(strength.flatMap(s => (s.exercises || []).filter(e => e.sets?.length).map(e => e.name)))];
  const st = trainingStats();
  const top = `<dl class="profile-stats">
      <div><dt>${icon('dumbbell')}ฝึกทั้งหมด</dt><dd>${st.count}<small>ครั้ง</small></dd></div>
      <div><dt>${icon('trophy')}ท่าที่มีสถิติ</dt><dd>${names.length}<small>ท่า</small></dd></div>
      <div><dt>${icon('flame')}ติดต่อกัน</dt><dd>${st.streak}<small>วัน</small></dd></div></dl>
    <section class="panel stack"><div class="section-heading"><h2>6 เดือนล่าสุด</h2><small>ครั้งที่ฝึก</small></div>${monthBars()}</section>`;
  if (!names.length) return screen('เรกคอร์ดย้อนหลัง', `<div class="stack">${top}<section class="panel"><p class="caption">ยังไม่มีเซ็ตเวทที่บันทึก ฝึกเวทแล้วติ๊กเซ็ต สถิติจะขึ้นที่นี่</p></section></div>`);
  const items = names.map(name => {
    const history = strengthHistory(name), all = history.flatMap(h => h.sets), best = bestOf(all);
    const loaded = best.kg > 0;
    const series = [...history].reverse().map(h => loaded ? estimatedMax(...(t => [+t.kg, +t.rep])(topSet(h.sets))) : Math.max(...h.sets.map(r => +r.rep)));
    const first = series[0], last = series.at(-1), change = first ? Math.round((last - first) / first * 100) : 0;
    return {name, history, best, loaded, series, change, latest: history[0].date};
  });
  items.sort(recordSort === 'name' ? (a, b) => a.name.localeCompare(b.name, 'th') : recordSort === 'gain' ? (a, b) => b.change - a.change : (a, b) => b.latest - a.latest);
  const rows = items.map(({name, history, best, loaded, series, change}) => {
    const main = loaded ? `${best.kg} กก.` : `${best.rep} ครั้ง`;
    const log = history.map(h => {
      const t = topSet(h.sets), vol = h.sets.reduce((v, r) => v + +r.kg * +r.rep, 0);
      return `<li><span>${dateFormat.format(h.date)}</span><b>${+t.kg > 0 ? `${Number(t.kg)} กก. × ${Number(t.rep)}` : `${Number(t.rep)} ครั้ง`}</b><small>${h.sets.length} เซ็ต${vol ? ` · รวม ${vol.toLocaleString('th-TH')} กก.` : ''}${+t.kg > 0 ? ` · 1RM ~${roundKg(estimatedMax(+t.kg, +t.rep))}` : ''}</small></li>`;
    }).join('');
    return `<li><details class="record-item"><summary>
        <span class="record-main"><strong>${esc(name)}</strong><small>${loaded ? `1RM ประมาณ ${roundKg(best.e1rm)} กก. · ` : ''}ฝึก ${history.length} ครั้ง${series.length > 1 && change ? ` · <em class="${change > 0 ? 'up' : 'down'}">${change > 0 ? '+' : ''}${change}%</em>` : ''}</small></span>
        ${sparkline(series)}<b class="record-value">${main}</b></summary>
      <ol class="record-log">${log}</ol></details></li>`;
  }).join('');
  const sortBtn = (k, label) => `<button type="button" data-record-sort="${k}" aria-pressed="${recordSort === k}">${label}</button>`;
  return screen('เรกคอร์ดย้อนหลัง', `<div class="stack">${top}
    <section class="panel stack"><div class="section-heading"><h2>สถิติรายท่า</h2><div class="seg record-sort" role="group" aria-label="เรียงตาม">${sortBtn('recent', 'ล่าสุด')}${sortBtn('gain', 'พัฒนาสุด')}${sortBtn('name', 'ชื่อ')}</div></div>
      <p class="caption">แตะท่าเพื่อดูทุกครั้งที่ฝึก · 1RM = น้ำหนักที่ยกได้ 1 ครั้ง (ประมาณ)</p>
      <ul class="records-list records-full">${rows}</ul></section></div>`);
};
pages.records = strengthRecords;

// ปุ่มเข้าหน้าเรกคอร์ดจากหน้าประวัติ
const _historyPage = historyPage;
historyPage = function () {
  return _historyPage().replace('<div class="icon-tabs"', `<button type="button" class="menu-row records-link" data-act="records"><span class="menu-icon">${icon('trophy')}</span><span class="menu-label">เรกคอร์ดย้อนหลัง<small>สถิติดีที่สุดและพัฒนาการรายท่า</small></span>${icon('chevron')}</button><div class="icon-tabs"`);
};
pages.history = historyPage;

document.addEventListener('click', e => {
  const b = e.target.closest('[data-record-sort]');
  if (!b || state.page !== 'records') return;
  recordSort = b.dataset.recordSort; show('records', false);
});
