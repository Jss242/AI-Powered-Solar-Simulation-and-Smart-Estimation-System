// ============================================================
//  simulation3d.js  –  God-Level Solar Tracking Simulation
// ============================================================

import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.152/build/three.module.js';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.152/examples/jsm/controls/OrbitControls.js';

// ─── State ───────────────────────────────────────────────────
let scene, camera, renderer, controls;
let sunMesh, sunGlow, sunLight, skyLight, ambientLight;
let fixedPanel, fixedStand, aiPanel, aiStand;
let skyDome, groundMesh;
let arcLine;

let animId          = null;
let animRunning     = false;
let simAngle        = 0;          // radians, 0 = sunrise (east), π = sunset (west)
let simulationSpeed = 1;
let fixedAngleDeg   = 30;         // degrees from horizontal – user input

const SIM_REPORTS_KEY = 'simReports';

// ─── Helpers ─────────────────────────────────────────────────
function deg(d) { return THREE.MathUtils.degToRad(d); }
function safeParse(v) { try { return JSON.parse(v); } catch { return null; } }

function getCurrentUserEmail() {
  const u = safeParse(localStorage.getItem('solar_current_user') || '{}');
  return (u && u.email) ? u.email : '';
}

// ─── Speed button (called from HTML onclick) ──────────────────
function setSpeed(speed, btn) {
  simulationSpeed = speed;
  document.querySelectorAll('.spd-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
}

// ─── Sun arc math ─────────────────────────────────────────────
//  Sun travels a semicircular arc: east → zenith → west
//  angle 0 = just below east horizon, π = just below west horizon
const SUN_RADIUS = 14;   // arc radius
const SUN_HEIGHT_BIAS = 2.5; // raise arc above flat ground

function sunPosition(t) {
  // t ∈ [0, π]  →  east to west arc
  return new THREE.Vector3(
    -Math.cos(t) * SUN_RADIUS,          // X: negative=east, positive=west
     Math.sin(t) * SUN_RADIUS * 0.75 + SUN_HEIGHT_BIAS, // Y: height
     0
  );
}

// ─── Sky colour lerp based on sun elevation ───────────────────
const SKY_NIGHT   = new THREE.Color(0x050b1a);
const SKY_DAWN    = new THREE.Color(0xe07030);
const SKY_DAY     = new THREE.Color(0x4fa8d8);
const GROUND_DAY  = new THREE.Color(0x3a7d44);
const GROUND_NIGHT= new THREE.Color(0x1a3320);

function skyColor(t) {
  const elev = Math.sin(t);  // 0 at horizon, 1 at zenith
  if (elev < 0.08) {
    const f = Math.max(0, elev / 0.08);
    return new THREE.Color().lerpColors(SKY_NIGHT, SKY_DAWN, f);
  }
  const f = Math.min(1, (elev - 0.08) / 0.4);
  return new THREE.Color().lerpColors(SKY_DAWN, SKY_DAY, f);
}

function groundColor(t) {
  const f = Math.min(1, Math.max(0, Math.sin(t)));
  return new THREE.Color().lerpColors(GROUND_NIGHT, GROUND_DAY, f);
}

// ─── Build arc guide line ─────────────────────────────────────
function buildArcLine() {
  const pts = [];
  for (let i = 0; i <= 64; i++) {
    pts.push(sunPosition(i / 64 * Math.PI));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({ color: 0xffd700, transparent: true, opacity: 0.25 });
  return new THREE.Line(geo, mat);
}

// ─── Panel builder ────────────────────────────────────────────
function buildPanel(color) {
  const group = new THREE.Group();

  // Stand post
  const postGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x888888, roughness: 0.8 });
  const post = new THREE.Mesh(postGeo, postMat);
  post.position.y = 1.1;
  post.castShadow = true;
  group.add(post);

  // Base foot
  const baseGeo = new THREE.CylinderGeometry(0.3, 0.35, 0.1, 12);
  const base = new THREE.Mesh(baseGeo, postMat);
  base.position.y = 0.05;
  base.castShadow = true;
  group.add(base);

  // Panel frame
  const pivotGroup = new THREE.Group();
  pivotGroup.position.y = 2.2;

  const frameGeo = new THREE.BoxGeometry(2.8, 0.08, 1.6);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x555566, roughness: 0.6, metalness: 0.4 });
  const frame = new THREE.Mesh(frameGeo, frameMat);
  frame.castShadow = true;
  pivotGroup.add(frame);

  // Panel surface
  const panelGeo = new THREE.BoxGeometry(2.6, 0.06, 1.45);
  const panelMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.2,
    metalness: 0.6,
    envMapIntensity: 1.0
  });
  const panel = new THREE.Mesh(panelGeo, panelMat);
  panel.position.y = 0.06;
  panel.castShadow = true;
  panel.receiveShadow = true;
  pivotGroup.add(panel);

  // Cell lines (cosmetic grid on panel surface)
  const lineMat = new THREE.LineBasicMaterial({ color: 0x003366, transparent: true, opacity: 0.5 });
  for (let i = -1; i <= 1; i++) {
    const hPts = [new THREE.Vector3(-1.3, 0.1, i * 0.48), new THREE.Vector3(1.3, 0.1, i * 0.48)];
    pivotGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hPts), lineMat));
  }
  for (let i = -3; i <= 3; i++) {
    const vPts = [new THREE.Vector3(i * 0.43, 0.1, -0.72), new THREE.Vector3(i * 0.43, 0.1, 0.72)];
    pivotGroup.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(vPts), lineMat));
  }

  group.add(pivotGroup);
  group._pivot = pivotGroup;   // expose for rotation
  return group;
}

