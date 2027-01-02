// sim.js — مدن، طقس، عقود شحن، شركة وموظفين، إعدادات (المرحلة التانية/التالتة)
import * as THREE from 'three';
import { eco, spend, earn, saveEco, toastEco, openGarage, openShowroom, openLedger, currentVehicle, levelOf, xpToNext, goalReset } from './eco.js?v=20270102-2300';

const KEY = 'arab-bus-sim-v1';

export const CITIES = [
  { id: 'cairo', name: 'القاهرة', tint: '#e8d9c0', strength: 0.10, sky: '#bcd6ea', fare: 1.00, weather: 'clear',
    stations: ['موقف رمسيس', 'موقف العتبة', 'محطة التحرير', 'موقف المعادي', 'موقف السيدة', 'موقف الجيزة', 'موقف الدقي', 'موقف الهرم'] },
  { id: 'alex', name: 'الإسكندرية', tint: '#cfe6ef', strength: 0.18, sky: '#a8cfe4', fare: 1.05, weather: 'rain',
    stations: ['محطة مصر', 'المنشية', 'سيدي بشر', 'العجمي', 'سموحة', 'العصافرة', 'الأنفوشي', 'المكس'] },
  { id: 'riyadh', name: 'الرياض', tint: '#f0e0bf', strength: 0.20, sky: '#cfe0e8', fare: 1.35, weather: 'haze',
    stations: ['موقف العليا', 'موقف الملز', 'النسيم', 'الخريج', 'العزيزية', 'السويدي', 'الشفا', 'النرجس'] },
  { id: 'jeddah', name: 'جدة', tint: '#e6dcc8', strength: 0.16, sky: '#b6d8e6', fare: 1.25, weather: 'clear',
    stations: ['موقف البلد', 'الحمراء', 'الروضة', 'أبحر', 'الشاطئ', 'الصفا', 'المروة', 'السلامة'] },
  { id: 'dubai', name: 'دبي', tint: '#dfe7ee', strength: 0.22, sky: '#9fc9e8', fare: 1.60, weather: 'clear',
    stations: ['موقف ديرة', 'بر دبي', 'المارينا', 'البرشاء', 'القصيص', 'الكرامة', 'السطوة', 'الخوانيج'] },
  { id: 'amman', name: 'عمّان', tint: '#efe7dc', strength: 0.20, sky: '#b9cfe0', fare: 1.20, weather: 'fog',
    stations: ['موقف العبدلي', 'الوحدات', 'جبل عمان', 'المدينة', 'الصويفية', 'تلاع العلي', 'الجبيهة', 'مرج الحمام'] }
];

export const sim = {
  city: 'cairo',
  weather: 'clear',
  contracts: [],
  active: null,
  carried: false,
  company: { name: 'شركة النيل للنقل', rep: 55, employees: [], day: 1 },
  settings: { quality: 'med', autoQuality: true, rain: true, weatherOverride: '', density: 'auto', sound: true, haptic: true },
  ach: [],
  paid: 0, delivered: 0, lastTick: 0
};

let SCENE = null, WORLD = null, BUS = null, rain = null, rainGeo = null, clockFn = null, qualityFn = null, ridersFn = null, densityFn = null, soundFn = null, rescueFn = null;
const $ = s => document.querySelector(s);

export function cityOf(id) { return CITIES.find(c => c.id === id) || CITIES[0]; }
export function cityFare() { return cityOf(sim.city).fare; }
export function cityName() { return cityOf(sim.city).name; }

export function saveSim() { try { localStorage.setItem(KEY, JSON.stringify(sim)); } catch (e) { } }
export function loadSim() {
  try { const raw = localStorage.getItem(KEY); if (raw) Object.assign(sim, JSON.parse(raw)); } catch (e) { }
  // حفظ قديم ممكن يكون ناقصه حقول جديدة → نكمّلها بدل ما اللعبة تقع
  if (!sim.company || typeof sim.company !== 'object') sim.company = { name: 'شركة النيل للنقل', rep: 55, employees: [], day: 1 };
  if (!Array.isArray(sim.company.employees)) sim.company.employees = [];
  if (typeof sim.company.rep !== 'number') sim.company.rep = 55;
  if (typeof sim.company.day !== 'number') sim.company.day = 1;
  if (!sim.settings || typeof sim.settings !== 'object') sim.settings = { quality: 'med', autoQuality: true, rain: true };
  if (typeof sim.settings.rain !== 'boolean') sim.settings.rain = true;
  if (typeof sim.settings.weatherOverride !== 'string') sim.settings.weatherOverride = '';
  if (typeof sim.settings.density !== 'string') sim.settings.density = 'auto';
  if (typeof sim.settings.sound !== 'boolean') sim.settings.sound = true;
  if (typeof sim.settings.haptic !== 'boolean') sim.settings.haptic = true;
  if (typeof sim.paid !== 'number') sim.paid = 0;
  if (typeof sim.delivered !== 'number') sim.delivered = 0;
  if (!Array.isArray(sim.ach)) sim.ach = [];
  if (typeof sim.carried !== 'boolean') sim.carried = false;
  if (!sim.contracts || !sim.contracts.length) genContracts();
  saveSim();
}

export function init(scene, world, bus, opts) {
  SCENE = scene; WORLD = world; BUS = bus;
  clockFn = opts && opts.clock;
  qualityFn = opts && opts.quality;
  ridersFn = opts && opts.riders;
  densityFn = opts && opts.density;
  soundFn = opts && opts.sound;
  rescueFn = opts && opts.rescue;
  sim.inited = true;
  buildRain();
  applyWeather(true);
  setQuality(sim.settings.autoQuality === false ? sim.settings.quality : 'auto', true);
}

function buildRain() {
  const N = 700;
  rainGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 60;
    pos[i * 3 + 1] = Math.random() * 24;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: '#a9dcf0', size: 0.16, transparent: true, opacity: 0.75, depthWrite: false });
  rain = new THREE.Points(rainGeo, mat);
  rain.visible = false;
  SCENE.add(rain);
}

