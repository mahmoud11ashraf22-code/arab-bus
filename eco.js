// eco.js — اقتصاد أتوبيس العرب: أجرة وتذاكر ووقود وجراج ومعرض مركبات ودفتر حسابات
import * as THREE from 'three';

const KEY = 'arab-bus-eco-v1';
export const FUEL_PRICE = 1.4;   // جنيه لكل وحدة وقود
export const REPAIR_PRICE = 7;   // جنيه لكل 1% تلف

export const VEHICLES = [
  { id: 'micro',   name: 'ميكروباص تويوتا هاي إيس', kind: 'micro',   price: 0,     cap: 14, tank: 100, power: 0.95, fuel: 0.9,  color: '#eef1f2', len: 4.6,  wid: 1.95, hei: 1.95, resale: 3200 },
  { id: 'minibus', name: 'ميني باص هيونداي',        kind: 'minibus', price: 6000,  cap: 22, tank: 140, power: 1.00, fuel: 1.15, color: '#2f8f7a', len: 6.0,  wid: 2.10, hei: 2.30, resale: 6000 },
  { id: 'citybus', name: 'أتوبيس مدينة كبير',        kind: 'citybus', price: 13000, cap: 40, tank: 200, power: 0.86, fuel: 1.50, color: '#d64b3a', len: 10.0, wid: 2.40, hei: 3.00, resale: 13000 },
  { id: 'coach',   name: 'أتوبيس سفر مرسيدس',       kind: 'coach',   price: 30000, cap: 50, tank: 260, power: 1.18, fuel: 1.35, color: '#284a8f', len: 11.0, wid: 2.45, hei: 3.10, resale: 30000 }
];

export const eco = {
  money: 0, fuel: 70, dmg: 0, odo: 0, veh: 'micro',
  owned: [], ledger: [], market: [],
  runs: 0, paxTotal: 0, earned: 0, spent: 0, started: false, xp: 0,
  goal: { day: 1, target: 6, progress: 0, reward: 120, done: false }
};

const $ = s => document.querySelector(s);
const SVG = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const ICO = {
  gear: '<svg viewBox="0 0 24 24" ' + SVG + '><circle cx="12" cy="12" r="3"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>',
  store: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M3.5 9.5V20h17V9.5"/><path d="M2.5 9.5 5 4h14l2.5 5.5z"/><path d="M9.5 20v-5.5h5V20"/></svg>',
  book: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M4.5 4.5h11a3 3 0 0 1 3 3v12H7.5a3 3 0 0 1-3-3z"/><path d="M4.5 16.5h14"/></svg>'
};
function r2(n) { return Math.round(n * 100) / 100; }
function stamp() {
  const d = new Date();
  const p = n => (n < 10 ? '0' : '') + n;
  return p(d.getDate()) + '/' + p(d.getMonth() + 1) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}
function log(a, reason, kind) {
  eco.ledger.unshift({ t: stamp(), a: r2(a), r: reason, k: kind });
  if (eco.ledger.length > 250) eco.ledger.length = 250;
}
export function vehicleOf(id) { return VEHICLES.find(v => v.id === id) || VEHICLES[0]; }
export function currentVehicle() { return vehicleOf(eco.veh); }
export function ownedRecord(id) { return eco.owned.find(o => o.id === id); }

// تبديل العربية اللي بتسوقها من اللي مملوكين
export function selectVehicle(id) {
  if (id === eco.veh) return 'same';
  const rec = ownedRecord(id);
  if (!rec) return 'notowned';
  eco.veh = id;
  const v = vehicleOf(id);
  eco.fuel = Math.min(eco.fuel, v.tank);
  eco.dmg = Math.max(0, 100 - (rec.cond == null ? 100 : rec.cond));
  saveEco(); hud();
  return 'ok';
}

export function saveEco() { try { localStorage.setItem(KEY, JSON.stringify(eco)); } catch (e) { } }

