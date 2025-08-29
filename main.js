// Monaco F1 – Ferrari (Browser Build, no npm).
const canvas = document.getElementById('gameCanvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8aa1b4');

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 2000);
camera.position.set(0, 6, 14);
scene.add(camera);

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI / 2.05;
controls.enabled = false;

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const hemi = new THREE.HemisphereLight(0xeef2ff, 0x334455, 0.45);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffffff, 1.15);
sun.position.set(120, 120, 60);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 500;
sun.shadow.camera.left = -180;
sun.shadow.camera.right = 180;
sun.shadow.camera.top = 180;
sun.shadow.camera.bottom = -180;
scene.add(sun);

const seaGeo = new THREE.PlaneGeometry(320, 240, 1, 1);
const seaMat = new THREE.MeshPhysicalMaterial({ color: 0x2a5c88, roughness: 0.35, metalness: 0.05, clearcoat: 0.3 });
const sea = new THREE.Mesh(seaGeo, seaMat);
sea.rotation.x = -Math.PI/2;
sea.position.set(280, 0, 70);
sea.receiveShadow = true;
scene.add(sea);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(1600, 1600), new THREE.MeshStandardMaterial({ color: 0x3a4a3e }));
ground.rotation.x = -Math.PI/2;
ground.position.set(120, 0, 80);
ground.receiveShadow = true;
scene.add(ground);

function buildClosedCurve(points) {
  return new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.2);
}

const monacoPoints = [
  [0, 2.2, 0], [40, 2.2, -10], [85, 2.4, -20],
  [120, 3.5, -15], [170, 6.5, 20], [210, 9.2, 60],
  [240, 11.0, 105], [220, 10.6, 150],
  [180, 9.0, 170], [160, 7.5, 175], [145, 6.7, 165], [135, 6.5, 145],
  [130, 6.0, 120], [140, 5.5, 95],
  [180, 4.8, 75], [230, 4.6, 55], [280, 4.6, 40],
  [310, 4.6, 35], [325, 4.6, 40], [330, 4.6, 60],
  [320, 4.6, 95], [300, 4.8, 120], [270, 5.1, 130],
  [230, 5.2, 120], [200, 5.1, 100], [170, 4.8, 70], [145, 4.6, 40],
  [120, 3.8, 20], [70, 2.8, 5], [25, 2.2, 2]
].map(([x,y,z]) => new THREE.Vector3(x,y,z));

const centerCurve = buildClosedCurve(monacoPoints);

