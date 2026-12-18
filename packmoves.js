'use strict';
// ท่าจาก Free Exercise Pack (videoLib) กลายเป็นท่าจริงใน moves: ใช้จัดโปรแกรม ใช้เปลี่ยนท่า และบันทึกน้ำหนักได้
// ทุกท่ามี region = กล้ามเนื้อย่อย (อกบน/กลาง/ล่าง ไหล่หน้า/ข้าง/หลัง ฯลฯ) เพื่อจัดวันฝึกแบบคนเคยเล่น
// id ของท่าในแพ็ก = 'p_' + id ใน videoLib · ยังไม่มีขั้นตอนทำรายท่า (ใช้คลิปสาธิตแทน)

const packRegions = {
  chestUpper: ['อกบน', 'chest', 'c'], chestMid: ['อกกลาง', 'chest', 'c'], chestLower: ['อกล่าง', 'chest', 'c'], chestFly: ['อก · ฟลาย', 'chest', 'i'],
  shoulderFront: ['ไหล่หน้า', 'shoulder', 'c'], shoulderSide: ['ไหล่ข้าง', 'shoulder', 'i'], shoulderRear: ['ไหล่หลัง', 'shoulder', 'i'], traps: ['บ่า', 'back', 'i'],
  tricepPush: ['หลังแขน · ดันลง', 'tricep', 'i'], tricepOver: ['หลังแขน · เหนือศีรษะ', 'tricep', 'i'],
  bicep: ['หน้าแขน', 'bicep', 'i'], bicepHammer: ['หน้าแขน · แฮมเมอร์', 'bicep', 'i'], forearm: ['ปลายแขน', 'bicep', 'i'],
  lat: ['หลังกว้าง · ดึงลง', 'back', 'c'], backRow: ['หลังหนา · โรว์', 'back', 'c'], lowerBack: ['หลังล่าง', 'back', 'i'],
  quad: ['ต้นขาหน้า · สควอท', 'legs', 'c'], quadIso: ['ต้นขาหน้า', 'legs', 'i'], single: ['ขาทีละข้าง', 'legs', 'c'],
  hinge: ['ต้นขาหลัง · ก้น', 'legs', 'c'], hamCurl: ['ต้นขาหลัง', 'legs', 'i'], glute: ['ก้น', 'legs', 'c'], calf: ['น่อง', 'legs', 'i'],
  abs: ['หน้าท้อง', 'core', 'a'], oblique: ['ท้องด้านข้าง', 'core', 'a'],
  cardio: ['คาร์ดิโอ', 'cardio', 't'], stretchUpper: ['ยืดเหยียดส่วนบน', 'stretch', 't'], stretchLower: ['ยืดเหยียดส่วนล่าง', 'stretch', 't'],
};
const packFamilyName = { chest: 'อก', shoulder: 'ไหล่', tricep: 'หลังแขน', bicep: 'หน้าแขน', back: 'หลัง', legs: 'ขา', core: 'แกนกลาง' };