export function loadEco() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) Object.assign(eco, JSON.parse(raw));
  } catch (e) { }
  if (!eco.owned || !eco.owned.length) eco.owned = [{ id: 'micro', cond: 100, plate: 'أ ب ج ١٢٣٤' }];
  // حفظ قديم أو تالف: نشيل أي عربية مش معروفة، ولو العربية اللي بتتسوق مش موجودة/مش من ملكك
  // نرجّع لأكبر عربية مملوكة بدل ما اللاعب يلاقي نفسه سايق ميكروباص من غير ما يدري
  eco.owned = eco.owned.filter(function (o) { return o && VEHICLES.some(function (v) { return v.id === o.id; }); });
  if (!eco.owned.length) eco.owned = [{ id: 'micro', cond: 100, plate: 'أ ب ج ١٢٣٤' }];
  const vehOk = VEHICLES.some(function (v) { return v.id === eco.veh; }) && eco.owned.some(function (o) { return o.id === eco.veh; });
  if (!vehOk) {
    let best = eco.owned[0];
    eco.owned.forEach(function (o) { if (vehicleOf(o.id).cap > vehicleOf(best.id).cap) best = o; });
    eco.veh = best.id;
    eco.dmg = Math.max(0, 100 - (best.cond == null ? 100 : best.cond));
    eco.fuel = Math.min(eco.fuel, vehicleOf(best.id).tank);
  }
  if (!eco.market || !eco.market.length) genMarket();
  if (!eco.started) {
    eco.started = true;
    eco.money = 250;
    log(250, 'رأس المال الابتدائي من الشركة', 'in');
  }
  saveEco();
}

function genMarket() {
  eco.market = [];
  VEHICLES.filter(v => v.price > 0).forEach(function (v, i) {
    const cond = 42 + Math.floor(Math.random() * 40);
    eco.market.push({
      id: 'used-' + v.id + '-' + i,
      vid: v.id,
      cond: cond,
      km: 60000 + Math.floor(Math.random() * 190000),
      price: Math.round(v.price * (0.30 + cond / 100 * 0.55) / 50) * 50
    });
  });
}

/* ===== money in / money out ===== */
export function goalAdd(n) {
  if (!eco.goal) eco.goal = { day: 1, target: 6, progress: 0, reward: 120, done: false };
  if (eco.goal.done) return;
  eco.goal.progress += n;
  if (eco.goal.progress >= eco.goal.target) {
    eco.goal.done = true;
    saveEco();
    earn(eco.goal.reward, 'مكافأة هدف اليوم: ' + eco.goal.target + ' راكب');
    toastEco('خلصت هدف النهاردة! +' + eco.goal.reward + ' ج');
    return;
  }
  saveEco();
}
export function goalReset(day) {
  eco.goal = { day: day, target: 6, progress: 0, reward: 120, done: false };
  saveEco();
}

export function levelOf() { return 1 + Math.floor((eco.xp || 0) / 100); }
export function xpToNext() { return 100 - ((eco.xp || 0) % 100); }
export function addXp(n) {
  eco.xp = (eco.xp || 0) + n;
  saveEco();
}

export function earn(amount, reason) {
  amount = r2(amount);
  if (!reason) throw new Error('كل دخل لازم يكون له سبب');
  eco.money = r2(eco.money + amount);
  eco.earned = r2(eco.earned + amount);
  log(amount, reason, 'in');
  saveEco(); hud();
  return amount;
}
export function spend(amount, reason) {
  amount = r2(amount);
  if (!reason) throw new Error('كل مصروف لازم يكون له سبب');
  if (eco.money < amount) return false;
  eco.money = r2(eco.money - amount);
  eco.spent = r2(eco.spent + amount);
  log(-amount, reason, 'out');
  saveEco(); hud();
  return true;
}