function buildTrackMesh(curve, width=10, resolution=1000) {
  const up = new THREE.Vector3(0,1,0);
  const positions = [];
  const normals = [];
  const uvs = [];
  const indices = [];

  for (let i=0;i<=resolution;i++){
    const t = i/resolution;
    const p = curve.getPointAt(t);
    const tng = curve.getTangentAt(t);
    const binorm = new THREE.Vector3().crossVectors(up, tng).normalize();
    const left = p.clone().add(binorm.clone().multiplyScalar(width*0.5));
    const right = p.clone().add(binorm.clone().multiplyScalar(-width*0.5));

    positions.push(left.x,left.y,left.z, right.x,right.y,right.z);
    normals.push(0,1,0, 0,1,0);
    uvs.push(0, t*resolution/10, 1, t*resolution/10);

    if(i<resolution){
      const a = i*2, b=i*2+1, c=i*2+2, d=i*2+3;
      indices.push(a,b,c, b,d,c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals,3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({ color: 0x2f2f2f, roughness: 0.9, metalness: 0.1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI/2;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

const track = buildTrackMesh(centerCurve, 10, 1000);
scene.add(track);

(function addCurbs(){
  const red = new THREE.MeshStandardMaterial({ color: 0xd61b1f, metalness: 0.2, roughness: 0.5 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.2, roughness: 0.5 });
  const segs = 300, width = 10;
  const up = new THREE.Vector3(0,1,0);
  for (let i=0;i<segs;i++){
    const t = i/segs;
    const p = centerCurve.getPointAt(t);
    const tng = centerCurve.getTangentAt(t);
    const bin = new THREE.Vector3().crossVectors(up,tng).normalize();
    const left = p.clone().add(bin.clone().multiplyScalar(width*0.55));
    const right = p.clone().add(bin.clone().multiplyScalar(-width*0.55));
    const matL = (i%2? red : white);
    const matR = (i%2? white : red);
    const curbL = new THREE.Mesh(new THREE.BoxGeometry(1.4,0.15,0.6), matL);
    curbL.position.copy(left);
    curbL.castShadow = curbL.receiveShadow = true;
    scene.add(curbL);
    const curbR = new THREE.Mesh(new THREE.BoxGeometry(1.4,0.15,0.6), matR);
    curbR.position.copy(right);
    curbR.castShadow = curbR.receiveShadow = true;
    scene.add(curbR);
  }
})();

(function addBarriers(){
  const mat = new THREE.MeshStandardMaterial({ color: 0xc0c6cc, metalness: 0.3, roughness: 0.7 });
  const segs = 380, width=10, up = new THREE.Vector3(0,1,0);
  for (let i=0;i<segs;i++){
    const t = i/segs;
    const p = centerCurve.getPointAt(t);
    const tng = centerCurve.getTangentAt(t);
    const bin = new THREE.Vector3().crossVectors(up,tng).normalize();
    const left = p.clone().add(bin.clone().multiplyScalar(width*0.65));
    const right = p.clone().add(bin.clone().multiplyScalar(-width*0.65));
    const make = (pos)=>{
      const m = new THREE.Mesh(new THREE.BoxGeometry(2.2,1.4,0.25), mat);
      m.position.set(pos.x, pos.y+0.7, pos.z);
      m.castShadow = true;
      scene.add(m);
    };
    make(left); make(right);
  }
})();

(function addTunnel(){
  const startT=0.38, endT=0.52, segs=60, ringR=7.5;
  for(let i=0;i<=segs;i++){
    const t = THREE.MathUtils.lerp(startT, endT, i/segs);
    const p = centerCurve.getPointAt(t);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(ringR, ringR, 1.8, 24, 1, true), new THREE.MeshStandardMaterial({ color:0x808080, roughness:0.9, metalness:0.1, side:THREE.DoubleSide }));
    ring.position.set(p.x, p.y+4, p.z);
    ring.castShadow = ring.receiveShadow = true;
    scene.add(ring);
    const shade = new THREE.Mesh(new THREE.BoxGeometry(12,5,1.8), new THREE.MeshBasicMaterial({ color:0x000000, transparent:true, opacity:0.25 }));
    shade.position.set(p.x, p.y+2.5, p.z);
    scene.add(shade);
  }
})();

(function addCity(){
  const rng = Math.random;
  const colors = [0x8f9aa3, 0xc9d0d6, 0xb2b9bf];
  for(let i=0;i<280;i++){
    const x = (rng()-0.5)*900 + 180;
    const z = (rng()-0.5)*900 + 80;
    const y = 2 + rng()*40;
    if (z>-40 && z<160 && x>70 && x<360) continue;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(15+rng()*35, y, 15+rng()*35), new THREE.MeshStandardMaterial({ color: colors[i%3], roughness: 0.9 }));
    mesh.position.set(x, y/2, z);
    mesh.castShadow = mesh.receiveShadow = true;
    scene.add(mesh);
  }
  for(let j=0;j<18;j++){
    const hull = new THREE.Mesh(new THREE.BoxGeometry(8,1.2,2.2), new THREE.MeshStandardMaterial({ color:0xffffff, roughness:0.4, metalness:0.1 }));
    hull.position.set(220 + j*5 + (j%3), 4.4, 10 + (j%4)*5);
    hull.castShadow = hull.receiveShadow = true;
    scene.add(hull);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(3,1,1.6), new THREE.MeshStandardMaterial({ color:0xdfe6ee }));
    cabin.position.set(hull.position.x+0.8, hull.position.y+1.1, hull.position.z);
    cabin.castShadow = cabin.receiveShadow = true;
    scene.add(cabin);
  }
})();

(function addGantry(){
  const mat = new THREE.MeshStandardMaterial({ color:0x2e2e2e });
  const p1 = new THREE.Mesh(new THREE.BoxGeometry(2.2,2.5,0.4), mat); p1.position.set(5,1.2,-1); scene.add(p1);
  const p2 = new THREE.Mesh(new THREE.BoxGeometry(2.2,2.5,0.4), mat); p2.position.set(17,1.2,-1); scene.add(p2);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(14,0.6,0.6), mat); bar.position.set(11,2.2,-1); scene.add(bar);
  for(let i=0;i<5;i++){
    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.25,0.3,16), new THREE.MeshStandardMaterial({ color:0xa70000, emissive:0x200000 }));
    light.position.set(7.8 + i*1.6, 2.2, -0.5);
    scene.add(light);
  }
})();

