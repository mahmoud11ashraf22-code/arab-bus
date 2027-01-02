// main.js — أتوبيس العرب 3D (المرحلة الأولى)
import * as THREE from 'three';
import { buildWorld } from './world.js?v=20270102-0200';
import { createBus } from './bus.js?v=20270102-0200';
import { sim, loadSim, init as initSim, update as updateSim, applyWeather, openMenu, cityName, activeContractText, setQuality, weatherNow, checkAchievements } from './sim.js?v=20270102-0200';
import { eco, loadEco, saveEco, earn, spend, useFuel, addWear, hud, openGarage, openShowroom, openLedger, currentVehicle, toastEco, buyVehicle, refuel, refuelCost, addXp, goalAdd, goalReset, levelOf } from './eco.js?v=20270102-0200';

const SAVE_KEY = 'arab-bus-3d-v1';
const $ = (s) => document.querySelector(s);

const S = 'fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"';
const ICONS = {
  clock: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  pin: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 21s6-6.2 6-10.6A6 6 0 0 0 6 10.4C6 14.8 12 21 12 21z"/><circle cx="12" cy="10.2" r="2.2"/></svg>',
  person: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="8" r="3.3"/><path d="M5.5 20c0-3.7 2.9-6.2 6.5-6.2s6.5 2.5 6.5 6.2"/></svg>',
  cam: '<svg viewBox="0 0 24 24" ' + S + '><rect x="2.5" y="7" width="12.5" height="10" rx="2"/><path d="M15 11l6-3.5v9L15 13z"/></svg>',
  money: '<svg viewBox="0 0 24 24" ' + S + '><rect x="2.5" y="6.5" width="19" height="11" rx="2.5"/><circle cx="12" cy="12" r="2.6"/></svg>',
  fuel: '<svg viewBox="0 0 24 24" ' + S + '><path d="M5 20V6a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v14"/><path d="M4 20h11"/><path d="M14 9h2.5a2 2 0 0 1 2 2v5a1.6 1.6 0 0 0 3.2 0V9.5L19 6"/></svg>',
  gear: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="3"/><path d="M12 2.6v3M12 18.4v3M2.6 12h3M18.4 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/></svg>',
  menu: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  store: '<svg viewBox="0 0 24 24" ' + S + '><path d="M3.5 9.5V20h17V9.5"/><path d="M2.5 9.5 5 4h14l2.5 5.5z"/><path d="M9.5 20v-5.5h5V20"/></svg>',
  horn: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 10v4h3l5 4V6l-5 4H4z"/><path d="M16 9.2c1.3 1.6 1.3 4.4 0 6"/><path d="M18.6 6.6c2.5 3 2.5 7.8 0 10.8"/></svg>',
  rain: '<svg viewBox="0 0 24 24" ' + S + '><path d="M7 15h10a3.4 3.4 0 0 0 .3-6.8A5 5 0 0 0 7.6 8 3.5 3.5 0 0 0 7 15z"/><path d="M8.5 18l-.8 2M12 18l-.8 2M15.5 18l-.8 2"/></svg>'
};
$('#i1').innerHTML = ICONS.clock;
$('#i2').innerHTML = ICONS.pin;
$('#i3').innerHTML = ICONS.person;
$('#btnCam').innerHTML = ICONS.cam;
$('#btnHorn').innerHTML = ICONS.horn;
$('#i4').innerHTML = ICONS.money;
$('#i5').innerHTML = ICONS.fuel;
$('#i6').innerHTML = ICONS.pin;
$('#i7').innerHTML = ICONS.rain;

const app = $('#app');
let configuredFar = 520, configuredTraffic = 10;
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', stencil: false });
let basePixelRatio = Math.min(window.devicePixelRatio || 1, 1.2);
let renderScale = 0.95;
let pixelRatio = basePixelRatio;
function applyRenderScale() {
  pixelRatio = Math.max(0.65, Math.min(2, basePixelRatio * renderScale));
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
}
applyRenderScale();
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.1, 800);
const world = buildWorld(scene);
const bus = createBus(scene);
loadEco();
loadSim();

function applyLook() {
  const v = currentVehicle();
  bus.setLook({ len: v.len, wid: v.wid, color: v.color });
}
applyLook();

// ===== أنوار الأتوبيس بالليل =====
const headlights = new THREE.Group();
(function () {
  function glowTex() {
    const c = document.createElement('canvas'); c.width = 64; c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 10, 2, 32, 44, 92);
    grd.addColorStop(0, 'rgba(255,246,205,0.72)');
    grd.addColorStop(0.5, 'rgba(255,236,170,0.24)');
    grd.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 64, 128);
    return new THREE.CanvasTexture(c);
  }
  const tex = glowTex();
  const lampMat = new THREE.MeshBasicMaterial({ color: '#fff6cd' });
  const poolMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  [-0.72, 0.72].forEach(function (x) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.18, 0.1), lampMat);
    lamp.position.set(x, 0.72, -2.56);
    headlights.add(lamp);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 12), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x * 0.7, 0.07, -8.4);
    headlights.add(pool);
  });
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), new THREE.MeshBasicMaterial({ color: '#ff5a3c' }));
  tail.position.set(-0.8, 0.66, 2.55); headlights.add(tail);
  const tail2 = tail.clone(); tail2.position.x = 0.8; headlights.add(tail2);
  headlights.visible = false;
  bus.root.add(headlights);
})();
function isNight() {
  const h = (Math.floor(state.clock) % 1440) / 60;
  return h >= 18.4 || h < 6.2;
}

const state = { pax: 0, clock: 8 * 60, served: false, cam: 0, stationIdx: 0, riders: [], comfort: 100, laps: 0, bestLap: 0, topLaps: [], trip: { dropped: 0, tips: 0, stops: 0 } };
const BASE_BRAKE = bus.brakePower;
let sprayT = 0;
function applyDensity() {
  const d = (sim.settings && sim.settings.density) || 'auto';
  const base = configuredTraffic || 10;
  let cap = d === 'calm' ? Math.min(base, 4) : d === 'busy' ? Math.min(12, base + 3) : base;
  // وقت الذروة: الشارع بيتملي عربيات · بالليل بيفضى
  const hh = Math.floor(state.clock / 60) % 24;
  const rushT = (hh >= 7 && hh < 10) || (hh >= 14 && hh < 18);
  const nightT = hh >= 23 || hh < 5;
  cap = Math.round(cap * (rushT ? 1.4 : nightT ? 0.55 : 1));
  cap = Math.max(3, Math.min(12, cap));
  world.trafficCap = cap;
  if (world.setTrafficLimit) world.setTrafficLimit(cap);
}

function rescueToStation() {
  const list = world.stations || [];
  if (!list.length) return;
  let best = null, bd = 1e9;
  for (let i = 0; i < list.length; i++) {
    const d = Math.hypot(bus.pos.x - list[i].x, bus.pos.z - list[i].z);
    if (d < bd) { bd = d; best = list[i]; }
  }
  if (!best) return;
  bus.pos.set(best.x, 0, best.z);
  bus.yaw = 0;
  bus.speed = 0;
  if (bus.sync) bus.sync();
  pedals.gas = 0; pedals.brake = 0; input.throttle = 0; input.brake = 0; input.steer = 0;
  Object.keys(keys).forEach(function (k) { keys[k] = false; });
  dragging = false;
  atStation = false;
  stationSkip = true;
  save();
  toast('رجعتك ' + best.name.replace('موقف ', '') + ' — كمّل من هنا');
}

initSim(scene, world, bus, {
  clock: function () { return state.clock; },
  rescue: rescueToStation,
  sound: applySound,
  density: applyDensity,
  riders: function () {
    const list = world.stations || [];
    const fwd = bus.forward();
    function distTo(dest) {
      for (let i = 0; i < list.length; i++) {
        const nm = (list[i].name || '').replace('موقف ', '').replace('محطة ', '');
        if (nm.indexOf(dest) >= 0 || dest.indexOf(nm) >= 0) {
          return (list[i].z - bus.pos.z) * fwd.z;
        }
      }
      return null;
    }
    const out = [];
    let earned = 0;
    (state.riders || []).forEach(function (r) {
      const seats = r.s || 1;
      earned += (r.f || 0);
      out.push({ dest: r.d, seats: seats, fare: (r.f || 0), type: r.t || 'normal', dist: distTo(r.d) });
    });
    out.sort(function (a, b) { return (a.dist === null ? 1e9 : a.dist) - (b.dist === null ? 1e9 : b.dist); });
    const nx = nearestStationAny();
    return {
      list: out, pax: state.pax, cap: currentVehicle().cap, earned: earned,
      nextName: nx ? nx.name.replace('موقف ', '') : '',
      nextDist: nx ? Math.hypot(bus.pos.x - nx.x, bus.pos.z - nx.z) : 0
    };
  },
  quality: function (q) {
    renderScale = q === 'low' ? 0.7 : q === 'med' ? 0.9 : 1;
    configuredFar = q === 'low' ? 300 : q === 'med' ? 520 : 800;
    configuredTraffic = q === 'low' ? 6 : q === 'med' ? 10 : 12;
    applyRenderScale();
    camera.far = configuredFar;
    camera.updateProjectionMatrix();
    world.trafficCap = configuredTraffic;
    if (world.setTrafficLimit) world.setTrafficLimit(configuredTraffic);
    applyDensity();
  }
});
applyWeather(true);