/* ===== fuel & wear ===== */
export function useFuel(units) {
  const v = currentVehicle();
  eco.fuel = Math.max(0, eco.fuel - units);
  if (eco.fuel <= 0.01) return true;
  return false;
}
export function addWear(amount) {
  eco.dmg = Math.min(100, eco.dmg + amount);
  const rec = ownedRecord(eco.veh);
  if (rec) rec.cond = Math.max(0, Math.round(100 - eco.dmg));
}
export function refuelCost() { return r2((currentVehicle().tank - eco.fuel) * FUEL_PRICE); }
export function refuel() {
  const v = currentVehicle();
  const missing = v.tank - eco.fuel;
  if (missing < 0.5) return 'full';
  const cost = r2(missing * FUEL_PRICE);
  if (!spend(cost, 'تعبئة ' + Math.round(missing) + ' وحدة وقود في ' + v.name)) return 'money';
  eco.fuel = v.tank;
  saveEco(); hud();
  return 'ok';
}
export function repairCost() { return r2(eco.dmg * REPAIR_PRICE); }
export function repair() {
  if (eco.dmg < 0.5) return 'clean';
  const cost = repairCost();
  if (!spend(cost, 'إصلاح ' + Math.round(eco.dmg) + '% تلف في الجراج')) return 'money';
  eco.dmg = 0;
  const rec = ownedRecord(eco.veh); if (rec) rec.cond = 100;
  saveEco(); hud();
  return 'ok';
}

/* ===== buying & selling ===== */
export function buyVehicle(vid, price, label, cond) {
  const v = vehicleOf(vid);
  if (!spend(price, 'شراء ' + (label || v.name))) return 'money';
  const rec = { id: v.id, cond: cond == null ? 100 : cond, plate: 'ج د ه ' + (1000 + Math.floor(Math.random() * 8999)) };
  eco.owned.push(rec);
  eco.veh = v.id;
  eco.fuel = Math.min(eco.fuel, v.tank);
  eco.dmg = 100 - rec.cond;
  saveEco(); hud();
  return 'ok';
}
export function sellPrice() {
  const v = currentVehicle();
  const cond = eco.dmg > 0 ? (100 - eco.dmg) : 100;
  return Math.round((v.resale || v.price) * 0.62 * (cond / 100) / 50) * 50;
}
export function sellCurrent() {
  if (eco.owned.length <= 1) return 'last';
  const v = currentVehicle();
  const price = sellPrice();
  earn(price, 'بيع ' + v.name + ' مستعملة (' + Math.round(100 - eco.dmg) + '% حالة)');
  eco.owned = eco.owned.filter(o => o.id !== eco.veh);
  eco.veh = eco.owned[0].id;
  const rec = ownedRecord(eco.veh);
  eco.dmg = rec ? 100 - rec.cond : 0;
  eco.fuel = Math.min(eco.fuel, currentVehicle().tank);
  saveEco(); hud();
  return 'ok';
}

/* ===== HUD ===== */
let onHud = null;
export function setHudHook(fn) { onHud = fn; }
export function hud() {
  const m = $('#hMoney'); if (m) m.textContent = Math.round(eco.money).toLocaleString('en-US');
  const f = $('#hFuel'); if (f) f.textContent = Math.round(eco.fuel) + 'و';
  const fc = $('#fuelChip'); if (fc) fc.classList.toggle('low', eco.fuel < currentVehicle().tank * 0.18);
  if (typeof onHud === 'function') onHud();
  const mo = $('#hMoney'); if (mo) mo.classList.toggle('neg', eco.money < 0);
}

/* ===== 3D preview ===== */
let pv = null;
function stopPreview() { if (pv) { cancelAnimationFrame(pv.raf); pv.renderer.dispose(); pv = null; } }
function startPreview(canvas, vid) {
  stopPreview();
  const r = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const w = canvas.clientWidth || 300, h = canvas.clientHeight || 170;
  r.setSize(w, h, false);
  const sc = new THREE.Scene();
  sc.add(new THREE.HemisphereLight(0xffffff, 0x2a4450, 1.15));
  const dl = new THREE.DirectionalLight(0xffffff, 1.0); dl.position.set(5, 8, 6); sc.add(dl);
  const cam = new THREE.PerspectiveCamera(38, w / h, 0.1, 120);
  const v = vehicleOf(vid);
  const span = Math.max(v.len, 4.6);
  cam.position.set(span * 1.05, span * 0.62, span * 1.25);
  cam.lookAt(0, v.hei * 0.55, 0);
  const g = makeVehicleMesh(v); sc.add(g);
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(span * 0.85, span * 0.85, 0.18, 36), new THREE.MeshLambertMaterial({ color: '#123039' }));
  floor.position.y = -0.09; sc.add(floor);
  pv = { renderer: r, scene: sc, cam: cam, raf: 0 };
  (function loop() { pv.raf = requestAnimationFrame(loop); g.rotation.y += 0.011; r.render(sc, cam); })();
}

