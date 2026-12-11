'use strict';

const courtMinutesOptions = [10, 20, 30];

const phases = ['วอร์มอัป', 'ฝึกหลัก', 'คูลดาวน์'];

const strengthLevels = {beginner:'เริ่มต้น', intermediate:'ปานกลาง'};

// Each main slot selects its first available exercise. The final option needs no equipment.
const strengthPlans = {
  full: {
    warm: ['warm','hipCircle','twist'], cool: ['hamStretch','shoulder'],
    beginner: [['squat'],['kneePush'],['row','selfRow'],['bridge','hinge'],['deadbug'],['calf']],
    intermediate: [['goblet','squat'],['bench','push'],['row','selfRow'],['rdl','bridge','hinge'],['lunge'],['plank']],
  },
  upper: {
    warm: ['warm','twist'], cool: ['chestStretch','backStretch','shoulder'],
    beginner: [['kneePush'],['row','selfRow'],['curl','proneW'],['raise','bird'],['deadbug']],
    intermediate: [['bench','push'],['row','selfRow'],['pulldown','proneW'],['press','raise','bird'],['extension','deadbug'],['plank']],
  },
  lower: {
    warm: ['swing','hipCircle','squat'], cool: ['quadStretch','hipStretch','cool'],
    beginner: [['squat'],['bridge','hinge'],['stepup','lunge'],['calf'],['deadbug']],
    intermediate: [['goblet','squat'],['rdl','hinge'],['lunge'],['bridge','bird'],['stepup','deadbug'],['calf']],
  },
};
function usesLoad(move) { return move.equipment.includes('ดัมเบล') || move.equipment.includes('เครื่องดึงหลัง'); }
function setSeconds(dose) { return dose.sets*dose.reps*dose.secondsPerRep + (dose.sets-1)*dose.restSeconds; }
function strengthStep(id, phase, level) {
  const original = moves[id], beginner = level === 'beginner';
  let dose;
  if (phase !== 1 || !original.dose.sets) {
    const seconds = phase===2 ? 40 : (beginner ? 20 : 30);
    dose = {seconds,restSeconds:0};
  } else {
    dose = {...original.dose, sets: beginner ? original.dose.sets : original.dose.sets + 1};
  }
  const move = {...original,dose};
  const seconds = dose.sets ? setSeconds(dose) : dose.seconds;
  return {move,phase,seconds};
}
function strengthRoutine(split,level,equipment) {
  const plan=strengthPlans[split];
  const available=id=>moves[id].equipment.every(item=>equipment.includes(item));
  const warm=plan.warm.filter(available);
  if(level==='intermediate' && split==='full')warm.push('inchworm');
  const main=plan[level].map(slot=>slot.find(available));
  return [warm,main,plan.cool.filter(available)].flatMap((ids,phase)=>ids.map(id=>strengthStep(id,phase,level)));
}
function courtDaySteps(length,day,focus){
  const days=lengths[length].days;
  const level=Math.min(unlockedSportLevel("padel"),Math.floor((day-1)*3/days));
  const pool=courtLevels[level].skills;
  const start=(day-1)%pool.length;
  const ids=focus?[focus]:[pool[start],pool[(start+1)%pool.length]];
  const warm=day%2?'warm':'hipCircle',cool=day%2?'shoulder':'hamStretch';
  const minutes = state.courtMinutes;
  const bookendSeconds = (minutes / 10 + 1) * 60;
  const mainSeconds = (minutes * 60 - 2 * bookendSeconds) / ids.length;
  return [warm,...ids,cool].map((id,i)=>{
    const phase=i===0?0:i===ids.length+1?2:1;
    const move=moves[id];
    const seconds = phase === 1 ? mainSeconds : bookendSeconds;
    return {move,phase,seconds,video:move.video,pathSkill:phase===1};
  });
}
function routineFor(mode, option, day=1, focus=null){
  const program=programs[mode].options[option];
  if(program.path==='running')return runningDaySteps(day,focus);
  if(isCourt(mode,option))return courtDaySteps(state.length,day,focus);
  if(sportGuides[program.path])return guidedDaySteps(program.path,state.length,day,focus);
  if(mode==='strength')return strengthRoutine(program.split,state.strengthLevel,person.equipment||[]);
  return program.routine.flatMap((ids, phase) => ids.map(id => {
    const move = moves[id];
    const dose = move.dose;
    const seconds = dose.sets
      ? setSeconds(dose)
      : program.secondsByMove?.[id] ?? dose.seconds;
    return {move, phase, seconds, video: move.video};
  }));
}
function planSeconds(steps) { return steps.reduce((sum, step) => sum + step.seconds, 0); }
function durationText(seconds) {
  const minutes = Math.floor(seconds / 60), remainder = seconds % 60;
  return [minutes && minutes + ' นาที', (remainder || !minutes) && remainder + ' วิ.'].filter(Boolean).join(' ');
}
function sessionPlanText(record) {
  const level=strengthLevels[record.strengthLevel];
  return Number.isFinite(record.plannedSeconds) ? (level?level+' · ':'')+'เวลาตามแผน '+durationText(record.plannedSeconds)+' · ' : '';
}
let training = null;
let draftFeedback;
let tickId;
let beatId;
let clockEnd;
function newTraining(focus=null) {
  training = {index:0,set:0,started:false,partial:false,cycle:1,actual:{},speed:1,pathFocus:focus,
    steps:routineFor(state.mode,state.option,state.day,focus).map(step=>({...step,left:step.seconds,done:false,
      sets:Array.from({length:step.move.dose.sets || 0},()=>({kg:usesLoad(step.move)?'':'0',rep:''}))}))};
  draftFeedback = { fatigue: '', pain: '', minutes: '' };
}
function dayKind(d) {
  if (state.sessions.some(s => s.mode === 'sport' && s.option === state.option && s.planLength === state.length && s.cycle === training.cycle && s.day === d && !s.partial)) return 'ทำแล้ว';
  if (isPathRestDay(d)) return 'พัก';
  if (practiceDay(d)) return 'ซ้อมจริง';
  if (hasSportPath() && !isCourt()) return 'ฝึก';
  return d % 7 === 0 ? 'พัก' : 'ฝึก';
}
function sportCalendar() {
  const days = lengths[state.length].days;
  return `<section class="panel"><h2>ปฏิทินแผน ${lengths[state.length].name}</h2><div class="day-grid">${Array.from({length:days},(_,i) => {
    const d=i+1, kind=dayKind(d);
    return `<button class="day-cell" data-day="${d}" aria-pressed="${state.day===d}"><b>${d}</b><small>${kind}</small></button>`;
  }).join('')}</div>${state.length===2 ? act('วนแผนเดือนถัดไป · รอบปัจจุบัน '+training.cycle,'cycle','soft') : ''}
  ${isCourt()?'<label class="field">เวลาฝึกพาเดลต่อวัน<select id="court-minutes">'+courtMinutesOptions.map(minutes=>'<option value="'+minutes+'" '+(minutes===state.courtMinutes?'selected':'')+'>'+minutes+' นาที</option>').join('')+'</select></label><p class="caption">รวมวอร์มอัปและคูลดาวน์ วันซ้อมจริงจะลดเวลาฝึกทักษะลงครึ่งหนึ่ง</p>':''}
  ${!isPathRestDay(state.day) && activeSportPath()!=='waterSki'?`<label class="check"><input id="actual" type="checkbox" ${practiceDay(state.day)?'checked':''}> ${isRunning()?'วันนี้วิ่งจริงมาแล้ว · ลดช่วงฝึกหลัก':'วันนี้มีซ้อมกีฬาจริง'}</label>`:''}</section>`;
}
function practiceDay(day) {
  return training.actual[day] ?? (!sportGuides[activeSportPath()] && !isRunning() && day % 7 === 4);
}
function adjustedSeconds(step) {
  if (state.mode!=='sport' || step.phase!==1 || !practiceDay(state.day)) return step.seconds;
  if (step.interval) return (step.interval.run + step.interval.walk) * intervalRounds(step);
  return Math.round(step.seconds / 2);
}
function trainingSeconds() { return training.steps.reduce((total,s)=>total+adjustedSeconds(s),0); }
function preview() {
  const sport = state.mode === 'sport';
  const restDay = sport && (dayKind(state.day)==='พัก' || !training.steps.length);
  const equipment = [...new Set(training.steps.flatMap(s=>s.move.equipment))].join(' · ') || 'ใช้น้ำหนักตัว';
  return screen(programs[state.mode].options[state.option].name,`${state.mode==='strength'?'<p class="notice">'+strengthLevels[state.strengthLevel]+' · '+training.steps.filter(s=>s.phase===1).length+' ท่าหลัก</p>':''}${sport?sportCalendar():''}${hasSportPath()?courtPanel():''}<section class="panel routine-preview"><h2>รายการท่าก่อนเริ่มฝึก</h2>
    <p class="caption routine-meta">${restDay?'วันพัก · เลือกวันฝึกในปฏิทิน':'เวลาตามแผน '+durationText(trainingSeconds())+' · '+equipment}</p>
    ${isRunning() && training.steps.length ? '<p class="caption">ฝึกเบา ๆ ในระดับที่ยังพูดได้ ปรับเป็นเดินเมื่อจำเป็น</p>' : ''}
    ${training.steps.some(s=>s.move.dose.sets)?'<p class="caption">เวลาเวทเป็นค่าประมาณ รวมเวลาทำซ้ำและพักระหว่างเซ็ต</p>':''}
    <ol class="routine guide-list">${training.steps.map((s,index)=>`<li><button type="button" data-guide="${index}"><span><small>${s.move.beatCues?(s.move.beatCues.length===8 && s.move.id.endsWith("Eight")?"ชุด 8 จังหวะ":"ท่าพื้นฐาน"):phases[s.phase]} · ${durationText(adjustedSeconds(s))}</small><strong>${s.move.name}</strong></span><span>ดูท่า ›</span></button></li>`).join('')}</ol>
    <div class="section-actions"><button class="button button-accent wide" data-act="start" ${restDay?'disabled':''}>เริ่มฝึก ${icon('arrow')}</button>${state.mode==='dance'?act('ฝึกเป็นแล้ว · ข้ามไปคลาสเต็ม','jump-class','soft'):''}</div></section>`);
}
let inspectedStep = 0;
let libraryStep = null;
function strengthLibrary(){
  const sections=Object.entries(strengthGroups).map(([group,ids],index)=>{
    const phase=index===0?0:group.startsWith('คูลดาวน์')?2:1;
    return `<details class="panel" ${index===0?'open':''}><summary><strong>${group}</strong> · ${ids.length} ท่า</summary><ol class="routine guide-list">${ids.map(id=>`<li><button type="button" data-library-move="${id}" data-phase="${phase}"><span><small>${moves[id].english}</small><strong>${moves[id].name}</strong></span><span>ดูท่า ›</span></button></li>`).join('')}</ol></details>`;
  });
  return screen('คลังท่าเวท',sections.join(''));
}
let motionInterval;
function stopMotion() { clearInterval(motionInterval); motionInterval=null; }
function posePair(move) {
  const ready = move.frames.every(f=>f.src);
  const pair=move.frames.map((frame,i)=>{
    const position=i===0?'ท่าเริ่ม':'ท่าจบ';
    const content=ready
      ? `<button class="zoom-pose" type="button" data-pose="${frame.src}" aria-label="ขยายภาพ ${move.name} ${position}"><img src="${frame.src}" alt="${move.name} · ${frame.label}"></button>`
      : `<div class="shot-brief"><b>${move.name}</b><small>รอสื่อ · ภาพที่ต้องถ่าย</small><span>${frame.label}</span></div>`;
    return `<figure>${content}<figcaption>${position} · ${i+1}/2${ready?'<small>'+frame.label+'</small>':''}</figcaption></figure>`;
  });
  return `<section class="pose-view"><div class="motion-pair">${pair.join('<span class="motion-arrow" aria-hidden="true">→</span>')}</div>
    ${ready?'<button type="button" class="button button-soft" data-motion aria-pressed="false">▶ ดูภาพสลับ</button>':''}</section>`;
}
function toggleMotion(button) {
  const pair=button.closest('.pose-view').querySelector('.motion-pair');
  stopMotion();
  const playing=pair.classList.toggle('playing');
  pair.classList.remove('second');
  button.setAttribute('aria-pressed',String(playing));
  button.textContent=playing?'หยุดและดูภาพคู่':'▶ ดูภาพสลับ';
  if(playing) motionInterval=setInterval(()=>pair.classList.toggle('second'),900);
}
function moveGuide(s) {
  const m=s.move, dose=m.dose;
  const prescription=m.reviewOnly ? 'เวลาทบทวน '+durationText(adjustedSeconds(s)) : dose.sets ? dose.sets+' เซ็ต × '+dose.reps+' ครั้ง · ประมาณ '+dose.secondsPerRep+' วิ./ครั้ง · พักระหว่างเซ็ต '+durationText(dose.restSeconds) : 'ฝึก '+durationText(adjustedSeconds(s))+' · พักตามแผน 0 วิ. (กดพักเองได้ 30 วิ.)';
  return `<p class="guide-meta">${m.english} · ${m.level}</p><p class="caption">อุปกรณ์ · ${m.equipment.join(' · ') || 'ใช้น้ำหนักตัว'}</p>
    ${m.combo ? comboGuide(m) : lessonMedia(m)}
    <p class="notice">${prescription}</p>
    ${s.interval?`<p>วิ่งเบา ${durationText(s.interval.run)} → เดิน ${durationText(s.interval.walk)} · ${intervalRounds(s)} รอบ</p>`:''}
    <div class="guide-tabs" role="tablist" aria-label="รายละเอียดท่า">${['วิธีทำ','ผิด-ถูก','ท่าง่ายกว่า'].map((label,i)=>`<button type="button" role="tab" id="guide-tab-${i}" data-guide-tab="${i}" aria-controls="guide-panel-${i}" aria-selected="${i===0}" tabindex="${i===0?0:-1}">${label}</button>`).join('')}</div>
    <section role="tabpanel" id="guide-panel-0" aria-labelledby="guide-tab-0"><ol class="method">${m.instructions.map(line=>'<li>'+line+'</li>').join('')}</ol>
    <dl class="tips"><dt>หายใจ</dt><dd>${m.breathing}</dd><dt>กล้ามเนื้อ</dt><dd>${m.muscles}</dd><dt>ข้อควรระวัง</dt><dd>${m.caution}</dd></dl></section>
    <section role="tabpanel" id="guide-panel-1" aria-labelledby="guide-tab-1" hidden>${m.mistakes.map(([mistake,fix])=>`<div class="form-tip"><strong>มักพลาด · ${mistake}</strong><p>วิธีแก้ · ${fix}</p></div>`).join('')}</section>
    <section role="tabpanel" id="guide-panel-2" aria-labelledby="guide-tab-2" hidden><p class="form-tip">${m.easier}</p></section>`;
}
function inspectMove() {
  const step=libraryStep || training.steps[inspectedStep];
  return screen(step.move.name,'<section class="panel"><p class="eyebrow">'+phases[step.phase]+' · ดูก่อนฝึก</p>'+moveGuide(step)+'</section>');
}
function selectGuideTab(button) {
  const tabs=[...button.parentElement.querySelectorAll('[role=tab]')];
  for(const tab of tabs){
    const selected=tab===button;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
  }
  button.focus();
}