function packRegion(id, en) {
  const n = en.toLowerCase(), has = (...k) => k.some(x => n.includes(x));
  if (id.startsWith('Stretching')) return id.includes('Upper') ? 'stretchUpper' : 'stretchLower';
  if (id.includes('_Cardio_')) return 'cardio';
  if (id.includes('_ABS_') || has('plank shoulder tap', 'body saw')) return has('side bend', 'side crunch', 'side bridge') ? 'oblique' : 'abs';
  if (has('shrug')) return 'traps';
  if (has('face pull', 'rear delt', 'reverse fly', 'external rotation')) return 'shoulderRear';
  if (has('lateral raise', 'upright row')) return 'shoulderSide';
  if (has('front raise', 'shoulder press', 'shoulders press', 'hammer press', 'pike push')) return 'shoulderFront';
  if (has('wrist', 'deviation')) return 'forearm';
  if (has('close grip bench', 'pushdown', 'kickback', 'high pulley', 'bench dip') && !has('donkey')) return 'tricepPush';
  if (has('tricep')) return 'tricepOver';
  if (has('hammer curl')) return 'bicepHammer';
  if (has('curl') && !has('leg curl', 'hamstring curl')) return 'bicep';
  if (has('fly', 'pec deck', 'crossover')) return 'chestFly';
  if (has('pullover')) return id.includes('_Chest_') ? 'chestFly' : 'lat';
  if ((has('incline') && has('press', 'bench')) || has('decline push up')) return 'chestUpper';
  if ((has('decline') && has('press')) || has('dip', 'incline push up')) return 'chestLower';
  if (id.includes('_Chest_') || has('push up', 'pseudo')) return 'chestMid';
  if (has('pull up', 'pulldown')) return 'lat';
  if (has('back extension', 'superman')) return 'lowerBack';
  if (has('row')) return 'backRow';
  if (has('calf')) return 'calf';
  if (has('leg curl', 'hamstring curl')) return 'hamCurl';
  if (has('leg extension')) return 'quadIso';
  if (has('deadlift', 'good morning', 'reverse hyper')) return 'hinge';
  if (has('hip thrust', 'glute bridge', 'kickback', 'abduction')) return 'glute';
  if (has('split squat', 'lunge', 'pistol')) return 'single';
  return 'quad';
}

// อุปกรณ์ของแต่ละท่า: ตรงกับค่าที่ผู้ใช้เลือกในหน้า "เริ่มเวท" (บ้าน/ยิม)
const packEquipName = { Barbell: 'บาร์เบล', Dumbbell: 'ดัมเบล', Cable_Machine: 'เคเบิล', Gym_Machine: 'เครื่องยิม', Smith_Machine: 'สมิธแมชชีน', Resistance_Band: 'ยางยืด', TRX_Suspension: 'TRX' };
const BAR = 'บาร์โหนหรือราวดิป';
function packEquipment(id, en) {
  const key = Object.keys(packEquipName).find(k => id.startsWith(k + '_'));
  const n = en.toLowerCase(), list = key ? [packEquipName[key]] : [];
  if (['Barbell', 'Dumbbell', 'Smith_Machine'].includes(key) && /bench|incline|decline|seated|preacher|hip thrust|seal|lying|spider/.test(n) && !/incline bicep curl/.test(n) || key === 'Dumbbell' && /incline bicep curl/.test(n)) list.push('ม้านั่งเวท');
  if (!key && /pull up|inverted row|chest dip/.test(n) || key === 'Resistance_Band' && /assisted/.test(n)) list.push(BAR);
  if (/bench dip/.test(n)) list.push('ราวหรือเก้าอี้มั่นคง');
  if (/jump rope/.test(n)) list.push('เชือกกระโดด');
  if (/bench kneeling lat/.test(n)) list.push('ม้านั่งเวท');
  return list;
}

// ลำดับความชอบตอนจัดโปรแกรม: ท่าหลักแบบมาตรฐานมาก่อนท่าดัดแปลง
const packVariant = /squeeze|spider|reverse grip|pendlay|seal|landmine|one arm|single arm|assisted|atomic|deficit|pseudo|behind back|renegade|sumo|kneeling|plate|incline front|cocoons|v up|decline sit|overhead bicep|bayesian|squatting|lying bicep|floor press|good morning|reverse hyper|single leg|pistol|knee drive|hammer grip|deviation|bent over crossover|high pulley|external rotation|half kneeling|upright|kickback|lying|front raise/;
const packRank = {
  gym: { c: ['บาร์เบล', 'ดัมเบล', 'เครื่องยิม', 'สมิธแมชชีน', 'เคเบิล', '', 'ยางยืด', 'TRX'], i: ['เคเบิล', 'ดัมเบล', 'เครื่องยิม', 'บาร์เบล', 'สมิธแมชชีน', '', 'ยางยืด', 'TRX'] },
  home: { c: ['บาร์เบล', 'ดัมเบล', 'ยางยืด', 'TRX', '', 'เคเบิล', 'เครื่องยิม', 'สมิธแมชชีน'], i: ['ดัมเบล', 'ยางยืด', 'TRX', '', 'บาร์เบล', 'เคเบิล', 'เครื่องยิม', 'สมิธแมชชีน'] },
};

