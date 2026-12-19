'use strict';

const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-7z"/>',
  dumbbell: '<path d="M6 7v10M3 9.5v5M18 7v10m3-7.5v5M6 12h12"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  ball: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  prev: '<path d="M18 6 9 12l9 6zM6 6v12"/>',
  skip: '<path d="m6 6 9 6-9 6zM18 6v12"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  sprout: '<path d="M12 21v-8"/><path d="M12 13c0-4-3-6-7-6 0 4 3 6 7 6z"/><path d="M12 11c0-3 2-5 6-5 0 3-2 5-6 5z"/>',
  trendUp: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  medal: '<circle cx="12" cy="15" r="5"/><path d="M8.5 11 6 3h4l2 5 2-5h4l-2.5 8"/>',
  flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-3 5-3 8a6 6 0 0 0 6 6z"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  kettlebell: '<path d="M9 8a3 3 0 0 1 6 0"/><path d="M8 8h8l1.5 2.5a6 6 0 1 1-11 0z"/>',
  ban: '<circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/>',
  walk: '<circle cx="13" cy="4" r="2"/><path d="m9 21 2-6 3 3v3M10 9l3-2 3 4 3 1M11 15l-1-5-3 3"/>',
  run: '<circle cx="15" cy="4" r="2"/><path d="m5 21 4-5 3 2 1-5M8 10l3-3h4l2 4 3 1M13 13l-2 2"/>',
  home: '<path d="m3 11 9-7 9 7"/><path d="M5 10v10h14V10"/>',
  quiet: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="m17 9 4 6m0-6-4 6"/>',
  fist: '<path d="M7 12V9a1.5 1.5 0 0 1 3 0v1m0-2a1.5 1.5 0 0 1 3 0v2m0-1a1.5 1.5 0 0 1 3 0v2m0 0a1.5 1.5 0 0 1 3 0v3a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6v-2"/>',
  wave: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
  split: '<path d="M12 3v18M5 7h4M5 12h4M15 7h4M15 12h4"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4m8-4v4"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  female: '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>',
  male: '<circle cx="10" cy="14" r="5"/><path d="m14 10 6-6M15 4h5v5"/>',
  faceEasy: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M8.5 14a4 4 0 0 0 7 0"/>',
  faceOk: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M9 15h6"/>',
  faceHard: '<circle cx="12" cy="12" r="8.5"/><path d="M9 10h.01M15 10h.01M8.5 16a4 4 0 0 1 7 0"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
  mat: '<rect x="3" y="9" width="18" height="6" rx="3"/>',
  racket: '<ellipse cx="10" cy="9" rx="5" ry="6"/><path d="m13 14 6 6"/>',
  bench: '<path d="M3 10h18M6 10v8M18 10v8"/>',
  pulley: '<path d="M5 3v18M19 3v18M5 5h14M12 5v6M9 11h6"/>',
  step: '<path d="M3 18h18v-5H3z"/>',
  wall: '<rect x="3" y="4" width="18" height="16"/><path d="M3 9h18M3 14h18M9 4v5M15 9v5M9 14v6"/>',
  chair: '<path d="M7 3v18M7 12h10v9M17 12V3"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6a7 7 0 0 0 0 2.4l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6A7 7 0 0 0 19 12z"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 8 2.5 8h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  ruler: '<path d="m3 17 14-14 4 4L7 21z"/><path d="m7 13 2 2m1-5 2 2m1-5 2 2"/>',
  idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16a3 3 0 0 1 6 0M14 10h4M14 14h4"/>',
  crown: '<path d="m3 8 4 4 5-6 5 6 4-4-2 11H5z"/>',
  logout: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>',
  camera: '<path d="M4 7h3l2-3h6l2 3h3v13H4z"/><circle cx="12" cy="13" r="4"/>',
  swap: '<path d="m17 3 3 3-3 3M20 6H8M7 21l-3-3 3-3M4 18h12"/>',
  grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18M3 9h18M3 15h18"/>',
  line: '<path d="M12 3v18"/><rect x="3" y="3" width="18" height="18" rx="2"/>',
  noline: '<rect x="3" y="3" width="18" height="18" rx="2"/>',
  axis: '<path d="M12 3v18M4 9h16"/><path d="m7 19 10-10"/>',
  rotate: '<rect x="3" y="7" width="14" height="10" rx="2"/><path d="M19 5a4 4 0 0 1 2 4m0 0-2-1m2 1 1-2"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.5-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  camPhoto: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.5-4.5"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  mirror: '<path d="M12 3v18M8 7 4 12l4 5M16 7l4 5-4 5"/>',
  drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  wheat: '<path d="M12 21V8M12 8c-3 0-4-2-4-5 3 0 4 2 4 5zm0 0c3 0 4-2 4-5-3 0-4 2-4 5zM12 14c-3 0-4-2-4-5 3 0 4 2 4 5zm0 0c3 0 4-2 4-5-3 0-4 2-4 5z"/>',
  egg: '<path d="M12 3c3.5 0 6 5 6 10a6 6 0 0 1-12 0c0-5 2.5-10 6-10z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  sunrise: '<path d="M4 18h16M7 18a5 5 0 0 1 10 0M12 4v5m-6 1 1.5 1.5M18 10l-1.5 1.5M9 7l3-3 3 3"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  apple: '<path d="M12 7c-2-2-6-1.5-6 3.5 0 4 3 9.5 6 8 3 1.5 6-4 6-8C18 5.5 14 5 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
  sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M3 11h18v6H3zM5 17v2m14-2v2"/>',
  scale: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 9a4 4 0 0 1 6 0l-2 2"/>',
  cake: '<path d="M4 21h16v-8H4zM4 16c2 1 4 1 6 0s4-1 6 0 3 1 4 0M12 13V9m0-3v.01"/>',
  height: '<path d="M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4"/>',
  trendDown: '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
  equal: '<path d="M5 9h14M5 15h14"/>',
  chartBar: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>',
  weightKg: '<path d="M6 8h12l2 12H4z"/><path d="M9 8a3 3 0 0 1 6 0"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  flag: '<path d="M5 21V4h11l-1.5 4L16 12H5"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  alert: '<path d="M12 4 3 20h18z"/><path d="M12 10v4m0 3h.01"/>',
  repeat: '<path d="m17 3 3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3m16-2v2a3 3 0 0 1-3 3H4"/>',
};
function chip(symbol, text, extra = '') {
  return `<span class="chip${extra ? ' ' + extra : ''}">${symbol ? icon(symbol) : ''}${text}</span>`;
}