function comboGuide(move) {
  let beat = 0;
  const chapters = move.combo.map(({id,beats}, index) => {
    const first = beat + 1;
    beat += beats;
    const cues = move.beatCues.slice(first - 1, beat);
    const demo = moves[id];
    return `<li><strong>จังหวะ ${first}–${beat} · ${demo.name}</strong>
      <ol start="${first}">${cues.map(cue => '<li>'+cue+'</li>').join('')}</ol>
      <button type="button" class="button button-soft" data-combo-demo="${index}" aria-expanded="false" aria-controls="combo-demo-${index}">ดูท่าสาธิต</button>
      <div id="combo-demo-${index}" data-combo-slot data-move="${id}" hidden></div></li>`;
  }).join('');
  return `<section class="combo-guide"><h2>ลำดับ 8 จังหวะ</h2><ol class="combo-chapters">${chapters}</ol></section>`;
}

function showComboDemo(button) {
  const guide = button.closest('.combo-guide');
  const open = button.getAttribute('aria-expanded') === 'false';
  for (const control of guide.querySelectorAll('[data-combo-demo]')) {
    const slot = document.getElementById(control.getAttribute('aria-controls'));
    const selected = control === button && open;
    control.setAttribute('aria-expanded', String(selected));
    slot.hidden = !selected;
    slot.innerHTML = selected ? lessonMedia(moves[slot.dataset.move]) : '';
  }
}

