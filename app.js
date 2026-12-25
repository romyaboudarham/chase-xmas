import * as THREE from './vendor/three.module.js';

// SHA-256 of the lower-cased password. (Client-side gate: keeps casual visitors out, not a security boundary.)
const PASS_HASH = 'aca6fa0d297aec14c710379c25bdefcd0a633bac7ae243090afd59c63191cb6f';
const STORE_KEY = 'chase-xmas-unlocked';
const BASE = 'https://github.com/romyaboudarham/chase-xmas/releases/download/videos/';

const GIFTS = [
  { name: 'Dirty Money', file: 'dirty-money.mp4', box: 0xc1121f, ribbon: 0xffd166, tissue: 0xffe8a3 },
  { name: 'Seraphim',    file: 'seraphim.mp4',    box: 0x1b7f4c, ribbon: 0xf1f5f9, tissue: 0xcdeeff },
];

const $ = (id) => document.getElementById(id);

/* ---------------- password gate ---------------- */
async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function unlock() {
  $('gate').classList.add('hidden');
  $('hint').classList.remove('hidden');
  $('label0').classList.remove('hidden');
  $('label1').classList.remove('hidden');
  startScene();
}

$('gateForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const val = $('pw').value.trim().toLowerCase();
  if ((await sha256(val)) === PASS_HASH) {
    try { localStorage.setItem(STORE_KEY, PASS_HASH); } catch {}
    $('pw').blur();
    unlock();
  } else {
    $('err').textContent = 'Nope, try again 🎄';
    const f = $('gateForm');
    f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake');
    $('pw').select();
  }
});

let remembered = false;
try { remembered = localStorage.getItem(STORE_KEY) === PASS_HASH; } catch {}
if (remembered) unlock();

/* ---------------- falling snow (background) ---------------- */
(function snow() {
  const c = $('snow'), ctx = c.getContext('2d');
  let w, h, dpr, flakes = [];
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); addEventListener('resize', size);
  for (let i = 0; i < 70; i++) flakes.push({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.2, s: 12 + Math.random() * 28, p: Math.random() * 6 });
  let last = performance.now();
  (function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(255,255,255,.65)';
    for (const f of flakes) {
      f.y += (f.s * dt) / h; f.p += dt;
      if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
      ctx.beginPath();
      ctx.arc(f.x * w + Math.sin(f.p) * 10, f.y * h, f.r, 0, 7);
      ctx.fill();
    }
    requestAnimationFrame(tick);
  })(last);
})();

/* ---------------- confetti ---------------- */
const confetti = (function () {
  const c = $('confetti'), ctx = c.getContext('2d');
  let w, h, dpr, parts = [], emitUntil = 0, running = false;
  const COLORS = ['#e63946', '#ffd166', '#06d6a0', '#4cc9f0', '#f72585', '#ffffff', '#b5179e', '#ff9f1c'];
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    c.width = w * dpr; c.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  size(); addEventListener('resize', size);

  function spawn(n, burstX) {
    for (let i = 0; i < n; i++) {
      const fromBurst = burstX != null;
      parts.push({
        x: fromBurst ? burstX + (Math.random() - 0.5) * 60 : Math.random() * w,
        y: fromBurst ? h * 0.4 : -20 - Math.random() * 40,
        vx: fromBurst ? (Math.random() - 0.5) * 520 : (Math.random() - 0.5) * 60,
        vy: fromBurst ? -250 - Math.random() * 450 : 80 + Math.random() * 160,
        sw: Math.random() * 6.28, swS: 2 + Math.random() * 3,
        rot: Math.random() * 6.28, rotS: (Math.random() - 0.5) * 12,
        w: 7 + Math.random() * 7, h: 4 + Math.random() * 6,
        col: COLORS[(Math.random() * COLORS.length) | 0],
        circle: Math.random() < 0.2,
      });
    }
  }
  let last = 0;
  function tick(now) {
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (now < emitUntil) spawn(Math.ceil(dt * 110));
    ctx.clearRect(0, 0, w, h);
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += 520 * dt;                       // gravity
      p.vy = Math.min(p.vy, 260);             // terminal velocity (flutter down)
      p.vx *= 1 - 1.6 * dt;                   // air drag
      p.sw += p.swS * dt; p.rot += p.rotS * dt;
      p.x += (p.vx + Math.sin(p.sw) * 40) * dt;
      p.y += p.vy * dt;
      if (p.y > h + 30) { parts.splice(i, 1); continue; }
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.scale(1, Math.cos(p.sw * 1.7));     // fake 3D flip
      ctx.fillStyle = p.col;
      if (p.circle) { ctx.beginPath(); ctx.arc(0, 0, p.w / 3, 0, 7); ctx.fill(); }
      else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }
    if (parts.length || now < emitUntil) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, w, h); }
  }
  return {
    fire(burstX) {
      spawn(90, burstX);
      emitUntil = performance.now() + 3200;
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); }
    },
  };
})();