function makeVehicleMesh(v) {
  const g = new THREE.Group();
  const L = v.len, W = v.wid, H = v.hei;
  const body = new THREE.Mesh(new THREE.BoxGeometry(W, H * 0.72, L), new THREE.MeshLambertMaterial({ color: v.color }));
  body.position.y = H * 0.36 + 0.32; g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, H * 0.2, L * 0.94), new THREE.MeshLambertMaterial({ color: '#f4f7f8' }));
  roof.position.y = H * 0.72 + 0.32; g.add(roof);
  const win = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, H * 0.3, L * 0.72), new THREE.MeshLambertMaterial({ color: '#17323d' }));
  win.position.set(0, H * 0.58 + 0.32, 0); g.add(win);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(W + 0.02, 0.14, L * 0.98), new THREE.MeshLambertMaterial({ color: '#ffd977' }));
  stripe.position.set(0, H * 0.22 + 0.32, 0); g.add(stripe);
  const wheelMat = new THREE.MeshLambertMaterial({ color: '#141a1c' });
  const wz = L * 0.32, wx = W / 2 + 0.02;
  [[-wx, wz], [wx, wz], [-wx, -wz], [wx, -wz]].forEach(function (p) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), wheelMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(p[0], 0.42, p[1]);
    g.add(wheel);
  });
  [-1, 1].forEach(function (s) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(W * 0.26, 0.16, 0.08), new THREE.MeshLambertMaterial({ color: '#fff6cf' }));
    lamp.position.set(s * W * 0.3, H * 0.3 + 0.32, -L / 2 - 0.02);
    g.add(lamp);
  });
  return g;
}

/* ===== sheets ===== */
export function closeSheets() { document.querySelectorAll('.sheet.on').forEach(s => s.classList.remove('on')); stopPreview(); }

function sheet(id, html) {
  const el = $(id);
  el.innerHTML = '<div class="inner">' + html + '</div>';
  el.classList.add('on');
}

export function openGarage() {
  const v = currentVehicle();
  const rec = ownedRecord(eco.veh) || { plate: '—' };
  let html = '<h2>' + ICO.gear + ' الجراج</h2><div class="st">' + v.name + ' — لوحة ' + rec.plate + '</div>';
  html += '<canvas id="pvCanvas" class="pv"></canvas>';
  html += '<div class="gauge"><span>وقود</span><div class="bar"><i style="width:' + (eco.fuel / v.tank * 100) + '%"></i></div><b>' + Math.round(eco.fuel) + '/' + v.tank + '</b></div>';
  html += '<div class="gauge"><span>حالة</span><div class="bar dmg"><i style="width:' + (100 - eco.dmg) + '%"></i></div><b>' + Math.round(100 - eco.dmg) + '%</b></div>';
  html += '<div class="gauge"><span>عداد</span><b class="wide">' + Math.round(eco.odo / 1000) + ' كم</b></div>';
  html += '<div class="gauge"><span>فلوس</span><b class="wide">' + Math.round(eco.money).toLocaleString('en-US') + ' ج</b></div>';
  const needFuel = v.tank - eco.fuel >= 0.5;
  const needRepair = eco.dmg >= 0.5;
  const fullTotal = Math.round((needFuel ? refuelCost() : 0) + (needRepair ? repairCost() : 0));
  if (needFuel && needRepair) html += '<button class="btn" id="btnFull">صلّح وعبي الكل — ' + fullTotal + ' ج</button>';
  html += '<button class="btn' + (needFuel && needRepair ? ' alt' : '') + '" id="btnRefuel">تعبئة وقود — ' + Math.round(refuelCost()) + ' ج</button>';
  html += '<button class="btn alt" id="btnRepair">إصلاح التلف — ' + Math.round(repairCost()) + ' ج</button>';
  html += '<div class="row2"><button class="btn ghost" id="btnLedger">دفتر الحسابات</button><button class="btn ghost" id="btnGoShow">المعرض</button></div>';
  html += '<button class="btn ghost" id="btnCloseG">قفل</button>';
  sheet('#garageSheet', html);
  startPreview($('#pvCanvas'), eco.veh);
  const bf = $('#btnFull');
  if (bf) bf.onclick = function () {
    if (eco.money < fullTotal) return toastEco('الفلوس مش كفاية — محتاج ' + fullTotal + ' ج');
    const r1 = refuel();
    const r2v = repair();
    if (r1 === 'money' || r2v === 'money') { openGarage(); return toastEco('الفلوس مش كفت الكل'); }
    toastEco('اتعبت وصلّحت — ' + fullTotal + ' ج');
    openGarage();
  };
  $('#btnRefuel').onclick = function () {
    const cost = Math.round(refuelCost());
    const r = refuel();
    if (r === 'money') return toastEco('الفلوس مش كفاية');
    if (r === 'full') return toastEco('التانك مليان');
    toastEco('اتعبت وقود — ' + cost + ' ج');
    openGarage();
  };
  $('#btnRepair').onclick = function () {
    const cost = Math.round(repairCost());
    const r = repair();
    if (r === 'money') return toastEco('الفلوس مش كفاية');
    if (r === 'clean') return toastEco('مفيش تلف');
    toastEco('اتصلحت — ' + cost + ' ج');
    openGarage();
  };
  $('#btnLedger').onclick = openLedger;
  $('#btnGoShow').onclick = openShowroom;
  $('#btnCloseG').onclick = closeSheets;
}