function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return;
    const s = JSON.parse(raw);
    if (typeof s.x === 'number') bus.pos.set(s.x, 0, s.z);
    if (typeof s.yaw === 'number') bus.yaw = s.yaw;
    state.pax = s.pax || 0;
    if (Array.isArray(s.riders)) state.riders = s.riders;
    else {
      const dd = ['التحرير', 'رمسيس', 'المعادي', 'مدينة نصر', 'الهرم', 'الدقي'];
      state.riders = [];
      for (let i = 0; i < state.pax; i++) state.riders.push({ d: dd[i % dd.length], f: 9 });
    }
    state.pax = paxSeats();          // عدد الكراسي المشغولة فعلاً (الراكب اللي بياخد مكانين = ٢)
    state.clock = s.clock || 480;
    state.served = !!s.served;
    state.cam = s.cam || 0;
    state.stationIdx = s.stationIdx || 0;
    state.comfort = (typeof s.comfort === 'number') ? Math.max(0, Math.min(100, s.comfort)) : 100;
    state.laps = s.laps | 0;
    state.bestLap = s.bestLap | 0;
    state.topLaps = Array.isArray(s.topLaps) ? s.topLaps.filter(function (n) { return typeof n === 'number' && n > 0; }).slice(0, 3) : [];
    state.bestCombo = s.bestCombo | 0;
    lapStartClock = state.clock;
    if (s.trip && typeof s.trip === 'object') {
      state.trip = { dropped: s.trip.dropped | 0, tips: s.trip.tips | 0, stops: s.trip.stops | 0 };
    }
    bus.sync();
    if (state.served) world.passengers.forEach(function (p) { p.visible = false; });
  } catch (e) { }
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      x: bus.pos.x, z: bus.pos.z, yaw: bus.yaw,
      pax: state.pax, clock: state.clock, served: state.served, cam: state.cam, stationIdx: state.stationIdx, riders: state.riders, comfort: state.comfort, laps: state.laps, bestLap: state.bestLap, topLaps: state.topLaps, bestCombo: state.bestCombo || 0, trip: state.trip
    }));
  } catch (e) { }
}

const input = { steer: 0, throttle: 0, brake: 0 };
const pedals = { gas: 0, brake: 0 };
let boostUntil = 0, boostCooldownUntil = 0;
const keys = {};

const wheelCanvas = $('#wheel');
const wctx = wheelCanvas.getContext('2d');
let wheelAngle = 0, dragging = false, dragStartX = 0, dragStartAngle = 0;

function drawWheel() {
  const w = wheelCanvas.width, h = wheelCanvas.height;
  const cx = w / 2, cy = h / 2, R = w * 0.42;
  wctx.clearRect(0, 0, w, h);
  wctx.save();
  wctx.translate(cx, cy);
  wctx.rotate(wheelAngle);
  wctx.beginPath();
  wctx.arc(0, 0, R, 0, Math.PI * 2);
  wctx.strokeStyle = 'rgba(216,251,243,.92)';
  wctx.lineWidth = R * 0.19;
  wctx.stroke();
  wctx.strokeStyle = 'rgba(216,251,243,.85)';
  wctx.lineWidth = R * 0.13;
  [0, 1, 2].forEach(function (i) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    wctx.beginPath();
    wctx.moveTo(0, 0);
    wctx.lineTo(Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92);
    wctx.stroke();
  });
  wctx.beginPath();
  wctx.arc(0, 0, R * 0.24, 0, Math.PI * 2);
  wctx.fillStyle = 'rgba(46,230,197,.85)';
  wctx.fill();
  wctx.restore();
}
drawWheel();

function pointerX(e) { return (e.touches ? e.touches[0].clientX : e.clientX); }

wheelCanvas.addEventListener('pointerdown', function (e) {
  dragging = true;
  dragStartX = pointerX(e);
  dragStartAngle = wheelAngle;
  e.preventDefault();
}, { passive: false });

window.addEventListener('pointermove', function (e) {
  if (!dragging) return;
  const dx = pointerX(e) - dragStartX;
  const max = Math.PI * 0.62;
  wheelAngle = Math.max(-max, Math.min(max, dragStartAngle + dx * 0.011));
  input.steer = -wheelAngle / max;
  drawWheel();
  e.preventDefault();
}, { passive: false });

['pointerup', 'pointercancel'].forEach(function (ev) {
  window.addEventListener(ev, function () {
    if (!dragging) return;
    dragging = false;
    const start = wheelAngle;
    const t0 = performance.now();
    (function recenter() {
      const k = Math.min(1, (performance.now() - t0) / 220);
      wheelAngle = start * (1 - k);
      input.steer = -wheelAngle / (Math.PI * 0.62);
      drawWheel();
      if (k < 1) requestAnimationFrame(recenter);
    })();
  });
});

function hold(el, on, off) {
  el.addEventListener('pointerdown', function (e) { e.preventDefault(); el.classList.add('press'); on(); }, { passive: false });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (ev) {
    el.addEventListener(ev, function () { el.classList.remove('press'); if (off) off(); });
  });
}
hold($('#pGas'), function () { pedals.gas = 1; }, function () { pedals.gas = 0; });
hold($('#pBrake'), function () { pedals.brake = 1; }, function () { pedals.brake = 0; });

function activateBoost() {
  const now = performance.now();
  if (now < boostCooldownUntil) return;
  boostUntil = now + 2600;
  boostCooldownUntil = now + 12500;
  const b = $('#btnBoost');
  if (b) { b.classList.add('active'); b.classList.remove('cooldown'); const sm = b.querySelector('small'); if (sm) sm.textContent = 'انطلق!'; }
  startEngine();
  beep(620, 0.12, 'triangle', 0.035);
  toast('توربو! دفعة سرعة قصيرة');
  buzz(22);
}
$('#btnBoost').addEventListener('pointerdown', function (e) { e.preventDefault(); activateBoost(); });

$('#btnHorn').addEventListener('pointerdown', function (e) {
  e.preventDefault();
  $('#btnHorn').classList.add('press');
  horn();
  setTimeout(function () { $('#btnHorn').classList.remove('press'); }, 220);
});

$('#btnCam').addEventListener('pointerdown', function (e) {
  e.preventDefault();
  state.cam = state.cam === 0 ? 1 : 0;
  toast(state.cam === 0 ? 'كاميرا خلفية' : 'كاميرا السواق');
  save();
});

window.addEventListener('keydown', function (e) {
  keys[e.key] = true;
  if (e.key === 'c' || e.key === 'C') { state.cam = state.cam === 0 ? 1 : 0; }
  if (e.key === 'h' || e.key === 'H') horn();
  if (e.key === 'Shift' && !e.repeat) activateBoost();
});
window.addEventListener('keyup', function (e) { keys[e.key] = false; });

function readKeys() {
  let steer = 0;
  if (keys['ArrowLeft'] || keys['a'] || keys['A']) steer += 1;
  if (keys['ArrowRight'] || keys['d'] || keys['D']) steer -= 1;
  if (steer !== 0 && !dragging) {
    input.steer += (steer - input.steer) * 0.2;
    wheelAngle = -input.steer * (Math.PI * 0.62);
    drawWheel();
  }
  if (keys['ArrowUp'] || keys['w'] || keys['W']) input.throttle = 1;
  if (keys['ArrowDown'] || keys['s'] || keys['S']) input.brake = 1;
}

/* ---------- صوت ---------- */
let actx = null;
function beep(freq, dur, type, vol) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    g.gain.value = vol || 0.06;
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime + (dur || 0.12));
  } catch (e) { }
}
let engOsc = null, engGain = null, engFilter = null, audioOn = (sim.settings ? sim.settings.sound !== false : true);

function applySound() {
  audioOn = sim.settings ? sim.settings.sound !== false : true;
  if (actx) { if (audioOn) { if (actx.state === 'suspended') actx.resume(); } else if (actx.state === 'running') actx.suspend(); }
}

