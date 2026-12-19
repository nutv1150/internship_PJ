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
  { category: 'cardio', name: 'Step Begin', detail: 'สเต็ปมือใหม่ · ก้าวขึ้นลงตามจังหวะ', bpm: 124, routine: [["warm"],["march","stepTouch","stepup","twoStep","calf"],["cool"]] },
  { category: 'cardio', name: 'BODYSTEP', detail: 'Les Mills · คาร์ดิโอบนสเต็ป', bpm: 128, routine: [["warm"],["march","stepup","stepTouch","lunge","runHighKnees"],["quadStretch"]] },
  { category: 'cardio', name: 'Bike Tour', detail: 'ปั่นจักรยานในร่ม · เตรียมขาและสะโพก', bpm: 120, routine: [["swing"],["march","runHighKnees","squat","calf","stepup"],["quadStretch","hamStretch"]] },
  { category: 'cardio', name: 'Synergy 360', detail: 'เซอร์กิตทั้งตัว · สลับคาร์ดิโอกับแรงต้าน', bpm: 120, routine: [["warm"],["squat","kneePush","lunge","selfRow","plank","runHighKnees"],["cool"]] },
  // Mind&Body
  { category: 'mind', name: 'Yoga', detail: 'โยคะ · ยืดเหยียด หายใจ และทรงตัว', bpm: 60, routine: [["warm"],["backStretch","chestStretch","hipStretch","hamStretch","quadStretch","bird"],["cool"]] },
  { category: 'mind', name: 'Pilates', detail: 'พิลาทิส · คุมแกนกลางและท่าทาง', bpm: 60, routine: [["warm"],["deadbug","bird","bridge","plank","proneW"],["backStretch"]] },
  { category: 'mind', name: 'Yoga Fly', detail: 'โยคะบนผ้า · เตรียมแรงไหล่และแกนกลางบนพื้นก่อน', bpm: 60, routine: [["shoulder"],["proneW","plank","bridge","backStretch","hipStretch"],["cool"]] },
  // Dance
  { category: 'dance', name: 'Mix Dance', detail: 'เต้นรวมหลายสไตล์ · ก้าวพื้นฐานก่อน', bpm: 110, routine: [["warm"],["march","stepTouch","merengue","salsa","twoStep","bounce"],["cool"]] },
  { category: 'dance', name: 'K-Pop', detail: 'เต้นเคป๊อป · จังหวะ แขน และการถ่ายน้ำหนัก', bpm: 115, routine: [["warm"],["bounce","stepTouch","armWave","armPop","twoStep","rock"],["cool"]] },
  // Strength
  { category: 'strength', name: 'BODYPUMP', detail: 'Les Mills · เวทเบาครั้งเยอะทั้งตัว', bpm: 110, routine: [["warm"],["goblet","bench","row","lunge","press","curl","extension"],["chestStretch"]] },
  { category: 'strength', name: 'Core Abs', detail: 'หน้าท้องและแกนกลาง', bpm: 90, routine: [["warm"],["plank","deadbug","bird","bridge","twist"],["backStretch"]] },
  { category: 'strength', name: 'Fitball', detail: 'ฝึกกับบอลลูกใหญ่ · ซ้อมท่าบนพื้นก่อน', bpm: 90, routine: [["hipCircle"],["squat","bridge","deadbug","bird","plank"],["backStretch"]] },
  { category: 'strength', name: 'TRX', detail: 'ฝึกสายแขวน · เริ่มจากท่าน้ำหนักตัว', bpm: 90, routine: [["shoulder"],["selfRow","kneePush","squat","lunge","plank"],["chestStretch"]] },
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
// การ์ดคลาสเต้นเต็ม 30 นาที แสดงเฉพาะคลาสหมวดเต้น
if (typeof danceClassCard === 'function') {
  const baseDanceClassCard = danceClassCard;
  danceClassCard = function () {
    const o = programs.dance.options[state.option];
    return !o || !o.category || o.category === 'dance' ? baseDanceClassCard() : '';
  };
}
(function classCategoryStyle() {
  const css = Object.entries(classCategories).map(([k, c]) => `.class-cat-${k}{background:${c.color}}`).join('');
  const el = document.createElement('style');
  el.textContent = `.class-cat{display:inline-block;padding:0 .45em;border-radius:.35em;color:#fff;font-size:.78em;font-weight:700;line-height:1.5;vertical-align:.05em;letter-spacing:.02em}${css}`;
  document.head.appendChild(el);
})();