let selectedVid = null;
export function openShowroom() {
  const sellTxt = eco.owned.length > 1 ? ('بيعها بـ ' + Math.round(sellPrice()) + ' ج') : 'بيعها متاح لما يكون عندك أكتر من عربية';
  let html = '<h2>' + ICO.store + ' معرض المركبات</h2><div class="st">العربية الحالية: ' + currentVehicle().name + ' — ' + sellTxt + '</div>';
  html += '<div class="cards">';
  VEHICLES.forEach(function (v) {
    const own = eco.owned.some(o => o.id === v.id);
    const sel = selectedVid === v.id ? ' sel' : '';
    html += '<div class="card' + sel + '" data-vid="' + v.id + '"><b>' + v.name + '</b><span>' + v.cap + ' راكب · تانك ' + v.tank + ' · سرعة ×' + v.power.toFixed(2) + '</span><i>' + (v.price ? Math.round(v.price).toLocaleString('en-US') + ' ج' : 'مملوكة') + '</i>' + (own ? '<u>في الجراج</u>' : '') + '</div>';
  });
  html += '</div>';
  html += '<h3 class="sec">مستعمل في السوق</h3><div class="cards">';
  eco.market.forEach(function (m) {
    const v = vehicleOf(m.vid);
    const sel = selectedVid === m.id ? ' sel' : '';
    html += '<div class="card' + sel + '" data-vid="' + m.id + '"><b>' + v.name + '</b><span>حالة ' + m.cond + '% · ' + Math.round(m.km / 1000) + ' ألف كم</span><i>' + Math.round(m.price).toLocaleString('en-US') + ' ج</i><u class="disc">أرخص ' + Math.round((1 - m.price / v.price) * 100) + '%</u></div>';
  });
  html += '</div>';
  const cmp = selectedVid ? compareHTML(selectedVid) : '<div class="st">اختار عربية تشوف المقارنة</div>';
  html += '<div class="cmp">' + cmp + '</div>';
  html += '<div class="row2"><button class="btn ghost" id="btnCloseS">قفل</button><button class="btn ghost" id="btnSell">بيع العربية الحالية</button></div>';
  sheet('#showSheet', html);
  document.querySelectorAll('#showSheet .card').forEach(function (c) {
    c.onclick = function () { selectedVid = c.getAttribute('data-vid'); openShowroom(); };
  });
  $('#btnCloseS').onclick = closeSheets;
  $('#btnSell').onclick = function () {
    const r = sellCurrent();
    if (r === 'last') return toastEco('مش ممكن تبيع آخر عربية');
    openShowroom();
  };
}

