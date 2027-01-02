// world.js — شارع القاهرة 3D
import * as THREE from 'three';

export const ROAD_W = 15;
export const SIDEWALK_W = 4.2;
export const STREET_LEN = 620;
export const HALF_ROAD = ROAD_W / 2;

function canvasTex(w, h, draw, repX = 1, repY = 1) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  return t;
}

function facadeTexture(base, win, floors = 6, cols = 4, shop = true) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const fh = h / floors, cw = w / cols;
    for (let f = 0; f < floors; f++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * 0.18, y = f * fh + fh * 0.16;
        g.fillStyle = win;
        g.fillRect(x, y, cw * 0.64, fh * 0.5);
        g.fillStyle = 'rgba(255,255,255,.14)';
        g.fillRect(x, y, cw * 0.64, fh * 0.08);
        if ((f + c) % 3 === 0) {
          g.fillStyle = 'rgba(0,0,0,.35)';
          g.fillRect(x + cw * 0.5, y + fh * 0.12, cw * 0.14, fh * 0.2);
        }
      }
      g.fillStyle = 'rgba(0,0,0,.12)';
      g.fillRect(0, f * fh + fh - 2, w, 2);
    }
    if (shop) {
      g.fillStyle = '#1d2b33';
      g.fillRect(0, h - fh * 0.9, w, fh * 0.9);
      g.fillStyle = '#ffd977';
      g.fillRect(w * 0.05, h - fh * 0.72, w * 0.3, fh * 0.16);
      g.fillStyle = '#5cf0d4';
      g.fillRect(w * 0.55, h - fh * 0.72, w * 0.3, fh * 0.16);
    }
  });
}

function signTexture(text, bg = '#1c7a5e', fg = '#ffffff') {
  return canvasTex(512, 160, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = fg;
    g.font = 'bold 76px Cairo, Tahoma, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

function asphaltTexture() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#3b3d42'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const v = 40 + Math.random() * 40;
      g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',.5)';
      g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
    }
  }, 3, 40);
}

function pavementTexture() {
  return canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#9a9a92'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2;
    for (let i = 0; i <= 4; i++) {
      g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke();
      g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke();
    }
  }, 2, 60);
}

function skyTexture() {
  return canvasTex(64, 512, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#2f7bbd');
    grd.addColorStop(0.42, '#8fc4e2');
    grd.addColorStop(0.63, '#dff0f8');
    grd.addColorStop(1, '#f2e9d6');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

function makeBuilding(h, w, d, tex) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const side = new THREE.MeshLambertMaterial({ color: '#b9b3a6' });
  const top = new THREE.MeshLambertMaterial({ color: '#8f8a80' });
  const face = new THREE.MeshLambertMaterial({ map: tex });
  const m = new THREE.Mesh(geo, [face, face, top, side, face, face]);
  m.position.y = h / 2;
  return m;
}

function makeLamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 7, 6), new THREE.MeshLambertMaterial({ color: '#8d969c' }));
  pole.position.y = 3.5; g.add(pole);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: '#8d969c' }));
  arm.position.set(0.8, 6.9, 0); g.add(arm);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.36), new THREE.MeshLambertMaterial({ color: '#ffe9b0', emissive: '#4a3a12' }));
  head.position.set(1.55, 6.8, 0); g.add(head);
  return g;
}

function makePalm() {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 5.6, 6), new THREE.MeshLambertMaterial({ color: '#6b4b2a' }));
  trunk.position.y = 2.8; g.add(trunk);
  const leafMat = new THREE.MeshLambertMaterial({ color: '#2f7a45', side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.5, 2.6, 3), leafMat);
    leaf.position.y = 5.7;
    leaf.rotation.z = Math.PI / 2.4;
    leaf.rotation.y = (i / 7) * Math.PI * 2;
    leaf.position.x = Math.cos(i / 7 * Math.PI * 2) * 0.9;
    leaf.position.z = Math.sin(i / 7 * Math.PI * 2) * 0.9;
    g.add(leaf);
  }
  return g;
}

function makeTrafficLight() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 5.2, 6), new THREE.MeshLambertMaterial({ color: '#4a5257' }));
  pole.position.y = 2.6; g.add(pole);
  const sets = [];
  const cols = ['#ff4d3d', '#ffcc4d', '#3ddc84'];
  function head(x) {
    const h = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.5, 0.36), new THREE.MeshLambertMaterial({ color: '#22282c' }));
    h.add(box);
    const lamps = [];
    cols.forEach(function (c, i) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10),
        new THREE.MeshLambertMaterial({ color: c, emissive: '#0a0c0d' }));
      l.position.set(0, 0.42 - i * 0.42, 0.22);
      h.add(l);
      lamps.push(l);
    });
    h.position.set(x, 4.6, 0);
    g.add(h);
    sets.push(lamps);
  }
  head(0);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 0.1), new THREE.MeshLambertMaterial({ color: '#4a5257' }));
  arm.position.set(-1.7, 5.38, 0); g.add(arm);
  head(-3.3);
  g.userData.lamps = sets;
  return g;
}

function makeCar(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 4.3), new THREE.MeshLambertMaterial({ color: color }));
  body.position.y = 0.72; g.add(body);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.62, 2.2), new THREE.MeshLambertMaterial({ color: '#22303a' }));
  cab.position.set(0, 1.3, -0.15); g.add(cab);
  const wm = new THREE.MeshLambertMaterial({ color: '#15181c' });
  [[-0.9, 1.35], [0.9, 1.35], [-0.9, -1.35], [0.9, -1.35]].forEach(function (p) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 10), wm);
    w.rotation.z = Math.PI / 2; w.position.set(p[0], 0.34, p[1]); g.add(w);
  });
  return g;
}