function buzz(ms) {
  if (!navigator.vibrate) return;
  if (sim.settings && sim.settings.haptic === false) return;
  navigator.vibrate(ms);
}
function startEngine() {
  if (engOsc || !audioOn) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    engOsc = actx.createOscillator(); engOsc.type = 'sawtooth';
    engGain = actx.createGain(); engGain.gain.value = 0.0001;
    engFilter = actx.createBiquadFilter(); engFilter.type = 'lowpass'; engFilter.frequency.value = 380;
    engOsc.connect(engFilter); engFilter.connect(engGain); engGain.connect(actx.destination);
    engOsc.frequency.value = 52;
    engOsc.start();
  } catch (e) { }
}
let skidSrc = null, skidGain = null;
function startSkid() {
  if (skidSrc || !actx) return;
  try {
    const len = Math.floor(actx.sampleRate * 0.5);
    const buf = actx.createBuffer(1, len, actx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    skidSrc = actx.createBufferSource(); skidSrc.buffer = buf; skidSrc.loop = true;
    const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1750; bp.Q.value = 7;
    const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 950;
    skidGain = actx.createGain(); skidGain.gain.value = 0.0001;
    skidSrc.connect(bp); bp.connect(hp); hp.connect(skidGain); skidGain.connect(actx.destination);
    skidSrc.start();
  } catch (e) { }
}
function updateSkid(kmh, brake, speed) {
  if (!skidGain || !actx) return;
  const hard = brake > 0.15 && speed > 0.4;
  const inten = hard ? Math.max(0, Math.min(1, (kmh - 18) / 40)) : 0;
  skidGain.gain.setTargetAtTime(audioOn && inten > 0.02 ? 0.05 * inten : 0.0001, actx.currentTime, 0.07);
}
function updateEngine(kmh, throttle) {
  if (!engOsc || !actx) return;
  const t = actx.currentTime;
  engOsc.frequency.setTargetAtTime(48 + Math.min(kmh, 95) * 1.35 + (throttle > 0 ? 14 : 0), t, 0.09);
  engGain.gain.setTargetAtTime(audioOn ? Math.min(0.055, 0.008 + kmh * 0.0006 + (throttle > 0 ? 0.012 : 0)) : 0.0001, t, 0.12);
  engFilter.frequency.setTargetAtTime(280 + kmh * 13, t, 0.12);
}
window.addEventListener('pointerdown', function () { startEngine(); startSkid(); }, { once: true });

// تلميح أول مرة — مرة واحدة بس لكل جهاز
try {
  if (!localStorage.getItem('arab-bus-hint-v1')) {
    localStorage.setItem('arab-bus-hint-v1', '1');
    setTimeout(function () { toast('أول مرة؟ القائمة فيها «طريقة اللعب»'); }, 7000);
  }
} catch (e) {}

let hornCd = 0;
function horn() {
  beep(392, 0.28, 'square', 0.05);
  setTimeout(function () { beep(294, 0.24, 'square', 0.05); }, 150);
  if (world.hornBlast) world.hornBlast(bus.pos.x, bus.pos.z);
  // الركاب بيتضايقوا من الكلاكس الزيادة
  const nowH = performance.now();
  if (state.pax > 0 && nowH > hornCd) { hornCd = nowH + 1500; comfortHit(1); }
}

let toastT = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(function () { el.classList.remove('on'); }, 1800);
}

const hSpeed = $('#hSpeed'), hTime = $('#hTime'), hStop = $('#hStop'), hPax = $('#hPax');
function clockText() {
  const m = Math.floor(state.clock) % 1440;
  const hh = Math.floor(m / 60), mm = m % 60;
  return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
}
let lastSpdPct = -1;
let lowFuelWarned = false, dmgWarned = false;
let dayDropped = 0, dayEarnedBase = 0, dayInit = false;
function updateHud() {
  const kmh = Math.round(bus.speedKmh());
  hSpeed.textContent = kmh;
  // عدّاد السرعة: قوس بيتحرك مع السرعة وبيتغير لونه لما تسرع
  const pct = Math.max(0, Math.min(1, kmh / 90));
  const bucket = Math.round(pct * 100);
  if (bucket !== lastSpdPct) {
    lastSpdPct = bucket;
    const arc = $('#spdArc');
    if (arc) {
      arc.style.strokeDashoffset = (283 * (1 - pct)).toFixed(1);
      arc.style.stroke = pct > 0.85 ? '#ff6f52' : (pct > 0.6 ? '#ffd977' : '#2ee6b5');
    }
    hSpeed.style.color = pct > 0.85 ? '#ff8b74' : (pct > 0.6 ? '#ffd977' : '#fff');
  }
  const fc = $('#fuelChip');
  if (fc) fc.classList.toggle('low', eco.fuel / Math.max(1, currentVehicle().tank) < 0.2);
  // تنبيهات البنزين والتصليح — مرة واحدة لكل مرة توصل للحد
  const tank = Math.max(1, currentVehicle().tank);
  const fuelPct = eco.fuel / tank;
  let dmgJustFired = false;
  if (!dmgWarned && eco.dmg > 70) { dmgWarned = true; dmgJustFired = true; toast('🔧 العربية تعبانة — صلّحها من الجراج قبل ما تبوظ'); }
  if (eco.dmg < 55) dmgWarned = false;
  if (!lowFuelWarned && fuelPct > 0 && fuelPct < 0.15) {
    lowFuelWarned = true;
    if (dmgJustFired) setTimeout(function () { toast('⛽ البنزين قرب يخلص — عبي من الجراج'); }, 2900);
    else toast('⛽ البنزين قرب يخلص — عبي من الجراج');
  }
  if (fuelPct > 0.3) lowFuelWarned = false;
  const cf = $('#comfortFill'), ch = $('#hComfort');
  if (cf) cf.style.width = Math.round(state.comfort) + '%';
  if (ch) {
    ch.textContent = Math.round(state.comfort) + '%';
    ch.style.color = state.comfort < 35 ? '#ff8b74' : state.comfort < 60 ? '#ffd977' : '#8ef0c9';
  }
  // تنبيه مطب قدام
  const bw = $('#bumpWarn');
  if (bw && world.bumps) {
    const fwd = bus.forward();
    let near = 0;
    for (let i = 0; i < world.bumps.length; i++) {
      const d = (world.bumps[i].z - bus.pos.z) * fwd.z;
      if (d > 2 && d < 24 && (!near || d < near)) near = d;
    }
    const show = near > 0 && Math.abs(bus.speedKmh()) > 12;
    bw.classList.toggle('on', show);
    if (show) bw.textContent = 'مطب بعد ' + Math.round(near) + 'م';
  }
  hTime.textContent = clockText();
  // تنبيهات الطريق قدامنا: لجنة مرور (٢٠م)، حادثة، مطب مياه
  const rw = $('#roadWarn');
  if (rw) {
    const fwd2 = bus.forward();
    const kmh2 = Math.abs(bus.speedKmh());
    let kind = '', bestD = 0, rmsg = '', lstate = '', lrem = 0;
    (world.checkpoints || []).forEach(function (c) {
      const d = (c.z - bus.pos.z) * fwd2.z;
      if (d > 1 && d < 20 && (!bestD || d < bestD)) { bestD = d; kind = 'police'; }
    });
    if (!kind) (world.trafficLights || []).forEach(function (L) {
      const d = (L.z - bus.pos.z) * fwd2.z;
      if (L.state !== 'green' && d > 1 && d < 18 && (!bestD || d < bestD)) { bestD = d; kind = 'light'; lstate = L.state; lrem = L.remain || 0; }
    });
    if (!kind) (world.accidents || []).forEach(function (a) {
      const d = (a.z - bus.pos.z) * fwd2.z;
      if (d > 2 && d < 26 && (!bestD || d < bestD)) { bestD = d; kind = 'accident'; }
    });
    if (!kind) (world.puddles || []).forEach(function (p) {
      const d = (p.z - bus.pos.z) * fwd2.z;
      if (d > 2 && d < 18 && (!bestD || d < bestD)) { bestD = d; kind = 'puddle'; }
    });
    if (!kind) (world.roadworks || []).forEach(function (w) {
      const d = (w.z - bus.pos.z) * fwd2.z;
      if (d > 2 && d < 30 && (!bestD || d < bestD)) { bestD = d; kind = 'works'; }
    });
    if (kind === 'police') rmsg = 'لجنة مرور بعد ' + Math.round(bestD) + 'م' + (kmh2 > 35 ? ' · هدّي!' : '');
    else if (kind === 'light') rmsg = (lstate === 'red' ? 'إشارة حمرا بعد ' : 'إشارة صفرا بعد ') + Math.round(bestD) + 'م · ' + (lrem < 1.5 ? 'استعد' : Math.ceil(lrem) + 'ث');
    else if (kind === 'accident') rmsg = 'حادثة قدامك بعد ' + Math.round(bestD) + 'م — خد بالك';
    else if (kind === 'puddle') rmsg = 'ميه على الطريق بعد ' + Math.round(bestD) + 'م';
    else if (kind === 'works') rmsg = 'أشغال في الحارة بعد ' + Math.round(bestD) + 'م — خد الحارة التانية';
    rw.className = 'roadwarn' + (kind ? ' on ' + kind : '') + (kind === 'police' && kmh2 > 35 ? ' fast' : '');
    if (kind && rw.textContent !== rmsg) rw.textContent = rmsg;
  }
  const st = nearestStationAny();
  if (st) {
    const d = Math.hypot(bus.pos.x - st.x, bus.pos.z - st.z);
    const waiting = (st.pax || []).filter(function (p) { return p.visible; }).length;
    hStop.textContent = st.name.replace('موقف ', '') + ' · ' + Math.round(d) + 'م' + (waiting ? ' · ' + waiting + ' مستني' : '');
  } else hStop.textContent = '—';
  // فاتت موقف فيه ناس مستنية؟
  (world.stations || []).forEach(function (s2, si2) {
    const dz2 = bus.pos.z - s2.z;
    const waiting2 = (s2.pax || []).filter(function (p) { return p.visible; }).length;
    if (!waiting2) return;
    if (Math.abs(dz2) < 6 && Math.abs(bus.speed) > 1.5 && !missedStops[si2]) {
      missedStops[si2] = true;
      toast('فاتت ' + s2.name + ' — ' + waiting2 + ' راكب مستنيين');
    }
    if (Math.abs(dz2) > 25) missedStops[si2] = false;
  });
  enforceCapacity();
  hPax.textContent = state.pax + '/' + currentVehicle().cap;
  const ct = activeContractText();
  const cbar = $('#hContract');
  if (cbar) {
    if (ct) { if (cbar.textContent !== ct) cbar.textContent = ct; cbar.classList.add('on'); }
    else cbar.classList.remove('on');
  }
  // جرس قبل المحطة اللي فيها راكب عايز ينزل
  const nx = nearestStationAny();
  if (nx) {
    const d = Math.hypot(bus.pos.x - nx.x, bus.pos.z - nx.z);
    const short = (nx.name || '').replace('موقف ', '').replace('محطة ', '');
    const wants = (state.riders || []).some(function (r) { return short.indexOf(r.d) >= 0 || r.d.indexOf(short) >= 0; });
    if (wants && d < 70 && d > 12 && bellIdx !== nx.name) { bellIdx = nx.name; bell(); toast('🔔 في راكب عايز ينزل في ' + nx.name); }
    if (d > 90 && bellIdx === nx.name) bellIdx = -1;
  }
  const hc = $('#hCity'); if (hc) hc.textContent = cityName();
  const wc = $('#weatherChip'), hw = $('#hWeather');
  if (wc && hw) {
    const w = weatherNow();
    const wl = w === 'rain' ? 'مطر' : w === 'fog' ? 'ضباب' : w === 'haze' ? 'غبار' : '';
    wc.classList.toggle('hide', !wl);
    if (wl && hw.textContent !== wl) hw.textContent = wl;
  }
  hud();
  const lvlNow = levelOf();
  if (lvlNow !== lastLevel) {
    const up = lvlNow > lastLevel;
    lastLevel = lvlNow;
    if (world.setDifficulty) world.setDifficulty(lvlNow);
    applyDensity();
    if (up) {
      const bonus = 40 + lvlNow * 20;
      earn(bonus, 'مكافأة مستوى ' + lvlNow);
      toast('⬆ مستوى جديد: ' + lvlNow + ' — مكافأة ' + bonus + ' ج');
      beep(1046, 0.1, 'sine', 0.05);
      setTimeout(function () { beep(1397, 0.14, 'sine', 0.05); }, 120);
    }
  }
  const goal = eco.goal || { progress: 0, target: 6 };
  const goalText = $('#hGoal');
  if (goalText) goalText.textContent = Math.min(goal.progress || 0, goal.target || 6) + '/' + (goal.target || 6);
  const goalBar = $('#goalFill');
  if (goalBar) goalBar.style.width = Math.min(100, (goal.progress || 0) / Math.max(1, goal.target || 6) * 100) + '%';
  const bb = $('#btnBoost');
  if (bb) {
    const now = performance.now();
    const active = now < boostUntil;
    const wait = Math.max(0, boostCooldownUntil - now);
    bb.classList.toggle('active', active);
    bb.classList.toggle('cooldown', !active && wait > 0);
    const sm = bb.querySelector('small');
    if (sm) sm.textContent = active ? 'انطلق!' : wait > 0 ? Math.ceil(wait / 1000) + ' ث' : 'جاهز';
  }
}

