// main.js — أتوبيس العرب 3D (المرحلة الأولى)
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { createBus } from './bus.js';
import { sim, loadSim, init as initSim, update as updateSim, applyWeather, openMenu, cityName, activeContractText, setQuality } from './sim.js';
import { eco, loadEco, saveEco, earn, spend, useFuel, addWear, hud, openGarage, openShowroom, openLedger, currentVehicle, toastEco, buyVehicle } from './eco.js';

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
  horn: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 10v4h3l5 4V6l-5 4H4z"/><path d="M16 9.2c1.3 1.6 1.3 4.4 0 6"/><path d="M18.6 6.6c2.5 3 2.5 7.8 0 10.8"/></svg>'
};
$('#i1').innerHTML = ICONS.clock;
$('#i2').innerHTML = ICONS.pin;
$('#i3').innerHTML = ICONS.person;
$('#btnCam').innerHTML = ICONS.cam;
$('#btnHorn').innerHTML = ICONS.horn;
$('#i4').innerHTML = ICONS.money;
$('#i5').innerHTML = ICONS.fuel;
$('#i6').innerHTML = ICONS.pin;

const app = $('#app');
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
let pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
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

const state = { pax: 0, clock: 8 * 60, served: false, cam: 0, stationIdx: 0 };
initSim(scene, world, bus, {
  clock: function () { return state.clock; },
  quality: function (q) {
    const pr = q === 'low' ? 0.75 : q === 'med' ? Math.min(window.devicePixelRatio || 1, 1.5) : Math.min(window.devicePixelRatio || 1, 2);
    pixelRatio = pr;
    renderer.setPixelRatio(pr);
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
    state.clock = s.clock || 480;
    state.served = !!s.served;
    state.cam = s.cam || 0;
    state.stationIdx = s.stationIdx || 0;
    bus.sync();
    if (state.served) world.passengers.forEach(function (p) { p.visible = false; });
  } catch (e) { }
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({
      x: bus.pos.x, z: bus.pos.z, yaw: bus.yaw,
      pax: state.pax, clock: state.clock, served: state.served, cam: state.cam, stationIdx: state.stationIdx
    }));
  } catch (e) { }
}