/* ===== weather + day/night ===== */
let lastPhase = '';
export function applyWeather(force) {
  if (!WORLD) return;
  const c = cityOf(sim.city);
  const minutes = clockFn ? clockFn() : 480;
  const h = (minutes / 60) % 24;
  let phase = 'day';
  if (h >= 19 || h < 5) phase = 'night';
  else if (h >= 17) phase = 'dusk';
  else if (h < 7) phase = 'dawn';
  const wNow = weatherNow();
  if (!force && phase === lastPhase && wNow !== 'rain') return;
  lastPhase = phase;

  WORLD.setTint(c.tint, c.strength);
  let skyHex = c.sky, sunI = 1.0, fogD = 0, fogHex = c.sky;
  if (phase === 'night') { skyHex = '#16283c'; sunI = 0.18; fogD = 0.004; fogHex = '#16283c'; }
  else if (phase === 'dusk') { skyHex = '#e8b48a'; sunI = 0.6; fogD = 0.003; fogHex = '#e8b48a'; }
  else if (phase === 'dawn') { skyHex = '#c9b6d6'; sunI = 0.55; fogD = 0.003; fogHex = '#c9b6d6'; }

  if (wNow === 'rain') { fogD = Math.max(fogD, 0.008); fogHex = phase === 'night' ? '#1b2b34' : '#9fb4bd'; sunI *= 0.65; }
  if (wNow === 'fog') { fogD = 0.022; fogHex = phase === 'night' ? '#2a3a44' : '#cfd8dc'; sunI *= 0.8; }
  if (wNow === 'haze') { fogD = 0.012; fogHex = '#e6d9bd'; sunI *= 0.9; }

  WORLD.setSkyTint(skyHex, sunI);
  WORLD.setFog(fogHex, fogD);
  if (rain) rain.visible = wNow === 'rain' && sim.settings.rain;
}

export function weatherNow() { return (sim.settings && sim.settings.weatherOverride) || sim.weather; }
export function setWeather(w) { sim.weather = w; saveSim(); applyWeather(true); }
export function setWeatherOverride(w) {
  sim.settings.weatherOverride = w || '';
  saveSim();
  lastPhase = '';
  applyWeather(true);
}

export function update(dt, gameMinutes) {
  sim.frames = (sim.frames || 0) + 1;
  if (rain && rain.visible && BUS) {
    const p = rainGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      p[i + 1] -= dt * 26;
      if (p[i + 1] < 0) {
        p[i + 1] = 22;
        p[i] = BUS.pos.x + (Math.random() - 0.5) * 60;
        p[i + 2] = BUS.pos.z + (Math.random() - 0.5) * 60;
      }
    }
    rainGeo.attributes.position.needsUpdate = true;
    rain.position.set(0, 0, 0);
  }
  applyWeather(false);
  checkContract();
  contractTick();
  weatherDrift();

  // شغل الشركة: كل ٣٠ دقيقة لعب
  if (gameMinutes - sim.lastTick >= 30) {
    sim.lastTick = gameMinutes;
    runEmployees();
  }
  // يوم جديد: مرتبات
  const day = Math.floor(gameMinutes / 1440) + 1;
  if (day > sim.company.day) {
    sim.company.day = day;
    paySalaries();
    goalReset(day);
  }
}

function runEmployees() {
  const emps = sim.company.employees;
  if (!emps.length) return;
  let total = 0;
  emps.forEach(function (e) {
    if (eco.dmg > 85) return;
    const base = 34 * e.skill * cityFare() * (0.8 + Math.random() * 0.5);
    total += Math.round(base);
  });
  if (total > 0) earn(total, 'شغل ' + emps.length + ' موظف في ' + cityName());
}

function paySalaries() {
  const emps = sim.company.employees;
  if (!emps.length) return;
  let total = 0;
  emps.forEach(function (e) { total += e.salary; });
  if (!spend(total, 'مرتبات ' + emps.length + ' موظف — يوم ' + sim.company.day)) {
    sim.company.rep = Math.max(0, sim.company.rep - 4);
    toastEco('الفلوس مش كفت المرتبات — سمعة الشركة نزلت');
  }
}

/* ===== contracts ===== */
const CARGOS = ['شوال دقيق', 'كرتونة طماطم', 'أسطوانة غاز', 'كرسي بلاستيك', 'صندوق أدوية', 'بطيخ', 'كرتونة ملابس'];
export function genContracts() {
  sim.contracts = [];
  for (let i = 0; i < 3; i++) {
    const N = cityOf(sim.city).stations.length;
    const from = Math.floor(Math.random() * N);
    const to = (from + 1 + Math.floor(Math.random() * Math.min(4, N - 1))) % N;
    const urgent = i === 0 && Math.random() < 0.55;
    sim.contracts.push({
      id: 'c' + Date.now() + i,
      cargo: CARGOS[Math.floor(Math.random() * CARGOS.length)],
      from: from, to: to,
      pay: Math.round((70 + Math.random() * 190) * cityFare() * (urgent ? 1.35 : 1)),
      weight: 40 + Math.floor(Math.random() * 60),
      urgent: urgent,
      deadline: urgent && clockFn ? Math.round(clockFn() + 50) : null
    });
  }
  saveSim();
}

export function acceptContract(id) {
  const c = sim.contracts.find(x => x.id === id);
  if (!c || sim.active) return false;
  sim.active = c; sim.carried = false;
  sim.contracts = sim.contracts.filter(x => x.id !== id);
  saveSim();
  toastEco('قبلت عقد ' + c.cargo + ' — روح ' + stName(c.from));
  return true;
}

function clockText(mins) {
  const m = Math.floor(mins) % 1440;
  const hh = Math.floor(m / 60), mm = m % 60;
  return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
}

function stName(i) {
  const names = cityOf(sim.city).stations;
  return names[i % names.length];
}