let atStation = false;
function nextStation() {
  const list = world.stations || [];
  if (!list.length) return null;
  return list[state.stationIdx % list.length];
}
let fuelCooldown = 0, fuelOpen = false, fuelDeclined = false;
function openFuel() {
  fuelOpen = true;
  const cost = Math.round(refuelCost());
  let html = '<h2>' + ICONS.fuel + ' محطة بنزين</h2><div class="st">الوقود الحالي ' + Math.round(eco.fuel) + ' من ' + currentVehicle().tank + '</div>';
  html += '<button class="btn" id="btnFuelNow">عبّي التانك — ' + cost + ' ج</button>';
  html += '<button class="btn ghost" id="btnFuelClose">كمّل بعدين</button>';
  $('#stationInner').innerHTML = html;
  $('#stationSheet').classList.add('on');
  $('#btnFuelNow').onclick = function () {
    const r = refuel();
    if (r === 'money') { toast('الفلوس مش كفاية'); return; }
    if (r === 'full') { toast('التانك مليان'); return; }
    toast('اتعبت وقود — ' + cost + ' ج');
    $('#stationSheet').classList.remove('on');
    fuelOpen = false; fuelCooldown = 6;
  };
  $('#btnFuelClose').onclick = function () {
    $('#stationSheet').classList.remove('on');
    fuelOpen = false; fuelCooldown = 30; fuelDeclined = true;
  };
}

let hailFullWarned = false;
function checkHailers() {
  if (!world.hailers || Math.abs(bus.speed) > 0.4) return;
  for (let i = 0; i < world.hailers.length; i++) {
    const m = world.hailers[i];
    if (!m.visible || m.userData.taken) continue;
    const d = Math.hypot(bus.pos.x - m.position.x, bus.pos.z - m.position.z);
    if (d < 6) {
      // مفيش مكان: الراكب مابيركبش ومابيدفعش أجرة (قبل كده كان بياخد أجرة وإكس بي من غير ما يركب)
      if (paxSeats() >= currentVehicle().cap) {
        if (!hailFullWarned) {
          hailFullWarned = true;
          toast('مفيش مكان فاضي — الراكب مش ركب');
          setTimeout(function () { hailFullWarned = false; }, 4000);
        }
        return;
      }
      m.userData.taken = true;
      const fare = m.userData.fare;
      const target = new THREE.Vector3(bus.pos.x + 0.2, 0.2, bus.pos.z + 1.6);
      const start = m.position.clone();
      const t0 = performance.now();
      (function walk() {
        const k = Math.min(1, (performance.now() - t0) / 800);
        m.position.lerpVectors(start, target, k);
        if (k < 1) requestAnimationFrame(walk);
        else { m.visible = false; setTimeout(function () { world.respawnHailer(m); }, 25000); }
      })();
      state.riders.push({ d: m.userData.dest, f: fare, s: 1, m: 1, t: 'normal' });
      state.pax = paxSeats();
      eco.paxTotal = (eco.paxTotal || 0) + 1;   // راكب الشارع بيتحسب في إجمالي الركاب كمان
      saveEco();
      earn(fare, 'راكب من الشارع — ' + m.userData.dest); addXp(4); goalAdd(1);
      beep(760, 0.08, 'sine');
      toast('ركب راكب من الشارع — ' + fare + ' ج');
      save();
      return;
    }
  }
}


// ===== رضا الركاب: بيتعب من الفرملة الجامدة والخبطات والمطبات السريعة، وبيرجع بالسواقة الهادية
let comfortDirty = false, comfortCd = 0;
function updateComfort(dt) {
  const kmh = Math.abs(bus.speedKmh());
  if (comfortCd > 0) comfortCd -= dt;
  // فرملة جامدة من سرعة عالية: خصم مرة واحدة كل شوية (مش كل فريم)
  if (input.brake > 0.5 && kmh > 35 && comfortCd <= 0) { comfortHit(6); comfortCd = 2.5; }
  // السواقة الهادية بترجّع الرضا بالراحة
  if (kmh > 3 && input.brake <= 0.15) state.comfort += dt * 0.8;
  else if (kmh <= 3) state.comfort += dt * 0.25;
  state.comfort = Math.max(0, Math.min(100, state.comfort));
  comfortDirty = true;
}
let riderSayCd = 0;
let refillAt = 0;
let rushState = null;
let cargoShown = false;
let lastLoop = 0, lapStartDropped = 0, lapStartClock = 0;
const RIDER_NAMES = ['أحمد', 'منى', 'سيد', 'هدى', 'كريم', 'نور', 'عبد الله', 'ياسمين'];
function riderSay(line) {
  if (!state.pax) return;
  const nm = RIDER_NAMES[Math.floor(Math.random() * RIDER_NAMES.length)];
  toast('🗣 ' + nm + ': ' + line);
}
function comfortHit(amount) {
  state.comfort = Math.max(0, Math.min(100, state.comfort - amount));
  comfortDirty = true;
  riderGrumbles(amount);
}