function makeTukTuk(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.0, 2.2), new THREE.MeshLambertMaterial({ color: color }));
  body.position.y = 0.85; g.add(body);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.12, 1.7), new THREE.MeshLambertMaterial({ color: '#1f1f24' }));
  roof.position.set(0, 1.56, 0.12); g.add(roof);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.86, 1.5), new THREE.MeshLambertMaterial({ color: '#2b3a44', transparent: true, opacity: 0.4 }));
  canopy.position.set(0, 1.16, 0.18); g.add(canopy);
  const wm = new THREE.MeshLambertMaterial({ color: '#15181c' });
  [[-0.6, 0.78], [0.6, 0.78], [0, -0.82]].forEach(function (p) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.2, 10), wm);
    w.rotation.z = Math.PI / 2; w.position.set(p[0], 0.3, p[1]); g.add(w);
  });
  return g;
}

function makeMicrobus(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.5, 4.6), new THREE.MeshLambertMaterial({ color: color }));
  body.position.y = 1.05; g.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 4.62), new THREE.MeshLambertMaterial({ color: '#2f6f9d' }));
  stripe.position.y = 1.18; g.add(stripe);
  const win = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.5, 3.6), new THREE.MeshLambertMaterial({ color: '#22303a' }));
  win.position.y = 1.52; g.add(win);
  const wm = new THREE.MeshLambertMaterial({ color: '#15181c' });
  [[-0.85, 1.45], [0.85, 1.45], [-0.85, -1.45], [0.85, -1.45]].forEach(function (p) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.22, 10), wm);
    w.rotation.z = Math.PI / 2; w.position.set(p[0], 0.34, p[1]); g.add(w);
  });
  return g;
}

function makePassenger(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.7, 4, 8), new THREE.MeshLambertMaterial({ color: color }));
  body.position.y = 0.75; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), new THREE.MeshLambertMaterial({ color: '#e8c39e' }));
  head.position.y = 1.32; g.add(head);
  return g;
}