const programs = {
  strength: {
    title: 'เวทเทรนนิ่ง', english: 'STRENGTH', photo: 'strength-card.jpg', symbol: 'dumbbell',
    description: 'ฝึกตามตาราง บันทึกน้ำหนักทุกเซ็ต',
    select: 'เลือกตารางฝึก',
    options: [
      { name: 'ฝึกทั่วร่างกาย', detail: 'ขา · ดัน · ดึง · แกนกลาง', split: 'full' },
      { name: 'ฝึกร่างกายส่วนบน', detail: 'ดันและดึง · ไหล่และแขน', split: 'upper' },
      { name: 'ฝึกร่างกายส่วนล่าง', detail: 'ต้นขา · สะโพก · น่อง', split: 'lower' },
      { name: 'Push · วันดัน', detail: 'อก · ไหล่ · หลังแขน', split: 'push' },
      { name: 'Pull · วันดึง', detail: 'หลัง · หน้าแขน', split: 'pull' },
    ],
  },
  dance: {
    title: 'เต้นและคาร์ดิโอ', english: 'DANCE CARDIO', photo: 'dance.jpg', symbol: 'music',
    description: 'วอร์ม เต้นตามคลาส แล้วคูลดาวน์', select: 'เลือกคลาส',
    options: [
      { name: 'ซุมบ้า', detail: 'ขยับตามจังหวะละติน', bpm: 106, routine: [["warm"],["march","salsa","merengue","cumbia","stomp","zumbaEight","zumba"],["cool"]] },
      { name: 'ฮิปฮอป', detail: 'เริ่มจากจังหวะและการถ่ายน้ำหนัก', bpm: 92, routine: [["warm"],["bounce","rock","stepTouch","twoStep","runningMan","hiphopEight","hiphop"],["cool"]] },
      { name: 'ป๊อปปิ้ง', detail: 'ฝึกจับจังหวะและการแยกส่วนของร่างกาย', bpm: 100, routine: [["warm"],["armPop","chestPop","neckPop","legPop","armWave","poppingEight","popping"],["cool"]] },
      { name: 'BODYCOMBAT', detail: 'คาร์ดิโอแบบคลาสกลุ่ม · ฝึกตามผู้สอน 15 นาที', bpm: 120, routine: [["warm"],["guard","jab","cross","hook","uppercut","frontKick","combatEight","combat"],["shoulder"]] },
    ],
  },
  sport: {
    title: 'กีฬาเฉพาะทาง', english: 'SPORT SPECIFIC', photo: 'sport.jpg', symbol: 'ball',
    description: 'ฝึกให้ตรงกับกีฬาที่เล่น', select: 'เลือกชนิดกีฬา',
    options: [
      { path: 'running', name: 'วิ่ง 5 กม.', detail: 'ความทนทานและการคุมจังหวะ', drill: 'ฝึกวิ่งตามจังหวะ', routine: [["swing","walk"],["run"],["easy","cool"]], secondsByMove: { swing: 60, cool: 120 } },
      { path: 'football', name: 'ฟุตบอล', detail: 'การเร่งความเร็วและเปลี่ยนทิศทาง', drill: 'ฝึกเคลื่อนที่และคุมบอล', routine: [["swing"],["ball"],["cool"]] },
      { path: 'basketball', name: 'บาสเกตบอล', detail: 'การเคลื่อนที่และการทรงตัว', drill: 'ฝึกเลี้ยงบอลและเปลี่ยนทิศทาง', routine: [["swing"],["dribble"],["cool"]] },
      { path: 'padel', name: 'พาเดล', detail: 'ความคล่องตัวและการตีโต้', drill: 'ฝึกฟุตเวิร์กและตีโต้', routine: [["swing"],["paddle"],["cool"]] },
      { path:'muayThai', name:'มวยไทย', detail:'เตรียมตัวก่อนเรียนกับโค้ช', drill:'ฝึกทรงตัวและรู้จักบทเรียน' },
      { path:'waterSki', name:'สกีน้ำ', detail:'เรียนรู้ความปลอดภัยและจำลองบนบก', drill:'ฝึกเตรียมตัวบนบก' },
    ],
  },
};