const packIds = [];
(function buildPackMoves() {
  if (typeof videoLib === 'undefined') return;
  videoLib.forEach(v => {
    if (/side view/i.test(v.en)) return; // มุมกล้องที่สองของท่าเดิม เก็บไว้ในคลังวิดีโออย่างเดียว
    const region = packRegion(v.id, v.en), [label, family, kind] = packRegions[region];
    const equipment = packEquipment(v.id, v.en);
    const dose = kind === 'c' ? { sets: 3, reps: 8, secondsPerRep: 4, restSeconds: 90 }
      : kind === 'i' ? { sets: 2, reps: 12, secondsPerRep: 3, restSeconds: 60 }
      : kind === 'a' ? { sets: 2, reps: 15, secondsPerRep: 3, restSeconds: 45 }
      : { seconds: 40, restSeconds: 0 };
    const id = 'p_' + v.id;
    moves[id] = {
      id, pack: true, region, family, kind, name: v.th, english: v.en, level: 'ทั่วไป', equipment,
      video: 'assets/videos/lib/' + v.id + '.mp4', muscles: label, instructions: [], mistakes: [], frames: [], dose,
      caution: 'ดูคลิปสาธิตก่อน เริ่มจากน้ำหนักเบาที่คุมท่าได้', easier: '',
    };
    packIds.push(id);
  });
})();

// ท่าเดิมในแอป (มีขั้นตอนทำ) ก็ผูกกับกล้ามเนื้อย่อย เพื่อให้เปลี่ยนไปใช้ท่าในแพ็กได้
const curatedRegion = { bench: 'chestMid', push: 'chestMid', kneePush: 'chestMid', row: 'backRow', selfRow: 'backRow', pulldown: 'lat', press: 'shoulderFront', raise: 'shoulderSide', proneW: 'shoulderRear', curl: 'bicep', extension: 'tricepOver', goblet: 'quad', squat: 'quad', lunge: 'single', stepup: 'single', rdl: 'hinge', hinge: 'hinge', bridge: 'glute', calf: 'calf', plank: 'abs', deadbug: 'abs', bird: 'abs' };
function moveRegion(m) { return m.region || curatedRegion[m.id]; }

function packPlace() { return person.flow?.strength?.place === 'home' ? 'home' : 'gym'; }
function packScore(m, place, kind = m.kind) {
  const rank = packRank[place][kind === 'c' ? 'c' : 'i'];
  const eq = m.equipment.find(e => rank.includes(e)) || '';
  return rank.indexOf(eq) * 10 + (packVariant.test(m.english.toLowerCase()) ? 5 : 0) + m.equipment.length;
}
function packPool(region, available, place = packPlace()) {
  return packIds.filter(id => moves[id].region === region && available(id)).sort((a, b) => packScore(moves[a], place) - packScore(moves[b], place) || a.localeCompare(b));
}
// เลือกท่าแรกที่ใช้ได้ของ slot (slot = กล้ามเนื้อย่อย หรือรายการทางเลือก) ไม่ซ้ำท่าที่เลือกแล้ว
// ถ้ากล้ามเนื้อย่อยเดียวกันมาสองครั้ง ครั้งที่สองเลือกอุปกรณ์ต่างจากครั้งแรก เช่น บาร์เบลโรว์ แล้วเคเบิลโรว์
function packPick(slot, available, used) {
  for (const region of [].concat(slot)) {
    const before = used.filter(id => moves[id]?.region === region).map(id => moves[id].equipment[0]);
    let pool = packPool(region, available).filter(id => !used.includes(id));
    if (before.length) { const place = packPlace(); pool = pool.sort((a, b) => packScore(moves[a], place, 'i') - packScore(moves[b], place, 'i')); }
    const id = pool.find(id => !before.includes(moves[id].equipment[0])) || pool[0];
    if (id) return id;
  }
  // ไม่มีท่าในแพ็กที่ใช้อุปกรณ์ที่มี: ใช้ท่าพื้นฐานของแอปที่ฝึกกล้ามเนื้อส่วนเดียวกัน
  for (const region of [].concat(slot)) {
    const id = Object.keys(curatedRegion).find(id => curatedRegion[id] === region && moves[id] && available(id) && !used.includes(id));
    if (id) return id;
  }
  return null;
}