function checkRoadEvents(dt) {
  if (fuelCooldown > 0) fuelCooldown -= dt;
  const z = bus.pos.z;
  if (world.bumps) {
    world.bumps.forEach(function (b) {
      if (Math.abs(z - b.z) < 1.4) {
        if (!b.hit) {
          const kmh = Math.abs(bus.speedKmh());
          if (kmh > 6) {
            b.hit = true;
            if (kmh < 20) {                       // مطب هادي: هزة خفيفة ومفيش ضرر
              bus.speed *= 0.96;
              bumpJolt = Math.max(bumpJolt, 0.045);
              toast('مطب — تمام، عديته هادي');
            } else if (kmh < 45) {                // متوسط: هزة وضرر بسيط
              bus.speed *= 0.9;
              addWear(0.4);
              comfortHit(5);
              bumpJolt = Math.max(bumpJolt, 0.11);
              toast('مطب — هدّي السرعة');
            } else {                              // سريع: خبطة جامدة
              bus.speed *= 0.8;
              addWear(2.6);
              comfortHit(12);
              bumpJolt = Math.max(bumpJolt, 0.2);
              toast('مطب بسرعة! الركاب اتضايقوا والعربية اتأذت');
              buzz(140);
            }
          }
        }
      } else if (Math.abs(z - b.z) > 5) b.hit = false;
    });
  }
  if (world.puddles) {
    world.puddles.forEach(function (p) {
      const inZone = Math.abs(bus.pos.x - p.x) < p.hw && Math.abs(z - p.z) < p.hl + 0.5;
      if (inZone && !p.hit) {
        p.hit = true;
        const kmh = Math.abs(bus.speedKmh());
        if (kmh > 30) {
          bus.speed *= 0.86;
          addWear(1.2);
          comfortHit(7);
          const fw = bus.forward();
          if (world.splash) world.splash(bus.pos.x + fw.x * 3, z + fw.z * 3, kmh);
          toast('ميه على الطريق! رشّ ميه والرحلة اتلخبطت');
          buzz(70);
        } else if (kmh > 10) {
          bus.speed *= 0.95;
          comfortHit(2);
          const fw2 = bus.forward();
          if (world.splash) world.splash(bus.pos.x + fw2.x * 3, z + fw2.z * 3, 16);
          toast('ميه — عديت على هادي');
        }
      } else if (!inZone) p.hit = false;
    });
  }
  if (world.roadworks) {
    world.roadworks.forEach(function (w) {
      const inZone = Math.abs(bus.pos.x - w.x) < w.hw && Math.abs(z - w.z) < w.hl;
      if (inZone && !w.cool && Math.abs(bus.speed) > 1.5) {
        w.cool = true;
        bus.speed *= 0.86;
        addWear(0.9);
        comfortHit(6);
        toast('خبطت في الأقماع! الحارة مقفولة — خد الحارة التانية');
        buzz(90);
        setTimeout(function () { w.cool = false; }, 1500);
      }
    });
  }
  if (world.trafficLights) {
    world.trafficLights.forEach(function (L) {
      const dz = Math.abs(z - L.z);
      if (dz < 2.6 && L.state !== 'green' && !L.hit) {
        L.hit = true;
        if (Math.abs(bus.speedKmh()) > 15) {
          comfortHit(5);
          toast(L.state === 'red' ? 'عديت الإشارة الحمرا!' : 'عديت قبل ما الإشارة تفتح');
          buzz(70);
        }
      } else if (dz > 8) L.hit = false;
    });
  }
  if (world.accidents) {
    world.accidents.forEach(function (a) {
      if (Math.hypot(bus.pos.x - a.hx, z - a.hz) < 2.9 && Math.abs(bus.speed) > 2.5) {
        bus.speed *= 0.28;
        addWear(2.6);
        comfortHit(12);
        if (!a.cool) {
          a.cool = true;
          toast('خبطت في الحادثة! خد بالك وعدي جنبها');
          setTimeout(function () { a.cool = false; }, 2500);
          buzz(150);
        }
      }
    });
  }
  if (world.checkpoints) {
    world.checkpoints.forEach(function (c) {
      const dz = Math.abs(z - c.z);
      if (dz < 2.4 && !c.cool) {
        c.cool = true;
        const kmh = Math.abs(bus.speedKmh());
        if (kmh > 40) {
          const fine = kmh > 65 ? 30 : (kmh > 52 ? 20 : 12);
          if (spend(fine, 'غرامة لجنة — سرعة ' + Math.round(kmh) + ' كم/س')) toast('لجنة! غرامة ' + fine + ' ج — كنت سريع (' + Math.round(kmh) + ' كم/س)');
          else toast('لجنة! كنت سريع ومفيش فلوس للغرامة');
          comfortHit(6);
          bus.speed *= 0.9;
          buzz(90);
        } else {
          toast('اللجنة — عديت تمام');
        }
      } else if (dz > 9) c.cool = false;
    });
  }
  if (world.barriers) {
    world.barriers.forEach(function (b) {
      if (Math.hypot(bus.pos.x - b.x, z - b.z) < 3.3 && Math.abs(bus.speed) > 2.5) {
        bus.speed *= 0.32;
        addWear(2.2);
        if (!b.cool) { b.cool = true; toast('خبطت في أعمال الطريق'); setTimeout(function () { b.cool = false; }, 2500); }
      }
    });
  }
  if (world.fuelStation) {
    const d = Math.hypot(bus.pos.x - world.fuelStation.x, z - world.fuelStation.z);
    if (d > world.fuelStation.radius + 5) fuelDeclined = false;
    const needFuel = eco.fuel < currentVehicle().tank * 0.9;
    if (!fuelOpen && !fuelDeclined && needFuel && fuelCooldown <= 0 && Math.abs(bus.speed) < 0.35 && d < world.fuelStation.radius) openFuel();
  }
}

let stationSkip = false;
// ===== جرس المحطة وردود فعل الركاب =====
let bellIdx = -1, grumbleUntil = 0;
const GRUMBLES = ['راكب: «يا عم على راحتك!»', 'راكب: «العربية بتترعش!»', 'راكب: «إحنا اتخضينا»', 'راكب: «هو الطريق كله مطبات؟»'];
function bell() { beep(880, 0.11, 'sine', 0.05); setTimeout(function () { beep(1245, 0.16, 'sine', 0.05); }, 130); }
function riderGrumbles(amount) {
  if (performance.now() < grumbleUntil || state.pax <= 0 || amount < 5) return;
  grumbleUntil = performance.now() + 6000;
  if (Math.random() > 0.45) return;
  toast(GRUMBLES[Math.floor(Math.random() * GRUMBLES.length)]);
}
function updateMinimap() {
  const canvas = $('#routeMap');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#081820'; ctx.fillRect(0, 0, w, h);
  const cx = w * 0.5, scaleX = w / 34, scaleZ = h / 190;
  const roadW = 15 * scaleX;
  ctx.fillStyle = '#263941'; ctx.fillRect(cx - roadW / 2, 0, roadW, h);
  ctx.strokeStyle = 'rgba(210,230,225,.55)'; ctx.setLineDash([7, 8]); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, h); ctx.stroke(); ctx.setLineDash([]);
  const stations = world.stations || [];
  if (!stations.length) return;
  for (let i = 0; i < stations.length; i++) {
    const st = stations[i], y = h * 0.5 + (st.z - bus.pos.z) * scaleZ;
    if (y < -8 || y > h + 8) continue;
    const isNext = i === state.stationIdx % stations.length;
    const waiting = (st.pax || []).filter(function (p) { return p.visible; }).length;
    const short = (st.name || '').replace('موقف ', '').replace('محطة ', '');
    const dropHere = (state.riders || []).some(function (r) { return short.indexOf(r.d) >= 0 || r.d.indexOf(short) >= 0; });
    const sx = cx + (st.x > 0 ? roadW * 0.72 : -roadW * 0.72);
    // هالة: أخضر لو فيه راكب عايز ينزل هنا، برتقالي لو فيه ناس مستنية
    if (dropHere || waiting) {
      ctx.beginPath();
      ctx.arc(sx, y, isNext ? 9 : 7.5, 0, Math.PI * 2);
      ctx.fillStyle = dropHere ? 'rgba(92,240,212,.22)' : 'rgba(255,180,90,.20)';
      ctx.fill();
      ctx.strokeStyle = dropHere ? 'rgba(92,240,212,.85)' : 'rgba(255,180,90,.8)';
      ctx.lineWidth = 1.6; ctx.stroke();
    }
    ctx.fillStyle = isNext ? '#ffd977' : (dropHere ? '#5cf0d4' : waiting ? '#ffb45a' : '#3f8f85');
    ctx.beginPath(); ctx.arc(sx, y, isNext ? 5 : 3.5, 0, Math.PI * 2); ctx.fill();
  }
  if (world.traffic) {
    ctx.fillStyle = '#ff806b';
    world.traffic.forEach(function (c) {
      if (!c.mesh.visible) return;
      const y = h * 0.5 + (c.mesh.position.z - bus.pos.z) * scaleZ;
      if (y > 0 && y < h) ctx.fillRect(cx + c.mesh.position.x * scaleX - 3, y - 3, 6, 6);
    });
  }
  ctx.save(); ctx.translate(cx + bus.pos.x * scaleX, h * 0.5); ctx.rotate(bus.yaw);
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 7); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill(); ctx.restore();
  const next = stations[state.stationIdx % stations.length];
  const label = $('#routeNext');
  if (label && next) {
    const nw = (next.pax || []).filter(function (p) { return p.visible; }).length;
    const nshort = (next.name || '').replace('موقف ', '').replace('محطة ', '');
    const ndrop = (state.riders || []).some(function (r) { return nshort.indexOf(r.d) >= 0 || r.d.indexOf(nshort) >= 0; });
    label.textContent = nshort + ' · ' + Math.round(Math.hypot(bus.pos.x - next.x, bus.pos.z - next.z)) + 'م' + (ndrop ? ' · نزول' : (nw ? ' · ' + nw + ' مستني' : ''));
  }
}

function nearestStationAny() {
  const list = world.stations || [];
  let best = null, bd = 1e9;
  for (let i = 0; i < list.length; i++) {
    const d = Math.hypot(bus.pos.x - list[i].x, bus.pos.z - list[i].z);
    if (d < bd) { bd = d; best = list[i]; }
  }
  return best;
}
function nearestStation() {
  const list = world.stations || [];
  let best = null;
  for (let i = 0; i < list.length; i++) {
    const dz = Math.abs(bus.pos.z - list[i].z);
    const dx = Math.abs(bus.pos.x - list[i].x);
    if (dz < 16 && dx < 22) {
      if (!best || dz < best.dz) best = { st: list[i], idx: i, dz: dz, dx: dx };
    }
  }
  return best;
}
function checkStation() {
  const hit = nearestStation();
  if (!hit) { atStation = false; stationSkip = false; return; }
  if (!atStation && !stationSkip && hit.dz < 8 && hit.dx < 18 && bus.speed < 0.35) {
    atStation = true;
    openStation(hit.st, hit.idx);
  }
}