function compareHTML(selId) {
  const used = selId.indexOf('used-') === 0 ? eco.market.find(m => m.id === selId) : null;
  const vid = used ? used.vid : selId;
  const v = vehicleOf(vid);
  const cur = currentVehicle();
  const price = used ? used.price : v.price;
  const cond = used ? used.cond : 100;
  const owned = eco.owned.some(o => o.id === v.id) && !used;
  let h = '<h3 class="sec">مقارنة</h3><table class="cmpT"><tr><th></th><th>' + cur.name + '</th><th>' + v.name + (used ? ' (مستعمل)' : '') + '</th></tr>';
  h += '<tr><td>سعة</td><td>' + cur.cap + '</td><td>' + v.cap + '</td></tr>';
  h += '<tr><td>تانك</td><td>' + cur.tank + '</td><td>' + v.tank + '</td></tr>';
  h += '<tr><td>قوة</td><td>×' + cur.power.toFixed(2) + '</td><td>×' + v.power.toFixed(2) + '</td></tr>';
  h += '<tr><td>حالة</td><td>' + Math.round(100 - eco.dmg) + '%</td><td>' + cond + '%</td></tr>';
  h += '<tr><td>سعر</td><td>—</td><td>' + Math.round(price).toLocaleString('en-US') + ' ج</td></tr></table>';
  if (owned) {
    if (eco.veh === v.id) h += '<div class="st">دي العربية اللي بتسوقها دلوقتي</div>';
    else h += '<button class="btn alt" id="btnSwap">بدّل للعربية دي</button>';
  }
  else h += '<button class="btn" id="btnBuy">اشتري بـ ' + Math.round(price).toLocaleString('en-US') + ' ج</button>';
  setTimeout(function () {
    const sw = document.getElementById('btnSwap');
    if (sw) sw.onclick = function () {
      const r = selectVehicle(v.id);
      if (r === 'ok') toastEco('بقيت بتسوق ' + v.name);
      openShowroom();
    };
    const b = document.getElementById('btnBuy');
    if (b) b.onclick = function () {
      // الشراءات الغالية بتحتاج ضغطة تأكيد تانية
      if (price >= 5000 && b.getAttribute('data-ok') !== '1') {
        b.setAttribute('data-ok', '1');
        b.textContent = 'متأكد؟ اضغط تاني للشراء — ' + Math.round(price).toLocaleString('en-US') + ' ج';
        setTimeout(function () {
          if (document.body.contains(b)) {
            b.removeAttribute('data-ok');
            b.textContent = 'اشتري بـ ' + Math.round(price).toLocaleString('en-US') + ' ج';
          }
        }, 5000);
        return;
      }
      const r = buyVehicle(v.id, price, (used ? 'مستعملة ' : '') + v.name, cond);
      if (r === 'money') return toastEco('الفلوس مش كفاية');
      if (used) eco.market = eco.market.filter(m => m.id !== selId);
      saveEco();
      toastEco('مبروك! ' + v.name + ' بقت عربيتك');
      openShowroom();
    };
  }, 0);
  return h;
}

export function openLedger() {
  let html = '<h2>' + ICO.book + ' دفتر الحسابات</h2><div class="st">كل جنيه داخل وخارج متسجل بسبب وتاريخ</div>';
  html += '<div class="ledTop">داخل ' + Math.round(eco.earned) + ' ج · خارج ' + Math.round(eco.spent) + ' ج · الرصيد ' + Math.round(eco.money) + ' ج</div>';
  if (!eco.ledger.length) html += '<div class="st">مفيش حركات لسه</div>';
  eco.ledger.forEach(function (e) {
    html += '<div class="led"><div><b>' + e.r + '</b><span>' + e.t + '</span></div><i class="' + (e.a > 0 ? 'in' : 'out') + '">' + (e.a > 0 ? '+' : '') + Math.round(e.a) + ' ج</i></div>';
  });
  html += '<button class="btn ghost" id="btnCloseL">قفل</button>';
  sheet('#ledgerSheet', html);
  $('#btnCloseL').onclick = closeSheets;
}

let toastT2 = null;
export function toastEco(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastT2);
  toastT2 = setTimeout(function () { el.classList.remove('on'); }, 1800);
}