/* ---------------- toast + download ---------------- */
let toastTimer;
function toast(msg) {
  const t = $('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('on'), 4500);
}

function startDownload(gift) {
  const a = document.createElement('a');
  a.href = BASE + gift.file;
  a.download = gift.file;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast(`Downloading ${gift.name}… 🎬`);
}

/* ---------------- 3D scene ---------------- */
function startScene() {
  const canvas = $('scene');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  camera.position.set(0, 4, 20);
  camera.lookAt(0, 0, 0);

  scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x331a14, 1.15));
  const key = new THREE.DirectionalLight(0xfff1d6, 2.2);
  key.position.set(4, 9, 7);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x88b8ff, 1.0);
  rim.position.set(-6, 3, -5);
  scene.add(rim);

  // blob shadow texture
  const sc = document.createElement('canvas'); sc.width = sc.height = 128;
  const sx = sc.getContext('2d');
  const g = sx.createRadialGradient(64, 64, 4, 64, 64, 62);
  g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  sx.fillStyle = g; sx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(sc);

  const W = 2, H = 1.5, D = 2, T = 0.09, LID_H = 0.45;
  const presents = GIFTS.map((gift, index) => buildPresent(gift, index));
  presents.forEach((p) => scene.add(p.root));

  function buildPresent(gift, index) {
    const root = new THREE.Group();   // positioned/scaled by layout
    const spin = new THREE.Group();   // idle rotation + bob
    root.add(spin);

    const boxMat = new THREE.MeshStandardMaterial({ color: gift.box, roughness: 0.45, metalness: 0.05 });
    const ribMat = new THREE.MeshStandardMaterial({ color: gift.ribbon, roughness: 0.3, metalness: 0.25, transparent: true });

    // body: floor + 4 walls, open top
    const body = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), boxMat);
    floor.position.y = -H / 2 + T / 2;
    const wallF = new THREE.Mesh(new THREE.BoxGeometry(W, H, T), boxMat); wallF.position.z = D / 2 - T / 2;
    const wallB = wallF.clone(); wallB.position.z = -(D / 2 - T / 2);
    const wallL = new THREE.Mesh(new THREE.BoxGeometry(T, H, D), boxMat); wallL.position.x = -(W / 2 - T / 2);
    const wallR = wallL.clone(); wallR.position.x = W / 2 - T / 2;
    body.add(floor, wallF, wallB, wallL, wallR);
    // slightly darker inner liner so the inside reads as a cavity
    const liner = new THREE.Mesh(
      new THREE.BoxGeometry(W - 2 * T - 0.02, H - T, D - 2 * T - 0.02),
      new THREE.MeshStandardMaterial({ color: new THREE.Color(gift.box).multiplyScalar(0.4), side: THREE.BackSide, roughness: 1 }),
    );
    liner.position.y = T / 2;
    body.add(liner);
    spin.add(body);

    // glowing contents (hidden until open)
    const glowMat = new THREE.MeshBasicMaterial({ color: gift.tissue, transparent: true, opacity: 0 });
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.35, D - 0.35), glowMat);
    glow.rotation.x = -Math.PI / 2; glow.position.y = H / 2 - 0.28;
    spin.add(glow);
    const glowLight = new THREE.PointLight(gift.tissue, 0, 8, 1.6);
    glowLight.position.set(0, H / 2 + 0.2, 0);
    spin.add(glowLight);

    // ribbons wrapped round the body (fall away on open)
    const ribbons = new THREE.Group();
    const bodyRibMat = ribMat.clone();   // own material so it can fade without fading the lid's ribbon
    const rA = new THREE.Mesh(new THREE.BoxGeometry(0.3, H + 0.02, D + 0.03), bodyRibMat);
    const rB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.03, H + 0.02, 0.3), bodyRibMat);
    ribbons.add(rA, rB);
    spin.add(ribbons);

    // lid with ribbon cross + bow
    const lid = new THREE.Group();
    const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.2, LID_H, D + 0.2), boxMat);
    const lA = new THREE.Mesh(new THREE.BoxGeometry(0.3, LID_H + 0.02, D + 0.23), ribMat);
    const lB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.23, LID_H + 0.02, 0.3), ribMat);
    lid.add(lidMesh, lA, lB);
    const bow = new THREE.Group();
    for (const s of [-1, 1]) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.085, 12, 28), ribMat);
      loop.scale.set(1, 1.35, 0.8);
      loop.position.set(s * 0.33, 0.28, 0);
      loop.rotation.set(0.5, 0, s * -0.9);
      bow.add(loop);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.7), ribMat);
      tail.position.set(s * 0.3, 0.02, 0.4); tail.rotation.set(0.1, s * 0.5, 0);
      bow.add(tail);
    }
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), ribMat);
    knot.position.y = 0.2; bow.add(knot);
    bow.position.y = LID_H / 2;
    lid.add(bow);
    const lidRest = new THREE.Vector3(0, H / 2 + LID_H / 2 - 0.02, 0);
    lid.position.copy(lidRest);
    spin.add(lid);

    // sparkles rising from open box
    const N = 40, pos = new Float32Array(N * 3), seeds = [];
    for (let i = 0; i < N; i++) seeds.push({ x: (Math.random() - 0.5) * (W - 0.5), z: (Math.random() - 0.5) * (D - 0.5), o: Math.random(), sp: 0.3 + Math.random() * 0.5 });
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sparkMat = new THREE.PointsMaterial({ color: 0xfff3b0, size: 0.12, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.frustumCulled = false;
    spin.add(sparks);

    // ground shadow
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = -H / 2 - 0.3;
    root.add(shadow);

    // generous invisible tap target
    const hit = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshBasicMaterial({ visible: false }));
    hit.userData.index = index;
    spin.add(hit);

    return { root, spin, gift, index, lid, lidRest, ribbons, bodyRibMat, glowMat, glowLight, sparks, sparkMat, seeds, hit, open: 0, opening: false, phase: index * 1.7 };
  }

  /* layout: stacked on portrait phones, side by side on landscape */
  let portrait = true, scale = 1, visH = 1, visW = 1;
  function layout() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    portrait = w / h < 1;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const dist = camera.position.length();
    visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    visW = visH * camera.aspect;
    if (portrait) {
      scale = Math.min((visW * 0.62) / 2.6, (visH * 0.3) / 2.6);
      presents[0].root.position.set(0, visH * 0.21, 0);
      presents[1].root.position.set(0, -visH * 0.25, 0);
    } else {
      scale = Math.min((visW * 0.28) / 2.6, (visH * 0.5) / 2.6);
      presents[0].root.position.set(-visW * 0.22, 0.2, 0);
      presents[1].root.position.set(visW * 0.22, 0.2, 0);
    }
    presents.forEach((p) => p.root.scale.setScalar(scale));
    updateLabels();
  }

  const v3 = new THREE.Vector3();
  function updateLabels() {
    presents.forEach((p) => {
      v3.copy(p.root.position); v3.y -= 1.55 * scale; v3.z += 0.5;
      v3.project(camera);
      const el = $('label' + p.index);
      el.style.left = (v3.x * 0.5 + 0.5) * innerWidth + 'px';
      el.style.top = (-v3.y * 0.5 + 0.5) * innerHeight + 'px';
    });
  }
  addEventListener('resize', layout);
  addEventListener('orientationchange', () => setTimeout(layout, 150));
  layout();

  /* interaction */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointerdown', (e) => {
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(presents.map((p) => p.hit), false);
    if (!hits.length) return;
    const p = presents[hits[0].object.userData.index];
    $('hint').style.opacity = 0;
    if (!p.opening) { p.opening = true; p.openStart = performance.now(); }
    confetti.fire(e.clientX);
    startDownload(p.gift);
  });

  /* animation */
  const clock = new THREE.Clock();
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const lidEnd = new THREE.Vector3(0, -H / 2 + 1.0, -(D / 2 + 0.62));   // propped against the back wall

  function frame() {
    const t = clock.getElapsedTime();
    presents.forEach((p) => {
      if (p.opening && p.open < 1) p.open = Math.min(1, (performance.now() - p.openStart) / 1500);
      const k = ease(p.open);

      // idle motion: gentle sway + bob; shake when about to open
      const idle = Math.sin(t * 0.9 + p.phase);
      p.spin.rotation.y = idle * 0.35 + (p.open > 0 ? 0.25 : 0);
      p.spin.position.y = Math.sin(t * 1.6 + p.phase) * 0.08 * (1 - 0.5 * k);
      if (p.opening && p.open < 0.25) p.spin.rotation.z = Math.sin(t * 60) * 0.05;
      else p.spin.rotation.z = 0;

      // ribbons slip off and fade (0 -> 0.5), lid pops up and tumbles away (0.15 -> 1)
      const rk = ease(Math.min(1, p.open / 0.5));
      p.ribbons.position.y = -rk * 0.35;
      p.ribbons.scale.set(1 + rk * 0.3, 1, 1 + rk * 0.3);
      p.bodyRibMat.opacity = 1 - rk;
      p.ribbons.visible = rk < 0.98;

      const lk = ease(Math.max(0, (p.open - 0.15) / 0.85));
      const arc = Math.sin(lk * Math.PI) * 1.6;
      p.lid.position.set(
        p.lidRest.x + (lidEnd.x - p.lidRest.x) * lk,
        p.lidRest.y + (lidEnd.y - p.lidRest.y) * lk + arc,
        p.lidRest.z + (lidEnd.z - p.lidRest.z) * lk,
      );
      p.lid.rotation.set(-lk * 1.25, 0, Math.sin(lk * Math.PI) * 0.3);

      // glow + sparkles once open
      const gk = ease(Math.max(0, (p.open - 0.3) / 0.7));
      p.glowMat.opacity = gk;
      p.glowLight.intensity = gk * 6;
      p.sparkMat.opacity = gk;
      if (gk > 0) {
        const arr = p.sparks.geometry.attributes.position.array;
        p.seeds.forEach((s, i) => {
          const u = (t * s.sp + s.o) % 1;
          arr[i * 3] = s.x + Math.sin(t * 2 + i) * 0.1;
          arr[i * 3 + 1] = H / 2 - 0.2 + u * 2.4;
          arr[i * 3 + 2] = s.z;
        });
        p.sparks.geometry.attributes.position.needsUpdate = true;
      }
    });
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
}