export function buildWorld(scene) {
  const world = { group: new THREE.Group(), station: null, passengers: [] };
  scene.add(world.group);
  const G = world.group;

  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTexture(), side: THREE.BackSide, depthWrite: false }));
  scene.add(sky);
  scene.background = new THREE.Color('#cfe4ef');
  scene.fog = new THREE.Fog(0xcfe0ea, 130, 460);

  const hemi = new THREE.HemisphereLight(0xeaf6ff, 0x9c7f52, 0.62);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d6, 1.55);
  sun.position.set(-60, 90, -40);
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xa8c8e0, 0.28);
  fill.position.set(50, 40, 60);
  scene.add(fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.MeshLambertMaterial({ color: '#cdb083' }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  G.add(ground);

  const road = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_W, STREET_LEN), new THREE.MeshLambertMaterial({ map: asphaltTexture() }));
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.01, -STREET_LEN / 2 + 60);
  G.add(road);

  const lineMat = new THREE.MeshBasicMaterial({ color: '#f0efe6' });
  for (let z = 60; z > -STREET_LEN + 60; z -= 9) {
    const l = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 4), lineMat);
    l.rotation.x = -Math.PI / 2; l.position.set(0, 0.02, z);
    G.add(l);
  }
  const edgeMat = new THREE.MeshBasicMaterial({ color: '#e8e4d4' });
  [-1, 1].forEach(function (s) {
    const e = new THREE.Mesh(new THREE.PlaneGeometry(0.22, STREET_LEN), edgeMat);
    e.rotation.x = -Math.PI / 2;
    e.position.set(s * (HALF_ROAD - 0.3), 0.02, -STREET_LEN / 2 + 60);
    G.add(e);
  });

  const pav = pavementTexture();
  [-1, 1].forEach(function (s) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(SIDEWALK_W, 0.2, STREET_LEN), new THREE.MeshLambertMaterial({ map: pav }));
    sw.position.set(s * (HALF_ROAD + SIDEWALK_W / 2), 0.1, -STREET_LEN / 2 + 60);
    G.add(sw);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, STREET_LEN), new THREE.MeshLambertMaterial({ color: '#d8d4c6' }));
    curb.position.set(s * (HALF_ROAD + 0.1), 0.13, -STREET_LEN / 2 + 60);
    G.add(curb);
  });

  const facades = [
    facadeTexture('#d9cbb4', '#4c6b7d'),
    facadeTexture('#c8b49a', '#3d5866'),
    facadeTexture('#b9a892', '#43606f'),
    facadeTexture('#e0d6c2', '#54707f'),
    facadeTexture('#a89b86', '#3a5261'),
    facadeTexture('#c98f6e', '#4a5f6b'),
    facadeTexture('#9fb8ad', '#37505c'),
    facadeTexture('#e2c9a0', '#415a68'),
    facadeTexture('#b5846a', '#3c5158'),
    facadeTexture('#d7a06f', '#3f5560'),
    facadeTexture('#8fa9b8', '#31434f'),
    facadeTexture('#e8d9b5', '#4a6270'),
    facadeTexture('#c2775a', '#3a4c57'),
    facadeTexture('#a9c0a2', '#33474f')
  ];
  // شبابيك مولّعة بالليل — بتظهر بعد ٦:٢٤ م وقبل ٦:١٢ ص (InstancedMesh = رسمة واحدة)
  const winGeo = new THREE.PlaneGeometry(1.0, 1.3);
  const winMatWarm = new THREE.MeshBasicMaterial({ color: '#ffd98a' });
  const winMatCool = new THREE.MeshBasicMaterial({ color: '#e8f2ff' });
  const winWarmM = [], winCoolM = [];
  const signWords = ['بقالة النور', 'كافيه الأهرام', 'صيدلية الشفاء', 'مطعم أبو طارق', 'مخبز التوفيق', 'محل الجوالات', 'حلاق الأسطى', 'سوبر ماركت'];
  let bi = 0;
  for (let z = 52; z > -STREET_LEN + 60; z -= 17) {
    [-1, 1].forEach(function (side) {
      const w = 10 + Math.random() * 6;
      const h = 12 + Math.random() * 26;
      const d = 12 + Math.random() * 8;
      const b = makeBuilding(h, w, d, facades[bi % facades.length]);
      const x = side * (HALF_ROAD + SIDEWALK_W + w / 2 + 0.4);
      b.position.set(x, h / 2, z);
      b.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
      G.add(b);
      // شبابيك مولّعة على الواجهة اللي على الشارع
      if (Math.random() < 0.8) {
        const cols = Math.max(2, Math.floor(w / 2.7));
        const rows = Math.max(2, Math.floor((h - 5) / 3.4));
        const ang = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        const cosA = Math.cos(ang), sinA = Math.sin(ang);
        for (let cxi = 0; cxi < cols; cxi++) {
          for (let ryi = 0; ryi < rows; ryi++) {
            if (Math.random() > 0.45) continue;
            const lx = -w / 2 + 1.5 + cxi * 2.7;
            const ly = -h / 2 + 5.2 + ryi * 3.4;
            const lz = d / 2 + 0.04;
            const mtx = new THREE.Matrix4();
            mtx.makeRotationY(ang);
            mtx.setPosition(
              b.position.x + lx * cosA + lz * sinA,
              b.position.y + ly,
              b.position.z - lx * sinA + lz * cosA
            );
            (Math.random() < 0.82 ? winWarmM : winCoolM).push(mtx);
          }
        }
      }
      if (Math.random() < 0.6) {
        const awnCols = ['#c0392b', '#1f9d8b', '#2b6cb0', '#e0a53f'];
        const awn = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.08, 4.2),
          new THREE.MeshLambertMaterial({ color: awnCols[Math.floor(Math.random() * 4)] }));
        awn.position.set(side * (HALF_ROAD + SIDEWALK_W - 0.55), 3.4, z + (Math.random() - 0.5) * 5);
        awn.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        G.add(awn);
      }
      if (Math.random() < 0.7) {
        const t = signTexture(signWords[Math.floor(Math.random() * signWords.length)],
          ['#1c7a5e', '#8e3b3b', '#2b5f8a', '#7a4b1c'][Math.floor(Math.random() * 4)]);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.35), new THREE.MeshLambertMaterial({ map: t }));
        sign.position.set(side * (HALF_ROAD + SIDEWALK_W - 0.1), 4.6, z + (Math.random() - 0.5) * 6);
        sign.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
        G.add(sign);
      }
      if (Math.random() < 0.5) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.4, 8), new THREE.MeshLambertMaterial({ color: '#d9d9d9' }));
        tank.position.set(x + (Math.random() - 0.5) * 3, h + 0.7, z + (Math.random() - 0.5) * 4);
        G.add(tank);
      }
      bi++;
    });
  }

  world.windows = [];
  function makeWindows(mats, mat) {
    if (!mats.length) return null;
    const im = new THREE.InstancedMesh(winGeo, mat, mats.length);
    for (let i = 0; i < mats.length; i++) im.setMatrixAt(i, mats[i]);
    im.instanceMatrix.needsUpdate = true;
    im.visible = false;
    G.add(im);
    world.windows.push(im);
    return im;
  }
  makeWindows(winWarmM, winMatWarm);
  makeWindows(winCoolM, winMatCool);

  const mosque = new THREE.Group();
  const minaret = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 34, 8), new THREE.MeshLambertMaterial({ color: '#e6dcc6' }));
  minaret.position.y = 17; mosque.add(minaret);
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.6, 5, 8), new THREE.MeshLambertMaterial({ color: '#2f7a6b' }));
  top.position.y = 36; mosque.add(top);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(6, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2f7a6b' }));
  dome.position.set(9, 9, 0); mosque.add(dome);
  const hall = new THREE.Mesh(new THREE.BoxGeometry(16, 9, 16), new THREE.MeshLambertMaterial({ color: '#e6dcc6' }));
  hall.position.set(9, 4.5, 0); mosque.add(hall);
  mosque.position.set(-46, 0, -260);
  G.add(mosque);

  // ===== برك نور تحت أعمدة النور بالليل =====
  function poolTex(inner) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(64, 64, 3, 64, 64, 64);
    grd.addColorStop(0, inner); grd.addColorStop(0.45, inner.replace('1)', '0.38)')); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  world.lampPools = [];
  const lampPoolGeo = new THREE.PlaneGeometry(9, 9);
  const lampPoolMat = new THREE.MeshBasicMaterial({ map: poolTex('rgba(255,224,150,1)'), transparent: true, opacity: 0.62, depthWrite: false });
  world.carLights = [];
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff3b30' });
  const carPoolGeo = new THREE.PlaneGeometry(3.6, 6.5);
  const carPoolMat = new THREE.MeshBasicMaterial({ map: poolTex('rgba(255,236,190,1)'), transparent: true, opacity: 0.34, depthWrite: false });

  for (let z = 50; z > -STREET_LEN + 60; z -= 30) {
    [-1, 1].forEach(function (s) {
      const l = makeLamp();
      const pool = new THREE.Mesh(lampPoolGeo, lampPoolMat);
      pool.rotation.x = -Math.PI / 2;
      pool.position.set(s * (HALF_ROAD - 0.35), 0.03, z);
      pool.visible = false;
      G.add(pool);
      world.lampPools.push(pool);
      l.position.set(s * (HALF_ROAD + 1.2), 0.2, z);
      l.rotation.y = s > 0 ? Math.PI : 0;
      G.add(l);
    });
  }
  for (let z = 40; z > -STREET_LEN + 60; z -= 42) {
    const p = makePalm();
    p.position.set(HALF_ROAD + SIDEWALK_W - 1.1, 0.2, z + 8);
    p.rotation.y = Math.random() * 3;
    G.add(p);
  }

  // ===== إشارات مرور شغالة: أخضر → أصفر → أحمر، وعربيات المرور بتحترمها =====
  world.trafficLights = [];
  world.lightT = 0;
  [-85, -320].forEach(function (z, li) {
    const lamps = [];
    [-1, 1].forEach(function (s) {
      const t = makeTrafficLight();
      t.position.set(s * (HALF_ROAD + 1.0), 0.2, z);
      t.rotation.y = s > 0 ? 0 : Math.PI;
      G.add(t);
      t.userData.lamps.forEach(function (st) { lamps.push(st); });
    });
    world.trafficLights.push({ z: z, lamps: lamps, offset: li * 12, state: '' });
  });
  const LIGHT_ON = ['#ff4d3d', '#ffcc4d', '#3ddc84'];
  world.updateLights = function (dt) {
    world.lightT += dt;
    for (let i = 0; i < world.trafficLights.length; i++) {
      const L = world.trafficLights[i];
      const p = (world.lightT + L.offset) % 24;      // دورة ٢٤ ثانية
      const state = p < 11 ? 'green' : (p < 14 ? 'amber' : 'red');
      L.remain = state === 'green' ? 11 - p : (state === 'amber' ? 14 - p : 24 - p);
      if (state === L.state) continue;
      L.state = state;
      const on = state === 'green' ? 2 : (state === 'amber' ? 1 : 0);
      L.lamps.forEach(function (set) {
        set.forEach(function (lamp, k) {
          lamp.material.emissive.set(k === on ? LIGHT_ON[k] : '#0a0c0d');
        });
      });
    }
    // نور أصفر بيلمّع على أشغال الطريق
    if (world.roadworks) {
      const onW = Math.sin(world.lightT * 5) > 0;
      for (let j = 0; j < world.roadworks.length; j++) {
        const lamp = world.roadworks[j].lamp;
        if (lamp) lamp.material.emissive.set(onW ? '#ffb02e' : '#2a1c05');
      }
    }
  };

  const carCols = ['#c0392b', '#2b6cb0', '#2f9d6b', '#8e44ad', '#e67e22', '#ecf0f1', '#34495e'];
  for (let i = 0; i < 12; i++) {
    const c = makeCar(carCols[i % carCols.length]);
    const s = i % 2 === 0 ? -1 : 1;
    c.position.set(s * (HALF_ROAD - 1.2), 0, 30 - i * 26 + (i % 3) * 3);
    c.rotation.y = s > 0 ? Math.PI : 0;
    G.add(c);
  }

  const STOPS = [
    { z: -55,  name: 'موقف رمسيس',  pax: 2 },
    { z: -118, name: 'موقف العتبة',  pax: 3 },
    { z: -185, name: 'محطة التحرير', pax: 2 },
    { z: -250, name: 'موقف المعادي', pax: 3 },
    { z: -315, name: 'موقف السيدة',  pax: 2 },
    { z: -380, name: 'موقف الجيزة',  pax: 3 },
    { z: -445, name: 'موقف الدقي',   pax: 2 },
    { z: -510, name: 'موقف الهرم',   pax: 3 }
  ];
  const paxCols = ['#e0533f', '#3f6de0', '#2f9d6b'];
  const paxNames = ['أحمد', 'منى', 'سيد', 'هدى', 'كريم', 'نور'];
  // أنواع الركاب: بيأثروا على السعة والإكرامية
  const PAX_TYPES = [
    { id: 'normal', icon: '',   seats: 1, mult: 1.0, note: '' },
    { id: 'bag',    icon: '🧳', seats: 2, mult: 1.5, note: 'شنطة كبيرة' },
    { id: 'wheel',  icon: '♿', seats: 2, mult: 1.8, note: 'راكب بعجلة' },
    { id: 'kid',    icon: '👶', seats: 1, mult: 0.7, note: 'طفل مع أمه' }
  ];
  const dests = ['التحرير', 'رمسيس', 'المعادي', 'مدينة نصر', 'الهرم', 'الدقي'];
  world.stations = [];
  STOPS.forEach(function (st, si) {
    const stationX = HALF_ROAD + 1.6;
    const station = new THREE.Group();
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 6.4), new THREE.MeshLambertMaterial({ color: '#1f9d8b' }));
    roof.position.set(0, 3.1, 0); station.add(roof);
    [-1, 1].forEach(function (sd) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 3.1, 6), new THREE.MeshLambertMaterial({ color: '#cfd6d8' }));
      post.position.set(0.8, 1.55, sd * 3); station.add(post);
    });
    const stSign = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 0.95), new THREE.MeshLambertMaterial({ map: signTexture(st.name, '#1c7a5e') }));
    stSign.position.set(-0.85, 2.55, 0); stSign.rotation.y = -Math.PI / 2;
    station.add(stSign);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.1, 3.2), new THREE.MeshLambertMaterial({ color: '#6b4b2a' }));
    bench.position.set(0.5, 0.65, 0); station.add(bench);
    station.position.set(stationX, 0.2, st.z);
    G.add(station);

    const list = [];
    for (let i = 0; i < st.pax; i++) {
      const m = makePassenger(paxCols[i % paxCols.length]);
      m.position.set(stationX - 0.6, 0.2, st.z + 2.2 - i * 1.9);
      const ty = PAX_TYPES[(si * 3 + i * 5 + 1) % PAX_TYPES.length];
      m.userData = {
        name: paxNames[(si * 2 + i) % paxNames.length],
        dest: dests[(si + i * 2) % dests.length],
        fare: 6 + Math.round((si + 1) * 2.5 + i * 1.5),
        type: ty.id, icon: ty.icon, seats: ty.seats, mult: ty.mult, note: ty.note,
        waiting: true, home: m.position.clone()
      };
      G.add(m);
      list.push(m);
      world.passengers.push(m);
    }
    world.stations.push({ group: station, x: stationX, z: st.z, radius: 11, name: st.name, pax: list });
  });
  // ===== تجديد الركاب المستنيين على المواقف =====
  // قبل كده كل موقف كان ليه ٢-٣ ركاب مرة واحدة بس، وبعد ما يركبوا الموقف يفضل فاضي للأبد
  let paxSeed = 0;
  function shortName(nm) { return String(nm || '').replace('موقف ', '').replace('محطة ', ''); }
  world.stationWant = STOPS.map(function (s) { return s.pax; });
  world.refillStation = function (si, count) {
    const st = world.stations[si];
    if (!st) return 0;
    st.pax = st.pax.filter(function (m) { return m.visible; });   // نشيل اللي ركب خلاص من القايمة
    const names = world.stations.map(function (s) { return shortName(s.name); });
    let made = 0;
    for (let k = 0; k < count; k++) {
      const m = makePassenger(paxCols[(paxSeed + k) % paxCols.length]);
      const slot = (st.pax.length + k) % 3;
      m.position.set(st.x - 0.6, 0.2, st.z + 2.2 - slot * 1.9);
      const ty = PAX_TYPES[(paxSeed + si * 3 + k * 5 + 1) % PAX_TYPES.length];
      let d = names[(si + 1 + ((paxSeed + k) % Math.max(1, names.length - 1))) % names.length];
      if (d === names[si]) d = names[(si + 2) % names.length];
      m.userData = {
        name: paxNames[(paxSeed + si * 2 + k) % paxNames.length],
        dest: d,
        fare: Math.round((6 + (si + 1) * 2.5 + ((paxSeed + k) % 3) * 1.5) * (world.fareBoost || 1)),
        type: ty.id, icon: ty.icon, seats: ty.seats, mult: ty.mult, note: ty.note,
        waiting: true, home: m.position.clone()
      };
      G.add(m);
      st.pax.push(m);
      world.passengers.push(m);
      made++;
    }
    paxSeed += count;
    return made;
  };
  world.resetStationPax = function () {
    world.stations.forEach(function (st, i) {
      st.pax.forEach(function (m) { m.visible = false; m.userData.taken = true; });
      st.pax = [];
      world.refillStation(i, world.stationWant[i] || 2);
    });
  };

  world.station = world.stations[1];

  // ===== عمود نور فوق المحطة الجاية =====
  const beacon = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 13, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: '#4cf0c0', transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 6.5; beacon.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.2, 24),
    new THREE.MeshBasicMaterial({ color: '#4cf0c0', transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; beacon.add(ring);
  beacon.visible = false;
  G.add(beacon);
  world.beacon = beacon;
  world.beamT = 0;
  world.setNextStation = function (x, z, show) {
    if (!show) { beacon.visible = false; return; }
    beacon.visible = true;
    beacon.position.set(x, 0.2, z);
  };
  world.updateBeacon = function (dt) {
    if (!beacon.visible) return;
    world.beamT += dt;
    const k = 0.3 + Math.abs(Math.sin(world.beamT * 1.8)) * 0.25;
    beam.material.opacity = k;
    ring.material.opacity = 0.35 + Math.abs(Math.sin(world.beamT * 1.8)) * 0.3;
  };

  // ===== أحداث الطريق: مطبات، أعمال طريق، محطة بنزين =====
  world.bumps = [];
  [-95, -230, -400].forEach(function (z) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(ROAD_W * 0.88, 0.14, 0.9),
      new THREE.MeshLambertMaterial({ color: '#e0b830' }));
    b.position.set(0, 0.07, z);
    G.add(b);
    world.bumps.push({ z: z, mesh: b });
  });

  // ===== أحداث الطريق التانية: مطب مياه وحادثة بسيطة =====
  world.puddles = [];
  [[-140, -2.4, 7.6], [-290, 2.2, 8.6]].forEach(function (pd) {
    const pw = ROAD_W * 0.72;
    const g = new THREE.Group();
    const waterMat = new THREE.MeshLambertMaterial({ color: '#4d8296', transparent: true, opacity: 0.92 });
    const rimMat = new THREE.MeshLambertMaterial({ color: '#7f9aa4', transparent: true, opacity: 0.42 });
    [[0, 0, 1, 1], [-0.3, 0.2, 0.55, 0.62], [0.32, -0.24, 0.5, 0.66]].forEach(function (L) {
      const rim = new THREE.Mesh(new THREE.CircleGeometry(1, 22), rimMat);
      rim.rotation.x = -Math.PI / 2;
      rim.scale.set(pw / 2 * L[2] * 1.08, pd[2] / 2 * L[3] * 1.1, 1);
      rim.position.set(L[0] * pw * 0.4, 0.035, L[1] * pd[2]);
      g.add(rim);
      const water = new THREE.Mesh(new THREE.CircleGeometry(1, 22), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.scale.set(pw / 2 * L[2], pd[2] / 2 * L[3], 1);
      water.position.set(L[0] * pw * 0.4, 0.05, L[1] * pd[2]);
      g.add(water);
    });
    g.position.set(pd[1], 0, pd[0]);
    G.add(g);
    world.puddles.push({ x: pd[1], z: pd[0], hw: pw / 2, hl: pd[2] / 2, mesh: g, hit: false });
  });

  // رشاش ميه لما تعدي المطب بسرعة
  world.effects = [];
  const splashGeo = new THREE.SphereGeometry(0.17, 5, 4);
  const splashMat = new THREE.MeshLambertMaterial({ color: '#dff4fb', transparent: true, opacity: 0.92 });
  world.splash = function (x, z, speed) {
    const n = speed > 34 ? 16 : 10;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(splashGeo, splashMat);
      m.position.set(x + (Math.random() - 0.5) * 2.6, 0.2, z + (Math.random() - 0.5) * 1.8);
      m.userData.v = new THREE.Vector3((Math.random() - 0.5) * 2.4, 2.2 + Math.random() * 2.0, (Math.random() - 0.5) * 2.4);
      G.add(m);
      world.effects.push({ mesh: m, life: 0.55 + Math.random() * 0.25 });
    }
  };
  world.updateEffects = function (dt) {
    for (let i = world.effects.length - 1; i >= 0; i--) {
      const e = world.effects[i];
      e.life -= dt;
      e.mesh.userData.v.y -= 9.5 * dt;
      e.mesh.position.addScaledVector(e.mesh.userData.v, dt);
      if (e.mesh.position.y < 0.06) {
        e.mesh.position.y = 0.06;
        e.mesh.userData.v.y *= -0.32;
        e.mesh.userData.v.x *= 0.6;
        e.mesh.userData.v.z *= 0.6;
      }
      if (e.life <= 0) { G.remove(e.mesh); world.effects.splice(i, 1); }
    }
  };

  // ===== حادثة بسيطة: عربيتين خابطة واخدين حارة — خد بالك وعدي جنبهم =====
  world.accidents = [];
  [{ x: 3.6, z: -262 }, { x: -3.4, z: -468 }].forEach(function (ac) {
    const g = new THREE.Group();
    const carA = makeCar('#c0392b');
    carA.rotation.y = 0.42;
    g.add(carA);
    const carB = makeCar('#2b6cb0');
    carB.position.set(0.45, 0, 3.7);
    carB.rotation.y = -0.16;
    g.add(carB);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.66, 4), new THREE.MeshLambertMaterial({ color: '#e8531f' }));
    cone.position.set(-1.7, 0.33, -2.4); g.add(cone);
    const tape = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 0.08), new THREE.MeshLambertMaterial({ color: '#f2d02b' }));
    tape.position.set(0.2, 0.8, -2.0); g.add(tape);
    g.position.set(ac.x, 0, ac.z);
    G.add(g);
    world.accidents.push({ x: ac.x, z: ac.z, hx: ac.x + 0.4, hz: ac.z + 1.8, mesh: g, cool: false });
  });

  // ===== أشغال طريق: أقماع ولوح وحفرة — خد الحارة التانية =====
  world.roadworks = [];
  [{ x: 3.6, z: -228 }, { x: -3.6, z: -352 }].forEach(function (rw) {
    const g = new THREE.Group();
    const coneMat = new THREE.MeshLambertMaterial({ color: '#e8531f' });
    const whiteMat = new THREE.MeshLambertMaterial({ color: '#f4f4f0' });
    for (let i = 0; i < 4; i++) {
      const cz = -3.2 + i * 2.1;
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 8), coneMat);
      c.position.set(0, 0.35, cz); g.add(c);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.12, 8), whiteMat);
      band.position.set(0, 0.44, cz); g.add(band);
    }
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.9, 0.08), new THREE.MeshLambertMaterial({ color: '#f2d02b' }));
    board.position.set(0, 1.5, 0.5); g.add(board);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), whiteMat);
    legL.position.set(-0.6, 0.55, 0.5); g.add(legL);
    const legR = legL.clone(); legR.position.x = 0.6; g.add(legR);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshLambertMaterial({ color: '#ffb02e', emissive: '#ffb02e' }));
    lamp.position.set(0, 2.15, 0.5); g.add(lamp);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(1.1, 14), new THREE.MeshLambertMaterial({ color: '#26282c' }));
    hole.rotation.x = -Math.PI / 2; hole.position.set(0, 0.02, -1.4); g.add(hole);
    g.position.set(rw.x, 0, rw.z);
    G.add(g);
    world.roadworks.push({ x: rw.x, z: rw.z, hw: 2.0, hl: 4.6, cool: false, lamp: lamp });
  });

  // ===== لجنة مرور: تعديها بالراحة أو تدفع غرامة =====
  world.checkpoints = [];
  world.blinkT = 0;
  [[-200, 1], [-410, -1]].forEach(function (cp) {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.35, 3.0, 0.35), new THREE.MeshLambertMaterial({ color: '#2b3a44' }));
    post.position.set(ROAD_W * 0.34, 1.5, 0); g.add(post);
    const sign = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.05, 0.12), new THREE.MeshLambertMaterial({ color: '#1b6fb5' }));
    sign.position.set(ROAD_W * 0.34, 2.55, 0.12); g.add(sign);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.16), new THREE.MeshLambertMaterial({ color: '#e0e6e8' }));
    arm.position.set(ROAD_W * 0.34 - 0.9, 2.0, 0); g.add(arm);
    // نور بيّاض أزرق/أحمر على اللوحة — بيبان بالليل وبيلمّع
    const lampBlue = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshLambertMaterial({ color: '#2f7fff', emissive: '#2f7fff' }));
    lampBlue.position.set(ROAD_W * 0.34 - 0.55, 3.2, 0.1); g.add(lampBlue);
    const lampRed = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshLambertMaterial({ color: '#ff3b2f', emissive: '#3a0d08' }));
    lampRed.position.set(ROAD_W * 0.34 + 0.55, 3.2, 0.1); g.add(lampRed);
    g.position.set(0, 0, cp[0]);
    if (cp[1] < 0) g.rotation.y = Math.PI;
    G.add(g);
    world.checkpoints.push({ z: cp[0], group: g, cool: false, blue: lampBlue, red: lampRed });
  });
  world.updateCheckpoints = function (dt) {
    world.blinkT += dt;
    const on = (world.blinkT % 0.7) < 0.35;
    world.checkpoints.forEach(function (c) {
      if (!c.blue) return;
      c.blue.material.emissive.set(on ? '#2f7fff' : '#0b1c33');
      c.red.material.emissive.set(on ? '#1a0705' : '#ff3b2f');
    });
  };

  world.barriers = [];
  [[-160, 1], [-345, -1]].forEach(function (p) {
    const g = new THREE.Group();
    const bar = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.9, 0.3), new THREE.MeshLambertMaterial({ color: '#f0a93a' }));
    bar.position.y = 1.0; g.add(bar);
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.28, 0.3), new THREE.MeshLambertMaterial({ color: '#f6f2ea' }));
    bar2.position.y = 0.55; g.add(bar2);
    [-1.1, 1.1].forEach(function (o) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.0, 0.14), new THREE.MeshLambertMaterial({ color: '#8d969c' }));
      leg.position.set(o, 0.5, 0); g.add(leg);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshLambertMaterial({ map: signTexture('أعمال طريق', '#b4551f') }));
    sign.position.set(0, 1.75, 0); g.add(sign);
    g.position.set(p[1] * 4.2, 0, p[0]);
    G.add(g);
    world.barriers.push({ x: p[1] * 4.2, z: p[0], mesh: g });
  });

  // ===== ركاب بيشاوروا على الرصيف =====
  world.hailers = [];
  const hailCols = ['#d9534f', '#4a7fd9', '#3fa06b', '#c9a227', '#8e6bbf', '#d97f3f'];
  for (let i = 0; i < 6; i++) {
    const m = makePassenger(hailCols[i % hailCols.length]);
    const z = -30 - i * 82 - Math.random() * 20;
    m.position.set(HALF_ROAD + 2.4, 0.2, z);
    m.userData = {
      name: paxNames[(i + 3) % paxNames.length],
      dest: dests[(i * 2 + 1) % dests.length],
      fare: 7 + Math.floor(Math.random() * 9),
      type: 'normal', icon: '', seats: 1, mult: 1, note: '',
      hail: true, taken: false, homeZ: z
    };
    G.add(m);
    world.hailers.push(m);
  }
  // ===== مشاة على الرصيف =====
  world.walkers = [];
  const walkCols = ['#c94f4f', '#4f6fc9', '#4fa06b', '#c9a227', '#8e6bbf', '#d97f3f', '#3f9fb0'];
  for (let i = 0; i < 20; i++) {
    const m = makePassenger(walkCols[i % walkCols.length]);
    const side = i % 2 ? 1 : -1;
    const z = 44 - i * 28 - Math.random() * 12;
    m.position.set(side * (HALF_ROAD + 1.0), 0.2, z);
    m.userData.dir = Math.random() < 0.5 ? 1 : -1;
    m.userData.spd = 0.85 + Math.random() * 0.8;
    m.rotation.y = m.userData.dir > 0 ? 0 : Math.PI;
    G.add(m);
    world.walkers.push(m);
  }
  world.updateWalkers = function (dt) {
    for (let i = 0; i < world.walkers.length; i++) {
      const w = world.walkers[i];
      w.position.z += w.userData.dir * w.userData.spd * dt;
      let jy = 0;
      if (w.userData.jump > 0) {
        w.userData.jump = Math.max(0, w.userData.jump - dt * 2.2);
        jy = Math.sin(w.userData.jump * Math.PI) * 0.35;
      }
      w.position.y = 0.2 + Math.abs(Math.sin(w.position.z * 2.1)) * 0.07 + jy;
      if (w.position.z < -545) w.position.z = 50;
      if (w.position.z > 50) w.position.z = -545;
    }
  };
  // الكلاكس بيخضّ المشاة القريبين
  world.hornBlast = function (x, z) {
    let n = 0;
    for (let i = 0; i < world.walkers.length; i++) {
      const w = world.walkers[i];
      if (Math.abs(w.position.z - z) < 12 && Math.abs(w.position.x - x) < 14) {
        w.userData.jump = 1;
        n++;
      }
    }
    return n;
  };

  world.respawnHailer = function (m) {
    m.visible = true;
    m.userData.taken = false;
    const z = -40 - Math.random() * 460;
    m.position.set(HALF_ROAD + 2.4, 0.2, z);
    m.userData.homeZ = z;
    m.userData.fare = 7 + Math.floor(Math.random() * 9);
  };

  const fuel = new THREE.Group();
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.22, 4.2), new THREE.MeshLambertMaterial({ color: '#1f9d8b' }));
  canopy.position.y = 3.4; fuel.add(canopy);
  [[-2.6, -1.6], [2.6, -1.6], [-2.6, 1.6], [2.6, 1.6]].forEach(function (p) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.4, 6), new THREE.MeshLambertMaterial({ color: '#cfd6d8' }));
    c.position.set(p[0], 1.7, p[1]); fuel.add(c);
  });
  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.5), new THREE.MeshLambertMaterial({ color: '#e23b2f' }));
  pump.position.set(-2.2, 0.75, 0); fuel.add(pump);
  const pump2 = pump.clone(); pump2.position.x = 2.2; fuel.add(pump2);
  const fs = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.0), new THREE.MeshLambertMaterial({ map: signTexture('بنزين', '#b4231a') }));
  fs.position.set(-3.2, 2.6, 0); fs.rotation.y = -Math.PI / 2; fuel.add(fs);
  fuel.position.set(HALF_ROAD + 4.6, 0, -150);
  G.add(fuel);
  world.fuelStation = { x: HALF_ROAD + 4.6, z: -150, radius: 12 };

  // ===== mood / palette API (cities + weather) =====
  world.sky = sky;
  world.sun = sun;
  world.amb = hemi;
  world.baseAmb = 0.62;
  const baseColors = [];
  G.traverse(function (o) {
    if (o.isMesh && o.material && o.material.color && !o.material.map) {
      if (baseColors.indexOf(o.material) < 0) { o.material.userData.base = o.material.color.clone(); baseColors.push(o.material); }
    }
  });
  world.setTint = function (hex, strength) {
    const t = new THREE.Color(hex);
    baseColors.forEach(function (m) { m.color.copy(m.userData.base).lerp(t, strength); });
  };
  world.setSkyTint = function (hex, amb) {
    if (sky.material.color) sky.material.color.set(hex);
    if (sun) sun.intensity = amb;
    if (hemi) hemi.intensity = 0.62 * Math.max(0.25, amb);
  };
  world.windowNight = null;
  world.setNightWindows = function (on) {
    if (world.windowNight === on) return;
    world.windowNight = on;
    for (let i = 0; i < world.windows.length; i++) world.windows[i].visible = on;
    for (let i = 0; i < world.lampPools.length; i++) world.lampPools[i].visible = on;
    for (let i = 0; i < world.carLights.length; i++) world.carLights[i].visible = on;
  };

  world.setFog = function (hex, density) {
    if (density > 0) { scene.fog = new THREE.FogExp2(hex, density); }
    else scene.fog = null;
  };

  // ===== simple AI traffic =====
  world.traffic = [];
  const tCols = ['#e0533f', '#3f6de0', '#f2c14e', '#2f9d6b', '#c9d2d6', '#8e44ad', '#d9a05b'];
  const LANES = [1.7, 5.4];
  const tuktukCols = ['#f2b705', '#2f9d6b', '#e0533f'];
  const microCols = ['#f4f6f7', '#dfe4e6', '#f4f6f7'];
  for (let i = 0; i < 12; i++) {
    const dir = i % 2 === 0 ? -1 : 1;            // -1 = نفس اتجاه اللاعب (ناحية -z)
    const lane = LANES[i % 2] * (dir < 0 ? 1 : -1);
    let car, spd;
    if (i % 4 === 3) {                            // توك توك
      car = makeTukTuk(tuktukCols[(i / 4 | 0) % tuktukCols.length]);
      spd = 7.5 + (i % 3) * 1.2;
    } else if (i % 4 === 1) {                     // ميكروباص
      car = makeMicrobus(microCols[(i / 4 | 0) % microCols.length]);
      spd = 14 + (i % 3) * 1.4;
    } else {
      car = makeCar(tCols[i % tCols.length]);
      spd = 12 + (i % 4) * 2.6;
    }
    car.position.set(lane, 0, -10 - i * 48 + (dir > 0 ? 24 : 0));
    car.rotation.y = dir < 0 ? 0 : Math.PI;
    const kind = i % 4 === 3 ? 'tuktuk' : (i % 4 === 1 ? 'micro' : 'car');
    const halfLen = kind === 'tuktuk' ? 1.1 : (kind === 'micro' ? 2.3 : 2.15);
    const halfW = kind === 'tuktuk' ? 0.5 : 0.7;
    const lights = new THREE.Group();
    [-1, 1].forEach(function (sx) {
      const t = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.16), tailMat);
      t.position.set(sx * halfW, 0.82, halfLen + 0.03);
      lights.add(t);
    });
    const cp = new THREE.Mesh(carPoolGeo, carPoolMat);
    cp.rotation.x = -Math.PI / 2;
    cp.position.set(0, 0.03, -(halfLen + 2.4));
    lights.add(cp);
    lights.visible = false;
    car.add(lights);
    G.add(car);
    world.carLights.push(lights);
    world.traffic.push({ mesh: car, dir: dir, speed: spd, baseSpeed: spd, lane: lane, kind: kind });
  }
  const Z_TOP = 55, Z_BOT = -560;
  world.updateTraffic = function (dt, busPos, busSpeed) {
    for (let i = 0; i < world.traffic.length; i++) {
      const t = world.traffic[i];
      if (t.base === undefined) t.base = t.speed;
      // عربية في نفس الحارة والأتوبيس جاي وراها بسرعة أعلى → تسرّع شوية وتوسّع الطريق
      let yielding = false;
      if (busPos && t.dir < 0) {
        const dx = Math.abs(t.mesh.position.x - busPos.x);
        const ahead = busPos.z - t.mesh.position.z;
        if (dx < 2.6 && ahead > 0 && ahead < 18 && (busSpeed || 0) > t.speed * 0.85) yielding = true;
      }
      if (yielding) t.speed = Math.min(25, t.speed + dt * 7);
      else t.speed += (t.base - t.speed) * Math.min(1, dt * 0.7);
      // مسافة أمان: متجيش في العربية اللي قدامها في نفس الحارة
      let leader = null, bestGap = 1e9;
      for (let j = 0; j < world.traffic.length; j++) {
        if (j === i) continue;
        const o = world.traffic[j];
        if (o.dir !== t.dir) continue;
        if (Math.abs(o.mesh.position.x - t.mesh.position.x) > 1.6) continue;
        const gap = (o.mesh.position.z - t.mesh.position.z) * t.dir;
        if (gap > 0 && gap < bestGap) { bestGap = gap; leader = o; }
      }
      if (leader && bestGap < 13) {
        const want = Math.max(0, leader.speed - Math.max(0, (7.5 - bestGap)) * 1.4);
        if (want < t.speed) t.speed = want;
      }
      // إشارة حمرا/صفرا قدام العربية → تقف عند الخط
      if (world.trafficLights && world.trafficLights.length) {
        for (let k = 0; k < world.trafficLights.length; k++) {
          const L = world.trafficLights[k];
          if (L.state === 'green') continue;
          const gap = t.dir < 0 ? (t.mesh.position.z - L.z) : (L.z - t.mesh.position.z);
          if (gap > -0.5 && gap < 9) { t.speed = Math.max(0, t.speed - dt * 14); if (t.speed < 0.4) t.speed = 0; }
        }
      }
      t.mesh.position.z += t.dir * t.speed * dt;
      if (t.dir < 0 && t.mesh.position.z < Z_BOT) t.mesh.position.z = Z_TOP;
      if (t.dir > 0 && t.mesh.position.z > Z_TOP) t.mesh.position.z = Z_BOT;
    }
  };
  world.setTrafficLimit = function (n) {
    const cap = Math.min(n, world.diffCars || 12);
    for (let i = 0; i < world.traffic.length; i++) world.traffic[i].mesh.visible = i < cap;
  };
  // صعوبة تدريجية: عربيات أكتر وأسرع مع مستويات اللاعب
  world.setDifficulty = function (level) {
    const lv = Math.max(1, level || 1);
    world.diffCars = Math.min(12, 8 + Math.floor((lv - 1) / 2));
    const sp = 1 + Math.min(0.35, (lv - 1) * 0.045);
    for (let i = 0; i < world.traffic.length; i++) {
      const t = world.traffic[i];
      t.base = (t.baseSpeed || 12) * sp;
      t.speed = t.base;
    }
    world.setTrafficLimit(world.trafficCap || 12);
  };
  world.nearestTraffic = function (pos) {
    let best = 999, bm = null;
    for (let i = 0; i < world.traffic.length; i++) {
      if (!world.traffic[i].mesh.visible) continue;
      const p = world.traffic[i].mesh.position;
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < best) { best = d; bm = world.traffic[i]; }
    }
    return { d: best, car: bm };
  };

  world.setStationNames = function (names) {
    if (!world.stations) return;
    world.stations.forEach(function (st, i) {
      st.name = names[i % names.length];
      const sign = st.group.children.find(function (c) { return c.isMesh && c.material && c.material.map && c.geometry.parameters && c.geometry.parameters.width > 2.5; });
      if (sign && typeof signTexture === 'function') {
        sign.material.map = signTexture(st.name, '#1c7a5e');
        sign.material.needsUpdate = true;
      }
    });
    // الركاب المستنيين كانوا رايحين مواقف المدينة القديمة — بنبدلهم بركاب وجهاتهم من مواقف المدينة الجديدة
    if (world.resetStationPax) world.resetStationPax();
  };

  return world;
}