function paxSeats() {
  let n = 0;
  (state.riders || []).forEach(function (r) { n += (r && r.s) || 1; });
  return n;
}

// لو العربية اتغيّرت لواحدة أصغر من عدد الركاب اللي على الأتوبيس، الزيادة بتنزل عند أقرب وقفة منطقية
let capTrimmedFor = '';
function enforceCapacity() {
  const cap = currentVehicle().cap;
  if (!state.riders || !state.riders.length) return;
  if (paxSeats() <= cap) { capTrimmedFor = ''; return; }
  if (capTrimmedFor === eco.veh) return;
  capTrimmedFor = eco.veh;
  const keep = [];
  let seats = 0, out = 0;
  state.riders.forEach(function (r) {
    const need = (r && r.s) || 1;
    if (seats + need <= cap) { keep.push(r); seats += need; }
    else out += need;
  });
  state.riders = keep;
  state.pax = paxSeats();
  save();
  if (out > 0) toast('🚪 العربية الجديدة أصغر — ' + out + ' راكب نزلوا');
}

let boarding = false;
function openStation(st, idx) {
  const list = st.pax.filter(function (p) { return p.visible; });
  // وقفة مضبوطة قدام المحطة = مكافأة صغيرة
  const stopGap = Math.hypot(bus.pos.x - st.x, bus.pos.z - st.z);
  if (stopGap < 3.4) {
    // كومبو الوقفات المضبوطة: كل وقفة متتالية بتزوّد المكافأة
    state.combo = (state.combo || 0) + 1;
    state.bestCombo = Math.max(state.bestCombo || 0, state.combo);
    const comboBonus = 3 + Math.min(6, (state.combo - 1) * 2);
    earn(comboBonus, 'وقفة مضبوطة' + (state.combo > 1 ? ' (كومبو ' + state.combo + ')' : '') + ' — ' + st.name);
    toast('وقفة مضبوطة! +' + comboBonus + ' ج' + (state.combo >= 3 ? ' · كومبو ' + state.combo + ' 🔥' : ''));
    beep(1046, 0.09, 'sine', 0.05); setTimeout(function () { beep(1397, 0.12, 'sine', 0.05); }, 110);
  } else if (stopGap < 5.5) {
    state.combo = 0;
    toast('وقفة قريبة — تمام');
  } else {
    state.combo = 0;
  }
  const nStations = (world.stations || []).length || 1;
  const short = st.name.replace('موقف ', '').replace('محطة ', '');
  let dropped = 0;
  if (state.riders && state.riders.length) {
    const stay = [];
    let tipUnits = 0;
    state.riders.forEach(function (r) {
      if (short.indexOf(r.d) >= 0 || r.d.indexOf(short) >= 0) { dropped += (r.s || 1); tipUnits += (r.m || 1); }
      else stay.push(r);
    });
    if (dropped) {
      state.riders = stay;
      state.pax = paxSeats();
      const cmf = 0.6 + 0.8 * Math.max(0, Math.min(100, state.comfort)) / 100;   // ٠.٦ → ١.٤ حسب رضا الركاب
      const tip = Math.max(1, Math.round(tipUnits * 3 * cmf));
      earn(tip, 'إكرامية نزول ' + dropped + ' راكب في ' + st.name + (cmf > 1.05 ? ' · ركاب مبسوطين' : cmf < 0.8 ? ' · ركاب متضايقين' : ''));
      addXp(dropped * 3); goalAdd(dropped);
      state.trip.dropped += dropped;
      dayDropped += dropped;
      state.trip.tips += tip;
      state.trip.stops += 1;
      if (state.trip.dropped >= 10 && state.trip.dropped - dropped < Math.floor(state.trip.dropped / 10) * 10) {
        toast('🎉 ' + state.trip.dropped + ' راكب نزّلته في الرحلة');
        beep(1318, 0.1, 'sine', 0.05); setTimeout(function () { beep(1760, 0.14, 'sine', 0.05); }, 120);
      }
      toast('نزّل ' + dropped + ' راكب — ' + tip + ' ج' + (cmf < 0.8 ? ' (الركاب متضايقين)' : cmf > 1.15 ? ' (إكرامية حلوة!)' : ''));
      save();
    }
  }
  if (!list.length) { state.stationIdx = ((idx || 0) + 1) % nStations; return; }
  const cap = currentVehicle().cap;
  const room = Math.max(0, cap - state.pax);
  let total = 0;
  let html = '<h2>' + ICONS.pin + ' ' + st.name + '</h2><div class="st">' + list.length + ' راكب مستنيين على الرصيف' +
    (dropped ? ' · نزّل ' + dropped + ' هنا' : '') + '</div>';
  list.forEach(function (p) {
    const u = p.userData;
    const mult = u.mult || 1, seats = u.seats || 1;
    total += Math.round(u.fare * mult);
    const extra = u.note ? ' · ' + u.icon + ' ' + u.note : '';
    const seatTxt = seats > 1 ? ' · بياخد ' + seats + ' أماكن' : '';
    html += '<div class="pax"><div class="av">' + ICONS.person + '</div><div><b>' + u.name +
      '</b><span>رايح ' + u.dest + ' · ' + Math.round(u.fare * mult) + ' ج' + extra + seatTxt + '</span></div></div>';
  });
  html += '<div class="st">إجمالي الأجرة: ' + total + ' ج · سعة العربية ' + cap + ' مكان · فاضي ' + room + '</div>';
  const tp = state.trip;
  if (tp && (tp.dropped || tp.stops)) {
    html += '<div class="st">الرحلة: نزّلت ' + tp.dropped + ' راكب · إكراميات ' + tp.tips + ' ج · ' + tp.stops + ' وقفة · رضا ' + Math.round(state.comfort) + '%' + (state.laps ? ' · لفّات ' + state.laps : '') + (state.bestLap ? ' · أفضل لفّة ' + state.bestLap + 'د' : '') + (state.bestCombo > 1 ? ' · أفضل كومبو ' + state.bestCombo : '') + (state.topLaps && state.topLaps.length > 1 ? ' · أحسن ٣: ' + state.topLaps.join(' · ') + 'د' : '') + '</div>';
  }
  if (room <= 0) {
    html += '<button class="btn" id="btnBoard" disabled style="opacity:.55">الأتوبيس مليان — نزّل حد الأول</button>';
  } else {
    html += '<button class="btn" id="btnBoard">افتح الأبواب واركّب الركاب</button>';
  }
  html += '<button class="btn ghost" id="btnSkip">كمّل من غير ما تركب حد</button>';
  $('#stationInner').innerHTML = html;
  $('#stationSheet').classList.add('on');
  const bb2 = $('#btnBoard');
  if (bb2 && room > 0) bb2.onclick = function () { boardPassengers(st, idx); };
  $('#btnSkip').onclick = function () {
    $('#stationSheet').classList.remove('on');
    atStation = false;
    stationSkip = true;      // اقفل الشيت والفيزياء تفضل شغالة لحد ما تبعد عن الموقف
    toast('قفل الشيت — تقدر تكمل سواقة');
  };
}

function boardPassengers(st, idx) {
  if (boarding) return;
  boarding = true;
  $('#stationSheet').classList.remove('on');
  beep(880, 0.1, 'sine'); setTimeout(function () { beep(1180, 0.1, 'sine'); }, 100);
  const cap = currentVehicle().cap;
  let seatsLeft = Math.max(0, cap - state.pax);
  const list = [];
  st.pax.filter(function (p) { return p.visible; }).forEach(function (p) {
    const need = p.userData.seats || 1;
    if (need <= seatsLeft) { seatsLeft -= need; list.push(p); }   // الراكب اللي مكانه مش فاضي بيستنى المرة الجاية
  });
  if (!list.length) {
    boarding = false;
    toast('مفيش مكان فاضي — محدش ركب');
    return;
  }
  let i = 0, total = 0;
  (function step() {
    if (i >= list.length) {
      let boarded = 0;
      list.forEach(function (p) {
        const u = p.userData;
        boarded += (u.seats || 1);
        state.riders.push({ d: u.dest, f: Math.round(u.fare * (u.mult || 1)), s: u.seats || 1, m: u.mult || 1, t: u.type || 'normal' });
      });
      state.pax = paxSeats();
      eco.paxTotal = (eco.paxTotal || 0) + boarded;   // إجمالي الركاب اللي ركبوا (بيغذّي إنجازات الركاب)
      saveEco();
      boarding = false;
      if (cap > 0 && state.pax >= cap) {
        earn(2, 'الأتوبيس مليان');
        toast('الأتوبيس مليان — مفيش مكان لحد تاني');
      }
      if (total > 0) { earn(total, 'أجرة ' + boarded + ' راكب من ' + st.name); addXp(boarded * 5); goalAdd(boarded); }
      const fee = 3;
      if (!spend(fee, 'رسوم موقف ' + st.name)) { /* مفيش فلوس للرسوم */ }
      state.stationIdx = ((idx || 0) + 1) % ((world.stations || []).length || 1);
      save();
      toast('ركب ' + boarded + ' راكب — حصّلت ' + total + ' ج');
      return;
    }
    const p = list[i++];
    total += Math.round(p.userData.fare * (p.userData.mult || 1));
    const target = new THREE.Vector3(bus.pos.x + 0.2, 0.2, bus.pos.z + 1.6);
    const start = p.position.clone();
    const t0 = performance.now();
    (function walk() {
      const k = Math.min(1, (performance.now() - t0) / 900);
      p.position.lerpVectors(start, target, k);
      p.rotation.y = Math.atan2(target.x - start.x, target.z - start.z);
      if (k < 1) requestAnimationFrame(walk);
      else p.visible = false;
    })();
    setTimeout(step, 420);
  })();
}

