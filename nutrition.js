
'use strict';

const nutritionKey = 'dabbleduck-nutrition-v1';
const nutrientLabels = {calories:'พลังงาน', protein:'โปรตีน', carbs:'คาร์บ', fat:'ไขมัน'};
const meals = ['เช้า','กลางวัน','เย็น','ว่าง'];
const sampleFoods = [
  {id:'sample-rice', name:'ข้าวสุก', basis:'100g', calories:130, protein:2.7, carbs:28, fat:0.3, sample:true},
  {id:'sample-chicken', name:'อกไก่สุก', basis:'100g', calories:165, protein:31, carbs:0, fat:3.6, sample:true},
];

const thaiMenuSource = 'https://nutrition2.anamai.moph.go.th/web-upload/6x22caac0452648c8dd1f534819ba2f16c/m_document/32006/14552/file_download/b1e88d991fb8a07533dfcbe1467774a6.pdf#page=6';
// Serving weights and lab results from Table 1. Column order follows the source.
const thaiMenuGroups = [
  {category:'ข้าวจานเดียว', unit:'จาน', dishes:[
    ["kaprao-chicken","ข้าวกะเพราไก่ (ไม่รวมไข่ดาว)",270,469,24.2,14.8,59.9],
    ["chicken-rice","ข้าวมันไก่",259,619,10.9,28,80.9],
    ["fried-rice-pork","ข้าวผัดหมู",315,581,22.7,25.2,65.8],
    ["garlic-pork","ข้าวหมูทอดกระเทียม",228,441,13.9,11.2,71],
    ["crispy-pork-kale","ข้าวคะน้าหมูกรอบ",331,546,18.2,22.7,67.2],
    ["pork-omelet","ข้าวไข่เจียวหมูสับ",342,808,27.9,53.2,54.5],
    ["red-pork-rice","ข้าวหมูแดงพร้อมน้ำราด",352,521,21.9,16.5,71.3],
    ["chicken-biryani","ข้าวหมกไก่พร้อมอาจาด",348,551,24.2,21.1,66.1],
    ["shrimp-paste-rice","ข้าวคลุกกะปิพร้อมผักแนม",325,565,20.5,19.5,76.7],
  ]},
  {category:'ข้าวราดแกง', unit:'จาน', dishes:[
    ["green-curry","ข้าวแกงเขียวหวานไก่",278,313,15.9,7.5,45.5],
    ["panang","ข้าวพะแนงหมู",288,393,21,7.6,60],
    ["massaman","ข้าวแกงมัสมั่นไก่",353,487,15.5,18,65.7],
    ["sour-curry","ข้าวแกงส้มชะอมทอด",370,397,13.9,12.7,56.6],
    ["pork-egg-stew","ข้าวราดหมูพะโล้กับไข่",338,535,25.1,18.8,66.3],
  ]},
  {category:'เส้นผัดและอาหารจานเส้น', unit:'จาน', dishes:[
    ["pad-thai","ผัดไทยกุ้งสด (ไม่รวมผักสด)",281,486,20.9,19.9,55.7],
    ["pad-see-ew","เส้นใหญ่ผัดซีอิ๊ว",320,633,16,26.8,81.9],
    ["rad-na","เส้นใหญ่ราดหน้าหมู",450,506,16.5,21.8,60.9],
    ["kua-gai","ก๋วยเตี๋ยวคั่วไก่",250,495,17.4,20.9,59.4],
    ["suki-dry","สุกี้รวมมิตรแห้ง",384,399,21.9,17,39.4],
    ["hoi-tod","หอยทอด",261,812,20.2,65.6,35.1],
    ["kanom-jeen","ขนมจีนน้ำยากะทิ",342,346,10.8,19.4,32.1],
  ]},
  {category:'ก๋วยเตี๋ยวน้ำและสุกี้น้ำ', unit:'ชาม', dishes:[
    ["tom-yum-noodles","ก๋วยเตี๋ยวเส้นเล็กต้มยำหมู",438,513,23.7,22.3,54.6],
    ["yen-ta-fo","เส้นใหญ่เย็นตาโฟ",518,381,17.5,15.9,42],
    ["wonton-noodles","บะหมี่เกี๊ยวหมูแดง",485,332,17.5,10.7,41.4],
    ["suki-chicken","สุกี้น้ำไก่",540,253,20.3,5.9,29.6],
    ["kuay-jap","ก๋วยจั๊บน้ำข้น",553,368,21.6,10.4,46.9],
  ]},
].map(({category,unit,dishes})=>({
  category,
  foods:dishes.map(([id,name,servingGrams,calories,protein,fat,carbs])=>({
    id:'thai-dish-'+id, name, servingGrams, unit, calories, protein, fat, carbs, basis:'serving',
  })),
}));

