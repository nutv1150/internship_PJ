'use strict';
// คลาสกลุ่มตามตารางยิม (Choiz Fitness): เพิ่มคลาสเข้าโหมด "dance" แบบเดียวกับ BODYCOMBAT
// ต่อท้ายรายการเดิมเท่านั้น เพื่อไม่ให้เลขตัวเลือกของประวัติที่บันทึกไว้เลื่อน
// แต่ละคลาสเป็นชุดฝึกเตรียมตัวก่อนเข้าคลาสจริง ประกอบจากท่าที่มีคลิป/ภาพอยู่แล้วใน moves.js
// หมวดตามสีในตาราง: Cardio (แดง) · Mind&Body (เขียว) · Dance (ชมพู) · Strength (น้ำเงิน)
const classCategories = {
  cardio: { label: 'Cardio', color: '#e53935' },
  mind: { label: 'Mind&Body', color: '#2e9e4f' },
  dance: { label: 'Dance', color: '#e84393' },
  strength: { label: 'Strength', color: '#2563eb' },
};
function classBadge(cat) {
  const c = classCategories[cat];
  return c ? `<span class="class-cat class-cat-${cat}">${c.label}</span> ` : '';
}
const gymClasses = [
  // Cardio
  { category: 'cardio', name: 'Step Begin', kit: 'สเต็ป', detail: 'สเต็ปมือใหม่ · ก้าวขึ้นลงตามจังหวะ', bpm: 124, routine: [["warm"],["march","stepTouch","stepup","twoStep","calf"],["cool"]] },
  { category: 'cardio', name: 'BODYSTEP', kit: 'สเต็ป', detail: 'Les Mills · คาร์ดิโอบนสเต็ป', bpm: 128, routine: [["warm"],["march","stepup","stepTouch","lunge","runHighKnees"],["quadStretch"]] },
  { category: 'cardio', name: 'Bike Tour', kit: 'จักรยาน', detail: 'ปั่นจักรยานในร่ม · เตรียมขาและสะโพก', bpm: 120, routine: [["swing"],["march","runHighKnees","squat","calf","stepup"],["quadStretch","hamStretch"]] },
  { category: 'cardio', name: 'Synergy 360', detail: 'เซอร์กิตทั้งตัว · สลับคาร์ดิโอกับแรงต้าน', bpm: 120, routine: [["warm"],["squat","kneePush","lunge","selfRow","plank","runHighKnees"],["cool"]] },
  // Mind&Body
  { category: 'mind', name: 'Yoga', detail: 'โยคะ · ยืดเหยียด หายใจ และทรงตัว', bpm: 60, routine: [["warm"],["backStretch","chestStretch","hipStretch","hamStretch","quadStretch","bird"],["cool"]] },
  { category: 'mind', name: 'Pilates', detail: 'พิลาทิส · คุมแกนกลางและท่าทาง', bpm: 60, routine: [["warm"],["deadbug","bird","bridge","plank","proneW"],["backStretch"]] },
  { category: 'mind', name: 'Yoga Fly', kit: 'ผ้าโยคะ', detail: 'โยคะบนผ้า · เตรียมแรงไหล่และแกนกลางบนพื้นก่อน', bpm: 60, routine: [["shoulder"],["proneW","plank","bridge","backStretch","hipStretch"],["cool"]] },
  // Dance
  { category: 'dance', name: 'Mix Dance', detail: 'เต้นรวมหลายสไตล์ · ก้าวพื้นฐานก่อน', bpm: 110, routine: [["warm"],["march","stepTouch","merengue","salsa","twoStep","bounce"],["cool"]] },
  { category: 'dance', name: 'K-Pop', detail: 'เต้นเคป๊อป · จังหวะ แขน และการถ่ายน้ำหนัก', bpm: 115, routine: [["warm"],["bounce","stepTouch","armWave","armPop","twoStep","rock"],["cool"]] },
  // Strength
  { category: 'strength', name: 'BODYPUMP', kit: 'บาร์และแผ่นน้ำหนัก', detail: 'Les Mills · เวทเบาครั้งเยอะทั้งตัว', bpm: 110, routine: [["warm"],["goblet","bench","row","lunge","press","curl","extension"],["chestStretch"]] },
  { category: 'strength', name: 'Core Abs', detail: 'หน้าท้องและแกนกลาง', bpm: 90, routine: [["warm"],["plank","deadbug","bird","bridge","twist"],["backStretch"]] },
  { category: 'strength', name: 'Fitball', kit: 'บอลลูกใหญ่', detail: 'ฝึกกับบอลลูกใหญ่ · ซ้อมท่าบนพื้นก่อน', bpm: 90, routine: [["hipCircle"],["squat","bridge","deadbug","bird","plank"],["backStretch"]] },
  { category: 'strength', name: 'TRX', kit: 'สาย TRX', detail: 'ฝึกสายแขวน · เริ่มจากท่าน้ำหนักตัว', bpm: 90, routine: [["shoulder"],["selfRow","kneePush","squat","lunge","plank"],["chestStretch"]] },
];
(function addGymClasses() {
  if (typeof programs === 'undefined' || !programs.dance) return;
  const dance = programs.dance;
  // ติดป้ายหมวดให้คลาสเดิม (ชื่อไม่เปลี่ยน เพราะที่อื่นเทียบชื่อ BODYCOMBAT)
  const oldCat = { 'ซุมบ้า': 'dance', 'ฮิปฮอป': 'dance', 'ป๊อปปิ้ง': 'dance', 'BODYCOMBAT': 'cardio' };
  dance.options.forEach(o => { if (!o.category && oldCat[o.name]) o.category = oldCat[o.name]; });
  const have = new Set(dance.options.map(o => o.name));
  gymClasses.forEach(c => {
    if (have.has(c.name) || !c.routine.flat().every(id => moves[id])) return;
    dance.options.push(c);
  });
  dance.options.forEach(o => { if (o.category && !o.detail.includes('class-cat')) o.detail = classBadge(o.category) + o.detail; });
  dance.title = 'คลาสกลุ่มและเต้น';
  dance.english = 'GROUP CLASS';
  dance.description = 'คลาสตามตารางยิม · Cardio · Mind&Body · Dance · Strength';
  dance.select = 'เลือกคลาส';
})();
// หน้าเลือกคลาส: แบ่งเป็น เต้นอย่างเดียว · ใช้น้ำหนักตัว · ใช้อุปกรณ์ (เลขตัวเลือกยังเป็นลำดับเดิม)
const classGroups = [
  { key: 'dance', title: 'คลาสเต้นอย่างเดียว', note: 'ไม่ใช้อุปกรณ์ · ขยับตามเพลง', test: o => !o.kit && (!o.category || o.category === 'dance') },
  { key: 'body', title: 'ใช้น้ำหนักตัว', note: 'ไม่ต้องใช้อุปกรณ์ · มีแค่เสื่อก็พอ', test: o => !o.kit && o.category && o.category !== 'dance' },
  { key: 'kit', title: 'คลาสที่ใช้อุปกรณ์', note: 'ใช้อุปกรณ์ของยิมในคลาสจริง', test: o => !!o.kit },
];
(function addKitText() {
  if (typeof programs === 'undefined' || !programs.dance) return;
  programs.dance.options.forEach(o => { if (o.kit && !o.detail.includes('class-kit')) o.detail += ` <span class="class-kit">อุปกรณ์: ${o.kit}</span>`; });
})();
if (typeof options === 'function') {
  const baseOptions = options;
  options = function (name, list, selected, inline = false) {
    const html = baseOptions(name, list, selected, inline);
    if (name !== 'option' || state.mode !== 'dance' || list !== programs.dance.options) return html;
    const box = document.createElement('div'); box.innerHTML = html;
    const wrap = box.firstElementChild, labels = [...wrap.querySelectorAll(':scope > .option')];
    wrap.replaceChildren();
    classGroups.forEach(g => {
      const idx = list.map((o, i) => g.test(o) ? i : -1).filter(i => i >= 0);
      if (!idx.length) return;
      const head = document.createElement('p'); head.className = 'class-group-head class-group-' + g.key;
      head.innerHTML = `<strong>${g.title}</strong><small>${g.note}</small>`;
      wrap.append(head, ...idx.map(i => labels[i]));
    });
    return box.innerHTML;
  };
}
// คลิปคลาสเต็มของแต่ละคลาส: ฝังเครื่องเล่น YouTube แบบเดียวกับ danceclass.js (ไม่ดาวน์โหลด) พร้อมเครดิตช่อง
// ทุกคลิปตรวจแล้วว่าเจ้าของเปิดให้ฝังได้ (playableInEmbed) · length เป็นวินาทีจริงของคลิป
const yt = h => 'https://www.youtube.com/@' + h;
const classVideos = {
  'ซุมบ้า': { id: 'mZeFvX3ALKY', title: 'Zumba® 30-Minute Beginners Latin Dance Mini-Workout', channel: 'Zumba', channelUrl: yt('zumba'), length: 1783, note: 'คลิปทางการจาก Zumba' },
  'ฮิปฮอป': { id: '3ABcjO61RTM', title: '30-Minute Beginner Hip-Hop Dance Workout', channel: 'PS Fit', channelUrl: yt('PS_Fit'), length: 1960 },
  'ป๊อปปิ้ง': { id: '3oYXK3RHF4k', title: 'Follow-Along Popping Routine', channel: 'Dassy Lee', channelUrl: yt('DassyLee'), length: 1154 },
  'BODYCOMBAT': { id: 'HPytZF6SZ98', title: '30 Min KICKBOXING Workout AT HOME | BODYCOMBAT', channel: 'Les Mills', channelUrl: yt('lesmills'), length: 2092, note: 'คลิปทางการจาก Les Mills' },
  'Step Begin': { id: 'qNAeuOs866Y', title: 'Beginner Step Aerobics Fitness Cardio | 30 Min', channel: 'Jenny Ford Fitness', channelUrl: yt('JennyFordFitness'), length: 1811 },
  'BODYSTEP': { id: 'tjLrXT41WMQ', title: '30 Min Beginner Basic Step Aerobics - 126 BPM', channel: 'Christina Dorner', channelUrl: yt('CDornerFitness'), length: 2081, note: 'คลิปสเต็ปแอโรบิกทั่วไป ไม่ใช่คลาส BODYSTEP ทางการ (Les Mills ไม่มีคลิปคลาสเต็มที่ฝังได้)' },
  'Bike Tour': { id: '_Bk38382WMc', title: '30 minute Beginner Indoor Cycling Class', channel: 'Kaleigh Cohen Cycling', channelUrl: yt('kaleigh'), length: 1842 },
  'Synergy 360': { id: '9FBIaqr7TjQ', title: '30 Minute Full Body Strength Workout [No Equipment]', channel: 'Juice & Toya', channelUrl: yt('JuiceandToya'), length: 2097, note: 'คลิปเซอร์กิตทั้งตัวแบบทั่วไป ไม่ใช่คลาส Synergy 360 ของยิม' },
  'Yoga': { id: '6hZIzMpHl-c', title: '30 min Beginner Yoga - Full Body Yoga Stretch', channel: 'Yoga with Kassandra', channelUrl: yt('yogawithkassandra'), length: 1805 },
  'Pilates': { id: 'wtVyZmHnlxM', title: '30 MIN PILATES WORKOUT · Beginner to Moderate', channel: 'Move With Nicole', channelUrl: yt('MoveWithNicole'), length: 1819 },
  'Yoga Fly': { id: 'hVOCiaeSuNc', title: '10 Minute Aerial Yoga Beginner\'s Flow', channel: 'Aerial Yoga Life', channelUrl: yt('aerialyogalife'), length: 710, note: 'ต้องมีผ้าโยคะที่ติดตั้งโดยยิม · ดูเพื่อรู้จักท่าก่อนเข้าคลาส' },
  'Mix Dance': { id: 'zmxPXaeEXBU', title: '30 Min Dance Workout · Knee Friendly · No Jumping', channel: 'BurpeeGirl', channelUrl: yt('BurpeeGirlLiss'), length: 2137 },
  'K-Pop': { id: 'R8GX6hpelyA', title: '30-Min K-POP Dance Workout (Beginner)', channel: 'StepUhm', channelUrl: yt('StepUhm'), length: 1784 },
  'BODYPUMP': { id: 'UaSjc1jXhGk', title: '20 Min FULL BODY STRENGTH Workout At Home | BODYPUMP', channel: 'Les Mills', channelUrl: yt('lesmills'), length: 1273, note: 'คลิปทางการจาก Les Mills' },
  'Core Abs': { id: '3oeimlA6s68', title: '20 Min ABS WORKOUT at Home [No Equipment]', channel: 'Caroline Girvan', channelUrl: yt('CarolineGirvan'), length: 1256 },
  'Fitball': { id: 'tt9SwcgDsXU', title: 'Total Body Stability Ball Workout', channel: 'Heather Robertson', channelUrl: yt('Heatherrobertsoncom'), length: 1994 },
  'TRX': { id: 'VuI393nVoGY', title: 'TRX Workout 25 Minute Full Body Flow', channel: 'TRX Training', channelUrl: yt('TRXtraining'), length: 1500, note: 'คลิปทางการจาก TRX' },
};
const classVideoDefault = typeof danceClass === 'object' ? { ...danceClass } : null;
function classVideoFor(o) {
  const v = o && classVideos[o.name];
  if (!v) return classVideoDefault;
  const warm = Math.round(Math.min(300, v.length * 0.12)), cool = Math.round(v.length - Math.min(300, v.length * 0.12));
  return { ...v, segments: [
    { from: 0, name: 'วอร์มอัป', detail: 'ขยับเบา ๆ ตามผู้สอน', icon: 'flame' },
    { from: warm, name: 'ช่วงหลัก', detail: 'ทำตามคลาส · ลดความแรงได้ตลอด', icon: 'bolt' },
    { from: cool, name: 'คูลดาวน์', detail: 'ลดจังหวะ หายใจ ยืดเหยียด', icon: 'wave' },
  ] };
}
function classVideoName(o) { return o ? o.name.replace(/<[^>]*>/g, '') : 'คลาสเต้น'; }
// ใช้คลิปของคลาสที่เลือกอยู่ (danceClass เป็นอ็อบเจ็กต์ที่ danceclass.js อ่านทุกครั้ง จึงเปลี่ยนค่าในนั้นได้)
function useClassVideo() {
  if (typeof danceClass !== 'object') return null;
  const o = programs.dance.options[state.option], v = classVideoFor(o);
  if (v) { delete danceClass.note; Object.assign(danceClass, v); }
  return o;
}
if (typeof danceClassCard === 'function' && typeof danceClass === 'object') {
  danceClassCard = function () {
    const o = useClassVideo();
    return `<section class="flow-card dance-class-card"><div class="flow-card-head"><span class="eyebrow">คลาสเต็ม · ${esc(classVideoName(o))}</span><small class="dc-src">${icon('play')}${esc(danceClass.channel)}</small></div>
      <button type="button" class="button button-accent" data-dance-class>${icon('play')} ${Math.round(danceClass.length / 60)} นาที</button></section>`;
  };
  // ให้คลิปตรงกับคลาสก่อนตัวจัดการคลิกของ danceclass.js ทำงาน
  document.addEventListener('click', e => { if (e.target.closest('[data-dance-class]')) useClassVideo(); }, true);
  if (typeof danceClassTraining === 'function') {
    const baseTraining = danceClassTraining;
    danceClassTraining = function () {
      baseTraining();
      const o = programs.dance.options[state.option];
      if (training?.steps?.[0]) training.steps[0].move.name = `คลาส ${classVideoName(o)} · ${danceClass.channel}`;
    };
  }
  if (typeof flowPages !== 'undefined' && flowPages.danceClass) {
    const basePage = flowPages.danceClass;
    flowPages.danceClass = function () {
      const o = programs.dance.options[state.option];
      let html = basePage().replace('คลาสเต้น 30 นาที', `คลาส ${esc(classVideoName(o))} · ${Math.round(danceClass.length / 60)} นาที`);
      if (o?.category && o.category !== 'dance') html = html.replace('เต้นเสร็จ · บันทึกผล', 'ฝึกเสร็จ · บันทึกผล');
      if (danceClass.note) html = html.replace('<div class="dc-now"', `<p class="caption class-video-note">${esc(danceClass.note)}</p><div class="dc-now"`);
      return html;
    };
  }
}
(function classCategoryStyle() {
  const css = Object.entries(classCategories).map(([k, c]) => `.class-cat-${k}{background:${c.color}}`).join('');
  const el = document.createElement('style');
  el.textContent = `.class-group-head{display:flex;flex-direction:column;gap:.1em;margin:1.1em 0 .35em}.class-group-head:first-child{margin-top:0}.class-group-head small{opacity:.7;font-size:.82em}.class-kit{display:inline-block;opacity:.85;font-weight:600}.class-cat{display:inline-block;padding:0 .45em;border-radius:.35em;color:#fff;font-size:.78em;font-weight:700;line-height:1.5;vertical-align:.05em;letter-spacing:.02em}${css}`;
  document.head.appendChild(el);
})();