function checkContract() {
  const a = sim.active;
  if (!a || !WORLD || !BUS) return;
  const st = WORLD.stations[a.carried ? a.to : a.from];
  if (!st) return;
  const d = Math.hypot(BUS.pos.x - st.x, BUS.pos.z - st.z);
  sim.dbg = { d: Math.round(d * 10) / 10, r: st.radius, sp: BUS.speed, tick: (sim.dbg ? sim.dbg.tick + 1 : 1) };
  if (d < st.radius && Math.abs(BUS.speed) < 0.4) {
    if (!a.carried) {
      a.carried = true;
      toastEco('حمّلت ' + a.cargo + ' — ودّيها ' + stName(a.to));
      saveSim();
    } else {
      let pay = a.pay;
      let late = false;
      if (a.deadline && clockFn && clockFn() > a.deadline) { pay = Math.round(pay * 0.6); late = true; }
      earn(pay, 'عقد شحن: ' + a.cargo + ' → ' + stName(a.to) + (late ? ' (متأخر)' : ''));
      sim.paid += pay;
      sim.delivered++;
      if (sim.company) sim.company.rep = Math.min(100, sim.company.rep + 2);
      sim.active = null; sim.carried = false;
      genContracts();
      toastEco('سلّمت ' + a.cargo + ' — قبضت ' + pay + ' ج' + (late ? ' (اتأخرت)' : ''));
    }
  }
}

/* ===== تغيّر الطقس مع الوقت ===== */
let wDriftAt = 0;
function weatherDrift() {
  if (!clockFn) return;
  const now = clockFn();
  if (!wDriftAt) { wDriftAt = now; return; }
  if (now - wDriftAt < 180) return;              // كل ٣ ساعات لعب
  wDriftAt = now;
  if (sim.settings && sim.settings.weatherOverride) return;   // اللاعب مختار الطقس بنفسه
  const city = cityOf(sim.city);
  const base = sim.weather || 'clear';
  if (Math.random() > 0.45) return;
  const pool = ['clear', 'clear', city.weather, city.weather, 'fog', 'haze', 'rain'];
  let pick = pool[Math.floor(Math.random() * pool.length)];
  if (pick === base) pick = base === 'clear' ? 'rain' : 'clear';
  sim.weather = pick;
  saveSim();
  applyWeather(true);
  const nm = pick === 'rain' ? 'الدنيا بتغمّد — مطر' : pick === 'fog' ? 'شبورة على الطريق' : pick === 'haze' ? 'الجو بقى ترابي' : 'الدنيا صفت';
  toastEco('🌦 ' + nm);
}

/* ===== تنبيهات ميعاد العقد ===== */
let cwKey = '', cwMin = false, cwLate = false;
function contractTick() {
  const a = sim.active;
  if (!a || !a.deadline || !clockFn) { cwKey = ''; cwMin = false; cwLate = false; return; }
  const key = a.id || 'c';
  if (key !== cwKey) { cwKey = key; cwMin = false; cwLate = false; }
  const left = a.deadline - clockFn();
  if (!cwMin && left > 0 && left <= 1) {
    cwMin = true;
    toastEco('⏱ باقي دقيقة على ميعاد العقد — ' + (a.carried ? 'سلّم في ' + stName(a.to) : 'استلم من ' + stName(a.from)));
  }
  if (!cwLate && left <= 0) {
    cwLate = true;
    toastEco('⚠ اتأخرت على العقد — الأجرة هتنقص ٤٠٪ لو سلّمت بعد كده');
  }
}

/* ===== travel ===== */
export function travelCost(id) {
  const c = cityOf(id);
  const from = cityOf(sim.city);
  const dist = Math.abs(CITIES.indexOf(c) - CITIES.indexOf(from));
  return Math.round((90 + dist * 55) * (1 + c.fare));
}

export function travelTo(id) {
  if (id === sim.city) return 'same';
  // الركاب اللي على الأتوبيس رايحين مواقف المدينة دي — السفر بيهم بيخلّيهم مايعرفوش ينزلوا
  if (ridersFn) {
    const rr = ridersFn();
    if (rr && rr.pax > 0) return 'riders';
  }
  const cost = travelCost(id);
  if (!spend(cost, 'سفر من ' + cityName() + ' إلى ' + cityOf(id).name)) return 'money';
  sim.city = id;
  sim.weather = cityOf(id).weather;
  sim.active = null; sim.carried = false;
  sim.contracts = [];
  genContracts();
  if (WORLD) WORLD.setStationNames(cityOf(id).stations);
  applyWeather(true);
  saveSim();
  return 'ok';
}

/* ===== employees ===== */
const NAMES = ['سيد', 'حسن', 'مصطفى', 'عبدالله', 'رامي', 'هاني', 'طارق', 'عمرو', 'شريف', 'وليد'];
export const HIRE_COST = 1500;

export function hireEmployee() {
  if (sim.company.employees.length >= 6) return 'max';
  if (!spend(HIRE_COST, 'تعيين موظف جديد في ' + sim.company.name)) return 'money';
  const used = sim.company.employees.map(e => e.name);
  const pool = NAMES.filter(n => used.indexOf(n) < 0);
  const name = pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'موظف ' + (sim.company.employees.length + 1);
  const skill = 0.8 + Math.random() * 0.7;
  sim.company.employees.push({ name: name, skill: Math.round(skill * 100) / 100, salary: 140, trips: 0 });
  saveSim();
  toastEco('اتعيّن ' + name + ' — مرتب 140 ج/يوم');
  return 'ok';
}

export function fireEmployee(name) {
  sim.company.employees = sim.company.employees.filter(e => e.name !== name);
  saveSim();
}

/* ===== settings ===== */
export function tierName(q) { return q === 'low' ? 'منخفضة' : q === 'med' ? 'متوسطة' : 'عالية'; }