function makeFerrari(){
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xdc0000, metalness: 0.5, roughness: 0.4 });
  const black = new THREE.MeshStandardMaterial({ color: 0x111111, metalness: 0.4, roughness: 0.6 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(3.8,0.5,1.5), red); body.castShadow = true; g.add(body);
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.2,0.25,0.7), red); nose.position.set(2.6,0.1,0); nose.castShadow = true; g.add(nose);
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.6,0.06,12,36), black); halo.position.set(0.4,0.55,0); halo.castShadow = true; g.add(halo);
  const fwing = new THREE.Mesh(new THREE.BoxGeometry(1.8,0.1,2.0), black); fwing.position.set(3.4,0.05,0); fwing.castShadow = true; g.add(fwing);
  const rpost = new THREE.Mesh(new THREE.BoxGeometry(0.2,0.8,1.8), black); rpost.position.set(-2.0,0.6,0); rpost.castShadow = true; g.add(rpost);
  const rwing = new THREE.Mesh(new THREE.BoxGeometry(0.6,0.08,1.9), black); rwing.position.set(-2.2,0.95,0); rwing.castShadow = true; g.add(rwing);

  function wheel(){ 
    const grp = new THREE.Group();
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.35,0.28,20), black); tire.castShadow = true; grp.add(tire);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.32,0.05,12,24), new THREE.MeshStandardMaterial({ color:0x1c1c1c }));
    rim.rotation.z = Math.PI/2; grp.add(rim);
    return grp;
  }

  const w1 = wheel(); w1.position.set(2.0,0,-0.8); g.add(w1);
  const w2 = wheel(); w2.position.set(2.0,0,0.9); g.add(w2);
  const w3 = wheel(); w3.position.set(-1.8,0,-0.9); g.add(w3);
  const w4 = wheel(); w4.position.set(-1.8,0,0.9); g.add(w4);

  return g;
}
const car = makeFerrari();
scene.add(car);

const pressed = new Set();
const keymap = { 'w':'throttle','arrowup':'throttle','s':'brake','arrowdown':'brake','a':'left','arrowleft':'left','d':'right','arrowright':'right','c':'camera','r':'reset' };

window.addEventListener('keydown', (e)=>{
  const k = e.key.toLowerCase();
  if (!keymap[k]) return;
  if (keymap[k]==='camera') cycleCamera();
  else if (keymap[k]==='reset') resetCar();
  else pressed.add(keymap[k]);
});
window.addEventListener('keyup', (e)=>{
  const k = e.key.toLowerCase();
  if (!keymap[k]) return;
  pressed.delete(keymap[k]);
});

const state = { pos: new THREE.Vector3(5,2.2,0), vel: new THREE.Vector3(), yaw: 0, yawRate: 0 };
const params = { mass:798, enginePower:620000, maxSpeed:86, dragCoeff:0.9, downforceCoeff:28, tireGrip:1.95, brakeForce:110000 };
car.position.copy(state.pos);

function clamp(v, min, max){ return Math.max(min, Math.min(max, v)); }

let tParam = 0;
const hudSpeed = document.getElementById('hud-speed');
const hudLap = document.getElementById('hud-lap');
const hudCur = document.getElementById('hud-current');
const hudBest = document.getElementById('hud-best');

const lap = { lap:0, start: performance.now(), best: null };
function fmt(ms){ const s = ms/1000, m = Math.floor(s/60), r = s - m*60; return `${m}:${r.toFixed(3).padStart(6,'0')}`; }

let camMode = 0;
function cycleCamera(){ camMode = (camMode+1)%4; controls.enabled = (camMode===3); }

function resetCar(){
  state.pos.set(5,2.2,0);
  state.vel.set(0,0,0);
  state.yaw = 0; state.yawRate = 0;
  car.position.copy(state.pos);
  car.rotation.y = 0;
}