function lessonMedia(move) {
  if (move.frames.every(frame => frame.src)) {
    return posePair(move) + '<p class="caption">ภาพสาธิต · Free Exercise DB</p>';
  }
  const video = demonstrationVideos[move.id];
  if (!video) return posePair(move);
  const cover = {football:'pitch',basketball:'basket-court',ball:'pitch', dribble:'basket-court', paddle:'padel-court', grip:'padel-court', ready:'padel-court', fore:'padel-court', backhand:'padel-court', serve:'padel-court', volley:'padel-court'}[move.sport || move.id];
  const watch = 'https://www.youtube.com/watch?v=' + video.id + (video.start ? '&amp;t='+video.start+'s' : '');
  return `<section class="class-media" aria-label="วิดีโอ ${esc(move.name)}"><div class="clip-stage">
    ${cover ? '<img alt="" class="court-cover" src="assets/'+cover+'.svg">' : ''}
    <div><small>${esc(video.author)}</small><h2>${esc(move.name)}</h2>
    <button class="button button-accent" type="button" data-clip="${video.id}" data-start="${video.start || 0}" ${video.end ? 'data-end="'+video.end+'"' : ''}>${icon('play')} เล่นวิดีโอ</button></div>
    </div><div class="clip-foot"><a class="button button-soft" href="${watch}" target="_blank" rel="noopener">เปิดบน YouTube ↗</a></div></section>`;
}