// اختيار وضع الجرافيك حسب الجهاز: موبايل متوسط يبدأ متوسط، وضعيف يبدأ منخفض
export function detectQuality() {
  try {
    const cores = navigator.hardwareConcurrency || 4;
    const mem = navigator.deviceMemory || 0;
    const dpr = window.devicePixelRatio || 1;
    const small = Math.min(window.innerWidth, window.innerHeight) < 520;
    if (cores <= 4 || (mem && mem <= 3)) return 'low';
    if (cores <= 6 || (mem && mem <= 4) || (small && dpr >= 3)) return 'med';
    return 'high';
  } catch (e) { return 'med'; }
}

export function setQuality(q, silent) {
  if (q === 'auto') { sim.settings.autoQuality = true; q = detectQuality(); }
  else sim.settings.autoQuality = false;
  sim.settings.quality = q;
  if (qualityFn) qualityFn(q);
  saveSim();
  if (!silent) toastEco(sim.settings.autoQuality ? 'الجودة تلقائي · ' + tierName(q) : 'الجودة: ' + tierName(q));
}

/* ===== UI ===== */
const SVG = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const I = {
  box: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M3.5 8 12 4l8.5 4v8L12 20l-8.5-4z"/><path d="M3.5 8 12 12l8.5-4M12 12v8"/></svg>',
  map: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/></svg>',
  office: '<svg viewBox="0 0 24 24" ' + SVG + '><rect x="4" y="3.5" width="16" height="17" rx="2"/><path d="M8 8h3M13 8h3M8 12h3M13 12h3M8 16h3M13 16h3"/></svg>',
  gear: '<svg viewBox="0 0 24 24" ' + SVG + '><circle cx="12" cy="12" r="3"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>',
  book: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M4.5 4.5h11a3 3 0 0 1 3 3v12H7.5a3 3 0 0 1-3-3z"/><path d="M4.5 16.5h14"/></svg>',
  store: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M3.5 9.5V20h17V9.5"/><path d="M2.5 9.5 5 4h14l2.5 5.5z"/><path d="M9.5 20v-5.5h5V20"/></svg>',
  trophy: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 5.5H4.5v1.5a3 3 0 0 0 3 3M17 5.5h2.5V7a3 3 0 0 1-3 3"/><path d="M12 13v4M8.5 20h7"/></svg>',
  rescue: '<svg viewBox="0 0 24 24" ' + SVG + '><circle cx="12" cy="12" r="8"/><path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20"/><path d="M14.8 9.2 12 12l-1.4-1.4"/></svg>',
  person: '<svg viewBox="0 0 24 24" ' + SVG + '><circle cx="12" cy="8" r="3.4"/><path d="M4.8 20c.6-3.6 3.6-6 7.2-6s6.6 2.4 7.2 6"/></svg>',
  menu: '<svg viewBox="0 0 24 24" ' + SVG + '><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
};

function sheet(id, html) {
  const el = $(id);
  el.innerHTML = '<div class="inner">' + html + '</div>';
  el.classList.add('on');
}
export function closeSheets() { document.querySelectorAll('.sheet.on').forEach(s => s.classList.remove('on')); }

export function openMenu() {
  closeSheets();
  let h = '<h2>' + I.menu + ' القائمة</h2><div class="st">' + cityName() + ' · ' + eco.money.toFixed(0) + ' ج</div>';
  h += '<div class="grid2">';
  h += '<button class="tile" id="mContracts">' + I.box + '<span>عقود الشحن</span></button>';
  h += '<button class="tile" id="mCompany">' + I.office + '<span>الشركة</span></button>';
  h += '<button class="tile" id="mMap">' + I.map + '<span>الخريطة</span></button>';
  h += '<button class="tile" id="mGarage">' + I.gear + '<span>الجراج</span></button>';
  h += '<button class="tile" id="mShow">' + I.store + '<span>المعرض</span></button>';
  h += '<button class="tile" id="mLedger">' + I.book + '<span>الحسابات</span></button>';
  h += '<button class="tile" id="mRescue">' + I.rescue + '<span>رجّعني لموقف</span></button>';
  h += '<button class="tile" id="mAch">' + I.trophy + '<span>الإنجازات</span></button>';
  h += '<button class="tile" id="mRiders">' + I.person + '<span>الركاب</span></button>';
  h += '<button class="tile" id="mHelp">' + I.book + '<span>طريقة اللعب</span></button>';
  h += '<button class="tile" id="mSettings">' + I.gear + '<span>الإعدادات</span></button>';
  h += '</div>';
  h += '<button class="btn ghost" id="mClose">قفل</button>';
  sheet('#menuSheet', h);
  $('#mContracts').onclick = openContracts;
  $('#mCompany').onclick = openCompany;
  $('#mMap').onclick = openMap;
  $('#mGarage').onclick = function () { closeSheets(); openGarage(); };
  $('#mShow').onclick = function () { closeSheets(); openShowroom(); };
  $('#mLedger').onclick = function () { closeSheets(); openLedger(); };
  $('#mRescue').onclick = function () { if (rescueFn) { rescueFn(); closeSheets(); } else toastEco('مش متاح دلوقتي'); };
  $('#mAch').onclick = openAchievements;
  $('#mRiders').onclick = openRiders;
  $('#mHelp').onclick = openHelp;
  $('#mSettings').onclick = openSettingsPanel;
  $('#mClose').onclick = closeSheets;
}