const input = { steer: 0, throttle: 0, brake: 0 };
const pedals = { gas: 0, brake: 0 };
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
function horn() {
  beep(392, 0.28, 'square', 0.05);
  setTimeout(function () { beep(294, 0.24, 'square', 0.05); }, 150);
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
function updateHud() {
  hSpeed.textContent = Math.round(bus.speedKmh());
  hTime.textContent = clockText();
  const st = nextStation();
  if (st) {
    const d = Math.hypot(bus.pos.x - st.x, bus.pos.z - st.z);
    hStop.textContent = st.name.replace('موقف ', '') + ' · ' + Math.round(d) + 'م';
  } else hStop.textContent = '—';
  hPax.textContent = state.pax + '/' + currentVehicle().cap;
  const ct = activeContractText();
  if (ct) hStop.textContent = ct;
  const hc = $('#hCity'); if (hc) hc.textContent = cityName();
  hud();
}

let atStation = false;
function nextStation() {
  const list = world.stations || [];
  if (!list.length) return null;
  return list[state.stationIdx % list.length];
}
function checkStation() {
  const st = nextStation();
  if (!st) return;
  const d = Math.hypot(bus.pos.x - st.x, bus.pos.z - st.z);
  if (!atStation && d < st.radius && bus.speed < 0.35) {
    atStation = true;
    openStation(st);
  }
  if (atStation && d > st.radius + 6) atStation = false;
}

let boarding = false;
function openStation(st) {
  const list = st.pax.filter(function (p) { return p.visible; });
  if (!list.length) { state.stationIdx++; return; }
  const cap = currentVehicle().cap;
  const room = Math.max(0, cap - 0);
  let total = 0;
  let html = '<h2>' + ICONS.pin + ' ' + st.name + '</h2><div class="st">' + list.length + ' راكب مستنيين على الرصيف</div>';
  list.forEach(function (p) {
    total += p.userData.fare;
    html += '<div class="pax"><div class="av">' + ICONS.person + '</div><div><b>' + p.userData.name +
      '</b><span>رايح ' + p.userData.dest + ' · ' + p.userData.fare + ' ج</span></div></div>';
  });
  html += '<div class="st">إجمالي الأجرة: ' + total + ' ج · سعة العربية ' + cap + ' راكب</div>';
  html += '<button class="btn" id="btnBoard">افتح الأبواب واركّب الركاب</button>';
  html += '<button class="btn ghost" id="btnSkip">كمّل من غير ما تركب حد</button>';
  $('#stationInner').innerHTML = html;
  $('#stationSheet').classList.add('on');
  $('#btnBoard').onclick = function () { boardPassengers(st); };
  $('#btnSkip').onclick = function () {
    $('#stationSheet').classList.remove('on');
    state.stationIdx++;
    save();
  };
}

function boardPassengers(st) {
  if (boarding) return;
  boarding = true;
  $('#stationSheet').classList.remove('on');
  beep(880, 0.1, 'sine'); setTimeout(function () { beep(1180, 0.1, 'sine'); }, 100);
  const cap = currentVehicle().cap;
  const list = st.pax.filter(function (p) { return p.visible; }).slice(0, cap);
  let i = 0, total = 0;
  (function step() {
    if (i >= list.length) {
      state.pax = list.length;
      boarding = false;
      if (total > 0) earn(total, 'أجرة ' + list.length + ' راكب من ' + st.name);
      const fee = 3;
      if (!spend(fee, 'رسوم موقف ' + st.name)) { /* مفيش فلوس للرسوم */ }
      state.stationIdx++;
      save();
      toast('ركب ' + list.length + ' راكب — حصّلت ' + total + ' ج');
      return;
    }
    const p = list[i++];
    total += p.userData.fare;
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
function updateCamera(dt) {
  const fwd = bus.forward();
  if (state.cam === 0) {
    const back = new THREE.Vector3(-fwd.x, 0, -fwd.z).multiplyScalar(9 + currentVehicle().len * 0.9);
    camPos.lerp(new THREE.Vector3(bus.pos.x + back.x, 4.9, bus.pos.z + back.z), Math.min(1, dt * 4.5));
    camera.position.copy(camPos);
    camTarget.lerp(new THREE.Vector3(bus.pos.x + fwd.x * 6, 1.7, bus.pos.z + fwd.z * 6), Math.min(1, dt * 6));
    camera.lookAt(camTarget);
  } else {
    const side = new THREE.Vector3(-fwd.z, 0, fwd.x).multiplyScalar(0.45);
    const eye = new THREE.Vector3(bus.pos.x + fwd.x * 2.0 + side.x, 1.78, bus.pos.z + fwd.z * 2.0 + side.z);
    camera.position.copy(eye);
    camera.lookAt(eye.x + fwd.x * 22, 1.42, eye.z + fwd.z * 22);
    camera.rotation.z = bus.roll * 0.4;
  }
}
camPos.set(bus.pos.x, 4.9, bus.pos.z + 11);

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

let emptyWarned = false, wasSheetOpen = false, crashWarn = false;
let last = 0, frames = 0, fpsAcc = 0, quality = 1, saveTimer = 0;
function animate(ts) {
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
    bus.update(dt, { steer: input.steer, throttle: input.throttle * power, brake: input.brake });
    if (bus.speedKmh() > 1.5) {
      const empty = useFuel(dt * (0.045 + bus.speedKmh() / 1200) * veh.fuel);
      if (empty) {
        pedals.gas = 0;
        if (!emptyWarned) { emptyWarned = true; toastEco('الوقود خلص — افتح الجراج 🧰 وعبي'); }
      } else emptyWarned = false;
      addWear(dt * (0.004 + Math.abs(bus.speed) * 0.0011));
      eco.odo += Math.abs(bus.speed) * dt;
    }
    checkStation();
    world.updateTraffic(dt);
    const near = world.nearestTraffic(bus.pos);
    if (near.d < 3.2 && Math.abs(bus.speed) > 2) {
      bus.speed *= 0.55;
      addWear(dt * 3.2);
      if (!crashWarn) { crashWarn = true; toastEco('خبطة! خد بالك من العربيات'); setTimeout(function () { crashWarn = false; }, 2500); }
    }
  }
  updateSim(dt, state.clock);
  updateCamera(dt);
  updateHud();

  state.clock += dt * 0.5;
  saveTimer += dt;
  if (saveTimer > 4) { saveTimer = 0; save(); }

  renderer.render(scene, camera);

  frames++; fpsAcc += dt;
  if (fpsAcc > 2) {
    const fps = frames / fpsAcc;
    if (fps < 26 && quality > 0.6) {
      quality = 0.6;
      pixelRatio = Math.min(pixelRatio, 1);
      renderer.setPixelRatio(pixelRatio);
    }
    frames = 0; fpsAcc = 0;
  }
}

window.addEventListener('resize', function () {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

loadSave();
updateHud();
setTimeout(function () { $('#load').classList.add('off'); }, 300);
setTimeout(function () { const l = $('#load'); if (l) l.style.display = 'none'; }, 1000);
requestAnimationFrame(animate);

/* ---- test hooks (removed before release) ---- */
(function () {
  const q = new URLSearchParams(location.search);
  const auto = q.get('auto');
  if (!auto) return;
  if (auto === 'drive') { try{localStorage.removeItem('arab-bus-3d-v1');}catch(e){} pedals.gas = 1; setTimeout(function () { input.steer = -0.25; }, 1200); }
  if (auto === 'station') {
    const s0 = world.stations[0];
    bus.pos.set(4.2, 0, s0.z + 7);
    bus.yaw = Math.PI; bus.speed = 0; bus.sync();
    setTimeout(function () { openStation(); }, 900);
  }
  if (auto === 'cockpit') { state.cam = 1; pedals.gas = 1; }
  if (auto === 'garage') { try{localStorage.removeItem('arab-bus-eco-v1');}catch(e){} eco.dmg = 34; eco.fuel = 41; eco.money = 1240; setTimeout(openGarage, 700); }
  if (auto === 'show') { try{localStorage.removeItem('arab-bus-eco-v1');}catch(e){} eco.money = 12400; setTimeout(openShowroom, 700); }
  if (auto === 'ledger') { setTimeout(openLedger, 700); }
  if (auto === 'menu') { setTimeout(openMenu, 700); }
  if (auto === 'alex') { setTimeout(function () { import('./sim.js').then(function (m) { eco.money = 5000; m.travelTo('alex'); }); }, 400); }
  if (auto === 'flow') {
    setTimeout(function () {
      import('./sim.js').then(function (m) {
        eco.money = 4000;
        const c = sim.contracts[0];
        m.acceptContract(c.id);
        const st = world.stations[c.from];
        bus.pos.set(st.x - 3, 0, st.z); bus.speed = 0; bus.sync();
        setTimeout(function () {
          const st2 = world.stations[c.to];
          bus.pos.set(st2.x - 3, 0, st2.z); bus.speed = 0; bus.sync();
          setTimeout(function () {
            const dbg = { act: !!sim.active, car: sim.carried, n: sim.contracts.length, city: sim.city, st: sim.active ? (sim.active.from + '-' + sim.active.to) : '-', led: eco.ledger.length, money: eco.money,
              d: sim.active ? Math.round(Math.hypot(bus.pos.x - world.stations[sim.active.from].x, bus.pos.z - world.stations[sim.active.from].z) * 10) / 10 : -1,
              sp: bus.speed, dbg: sim.dbg, frames: sim.frames, inited: sim.inited, bx: Math.round(bus.pos.x * 10) / 10, bz: Math.round(bus.pos.z) };
            import('./eco.js').then(function (e2) { e2.openLedger(); });
          }, 1600);
        }, 1400);
      });
    }, 900);
  }
  if (auto === 'ctest') {
    setTimeout(function () {
      import('./sim.js').then(function (m) {
        eco.money = 1000;
        document.title = 'CT ' + m.testContract();
      }).catch(function (e) { document.title = 'CTERR ' + e.message; });
    }, 900);
  }
  if (auto === 'night') { state.clock = 20 * 60; setTimeout(function () { import('./sim.js').then(function (m) { m.applyWeather(true); }); }, 400); }
  if (auto === 'map') { setTimeout(function () { import('./sim.js').then(function (m) { m.openMap(); }); }, 700); }
  if (auto === 'company') { setTimeout(function () { import('./sim.js').then(function (m) { m.openCompany(); }); }, 700); }
  if (auto === 'contracts') { setTimeout(function () { import('./sim.js').then(function (m) { m.openContracts(); }); }, 700); }
  if (auto === 'buy') {
    try { localStorage.removeItem('arab-bus-eco-v1'); } catch (e) { }
    setTimeout(function () {
      eco.money = 60000;
      buyVehicle('coach', 48000, 'أتوبيس سفر مرسيدس');
      applyLook();
    }, 400);
  }
})();
