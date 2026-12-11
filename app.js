'use strict';

const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6 6-6-6 6-6"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  play: '<path d="m8 5 12 7-12 7z"/>',
  pause: '<path d="M9 5v14m6-14v14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  bolt: '<path d="m13 2-8 12h6l-1 8 9-12h-7z"/>',
};

const programs = {
  strength: {
    title: 'เวทเทรนนิ่ง', english: 'STRENGTH', photo: 'strength-card.jpg',
    description: 'เลือกตารางฝึก แล้วบันทึกน้ำหนักและจำนวนครั้ง',
    select: 'เลือกตารางฝึก',
    options: [
      { name: 'ฝึกทั่วร่างกาย', detail: 'ขา · ดัน · ดึง · แกนกลาง', split: 'full' },
      { name: 'ฝึกร่างกายส่วนบน', detail: 'ดันและดึง · ไหล่และแขน', split: 'upper' },
      { name: 'ฝึกร่างกายส่วนล่าง', detail: 'ต้นขา · สะโพก · น่อง', split: 'lower' },
    ],
  },
  dance: {
    title: 'เต้นและคาร์ดิโอ', english: 'DANCE CARDIO', photo: 'dance.jpg',
    description: 'วอร์มร่างกาย เปิดคลาสที่ชอบ แล้วคูลดาวน์', select: 'เลือกคลาส',
    options: [
      { name: 'ซุมบ้า', detail: 'ขยับตามจังหวะละติน', bpm: 106, routine: [["warm"],["march","salsa","merengue","cumbia","stomp","zumbaEight","zumba"],["cool"]] },
      { name: 'ฮิปฮอป', detail: 'เริ่มจากจังหวะและการถ่ายน้ำหนัก', bpm: 92, routine: [["warm"],["bounce","rock","stepTouch","twoStep","runningMan","hiphopEight","hiphop"],["cool"]] },
      { name: 'ป๊อปปิ้ง', detail: 'ฝึกจับจังหวะและการแยกส่วนของร่างกาย', bpm: 100, routine: [["warm"],["armPop","chestPop","neckPop","legPop","armWave","poppingEight","popping"],["cool"]] },
      { name: 'BODYCOMBAT', detail: 'คาร์ดิโอแบบคลาสกลุ่ม · ฝึกตามผู้สอน 15 นาที', bpm: 120, routine: [["warm"],["guard","jab","cross","hook","uppercut","frontKick","combatEight","combat"],["shoulder"]] },
    ],
  },
  sport: {
    title: 'กีฬาเฉพาะทาง', english: 'SPORT SPECIFIC', photo: 'sport.jpg',
    description: 'วางแผนฝึกให้ตรงกับกีฬาและเวลาเตรียมตัว', select: 'เลือกชนิดกีฬา',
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
  return `<aside class="panel mode-aside">${photo(program, state.mode)}<div><span class="program-en">${program.english}</span><p>${program.description}</p></div></aside>`;
}

function programRows() {
  return Object.entries(programs).map(([key, program]) => `<button type="button" class="program-card" data-mode-choice="${key}">
    <span class="program-content">
      <span class="program-th">${program.title}</span>
      <span class="program-action">${program.select}${icon('arrow')}</span>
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
        <div class="feature-content"><h2 id="feature-title">เริ่มฝึกวันนี้</h2><p>เลือกการฝึกที่ตรงกับเป้าหมายของคุณ</p>
          ${button('เลือกโปรแกรม', 'data-nav="programs"', 'accent', 'arrow')}</div>
      </section>
      <section class="dashboard-progress" aria-labelledby="dashboard-week">
        <div class="section-heading"><h2 id="dashboard-week">สัปดาห์นี้</h2>${button('ดูสถิติ', 'data-nav="history"', 'link', 'arrow')}</div>
        ${weeklyCard()}
      </section>
      <section class="dashboard-programs" aria-labelledby="dashboard-programs">
        <div class="section-heading"><h2 id="dashboard-programs">เลือกโหมดออกกำลังกาย</h2></div>
        <div class="program-grid">${programRows()}</div>
      </section>
      <div class="dashboard-food">${nutritionCard(localDay(new Date()),'อาหารวันนี้',true)}</div>
      <section class="dashboard-recent" aria-labelledby="dashboard-recent">
        <div class="section-heading"><h2 id="dashboard-recent">การฝึกล่าสุด</h2></div>
        <div class="panel recent-panel">${activityList(state.sessions.slice(0, 2)) || '<p class="caption">ประวัติจะปรากฏที่นี่เมื่อบันทึกการฝึกครั้งแรก</p>'}</div>
      </section>
    </div>
  </div>`;
}

function programsPage() {
  return `<div class="page">${heading('เลือกโหมดออกกำลังกาย')}
    <div class="program-grid all-programs">${programRows()}</div></div>`;
}

function options(name, list, selected, inline = false) {
  return `<div class="options${inline ? ' options-inline' : ''}">${list.map((item, index) => `<label class="option">
      <input type="radio" name="${name}" value="${index}" ${index === selected ? 'checked' : ''}>
      <span><strong>${item.name}</strong><small>${item.detail}${name==='option' ? ' · แผนปกติ '+durationText(planSeconds(routineFor(state.mode,index))) : ''}</small></span>
    </label>`).join('')}</div>`;
}

function setup() {
  const program = programs[state.mode];
  return `<div class="page">${heading(program.title, program.english, '', state.setupFrom)}
    <div class="work-grid">
      <form class="panel" id="setup-form">
        ${state.mode==='strength'?`<fieldset class="form-group"><legend>ระดับการฝึก</legend><div class="options options-inline">${Object.entries(strengthLevels).map(([k,v])=>`<label class="option"><input type="radio" name="strengthLevel" value="${k}" ${state.strengthLevel===k?'checked':''}><strong>${v}</strong></label>`).join('')}</div><p class="caption">อุปกรณ์จากโปรไฟล์ · ${esc((person.equipment||[]).join(' · ')||'น้ำหนักตัว')}</p></fieldset>`:''}
        <fieldset class="form-group"><legend>${program.select}</legend>${options('option', program.options, state.option)}</fieldset>
        ${state.mode === 'sport' ? `<fieldset class="form-group"><legend>เลือกระยะเวลาเตรียมตัว</legend>${options('length', lengths, state.length, true)}
          <p class="notice" id="cycle-note" ${state.length === 2 ? '' : 'hidden'}>หากเตรียมตัวเกิน 1 เดือน สามารถวนแผนเดิมได้</p></fieldset>` : ''}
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
  return `<div class="panel week-panel">
    <div class="week-metrics"><div>${icon('bolt')}<strong>${count}</strong><span>ครั้ง</span></div><div>${icon('clock')}<strong>${minutes}</strong><span>นาที</span></div></div>
    ${minutes>0?`<ol class="week-bars" aria-label="นาทีที่ฝึกในแต่ละวัน">${bars}</ol>`:'<p class="caption chart-empty">ยังไม่มีเวลาฝึกที่บันทึกในสัปดาห์นี้</p>'}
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
  return `<div class="page">${heading('สรุปผลการฝึก', '', `${program.options[session.option].name} · ${sessionPlanText(session)}ฝึกจริง ${session.minutes} นาที${sessionDetails(session)}`, 'home')}
    <div class="work-grid">
      <section class="panel"><h2>พัฒนาการของคุณ</h2>${stats()}
        <p class="notice">${membershipStatus()}</p>
        <div class="button-row">${trialExpired() ? button('ดูแผนสมาชิก', 'data-nav="membership"', 'accent', 'arrow') : button('กลับหน้าหลัก', 'data-nav="home"', 'accent', 'arrow')}
        ${isCourt(session.mode,session.option)?act('พร้อมลงสนามแล้วหรือยัง','court-ready','soft'):''} ${button('ดูประวัติการฝึก', 'data-nav="history"', 'soft')}</div>
      </section>
      ${nutritionCard(localDay(session.date),'อาหารวันที่ฝึก',true)}
    </div></div>`;
}