const lengths = [
  { name: '7 วัน', detail: 'เตรียมตัวเร่งรัด', days: 7 },
  { name: '15 วัน', detail: 'เพิ่มเวลาฝึกทักษะ', days: 15 },
  { name: '1 เดือน', detail: 'ฝึกเป็นรอบต่อเนื่อง', days: 30 },
];

const plans = { monthly: 'รายเดือน', yearly: 'รายปี' };
const dayMs = 86_400_000;
const storageKey = 'gymwork-ui-v1';
const main = document.querySelector('main');
const dateFormat = new Intl.DateTimeFormat('th-TH', { dateStyle: 'medium' });
const todayFormat = new Intl.DateTimeFormat('th-TH', { weekday: 'long', day: 'numeric', month: 'long' });
const state = { page: 'home', strengthLevel: 'beginner', mode: 'strength', option: 0, length: 0, courtMinutes: 10, day: 1, last: null, ...readSaved() };

let audioContext = null;

function readSaved() {
  const empty = { sessions: [], membership: {} };
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (!data || !Array.isArray(data.sessions)) return empty;
    const sessions = data.sessions.filter((session) => session && Object.hasOwn(programs, session.mode)
      && programs[session.mode].options[session.option] && Number.isFinite(session.date)
      && Number.isFinite(session.minutes) && Number.isFinite(session.weight)
      && Number.isFinite(session.reps) && Number.isFinite(session.day));
    return { sessions, membership: data.membership || {} };
  } catch {
    return empty;
  }
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ sessions: state.sessions, membership: state.membership }));
  } catch {
    throw new Error('บันทึกข้อมูลในเครื่องไม่สำเร็จ');
  }
}

/* ไอคอนกล้ามเนื้อ: รูปคนหนึ่งตัว ไฮไลต์ส่วนที่เลือกด้วยสีเน้น */
function bodyIcon(region) {
  const hi = {
    chest: '<rect x="8.6" y="7.6" width="6.8" height="2.6" rx="1"/>',
    back: '<path d="M9 7.6h6l-1 5H10z"/>',
    shoulder: '<circle cx="8" cy="7.6" r="1.6"/><circle cx="16" cy="7.6" r="1.6"/>',
    arms: '<path d="M7.6 8.2 5.4 13.4l1.2.5 2.2-5.2zM16.4 8.2l2.2 5.2-1.2.5-2.2-5.2z"/>',
    legs: '<path d="M9.2 14.4h1.8l-.5 6.6H9zM13 14.4h1.8l.2 6.6h-1.5z"/>',
    glutes: '<rect x="9" y="12.6" width="6" height="2.6" rx="1.2"/>',
    core: '<rect x="9.3" y="10.4" width="5.4" height="3" rx="1"/>',
  }[region] || '';
  return `<svg class="icon body-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="4" r="2"/><path d="M8 7h8l-1 7H9z"/><path d="m8 7-3 6m11-6 3 6M10 14l-.6 7M14 14l.6 7"/><g class="body-hi" stroke="none">${hi}</g></svg>`;
}
/* การ์ดไอคอน: กดได้ทั้งใบ ใช้ radio/checkbox ซ่อนไว้ข้างใน
   items: [value, label, iconName หรือ svg, small?] */