export function openHelp() {
  let h = '<h2>' + I.book + ' طريقة اللعب</h2><div class="st">كل اللي محتاجه عشان تبدأ وتسوق صح</div>';
  h += '<h3 class="sec">السواقة</h3><div class="cards">';
  h += '<div class="card"><b>العجلة</b><span>لف العجلة بإيدك يمين وشمال — على الكيبورد الأسهم أو A و D</span></div>';
  h += '<div class="card"><b>البنزين والفرامل</b><span>زر «بزين» تحت يمين و«فرامل» تحت شمال — الكيبورد W و S</span></div>';
  h += '<div class="card"><b>البين (توربو)</b><span>دفعة سرعة قصيرة — زر التوربو أو Shift</span></div>';
  h += '<div class="card"><b>الكلاكس</b><span>زر الكلاكس أو حرف H — بس متكترش، الركاب بيتضايقوا</span></div>';
  h += '<div class="card"><b>الكاميرا</b><span>تبدّل بين الكاميرا الخلفية وكاميرا السواق — زر الكاميرا أو C</span></div>';
  h += '</div>';
  h += '<h3 class="sec">الركاب والمحطات</h3><div class="cards">';
  h += '<div class="card"><b>المحطة</b><span>عمود أخضر على الرصيف — قف جنبه تنزّل راكب وتاخد أجرة وإكرامية</span></div>';
  h += '<div class="card"><b>وقفة مضبوطة</b><span>قف بالعربية جوه الدايرة الهامة عشان الإكرامية تبقى أكبر</span></div>';
  h += '<div class="card"><b>لو فاتت المحطة</b><span>الراكب بيتضايق ورضا الركاب يقل — راقب عداد الرضا فوق</span></div>';
  h += '<div class="card"><b>عربيات الطريق</b><span>خد بالك من الإشارات والمطبات وأعمال الطريق والحوادث — كل واحدة ليها تصرف صح</span></div>';
  h += '</div>';
  h += '<h3 class="sec">الشغل والفلوس</h3><div class="cards">';
  h += '<div class="card"><b>عقود الشحن</b><span>من القائمة — استلم الحمولة وودّيها المحطة التانية قبل الميعاد</span></div>';
  h += '<div class="card"><b>الجراج والمعرض</b><span>بنزين وتصليح وعربيات أحسن</span></div>';
  h += '<div class="card"><b>الشركة</b><span>عيّن موظفين يكسبوا لك وانت واقف</span></div>';
  h += '<div class="card"><b>الحسابات</b><span>كل قرش داخل وخارج — عشان تعرف بتكسب ولا بتخسر</span></div>';
  h += '</div>';
  h += '<h3 class="sec">الطقس والجودة</h3><div class="cards">';
  h += '<div class="card"><b>الطقس</b><span>من الإعدادات: مطر بيلغبط الفرملة، ضباب بيقلل الرؤية، غبار جو ترابي — أو سيبه تلقائي حسب المدينة</span></div>';
  h += '<div class="card"><b>الجودة</b><span>لو اللعبة بتتقل على جهازك نزّلها منخفضة — أسرع بكتير</span></div>';
  h += '</div>';
  h += '<button class="btn ghost" id="hBack">رجوع</button>';
  sheet('#helpSheet', h);
  $('#hBack').onclick = openMenu;
}

export function openRiders() {
  const rows = ridersFn ? ridersFn() : { list: [], cap: 0, pax: 0 };
  let h = '<h2>' + I.person + ' الركاب على الأتوبيس</h2>';
  h += '<div class="st">' + rows.pax + ' من ' + rows.cap + ' كرسي · دخل الرحلة ' + Math.round(rows.earned || 0) + ' ج</div>';
  if (!rows.list.length) {
    h += '<div class="st">مفيش ركاب — قف عند أي موقف فيه ناس مستنيين واركبهم</div>';
  } else {
    h += '<div class="cards">';
    rows.list.forEach(function (r) {
      const away = r.dist === null || r.dist === undefined ? '' : (r.dist < 0 ? 'فات الموقف' : 'على بعد ' + Math.round(r.dist) + 'م');
      h += '<div class="card"><b>' + r.dest + '</b><span>' + (r.seats > 1 ? r.seats + ' كراسي · ' : '') + (r.type === 'vip' ? 'راكب VIP · ' : '') + (away || 'مش في الطريق') + '</span><i>' + Math.round(r.fare || 0) + ' ج</i></div>';
    });
    h += '</div>';
    if (rows.nextName) h += '<div class="st">أقرب موقف: ' + rows.nextName + (rows.nextDist ? ' · ' + Math.round(rows.nextDist) + 'م' : '') + '</div>';
  }
  h += '<button class="btn ghost" id="rBack">رجوع</button>';
  sheet('#riderSheet', h);
  $('#rBack').onclick = openMenu;
}