// วันฝึกแบบคนเคยเล่น เช่น Push: อกกลาง/บน/ล่าง (+ฟลาย) · ไหล่หน้า/ข้าง/หลัง · หลังแขนดันลง + เหนือศีรษะ
const regionPlans = {
  push: {
    beginner: ['chestMid', 'chestUpper', 'chestLower', 'shoulderFront', 'shoulderSide', 'shoulderRear', 'tricepPush', 'tricepOver'],
    intermediate: ['chestMid', 'chestUpper', 'chestLower', 'chestFly', 'shoulderFront', 'shoulderSide', 'shoulderRear', 'tricepPush', 'tricepOver'],
  },
  pull: {
    beginner: ['lat', 'backRow', 'backRow', 'shoulderRear', 'bicep', 'bicepHammer'],
    intermediate: ['lat', 'backRow', ['lat', 'backRow'], 'backRow', 'traps', 'shoulderRear', 'bicep', 'bicepHammer'],
  },
  lower: {
    beginner: ['quad', 'hinge', 'single', ['hamCurl', 'glute'], 'calf', 'abs'],
    intermediate: ['quad', 'hinge', 'single', ['quadIso', 'quad'], ['hamCurl', 'hinge'], 'glute', 'calf', 'abs'],
  },
  upper: {
    beginner: ['chestMid', 'backRow', 'shoulderFront', 'lat', 'shoulderSide', 'bicep', 'tricepPush'],
    intermediate: ['chestMid', 'backRow', 'chestUpper', 'lat', 'shoulderSide', 'shoulderRear', 'bicep', 'tricepOver'],
  },
  full: {
    beginner: ['quad', 'chestMid', 'backRow', 'hinge', 'shoulderFront', 'abs'],
    intermediate: ['quad', 'chestMid', 'backRow', 'hinge', 'lat', 'shoulderSide', 'abs'],
  },
};
regionPlans.legs = regionPlans.lower;
// จุดที่อยากเน้น → ท่าเสริมหนึ่งท่าจากกล้ามเนื้อย่อยนี้
const regionFocus = { chest: ['chestFly', 'chestUpper'], back: ['lat', 'backRow'], shoulder: ['shoulderSide', 'shoulderRear'], arms: ['bicep', 'tricepOver'], legs: ['single', 'quad'], glutes: ['glute', 'hinge'], core: ['abs', 'oblique'] };

// ใช้จัดท่าเมื่อผู้ใช้เคยเล่นเวทแล้ว (ไม่ถึง 6 เดือน / เกิน 6 เดือน) มือใหม่ยังใช้แผนพื้นฐานที่มีขั้นตอนทำครบ
function useRegionPlan() { return ['short', 'long'].includes(person.flow?.strength?.exp); }
function regionMain(split, level, available) {
  const plan = (regionPlans[split] || regionPlans.full)[level] || regionPlans.full.beginner;
  const used = [];
  plan.forEach(slot => { const id = packPick(slot, available, used); if (id) used.push(id); });
  return used;
}

// ตัวเลือก "เปลี่ยนท่า…": กล้ามเนื้อย่อยเดียวกันก่อน แล้วตามด้วยส่วนอื่นของกล้ามเนื้อกลุ่มเดียวกัน
function regionSwapGroups(move, available, usedIds) {
  const region = moveRegion(move);
  if (!region) return [];
  const family = packRegions[region][1];
  const regions = [region, ...Object.keys(packRegions).filter(r => r !== region && packRegions[r][1] === family)];
  return regions.map(r => [packRegions[r][0], packPool(r, available).filter(id => !usedIds.has(id))]).filter(([, ids]) => ids.length);
}