$('#btnMenu').innerHTML = ICONS.menu;
$('#btnGarage').innerHTML = ICONS.gear;
$('#btnGarage').onclick = function () { openGarage(); };
$('#btnMenu').onclick = function () { openMenu(); };

const camTarget = new THREE.Vector3();
const camPos = new THREE.Vector3();
const _vBack = new THREE.Vector3(), _vTarget = new THREE.Vector3();
let camSteer = 0, camDip = 0;
let lastBusZ = 0;
function updateCamera(dt) {
  if (bumpJolt > 0) bumpJolt = Math.max(0, bumpJolt - dt * 0.9);
  if (Math.abs(bus.pos.z - lastBusZ) > 90) {
    camPos.set(bus.pos.x, 4.9, bus.pos.z + 11);
    camTarget.set(bus.pos.x, 1.7, bus.pos.z - 6);
  }
  lastBusZ = bus.pos.z;
  const fwd = bus.forward();
  // نعومة مش معتمدة على الـfps: نفس الإحساس على ٣٠ و٦٠ فريم
  const ease = function (k) { return 1 - Math.exp(-k * dt); };
  const tf = 66 + Math.min(13, bus.speedKmh() * 0.32);
  if (Math.abs(camera.fov - tf) > 0.05) {
    camera.fov += (tf - camera.fov) * ease(2.5);
    camera.updateProjectionMatrix();
  }
  // تنعيم الدركسيون والغطسة عشان الكاميرا ماتنطرش
  camSteer += ((input.steer || 0) - camSteer) * ease(9);
  const dipTarget = Math.min(1, (input.brake || 0) * Math.min(1, Math.abs(bus.speed) / 8));
  camDip += (dipTarget - camDip) * ease(11);
  if (state.cam === 0) {
    const back = _vBack.set(-fwd.x, 0, -fwd.z).multiplyScalar(9 + currentVehicle().len * 0.9);
    camPos.lerp(_vTarget.set(bus.pos.x + back.x, 4.9, bus.pos.z + back.z), ease(4.5));
    camera.position.copy(camPos);
    if (bumpJolt > 0) camera.position.y -= bumpJolt * (0.6 + Math.random() * 0.8);
    if (camDip > 0.01) camera.position.y -= camDip * 0.16;
    const lookAhead = camSteer * 3.2;
    camTarget.lerp(_vTarget.set(bus.pos.x + fwd.x * 6 - fwd.z * lookAhead, 1.7, bus.pos.z + fwd.z * 6 + fwd.x * lookAhead), ease(6));
    camera.lookAt(camTarget);
    if (Math.abs(camSteer) > 0.02) camera.rotation.z += -camSteer * 0.022;
  } else {
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(0.45);
    const eye = new THREE.Vector3(bus.pos.x + fwd.x * 2.0 + side.x, 1.78, bus.pos.z + fwd.z * 2.0 + side.z);
    camera.position.copy(eye);
    camera.lookAt(eye.x + fwd.x * 22, 1.42, eye.z + fwd.z * 22);
    camera.rotation.z = bus.roll * 0.4;
  }
}
camPos.set(bus.pos.x, 4.9, bus.pos.z + 11);
lastBusZ = bus.pos.z;

function composeInput() {
  let throttle = pedals.gas, brake = pedals.brake;
  if (keys['ArrowUp'] || keys['w'] || keys['W']) throttle = 1;
  if (keys['ArrowDown'] || keys['s'] || keys['S']) brake = 1;
  let steer = input.steer;
  if (!dragging) {
    let k = 0;
    if (keys['ArrowLeft'] || keys['a'] || keys['A']) k += 1;
    if (keys['ArrowRight'] || keys['d'] || keys['D']) k -= 1;
    if (k !== 0) {
      steer = k;
      wheelAngle = -steer * (Math.PI * 0.62);
      drawWheel();
    } else if (steer !== 0) {
      steer *= 0.86;
      wheelAngle = -steer * (Math.PI * 0.62);
      drawWheel();
    }
  }
  input.steer = steer;
  input.throttle = throttle;
  input.brake = brake;
}