const foodNumber = new Intl.NumberFormat('th-TH',{maximumFractionDigits:1});
let foodDate = localDay(new Date());
let foodDraft = {};
let nutrition = emptyNutrition();
try { nutrition = readNutrition(); } catch { /* The app can still open when storage is unavailable. */ }

function emptyNutrition() { return {foods:[], entries:[], goals:{}, completeDates:[]}; }
function readNutrition() {
  const data = JSON.parse(localStorage.getItem(nutritionKey));
  return data ? {...emptyNutrition(), ...data} : emptyNutrition();
}
function changeNutrition(update) {
  try {
    const next = readNutrition();
    update(next);
    localStorage.setItem(nutritionKey, JSON.stringify(next));
    nutrition = next;
    return true;
  } catch (error) {
    problem(error instanceof NutritionFormError ? error.message : 'บันทึกอาหารในเครื่องไม่สำเร็จ กรุณาลองอีกครั้ง');
    return false;
  }
}
class NutritionFormError extends Error {}
function nutritionId() {
  return Array.from(crypto.getRandomValues(new Uint32Array(4)), x => x.toString(16).padStart(8,'0')).join('');
}
function foodCatalog() { return [...nutrition.foods, ...thaiMenuGroups.flatMap(group=>group.foods), ...sampleFoods]; }

function foodUnit(food) {
  return food.basis==='100g'?'กรัม':food.unit || 'หน่วย';
}
function foodOptionGroup(title,foods) {
  if (!foods.length) return '';
  const options=foods.map(food=>`<option value="${esc(food.id)}" ${food.id===foodDraft.foodId?'selected':''}>${esc(food.name)}${food.sample?' · ตัวอย่าง':food.servingGrams?' · '+food.calories+' kcal':''}</option>`).join('');
  return `<optgroup label="${title}">${options}</optgroup>`;
}
function foodOptions() {
  return [
    foodOptionGroup('อาหารของฉัน',nutrition.foods),
    ...thaiMenuGroups.map(({category,foods})=>foodOptionGroup(category,foods)),
    foodOptionGroup('วัตถุดิบตัวอย่าง',sampleFoods),
  ].join('');
}
function nutrientSummary(values) {
  return Object.entries(nutrientLabels).map(([key,label])=>label+' '+foodNumber.format(values[key])+(key==='calories'?' kcal':' กรัม')).join(' · ');
}

