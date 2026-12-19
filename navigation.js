'use strict';

const pages = { ...flowPages, welcome, auth, survey: questionnaire, home, programs: programsPage, setup, preview, courtIntroduction, courtKit, courtRating, courtReady, library:strengthLibrary, records:strengthRecords, session:sessionPage, vlib:videoLibrary, vmove:videoMove, inspect: inspectMove, lesson, rest, exit: exitConfirm,
  feedback, summary, history: historyPage, detail: details, profile, settings: appSettings, edit: editProfile, notifications, membership, food:foodPage, foodEntry, foodNew, foodGoals, foodSetup, foodRemove,
  loading: () => screen('กำลังโหลด', '<section class="panel centered" role="status"><progress></progress><p>กำลังเปิดข้อมูลตัวอย่าง…</p></section>'),
  declined: () => screen('ชำระเงินไม่สำเร็จ', '<section class="panel stack"><p>การสมัครสมาชิกตัวอย่างครั้งนี้ยังไม่สำเร็จ</p>'+act('เลือกแพ็กเกจอีกครั้ง','member')+act('จบการใช้งานครั้งนี้','finish','soft')+'</section>') };
const tabs = ['home','programs','food','history','profile'];
let trail=[], pendingMode=null, exitFrom='lesson', exitTo='home', busy=false;
const offline=document.createElement('div');
offline.className='offline-banner';
offline.setAttribute('role','status');
document.querySelector('.site-header').after(offline);
function updateOffline(){
  offline.hidden = navigator.onLine && !simulatedOffline;
  offline.textContent = offline.hidden?'':'ออฟไลน์ · ฝึกและเก็บผลในเครื่องนี้ได้';
}
window.addEventListener('online',updateOffline);
window.addEventListener('offline',updateOffline);
function show(page, push=true){
  stopTimers();
  if(push && state.page!==page) trail.push(state.page);
  state.page=page;
  const onboarding=['welcome','auth','survey'].includes(page) && !editing;
  document.body.classList.toggle('onboarding',onboarding);
  document.querySelector('.brand').disabled=onboarding;
  const active=tabs.includes(page)?page:page.startsWith('food')?'food':page==='detail'?'history':['membership','edit','notifications','settings'].includes(page)?'profile':'programs';
  document.querySelectorAll('.main-nav button').forEach(b=>{
    if(b.dataset.nav===active) b.setAttribute('aria-current','page'); else b.removeAttribute('aria-current');
  });
  document.querySelector('#trial-cta').textContent=membershipStatus()==='ยังไม่เริ่มทดลอง'?'ทดลองใช้ฟรี':'สมาชิก';
  main.innerHTML=pages[page]();
  if (page==='foodEntry') updateFoodPreview();
  if (page==='intakeStrength') { const f=main.querySelector('#flow-strength'); if (f) focusLimit(f); }
  updateOffline();
  document.title='DabbleDuck — '+main.querySelector('h1').textContent;
  window.scrollTo(0,0);
  main.focus({preventScroll:true});
  if(page==='rest') startClock(training.restSeconds,restEnded);
  if(page==='session') startSessionTick();
}
function root(page){trail=[]; show(page,false);}
function problem(message){
  let node=main.querySelector('#problem');
  if(!node){node=document.createElement('p');node.id='problem';node.setAttribute('role','alert');(main.querySelector('form,.panel')||main).append(node);}
  node.textContent=message;
  node.scrollIntoView({block:'nearest'});
}
function leave(target='home'){
  if(state.page!=='exit') exitFrom=state.page;
  exitTo=target;show('exit',false);
}
function navigate(page){
  if(busy) return;
  if(training?.started){leave(page);return;}
  pendingMode=null;
  if(tabs.includes(page))root(page); else show(page);
}
function back(){
  if(busy)return;
  if(state.page==='exit'){show(exitFrom,false);return;}
  if(training?.started){leave();return;}
  if(state.page==='survey' && question>0){question--;show('survey',false);return;}
  if(state.page==='membership')pendingMode=null;
  if(state.page==='welcome')return;
  if(state.page==='survey' && editing)editing=false;
  show(trail.pop() || (person.onboarded&&person.signedIn?'home':'welcome'),false);
}
function choose(mode){
  state.mode=mode;state.option=0;state.length=0;state.day=1;state.setupFrom=state.page;
  if(!Object.hasOwn(plans,state.membership.plan) && (!state.membership.trialEnd || trialExpired())){
    pendingMode=mode;show('membership');return;
  }
  enterMode(mode);
}
function updateMembership(changes){
  const old={...state.membership};
  Object.assign(state.membership,changes);
  try{save();}catch{state.membership=old;problem('บันทึกสถานะไม่สำเร็จ กรุณาลองอีกครั้ง');return false;}
  return true;
}
function afterAccess(){
  if(pendingMode){const m=pendingMode;pendingMode=null;enterMode(m,true);} else show('membership',false);
}
function showFeedback(partial){
  training.partial=partial;
  if(training.flowSport && !training.rated){show('sportRate',false);return;}
  if(draftFeedback.minutes==='') draftFeedback.minutes=String(Math.max(1,Math.ceil((Date.now()-training.startedAt)/60000)));
  show('feedback',false);
}
function advance(skip, assessed=false){
  const s=training.steps[training.index];
  if(!skip && s.pathSkill && !assessed){show('courtRating',false);return;}
  if(!skip && s.sets.length){
    const inputs=Array.from(main.querySelectorAll('[data-set="'+training.set+'"]'));
    const invalid=inputs.find(input=>input.value===''||!input.validity.valid);
    if(invalid){problem('กรอกน้ำหนักและจำนวนครั้งของเซ็ต '+(training.set+1)+' ให้ครบ');invalid.focus();return;}
    s.sets[training.set].done=true;checkRecord(s,training.set);
    if(training.set<s.sets.length-1){
      training.set++;training.restBetweenSets=true;training.restSeconds=s.move.dose.restSeconds;
      show(training.restSeconds?'rest':'lesson',false);return;
    }
  }
  stopTimers();
  if(!skip)s.done=true;
  if(training.index===training.steps.length-1){showFeedback(false);return;}
  training.index++;training.set=0;show('lesson',false);
}
function workoutRecord(){
  const exercises=training.steps.map(s=>({name:s.move.name,done:s.done,sets:s.sets.filter(r=>r.done && r.type!=='warm' && r.kg!=='' && r.rep!=='' && +r.kg>=0 && Number.isInteger(+r.rep) && +r.rep>0).map(r=>({kg:+r.kg,rep:+r.rep,...(r.rir!==''&&r.rir!==undefined&&Number.isFinite(+r.rir)?{rir:+r.rir}:{})}))})).filter(s=>s.done||s.sets.length);
  const sets=exercises.flatMap(s=>s.sets);
  const last=sets.at(-1);
  return {mode:state.mode,option:state.option,day:state.day,date:Date.now(),...(state.mode==='strength'?{strengthLevel:state.strengthLevel}:{}),plannedSeconds:trainingSeconds(),minutes:+draftFeedback.minutes,
    weight:last?.kg||0,reps:last?.rep||0,volume:sets.reduce((v,r)=>v+r.kg*r.rep,0),exercises,planLength:state.length,
    cycle:training.cycle,partial:training.partial,prs:training.prs||[],fatigue:draftFeedback.fatigue,pain:draftFeedback.pain,...(training.flowResult||{})};
}
async function saveWorkout(form){
  if(busy)return;
  Object.assign(draftFeedback,Object.fromEntries(new FormData(form)));
  const submit=form.querySelector('button');busy=true;submit.disabled=true;submit.textContent='กำลังบันทึก…';
  await new Promise(resolve=>setTimeout(resolve,220));
  const record=workoutRecord();
  try{
    if(failNext){failNext=false;throw Error();}
    state.sessions.unshift(record);save();
    state.last=record;training=null;root('summary');
  }catch{
    if(state.sessions[0]===record)state.sessions.shift();
    problem('บันทึกไม่สำเร็จ ข้อมูลยังอยู่ กดปุ่มเพื่อลองอีกครั้ง');
    submit.disabled=false;submit.textContent='ลองบันทึกอีกครั้ง';
  }finally{busy=false;}
}
function toggleClock(b){
  const s=training.steps[training.index];
  if(tickId){s.left=Math.max(0,Math.ceil((clockEnd-Date.now())/1000));clearInterval(tickId);tickId=null;b.textContent='จับเวลาต่อ';return;}
  if(!s.left)s.left=adjustedSeconds(s);
  s.clockStarted=true;
  b.textContent='หยุดจับเวลา';
  startClock(s.left,()=>{s.left=0;b.textContent='จับเวลาอีกครั้ง';});
}
function playBeat(){rhythm();}
function demoHistory(){
  const existing=state.sessions;
  const examples=Object.keys(programs).filter(mode=>!existing.some(s=>s.example && s.mode===mode)).map((mode,i)=>{
    const steps=routineFor(mode,0);
    const plannedSeconds=planSeconds(steps);
    const exercises=steps.map(s=>({name:s.move.name,done:true,
      sets:Array.from({length:s.move.dose.sets || 0},()=>({kg:usesLoad(s.move)?5:0,rep:s.move.dose.reps}))}));
    const sets=exercises.flatMap(m=>m.sets);
    const last=sets.at(-1);
    const date=new Date();date.setDate(date.getDate()-i);
    return {mode,option:0,day:1,planLength:0,cycle:1,date:date.getTime(),plannedSeconds,minutes:Math.round(plannedSeconds/60),
      weight:last?.kg||0,reps:last?.rep||0,volume:sets.reduce((sum,r)=>sum+r.kg*r.rep,0),
      fatigue:'ปานกลาง',pain:'ไม่มี',example:true,partial:false,exercises};
  });
  state.sessions=[...existing,...examples].sort((a,b)=>b.date-a.date);
  try{save();}catch{state.sessions=existing;problem('เปิดประวัติตัวอย่างไม่สำเร็จ กรุณาลองอีกครั้ง');return;}
  filter='all';historyView='list';root('history');
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled||busy)return;
  const d=b.dataset;
  if('vlibHome' in d){show('vlib');return;}
  if('vlibEq' in d){vlibEq=d.vlibEq;show('vlib',false);return;}
  if('vlibGrp' in d){vlibGrp=d.vlibGrp;show('vlib',false);return;}
  if('vlibMove' in d){vlibCurrent=d.vlibMove;show('vmove');return;}
  if('libraryMove' in d){libraryStep=strengthStep(d.libraryMove,Number(d.phase),state.strengthLevel);show('inspect');return;}
  if('guide' in d){libraryStep=null;inspectedStep=Number(d.guide);show('inspect');return;}
  if('guideTab' in d){selectGuideTab(b);return;}
  if('motion' in d){toggleMotion(b);return;}
  if (d.foodMeal) { foodAction('food-add',d);return; }
  if (d.foodEntry) { foodAction('food-edit',d);return; }
  if (d.act?.startsWith('food-')) { foodAction(d.act,d);return; }
  if(d.pose){enlargePose(b);return;}
  if ('comboDemo' in d) { showComboDemo(b); return; }
  if(d.clip){embedClip(b);return;}
  if('back' in d){back();return;}
  if(d.hero){quickStart(d.hero);return;}
  if(d.filter){filter=d.filter;show('history',false);return;}
  if(d.metric){metric=d.metric;show('history',false);return;}
  if(d.nav){navigate(d.nav);return;}
  if(d.modeChoice){choose(d.modeChoice);return;}
  if(d.day){state.day=Number(d.day);if(hasSportPath())replanPath();show('preview',false);return;}
  if(d.courtSkill){
    if(isPathRestDay(state.day)) return;
    if(sportPathLevels().slice(0,unlockedSportLevel()+1).some(l=>l.skills.includes(d.courtSkill)))replanPath(d.courtSkill);
    show('preview',false);return;
  }
  if(d.date){selectedDate=d.date;show('history',false);return;}
  if('detail' in d){detail=state.sessions[+d.detail];show('detail');return;}
  switch(d.act){
    case 'court-kit':show('courtKit');break;
    case 'court-plan':if(sportProgress().checks.length===sportPathChecks().length){newTraining();show('preview');}break;
    case 'court-ready':show('courtReady');break;
    case 'court-yes':case 'court-retry':{
      const id=training.steps[training.index].move.id;
      storeSportProgress({ratings:{...sportProgress().ratings,[id]:d.act==='court-yes'?'yes':'retry'}});
      if(d.act==='court-yes')advance(false,true);else show('lesson',false);
      break;
    }
    case 'jump-class':{
      const target=training.steps.findIndex(s=>s.video);
      if(target<0)break;
      stopTimers();
      training.steps=training.steps.filter((s,i)=>i>=target||s.done);
      training.index=training.steps.findIndex(s=>s.video);
      if(!training.started){training.started=true;training.startedAt=Date.now();}
      show('lesson',false);break;
    }
    case 'library':show('library');break;
    case 'back': back();break;
    case 'signin':case 'signup': authMode=d.act;editing=false;show('auth');break;
    case 'trial': if(updateMembership({trialEnd:Date.now()+7*dayMs}))afterAccess();break;
    case 'expire':if(updateMembership({trialEnd:Date.now()-1000}))show('membership',false);break;
    case 'member':show('membership',state.page!=='declined');break;
    case 'payment-error':show('declined');break;
    case 'finish':pendingMode=null;root('home');break;
    case 'cycle':training.cycle++;training.actual={};state.day=1;if(hasSportPath())replanPath();show('preview',false);break;
    case 'start':
      if (!training.steps.length) break;
      training.started=true;training.startedAt=Date.now();
      training.steps.forEach(s=>s.left=adjustedSeconds(s));training.view=training.steps.some(s=>s.phase===0)?'warm':'work';
      // เต้น: วอร์มอัปแยกเป็นหน้าของตัวเองแบบเดียวกับเวท แล้วค่อยเข้าหน้าเต้นจริง
      if(state.mode==='dance'&&training.view==='work')training.index=Math.max(0,training.steps.findIndex(s=>s.phase!==0));
      show(state.mode==='strength'||(state.mode==='dance'&&training.view==='warm')?'session':'lesson',false);break;
    case 'clock':toggleClock(b);break;
    case 'beat':playBeat();break;
    case 'pause':training.restBetweenSets=false;training.restSeconds=training.steps[training.index].move.dose.restSeconds || 30;show('rest',false);break;
    case 'resume':show(state.page==='exit'?exitFrom:'lesson',false);break;
    case 'prev':
      stopTimers();
      if(training.set>0)training.set--;
      else if(state.mode==='dance'&&training.steps[training.index-1]?.phase===0){backToDanceWarm();break;}
      else if(training.index>0){training.index--;training.set=0;}else{leave();break;}
      show('lesson',false);break;
    case 'next':case 'skip':advance(d.act==='skip');break;
    case 'leave':leave();break;
    case 'rest-less':shiftRest(-15);break;
    case 'rest-more':shiftRest(15);break;
    case 'records':show('records');break;
    case 'partial':showFeedback(true);break;
    case 'discard':training=null;root(exitTo);break;
    case 'list':case 'calendar':historyView=d.act;if(!selectedDate)selectedDate=localDay(new Date());show('history',false);break;
    case 'prev-month':case 'next-month':month=new Date(month.getFullYear(),month.getMonth()+(d.act==='prev-month'?-1:1),1);selectedDate=localDay(month);show('history',false);break;
    case 'edit':case 'notifications':case 'settings':show(d.act);break;
    case 'edit-goals':answers={...person};question=0;editing=true;show('survey');break;
    case 'examples':demoHistory();break;
    case 'logout':person.signedIn=false;savePerson();pendingMode=null;editing=false;root('welcome');break;
    case 'load-demo':show('loading');setTimeout(()=>{if(state.page==='loading')back();},1400);break;
  }
});
document.addEventListener('keydown',e=>{
  const tab=e.target.closest?.('[data-guide-tab]');
  if(!tab)return;
  const tabs=[...tab.parentElement.children],i=tabs.indexOf(tab);
  const next={ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
  if(next!==undefined){e.preventDefault();selectGuideTab(tabs[next]);}
});
document.addEventListener('input',e=>{
  const t=e.target;
  if (t.form?.id==='food-entry') updateFoodPreview();
  if(t.hasAttribute('data-set'))training.steps[training.index].sets[+t.dataset.set][t.dataset.key]=t.value;
  if(t.form?.id==='feedback')draftFeedback[t.name]=t.value;
});
document.addEventListener('change',e=>{
  const t=e.target;
  if (t.id==='food-date') { selectFoodDate(t.value);return; }
  if (t.form?.id==='food-entry') updateFoodPreview();
  if(t.form?.id==='survey'){
    if(survey[question][0]==='health' && t.checked){
      const exclusive=['ไม่มี','ขอข้าม'];
      t.form.querySelectorAll('input:checked').forEach(x=>{if(x!==t&&(exclusive.includes(t.value)||exclusive.includes(x.value)))x.checked=false;});
    }
    answers[survey[question][0]]=new FormData(t.form).getAll('answer');
  }
  if(t.name==='option')state.option=Number(t.value);
  if(t.name==='strengthLevel'){state.strengthLevel=t.value;show('setup',false);main.querySelector('[name=strengthLevel]:checked').focus();}
  if(t.name==='length'){state.length=+t.value;show('setup',false);main.querySelector('[name=length]:checked').focus();}
  if(t.hasAttribute('data-court-check')){
    const checks=[...main.querySelectorAll('[data-court-check]:checked')].map(x=>Number(x.dataset.courtCheck));
    storeSportProgress({checks});main.querySelector('[data-act=court-plan]').disabled=checks.length!==sportPathChecks().length;
  }
  if (t.id === 'court-minutes' && courtMinutesOptions.includes(Number(t.value))) {
    state.courtMinutes = Number(t.value);
    replanPath(training.pathFocus);
    show('preview', false);
    main.querySelector('#court-minutes').focus();
  }
  if(t.id==='actual'){training.actual[state.day]=t.checked;show('preview',false);}
  if(t.id==='speed'){training.speed=+t.value;if(beatId)scheduleBeat();}
  if(t.id==='metric'){metric=t.value;show('history',false);}
  if(t.id==='offline-demo'){simulatedOffline=t.checked;updateOffline();}
  if(t.id==='save-demo')failNext=t.checked;
});
document.addEventListener('invalid',()=>problem('กรุณากรอกข้อมูลที่จำเป็นให้ครบและตรวจสอบรูปแบบ'),true);
document.addEventListener('submit',e=>{
  e.preventDefault();if(busy)return;
  const form=e.target,fields=new FormData(form);
  if (form.id==='food-setup') { submitFoodSetup(fields);return; }
  if (['food-entry','food-new','food-goals'].includes(form.id)) { submitFood(form,fields);return; }
  switch(form.id){
    case 'auth':
      person.name=fields.get('nickname').trim();
      if(fields.get('email'))person.email=fields.get('email').trim();
      if(!person.name){problem('กรุณากรอกชื่อที่แสดง');return;}
      if(authMode==='signin' && person.onboarded){person.signedIn=true;savePerson();root('home');break;}
      answers=authMode==='signup'?{}:{...person};question=0;show('survey');break;
    case 'survey':
      if(!fields.getAll('answer').length){problem('กรุณาเลือกคำตอบก่อนดำเนินการต่อ');return;}
      answers[survey[question][0]]=fields.getAll('answer');
      if(question<survey.length-1){question++;show('survey',false);break;}
      Object.assign(person,answers,{signedIn:true,onboarded:true});savePerson();
      if(!editing && !person.body){flowAfterBody='@home';root('body');break;}
      root(editing?'profile':'home');editing=false;break;
    case 'edit-person':
      if(!fields.get('nickname').trim()){problem('กรุณากรอกชื่อที่แสดง');return;}
      answers={...person,name:fields.get('nickname').trim()};question=0;editing=true;show('survey');break;
    case 'notifications':person.notify=fields.has('enabled');person.time=fields.get('time');savePerson();back();break;
    case 'member':if(updateMembership({plan:fields.get('plan')}))afterAccess();break;
    case 'setup-form':
      state.option=+fields.get('option');state.length=+(fields.get('length')||0);state.day=1;newTraining();show(hasSportPath()?'courtIntroduction':'preview');break;
    case 'feedback':saveWorkout(form);break;
  }
});
window.addEventListener('popstate',()=>{
  history.pushState({gymwork:true},'','#app');back();
});
if(!history.state?.gymwork)history.pushState({gymwork:true},'','#app');
root(person.signedIn && person.onboarded?'home':'welcome');
function replanPath(focus=null){
  const {cycle,actual}=training;
  newTraining(focus);training.cycle=cycle;training.actual=actual;
}
document.addEventListener('keydown',e=>{if(['Tab','Enter',' '].includes(e.key))document.body.classList.add('keyboard-nav');},true);
document.addEventListener('pointerdown',()=>document.body.classList.remove('keyboard-nav'),true);