// ─── Label sprite ─────────────────────────────────────────────
function makeLabel(text, color) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = color;
  ctx.font = 'bold 28px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3, 0.75, 1);
  return sprite;
}

// ─── Init 3D scene ────────────────────────────────────────────
function init3D(containerId = 'threeContainer') {
  const container = document.getElementById(containerId);
  if (!container) throw new Error('Simulation container not found.');
  const W = container.clientWidth || 640;
  const H = container.clientHeight || 360;

  // Scene
  scene = new THREE.Scene();

  // Camera
  camera = new THREE.PerspectiveCamera(55, W / H, 0.1, 500);
  camera.position.set(0, 8, 20);
  camera.lookAt(0, 2, 0);

  // Renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true });
  } catch (err) {
    throw new Error('WebGL initialization failed: ' + err.message);
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(W, H);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  // Resize
  window.addEventListener('resize', () => {
    if (!renderer) return;
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 360;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  });

  // Controls
  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minPolarAngle = 0.1;
  controls.maxPolarAngle = Math.PI / 2 - 0.05;
  controls.minDistance = 8;
  controls.maxDistance = 60;
  controls.target.set(0, 2, 0);

  // Lights
  ambientLight = new THREE.AmbientLight(0xffffff, 0.3);
  scene.add(ambientLight);

  skyLight = new THREE.HemisphereLight(0xadd8f0, 0x2e5a28, 0.6);
  scene.add(skyLight);

  sunLight = new THREE.DirectionalLight(0xfff3cc, 2.5);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 0.5;
  sunLight.shadow.camera.far = 60;
  sunLight.shadow.camera.left = -15;
  sunLight.shadow.camera.right = 15;
  sunLight.shadow.camera.top = 15;
  sunLight.shadow.camera.bottom = -15;
  sunLight.shadow.bias = -0.001;
  scene.add(sunLight);

  // Sky dome
  skyDome = new THREE.Mesh(
    new THREE.SphereGeometry(80, 24, 12),
    new THREE.MeshBasicMaterial({ color: SKY_DAY, side: THREE.BackSide })
  );
  scene.add(skyDome);

  // Ground
  groundMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80, 1, 1),
    new THREE.MeshStandardMaterial({ color: GROUND_DAY, roughness: 0.9 })
  );
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Ground grid
  const grid = new THREE.GridHelper(40, 20, 0x1a4a22, 0x1a4a22);
  grid.material.opacity = 0.15;
  grid.material.transparent = true;
  scene.add(grid);

  // Sun sphere
  sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.7, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffdd00 })
  );
  scene.add(sunMesh);

  // Sun glow (sprite)
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128; glowCanvas.height = 128;
  const gc = glowCanvas.getContext('2d');
  const grd = gc.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0,   'rgba(255,240,100,0.9)');
  grd.addColorStop(0.3, 'rgba(255,180,50,0.5)');
  grd.addColorStop(1,   'rgba(255,100,0,0)');
  gc.fillStyle = grd;
  gc.fillRect(0, 0, 128, 128);
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  sunGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
  sunGlow.scale.set(5, 5, 1);
  scene.add(sunGlow);

  // Arc guide
  arcLine = buildArcLine();
  scene.add(arcLine);

  // Fixed panel (blue)
  fixedPanel = buildPanel(0x2255cc);
  fixedPanel.position.set(-5, 0, 0);
  scene.add(fixedPanel);

  const fixedLabel = makeLabel('Fixed Panel', '#4488ff');
  fixedLabel.position.set(-5, 5.2, 0);
  scene.add(fixedLabel);

  // AI panel (gold)
  aiPanel = buildPanel(0xf5c400);
  aiPanel.position.set(5, 0, 0);
  scene.add(aiPanel);

  const aiLabel = makeLabel('AI Tracker', '#f5c400');
  aiLabel.position.set(5, 5.2, 0);
  scene.add(aiLabel);

  // Reflection particles (floating dust)
  buildDust();
}