let wxT = 0;
const missedStops = {};
let emptyWarned = false, wasSheetOpen = false, crashWarn = false, crashCooldown = 0;
let last = 0, frames = 0, fpsAcc = 0, saveTimer = 0;
let pageVisible = !document.hidden;
let qualityBad = 0, qualityGood = 0, mapAccumulator = 0, bumpJolt = 0;
function animate(ts) {
  if (!pageVisible) return;
  requestAnimationFrame(animate);
  if (!last) last = ts;
  let dt = (ts - last) / 1000;
  last = ts;
  if (dt > 0.05) dt = 0.05;

  const sheetOpen = !!document.querySelector('.sheet.on');
  if (sheetOpen !== wasSheetOpen) { wasSheetOpen = sheetOpen; if (!sheetOpen) applyLook(); }
  if (!sheetOpen) {
    composeInput();
    const veh = currentVehicle();
    const power = veh.power * Math.max(0.45, 1 - eco.dmg / 260);
    const boosting = performance.now() < boostUntil;
    bus.maxSpeed = boosting ? 31.5 : 27;
    headlights.visible = isNight();
    if (world.setNightWindows) world.setNightWindows(headlights.visible);
    // الأرض مبلولة في المطر: فرملة أطول وتماسك أقل
    const wet = weatherNow() === 'rain';
    bus.brakePower = BASE_BRAKE * (wet ? 0.74 : 1);
    // وقود خلص = مفيش سحب من المتور خالص (العربية بتكمل بالعزم اللي فيها وتقف لوحدها)
    const dry = eco.fuel <= 0.01;
    if (dry) {
      if (!emptyWarned) { emptyWarned = true; pedals.gas = 0; toastEco('الوقود خلص — افتح الجراج 🧰 وعبي'); }
    } else emptyWarned = false;
    const gas = dry ? 0 : input.throttle * power * (boosting ? 1.42 : 1);
    bus.update(dt, { steer: input.steer, throttle: gas, brake: input.brake });
    if (!dry && bus.speedKmh() > 1.5) useFuel(dt * (0.045 + bus.speedKmh() / 1200) * veh.fuel);
    if (bus.speedKmh() > 1.5) {
      addWear(dt * (0.004 + Math.abs(bus.speed) * 0.0011));
      eco.odo += Math.abs(bus.speed) * dt;
    }
    // مساعدة توقف: المحطة قدامك وسايب الدواسات → يهدي بسلاسة ويقف عندها
    const stA = nearestStation();
    if (stA && !pedals.gas && !pedals.brake && stA.dx < 18 && stA.dz < 30 && bus.speed > 0.02) {
      const ahead = stA.st.z - bus.pos.z;            // سالب = المحطة قدام الأتوبيس
      if (ahead < 2) {                               // لسه قدامنا أو عدّيناها بالظبط
        const gap = Math.max(0.35, Math.abs(ahead) - 4.5);
        const need = (bus.speed * bus.speed) / (2 * gap);
        const dec = Math.min(6.5, Math.max(0.2, need));
        bus.speed = Math.max(0, bus.speed - dec * dt);
      }
    }
    checkStation();
    // صندوق العقد على سطح الأتوبيس
    if (!!sim.carried !== cargoShown) { cargoShown = !!sim.carried; if (bus.setCargo) bus.setCargo(cargoShown); }
    // ساعات الزحمة: الصبح ٧-١٠ وبعد الضهر ٢-٦ — ركاب أكتر على المواقف وأجرة أعلى
    const hourNow = Math.floor(state.clock / 60) % 24;
    const rushNow = (hourNow >= 7 && hourNow < 10) || (hourNow >= 14 && hourNow < 18);
    if (rushNow !== rushState) {
      rushState = rushNow;
      world.fareBoost = rushNow ? 1.25 : 1;
      applyDensity();          // الزحمة بتملي الشارع عربيات، وبالليل بيفضى
      toast(rushNow ? '⏰ ساعة الزحمة — ركاب أكتر على المواقف وأجرة أعلى ٢٥٪' : 'الدنيا هديت — الزحمة خلصت');
    }
    const demandMult = rushNow ? 1.5 : ((hourNow >= 23 || hourNow < 5) ? 0.6 : 1);
    // المواقف البعيدة بتتجدّد بركاب جداد كل ~٢٠ ثانية — المحطة اللي انت واقف عليها مايحصلش فيها pop فجأة
    if (!refillAt) refillAt = performance.now() + 20000;
    else if (performance.now() > refillAt) {
      refillAt = performance.now() + 20000;
      (world.stations || []).forEach(function (st, i) {
        const away = Math.hypot(bus.pos.x - st.x, bus.pos.z - st.z);
        if (away < 45) return;
        const waiting = st.pax.filter(function (p) { return p.visible; }).length;
        const want = Math.max(1, Math.round(((world.stationWant && world.stationWant[i]) || 2) * demandMult));
        if (waiting < want && world.refillStation) world.refillStation(i, 1);
      });
    }
    // يوم جديد → هدف اليوم بيتجدد
    const gameDay = 1 + Math.floor(state.clock / 1440);
    if (eco.goal && eco.goal.day !== gameDay) {
      const dayEarned = Math.max(0, Math.round((eco.earned || 0) - dayEarnedBase));
      const dayDroppedNow = dayDropped;
      goalReset(gameDay);
      dayEarnedBase = eco.earned || 0;
      dayDropped = 0;
      if (dayDroppedNow > 0 || dayEarned > 0) {
        toast('🌅 يوم جديد — امبارح نزّلت ' + dayDroppedNow + ' راكب وكسبت ' + dayEarned + ' ج · هدف النهاردة ' + (eco.goal.target || 6) + ' راكب');
      } else {
        toast('🌅 يوم جديد — هدف النهاردة: ' + (eco.goal.target || 6) + ' راكب');
      }
    }
    if ((bus.loop || 0) !== lastLoop) {
      lastLoop = bus.loop || 0;
      const lapDropped = state.trip.dropped - lapStartDropped;
      lapStartDropped = state.trip.dropped;
      state.laps = (state.laps || 0) + 1;
      const lapBonus = 5 + lapDropped * 2;
      let lapMin = Math.round(state.clock - lapStartClock);
      if (lapMin < 0) lapMin += 1440;
      if (lapMin <= 0) lapMin = 1;
      lapStartClock = state.clock;
      let bestTxt = '';
      if (!state.bestLap || lapMin < state.bestLap) {
        state.bestLap = lapMin;
        bestTxt = ' · أسرع لفّة! ⏱';
      }
      if (!Array.isArray(state.topLaps)) state.topLaps = [];
      state.topLaps.push(lapMin);
      state.topLaps.sort(function (a, b) { return a - b; });
      state.topLaps = state.topLaps.slice(0, 3);
      earn(lapBonus, 'مكافأة لفّة كاملة (' + lapDropped + ' راكب)');
      toast('🔁 خلصت لفّة في ' + lapMin + ' دقيقة! نزّلت ' + lapDropped + ' راكب — مكافأة ' + lapBonus + ' ج' + bestTxt);
      beep(880, 0.12, 'sine', 0.05);
      setTimeout(function () { beep(1174, 0.12, 'sine', 0.05); }, 130);
      setTimeout(function () { beep(1568, 0.18, 'sine', 0.05); }, 260);
      save();
    }
    checkRoadEvents(dt);
    if (riderSayCd > 0) riderSayCd -= dt;
    if (state.pax > 0 && riderSayCd <= 0) {
      const kmhR = Math.abs(bus.speedKmh());
      if (kmhR > 55) {
        riderSayCd = 20; comfortHit(2); riderSay('يا أسطى هدّي شوية، إحنا خايفين!');
      } else if (kmhR > 30 && Math.abs(input.steer) > 0.8) {
        riderSayCd = 16; comfortHit(2); riderSay('لفة جامدة! حد يمسّك في حاجة');
      }
    }
    checkHailers();
    world.updateTraffic(dt, bus.pos, Math.abs(bus.speed));
    if (wet && Math.abs(bus.speed) > 9) {
      sprayT += dt;
      if (sprayT > 0.11) {
        sprayT = 0;
        const fwS = bus.forward();
        if (world.splash) world.splash(bus.pos.x - fwS.x * 3.2, bus.pos.z - fwS.z * 3.2, 14);
      }
    }
    wxT += dt;
    if (wxT > 1.5) { wxT = 0; applyWeather(); }
    if (world.setNextStation) {
      const nx2 = nearestStationAny();
      if (nx2) {
        const dx2 = Math.hypot(bus.pos.x - nx2.x, bus.pos.z - nx2.z);
        const ahead2 = (nx2.z - bus.pos.z) * bus.forward().z;
        world.setNextStation(nx2.x, nx2.z, ahead2 > -2 && dx2 > 10);
      } else world.setNextStation(0, 0, false);
    }
    if (world.updateBeacon) world.updateBeacon(dt);
    if (world.updateLights) world.updateLights(dt);
    if (world.updateCheckpoints) world.updateCheckpoints(dt);
    if (world.updateWalkers) world.updateWalkers(dt);
    if (world.updateEffects) world.updateEffects(dt);
    const near = world.nearestTraffic(bus.pos);
    if (crashCooldown > 0) crashCooldown -= dt;
    if (near.d < 3.2 && Math.abs(bus.speed) > 2 && crashCooldown <= 0) {
      bus.speed *= 0.75;
      addWear(dt * 1.6);
      comfortHit(12);
      crashCooldown = 1.6;
      if (near.car) {   // دفع بسيط بعيد عن العربية عشان ماتقفلش الأتوبيس
        const side = bus.pos.x >= near.car.mesh.position.x ? 1 : -1;
        bus.pos.x += side * 0.2;
      }
      if (!crashWarn) { crashWarn = true; toastEco('خبطة! خد بالك من العربيات'); setTimeout(function () { crashWarn = false; }, 2500); }
    }
  }
  updateComfort(dt);
  updateEngine(bus.speedKmh(), input.throttle);
  updateSkid(bus.speedKmh(), input.brake, Math.abs(bus.speed));
  updateSim(dt, state.clock);
  updateCamera(dt);
  updateHud();
  mapAccumulator += dt;
  if (mapAccumulator >= 0.28) { mapAccumulator = 0; updateMinimap(); }

  state.clock += dt * 0.5;
  saveTimer += dt;
  if (saveTimer > 4) { saveTimer = 0; save(); }

  const sh = Math.min(0.04, bus.speedKmh() * 0.0008);
  if (sh > 0.002) { camera.position.y += (Math.random() - 0.5) * sh; camera.position.x += (Math.random() - 0.5) * sh; }
  renderer.render(scene, camera);

  frames++; fpsAcc += dt;
  if (fpsAcc > 2.5) {
    const fps = frames / fpsAcc;
    if (fps < 31) { qualityBad++; qualityGood = 0; }
    else if (fps > 53) { qualityGood++; qualityBad = 0; }
    else { qualityBad = Math.max(0, qualityBad - 1); qualityGood = 0; }
    if (qualityBad >= 2 && renderScale > 0.68) {
      renderScale = Math.max(0.68, renderScale - 0.14);
      applyRenderScale();
      camera.far = Math.min(configuredFar, renderScale < 0.85 ? 360 : configuredFar);
      camera.updateProjectionMatrix();
      if (world.setTrafficLimit) world.setTrafficLimit(Math.max(5, configuredTraffic - 4));
      qualityBad = 0;
    } else if (qualityGood >= 5 && renderScale < 1) {
      renderScale = Math.min(1, renderScale + 0.1);
      applyRenderScale();
      camera.far = configuredFar;
      camera.updateProjectionMatrix();
      if (world.setTrafficLimit) world.setTrafficLimit(configuredTraffic);
      qualityGood = 0;
    }
    frames = 0; fpsAcc = 0;
  }
}

window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  applyRenderScale();
});

// إيقاف الحلقة والرسم لما التبويب يختفي + حفظ تلقائي
document.addEventListener('visibilitychange', function () {
  pageVisible = !document.hidden;
  last = 0;
  if (!pageVisible) {
    pedals.gas = 0; pedals.brake = 0; input.throttle = 0; input.brake = 0;
    Object.keys(keys).forEach(function (k) { keys[k] = false; });
    dragging = false;
    if (actx && actx.state === 'running') actx.suspend();
    save();
  } else {
    if (actx && audioOn) actx.resume();
    requestAnimationFrame(animate);
  }
});
window.addEventListener('pagehide', save);
// حفظ تلقائي كل ٣٠ ثانية — عشان أي كراش أو قفل مفاجئ مايضيّعش التقدم
setInterval(function () { if (!document.hidden) save(); }, 30000);

loadSave();
// بداية اللفّة بتتحسب من دلوقتي — من غير كده أول لفّة بعد فتح اللعبة كانت بتطلع ٤٨٠+ دقيقة
lapStartClock = state.clock;
lapStartDropped = (state.trip && state.trip.dropped) || 0;
lastLoop = bus.loop || 0;
dayEarnedBase = eco.earned || 0;
if (world.setDifficulty) world.setDifficulty(levelOf());
applyDensity();
applySound();
let lastLevel = levelOf();
updateHud();
updateMinimap();
$('#routePanel').onclick = function () { openMenu(); };
// فحص الإنجازات كل شوية
setInterval(function () {
  checkAchievements({
    paxTotal: eco.paxTotal || 0, earned: eco.earned || 0,
    dropped: (state.trip && state.trip.dropped) || 0,
    laps: state.laps || 0,
    employees: ((sim.company && sim.company.employees) || []).length,
    delivered: sim.delivered || 0,
    owned: (eco.owned || []).length,
    level: levelOf(),
    combo: state.bestCombo || 0
  });
}, 4000);
setTimeout(function () { $('#load').classList.add('off'); }, 300);
setTimeout(function () { const l = $('#load'); if (l) l.style.display = 'none'; }, 1000);
requestAnimationFrame(animate);