function tiles(name, items, selected, multi = false, extra = '') {
  const picked = [].concat(selected ?? []).map(String);
  return `<div class="tiles${extra ? ' ' + extra : ''}">${items.map(([value, label, ic, small]) => `<label class="tile"><input type="${multi ? 'checkbox' : 'radio'}" name="${name}" value="${value}" ${picked.includes(String(value)) ? 'checked' : ''}><span class="tile-icon">${String(ic).startsWith('<svg') ? ic : icon(ic)}</span><span class="tile-label">${label}</span>${small ? `<small>${small}</small>` : ''}</label>`).join('')}</div>`;
}

function icon(name) {
  return `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

function button(label, data, style = 'accent', symbol = '') {
  return `<button type="button" class="button button-${style}" ${data}>${label}${symbol ? icon(symbol) : ''}</button>`;
}

function heading(title, kicker = '', description = '', previous = '') {
  const backLabel = 'ย้อนกลับ';
  return `${previous ? `<button type="button" class="back" data-nav="${previous}" data-back>${icon('back')}${backLabel}</button>` : ''}
    <header class="page-heading">${kicker ? `<div class="eyebrow">${kicker}</div>` : ''}<h1>${title}</h1>${description ? `<p>${description}</p>` : ''}</header>`;
}

function photo(program, mode) {
  return `<span class="program-photo" data-mode="${mode}"><img src="assets/${program.photo}" alt="" loading="lazy"></span>`;
}

function aside() {
  const program = programs[state.mode];
  return `<aside class="panel mode-aside">${photo(program, state.mode)}<div><p>${program.description}</p></div></aside>`;
}

function programRows() {
  return Object.entries(programs).map(([key, program]) => `<button type="button" class="program-card" data-mode-choice="${key}">
    <span class="program-content">
      <span class="program-badge">${icon(program.symbol)}</span>
      <span class="program-name"><span class="program-th">${program.title}</span></span>
      <span class="program-go" aria-hidden="true">${icon('arrow')}</span>
    </span>
    ${photo(program, key)}
  </button>`).join('');
}

function home() {
  return `<div class="page dashboard">
    <header class="page-heading today-heading"><p>${todayFormat.format(new Date())}</p><h1>วันนี้</h1></header>
    <div class="dashboard-grid">
      <section class="feature" aria-labelledby="feature-title">
        <img class="feature-image" src="assets/strength.jpg" alt="" fetchpriority="high">
        <div class="feature-content">${heroContent()}</div>
      </section>
      <section class="dashboard-progress" aria-labelledby="dashboard-week">
        <div class="section-heading"><h2 id="dashboard-week">สัปดาห์นี้</h2>${button('ดูสถิติ', 'data-nav="history"', 'link', 'arrow')}</div>
        ${weeklyCard()}
        ${typeof beginnerCorner==='function'?beginnerCorner():''}
      </section>
      <section class="dashboard-programs" aria-labelledby="dashboard-programs">
        <div class="section-heading"><h2 id="dashboard-programs">เลือกโหมดออกกำลังกาย</h2></div>
        <div class="program-grid">${programRows()}</div>
      </section>
      <div class="dashboard-food">${nutritionCard(localDay(new Date()),'อาหารวันนี้',true)}</div>
      <section class="dashboard-recent" aria-labelledby="dashboard-recent">
        <div class="section-heading"><h2 id="dashboard-recent">การฝึกล่าสุด</h2></div>
        <div class="panel recent-panel">${activityList(state.sessions.slice(0, 2)) || '<p class="caption">ยังไม่มีการฝึก</p>'}</div>
      </section>
    </div>
  </div>`;
}

/* แผนถัดไปของผู้ใช้: โหมดที่ฝึกล่าสุด หรือโหมดที่ตอบคำถามไว้แล้ว */
function heroPlan() {
  const f = person.flow || {}, real = state.sessions.find(s => !s.example);
  const ready = m => m === 'strength' ? !!f.strength : m === 'dance' ? !!f.dance : m === 'sport' && real?.mode === 'sport' && !!programs.sport.options[real.option];
  const mode = [real?.mode, 'strength', 'dance'].find(m => m && ready(m));
  if (!mode || !person.body) return null;
  const option = mode === 'strength' ? splitOption[strengthToday()]
    : mode === 'dance' ? (Number.isInteger(f.dance.style) ? f.dance.style : real?.mode === 'dance' ? real.option : 0) : real.option;
  const minutes = mode === 'sport' ? 0 : Math.round(planSeconds(routineFor(mode, option)) / 60);
  return { mode, option, minutes };
}
function heroContent() {
  const p = heroPlan();
  if (!p) return `<h2 id="feature-title">เริ่มฝึกครั้งแรก</h2>${button('เลือกโหมด', 'data-hero="pick"', 'accent', 'arrow')}`;
  return `<p class="feature-kicker">${programs[p.mode].title}${p.minutes ? ' · ' + p.minutes + ' นาที' : ''}</p>
    <h2 id="feature-title">${programs[p.mode].options[p.option].name}</h2>${button('เริ่มฝึก', `data-hero="${p.mode}"`, 'accent', 'play')}`;
}

function programsPage() {
  return `<div class="page">${heading('เลือกโหมดออกกำลังกาย')}
    <div class="program-grid all-programs">${programRows()}</div></div>`;
}

function options(name, list, selected, inline = false) {
  return `<div class="options${inline ? ' options-inline' : ''}">${list.map((item, index) => `<label class="option">
      <input type="radio" name="${name}" value="${index}" ${index === selected ? 'checked' : ''}>
      <span><strong>${item.name}</strong><small>${item.detail}</small></span>${name==='option' ? chip('clock', Math.max(1, Math.round(planSeconds(routineFor(state.mode,index)) / 60)) + ' นาที', 'chip-end') : ''}
    </label>`).join('')}</div>`;
}

function setup() {
  const program = programs[state.mode];
  return `<div class="page">${heading(program.title, '', '', state.setupFrom)}
    <div class="work-grid">
      <form class="panel" id="setup-form">
        ${typeof flowSetupCard==='function'?flowSetupCard():''}
        ${state.mode==='strength'?`<fieldset class="form-group"><legend>ระดับการฝึก</legend>${tiles('strengthLevel', Object.entries(strengthLevels).filter(([k])=>k==='beginner'||!bodyRedFlag()).map(([k,v])=>[k,v,k==='beginner'?'sprout':'trendUp']), state.strengthLevel, false, 'tiles-2')}<div class="chip-row">${chip('dumbbell', esc((person.equipment||[]).join(' · ')||'น้ำหนักตัว'))}</div></fieldset>`:''}
        <fieldset class="form-group"><legend>${program.select}</legend>${options('option', program.options, state.option)}</fieldset>
        ${state.mode === 'sport' ? `<fieldset class="form-group"><legend>เลือกระยะเวลาเตรียมตัว</legend>${options('length', lengths, state.length, true)}
          <p class="notice" id="cycle-note" ${state.length === 2 ? '' : 'hidden'}>เกิน 1 เดือน วนแผนเดิมได้</p></fieldset>` : ''}
        <div class="section-actions"><button class="button button-accent" type="submit">${state.mode === 'sport' ? 'ดูตารางฝึก' : 'ไปหน้าฝึก'}${icon('arrow')}</button>
        ${state.mode==='strength'?act('ดูคลังท่าเวททั้งหมด','library','soft'):''}</div>
      </form>
      ${aside()}
    </div></div>`;
}

function sessionDetails(session) {
  if (session.mode === 'strength') return ` · น้ำหนักรวม ${volume(session)} กก. × ครั้ง`;
  if (session.mode === 'sport') return ` · วันที่ ${session.day}`;
  return '';
}

function weekStats() {
  const labels = ['จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.', 'อา.'];
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const todayIndex = (start.getDay() + 6) % 7;
  start.setDate(start.getDate() - todayIndex);
  const days = labels.map((label, index) => {
    const from = new Date(start);
    from.setDate(start.getDate() + index);
    const to = new Date(from);
    to.setDate(from.getDate() + 1);
    const sessions = state.sessions.filter((session) => session.date >= from && session.date < to);
    return { label, count: sessions.length, minutes: sessions.reduce((total, session) => total + session.minutes, 0), isToday: index === todayIndex };
  });
  return {
    days,
    count: days.reduce((total, day) => total + day.count, 0),
    minutes: days.reduce((total, day) => total + day.minutes, 0),
  };
}

function weeklyCard() {
  const { days, count, minutes } = weekStats();
  const max = Math.max(30, ...days.map((day) => day.minutes));
  const bars = days.map((day) => `<li aria-label="${day.label} ${day.minutes} นาที"${day.isToday ? ' aria-current="date"' : ''} title="${day.label} ${day.minutes} นาที">
    <span class="day-track" aria-hidden="true"><span class="day-fill${day.minutes ? ' has-value' : ''}" style="--day-height:${Math.round(day.minutes / max * 100)}%"></span></span>
    <span aria-hidden="true">${day.label}</span></li>`).join('');
  const goal = Math.max(1, (typeof person !== 'undefined' && person.available?.length) || 3);
  const percent = Math.min(100, Math.round(count / goal * 100));
  return `<div class="panel week-panel">
    <div class="week-head"><div class="week-ring" style="--week-progress:${percent}%" role="img" aria-label="ฝึกแล้ว ${count} จาก ${goal} ครั้งที่ตั้งเป้าในสัปดาห์นี้"><div><strong>${percent}%</strong><small>${count}/${goal} ครั้ง</small></div></div>
    <div class="week-metrics"><div>${icon('bolt')}<strong>${count}</strong><span>ครั้ง</span></div><div>${icon('clock')}<strong>${minutes}</strong><span>นาที</span></div></div></div>
    ${minutes>0?`<ol class="week-bars" aria-label="นาทีที่ฝึกในแต่ละวัน">${bars}</ol>`:'<p class="caption chart-empty">สัปดาห์นี้ยังไม่ได้ฝึก</p>'}
  </div>`;
}

function stats() {
  const { count, minutes } = weekStats();
  return `<div class="stats">
    <div class="stat"><strong>${count}</strong><span>ครั้งในสัปดาห์นี้</span></div>
    <div class="stat"><strong>${minutes}</strong><span>นาทีในสัปดาห์นี้</span></div>
    <div class="stat"><strong>${state.sessions.length}</strong><span>ครั้งทั้งหมด</span></div>
  </div>`;
}

function membershipStatus() {
  if (Object.hasOwn(plans, state.membership.plan)) return `สมาชิก${plans[state.membership.plan]} (ตัวอย่าง)`;
  if (!state.membership.trialEnd) return 'ยังไม่เริ่มทดลอง';
  if (Date.now() >= state.membership.trialEnd) return 'หมดอายุ';
  return `กำลังทดลอง · เหลือ ${Math.ceil((state.membership.trialEnd - Date.now()) / dayMs)} วัน`;
}

function trialExpired() {
  return !Object.hasOwn(plans, state.membership.plan) && Boolean(state.membership.trialEnd)
    && Date.now() >= state.membership.trialEnd;
}

function summary() {
  const session = state.last;
  const program = programs[session.mode];
  return `<div class="page">${heading('สรุปผลการฝึก', '', `${typeof sessionTitle==='function'?sessionTitle(session):program.options[session.option].name} · ${sessionPlanText(session)}ฝึกจริง ${session.minutes} นาที${sessionDetails(session)}`, 'home')}
    <div class="work-grid">
      ${typeof flowSummaryNote==='function'?flowSummaryNote(session):''}${session.mode==='strength'?strengthSummary(session):''}${typeof nextWorkoutCard==='function'?nextWorkoutCard(session):''}
      <section class="panel"><h2>พัฒนาการของคุณ</h2>${stats()}
        <p class="notice">${membershipStatus()}</p>
        <div class="button-row">${trialExpired() ? button('ดูแผนสมาชิก', 'data-nav="membership"', 'accent', 'arrow') : button('กลับหน้าหลัก', 'data-nav="home"', 'accent', 'arrow')}
        ${isCourt(session.mode,session.option)&&!session.flow?act('พร้อมลงสนามแล้วหรือยัง','court-ready','soft'):''} ${button('ดูประวัติการฝึก', 'data-nav="history"', 'soft')}</div>
      </section>
      ${nutritionCard(localDay(session.date),'อาหารวันที่ฝึก',true)}
    </div></div>`;
}