/* ===== الإنجازات ===== */
export const ACH = [
  { id: 'pax1', name: 'أول راكب', desc: 'ركّب أول راكب في الأتوبيس', target: 1, prog: function (s) { return s.paxTotal; }, test: function (s) { return s.paxTotal >= 1; } },
  { id: 'pax25', name: '٢٥ راكب', desc: 'وصّل ٢٥ راكب إجمالي', target: 25, prog: function (s) { return s.paxTotal; }, test: function (s) { return s.paxTotal >= 25; } },
  { id: 'pax100', name: '١٠٠ راكب', desc: 'وصّل ١٠٠ راكب إجمالي', target: 100, prog: function (s) { return s.paxTotal; }, test: function (s) { return s.paxTotal >= 100; } },
  { id: 'drop10', name: 'نزّلت ١٠', desc: 'نزّل ١٠ ركاب في رحلة واحدة', target: 10, prog: function (s) { return s.dropped; }, test: function (s) { return s.dropped >= 10; } },
  { id: 'contract1', name: 'أول عقد', desc: 'سلّم أول عقد شحن', target: 1, prog: function (s) { return s.delivered; }, test: function (s) { return s.delivered >= 1; } },
  { id: 'earn1000', name: '١٠٠٠ ج', desc: 'اكسب ١٠٠٠ ج إجمالي', target: 1000, prog: function (s) { return s.earned; }, test: function (s) { return s.earned >= 1000; } },
  { id: 'lap1', name: 'لفّة كاملة', desc: 'خلّص لفّة على الطريق كله', target: 1, prog: function (s) { return s.laps; }, test: function (s) { return s.laps >= 1; } },
  { id: 'lap5', name: '٥ لفّات', desc: 'خلّص ٥ لفّات', target: 5, prog: function (s) { return s.laps; }, test: function (s) { return s.laps >= 5; } },
  { id: 'car2', name: 'عربية تانية', desc: 'امتلك عربيتين', target: 2, prog: function (s) { return s.owned; }, test: function (s) { return s.owned >= 2; } },
  { id: 'staff3', name: 'شركة شغّالة', desc: 'عيّن ٣ موظفين', target: 3, prog: function (s) { return s.employees; }, test: function (s) { return s.employees >= 3; } },
  { id: 'level5', name: 'مستوى ٥', desc: 'اوصل للمستوى الخامس', target: 5, prog: function (s) { return s.level; }, test: function (s) { return s.level >= 5; } },
  { id: 'earn5000', name: '٥٠٠٠ ج', desc: 'اكسب ٥٠٠٠ ج إجمالي', target: 5000, prog: function (s) { return s.earned; }, test: function (s) { return s.earned >= 5000; } },
  { id: 'pax500', name: '٥٠٠ راكب', desc: 'وصّل ٥٠٠ راكب إجمالي', target: 500, prog: function (s) { return s.paxTotal; }, test: function (s) { return s.paxTotal >= 500; } },
  { id: 'lap20', name: '٢٠ لفّة', desc: 'خلّص ٢٠ لفّة على الطريق', target: 20, prog: function (s) { return s.laps; }, test: function (s) { return s.laps >= 20; } },
  { id: 'level10', name: 'مستوى ١٠', desc: 'اوصل للمستوى العاشر', target: 10, prog: function (s) { return s.level; }, test: function (s) { return s.level >= 10; } },
  { id: 'contract5', name: '٥ عقود', desc: 'سلّم ٥ عقود شحن', target: 5, prog: function (s) { return s.delivered; }, test: function (s) { return s.delivered >= 5; } },
  { id: 'combo5', name: 'كومبو ٥', desc: '٥ وقفات مضبوطة ورا بعض', target: 5, prog: function (s) { return s.combo || 0; }, test: function (s) { return (s.combo || 0) >= 5; } }
];

export function checkAchievements(st) {
  if (!Array.isArray(sim.ach)) sim.ach = [];
  let changed = false;
  if (st && typeof st === 'object') {
    sim.stats = { paxTotal: st.paxTotal | 0, earned: st.earned | 0, dropped: st.dropped | 0, laps: st.laps | 0, employees: st.employees | 0, delivered: st.delivered | 0, owned: st.owned | 0, level: st.level | 0, combo: st.combo | 0 };
  }
  for (let i = 0; i < ACH.length; i++) {
    const a = ACH[i];
    if (sim.ach.indexOf(a.id) >= 0) continue;
    let ok = false;
    try { ok = !!a.test(st || {}); } catch (e) { ok = false; }
    if (ok) {
      sim.ach.push(a.id);
      changed = true;
      toastEco('🏆 إنجاز: ' + a.name);
    }
  }
  if (changed) saveSim();
  return changed;
}

export function openAchievements() {
  const got = Array.isArray(sim.ach) ? sim.ach : [];
  let h = '<h2>' + I.trophy + ' الإنجازات</h2><div class="st">' + got.length + ' من ' + ACH.length + ' — بتتفتح لوحدها وانت بتلعب</div>';
  h += '<div class="cards">';
  ACH.forEach(function (a) {
    const on = got.indexOf(a.id) >= 0;
    let ptx = '';
    if (!on && a.target && a.target > 1 && a.prog && sim.stats) {
      const cur = Math.max(0, Math.min(a.target, Math.round(a.prog(sim.stats) || 0)));
      ptx = ' · ' + cur + '/' + a.target;
    }
    h += '<div class="card' + (on ? ' sel' : '') + '"><b>' + (on ? '🏆 ' : '🔒 ') + a.name + '</b><span>' + a.desc + ptx + '</span><i>' + (on ? 'تم' : 'مقفول') + '</i></div>';
  });
  h += '</div><button class="btn ghost" id="aBack">رجوع</button>';
  sheet('#achSheet', h);
  $('#aBack').onclick = openMenu;
}

export function openContracts() {
  let h = '<h2>' + I.box + ' عقود الشحن</h2><div class="st">' + cityName() + ' · سمعتك ' + sim.company.rep + '%</div>';
  if (sim.active) {
    const a = sim.active;
    const rem = a.deadline && clockFn ? Math.round(a.deadline - clockFn()) : null;
    h += '<div class="card sel"><b>' + a.cargo + (a.urgent ? ' · مستعجل' : '') + '</b><span>' + (a.carried ? 'محمّل — ودّيه ' + stName(a.to) : 'روح استلم من ' + stName(a.from)) + (rem !== null ? ' · باقي ' + Math.max(0, rem) + ' دقيقة لعب' : '') + '</span><i>' + a.pay + ' ج</i></div>';
  } else {
    h += '<div class="st">مفيش عقد شغّال — اختار واحد</div>';
  }
  h += '<h3 class="sec">عقود متاحة</h3><div class="cards">';
  sim.contracts.forEach(function (c) {
    h += '<div class="card" data-cid="' + c.id + '"><b>' + c.cargo + ' · ' + c.weight + ' كجم' + (c.urgent ? ' · مستعجل' : '') + '</b><span>' + stName(c.from) + ' → ' + stName(c.to) + (c.deadline ? ' · قبل ' + clockText(c.deadline) : '') + '</span><i>' + c.pay + ' ج</i></div>';
  });
  if (!sim.contracts.length) h += '<div class="st">مفيش عقود — اسافر مدينة تانية أو استنى</div>';
  h += '</div>';
  h += '<div class="row2"><button class="btn ghost" id="cBack">رجوع</button><button class="btn ghost" id="cNew">عقود جديدة</button></div>';
  sheet('#contractSheet', h);
  document.querySelectorAll('#contractSheet .card[data-cid]').forEach(function (el) {
    el.onclick = function () {
      if (acceptContract(el.getAttribute('data-cid'))) openContracts();
      else toastEco('عندك عقد شغّال بالفعل');
    };
  });
  $('#cBack').onclick = openMenu;
  $('#cNew').onclick = function () { if (!sim.active) { genContracts(); openContracts(); } };
}