// ─── Dust particles ───────────────────────────────────────────
let dustParticles;
function buildDust() {
  const count = 200;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3]     = (Math.random() - 0.5) * 30;
    pos[i * 3 + 1] = Math.random() * 8 + 0.5;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 20;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffaa, size: 0.06, transparent: true, opacity: 0.4 });
  dustParticles = new THREE.Points(geo, mat);
  scene.add(dustParticles);
}

// ─── Animation loop ───────────────────────────────────────────
function animate() {
  if (!animRunning) return;
  animId = requestAnimationFrame(animate);

  simAngle = (simAngle + 0.005 * simulationSpeed) % Math.PI;

  const sunPos = sunPosition(simAngle);
  sunMesh.position.copy(sunPos);
  sunGlow.position.copy(sunPos);
  sunLight.position.copy(sunPos);
  sunLight.target.position.set(0, 0, 0);
  sunLight.target.updateMatrixWorld();

  // Sun elevation drives everything
  const elev = Math.sin(simAngle);
  const isDaytime = elev > 0;

  sunLight.intensity  = isDaytime ? Math.min(3.5, 1.5 + elev * 2.5) : 0;
  ambientLight.intensity = 0.15 + elev * 0.3;
  skyDome.material.color.copy(skyColor(simAngle));
  groundMesh.material.color.copy(groundColor(simAngle));
  sunGlow.material.opacity = isDaytime ? Math.min(0.85, elev * 1.5) : 0;

  // Sunlight colour shifts: orange at dawn/dusk, white at noon
  const noon = Math.sin(simAngle);
  const r = 1.0;
  const g = 0.85 + noon * 0.15;
  const b = 0.6  + noon * 0.4;
  sunLight.color.setRGB(r, g, b);

  // Fixed panel – stays at user-set angle from horizontal
  fixedPanel._pivot.rotation.z = deg(fixedAngleDeg);

  // AI panel – tracks sun perfectly (lookAt in pivot-local space)
  const aiWorldPos = new THREE.Vector3();
  aiPanel.getWorldPosition(aiWorldPos);
  const pivotWorldPos = new THREE.Vector3();
  aiPanel._pivot.getWorldPosition(pivotWorldPos);

  // compute angle from pivot to sun
  const toSun = sunPos.clone().sub(pivotWorldPos);
  const angleToSun = Math.atan2(toSun.y, toSun.x) - Math.PI / 2;
  aiPanel._pivot.rotation.z = THREE.MathUtils.lerp(
    aiPanel._pivot.rotation.z,
    angleToSun,
    0.06 * simulationSpeed
  );

  // Dust drift
  if (dustParticles) dustParticles.rotation.y += 0.0003 * simulationSpeed;

  controls.update();
  renderer.render(scene, camera);
}