function nutritionAmount(food, amount) {
  const factor = amount / (food.basis==='100g'?100:1);
  return Object.fromEntries(Object.keys(nutrientLabels).map(key => [key,food[key]*factor]));
}
function foodEntries(date) { return nutrition.entries.filter(entry => entry.date===date); }
function foodTotals(entries) {
  return entries.reduce((sum,entry) => {
    const values=nutritionAmount(entry.food,entry.amount);
    for (const key of Object.keys(sum)) sum[key]+=values[key];
    return sum;
  },{calories:0,protein:0,carbs:0,fat:0});
}
function foodProgress(total,goal,label) {
  if (!goal) return '';
  const percent=Math.min(100,Math.round(100*total/goal));
  return `<div class="food-track" role="progressbar" aria-label="${label}" aria-valuenow="${percent}"><span style="width:${percent}%"></span></div>`;
}
function nutritionCard(date,title='อาหารวันนี้',open=false) {
  const entries=foodEntries(date), total=foodTotals(entries), {goals}=nutrition;
  const percent=goals.calories ? Math.min(100,100*total.calories/goals.calories) : 0;
  const stateText=nutrition.completeDates.includes(date)?'บันทึกครบแล้ว':entries.length?'บันทึก '+entries.length+' รายการ':'ยังไม่มีรายการอาหาร';
  const target=goals.calories?`เป้าหมาย ${foodNumber.format(goals.calories)} kcal`:'ยังไม่ได้ตั้งเป้าพลังงาน';
  return `<section class="panel food-card">
    <div class="section-heading"><h2>${title}</h2>${open?button('เปิดบันทึก',`data-act="food-open" data-food-date="${date}"`,'link'):act('ตั้งเป้าหมาย','food-goals','link')}</div>
    <div class="food-overview">
      <div class="food-ring" style="--food-progress:${percent}%" ${goals.calories?`role="progressbar" aria-label="พลังงานเทียบกับเป้าหมาย" aria-valuenow="${Math.round(percent)}"`:''}><div><strong>${foodNumber.format(total.calories)}</strong><small>kcal</small></div></div>
      <div><strong>${stateText}</strong><p class="caption">${target}</p>${goals.calories?`<p class="caption">${total.calories>goals.calories?'มากกว่าเป้า':'เหลือตามเป้า'} ${foodNumber.format(Math.abs(goals.calories-total.calories))} kcal</p>`:''}</div>
    </div>
    <div class="food-macros">${['protein','carbs','fat'].map(key=>`<div><small>${nutrientLabels[key]}</small><div><strong>${foodNumber.format(total[key])}</strong> <small>${goals[key]?' / '+foodNumber.format(goals[key]):''} กรัม</small></div>${foodProgress(total[key],goals[key],nutrientLabels[key])}</div>`).join('')}</div>
    ${entries.some(entry=>entry.food.sample)?'<p class="caption">ยอดรวมมีอาหารตัวอย่าง ค่าสารอาหารเป็นค่าประมาณ</p>':''}
  </section>`;
}
function foodPage() {
  const entries=foodEntries(foodDate);
  const complete=nutrition.completeDates.includes(foodDate);
  return `<div class="page food-page">${heading('อาหาร')}
    <div class="food-layout">
      <div class="stack"><div class="food-date-row">
        <label class="field">วันที่บันทึก<input id="food-date" type="date" value="${foodDate}" required></label>
        ${act('วันนี้','food-today','soft')}
      </div>${nutritionCard(foodDate,'ยอดอาหารรายวัน')}
      ${entries.length?act(complete?'ยกเลิกการยืนยัน':'ยืนยันว่าบันทึกครบ','food-complete','soft'):''}
      </div>
      <section class="panel stack"><div class="section-heading"><h2>บันทึกตามมื้อ</h2>${act('+ เพิ่มอาหาร','food-add')}</div>
        ${meals.map(meal=>{
          const list=entries.filter(entry=>entry.meal===meal);
          const sum=foodTotals(list);
          return `<div class="food-meal"><div class="section-heading"><h3>มื้อ${meal}</h3><small>${list.length?foodNumber.format(sum.calories)+' kcal':''}</small></div>
            ${list.length?'<ul class="activity-list">'+list.map(foodEntryRow).join('')+'</ul>':'<p class="caption">ยังไม่มีรายการ</p>'}
            <button type="button" class="button button-soft food-add-meal" data-food-meal="${meal}">+ เพิ่มมื้อ${meal}</button>
          </div>`;
        }).join('')}
      </section>
    </div></div>`;
}
function foodEntryRow(entry) {
  const {food,amount,id}=entry;
  const {calories}=nutritionAmount(food,amount);
  return `<li><button type="button" class="record-button" data-food-entry="${id}"><span><strong>${esc(food.name)}</strong><small>${foodNumber.format(amount)} ${foodUnit(food)}${food.sample?' · ข้อมูลตัวอย่าง':food.servingGrams?' · ค่าประมาณ':''}</small></span><small>${foodNumber.format(calories)} kcal ›</small></button></li>`;
}


