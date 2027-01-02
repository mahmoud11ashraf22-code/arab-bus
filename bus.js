// bus.js — الميكروباص 3D + فيزياء
import * as THREE from 'three';

function plateTexture(text) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f4ef'; g.fillRect(0, 0, 256, 96);
  g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.strokeRect(4, 4, 248, 88);
  g.fillStyle = '#123a4a';
  g.font = 'bold 40px Cairo, Tahoma, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 128, 52);
  return new THREE.CanvasTexture(c);
}

export function createBus(scene) {
  const bus = {};
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  scene.add(root);

  const white = new THREE.MeshStandardMaterial({ color: '#f6f6f2', roughness: 0.45, metalness: 0.1 });
  const teal = new THREE.MeshStandardMaterial({ color: '#1f9d8b', roughness: 0.4, metalness: 0.2 });
  const glass = new THREE.MeshStandardMaterial({ color: '#213642', roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.92 });
  const dark = new THREE.MeshStandardMaterial({ color: '#20262b', roughness: 0.8 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#c9d2d6', roughness: 0.3, metalness: 0.7 });
  const red = new THREE.MeshStandardMaterial({ color: '#e03b2f', emissive: '#5a0d07', roughness: 0.5 });
  const amber = new THREE.MeshStandardMaterial({ color: '#ffcc55', emissive: '#6b4a05', roughness: 0.5 });

  const L = 5.1, W = 1.96, H = 1.42;

  const lower = new THREE.Mesh(new THREE.BoxGeometry(W * 0.96, H * 0.55, L), white);
  lower.position.y = 0.95;
  body.add(lower);

  const upper = new THREE.Mesh(new THREE.BoxGeometry(W * 0.97, H * 0.62, L * 0.92), white);
  upper.position.y = 1.72;
  body.add(upper);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.12, L * 0.9), white);
  roof.position.y = 2.13;
  body.add(roof);

  [-1, 1].forEach(function (s) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.26, L * 0.98), teal);
    stripe.position.set(s * (W / 2 + 0.01), 1.02, 0);
    body.add(stripe);
  });
  const backStripe = new THREE.Mesh(new THREE.BoxGeometry(W * 0.99, 0.26, 0.04), teal);
  backStripe.position.set(0, 1.02, L / 2);
  body.add(backStripe);

  const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.84, 0.62, 0.05), glass);
  rearGlass.position.set(0, 1.74, L / 2 - 0.02);
  body.add(rearGlass);

  [-1, 1].forEach(function (s) {
    const sg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, L * 0.72), glass);
    sg.position.set(s * (W / 2 - 0.02), 1.75, -0.1);
    body.add(sg);
  });

  const frontGlassMat = new THREE.MeshStandardMaterial({ color: '#2a4352', roughness: 0.1, metalness: 0.4, transparent: true, opacity: 0.34 });
  const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.66, 0.06), frontGlassMat);
  frontGlass.position.set(0, 1.78, -L / 2 + 0.02);
  body.add(frontGlass);

  [-1, 1].forEach(function (s) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.08), amber);
    hl.position.set(s * (W * 0.32), 1.06, -L / 2 - 0.02);
    body.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.08), red);
    tl.position.set(s * (W * 0.36), 1.16, L / 2 + 0.02);
    body.add(tl);
  });

  const fb = new THREE.Mesh(new THREE.BoxGeometry(W * 1.02, 0.18, 0.2), chrome);
  fb.position.set(0, 0.72, -L / 2 - 0.06); body.add(fb);
  const rb = new THREE.Mesh(new THREE.BoxGeometry(W * 1.02, 0.18, 0.2), chrome);
  rb.position.set(0, 0.72, L / 2 + 0.06); body.add(rb);

  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.23), new THREE.MeshBasicMaterial({ map: plateTexture('أتوبيس العرب') }));
  plate.position.set(0, 0.9, L / 2 + 0.09);
  body.add(plate);

  [-1, 1].forEach(function (s) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.04), dark);
    arm.position.set(s * (W / 2 + 0.14), 1.72, -L / 2 + 0.25);
    body.add(arm);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.14), dark);
    mir.position.set(s * (W / 2 + 0.28), 1.68, -L / 2 + 0.25);
    body.add(mir);
  });

  const grille = new THREE.Mesh(new THREE.BoxGeometry(W * 0.6, 0.16, 0.05), dark);
  grille.position.set(0, 0.88, -L / 2 - 0.01);
  body.add(grille);

  const wheels = [];
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#c9cfd3', roughness: 0.35, metalness: 0.7 });
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (p) {
    const wg = new THREE.Group();
    const tyre = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 14), tyreMat);
    tyre.rotation.z = Math.PI / 2;
    wg.add(tyre);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 10), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(rim);
    wg.position.set(p[0] * (W / 2 + 0.02), 0.44, p[1] * (L / 2 - 1.15));
    body.add(wg);
    wheels.push(wg);
  });

  const dashMat = new THREE.MeshStandardMaterial({ color: '#2c3742', roughness: 0.85 });
  const dash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.14, 0.5), dashMat);
  dash.position.set(0, 1.16, -L / 2 + 0.5);
  body.add(dash);
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.04, 0.52), new THREE.MeshStandardMaterial({ color: '#3d4a55', roughness: 0.7 }));
  dashTop.position.set(0, 1.24, -L / 2 + 0.5);
  body.add(dashTop);
  const cDash = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.3, 0.26), dashMat);
  cDash.position.set(0, 1.34, -L / 2 + 0.14);
  body.add(cDash);
  const cDashTop = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.04, 0.28), new THREE.MeshStandardMaterial({ color: '#46535e', roughness: 0.6 }));
  cDashTop.position.set(0, 1.49, -L / 2 + 0.14);
  body.add(cDashTop);
  const steerWheel = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.04, 8, 18), dark);
  steerWheel.position.set(-0.45, 1.44, -L / 2 + 0.3);
  steerWheel.rotation.x = -1.15;
  body.add(steerWheel);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.14), dark);
  seat.position.set(-0.42, 1.2, -L / 2 + 1.35);
  body.add(seat);


  // تفاصيل خلفية
  const doorLine = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.9, 0.03), dark);
  doorLine.position.set(0.34, 1.0, L / 2 + 0.03);
  body.add(doorLine);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.12, 0.06), dark);
  rearBumper.position.set(0, 0.62, L / 2 + 0.08);
  body.add(rearBumper);
  // حمالة السطح
  for (let i = -1; i <= 1; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(W * 0.9, 0.05, 0.06), chrome);
    bar.position.set(0, 2.21, i * 1.4);
    body.add(bar);
  }
  const rackSide1 = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, L * 0.7), chrome);
  rackSide1.position.set(-W * 0.44, 2.21, 0); body.add(rackSide1);
  const rackSide2 = rackSide1.clone();
  rackSide2.position.x = W * 0.44; body.add(rackSide2);

  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.5, L * 1.15),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.28 }));
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  bus.root = root;
  bus.body = body;
  bus.wheels = wheels;
  bus.steerWheel = steerWheel;
  bus.pos = new THREE.Vector3(0, 0, 20);
  bus.yaw = 0;
  bus.speed = 0;
  bus.steer = 0;
  bus.maxSpeed = 27;
  bus.accel = 4.1;
  bus.brakePower = 8.5;
  bus.roll = 0;
  bus.pitch = 0;
  bus.wheelSpin = 0;

  bus.reset = function (z) {
    bus.pos.set(3.4, 0, z === undefined ? 20 : z);
    bus.yaw = 0; bus.speed = 0; bus.steer = 0; bus.roll = 0; bus.pitch = 0;
    bus.sync();
  };

  bus.sync = function () {
    root.position.copy(bus.pos);
    root.rotation.y = bus.yaw;
    body.rotation.z = bus.roll;
    body.rotation.x = bus.pitch;
  };

  bus.update = function (dt, input) {
    const throttle = input.throttle || 0;
    const brake = input.brake || 0;
    const steerIn = input.steer || 0;

    const targetSteer = steerIn * 0.5;
    bus.steer += (targetSteer - bus.steer) * Math.min(1, dt * 6);
    if (Math.abs(bus.speed) > 0.2) {
      const yawRate = (bus.speed / 3.1) * Math.tan(bus.steer) * (1 - 0.22 * Math.min(1, Math.abs(bus.speed) / bus.maxSpeed));
      bus.yaw -= yawRate * dt;
    }

    if (throttle > 0) {
      const power = bus.accel * (1 - Math.min(1, Math.abs(bus.speed) / bus.maxSpeed));
      bus.speed += power * throttle * dt;
    }
    if (brake > 0) {
      if (bus.speed > 0.06) {
        bus.speed -= bus.brakePower * brake * dt;
        if (bus.speed < 0) bus.speed = 0;
      } else if (throttle === 0) {
        bus.speed -= bus.accel * 0.40 * brake * dt;   // رجوع للخلف
      }
    }
    const fr = 0.55 * Math.abs(bus.speed) * 0.06 + 0.30;
    bus.speed -= Math.sign(bus.speed) * fr * dt;
    if (Math.abs(bus.speed) < 0.03 && throttle === 0 && brake === 0) bus.speed = 0;
    if (bus.speed > bus.maxSpeed) bus.speed = bus.maxSpeed;
    if (bus.speed < -3.6) bus.speed = -3.6;

    bus.pos.x += Math.sin(bus.yaw) * -bus.speed * dt;
    bus.pos.z += Math.cos(bus.yaw) * -bus.speed * dt;

    const limit = 7.4;
    const vx = Math.sin(bus.yaw) * -bus.speed;
    if (bus.pos.x > limit) { bus.pos.x = limit; if (vx > 0.3) bus.speed *= 0.9; }
    if (bus.pos.x < -limit) { bus.pos.x = -limit; if (vx < -0.3) bus.speed *= 0.9; }
    if (bus.pos.z > 55) { bus.pos.z = 55; bus.speed = 0; }
    if (bus.pos.z < -540) { bus.pos.z = 44; bus.loop = (bus.loop || 0) + 1; }

    const targetRoll = -bus.steer * Math.min(1, bus.speed / 12) * 0.12;
    bus.roll += (targetRoll - bus.roll) * Math.min(1, dt * 5);
    const targetPitch = (throttle > 0 ? -0.02 : (brake > 0 ? 0.035 : 0)) * Math.min(1, bus.speed / 8);
    bus.pitch += (targetPitch - bus.pitch) * Math.min(1, dt * 4);

    bus.wheelSpin += (bus.speed / 0.42) * dt;
    for (let i = 0; i < wheels.length; i++) {
      wheels[i].rotation.x = bus.wheelSpin;
      if (i < 2) wheels[i].rotation.y = bus.steer;
    }
    steerWheel.rotation.z = -bus.steer * 2.2;

    bus.sync();
  };

  bus.setLook = function (o) {
    const sx = (o.wid || 1.96) / 1.96, sz = (o.len || 5.1) / 5.1;
    body.scale.set(sx, 1, sz);
    for (let i = 0; i < wheels.length; i++) wheels[i].scale.set(1 / sx, 1, 1 / sz);
    if (o.color) white.color.set(o.color);
  };
  // صندوق الشحنة على السطح لما تكون شايل عقد
  // على ضهر الأتوبيس (مش على السطح) عشان يبان من كاميرا اللعب
  const cargo = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.72, 0.5),
    new THREE.MeshStandardMaterial({ color: '#b98a4b', roughness: 0.85 }));
  cargo.position.set(0, 1.35, L / 2 + 0.22);
  cargo.visible = false;
  body.add(cargo);
  const cargoStrap = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.1),
    new THREE.MeshStandardMaterial({ color: '#5b3f22', roughness: 0.9 }));
  cargoStrap.position.set(0, 1.72, L / 2 + 0.22);
  cargoStrap.visible = false;
  body.add(cargoStrap);
  bus.setCargo = function (on) { cargo.visible = !!on; cargoStrap.visible = !!on; };

  bus.speedKmh = function () { return Math.abs(bus.speed) * 3.6; };
  bus.forward = function () { return new THREE.Vector3(-Math.sin(bus.yaw), 0, -Math.cos(bus.yaw)); };

  bus.reset(20);
  return bus;
}