// ─── Logic: compute simulation report ────────────────────────
function buildReport(angleVal, temp, loss, sunVal) {
  const date = new Date().toLocaleString('en-IN', { hour12: false });

  // Temperature coefficient: panels lose ~0.4% per °C above 25°C
  const tempPenalty = Math.max(0, (temp - 25)) * 0.4;

  // Fixed panel efficiency: cosine of angle error from optimal (~30°)
  const optimalAngle = 25;
  const angleCosLoss = (1 - Math.cos(deg(Math.abs(angleVal - optimalAngle)))) * 100 * 0.6;
  const fixedEff = Math.max(5, Math.min(90, 88 - angleCosLoss - loss * 0.5 - tempPenalty));

  // AI tracker always faces sun → minimal angle loss (tracking error ≈ 1–2°)
  const trackingError = 1.5;
  const aiAngleLoss   = (1 - Math.cos(deg(trackingError))) * 100 * 0.6;
  const aiEff         = Math.max(fixedEff, Math.min(96, 88 - aiAngleLoss - loss * 0.5 - tempPenalty));

  const irradiance    = sunVal / 1000;  // normalise to kW/m²
  const systemKW      = 1.0;
  const peakHours     = 5.5;

  const fixedPow  = +(systemKW * irradiance * (fixedEff / 100) * 1000).toFixed(1);
  const aiPow     = +(systemKW * irradiance * (aiEff   / 100) * 1000).toFixed(1);
  const fixedE    = +(fixedPow * peakHours / 1000).toFixed(3);
  const aiE       = +(aiPow   * peakHours / 1000).toFixed(3);
  const gain      = fixedE > 0 ? +(((aiE - fixedE) / fixedE) * 100).toFixed(1) : 0;
  const co2Saved  = +((aiE - fixedE) * 0.82).toFixed(3); // kg CO₂ per kWh factor

  return { date, angle: angleVal, temp, loss, sunlight: sunVal,
           fixedEff: fixedEff.toFixed(1), aiEff: aiEff.toFixed(1),
           fixedPow, aiPow, fixedE, aiE, gain, co2Saved };
}

function fmt(n, d = 2) {
  return Number(n).toLocaleString('en-IN', {
    minimumFractionDigits: d, maximumFractionDigits: d
  });
}

// ─── Save to localStorage ─────────────────────────────────────
function saveLocal(report) {
  const list = safeParse(localStorage.getItem(SIM_REPORTS_KEY)) || [];
  list.unshift(report);
  localStorage.setItem(SIM_REPORTS_KEY, JSON.stringify(list.slice(0, 50)));
}

// ─── Save to backend ──────────────────────────────────────────
async function saveToServer(report) {
  try {
    const res = await fetch('/api/save-simulation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email:        getCurrentUserEmail(),
        angle:        +report.angle,
        temperature:  +report.temp,
        loss:         +report.loss,
        sunlight:     +report.sunlight,
        fixed_eff:    +report.fixedEff,
        ai_eff:       +report.aiEff,
        fixed_power:  +report.fixedPow,
        ai_power:     +report.aiPow,
        fixed_energy: +report.fixedE,
        ai_energy:    +report.aiE,
        gain:         +report.gain
      })
    });
    const json = await res.json();
    if (!json.success) console.warn('Backend save returned failure flag');
  } catch (err) {
    console.error('Backend save failed:', err);
  }
}

// ─── Render results card ──────────────────────────────────────
function renderResults(r) {
  const box = document.getElementById('results');
  if (!box) return;

  const gainColor = r.gain >= 0 ? '#2e7d32' : '#c62828';

  box.innerHTML = `
    <div class="sim-box-title" style="border-radius:14px 14px 0 0;margin-top:24px;">
      <span>📊 Simulation Results</span>
      <span class="sim-status" style="background:rgba(100,255,150,.25);">Report Saved ✓</span>
    </div>
    <div class="result-card" style="border-radius:0 0 14px 14px;margin-top:0;">

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
        <div style="background:#f0f7ff;border-radius:10px;padding:14px;">
          <div style="font-size:11px;color:#666;margin-bottom:4px;font-weight:600;letter-spacing:.5px;">FIXED PANEL</div>
          <div style="font-size:22px;font-weight:700;color:#1a2a4a;">${r.fixedEff}%</div>
          <div style="font-size:12px;color:#888;">efficiency</div>
          <div style="font-size:15px;font-weight:600;color:#1a2a4a;margin-top:6px;">${fmt(r.fixedPow, 1)} W</div>
          <div style="font-size:12px;color:#888;">${fmt(r.fixedE, 3)} kWh/day</div>
        </div>
        <div style="background:#fffbea;border-radius:10px;padding:14px;border:2px solid #f5c40033;">
          <div style="font-size:11px;color:#b8860b;margin-bottom:4px;font-weight:600;letter-spacing:.5px;">AI TRACKER</div>
          <div style="font-size:22px;font-weight:700;color:#1a2a4a;">${r.aiEff}%</div>
          <div style="font-size:12px;color:#888;">efficiency</div>
          <div style="font-size:15px;font-weight:600;color:#1a2a4a;margin-top:6px;">${fmt(r.aiPow, 1)} W</div>
          <div style="font-size:12px;color:#888;">${fmt(r.aiE, 3)} kWh/day</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;">
        <div style="background:#f0fff4;border-radius:10px;padding:12px;text-align:center;">
          <div style="font-size:11px;color:#666;margin-bottom:4px;">AI Gain</div>
          <div style="font-size:20px;font-weight:700;color:${gainColor};">+${r.gain}%</div>
        </div>
        <div style="background:#f8f0ff;border-radius:10px;padding:12px;text-align:center;">
          <div style="font-size:11px;color:#666;margin-bottom:4px;">CO₂ Saved</div>
          <div style="font-size:20px;font-weight:700;color:#6a1b9a;">${fmt(r.co2Saved, 3)} kg</div>
        </div>
        <div style="background:#fff8f0;border-radius:10px;padding:12px;text-align:center;">
          <div style="font-size:11px;color:#666;margin-bottom:4px;">Sunlight</div>
          <div style="font-size:18px;font-weight:700;color:#e65100;">${r.sunlight} W/m²</div>
        </div>
      </div>

      <div style="margin-top:14px;padding-top:12px;border-top:1px solid #eee;font-size:12px;color:#999;">
        Simulated: ${r.date} &nbsp;|&nbsp; Temp: ${r.temp}°C &nbsp;|&nbsp; Loss: ${r.loss}% &nbsp;|&nbsp; Fixed Angle: ${r.angle}°
      </div>

      <div style="margin-top:16px;display:flex;gap:10px;justify-content:center;">
        <button type="button" class="btn-pro" onclick="window.location.href='simulation-result.html'" style="background:#f5c400;color:#000;padding:10px 20px;border-radius:8px;border:none;cursor:pointer;font-weight:600;">
          📄 View Full Report
        </button>
      </div>
    </div>
  `;
}