function tick(){
  requestAnimationFrame(tick);
  const now = performance.now();
  const dt = Math.min((tick.prev? now - tick.prev : 16)/1000, 0.05);
  tick.prev = now;

  const throttle = pressed.has('throttle') ? 1 : 0;
  const brake = pressed.has('brake') ? 1 : 0;
  const steer = (pressed.has('left')? -1 : 0) + (pressed.has('right')? 1 : 0);

  const forward = new THREE.Vector3(Math.cos(state.yaw), 0, Math.sin(state.yaw));
  const lateral = new THREE.Vector3(-Math.sin(state.yaw), 0, Math.cos(state.yaw));
  const vLong = state.vel.dot(forward);
  const vLat = state.vel.dot(lateral);
  const speed = state.vel.length();

  const drag = params.dragCoeff * speed * speed;
  const downforce = params.downforceCoeff * speed * speed;
  const grip = params.tireGrip * (1 + downforce / (params.mass * 9.81));
  const maxLatForce = grip * params.mass * 9.81;

  const wheelbase = 3.6;
  const maxSteer = THREE.MathUtils.degToRad(23);
  const steerAngle = maxSteer * steer * (1 / (1 + speed * 0.06));
  const curvature = Math.tan(steerAngle) / wheelbase;
  const desiredYawRate = vLong * curvature;

  const latSlip = vLat + state.yawRate * 1.5;
  const latForce = Math.max(-maxLatForce, Math.min(maxLatForce, -latSlip * 8000));

  const engine = throttle * params.enginePower / Math.max(speed, 6);
  const maxAccelForce = 11500;
  const driveForce = Math.max(-maxAccelForce, Math.min(maxAccelForce, engine));
  const braking = -brake * params.brakeForce;
  const longForce = driveForce + braking - drag;

  const accel = new THREE.Vector3().addScaledVector(forward, longForce/params.mass).addScaledVector(lateral, latForce/params.mass);
  state.vel.addScaledVector(accel, dt);
  if (state.vel.length() > params.maxSpeed) state.vel.setLength(params.maxSpeed);

  const yawInertia = 2400;
  const yawTorque = (latForce * 1.6) + (desiredYawRate - state.yawRate) * 500;
  const yawAccel = yawTorque / yawInertia;
  state.yawRate += yawAccel * dt;
  state.yaw += state.yawRate * dt;

  state.pos.addScaledVector(state.vel, dt);

  const steps = 40;
  let bestT = tParam, bestD = Infinity;
  for (let i=-5;i<=5;i++){
    const t = (tParam + i/steps + 1) % 1;
    const p = centerCurve.getPointAt(t);
    const d = p.distanceTo(state.pos);
    if (d < bestD){ bestD = d; bestT = t; }
  }
  const roadPos = centerCurve.getPointAt(bestT);
  const roadTangent = centerCurve.getTangentAt(bestT);
  const binorm = new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0), roadTangent).normalize();
  state.pos.y = roadPos.y + 0.45;
  const lateralOffset = new THREE.Vector3().subVectors(state.pos, roadPos).dot(binorm);
  const trackHalf = 4.6;
  if (Math.abs(lateralOffset) > trackHalf*1.1){
    state.vel.multiplyScalar(0.96);
    state.pos.addScaledVector(binorm, -Math.sign(lateralOffset) * 0.1);
  }
  tParam = bestT;

  car.position.copy(state.pos);
  car.rotation.y = state.yaw;

  const startLine = state.pos.x>0 && state.pos.x<30 && state.pos.z>-6 && state.pos.z<6 && vLong>5;
  const elapsed = now - lap.start;
  if (startLine && elapsed > 4000){
    lap.lap += 1;
    lap.best = (lap.best==null)? elapsed : Math.min(lap.best, elapsed);
    lap.start = now;
  }

  document.getElementById('hud-speed').textContent = `${(speed*3.6).toFixed(0)} km/h`;
  document.getElementById('hud-lap').textContent = String(lap.lap);
  document.getElementById('hud-current').textContent = fmt(elapsed);
  document.getElementById('hud-best').textContent = (lap.best==null? '—' : fmt(lap.best));

  if (camMode===0){
    const behind = new THREE.Vector3(0, 1.6, 5.2).applyEuler(new THREE.Euler(0, state.yaw, 0));
    const targetPos = state.pos.clone().add(behind);
    camera.position.lerp(targetPos, 0.12);
    camera.lookAt(state.pos.clone().add(new THREE.Vector3(0,0.6,0)));
  } else if (camMode===1){
    const offset = new THREE.Vector3(3.2, 0.8, 0).applyEuler(new THREE.Euler(0, state.yaw, 0));
    const targetPos = state.pos.clone().add(offset);
    camera.position.lerp(targetPos, 0.2);
    camera.lookAt(state.pos.clone().add(new THREE.Vector3(Math.cos(state.yaw)*10, 0.2, Math.sin(state.yaw)*10)));
  } else if (camMode===2){
    const offset = new THREE.Vector3(-6, 4, 0).applyEuler(new THREE.Euler(0, state.yaw+0.2, 0));
    const targetPos = state.pos.clone().add(offset);
    camera.position.lerp(targetPos, 0.15);
    camera.lookAt(state.pos);
  } else {
    controls.update();
  }

  renderer.render(scene, camera);
}
tick();
resetCar();