export function openCompany() {
  const c = sim.company;
  const daily = c.employees.reduce(function (s, e) { return s + e.salary; }, 0);
  const hourly = c.employees.reduce(function (s, e) { return s + 34 * e.skill * cityFare(); }, 0);
  let h = '<h2>' + I.office + ' ' + c.name + '</h2>';
  h += '<div class="st">سمعة ' + c.rep + '% · يوم ' + c.day + ' · ' + c.employees.length + ' موظف</div>';
  h += '<div class="gauge"><span>مرتبات</span><b class="wide">' + daily + ' ج/يوم</b></div>';
  h += '<div class="gauge"><span>إيراد</span><b class="wide">~' + Math.round(hourly) + ' ج/ساعة لعب</b></div>';
  h += '<div class="gauge"><span>تسليمات</span><b class="wide">' + sim.delivered + ' · ' + sim.paid + ' ج</b></div>';
  h += '<h3 class="sec">الموظفين</h3><div class="cards">';
  if (!c.employees.length) h += '<div class="st">مفيش موظفين — عيّن واحد يشتغل بدالك</div>';
  c.employees.forEach(function (e) {
    h += '<div class="card"><b>' + e.name + '</b><span>مهارة ' + e.skill + ' · مرتب ' + e.salary + ' ج</span><i>' + Math.round(34 * e.skill * cityFare()) + ' ج/س</i><u data-fire="' + e.name + '">فصل</u></div>';
  });
  h += '</div>';
  h += '<button class="btn" id="btnHire">عيّن موظف — ' + HIRE_COST + ' ج</button>';
  h += '<button class="btn ghost" id="coBack">رجوع</button>';
  sheet('#companySheet', h);
  $('#btnHire').onclick = function () {
    const r = hireEmployee();
    if (r === 'money') return toastEco('الفلوس مش كفاية');
    if (r === 'max') return toastEco('الحد ٦ موظفين');
    openCompany();
  };
  document.querySelectorAll('#companySheet u[data-fire]').forEach(function (el) {
    el.onclick = function (ev) { ev.stopPropagation(); fireEmployee(el.getAttribute('data-fire')); openCompany(); };
  });
  $('#coBack').onclick = openMenu;
}

export function openMap() {
  let h = '<h2>' + I.map + ' خريطة المدن</h2><div class="st">انت في ' + cityName() + ' · ' + eco.money.toFixed(0) + ' ج</div>';
  const aboard = ridersFn ? ridersFn() : null;
  if (aboard && aboard.pax > 0) h += '<div class="st">فيه ' + aboard.pax + ' راكب على الأتوبيس — نزّلهم الأول قبل السفر</div>';
  h += '<div class="cards">';
  CITIES.forEach(function (c) {
    const here = c.id === sim.city;
    const cost = travelCost(c.id);
    h += '<div class="card' + (here ? ' sel' : '') + '" data-city="' + c.id + '"><b>' + c.name + '</b><span>' + c.stations[0] + ' · جو ' + wName(c.weather) + '</span><i>' + (here ? 'انت هنا' : cost + ' ج') + '</i></div>';
  });
  h += '</div><button class="btn ghost" id="mapBack">رجوع</button>';
  sheet('#mapSheet', h);
  document.querySelectorAll('#mapSheet .card[data-city]').forEach(function (el) {
    el.onclick = function () {
      const id = el.getAttribute('data-city');
      const r = travelTo(id);
      if (r === 'money') return toastEco('الفلوس مش كفاية للسفر');
      if (r === 'same') return toastEco('انت هنا بالفعل');
      if (r === 'riders') return toastEco('نزّل الركاب الأول قبل ما تسافر — ' + (ridersFn ? ridersFn().pax : 0) + ' راكب على الأتوبيس');
      toastEco('وصلت ' + cityName());
      openMap();
    };
  });
  $('#mapBack').onclick = openMenu;
}

function wName(w) { return w === 'rain' ? 'مطر' : w === 'fog' ? 'ضباب' : w === 'haze' ? 'غبار' : 'صافي'; }