// ─── Main entry: runSimulation ────────────────────────────────
async function runSimulation() {
  const angleVal = parseFloat(document.getElementById('angle').value);
  const temp     = parseFloat(document.getElementById('temp').value);
  const loss     = parseFloat(document.getElementById('loss').value);
  const sunVal   = parseFloat(document.getElementById('sunlight').value);

  if ([angleVal, temp, loss, sunVal].some(v => isNaN(v))) {
    alert('⚠️ Please fill in all fields before running the simulation.');
    return;
  }

  if (angleVal < 0 || angleVal > 90) { alert('Panel angle must be 0–90°.'); return; }
  if (loss < 0 || loss > 100)        { alert('System loss must be 0–100%.'); return; }

  fixedAngleDeg = angleVal;

  // Show 3D container
  const placeholder = document.getElementById('simPlaceholder');
  const container   = document.getElementById('threeContainer');
  const controls    = document.getElementById('simControls');
  placeholder.style.display = 'none';
  container.style.display   = 'block';
  if (controls) controls.style.display = 'flex';

  // Destroy old renderer before re-init
  if (renderer) {
    animRunning = false;
    cancelAnimationFrame(animId);
    renderer.dispose();
    container.innerHTML = '';
    scene = camera = renderer = controls = null;
    sunMesh = sunGlow = sunLight = fixedPanel = aiPanel = null;
  }

  try {
    await new Promise(r => requestAnimationFrame(r));
    init3D('threeContainer');
  } catch (err) {
    showSimulationError(err.message);
    console.error('Simulation init error:', err);
    return;
  }

  sunLight.intensity = Math.min(3.5, sunVal / 280);
  simAngle    = 0.01;
  animRunning = true;
  animate();

  const report = buildReport(angleVal, temp, loss, sunVal);
  saveLocal(report);
  await saveToServer(report);
  storeSimulationData(report);
  
  renderResults(report);
}

function storeSimulationData(report) {
  try {
    sessionStorage.setItem('solarSimulationReport', JSON.stringify(report));
  } catch (err) {
    console.error('Unable to store simulation data:', err);
  }
}

async function startSimulationResult() {
  try {
    const data = sessionStorage.getItem('solarSimulationReport');
    if (!data) throw new Error('No saved simulation data found.');
    const report = JSON.parse(data);
    fixedAngleDeg = parseFloat(report.angle) || fixedAngleDeg;
    init3D('threeResultContainer');
    simAngle = 0.01;
    animRunning = true;
    animate();
  } catch (err) {
    showSimulationError(err.message);
  }
}

function showSimulationError(message) {
  console.error('Simulation error:', message);
  alert('Simulation failed: ' + message);
}

// ─── Expose to window (required for HTML onclick) ─────────────
window.runSimulation = runSimulation;
window.setSpeed      = setSpeed;
window.startSimulationResult = startSimulationResult;