function foodEntry() {
  const entry=foodDraft.entry;
  return screen(entry?'แก้รายการอาหาร':'เพิ่มอาหาร',`<form class="panel stack" id="food-entry">
    <p class="caption">${dateFormat.format(new Date(foodDate+'T12:00:00'))}</p>
    ${entry?`<h2>${esc(entry.food.name)}</h2>`:`<label class="field">อาหาร<select name="food" required><option value="">เลือกจากรายการอาหาร</option>${foodOptions()}</select></label>${act('+ สร้างอาหารของฉัน','food-new','soft')}`}
    <label class="field">มื้อ<select name="meal" required>${meals.map(meal=>`<option ${meal===(entry?.meal||foodDraft.meal)?'selected':''}>${meal}</option>`).join('')}</select></label>
    <label class="field">ปริมาณ <span id="food-unit"></span><input name="amount" type="number" min="0.01" max="10000" step="any" inputmode="decimal" value="${entry?.amount??foodDraft.amount??''}" required></label>
    <div class="caption" id="food-reference" hidden>
      <p id="food-reference-value"></p><a href="${thaiMenuSource}" target="_blank" rel="noopener">ดูข้อมูลกรมอนามัย ↗</a>
    </div>
    <p id="food-preview" class="notice" role="status">เลือกอาหารและปริมาณเพื่อดูยอดก่อนบันทึก</p>
    <button class="button button-accent" type="submit">บันทึกอาหาร</button>
    ${entry?act('ลบรายการ','food-remove','link'):''}
  </form>`);
}
function foodValuesForm(values={},required=false) {
  return `<div class="food-fields">${Object.entries(nutrientLabels).map(([key,label])=>`<label class="field">${label} (${key==='calories'?'kcal':'กรัม'})<input name="${key}" type="number" min="${required?0:0.1}" max="${key==='calories'?30000:5000}" step="any" inputmode="decimal" value="${values[key]??''}" ${required?'required':''}></label>`).join('')}</div>`;
}
function foodNew() {
  return screen('สร้างอาหารของฉัน',`<form class="panel stack" id="food-new">
    <label class="field">ชื่ออาหาร<input name="name" maxlength="80" required></label>
    <label class="field">ค่าบนฉลากคิดต่อ<select name="basis"><option value="100g">100 กรัม</option><option value="serving">1 หน่วยบริโภค</option></select></label>
    <p class="caption">กรอกจากฉลากหรือสูตรของคุณสำหรับหน่วยที่เลือก</p>
    ${foodValuesForm({},true)}<button class="button button-accent" type="submit">บันทึกลงรายการอาหาร</button></form>`);
}
function foodGoals() {
  return screen('เป้าหมายอาหาร',`<form class="panel stack" id="food-goals">
    <p class="caption">ใส่เฉพาะเป้าที่คุณต้องการติดตาม ช่องที่เว้นว่างจะแสดงยอดที่บันทึกไว้</p>
    ${foodValuesForm(nutrition.goals)}<button class="button button-accent" type="submit">บันทึกเป้าหมาย</button></form>`);
}
function foodRemove() {
  return screen('ลบรายการอาหาร?',`<section class="panel stack"><p>${esc(foodDraft.entry?.food.name)}</p>
    ${act('ลบรายการนี้','food-remove-confirm')}${act('ยกเลิก','back','soft')}</section>`);
}
function foodFormItem(form) {
  return foodDraft.entry?.food || foodCatalog().find(food=>food.id===form.elements.namedItem('food')?.value);
}
function updateFoodPreview() {
  const form=document.getElementById('food-entry');
  if (!form) return;
  const food=foodFormItem(form), input=form.elements.namedItem('amount');
  const previousChoice=form.dataset.foodChoice;
  const choice=food?.id || '';
  const changed=previousChoice!==undefined && previousChoice!==choice;
  if (!foodDraft.entry && (changed || previousChoice===undefined) && food?.servingGrams && (changed || !input.value)) {
    input.value='1';
  } else if (changed && foodCatalog().some(item=>item.id===previousChoice && item.servingGrams)) {
    input.value='';
  }
  form.dataset.foodChoice=choice;

  form.querySelector('#food-unit').textContent=food?'('+foodUnit(food)+')':'';
  const reference=form.querySelector('#food-reference');
  reference.hidden=!food?.servingGrams;
  if (food?.servingGrams) reference.querySelector('p').textContent='ค่าประมาณต่อ 1 '+foodUnit(food)+' ('+food.servingGrams+' กรัม) · '+nutrientSummary(food)+'.';
  
  const preview=form.querySelector('#food-preview');
  if (!food || !input.validity.valid || !input.value) {
    preview.textContent='เลือกอาหารและปริมาณเพื่อดูยอดก่อนบันทึก';
    return;
  }
  const total=nutritionAmount(food,Number(input.value));
  preview.textContent=nutrientSummary(total);
}
function selectFoodDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return;
  const date=new Date(value+'T12:00:00');
  if (Number.isFinite(date.getTime()) && localDay(date)===value) {
    foodDate=value;
    show('food',false);
    main.querySelector('#food-date').focus();
  }
}
function foodAction(action,dataset) {
  switch (action) {
    case 'food-open': foodDate=dataset.foodDate;navigate('food');break;
    case 'food-today': foodDate=localDay(new Date());navigate('food');break;
    case 'food-add': foodDraft={meal:dataset.foodMeal};show('foodEntry');break;
    case 'food-edit': {
      const entry=foodEntries(foodDate).find(item=>item.id===dataset.foodEntry);
      if (entry) { foodDraft={entry};show('foodEntry'); }
      break;
    }
    case 'food-new': {
      const fields=new FormData(document.getElementById('food-entry'));
      foodDraft={meal:fields.get('meal'),amount:fields.get('amount'),foodId:fields.get('food')};
      show('foodNew');break;
    }
    case 'food-goals': show('foodGoals');break;
    case 'food-remove': show('foodRemove');break;
    case 'food-remove-confirm':
      if (changeNutrition(data=>{
        data.entries=data.entries.filter(entry=>entry.id!==foodDraft.entry.id);
        data.completeDates=data.completeDates.filter(date=>date!==foodDate);
      })) root('food');
      break;
    case 'food-complete':
      if (changeNutrition(data=>{
        if (data.completeDates.includes(foodDate)) data.completeDates=data.completeDates.filter(date=>date!==foodDate);
        else if (data.entries.some(entry=>entry.date===foodDate)) data.completeDates.push(foodDate);
      })) show('food',false);
      break;
  }
}
function submitFood(form,fields) {
  const values=()=>Object.fromEntries(Object.keys(nutrientLabels).filter(key=>fields.get(key)!=='').map(key=>[key,Number(fields.get(key))]));
  if (form.id==='food-goals') {
    if (changeNutrition(data=>{data.goals=values();})) back();
  } else if (form.id==='food-new') {
    const name=fields.get('name').trim();
    if (!name) { problem('กรุณากรอกชื่ออาหาร');return; }
    const food={id:nutritionId(),name,basis:fields.get('basis'),...values()};
    if (changeNutrition(data=>{data.foods.push(food);})) { foodDraft.foodId=food.id;back(); }
  } else {
    const food=foodFormItem(form);
    const amount=Number(fields.get('amount')), meal=fields.get('meal');
    if (!food || !(amount>0 && amount<=10000) || !meals.includes(meal)) {
      problem('กรุณาเลือกอาหาร มื้อ และปริมาณให้ครบ');return;
    }
    const id=foodDraft.entry?.id || nutritionId();
    if (changeNutrition(data=>{
      const index=data.entries.findIndex(entry=>entry.id===id && entry.date===foodDate);
      if (foodDraft.entry && index<0) throw new NutritionFormError('รายการนี้ถูกลบไปแล้ว กรุณากลับหน้าบันทึกอาหาร');
      const entry={id,date:foodDate,meal,amount,food:{...food}};
      if (index<0) data.entries.push(entry); else data.entries[index]=entry;
      data.completeDates=data.completeDates.filter(date=>date!==foodDate);
    })) root('food');
  }
}