export function openSettingsPanel() {
  const q = sim.settings.quality;
  let h = '<h2>' + I.gear + ' الإعدادات</h2><div class="st">الجودة بتأثر على السلاسة على الموبايل</div>';
  h += '<div class="cards">';
  const det = detectQuality();
  h += '<div class="card' + (sim.settings.autoQuality ? ' sel' : '') + '" data-q="auto"><b>تلقائي</b><span>حسب جهازك · ' + tierName(det) + '</span></div>';
  h += '<div class="card' + (!sim.settings.autoQuality && q === 'low' ? ' sel' : '') + '" data-q="low"><b>منخفضة</b><span>أسرع على الأجهزة الضعيفة</span></div>';
  h += '<div class="card' + (!sim.settings.autoQuality && q === 'med' ? ' sel' : '') + '" data-q="med"><b>متوسطة</b><span>توازن (الافتراضي)</span></div>';
  h += '<div class="card' + (!sim.settings.autoQuality && q === 'high' ? ' sel' : '') + '" data-q="high"><b>عالية</b><span>أحلى شكل</span></div>';
  h += '<div class="card' + (sim.settings.rain ? ' sel' : '') + '" data-rain="1"><b>المطر</b><span>' + (sim.settings.rain ? 'شغّال' : 'مقفول') + '</span></div>';
  h += '</div>';
  const wo = sim.settings.weatherOverride || '';
  h += '<div class="st">الطقس — بيأثر على الفرملة والرؤية</div><div class="cards">';
  h += '<div class="card' + (!wo ? ' sel' : '') + '" data-w=""><b>تلقائي</b><span>حسب المدينة</span></div>';
  h += '<div class="card' + (wo === 'clear' ? ' sel' : '') + '" data-w="clear"><b>صافي</b><span>أسرع وأوضح</span></div>';
  h += '<div class="card' + (wo === 'rain' ? ' sel' : '') + '" data-w="rain"><b>مطر</b><span>فرملة أضعف</span></div>';
  h += '<div class="card' + (wo === 'fog' ? ' sel' : '') + '" data-w="fog"><b>ضباب</b><span>رؤية أقل</span></div>';
  h += '<div class="card' + (wo === 'haze' ? ' sel' : '') + '" data-w="haze"><b>غبار</b><span>جو ترابي</span></div>';
  h += '</div>';
  const dn = sim.settings.density || 'auto';
  h += '<div class="st">الزحمة — عدد العربيات في الشارع</div><div class="cards">';
  h += '<div class="card' + (dn === 'auto' ? ' sel' : '') + '" data-den="auto"><b>تلقائي</b><span>عربيات أكتر كل ما مستواك يعلى</span></div>';
  h += '<div class="card' + (dn === 'calm' ? ' sel' : '') + '" data-den="calm"><b>هادي</b><span>شارع أسهل — مناسب للتعلم أو جهاز بطيء</span></div>';
  h += '<div class="card' + (dn === 'busy' ? ' sel' : '') + '" data-den="busy"><b>مزدحم</b><span>عربيات أكتر — تحدّي أكبر وخد بالك من الحوادث</span></div>';
  h += '</div>';
  h += '<div class="st">الصوت والاهتزاز</div><div class="cards">';
  h += '<div class="card' + (sim.settings.sound ? ' sel' : '') + '" data-snd="1"><b>الصوت</b><span>' + (sim.settings.sound ? 'شغّال' : 'مقفول') + '</span></div>';
  h += '<div class="card' + (sim.settings.haptic ? ' sel' : '') + '" data-hap="1"><b>الاهتزاز</b><span>' + (sim.settings.haptic ? 'شغّال' : 'مقفول') + '</span></div>';
  h += '</div>';
  let ver = '';
  try {
    const scr = document.querySelector('script[src*="main.js"]');
    const src = scr ? scr.getAttribute('src') : '';
    ver = src && src.indexOf('?v=') >= 0 ? src.split('?v=')[1] : '';
  } catch (e) { ver = ''; }
  if (ver) h += '<div class="st">الإصدار ' + ver + '</div>';
  h += '<button class="btn ghost" id="stBack">رجوع</button>';
  sheet('#settingsSheet', h);
  document.querySelectorAll('#settingsSheet .card[data-q]').forEach(function (el) {
    el.onclick = function () { setQuality(el.getAttribute('data-q')); openSettingsPanel(); };
  });
  document.querySelectorAll('#settingsSheet .card[data-w]').forEach(function (el) {
    el.onclick = function () { setWeatherOverride(el.getAttribute('data-w')); openSettingsPanel(); };
  });
  document.querySelectorAll('#settingsSheet .card[data-snd]').forEach(function (el) {
    el.onclick = function () {
      sim.settings.sound = !sim.settings.sound;
      saveSim();
      if (soundFn) soundFn();
      toastEco('الصوت: ' + (sim.settings.sound ? 'شغّال' : 'مقفول'));
      openSettingsPanel();
    };
  });
  document.querySelectorAll('#settingsSheet .card[data-hap]').forEach(function (el) {
    el.onclick = function () {
      sim.settings.haptic = !sim.settings.haptic;
      saveSim();
      toastEco('الاهتزاز: ' + (sim.settings.haptic ? 'شغّال' : 'مقفول'));
      openSettingsPanel();
    };
  });
  document.querySelectorAll('#settingsSheet .card[data-den]').forEach(function (el) {
    el.onclick = function () {
      sim.settings.density = el.getAttribute('data-den');
      saveSim();
      if (densityFn) densityFn();
      toastEco('الزحمة: ' + (sim.settings.density === 'calm' ? 'هادي' : sim.settings.density === 'busy' ? 'مزدحم' : 'تلقائي'));
      openSettingsPanel();
    };
  });
  const r = document.querySelector('#settingsSheet .card[data-rain]');
  if (r) r.onclick = function () { sim.settings.rain = !sim.settings.rain; saveSim(); applyWeather(true); openSettingsPanel(); };
  $('#stBack').onclick = openMenu;
}

export function testContract() {
  const out = [];
  if (!sim.active && sim.contracts.length) acceptContract(sim.contracts[0].id);
  const a = sim.active;
  if (!a) return 'no active contract';
  out.push('active ' + a.from + '->' + a.to + ' pay ' + a.pay);
  const st1 = WORLD.stations[a.from];
  BUS.pos.set(st1.x - 3, 0, st1.z); BUS.speed = 0; BUS.sync();
  checkContract();
  out.push('pickup carried=' + a.carried);
  const st2 = WORLD.stations[a.to];
  BUS.pos.set(st2.x - 3, 0, st2.z); BUS.speed = 0; BUS.sync();
  checkContract();
  out.push('drop active=' + !!sim.active + ' money=' + eco.money + ' led=' + eco.ledger.length + ' last=' + (eco.ledger[0] ? eco.ledger[0].r : '-'));
  return out.join(' | ');
}

export function activeContractText() {
  if (!sim.active) return '';
  const a = sim.active;
  let txt = (a.carried ? 'سلّم ' + a.cargo + ' في ' : 'استلم ' + a.cargo + ' من ') + stName(a.carried ? a.to : a.from);
  if (a.deadline && clockFn) {
    const left = Math.round(a.deadline - clockFn());
    if (left > 0) txt += ' · باقي ' + left + 'د ⏱';
    else txt += ' · اتأخرت ⚠';
  } else if (a.urgent) txt += ' · مستعجل ⏱';
  return txt;
}
