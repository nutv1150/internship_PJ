'use strict';

function esc(value) { return String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'); }
function act(text,key,style='accent') { return button(text,`data-act="${key}"`,style); }
function screen(title,body) {
  return `<div class="page narrow"><button type="button" class="back" data-act="back">${icon('back')}ย้อนกลับ</button>${heading(title)}<div class="stack">${body}</div></div>`;
}
function selectField(label,name,choices,selected) {
  return `<label class="field">${label}<select name="${name}" required><option value="">เลือก${label}</option>${choices.map(v=>`<option ${v===selected?'selected':''}>${v}</option>`).join('')}</select></label>`;
}
const survey = [
  ['goal','เป้าหมายการฝึก',['สร้างความแข็งแรง','เพิ่มความฟิต','เตรียมแข่งกีฬา'],false],
  ['level','ประสบการณ์',['เริ่มต้น','ฝึกเป็นครั้งคราว','ฝึกสม่ำเสมอ'],false],
  ['health','อาการบาดเจ็บหรือโรคประจำตัว',['ไม่มี','มีอาการบาดเจ็บ','มีโรคประจำตัว','ขอข้าม'],true],
  ['equipment','อุปกรณ์ที่มี',['น้ำหนักตัว','ดัมเบล','เสื่อ','ลูกบอล','ไม้พาเดล','ม้านั่งเวท','เครื่องดึงหลัง','แท่นสเต็ปมั่นคง','ผนัง','ราวหรือเก้าอี้มั่นคง'],true],
  ['available','วันที่ว่าง',['จันทร์','อังคาร','พุธ','พฤหัสบดี','ศุกร์','เสาร์','อาทิตย์'],true],
];
const profileKey='gymwork-demo-profile-v1';
let person;
try {person=JSON.parse(localStorage.getItem(profileKey)) || {};} catch {person={};}
if (Array.isArray(person.equipment)) {
  person.equipment = person.equipment.map(item => item === 'ไม้แพดเดิล' ? 'ไม้พาเดล' : item);
}
let answers={}, question=0, editing=false, authMode='signup';
let simulatedOffline=false, failNext=false;
// ไอคอนของคำถามที่ไม่ใช่วันว่างหรือสุขภาพ (สองข้อนั้นคงเป็นช่องติ๊ก)
const surveyIcons = {
  goal: ['kettlebell', 'heart', 'medal'],
  level: ['sprout', 'trendUp', 'medal'],
  equipment: ['user', 'dumbbell', 'mat', 'ball', 'racket', 'bench', 'pulley', 'step', 'wall', 'chair'],
};
const surveyShort = { 'สร้างความแข็งแรง':'แข็งแรงขึ้น', 'เพิ่มความฟิต':'ฟิตขึ้น', 'เตรียมแข่งกีฬา':'แข่งกีฬา', 'ฝึกเป็นครั้งคราว':'บางครั้ง', 'ฝึกสม่ำเสมอ':'สม่ำเสมอ', 'แท่นสเต็ปมั่นคง':'แท่นสเต็ป', 'ราวหรือเก้าอี้มั่นคง':'ราว / เก้าอี้', 'เครื่องดึงหลัง':'เครื่องดึง' };
function savePerson() { localStorage.setItem(profileKey,JSON.stringify(person)); }
const trialText='ทดลองฟรี 7 วัน';
function welcome() {
  return `<div class="page narrow"><section class="welcome-cover"><img src="assets/strength.jpg" alt="นักกีฬาฝึกเวท"><div><h1>ยินดีต้อนรับสู่ DabbleDuck</h1><p>ฝึกทีละท่า ดูผลทุกสัปดาห์</p></div></section><div class="panel stack">${act('สมัครบัญชีตัวอย่าง','signup')}${act('เข้าสู่ระบบ','signin','soft')}</div></div>`;
}
function auth() {
  const signup=authMode==='signup';
  return screen(signup?'สมัครบัญชีตัวอย่าง':'เข้าสู่ระบบตัวอย่าง',`<form class="panel stack" id="auth"><p class="caption">ใช้ข้อมูลสมมติสำหรับการนำเสนอ</p>
    <label class="field">ชื่อที่แสดง<input name="nickname" required maxlength="40" autocomplete="off" value="${esc(person.name||'มิน')}"></label>
    <label class="field">อีเมลตัวอย่าง<input type="email" name="email" required value="demo@example.com" autocomplete="off"></label>
    <label class="field">รหัสผ่านตัวอย่าง<input type="password" required value="demo1234" minlength="4" autocomplete="off"></label>
    <button class="button button-accent">${signup?'สมัครและตั้งค่าโปรไฟล์':'เข้าสู่ระบบ'}</button></form>`);
}
function questionnaire() {
  const [key,title,values,multi]=survey[question], selected=answers[key]||[];
  return screen(title,`<form id="survey" class="panel stack"><label for="survey-progress">ขั้นที่ ${question+1} จาก ${survey.length}</label><progress id="survey-progress" max="5" value="${question+1}"></progress>
    <fieldset class="form-group"><legend>${multi?'เลือกได้หลายข้อ':'เลือกหนึ่งข้อ'}</legend>${surveyIcons[key]?tiles('answer',values.map(v=>[v,surveyShort[v]||v,surveyIcons[key][values.indexOf(v)]]),selected,multi,values.length>4?'tiles-3':''):`<div class="options">${values.map(v=>`<label class="option"><input type="${multi?'checkbox':'radio'}" name="answer" value="${v}" ${selected.includes(v)?'checked':''}>${v}</label>`).join('')}</div>`}</fieldset>
    <p id="problem" role="alert"></p><button class="button button-accent">${question===4?'บันทึกและเริ่มใช้งาน':'ถัดไป'}</button></form>`);
}
function trainingStats(list=state.sessions) {
  const minutes=list.reduce((v,s)=>v+(+s.minutes||0),0);
  const days=new Set(list.map(s=>localDay(s.date)));
  let streak=0; const d=new Date();
  if (!days.has(localDay(d))) d.setDate(d.getDate()-1);
  while (days.has(localDay(d))) { streak++; d.setDate(d.getDate()-1); }
  return {count:list.length, minutes, hours:Math.round(minutes/6)/10, kcal:Math.round(minutes*6), streak};
}
function menuRow(ic,label,attrs,note='') {
  return `<li><button type="button" class="menu-row" ${attrs}><span class="menu-icon">${icon(ic)}</span><span class="menu-label">${label}${note?`<small>${note}</small>`:''}</span>${icon('chevron')}</button></li>`;
}
function profile() {
  const st=trainingStats(), name=person.name||'สมาชิก';
  const active=Object.hasOwn(plans,state.membership.plan);
  const body=person.body?`${person.body.weight} กก. · ${person.body.height} ซม.`:'';
  return `<div class="page narrow profile-page">
    <div class="profile-top"><h1>โปรไฟล์</h1><button type="button" class="gear-button" data-act="settings" aria-label="ตั้งค่าแอป">${icon('settings')}</button></div>
    <section class="profile-card">
      <span class="avatar" aria-hidden="true">${esc([...name][0]||'D')}</span>
      <h2>${esc(name)}</h2><p class="profile-mail">${esc(person.email||'demo@example.com')}</p>
      <button type="button" class="member-badge" data-act="member">${icon('crown')}${active?'สมาชิก':state.membership.trialEnd&&!trialExpired()?'ช่วงทดลอง':'สมัครสมาชิก'}</button>
    </section>
    <dl class="profile-stats">
      <div><dt>${icon('dumbbell')}ฝึก</dt><dd>${st.count}<small>ครั้ง</small></dd></div>
      <div><dt>${icon('clock')}เวลา</dt><dd>${st.hours}<small>ชม.</small></dd></div>
      <div><dt>${icon('flame')}เผาผลาญ</dt><dd>~${st.kcal.toLocaleString('th-TH')}<small>kcal</small></dd></div>
    </dl>
    <ul class="menu-list">
      ${menuRow('idcard','ข้อมูลส่วนตัว','data-act="edit"')}
      ${menuRow('target','เป้าหมาย','data-act="edit-goals"',esc(person.goal?.slice(0,2).join(' · ')||''))}
      ${menuRow('ruler','สัดส่วนร่างกาย','data-flow="edit-body"',body)}
      ${menuRow('apple','เป้าอาหารต่อวัน','data-act="food-setup"',nutrition.goals.calories?foodNumber.format(nutrition.goals.calories)+' kcal':'')}
      ${menuRow('mic','เสียงโค้ช','data-open-voice',typeof voiceOn==='function'&&voiceOn()?'เปิด':'ปิด')}
      ${menuRow('palette','ธีมสี','data-open-theme',typeof appThemes!=='undefined'?appThemes[currentTheme()].name:'')}
      ${menuRow('bell','การแจ้งเตือน','data-act="notifications"',person.notify?esc(person.time||'18:00'):'ปิด')}
      ${menuRow('settings','ตั้งค่าแอป','data-act="settings"')}
    </ul>
    ${act('ออกจากระบบ','logout','link')}
  </div>`;
}
function appSettings() {
  return screen('ตั้งค่าแอป',`<section class="panel stack"><h2>ทดลองนำเสนอ</h2>${act('เพิ่มประวัติตัวอย่างครบ 3 โหมด','examples','soft')}<label class="check"><input id="offline-demo" type="checkbox" ${simulatedOffline?'checked':''}> จำลองออฟไลน์</label>
    <label class="check"><input id="save-demo" type="checkbox" ${failNext?'checked':''}> จำลองบันทึกไม่สำเร็จครั้งถัดไป</label>${act('ดูสถานะกำลังโหลด','load-demo','soft')}</section>
    <section class="panel stack">${act('จัดการสมาชิก','member','soft')}${act('ออกจากระบบ','logout','link')}</section>`);
}
function editProfile() {
  return screen('แก้ข้อมูลส่วนตัว',`<form id="edit-person" class="panel stack"><label class="field">ชื่อที่แสดง<input name="nickname" maxlength="40" value="${esc(person.name)}" required></label>
    <dl class="tips">${survey.map(([k,t])=>`<dt>${t}</dt><dd>${esc(person[k]?.join(' · ')||'—')}</dd>`).join('')}</dl><button class="button button-accent">แก้แบบสอบถาม</button></form>`);
}
function notifications() {
  return screen('การแจ้งเตือน',`<form id="notifications" class="panel stack"><label class="check"><input name="enabled" type="checkbox" ${person.notify?'checked':''}> เปิดเตือนวันฝึก (ตัวอย่าง)</label>
    <label class="field">เวลาเตือน<input type="time" name="time" required value="${esc(person.time||'18:00')}"></label><button class="button button-accent">บันทึกการตั้งค่า</button></form>`);
}
function membership() {
  const active=Object.hasOwn(plans,state.membership.plan);
  return screen('สมาชิก',`<div class="panel stack"><span class="status-label">${membershipStatus()}</span><p>${trialText}</p>
    ${pendingMode?`<p class="notice">เริ่มทดลองหรือเลือกแพ็กเกจก่อนเข้า${programs[pendingMode].title}</p>`:''}
    ${!active&&!state.membership.trialEnd?act('เริ่มทดลองใช้ฟรี','trial'):''}
    ${!active&&state.membership.trialEnd&&!trialExpired()?act('จำลองหมดอายุ','expire','soft'):''}
    <form id="member" class="stack"><fieldset class="form-group"><legend>แพ็กเกจสมาชิก</legend><div class="plans">${Object.entries(plans).map(([key,label])=>`<label class="plan"><input type="radio" name="plan" value="${key}" ${(state.membership.plan||'monthly')===key?'checked':''}><strong>${label}</strong><small>ทุกโหมด · ดูประวัติย้อนหลัง</small></label>`).join('')}</div></fieldset><button class="button button-primary">จำลองการสมัครสมาชิกสำเร็จ</button>${act('จำลองชำระไม่สำเร็จ','payment-error','soft')}</form></div>`);
}

let filter='all', historyView='list', metric='count', month=new Date(), selectedDate='', detail;
const metrics={count:'จำนวนครั้ง',minutes:'เวลา (นาที)',volume:'น้ำหนักรวม (กก. × ครั้ง)'};
function volume(s) { return s.volume ?? (s.mode==='strength'?s.weight*s.reps:0); }
function sessionTitle(s) {return s.flow==='danceClass'?'คลาสเต้น 30 นาที':programs[s.mode].options[s.option].name;}
function activityList(list) {
  return list.length?`<ul class="activity-list">${list.map(s=>`<li><button class="record-button" data-detail="${state.sessions.indexOf(s)}"><span class="mode-icon">${icon(programs[s.mode].symbol)}</span><span><b>${sessionTitle(s)}</b><small>${dateFormat.format(s.date)} · ${s.partial?'ออกกลางคัน':programs[s.mode].title}${s.example?' · ข้อมูลตัวอย่าง':''}</small></span><strong>${s.minutes} นาที</strong></button></li>`).join('')}</ul>`:'';
}
function localDay(date){return new Date(date).toLocaleDateString('en-CA');}
function historyCalendar(list) {
  const first=new Date(month.getFullYear(),month.getMonth(),1), end=new Date(month.getFullYear(),month.getMonth()+1,0);
  const days=Array.from({length:end.getDate()},(_,i)=>{
    const d=localDay(new Date(first.getFullYear(),first.getMonth(),i+1));
    const n=list.filter(s=>localDay(s.date)===d).length;
    return `<button class="day-cell" data-date="${d}" aria-pressed="${d===selectedDate}"><b>${i+1}</b><small>${n?n+' ครั้ง':'·'}</small></button>`;
  });
  return `<div class="schedule-header">${act('‹','prev-month','soft')}<strong>${month.toLocaleDateString('th-TH',{month:'long',year:'numeric'})}</strong>${act('›','next-month','soft')}</div><div class="day-grid">${['จ','อ','พ','พฤ','ศ','ส','อา'].map(s=>`<small>${s}</small>`).join('')}${'<span></span>'.repeat((first.getDay()+6)%7)}${days.join('')}</div>`;
}
const metricIcons={count:['dumbbell','ครั้ง'],minutes:['clock','นาที'],volume:['weightKg','กก. รวม']};
function historyPage() {
  const list=state.sessions.filter(s=>filter==='all'||s.mode===filter);
  const st=trainingStats(list);
  const start=new Date(); start.setHours(0,0,0,0); start.setDate(start.getDate()-(start.getDay()+6)%7);
  const today=localDay(new Date());
  const days=['จ','อ','พ','พฤ','ศ','ส','อา'].map((label,index)=>{
    const d=new Date(start); d.setDate(d.getDate()+index);
    const records=list.filter(s=>localDay(s.date)===localDay(d));
    return {label,today:localDay(d)===today,value:records.reduce((v,s)=>v+(metric==='count'?1:metric==='minutes'?+s.minutes:volume(s)),0)};
  });
  const max=Math.max(1,...days.map(d=>d.value));
  const visible=historyView==='calendar'?list.filter(s=>localDay(s.date)===selectedDate):list;
  const modeTabs=[['all','ทั้งหมด','grid'],...Object.entries(programs).map(([k,v])=>[k,{strength:'เวท',dance:'เต้น',sport:'กีฬา'}[k]||v.title,v.symbol])];
  return `<div class="page narrow history-page">${heading('ประวัติการฝึก')}<div class="stack">
    <dl class="profile-stats">
      <div><dt>${icon('dumbbell')}ครั้ง</dt><dd>${st.count}</dd></div>
      <div><dt>${icon('clock')}นาที</dt><dd>${st.minutes.toLocaleString('th-TH')}</dd></div>
      <div><dt>${icon('flame')}ติดต่อกัน</dt><dd>${st.streak}<small>วัน</small></dd></div>
    </dl>
    <div class="icon-tabs" role="group" aria-label="โหมดฝึก">${modeTabs.map(([k,label,ic])=>`<button type="button" data-filter="${k}" aria-pressed="${filter===k}">${icon(ic)}<span>${label}</span></button>`).join('')}</div>
    <section class="panel stack"><div class="section-heading"><h2>สัปดาห์นี้</h2></div>
      <div class="seg" role="group" aria-label="ข้อมูลในกราฟ">${Object.entries(metricIcons).map(([k,[ic,label]])=>`<button type="button" data-metric="${k}" aria-pressed="${metric===k}" title="${metrics[k]}">${icon(ic)}<span>${label}</span></button>`).join('')}</div>
      <ol class="hbars" aria-label="${metrics[metric]} รายวัน">${days.map(d=>`<li class="${d.today?'today':''}${d.value?'':' zero'}"><b>${d.value?d.value.toLocaleString('th-TH'):''}</b><span class="hbar" style="--h:${d.value/max}"></span><small>${d.label}</small></li>`).join('')}</ol>
      ${days.some(d=>d.value>0)?'':'<p class="caption">ยังไม่มีข้อมูลสัปดาห์นี้</p>'}
    </section>
    <section class="panel stack"><div class="section-heading"><h2>รายการ</h2><div class="controls history-view">${act('รายการ','list',historyView==='list'?'soft':'link')}${act('ปฏิทิน','calendar',historyView==='calendar'?'soft':'link')}</div></div>
      ${historyView==='calendar'?historyCalendar(list):''}${activityList(visible)||'<p class="caption">ยังไม่มีประวัติ</p>'}
    </section></div></div>`;
}
function details() {
  const s=detail;
  return screen(sessionTitle(s),`<section class="panel stack"><p>${dateFormat.format(s.date)} · ${sessionPlanText(s)}ฝึกจริง ${s.minutes} นาที · ${s.partial?'ออกกลางคัน':'บันทึกแล้ว'}</p>
    <p>ความเหนื่อย: ${esc(s.fatigue||'—')} · จุดที่ปวด: ${esc(s.pain||'—')}</p>
    <ol class="routine">${(s.exercises||[]).map(m=>`<li><span>${esc(m.name)} · ${m.done?'ทำแล้ว':'ทำบางส่วน'}</span><small>${(m.sets||[]).map((r,i)=>`เซ็ต ${i+1}: ${Number(r.kg)} กก. × ${Number(r.rep)} ครั้ง`).join(' / ')}</small></li>`).join('')}</ol>
    ${s.mode==='strength'?`<p>น้ำหนักรวม ${volume(s)} กก. × ครั้ง</p>`:''}</section>`);
}

const courtLevels = [
  {title:'จับไม้และเคลื่อนที่',skills:['grip','ready','paddle']},
  {title:'ตีหลังลูกกระดอน',skills:['fore','backhand']},
  {title:'เริ่มแต้มและเล่นหน้าเน็ต',skills:['serve','volley']},
];
const courtChecks=['คล้องสายรัดข้อมือและตรวจสภาพไม้','รองเท้ายึดเกาะพื้นสนามและผูกเชือกแล้ว','ตรวจพื้น ลูก ตาข่าย และพื้นที่รอบวงสวิง','ตกลงกับคู่ซ้อมว่าจะหยุดเมื่อคนหรือลูกอื่นเข้าพื้นที่'];
function isCourt(mode=state.mode,option=state.option){return programs[mode]?.options[option]?.path==='padel';}

const runningChecks = [
  'ผูกเชือกรองเท้าให้กระชับและเลือกรองเท้าที่ใส่สบาย',
  'เลือกเส้นทางเรียบ มองเห็นพื้นชัด และหลีกเลี่ยงการจราจร',
  'เตรียมน้ำและตรวจสภาพอากาศก่อนออกวิ่ง',
  'พร้อมเริ่มด้วยการเดิน และจะหยุดพักถ้าปวด เวียนหัว หรือรู้สึกผิดปกติ',
];
function runningIntroduction() {
  return screen('รู้จักการวิ่ง 5 กม.',`<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · A</p>
    <h2>เริ่มด้วยระยะและจังหวะที่ทำไหว</h2><p>การวิ่ง 5 กม. คือการเคลื่อนที่ให้ครบ 5 กิโลเมตร เริ่มจากเดินสลับวิ่งได้ ถ้าลงงานวิ่งให้ดูเวลาและกติกาของผู้จัดก่อน</p>
    <dl class="tips"><dt>เพซ</dt><dd>เวลาที่ใช้ต่อหนึ่งกิโลเมตร เช่น 8:00 นาที/กม.</dd><dt>วิ่งเบา</dt><dd>ความเร็วที่ยังพูดเป็นประโยคสั้น ๆ ได้</dd><dt>เดินสลับวิ่ง</dt><dd>แบ่งเป็นช่วงวิ่งเบาและช่วงเดินเพื่อผ่อนแรง</dd></dl>
    <p class="notice">ฝึกต่อได้ตามความพร้อม</p>${act('ต่อไป · ตรวจอุปกรณ์','court-kit')}</section>`);
}
function activeSportPath() { return programs[state.mode]?.options[state.option]?.path; }
function isRunning() { return activeSportPath()==='running'; }
function hasSportPath() { return Boolean(activeSportPath()); }
function sportPathLevels(path=activeSportPath()) { return sportGuides[path]?.levels || (path==='running' ? runningLevels : courtLevels); }
function sportPathChecks() { return sportGuides[activeSportPath()]?.checks || (isRunning() ? runningChecks : courtChecks); }
function sportProgress(path=activeSportPath()) {
  const saved=person[path] || {};
  return {checks:saved.checks || [],ratings:saved.ratings || {}};
}
function storeSportProgress(changes) {
  const path=activeSportPath();
  person[path]={...sportProgress(path),...changes};
  savePerson();
}
function unlockedSportLevel(path=activeSportPath()) {
  const levels=sportPathLevels(path);
  const ratings=sportProgress(path).ratings;
  const first=levels.findIndex(level=>level.skills.some(id=>ratings[id]!=='yes'));
  return first<0 ? levels.length-1 : first;
}

function courtIntroduction(){
  if (isRunning()) return runningIntroduction();
  const guide=sportGuides[activeSportPath()];
  if (guide) return screen('รู้จัก'+guide.name,`<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · A</p><h2>${guide.heading}</h2>
    <p>${guide.intro}</p><dl class="tips">${guide.terms.map(([term,meaning])=>'<dt>'+term+'</dt><dd>'+meaning+'</dd>').join('')}</dl>
    <p class="notice">${guide.note}</p>${guide.source?`<a href="${guide.source}" target="_blank" rel="noopener">อ่านคู่มือเพิ่มเติม ↗</a>`:''}${act('ต่อไป · ตรวจอุปกรณ์','court-kit')}</section>`);
  return screen('รู้จักพาเดล',`<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · A</p><h2>เริ่มแต้มอย่างไร</h2><p>ปกติเล่นคู่ ฝั่งละสองคน ส่งลูกข้ามตาข่ายให้ตกในสนามคู่แข่งและรับกลับก่อนลูกกระดอนพื้นครั้งที่สอง</p><p>ผู้เสิร์ฟปล่อยลูกกระดอนพื้นแล้วตีที่ระดับเอวหรือต่ำกว่าไปยังช่องทแยง ลูกที่ข้ามมาและตกพื้นฝั่งเราก่อนชนกระจกยังเล่นต่อได้</p><dl class="tips"><dt>แรลลี</dt><dd>การตีโต้ระหว่างหนึ่งแต้ม</dd><dt>วอลเลย์</dt><dd>ตีลูกก่อนตกพื้น ระหว่างรับเสิร์ฟต้องรอให้ลูกตกพื้นก่อน</dd><dt>การนับแต้ม</dt><dd>เริ่มที่ 0 แล้วนับ 15, 30, 40 และเกม ตกลงรูปแบบตัดสินแต้มเสมอกับสนามก่อนเล่น</dd></dl><a href="https://www.ltapadel.org.uk/play/how-to-get-started-playing-padel/rules" target="_blank" rel="noopener">อ่านกติกาจาก LTA ↗</a>${act('ต่อไป · ตรวจอุปกรณ์','court-kit')}</section>`);
}
function courtKit(){
  const checks=sportProgress().checks, items=sportPathChecks();
  return screen('เตรียมอุปกรณ์และพื้นที่',`<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · B</p><p>${sportGuides[activeSportPath()]?.note || (isRunning()?'เช็กรองเท้า เส้นทาง น้ำ และความพร้อมร่างกายก่อนออกวิ่ง':'เตรียมไม้พาเดล ลูกพาเดล รองเท้าสำหรับสนาม และคู่ฝึกสำหรับบทรับส่งลูก')}</p>${items.map((label,i)=>`<label class="check"><input type="checkbox" data-court-check="${i}" ${checks.includes(i)?'checked':''}> ${label}</label>`).join('')}<button class="button button-accent" data-act="court-plan" ${checks.length===items.length?'':'disabled'}>ดูบทเรียนตามวัน</button></section>`);
}
function courtPanel(){
  const unlocked=unlockedSportLevel(),ratings=sportProgress().ratings, levels=sportPathLevels();
  return `<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · C</p><h2>บทเรียน 3 ระดับ</h2><p>แตะท่าเพื่อฝึกเอง ผ่านครบแล้วเปิดระดับถัดไป</p>${levels.map((l,i)=>`<div><h3>ระดับ ${i+1} · ${l.title}</h3><div class="button-row">${l.skills.map(id=>`<button type="button" class="button button-soft" data-court-skill="${id}" ${i>unlocked || isPathRestDay(state.day)?'disabled':''}>${moves[id].name} · ${i>unlocked?'ยังล็อก':ratings[id]==='yes'?(moves[id].reviewOnly?'เข้าใจแล้ว':'ทำได้'):ratings[id]==='retry'?'ฝึกซ้ำ':'เลือกฝึก'}</button>`).join('')}</div></div>`).join('')}${act(pathReadyTitle(),'court-ready','soft')}</section>`;
}
function courtRating(){
  const m=training.steps[training.index].move;
  const guide=sportGuides[activeSportPath()];
  return screen('เช็กตัวเองหลังบทเรียน',`<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · D</p><h2>${m.name}</h2><p>${m.reviewOnly?'อธิบายได้ไหมว่าบทนี้เรียนเรื่องอะไร และทำไมควรฝึกกับโค้ช?':guide?.assessment || (isRunning()?'ทำท่านี้ด้วยตัวเองได้ในจังหวะที่ควบคุมได้ และรู้ว่าเมื่อไรควรเปลี่ยนเป็นเดินหรือพักไหม?':'ทำตามลำดับได้ด้วยตัวเองและกลับท่าเตรียมได้อย่างมั่นใจหรือยัง?')}</p>${act(m.reviewOnly?'เข้าใจแล้ว · ไปต่อ':'ทำได้ · ไปต่อ','court-yes')}${act('ยังไม่มั่นใจ · ฝึกซ้ำ','court-retry','soft')}${act('ข้ามการประเมิน','skip','link')}</section>`);
}
function courtReady(){
  const progress=sportProgress(),checks=progress.checks,known=id=>progress.ratings[id]==='yes';
  const items=sportPathChecks(),levels=sportPathLevels(), guide=sportGuides[activeSportPath()];
  const ready=checks.length===items.length && levels.every(l=>l.skills.every(known));
  return screen(pathReadyTitle(),`<section class="panel stack"><p class="eyebrow">เส้นทางมือใหม่ · E</p><h2>${ready?(guide?.ready || (isRunning()?'พร้อมลองออกวิ่งเบา ๆ':'พร้อมลองเล่นกับคู่ฝึก')):'บทที่ควรทบทวน'}</h2><p>อุปกรณ์และพื้นที่พร้อม ${checks.length}/${items.length} ข้อ</p>${levels.map((l,i)=>`<div><strong>ระดับ ${i+1} · ${l.title}</strong><p>${l.skills.every(known)?'ทำได้ครบ':l.skills.filter(id=>!known(id)).map(id=>moves[id].name).join(' · ')}</p></div>`).join('')}<p class="caption">${guide?.note || (isRunning()?'ผลนี้มาจากการเช็กตัวเอง เลือกเส้นทางใกล้บ้านและใช้เดินสลับวิ่งได้ตามความพร้อม':'ผลนี้มาจากการเช็กตัวเอง ควรเริ่มเล่นแต้มสั้น ๆ กับคู่ฝึกหรือโค้ช')}</p>${act('กลับไปดูแผน','back','soft')}</section>`);
}

function pathReadyTitle() {
  return sportGuides[activeSportPath()]?.readyTitle || (isRunning()?'พร้อมออกวิ่งแล้วหรือยัง':'พร้อมลงสนามแล้วหรือยัง');
}

const sportGuides = {
  football: {
    name: "ฟุตบอล",
    heading: "เริ่มจากคุมบอลและส่งให้เพื่อน",
    intro: "สองทีมพาบอลไปยิงประตูฝ่ายตรงข้าม ผู้เล่นสนามใช้เท้าหรือลำตัวได้ตามกติกา ผู้รักษาประตูใช้มือได้ในเขตโทษของทีมตามกติกา",
    terms: [["สัมผัสแรก","การแตะครั้งแรกเพื่อคุมลูกที่รับมา"],["ส่งบอล","พาบอลไปถึงเพื่อนร่วมทีม"],["บอลออก","ลูกทั้งลูกข้ามเส้นข้างหรือเส้นประตู"]],
    note: "ซ้อมบนพื้นที่โล่งและเริ่มด้วยลูกที่กลิ้งช้า ตกลงกับคู่ซ้อมว่าจะหยุดเมื่อมีคนเข้าพื้นที่",
    source: "https://learn.englandfootball.com/articles-and-resources/coaching/resources/2022/How-to-coach-passing-in-football",
    checks: ["ลูกฟุตบอลและรองเท้าเหมาะกับพื้น","พื้นสนามไม่ลื่นและพ้นทางคนเดิน","เตรียมจุดเล็งและพื้นที่หยุดลูก","ตกลงคิวส่งบอลกับคู่ซ้อม"],
    assessment: "คุมลูกให้อยู่ใกล้ตัวและทำซ้ำช้า ๆ ได้โดยทรงตัวอยู่ไหม?",
    ready: "พร้อมลองฝึกส่งและรับกับเพื่อน",
    bookends: ["swing","cool"],
    alternateWarm: "warm",
    levels: [{"title":"คุมลูก","skills":["footballTaps","footballDribble"]},{"title":"รับและส่ง","skills":["footballPass","footballReceive"]},{"title":"เปลี่ยนทิศและยิง","skills":["footballCut","footballShoot"]}],
  },
  basketball: {
    name: "บาสเกตบอล",
    heading: "เริ่มจากท่าพร้อมและคุมลูก",
    intro: "สองทีมทำคะแนนด้วยการส่งลูกลงห่วงของอีกฝ่าย เมื่อเคลื่อนที่พร้อมลูกให้เลี้ยงลูกตามกติกา และหยุดเลี้ยงก่อนจับลูกเพื่อส่งหรือยิง",
    terms: [["เลี้ยงลูก","กดลูกให้เด้งกับพื้นด้วยมือทีละข้าง"],["เท้าหลัก","เท้าที่ใช้หมุนตัวหลังหยุดและครองลูกตามกติกา"],["เลย์อัป","การยิงใกล้ห่วงขณะเคลื่อนที่"]],
    note: "ใช้พื้นที่พื้นเรียบแห้ง ฝึกส่งกับคนที่พร้อมรับ และเว้นพื้นที่ลงเท้าใต้ห่วง",
    source: "https://jr.nba.com/basketball-practice-plans/rookie/",
    checks: ["ลูกบาสขนาดที่ควบคุมได้และรองเท้ายึดเกาะดี","พื้นแห้งและโล่ง ไม่มีลูกอื่นกลิ้งผ่าน","ห่วงและแป้นมั่นคงเมื่อใช้ฝึกยิง","คู่ฝึกพร้อมรับลูกและตกลงจังหวะก่อนส่ง"],
    assessment: "ควบคุมลูกและหยุดทรงตัวได้ด้วยตัวเองไหม?",
    ready: "พร้อมลองฝึกส่งและยิงใกล้ห่วง",
    bookends: ["warm","shoulder"],
    alternateWarm: "hipCircle",
    levels: [{"title":"ยืนและเลี้ยง","skills":["basketStance","basketDribble"]},{"title":"ส่งลูกสองแบบ","skills":["basketChest","basketBounce"]},{"title":"จังหวะเข้าห่วง","skills":["basketLayup","basketShot"]}],
  },
  muayThai: {
    name: "มวยไทย",
    heading: "เตรียมตัวก่อนลงคลาสกับโค้ช",
    intro: "มวยไทยเป็นกีฬาที่มีผู้ฝึกสอนและกติกาเฉพาะ คลาสเริ่มต้นมักมีการวอร์ม การทรงตัว และรู้จักคำเรียกท่าพื้นฐาน",
    terms: [["การ์ด","ท่าพร้อมที่โค้ชจะสอนในคลาส"],["ฟุตเวิร์ก","การขยับเท้าและรักษาสมดุล"],["ซ้อมคู่","การฝึกที่ทั้งคู่ต้องตกลงสัญญาณหยุดและมีผู้สอนดูแล"]],
    note: "ในแอปฝึกการทรงตัวแบบไม่ปะทะและทบทวนคำศัพท์ การฝึกท่ากับคู่ซ้อมต้องมีผู้สอนดูแล",
    checks: ["เตรียมพื้นที่โล่ง พื้นไม่ลื่น","มีน้ำและเสื้อผ้าที่เคลื่อนไหวสบาย","รู้ว่าจะหยุดเมื่อเจ็บหรือเสียสมดุล","รู้ว่าการซ้อมคู่ต้องมีผู้สอนดูแล"],
    assessment: "ยืนหรือก้าวช้า ๆ แล้วหยุดได้อย่างมั่นคงไหม?",
    readyTitle: "พร้อมไปคลาสแรกแล้วหรือยัง",
    ready: "พร้อมคุยกับโค้ชก่อนเริ่มคลาส",
    bookends: ["warm","shoulder"],
    alternateWarm: "hipCircle",
    levels: [{"title":"เตรียมท่าและทรงตัว","skills":["thaiGuard","thaiFootwork"]},{"title":"รู้จักบทหมัด","skills":["thaiJab","thaiCross"]},{"title":"รู้จักบทเข่าและถีบ","skills":["thaiKnee","thaiTeep"]}],
  },
  waterSki: {
    name: "สกีน้ำ",
    heading: "รู้หน้าที่ของผู้เล่นและทีมเรือ",
    intro: "สกีน้ำแบบลากด้วยเรือต้องมีผู้ขับเรือ คนคอยดู และผู้สอนดูแลผู้เริ่มต้น ก่อนลงน้ำ ทุกคนควรตกลงสัญญาณและแผนรับผู้ฝึกกลับขึ้นเรือ",
    terms: [["ชูชีพ","อุปกรณ์ลอยตัวที่พอดีขนาดและเหมาะกับกิจกรรม"],["ผู้สังเกตการณ์","คนคอยดูผู้ฝึกและส่งต่อสัญญาณให้คนขับ"],["ด้ามจับ","ส่วนที่ผู้ฝึกถือและต้องปล่อยทันทีเมื่อล้ม"]],
    note: "แอปใช้เตรียมตัวบนบกโดยไม่มีแรงดึง การฝึกในน้ำต้องใส่ชูชีพและมีผู้สอน เรือพร้อมคนขับ และคนคอยดู",
    source: "https://www.discoverboating.com/resources/how-to-water-ski",
    checks: ["เตรียมชูชีพขนาดพอดีและเหมาะกับสกีน้ำ","เลือกลานบนบกที่เรียบและไม่มีสิ่งกีดขวาง","รู้สัญญาณที่ต้องตกลงกับผู้ขับเรือและคนคอยดู","นัดผู้สอน เรือพร้อมคนขับ และคนคอยดูก่อนลงน้ำ"],
    assessment: "อธิบายสิ่งที่ต้องทำได้ หรือจำลองบนบกได้ตามคำสอนโดยไม่มีแรงดึงไหม?",
    readyTitle: "พร้อมไปเรียนในน้ำแล้วหรือยัง",
    ready: "พร้อมตรวจอุปกรณ์และนัดฝึกกับผู้สอน",
    bookends: ["hipCircle","shoulder"],
    alternateWarm: "warm",
    levels: [{"title":"อุปกรณ์และการสื่อสาร","skills":["skiVest","skiSignals"]},{"title":"ซ้อมทรงตัวและจับด้ามบนบก","skills":["skiSquat","skiGrip"]},{"title":"คุยขั้นตอนลงน้ำกับผู้สอน","skills":["skiStart","skiRelease"]}],
  },
};