function embedClip(button){
  const frame=document.createElement('iframe');
  frame.title=button.closest('section').getAttribute('aria-label');
  frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
  frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.src='https://www.youtube-nocookie.com/embed/'+button.dataset.clip+'?autoplay=1&playsinline=1&start='+Number(button.dataset.start || 0);
  if (button.dataset.end) frame.src += '&end=' + Number(button.dataset.end);
  button.closest('.clip-stage').replaceChildren(frame);
}
function clockText(seconds) { return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'); }
function stopTimers() {
  stopMotion();
  const s=training?.steps[training.index];
  if(tickId && s && state.page==='lesson') s.left=Math.max(0,Math.ceil((clockEnd-Date.now())/1000));
  clearInterval(tickId); clearInterval(beatId); tickId=beatId=null;
}
function startClock(seconds, onEnd) {
  clockEnd=Date.now()+seconds*1000;
  tickId=setInterval(()=>{
    const left=Math.max(0,Math.ceil((clockEnd-Date.now())/1000));
    const clock=document.querySelector('#clock');
    if(clock) clock.textContent=clockText(left);
    const cue=document.querySelector('#running-interval');
    if (cue) {
      const label=intervalCue(training.steps[training.index],left);
      if (cue.textContent!==label) cue.textContent=label;
    }
    if(!left){ clearInterval(tickId); tickId=null; onEnd(); }
  },200);
}
function lastSets(name) {
  for(const session of state.sessions) {
    if(session.mode!=='strength') continue;
    const step=session.exercises?.find(s=>s.name===name && s.sets?.length);
    if(step) return step.sets;
  }
  return [];
}
function setTable(s) {
  const last=lastSets(s.move.name);
  return `<table class="set-table"><caption>บันทึกรายเซ็ต</caption><thead><tr><th>เซ็ต</th><th>ครั้งก่อน<br>กก. × ครั้ง</th><th>กก.</th><th>จำนวนครั้ง</th></tr></thead><tbody>${s.sets.map((row,i)=>`<tr class="${i===training.set?'current':''}"><th>${i+1}</th><td>${last[i]?Number(last[i].kg)+' × '+Number(last[i].rep):'—'}</td>${['kg','rep'].map(k=>`<td><input aria-label="${k==='kg'?'น้ำหนัก':'จำนวนครั้ง'} เซ็ต ${i+1}" type="number" inputmode="decimal" min="${k==='kg'?0:1}" step="${k==='kg'?0.5:1}" data-set="${i}" data-key="${k}" value="${row[k]}" placeholder="—"></td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function lesson() {
  const s=training.steps[training.index], m=s.move;
  return screen(m.name,`<section class="panel lesson-content"><p class="eyebrow">${s.move.beatCues?(s.move.beatCues.length===8 && s.move.id.endsWith("Eight")?"ชุด 8 จังหวะ":"ท่าพื้นฐาน"):phases[s.phase]} · ท่า ${training.index+1}/${training.steps.length} · แผนรอบนี้ ${durationText(trainingSeconds())}</p>${moveGuide(s)}
    ${s.sets.length?setTable(s):''}
    ${s.move.beatCues?beatPanel(s.move):''}
    ${state.mode==='dance' && !s.video && s.phase!==2?act('ข้ามไปคลาสเต็ม','jump-class','link'):''}
    <p id="problem" role="alert"></p><div class="controls lesson-secondary">${act('ก่อนหน้า','prev','soft')}${act('หยุดพัก','pause','soft')}${act('ข้ามท่านี้','skip','soft')}</div></section>
    <div class="panel lesson-dock">
      ${m.reviewOnly || s.sets.length?'':`<div class="timer"><b id="clock">${clockText(s.left)}</b>${act(s.clockStarted && s.left?'จับเวลาต่อ':'เริ่มจับเวลา','clock','soft')}</div>${s.interval?`<p id="running-interval" role="status">${intervalCue(s,s.left)}</p>`:''}`}
      ${act(s.sets.length?'จบเซ็ต '+(training.set+1)+' จาก '+s.sets.length:s.video&&state.mode==='dance'?'จบคลาส · ไปยืดหลังฝึก':s.move===moves.run?'จบวิ่ง · เดินผ่อน':'ถัดไป','next')}
    </div>${act('ออกจากการฝึก','leave','link')}`);
}
function rest() {
  return screen('พักระหว่างฝึก',`<section class="panel centered"><p>${training.restBetweenSets?'พักก่อนเริ่มเซ็ต '+(training.set+1):'พักแล้วกลับไปฝึกท่าเดิม'}</p><strong class="big-clock" id="clock">${clockText(training.restSeconds)}</strong>${act('ฝึกต่อ','resume')}</section>`);
}
function exitConfirm() {
  return screen('ออกจากการฝึกครั้งนี้?',`<section class="panel"><p>เลือกว่าจะเก็บผลที่ทำไปแล้วหรือกลับไปฝึกต่อ</p><div class="stack">${act('ฝึกต่อ','resume')}${act('บันทึกแล้วออก','partial','soft')}${act('ออกโดยไม่บันทึก','discard','link')}</div></section>`);
}
function feedback() {
  return screen('ก่อนบันทึกผล',`<form class="panel stack" id="feedback"><p>${training.partial?'บันทึกเฉพาะส่วนที่ทำแล้ว':'ตรวจข้อมูลการฝึกครั้งนี้'}</p>
    <p class="caption">เวลาตามแผน ${durationText(trainingSeconds())}</p>
    ${selectField('ความเหนื่อย','fatigue',['เบา','ปานกลาง','หนัก'],draftFeedback.fatigue)}
    ${selectField('จุดที่ปวด','pain',['ไม่มี','ไหล่','หลัง','เข่า','ข้อเท้า','อื่น ๆ'],draftFeedback.pain)}
    <label class="field">เวลาที่ฝึก (นาที)<input type="number" name="minutes" min="0" max="600" required value="${draftFeedback.minutes}"></label>
    <p id="problem" role="alert"></p><button class="button button-accent">บันทึกผล</button></form>`);
}
function beatPanel(move){
  return `<section class="beat-panel"><h3>ฝึกตามจังหวะ</h3><div class="beat-dots" aria-label="จังหวะ 1 ถึง 8">${Array.from({length:8},(_,i)=>'<span>'+ (i+1)+'</span>').join('')}</div>
    <p id="beat-cue">กดเริ่มเพื่อนับ 1–8 วนซ้ำ</p>
    <label class="field">ความเร็ว<select id="speed">${[0.5,0.75,1,1.25].map(x=>`<option value="${x}" ${x===training.speed?'selected':''}>${x}×</option>`).join('')}</select></label>
    ${act('เริ่มนับจังหวะ','beat','soft')}</section>`;
}
function nextBeat(){
  const s=training.steps[training.index], i=s.beatIndex??0;
  document.querySelectorAll('.beat-dots span').forEach((dot,n)=>dot.classList.toggle('on',n===i));
  document.querySelector('#beat-cue').textContent=(i+1)+' · '+s.move.beatCues[i%s.move.beatCues.length];
  s.beatIndex=(i+1)%8;
  if(audioContext?.state==='running'){
    const tone=audioContext.createOscillator(),gain=audioContext.createGain();
    tone.frequency.value=i===0?720:480;tone.connect(gain).connect(audioContext.destination);
    gain.gain.value=.05;tone.start();tone.stop(audioContext.currentTime+.05);
  }
}
function scheduleBeat(){
  clearInterval(beatId);
  beatId=setInterval(nextBeat,60000/(programs.dance.options[state.option].bpm*training.speed));
}
function rhythm(){
  const control=document.querySelector('[data-act="beat"]');
  if(beatId){clearInterval(beatId);beatId=null;control.textContent='นับต่อ';return;}
  try{audioContext??=new AudioContext();audioContext.resume().catch(()=>{});}catch{}
  nextBeat();scheduleBeat();control.textContent='หยุดนับ';
}

const runningLevels = [
  {title:'จังหวะก้าวและการเริ่มวิ่ง',skills:['runForm','runArms','runWalk']},
  {title:'แบบฝึกประสานแขนและขา',skills:['runMarch','runSkip','runHighKnees','runLunge']},
  {title:'คุมความเร็วและวิ่งต่อเนื่อง',skills:['runPace','runSteady']},
];

const runningWeeks = [
  [['runForm','runWalk'], ['runArms'], [], ['runWalk','runMarch'], ['runArms','runLunge'], ['runWalk','runPace'], []],
  [['runForm','runMarch'], ['runSkip'], [], ['runWalk','runLunge'], ['runHighKnees','runArms'], ['runPace','runSteady'], []],
  [['runWalk','runHighKnees'], ['runMarch','runSkip'], [], ['runPace','runLunge'], ['runForm','runArms'], ['runSteady'], []],
  [['runForm','runLunge'], ['runHighKnees','runSkip'], [], ['runWalk','runMarch'], ['runPace','runArms'], ['runSteady'], []],
  [['runPace','runWalk'], ['runForm','runSteady'], [], ['runMarch','runArms'], ['runLunge'], ['runSteady'], []],
];

function runningDaySkills(day) {
  const week = Math.floor((day - 1) / 7);
  return runningWeeks[week][(day - 1) % 7];
}

function runningDaySteps(day, focus) {
  const week = Math.floor((day - 1) / 7);
  const planned = runningDaySkills(day);
  if (!planned.length) return [];
  const available = runningLevels.slice(0,unlockedSportLevel("running")+1).flatMap(level=>level.skills);
  const basics = runningLevels[0].skills;
  const ids = focus ? [focus] : [...new Set(planned.map((id,index)=>available.includes(id) ? id : basics[(day-1+index)%basics.length]))];
  const warm = [{move:moves.walk,phase:0,seconds:300}];
  const main = ids.map(id=>{
    const move = moves[id];
    const step = {move,phase:1,pathSkill:true,seconds:move.dose.seconds};
    if (id==='runWalk') {
      const interval = {run:30+Math.min(week,3)*10,walk:90,rounds:3+Math.min(week,3)};
      return {...step,interval,seconds:(interval.run+interval.walk)*interval.rounds};
    }
    if (id==='runSteady') step.seconds += week*60;
    return step;
  });
  return [...warm,...main,{move:moves.easy,phase:2,seconds:300},{move:moves.cool,phase:2,seconds:45}];
}

function intervalRounds(step) {
  return practiceDay(state.day) ? Math.ceil(step.interval.rounds / 2) : step.interval.rounds;
}
function intervalCue(step,left) {
  if (!left) return 'ครบทุกช่วง · เดินผ่อนความเร็ว';
  const {run,walk} = step.interval;
  const elapsed = adjustedSeconds(step) - left;
  const round = Math.floor(elapsed / (run + walk)) + 1;
  return `รอบ ${round}/${intervalRounds(step)} · ${elapsed % (run + walk)<run?'วิ่งเบา':'เดิน'}`;
}


const guidedWeek = [[0,1],[1],[],[0],[1,0],[0,-1],[]];
function guidedDayPattern(day) {
  return guidedWeek[(day-1)%guidedWeek.length];
}
function isPathRestDay(day) {
  if (isRunning()) return runningDaySkills(day).length===0;
  return Boolean(sportGuides[activeSportPath()] && !guidedDayPattern(day).length);
}
function guidedDaySteps(path, length, day, focus) {
  const guide=sportGuides[path];
  const pattern=guidedDayPattern(day);
  if (!pattern.length) return [];
  const reached=Math.floor((day-1)*guide.levels.length/lengths[length].days);
  const level=Math.min(unlockedSportLevel(path),reached);
  const skills=guide.levels[level].skills;
  const practice=focus ? [focus] : [...new Set(pattern.map(index=>index<0 ? guide.levels[0].skills[(day-1)%2] : skills[index]))];
  const [baseWarm,cool]=guide.bookends;
  const warm=day % 2 ? baseWarm : guide.alternateWarm;
  const secondsByPhase=[60,90+length*30+Math.min(3,Math.floor((day-1)/7))*15,60];
  return [[warm],practice,[cool]].flatMap((ids,phase)=>ids.map(id=>{
    const move=moves[id];
    return {move,phase,pathSkill:phase===1,seconds:move.reviewOnly?move.dose.seconds:secondsByPhase[phase]};
  }));
}

