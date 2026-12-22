/* ============================================================
   Fig3D — anatomical 3D exercise figures
   A rigged écorché posed from the app's 2D joint data.
   One WebGL context is shared by every figure on the page.
   ============================================================ */
(function (global) {
'use strict';

/* ============================================================
   Muscle zone maps.
   Each body part is a tube; its surface is divided into muscle
   territories in (a, b) space, where a = angle around the bone
   (0 = anterior, .25 = lateral, .5 = posterior, .75 = medial)
   and b = position along the bone (0 = proximal, 1 = distal).
   A texel belongs to the nearest territory, so coverage is total
   and the seams between them become the separation creases.
   ============================================================ */

/* every named group the figure can light up */
var MUS = [
  'delt_front','delt_mid','delt_rear',
  'pec_clav','pec_stern','serratus',
  'lats','teres','traps_up','traps_mid','traps_low','rhomb','infra','erector','lowback',
  'rectus_ab','oblique',
  'biceps_long','biceps_short','brachialis','triceps_long','triceps_lat','triceps_med',
  'brachiorad','forearm_ext','forearm_flex',
  'glute_max','glute_med','tfl','itb',
  'rect_fem','vastus_lat','vastus_med','adductor','sartorius',
  'ham_bf','ham_st',
  'gastroc_lat','gastroc_med','soleus','tib_ant','peroneal','achilles',
  'scm','neck_post','tendon','shorts'
];
var MIDX = {}; MUS.forEach(function (k, i) { MIDX[k] = i; });

/* which app-level muscle key feeds which anatomical groups */
var MFEED = {
  fdelt: ['delt_front'], rdelt: ['delt_rear'], delt: ['delt_mid'],
  delts: ['delt_front', 'delt_mid', 'delt_rear'],
  chest: ['pec_stern', 'pec_clav'], serratus: ['serratus'],
  lats: ['lats', 'teres'], traps: ['traps_up', 'traps_mid'], lowtraps: ['traps_low'],
  rhomb: ['rhomb'], lowback: ['erector', 'lowback'],
  abs: ['rectus_ab'], obliques: ['oblique'], hipflex: ['sartorius', 'rect_fem'],
  biceps: ['biceps_long', 'biceps_short', 'brachialis'],
  triceps: ['triceps_long', 'triceps_lat', 'triceps_med'],
  forearm: ['brachiorad', 'forearm_ext'], grip: ['forearm_flex'],
  glutes: ['glute_max', 'glute_med'],
  quads: ['rect_fem', 'vastus_lat', 'vastus_med'],
  hams: ['ham_bf', 'ham_st'], adductors: ['adductor'],
  calves: ['gastroc_lat', 'gastroc_med', 'soleus'], tib: ['tib_ant', 'peroneal']
};

/* Z(muscle, angle, along, angleRadius, alongRadius, fibreAngle°) */
function Z(m, a, b, ra, rb, f) { return { m: MIDX[m], a: a, b: b, ra: ra, rb: rb, f: (f || 90) * Math.PI / 180 }; }

var ZONES = {};

/* ---- upper arm: 0 = shoulder, 1 = elbow ---- */
ZONES.uarm = [
  Z('delt_front', 0.06, 0.10, 0.11, 0.17, 100),
  Z('delt_mid', 0.25, 0.08, 0.10, 0.15, 90),
  Z('delt_rear', 0.42, 0.11, 0.10, 0.16, 80),
  Z('biceps_short', 0.05, 0.60, 0.09, 0.26, 90),
  Z('biceps_long', 0.93, 0.58, 0.08, 0.26, 90),
  Z('brachialis', 0.14, 0.84, 0.10, 0.14, 95),
  Z('triceps_lat', 0.40, 0.48, 0.09, 0.27, 85),
  Z('triceps_long', 0.58, 0.50, 0.09, 0.29, 95),
  Z('triceps_med', 0.50, 0.86, 0.11, 0.13, 90),
  Z('brachiorad', 0.22, 0.95, 0.09, 0.10, 100),
  Z('tendon', 0.00, 0.99, 0.16, 0.05, 90),
  Z('adductor', 0.78, 0.86, 0.10, 0.14, 90)
];

/* ---- forearm: 0 = elbow, 1 = wrist ---- */
ZONES.farm = [
  Z('brachiorad', 0.16, 0.22, 0.11, 0.26, 100),
  Z('forearm_ext', 0.33, 0.34, 0.10, 0.30, 95),
  Z('forearm_ext', 0.47, 0.40, 0.09, 0.30, 92),
  Z('forearm_flex', 0.82, 0.34, 0.11, 0.30, 88),
  Z('forearm_flex', 0.67, 0.40, 0.09, 0.30, 90),
  Z('forearm_flex', 0.95, 0.42, 0.08, 0.28, 90),
  Z('tendon', 0.20, 0.88, 0.22, 0.14, 90),
  Z('tendon', 0.72, 0.90, 0.22, 0.13, 90)
];

/* ---- torso: 0 = pelvis, 1 = shoulder line ---- */
var ABS = [];
for (var i = 0; i < 4; i++) {
  ABS.push(Z('rectus_ab', 0.035, 0.30 + i * 0.115, 0.045, 0.052, 90));
  ABS.push(Z('rectus_ab', 0.965, 0.30 + i * 0.115, 0.045, 0.052, 90));
}
ZONES.torso = [
  Z('pec_stern', 0.085, 0.78, 0.075, 0.085, 10),
  Z('pec_stern', 0.915, 0.78, 0.075, 0.085, 170),
  Z('pec_clav', 0.10, 0.90, 0.07, 0.05, 20),
  Z('pec_clav', 0.90, 0.90, 0.07, 0.05, 160),
  Z('serratus', 0.19, 0.64, 0.045, 0.055, 30),
  Z('serratus', 0.81, 0.64, 0.045, 0.055, 150),
  Z('serratus', 0.205, 0.555, 0.045, 0.05, 30),
  Z('serratus', 0.795, 0.555, 0.045, 0.05, 150),
  Z('oblique', 0.15, 0.40, 0.065, 0.13, 55),
  Z('oblique', 0.85, 0.40, 0.065, 0.13, 125),
  Z('lats', 0.33, 0.45, 0.10, 0.22, 50),
  Z('lats', 0.67, 0.45, 0.10, 0.22, 130),
  Z('teres', 0.37, 0.76, 0.055, 0.06, 35),
  Z('teres', 0.63, 0.76, 0.055, 0.06, 145),
  Z('infra', 0.43, 0.82, 0.055, 0.055, 60),
  Z('infra', 0.57, 0.82, 0.055, 0.055, 120),
  Z('traps_up', 0.50, 0.99, 0.14, 0.06, 90),
  Z('traps_mid', 0.455, 0.90, 0.055, 0.06, 20),
  Z('traps_mid', 0.545, 0.90, 0.055, 0.06, 160),
  Z('rhomb', 0.47, 0.79, 0.04, 0.06, 35),
  Z('rhomb', 0.53, 0.79, 0.04, 0.06, 145),
  Z('traps_low', 0.50, 0.66, 0.065, 0.10, 90),
  Z('erector', 0.465, 0.38, 0.04, 0.22, 90),
  Z('erector', 0.535, 0.38, 0.04, 0.22, 90),
  Z('lowback', 0.42, 0.26, 0.055, 0.10, 70),
  Z('lowback', 0.58, 0.26, 0.055, 0.10, 110),
  Z('shorts', 0.50, 0.02, 0.50, 0.10, 90),
  Z('shorts', 0.00, 0.02, 0.50, 0.10, 90)
].concat(ABS);

/* ---- thigh: 0 = hip, 1 = knee ---- */
ZONES.thigh = [
  Z('shorts', 0.50, 0.00, 0.50, 0.17, 90),
  Z('shorts', 0.00, 0.00, 0.50, 0.17, 90),
  Z('rect_fem', 0.02, 0.56, 0.075, 0.26, 90),
  Z('vastus_lat', 0.155, 0.52, 0.075, 0.27, 100),
  Z('vastus_med', 0.885, 0.78, 0.075, 0.16, 80),
  Z('sartorius', 0.93, 0.48, 0.045, 0.30, 70),
  Z('adductor', 0.79, 0.44, 0.075, 0.26, 85),
  Z('ham_bf', 0.39, 0.52, 0.08, 0.28, 95),
  Z('ham_st', 0.60, 0.52, 0.08, 0.28, 85),
  Z('itb', 0.235, 0.62, 0.045, 0.30, 92),
  Z('tfl', 0.21, 0.22, 0.055, 0.12, 95),
  Z('tendon', 0.02, 0.96, 0.14, 0.05, 90),
  Z('tendon', 0.50, 0.95, 0.16, 0.06, 90)
];

/* ---- shin: 0 = knee, 1 = ankle ---- */
ZONES.shin = [
  Z('tib_ant', 0.07, 0.42, 0.075, 0.30, 95),
  Z('peroneal', 0.21, 0.46, 0.065, 0.28, 95),
  Z('gastroc_lat', 0.41, 0.26, 0.075, 0.20, 90),
  Z('gastroc_med', 0.59, 0.25, 0.08, 0.21, 90),
  Z('soleus', 0.42, 0.56, 0.07, 0.17, 90),
  Z('soleus', 0.58, 0.56, 0.07, 0.17, 90),
  Z('achilles', 0.50, 0.88, 0.11, 0.12, 90),
  Z('tendon', 0.05, 0.93, 0.18, 0.08, 90),
  Z('adductor', 0.80, 0.45, 0.10, 0.30, 90)
];

/* ---- neck: 0 = base, 1 = skull ---- */
ZONES.neck = [
  Z('scm', 0.12, 0.45, 0.12, 0.40, 75),
  Z('scm', 0.88, 0.45, 0.12, 0.40, 105),
  Z('neck_post', 0.50, 0.50, 0.20, 0.45, 90),
  Z('tendon', 0.30, 0.50, 0.08, 0.45, 90),
  Z('tendon', 0.70, 0.50, 0.08, 0.45, 90)
];

/* ---- pelvis block (mostly shorts, glutes behind) ---- */
ZONES.pelvis = [
  Z('shorts', 0.00, 0.50, 0.26, 0.60, 90),
  Z('shorts', 0.18, 0.50, 0.14, 0.60, 90),
  Z('shorts', 0.82, 0.50, 0.14, 0.60, 90),
  Z('glute_max', 0.50, 0.42, 0.13, 0.34, 55),
  Z('glute_med', 0.34, 0.74, 0.09, 0.22, 70),
  Z('glute_med', 0.66, 0.74, 0.09, 0.22, 110)
];

var THREE = null, readyCbs = [], state = 'idle';

/* three.js is served from this folder, so the site never loads code from anywhere else */
var CDN = [bodyPath() + 'three.min.js'];
function load(i) {
  i = i || 0;
  if (i >= CDN.length) { state = 'failed'; flush(); return; }
  var s = document.createElement('script');
  s.src = CDN[i];
  s.onload = function () {
    THREE = global.THREE;
    if (!THREE) { load(i + 1); return; }
    try { boot(); state = 'ready'; } catch (e) { console.error('[fig3d]', e); state = 'failed'; }
    flush();
  };
  s.onerror = function () { load(i + 1); };
  document.head.appendChild(s);
}
function flush() { var c = readyCbs; readyCbs = []; c.forEach(function (f) { try { f(state === 'ready'); } catch (e) { console.error(e); } }); }
function ready(cb) {
  if (state === 'ready') return cb(true);
  if (state === 'failed') return cb(false);
  readyCbs.push(cb);
  if (state === 'idle') {
    state = 'loading';
    if (global.THREE) {
      THREE = global.THREE;
      try { boot(); state = 'ready'; } catch (e) { console.error('[fig3d]', e); state = 'failed'; }
      flush();
    } else load(0);
  }
}

/* ---------- pose space helpers ---------- */
var FLOOR_Y = 74.5, MID_X = 60;
function w2(p) { return [p[0] - MID_X, FLOOR_Y - p[1]]; }
function sub(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function len2(a) { return Math.hypot(a[0], a[1]); }
function unit2(a) { var l = len2(a) || 1; return [a[0] / l, a[1] / l]; }
function dot2(a, b) { return a[0] * b[0] + a[1] * b[1]; }
function perp(a) { return [-a[1], a[0]]; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

/* ---------- colour ---------- */
var TISSUE = [226, 190, 162];          // natural skin tone
var SHORTS = [26, 28, 33];
var TENDON = [230, 198, 172];
/* worked-muscle ramp, keyed to the reference's orange-red */
var RAMP = [[236, 172, 150], [228, 104, 78], [206, 56, 40], [172, 30, 22]];
var REST = 0.2;            // below this a muscle is not shown as working
function muscleRGB(v) {
  if (!(v > REST)) return TISSUE;
  var t = clamp((v - REST) / (1 - REST), 0, 1);
  var x = Math.pow(t, 1.35) * 3, i = Math.min(2, Math.floor(x)), f = x - i;
  var a = RAMP[i], b = RAMP[i + 1];
  var mixIn = Math.min(1, t * 5.0);
  return [
    TISSUE[0] + (a[0] + (b[0] - a[0]) * f - TISSUE[0]) * mixIn,
    TISSUE[1] + (a[1] + (b[1] - a[1]) * f - TISSUE[1]) * mixIn,
    TISSUE[2] + (a[2] + (b[2] - a[2]) * f - TISSUE[2]) * mixIn
  ];
}

/* ---------- palette texture: one texel per anatomical group ---------- */
var PAL = null, PALDATA = null;
function initPalette() {
  PALDATA = new Uint8Array(64 * 4);
  PAL = new THREE.DataTexture(PALDATA, 64, 1, THREE.RGBAFormat);
  PAL.minFilter = PAL.magFilter = THREE.NearestFilter;
  PAL.needsUpdate = true;
  setPalette({});
}
function setPalette(weights) {
  var w = {};
  for (var key in MFEED) {
    var v = weights[key];
    if (v == null) continue;
    MFEED[key].forEach(function (g) { w[g] = Math.max(w[g] || 0, v); });
  }
  for (var i = 0; i < MUS.length; i++) {
    var name = MUS[i], c;
    if (name === 'shorts') c = SHORTS;
    else if (name === 'tendon' || name === 'itb' || name === 'achilles') c = TENDON;
    else c = muscleRGB(w[name] || 0);
    PALDATA[i * 4] = c[0]; PALDATA[i * 4 + 1] = c[1]; PALDATA[i * 4 + 2] = c[2]; PALDATA[i * 4 + 3] = 255;
  }
  PAL.needsUpdate = true;
}


/* evaluate the muscle field at (a = angle 0..1, b = along 0..1) */
var ZP = 2.6;
function zoneField(zones, a, b) {
  var r1 = 1e9, r2 = 1e9, bi = 0, bda = 0, bdb = 0;
  for (var k = 0; k < zones.length; k++) {
    var z = zones[k];
    var da = a - z.a; da -= Math.round(da); da /= z.ra;
    var db = (b - z.b) / z.rb;
    var r = Math.pow(Math.pow(Math.abs(da), ZP) + Math.pow(Math.abs(db), ZP), 1 / ZP);
    if (r < r1) { r2 = r1; r1 = r; bi = k; bda = da; bdb = db; }
    else if (r < r2) r2 = r;
  }
  return { z: zones[bi], r1: r1, r2: r2, da: bda, db: bdb };
}
var FLAT = { tendon: 1, shorts: 1, itb: 1, achilles: 1 };
function bulgeAt(zones, a, b, depth) {
  var f = zoneField(zones, a, b);
  var soft = FLAT[MUS[f.z.m]] ? 0.18 : 1.0;
  var belly = Math.pow(Math.max(0, 1 - f.r1 * 0.5), 1.1) * soft;
  var groove = Math.max(0, 1 - (f.r2 - f.r1) / 0.11);
  return depth * belly - depth * 0.42 * groove * groove;
}

/* ---------- bake a part's muscle territories ----------
   Two textures: a nearest-sampled index map, and a linear detail
   map holding fibre coordinates and distance to the nearest seam. */
function bakeZones(zones, N) {
  N = N || 256;
  var idx = new Uint8Array(N * N * 4), det = new Uint8Array(N * N * 4);
  for (var y = 0; y < N; y++) {
    var b = (y + 0.5) / N;
    for (var x = 0; x < N; x++) {
      var a = (x + 0.5) / N;
      var f = zoneField(zones, a, b);
      var cs = Math.cos(f.z.f), sn = Math.sin(f.z.f);
      var along = f.da * cs + f.db * sn, across = -f.da * sn + f.db * cs;
      var o = (y * N + x) * 4;
      idx[o] = f.z.m; idx[o + 1] = 0; idx[o + 2] = 0; idx[o + 3] = 255;
      det[o] = clamp(Math.round((across * 0.5 + 0.5) * 255), 0, 255);
      det[o + 1] = clamp(Math.round((along * 0.5 + 0.5) * 255), 0, 255);
      det[o + 2] = clamp(Math.round(Math.min(1, (f.r2 - f.r1) / 0.30) * 255), 0, 255);
      det[o + 3] = clamp(Math.round(Math.min(1, f.r1 / 2) * 255), 0, 255);
    }
  }
  var ti = new THREE.DataTexture(idx, N, N, THREE.RGBAFormat);
  ti.wrapS = THREE.RepeatWrapping; ti.minFilter = ti.magFilter = THREE.NearestFilter; ti.needsUpdate = true;
  var td = new THREE.DataTexture(det, N, N, THREE.RGBAFormat);
  td.wrapS = THREE.RepeatWrapping; td.minFilter = td.magFilter = THREE.LinearFilter; td.needsUpdate = true;
  return { idx: ti, det: td };
}

/* ---------- the muscle shader ---------- */
var MUS_GLSL = [
  'vec4 zi = texture2D(uZoneIdx, vMuv);',
  'vec4 zd = texture2D(uZoneDet, vMuv);',
  'float mi = floor(zi.r * 255.0 + 0.5);',
  'vec3 mcol = texture2D(uPal, vec2((mi + 0.5) / 64.0, 0.5)).rgb;',
  'float across = zd.r * 2.0 - 1.0;',
  'float seam   = zd.b;',
  'float r1     = zd.a * 2.0;',
  'float inside = smoothstep(1.15, 0.45, r1);',
  // fibre striations along each belly, only where there is a belly
  'float s = abs(fract(across * uFib) - 0.5) * 2.0;',
  'float fib = mix(0.88, 1.05, smoothstep(0.06, 0.55, s));',
  'fib = mix(1.0, fib, inside);',
  // the valley where two muscles meet
  'float sep = smoothstep(0.0, 0.38, seam);',
  'mcol *= fib * mix(0.68, 1.0, sep);',
  'diffuseColor.rgb *= mcol;'
].join('\n');

function muscleMat(tex, fib) {
  var m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.0 });
  m.userData.fib = fib || 26;
  m.onBeforeCompile = function (sh) {
    sh.uniforms.uZoneIdx = { value: tex.idx };
    sh.uniforms.uZoneDet = { value: tex.det };
    sh.uniforms.uPal = { value: PAL };
    sh.uniforms.uFib = { value: m.userData.fib };
    sh.vertexShader = 'varying vec2 vMuv;\n' + sh.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vMuv = uv;');
    sh.fragmentShader = 'uniform sampler2D uZoneIdx;\nuniform sampler2D uZoneDet;\nuniform sampler2D uPal;\nuniform float uFib;\nvarying vec2 vMuv;\n'
      + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + MUS_GLSL);
  };
  m.customProgramCacheKey = function () { return 'mus' + m.userData.fib; };
  return m;
}
function plainMat(rgb, rough) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255),
    roughness: rough == null ? 0.6 : rough, metalness: 0
  });
}

/* ---------- geometry ---------- */
function bump(s, p) { return Math.pow(Math.sin(Math.PI * clamp(s, 0, 1)), p === undefined ? 0.75 : p); }

/* A tube along +Y, unit length, with a UV seam so the muscle map wraps. */
function tubeGeo(profile, o) {
  o = o || {};
  var NU = o.nu || 44, NV = o.nv || 40;
  var pos = [], uv = [], idx = [];
  var zn = o.zones || null, dep = o.depth || 0;
  for (var iu = 0; iu <= NU; iu++) {
    var u = iu / NU, pr = profile(u);
    for (var iv = 0; iv <= NV; iv++) {
      var a = iv / NV, th = a * Math.PI * 2;
      var cx = Math.cos(th), cz = Math.sin(th);
      var rx = pr.rx, rz = pr.rz;
      if (zn) {
        var d = bulgeAt(zn, a, u, dep);
        var nx = cx / rx, nz = cz / rz, nl = Math.hypot(nx, nz) || 1;
        pos.push(cx * rx + (nx / nl) * d + (pr.dx || 0), u, cz * rz + (nz / nl) * d);
      } else {
        pos.push(cx * rx + (pr.dx || 0), u, cz * rz);
      }
      uv.push(a, u);
    }
  }
  for (var a = 0; a < NU; a++) for (var b = 0; b < NV; b++) {
    var p0 = a * (NV + 1) + b, p1 = p0 + 1, p2 = p0 + (NV + 1), p3 = p2 + 1;
    idx.push(p0, p2, p1, p1, p2, p3);
  }
  /* caps */
  if (o.capA !== false) {
    var c0 = pos.length / 3; pos.push(profile(0).dx || 0, 0, 0); uv.push(0.5, 0);
    for (var c = 0; c < NV; c++) idx.push(c0, c + 1, c);
  }
  if (o.capB !== false) {
    var c1 = pos.length / 3, off = NU * (NV + 1);
    pos.push(profile(1).dx || 0, 1, 0); uv.push(0.5, 1);
    for (var d = 0; d < NV; d++) idx.push(c1, off + d, off + d + 1);
  }
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  /* heal the seam so no bright line shows along it */
  var nrm = g.attributes.normal.array;
  for (var iu2 = 0; iu2 <= NU; iu2++) {
    var A = (iu2 * (NV + 1)) * 3, B = (iu2 * (NV + 1) + NV) * 3;
    var nx = (nrm[A] + nrm[B]) / 2, ny = (nrm[A + 1] + nrm[B + 1]) / 2, nz = (nrm[A + 2] + nrm[B + 2]) / 2;
    var l = Math.hypot(nx, ny, nz) || 1;
    nrm[A] = nrm[B] = nx / l; nrm[A + 1] = nrm[B + 1] = ny / l; nrm[A + 2] = nrm[B + 2] = nz / l;
  }
  g.attributes.normal.needsUpdate = true;
  return g;
}
function ellipsoid(rx, ry, rz, seg) {
  var g = new THREE.SphereGeometry(1, seg || 24, Math.round((seg || 24) * 0.65));
  g.scale(rx, ry, rz);
  return g;
}
function mirrorUV(geo) {
  var uv = geo.attributes.uv.array;
  for (var i = 0; i < uv.length; i += 2) uv[i] = 1 - uv[i];
  geo.attributes.uv.needsUpdate = true;
  return geo;
}

/* ---------- limb profiles (1 unit ≈ 3.1 cm) ---------- */
var P = {
  torso: function (u) {
    /* pelvis → waist → ribcage → shoulder girdle */
    var rz = key(u, [[0, 4.6], [0.18, 4.25], [0.42, 4.6], [0.72, 6.2], [0.9, 6.9], [1, 6.5]]);
    var rx = key(u, [[0, 3.5], [0.2, 3.0], [0.45, 3.2], [0.75, 4.2], [1, 3.9]]);
    return { rx: rx, rz: rz };
  },
  uarm: function (u) { var r = key(u, [[0, 2.45], [0.18, 2.3], [0.5, 2.05], [0.82, 1.75], [1, 1.6]]); return { rx: r * 0.97, rz: r }; },
  farm: function (u) { var r = key(u, [[0, 1.75], [0.18, 1.95], [0.5, 1.6], [0.82, 1.1], [1, 0.92]]); return { rx: r * 0.93, rz: r }; },
  thigh: function (u) { var r = key(u, [[0, 3.25], [0.25, 3.1], [0.55, 2.8], [0.85, 2.3], [1, 2.15]]); return { rx: r * 0.93, rz: r }; },
  shin: function (u) { var r = key(u, [[0, 2.15], [0.2, 2.05], [0.42, 1.75], [0.78, 1.15], [1, 1.0]]); return { rx: r * 0.9, rz: r * 0.98 }; },
  neck: function (u) { var r = key(u, [[0, 3.1], [0.4, 2.35], [1, 2.15]]); return { rx: r * 0.95, rz: r * 1.02 }; },
  pelvis: function (u) { var r = key(u, [[0, 3.5], [0.35, 4.3], [0.75, 4.2], [1, 3.6]]); return { rx: r * 0.85, rz: r }; }
};
function key(u, pts) {
  for (var i = 1; i < pts.length; i++) {
    if (u <= pts[i][0] || i === pts.length - 1) {
      var a = pts[i - 1], b = pts[i];
      var t = clamp((u - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
      t = t * t * (3 - 2 * t);
      return a[1] + (b[1] - a[1]) * t;
    }
  }
  return pts[pts.length - 1][1];
}

/* a sphere whose UVs continue a limb's muscle map */
function capSphere(rx, ry, rz, v0, v1, seg) {
  var g = new THREE.SphereGeometry(1, seg || 22, 16);
  g.scale(rx, ry, rz);
  var uv = g.attributes.uv.array, pos = g.attributes.position.array;
  for (var i = 0, j = 0; i < uv.length; i += 2, j += 3) {
    uv[i] = Math.atan2(pos[j + 2], pos[j]) / (Math.PI * 2);
    if (uv[i] < 0) uv[i] += 1;
    uv[i + 1] = v0 + (v1 - v0) * uv[i + 1];
  }
  g.attributes.uv.needsUpdate = true;
  return g;
}

/* ---------- hand ----------
   The group's origin is the centre of the grip circle, so a bar placed at
   the pose's wrist point ends up inside the curled fingers rather than
   through the wrist. GRIPY is how far the palm sits back from that centre. */
var GRIPY = 2.15;
function makeHand(sign, mat) {
  var g = new THREE.Group();
  var inner = new THREE.Group();
  g.add(inner);
  g.userData.inner = inner;
  var palm = new THREE.Mesh(ellipsoid(1.4, 1.7, 0.78, 18), mat);
  palm.position.set(0.05, 0.9, 0); inner.add(palm);
  var knuck = new THREE.Mesh(ellipsoid(1.35, 0.6, 0.72, 14), mat);
  knuck.position.set(0.1, 1.85, 0); inner.add(knuck);
  var joints = [];
  function finger(x, z, len, scale) {
    var root = new THREE.Group();
    root.position.set(x, 1.95, z);
    inner.add(root);
    var segs = [], parent = root;
    for (var i = 0; i < 3; i++) {
      var L = len * [0.42, 0.33, 0.25][i];
      var r = 0.38 * scale * (1 - i * 0.13);
      var seg = new THREE.Group();
      var m = new THREE.Mesh(ellipsoid(r, L * 0.6, r * 0.94, 10), mat);
      m.position.y = L * 0.5; seg.add(m);
      var nxt = new THREE.Group(); nxt.position.y = L; seg.add(nxt);
      parent.add(seg); parent = nxt; segs.push(seg);
    }
    joints.push(segs);
    return root;
  }
  finger(-0.92, sign * 0.08, 2.45, 0.92);
  finger(-0.29, sign * 0.16, 2.7, 1.0);
  finger(0.33, sign * 0.1, 2.55, 0.97);
  finger(0.9, sign * -0.04, 2.15, 0.86);
  var th = new THREE.Group();
  th.position.set(-0.55, 0.85, sign * 0.8);
  th.rotation.z = 0.55; th.rotation.x = sign * -0.65;
  inner.add(th);
  var tp = [], par = th;
  for (var i = 0; i < 2; i++) {
    var L = [1.2, 0.95][i], r = 0.44 - i * 0.06;
    var seg = new THREE.Group();
    var m = new THREE.Mesh(ellipsoid(r, L * 0.6, r, 10), mat);
    m.position.y = L * 0.5; seg.add(m);
    var nx = new THREE.Group(); nx.position.y = L; seg.add(nx);
    par.add(seg); par = nx; tp.push(seg);
  }
  g.userData.setCurl = function (t, flat) {
    t = clamp(t, 0, 1);
    joints.forEach(function (segs) {
      segs[0].rotation.z = -t * 1.5 - (1 - t) * 0.12;
      segs[1].rotation.z = -t * 1.6;
      segs[2].rotation.z = -t * 1.05;
    });
    tp[0].rotation.z = -t * 0.8; tp[1].rotation.z = -t * 0.9;
    /* gripping: pull the palm back so the bar sits in the fingers.
       flat: lay the hand across the surface instead of driving it in. */
    inner.position.y = -GRIPY * t;
    inner.rotation.z = (1 - t) * -Math.PI / 2;
    inner.position.x = (1 - t) * -0.4;
  };
  g.userData.setCurl(0);
  return g;
}

/* ---------- foot ---------- */
function makeFoot(sign, mat) {
  var g = new THREE.Group();
  var arch = new THREE.Mesh(ellipsoid(2.5, 1.15, 1.45, 16), mat);
  arch.position.set(1.0, 0.6, 0); g.add(arch);
  var heel = new THREE.Mesh(ellipsoid(1.3, 1.25, 1.35, 14), mat);
  heel.position.set(-0.75, 0.75, 0); g.add(heel);
  var ball = new THREE.Mesh(ellipsoid(1.0, 0.9, 1.5, 14), mat);
  ball.position.set(2.65, 0.55, 0); g.add(ball);
  for (var i = 0; i < 5; i++) {
    var r = 0.42 - i * 0.045;
    var toe = new THREE.Mesh(ellipsoid(r * 1.5, r, r, 9), mat);
    toe.position.set(3.5 + i * 0.07, 0.5, sign * (1.0 - i * 0.52));
    g.add(toe);
  }
  return g;
}

/* ---------- head ---------- */
function makeHead(mat) {
  var g = new THREE.Group();
  var dark = plainMat([168, 158, 148], 0.7);
  var skull = new THREE.Mesh(ellipsoid(2.85, 3.45, 2.5, 30), mat);
  skull.position.set(0.05, 0.75, 0); g.add(skull);
  var occ = new THREE.Mesh(ellipsoid(1.5, 1.7, 1.9, 18), mat);
  occ.position.set(-1.5, 0.5, 0); g.add(occ);
  var face = new THREE.Mesh(ellipsoid(1.7, 2.3, 1.95, 22), mat);
  face.position.set(1.3, -0.5, 0); g.add(face);
  var jaw = new THREE.Mesh(ellipsoid(1.55, 1.35, 1.72, 18), mat);
  jaw.position.set(0.95, -2.25, 0); g.add(jaw);
  var chin = new THREE.Mesh(ellipsoid(0.75, 0.7, 0.8, 12), mat);
  chin.position.set(1.95, -2.5, 0); g.add(chin);
  var brow = new THREE.Mesh(ellipsoid(0.85, 0.42, 1.85, 16), mat);
  brow.position.set(2.1, 0.55, 0); g.add(brow);
  var nose = new THREE.Mesh(ellipsoid(0.62, 1.0, 0.46, 14), mat);
  nose.position.set(2.75, -0.5, 0); g.add(nose);
  var nose2 = new THREE.Mesh(ellipsoid(0.42, 0.4, 0.62, 12), mat);
  nose2.position.set(2.85, -1.2, 0); g.add(nose2);
  var mouth = new THREE.Mesh(ellipsoid(0.45, 0.3, 0.95, 12), dark);
  mouth.position.set(2.2, -1.95, 0); g.add(mouth);
  [1, -1].forEach(function (s) {
    var ear = new THREE.Mesh(ellipsoid(0.72, 1.0, 0.28, 14), mat);
    ear.position.set(-0.45, -0.3, s * 2.45); ear.rotation.x = s * 0.18; g.add(ear);
    var eye = new THREE.Mesh(ellipsoid(0.38, 0.38, 0.38, 12), dark);
    eye.position.set(2.15, -0.15, s * 0.9); g.add(eye);
    var cheek = new THREE.Mesh(ellipsoid(0.85, 0.75, 0.6, 12), mat);
    cheek.position.set(1.85, -1.1, s * 1.25); g.add(cheek);
    var temp = new THREE.Mesh(ellipsoid(0.9, 1.1, 0.5, 12), mat);
    temp.position.set(0.9, 0.3, s * 2.1); g.add(temp);
  });
  return g;
}

/* ============================================================
   FIGURE
   ============================================================ */
function Figure() {
  this.root = new THREE.Group();
  this.build();
}

Figure.prototype.build = function () {
  var self = this;
  var tex = {};
  ['torso', 'uarm', 'farm', 'thigh', 'shin', 'neck', 'pelvis'].forEach(function (k) {
    tex[k] = bakeZones(ZONES[k], k === 'torso' ? 320 : 224);
  });
  this.tex = tex;
  var mat = {
    torso: muscleMat(tex.torso, 9), uarm: muscleMat(tex.uarm, 7), farm: muscleMat(tex.farm, 8),
    thigh: muscleMat(tex.thigh, 8), shin: muscleMat(tex.shin, 7), neck: muscleMat(tex.neck, 5),
    pelvis: muscleMat(tex.pelvis, 5)
  };
  this.mat = mat;
  var skin = plainMat(TISSUE, 0.55);
  this.skin = skin;

  function part(geo, material) { var m = new THREE.Mesh(geo, material); self.root.add(m); return m; }

  /* torso and pelvis */
  this.torso = part(tubeGeo(P.torso, { nu: 86, nv: 72, zones: ZONES.torso, depth: 0.42 }), mat.torso);
  this.pelvis = part(tubeGeo(P.pelvis, { nu: 30, nv: 48, zones: ZONES.pelvis, depth: 0.2 }), mat.pelvis);

  /* neck + head */
  this.neck = part(tubeGeo(P.neck, { nu: 26, nv: 40, zones: ZONES.neck, depth: 0.16 }), mat.neck);
  this.head = makeHead(skin); this.root.add(this.head);

  this.arms = []; this.legs = [];
  [1, -1].forEach(function (s) {
    function limb(prof, material, opts, flip) {
      var g = tubeGeo(prof, opts);
      if (flip) mirrorUV(g);
      return part(g, material);
    }
    function cap(rx, ry, rz, v0, v1, material, flip) {
      var g = capSphere(rx, ry, rz, v0, v1);
      if (flip) mirrorUV(g);
      return part(g, material);
    }
    var flip = s < 0;
    var ua = limb(P.uarm, mat.uarm, { nu: 60, nv: 56, zones: ZONES.uarm, depth: 0.26 }, flip);
    var fa = limb(P.farm, mat.farm, { nu: 52, nv: 52, zones: ZONES.farm, depth: 0.2 }, flip);
    var shJ = cap(2.85, 2.8, 2.7, 0.01, 0.15, mat.uarm, flip);
    var elJ = cap(1.75, 1.7, 1.7, 0.90, 1.0, mat.uarm, flip);
    var wrJ = cap(1.0, 0.95, 0.95, 0.90, 1.0, mat.farm, flip);
    var hand = makeHand(s, skin); self.root.add(hand);
    self.arms.push({ sign: s, ua: ua, fa: fa, hand: hand, shJ: shJ, elJ: elJ, wrJ: wrJ });

    var th = limb(P.thigh, mat.thigh, { nu: 60, nv: 56, zones: ZONES.thigh, depth: 0.42 }, flip);
    var sh = limb(P.shin, mat.shin, { nu: 52, nv: 52, zones: ZONES.shin, depth: 0.3 }, flip);
    var knJ = cap(2.25, 2.2, 2.2, 0.92, 1.0, mat.thigh, flip);
    var anJ = cap(1.25, 1.2, 1.25, 0.90, 1.0, mat.shin, flip);
    var foot = makeFoot(s, skin); self.root.add(foot);
    self.legs.push({ sign: s, th: th, sh: sh, foot: foot, knJ: knJ, anJ: anJ });
  });
};

Figure.prototype.setMuscles = function (m) { setPalette(m || {}); };

/* ---------- posing ---------- */
var SH_Z = 5.3, EL_Z = 5.0, WR_Z = 4.6, HIP_Z = 3.9, KN_Z = 3.8, AN_Z = 3.5;
var _m4 = null, _vA = null, _vY = null, _vZ = null;
function setBone(g, ax, ay, az, bx, by, bz, ant, fixedLen) {
  if (!_m4) { _m4 = new THREE.Matrix4(); _vA = new THREE.Vector3(); _vY = new THREE.Vector3(); _vZ = new THREE.Vector3(); }
  var dx = bx - ax, dy = by - ay, dz = bz - az;
  var L = Math.hypot(dx, dy, dz) || 0.001;
  _vY.set(dx / L, dy / L, dz / L);
  _vA.set(ant[0], ant[1], 0);
  _vA.addScaledVector(_vY, -_vA.dot(_vY));
  if (_vA.lengthSq() < 1e-7) _vA.set(0, 0, 1).cross(_vY);
  _vA.normalize();
  _vZ.crossVectors(_vA, _vY).normalize();
  _m4.makeBasis(_vA, _vY, _vZ);
  g.quaternion.setFromRotationMatrix(_m4);
  g.position.set(ax, ay, az);
  g.scale.set(1, fixedLen || L, 1);
  return L;
}

Figure.prototype.pose = function (j, ant, extras, grip) {
  var S = w2(j.s), Pv = w2(j.p), H = w2(j.h), E = w2(j.e), W = w2(j.w), K = w2(j.k), F = w2(j.f);
  var up = unit2(sub(S, Pv));

  setBone(this.torso, Pv[0], Pv[1], 0, S[0], S[1], 0, ant);
  /* the pelvis block sits at the base of the spine and is never stretched */
  setBone(this.pelvis, Pv[0] - up[0] * 4.2, Pv[1] - up[1] * 4.2, 0, S[0], S[1], 0, ant, 8.6);

  var nL = Math.hypot(H[0] - S[0], H[1] - S[1]) || 3;
  setBone(this.neck, S[0], S[1], 0, H[0], H[1], 0, ant, Math.max(3.0, nL * 0.88));
  var hd = unit2(sub(H, S));
  var hu = unit2([up[0] + hd[0] * 0.5, up[1] + hd[1] * 0.5]);
  setBone(this.head, H[0], H[1], 0, H[0] + hu[0] * 10, H[1] + hu[1] * 10, 0, ant, 1);

  this.arms.forEach(function (a) {
    var far = a.sign < 0 && extras && extras.arm;
    var ew = far ? w2(extras.arm.e) : E, ww = far ? w2(extras.arm.w) : W;
    var sz = a.sign * SH_Z, ez = a.sign * EL_Z, wz = a.sign * WR_Z;
    /* the pose's wrist point is where the hand meets the bar or floor; the
       actual wrist sits back from it by the depth of the grip */
    var fd = unit2(sub(ww, ew)), back = GRIPY * grip;
    var wr = [ww[0] - fd[0] * back, ww[1] - fd[1] * back];
    setBone(a.ua, S[0], S[1], sz, ew[0], ew[1], ez, ant);
    setBone(a.fa, ew[0], ew[1], ez, wr[0], wr[1], wz, ant);
    setBone(a.hand, ew[0], ew[1], ez, ww[0], ww[1], wz, ant, 1);
    a.hand.position.set(ww[0], ww[1], wz);
    a.hand.userData.setCurl(grip);
    a.shJ.position.set(S[0], S[1], sz);
    a.elJ.position.set(ew[0], ew[1], ez);
    a.wrJ.position.set(wr[0], wr[1], wz);
    a.shJ.quaternion.copy(a.ua.quaternion);
    a.elJ.quaternion.copy(a.ua.quaternion);
    a.wrJ.quaternion.copy(a.fa.quaternion);
  });

  this.legs.forEach(function (g) {
    var far = g.sign < 0 && extras && extras.leg;
    var kw = far ? w2(extras.leg.k) : K, fw = far ? w2(extras.leg.f) : F;
    var pz = g.sign * HIP_Z, kz = g.sign * KN_Z, fz = g.sign * AN_Z;
    setBone(g.th, Pv[0], Pv[1], pz, kw[0], kw[1], kz, ant);
    setBone(g.sh, kw[0], kw[1], kz, fw[0], fw[1], fz, ant);
    setBone(g.foot, kw[0], kw[1], kz, fw[0], fw[1], fz, ant, 1);
    g.foot.position.set(fw[0], fw[1], fz);
    g.knJ.position.set(kw[0], kw[1], kz);
    g.anJ.position.set(fw[0], fw[1], fz);
    g.knJ.quaternion.copy(g.th.quaternion);
    g.anJ.quaternion.copy(g.sh.quaternion);
  });
};

/* ============================================================
   PROPS
   ============================================================ */
var pSteel = null, pDark = null, pPad = null, pBlue = null;
function PM() {
  if (pSteel) return;
  pSteel = new THREE.MeshStandardMaterial({ color: 0x8b919b, roughness: 0.38, metalness: 0.55 });
  pDark = new THREE.MeshStandardMaterial({ color: 0x2a2e36, roughness: 0.65, metalness: 0.2 });
  pPad = new THREE.MeshStandardMaterial({ color: 0x23262d, roughness: 0.85, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  pBlue = new THREE.MeshStandardMaterial({ color: 0x3f8df6, roughness: 0.4, metalness: 0.1 });
}
function tube(x1, y1, z1, x2, y2, z2, r, mat) {
  var a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2);
  var d = b.clone().sub(a), L = d.length() || 0.01;
  var m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 14), mat || pSteel);
  m.castShadow = true;
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
}
function slab(w, h, d, x, y, z, mat) {
  var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat || pDark);
  m.castShadow = true;
  m.position.set(x, y, z); return m;
}
/* a pull-up frame: uprights, feet and a knurled grip bar */
function barFrame(y, half, r, base) {
  base = base || 0;
  PM();
  var g = new THREE.Group();
  var bx = -15;                     /* posts sit behind the athlete */
  g.add(tube(0, y, -half, 0, y, half, r));
  [-1, 1].forEach(function (s) {
    g.add(tube(0, y, s * half, bx, y, s * half, r * 0.9));
    g.add(tube(bx, y, s * half, bx, 1.2 + base, s * half, r * 0.95));
    g.add(tube(bx - 8, 0.9 + base, s * half, bx + 10, 0.9 + base, s * half, r * 0.9));
    g.add(slab(3.2, 1.6, 2.4, bx - 7.6, 0.8 + base, s * half, pDark));
    g.add(slab(3.2, 1.6, 2.4, bx + 9.6, 0.8 + base, s * half, pDark));
  });
  g.add(tube(bx, 1.2 + base, -half, bx, 1.2 + base, half, r * 0.8));
  [-1, 1].forEach(function (s) { g.add(slab(r * 1.5, r * 1.5, 5.5, 0, y, s * (half - 4.2), pPad)); });
  return g;
}
function benchProp(cx, topY, w) {
  PM();
  var g = new THREE.Group();
  g.add(slab(w, 2.4, 20, cx, topY - 1.2, 0, pPad));
  g.add(slab(w - 2, 1.2, 18, cx, topY - 2.8, 0, pDark));
  [-1, 1].forEach(function (s) {
    g.add(tube(cx + s * (w / 2 - 2.5), topY - 3.4, 0, cx + s * (w / 2 - 2.5), 0.4, 0, 0.75));
    g.add(tube(cx + s * (w / 2 - 2.5), 0.5, -7, cx + s * (w / 2 - 2.5), 0.5, 7, 0.7));
  });
  return g;
}
function boxProp(cx, topY, w, h) {
  PM();
  var g = new THREE.Group();
  g.add(slab(w, h, 20, cx, topY - h / 2, 0, pDark));
  g.add(slab(w + 0.6, 0.8, 20.6, cx, topY - 0.4, 0, pPad));
  return g;
}
function arrowUp(x, y, h) {
  PM();
  var g = new THREE.Group();
  g.add(tube(x, y, 0, x, y + h, 0, 0.42, pBlue));
  var hd = new THREE.Mesh(new THREE.ConeGeometry(1.25, 2.6, 12), pBlue);
  hd.position.set(x, y + h + 1.1, 0); g.add(hd);
  return g;
}
function buildProps(pr, j) {
  PM();
  var root = new THREE.Group(), jw, si = 0;
  (pr || []).forEach(function (p) {
    /* each prop in its own group so it can slide under a hand or foot */
    var g = new THREE.Group(); root.add(g);
    if (SURF_PROPS[p]) { g.userData.surf = si++; }
    switch (p) {
      case 'bar': g.add(barFrame(FLOOR_Y - 10, 27, 0.64, -22)); break;
      case 'barMid': g.add(barFrame(FLOOR_Y - 20 + 9, 27, 0.64, -10)); break;   /* tall enough to hang with the knees bent */
      case 'lowbar': {
        /* parallel bars: one each side of the body */
        [-1, 1].forEach(function (s) {
          g.add(tube(-13, FLOOR_Y - 40 + LOWBAR_LIFT, s * 7.4, 13, FLOOR_Y - 40 + LOWBAR_LIFT, s * 7.4, 1.0));
          [-1, 1].forEach(function (q) {
            g.add(tube(q * 11, FLOOR_Y - 40 + LOWBAR_LIFT, s * 7.4, q * 11, 0.9, s * 7.4, 0.95));
          });
          g.add(tube(-12, 0.9, s * 7.4, 12, 0.9, s * 7.4, 0.85));
        });
        break;
      }
      case 'floor': break;
      case 'wall': g.add(slab(1.8, 86, 46, w2(j.w)[0] + 13.5, 43, 0, pDark)); break;
      case 'benchR': g.add(benchProp(w2([98, 58])[0], FLOOR_Y - 58, 30)); break;
      case 'benchR2': g.add(benchProp(w2([87, 53])[0], FLOOR_Y - 53, 42)); break;
      case 'benchL': g.add(benchProp(w2([42, 59])[0], FLOOR_Y - 59, 44)); break;
      case 'benchL2': g.add(benchProp(w2([37, 58])[0], FLOOR_Y - 58, 54)); break;
      case 'declineBox': g.add(boxProp(w2([96, 67])[0], FLOOR_Y - 67, 20, 13)); break;
      case 'stepH': g.add(boxProp(w2([34, 68])[0], FLOOR_Y - 68, 20, 11.5)); break;
      case 'pbox': g.add(boxProp(w2([82, 68])[0], FLOOR_Y - 68, 20, 11.5)); break;
      case 'box': g.add(boxProp(w2([40, 66])[0], FLOOR_Y - 66, 20, 16)); break;
      case 'pole': g.add(tube(w2([30, 0])[0], 0, 0, w2([30, 0])[0], 88, 0, 1.5)); break;
      case 'post': g.add(tube(w2([90, 0])[0], 0, 0, w2([90, 0])[0], 80, 0, 1.3)); break;
      case 'seat': {
        g.add(slab(22, 3, 24, w2([55, 0])[0], FLOOR_Y - 58, 0, pPad));
        g.add(slab(3.4, 28, 22, w2([43, 0])[0], FLOOR_Y - 40, 0, pPad));
        g.add(tube(w2([55, 0])[0], FLOOR_Y - 60, 0, w2([55, 0])[0], 0.6, 0, 1.1));
        g.add(slab(16, 1.2, 16, w2([55, 0])[0], 0.6, 0, pDark));
        break;
      }
      case 'cable': {
        g.add(slab(6, 80, 14, w2([108, 0])[0], 40, 0, pDark));
        jw = w2(j.w);
        /* the cable runs from the pulley to a short straight bar held in
           both fists; both follow the hands every frame */
        var cl = tube(0, 0, 0, 0, 1, 0, 0.3, pDark); cl.userData.cableLine = [w2([106, 5])[0], FLOOR_Y - 5];
        cl.position.set(jw[0], jw[1], 0); g.add(cl);
        var cb = new THREE.Group(); cb.userData.gripBar = 1;
        cb.add(tube(0, 0, -10, 0, 0, 10, 0.55, pSteel));
        [-1, 1].forEach(function (q) { cb.add(tube(0, 0, q * 10, 0, 0, q * 10.8, 0.75, pDark)); });
        cb.position.set(jw[0], jw[1], 0); g.add(cb);
        break;
      }
      case 'wheelA': case 'wheelB': {
        var cx = w2([p === 'wheelA' ? 50 : 24, 0])[0];
        var wh = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 4.6, 20), pDark);
        wh.rotation.x = Math.PI / 2; wh.position.set(cx, 3.4, 0); g.add(wh); g.userData.handAnchor = cx;
        g.add(tube(cx, 3.4, -7, cx, 3.4, 7, 0.75));
        break;
      }
      case 'slider': jw = w2(j.f); g.add(slab(7, 0.7, 7, jw[0] + 1, 0.5, 0, pDark)); break;
      case 'anchor': g.add(slab(12, 4, 16, w2([76, 64])[0], FLOOR_Y - 64, 0, pDark)); g.userData.anchor = [w2([76, 64])[0], FLOOR_Y - 64]; break;
      case 'dbs': {
        jw = w2(j.w);
        /* one dumbbell in each fist, placed on the hand every frame */
        [1, -1].forEach(function (s) {
          var db = new THREE.Group(); db.userData.dumbbell = s > 0 ? 'l' : 'r';
          db.add(tube(0, 0, -3.4, 0, 0, 3.4, 0.55, pSteel));
          [-1, 1].forEach(function (q) {
            var pl = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.9, 18), pDark);
            pl.castShadow = true; pl.rotation.x = Math.PI / 2; pl.position.set(0, 0, q * 4.3); db.add(pl);
          });
          db.position.set(jw[0], jw[1], s * SH_Z); g.add(db);
        });
        break;
      }
      case 'apm': case 'apd': {
        var wj = w2(j.w), kw = w2(j.k), fw = w2(j.f);
        var px = w2([20, 0])[0];
        g.add(slab(4.5, 80, 9, px, 40, 0, pDark));
        g.add(slab(20, 1.4, 22, px + 6, 0.7, 0, pDark));
        g.add(tube(wj[0], wj[1], -17, wj[0], wj[1], 17, 0.64));
        [-1, 1].forEach(function (s) { g.add(slab(1.3, 1.3, 1.6, wj[0], wj[1], s * 16.3, pPad)); });
        /* knee pad: rides under the athlete's real (3D) shins every frame, so
           the knees rest on it instead of sinking into it */
        var padX = (kw[0] + fw[0]) / 2, kp = new THREE.Group();
        kp.add(slab(Math.abs(kw[0] - fw[0]) + 10, 3.2, 15, 0, -1.6, 0, pPad));
        kp.add(tube(px - padX, -4.5 - 1.6, 0, 0, -4.5 - 1.6, 0, 0.8));
        kp.add(arrowUp(15, -7 - 1.6, 9));
        kp.userData.kneePad = true; kp.position.set(padX, Math.min(kw[1], fw[1]) - 1.6, 0);
        g.add(kp);
        break;
      }
      case 'belt': {
        var pw = w2(j.p); g.userData.belt = [pw[0], pw[1]];
        var pl2 = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 2.0, 22), pDark);
        pl2.rotation.x = Math.PI / 2; pl2.position.set(pw[0], pw[1] - 13, 0); g.add(pl2);
        g.add(tube(pw[0], pw[1] - 2, 0, pw[0], pw[1] - 11, 0, 0.22, pDark));
        break;
      }
    }
  });
  return root;
}
var GRIP_PROPS = { bar: 1, barMid: 1, lowbar: 1, pole: 1, apm: 1, apd: 1, cable: 0.45, dbs: 1, post: 0.8, wheelA: 1, wheelB: 1 };
/* hanging from an overhead bar: the replayed clip can drift a few mm from
   the bar between its stored keys, so the whole body is nudged until each
   grip sits exactly on the bar again */
var LAT = {
  wallHsTap: { shift: 0.55, lift: 1, mode: 'tap' }, hsWalkB: { shift: 0.45, lift: 1, mode: 'step' },
  wallHsShiftL: { shift: 0.75 }, wallHsShiftR: { shift: -0.75 }, hsShiftL: { shift: 0.75 }, hsShiftR: { shift: -0.75 }
};
function smooth01c(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function pinToBar(src) {
  var pr = src.pr || [];
  if (!(gripFor(pr) > 0.5) || !/(^|,)(bar|barMid|apm)(,|$)/.test(pr.join(',')) || pr.indexOf('lowbar') >= 0 || !R.fig || !R.fig.rig) return;
  var bars = [];
  R.props.updateMatrixWorld(true);
  R.props.traverse(function (o) {
    if (!o.isMesh || !o.geometry || o.geometry.type !== 'CylinderGeometry') return;
    var ax = new THREE.Vector3(0, 1, 0).applyQuaternion(o.getWorldQuaternion(new THREE.Quaternion()));
    if (Math.abs(ax.z) < 0.99 || o.geometry.parameters.radiusTop > 1.2) return;
    bars.push(o.getWorldPosition(new THREE.Vector3()));
  });
  if (!bars.length) return;
  var r = R.fig.rig, br = r.barR || 0.64, dx = 0, dy = 0, n = 0;
  ['hand-l', 'hand-r'].forEach(function (nm) {
    var B = r.byName[nm], e = B.bone.matrix.elements, L = B.len || 2.6;
    var cx = e[12] + e[4] * L * 0.8 + e[0] * (br + 0.6), cy = e[13] + e[5] * L * 0.8 + e[1] * (br + 0.6);
    var best = null; bars.forEach(function (b) { var d = Math.hypot(b.x - cx, b.y - cy); if (!best || d < best.d) best = { d: d, b: b }; });
    if (best && best.d < 3) { dx += best.b.x - cx; dy += best.b.y - cy; n++; }
  });
  if (!n) return;
  dx /= n; dy /= n;
  r.bones.forEach(function (bn) { bn.matrix.elements[12] += dx; bn.matrix.elements[13] += dy; bn.matrixWorld.copy(bn.matrix); });
}
function gripFor(pr) {
  var g = 0;
  (pr || []).forEach(function (p) { if (GRIP_PROPS[p]) g = Math.max(g, GRIP_PROPS[p]); });
  return g;
}

/* ============================================================
   SCENE
   ============================================================ */
var R = null;
function makeRenderer(canvas) {
  var o = { antialias: true, alpha: true, powerPreference: 'high-performance' };
  if (canvas) o.canvas = canvas;
  var renderer = new THREE.WebGLRenderer(o);
  renderer.setPixelRatio(1);
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  if ('toneMapping' in renderer) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.98; }
  renderer.shadowMap.enabled = !global.__noShadow;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  return renderer;
}
function boot() {
  initPalette();
  var renderer = makeRenderer(null);
  renderer.setSize(512, 512, false);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(28, 1, 1, 700);

  scene.add(new THREE.HemisphereLight(0xf2f6ff, 0x3c4048, 0.5));
  var key = new THREE.DirectionalLight(0xffffff, 2.6); key.position.set(34, 48, 44); scene.add(key); scene.add(key.target);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  var sc0 = key.shadow.camera; sc0.left = -40; sc0.right = 40; sc0.top = 40; sc0.bottom = -40; sc0.near = 1; sc0.far = 220;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.35; key.shadow.radius = 3;
  var fill = new THREE.DirectionalLight(0xdce8ff, 0.45); fill.position.set(-48, 14, 30); scene.add(fill);
  var rim = new THREE.DirectionalLight(0xffffff, 0.95); rim.position.set(-18, 34, -46); scene.add(rim);


  var fig = new Figure();
  scene.add(fig.root);

  /* soft contact shadow */
  var sc = document.createElement('canvas'); sc.width = sc.height = 128;
  var sx = sc.getContext('2d');
  var grd = sx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grd.addColorStop(0, 'rgba(0,0,0,.42)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  sx.fillStyle = grd; sx.fillRect(0, 0, 128, 128);
  var shTex = new THREE.CanvasTexture(sc);
  var ground = new THREE.Mesh(new THREE.PlaneGeometry(120, 70),
    new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.renderOrder = -2;
  scene.add(ground);
  /* real cast shadow on the floor */
  var catcher = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShadowMaterial({ opacity: 0.22 }));
  catcher.rotation.x = -Math.PI / 2; catcher.receiveShadow = true; catcher.renderOrder = -1;
  ground.add(catcher); catcher.rotation.x = 0; catcher.position.set(0, 0, -0.03);

  var props = new THREE.Group(); scene.add(props);
  R = { renderer: renderer, scene: scene, camera: camera, fig: fig, proc: fig, ground: ground, props: props, key: key, fill: fill, rim: rim };
  loadBody(function (data) {
    var hf = new HumanFigure(data);
    R.scene.add(hf.root);
    R.proc.root.visible = false;
    R.fig = hf;
    R.human = true;
    mounts.forEach(function (m) { m.done = false; });
  });
}

/* flat tops a hand or foot can rest on, matching the props drawn below */
var LOWBAR_LIFT = 7;
var SURF_PROPS = { benchR: 1, benchR2: 1, benchL: 1, benchL2: 1, declineBox: 1, stepH: 1, pbox: 1, box: 1 };
function surfacesFor(pr) {
  var out = [];
  function add(cx, top, w) { out.push({ x0: cx - w / 2, x1: cx + w / 2, y: top, i: out.length }); }
  (pr || []).forEach(function (p) {
    if (p === 'benchR') add(w2([98, 58])[0], FLOOR_Y - 58, 30);
    else if (p === 'benchR2') add(w2([87, 53])[0], FLOOR_Y - 53, 42);
    else if (p === 'benchL') add(w2([42, 59])[0], FLOOR_Y - 59, 44);
    else if (p === 'benchL2') add(w2([37, 58])[0], FLOOR_Y - 58, 54);
    else if (p === 'declineBox') add(w2([96, 67])[0], FLOOR_Y - 67, 20);
    else if (p === 'stepH') add(w2([34, 68])[0], FLOOR_Y - 68, 20);
    else if (p === 'pbox') add(w2([82, 68])[0], FLOOR_Y - 68, 20);
    else if (p === 'box') add(w2([40, 66])[0], FLOOR_Y - 66, 20);
  });
  return out;
}
function moveBox(m, fr) {
  var b = [1e9, -1e9, 1e9, -1e9];
  function add(p) { var q = w2(p); b[0] = Math.min(b[0], q[0]); b[1] = Math.max(b[1], q[0]); b[2] = Math.min(b[2], q[1]); b[3] = Math.max(b[3], q[1]); }
  if (m.clip) {
    m.clip.segs.forEach(function (sg) { sg.st.forEach(function (st) { for (var n in st.J) add(st.J[n]); }); });
  } else {
    fr.forEach(function (f) { for (var n in f.j) add(f.j[n]); });
  }
  fr.forEach(function (f) { var ex = parseExtras(f.x); if (ex && ex.arm) { add(ex.arm.e); add(ex.arm.w); } if (ex && ex.leg) { add(ex.leg.k); add(ex.leg.f); } });
  var pad = 8; b[0] -= pad; b[1] += pad; b[2] -= pad; b[3] += pad;
  return b;
}
function unionPr(a, b) { var o = (a || []).slice(); b.forEach(function (p) { if (o.indexOf(p) < 0) o.push(p); }); return o; }
function setProps(pr, j) {
  var h = R.props;
  /* rebuild only when the equipment really changes, not on every frame */
  var dyn = (pr || []).some(function (p) { return p === 'wall' || p === 'slider' || p === 'dbs' || p === 'belt' || p === 'cable' || p === 'wheelA' || p === 'wheelB' || p === 'lowbar' || p === 'seat' || p === 'anchor'; });
  var sig = (pr || []).join(',') + (dyn ? '|' + [j.w, j.k, j.p, j.f].map(function (q) { return Math.round(q[0] / 2) + ',' + Math.round(q[1] / 2); }).join(';') : '');
  var shift = (R.fig && R.fig.propShift) || {};
  if (h.userData.sig === sig) { applyPropShift(h, shift); return; }
  h.userData.sig = sig;
  while (h.children.length) {
    h.children[0].traverse(function (c) { if (c.geometry) c.geometry.dispose(); });
    h.remove(h.children[0]);
  }
  h.add(buildProps(pr, j));
  applyPropShift(h, shift);
}
function applyPropShift(h, shift) {
  var root = h.children[0]; if (!root) return;
  root.children.forEach(function (g) {
    var k = g.userData.surf; g.position.x = (k != null && shift[k]) ? shift[k] : 0;
    var an = g.userData.anchor, at = R.fig && R.fig.anchorAt;
    if (an && at) g.position.set(at.x - an[0], at.y + 2.9 - an[1], 0);
    if (g.userData.handAnchor != null && R.fig && R.fig.handsX != null) g.position.x = R.fig.handsX - g.userData.handAnchor;
    /* dip belt: the chain and plate hang from the hips every frame, so the
       weight travels with the body instead of floating where it started */
    if (g.userData.belt && R.fig && R.fig.rig && R.fig.rig.byName.pelvis && R.fig.mesh) {
      R.fig.mesh.updateMatrixWorld(true);
      var pv = new THREE.Vector3().setFromMatrixPosition(R.fig.rig.byName.pelvis.bone.matrixWorld);
      g.parent.updateMatrixWorld(true); g.parent.worldToLocal(pv);
      g.position.set(pv.x - g.userData.belt[0] + 0.6, pv.y - g.userData.belt[1] + 2.2, 0);
    }
    /* hand-held equipment follows the fists */
    if (R.fig && R.fig.rig && R.fig.mesh) {
      var rg = R.fig.rig, _gp = null;
      var gripW = function (sx) {
        var hb = rg.byName['hand-' + sx]; if (!hb) return null;
        R.fig.mesh.updateMatrixWorld(true);
        var c;
        if (rg.gripLocal && rg.gripLocal[sx]) c = rg.gripLocal[sx].clone().applyMatrix4(hb.bone.matrixWorld);
        else {
          c = new THREE.Vector3(); var n = 0;
          ['f22', 'f32', 'f42', 'f21', 'f31', 'f41'].forEach(function (b) { var bb = rg.byName[b + '-' + sx]; if (bb) { c.add(new THREE.Vector3().setFromMatrixPosition(bb.bone.matrixWorld)); n++; } });
          if (!n) return null; c.multiplyScalar(1 / n);
          var hp = new THREE.Vector3().setFromMatrixPosition(hb.bone.matrixWorld); c.lerp(hp, 0.18);
        }
        return c;
      };
      g.children.forEach(function (c) {
        if (c.userData.dumbbell) {
          var w = gripW(c.userData.dumbbell); if (!w) return;
          g.updateMatrixWorld(true); c.position.copy(g.worldToLocal(w.clone()));
        }
        if (c.userData.gripBar) {
          var a = gripW('l'), b = gripW('r'); if (!a || !b) return;
          g.updateMatrixWorld(true); var la = g.worldToLocal(a.clone()), lb = g.worldToLocal(b.clone());
          c.position.copy(la).add(lb).multiplyScalar(0.5);
          var dz = lb.clone().sub(la); if (dz.lengthSq() > 1e-6) c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dz.normalize().multiplyScalar(dz.z < 0 ? -1 : 1));
          _gp = c.position.clone();
        }
      });
      g.children.forEach(function (c) {
        if (!c.userData.cableLine || !_gp) return;
        var P0 = new THREE.Vector3(c.userData.cableLine[0], c.userData.cableLine[1], 0), dd = _gp.clone().sub(P0), L = dd.length() || 0.01;
        c.position.copy(P0).addScaledVector(dd, 0.5); c.scale.set(1, L, 1);
        c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize());
      });
    }
    g.traverse(function (c) {
      if (!c.userData.kneePad || !R.fig || !R.fig.partMin || !R.human) return;
      var a = R.fig.partMin('shin-l'), b = R.fig.partMin('shin-r'), fa = R.fig.partMin('foot-l'), fb = R.fig.partMin('foot-r');
      c.position.set((a.x + b.x) / 2 - g.position.x, Math.min(a.y, b.y, fa.y, fb.y) - 0.05 - g.position.y, 0);
    });
  });
}

var VIEWS = { hands: [Math.PI / 2, 1.0], q: [0.40, 0.09], side: [0.0, 0.05], front: [Math.PI / 2, 0.06], back: [-Math.PI / 2, 0.06], top: [0.0, 1.32], under: [0.0, -1.05] };
function frame(j, extras, view, spin, aspect, tilt, antN, box, fixedHeading, zm) {
  var minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  var handsView = view === 'hands';
  if (box && !handsView) { minX = box[0]; maxX = box[1]; minY = box[2]; maxY = box[3]; }
  else {
    /* the hand-position view frames the hands, arms and shoulders only */
    var pts = (handsView ? [j.h, j.s, j.e, j.w] : [j.h, j.s, j.e, j.w, j.p, j.k, j.f]).map(w2);
    if (extras && extras.arm) { pts.push(w2(extras.arm.e), w2(extras.arm.w)); }
    if (extras && extras.leg) { pts.push(w2(extras.leg.k), w2(extras.leg.f)); }
    pts.forEach(function (p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
  }
  var pad = handsView ? 3 : box ? 0 : 8;
  minX -= pad; maxX += pad; minY -= pad; maxY += pad;
  var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  var v = VIEWS[view] || VIEWS.q;
  /* views follow the athlete: 'front' looks at the face, 'back' at the back */
  var Sx = w2(j.s)[0], Px = w2(j.p)[0];
  var heading = fixedHeading || (antN && Math.abs(antN[0]) > 0.5 ? (antN[0] >= 0 ? 1 : -1) : ((Sx - Px) >= 0 ? 1 : -1));
  var az0 = heading > 0 ? v[0] : -v[0];
  var az = az0 + (spin || 0), el = Math.max(-1.36, Math.min(1.42, v[1] + (tilt || 0)));
  var depth = 19;
  if (handsView && R.fig && R.fig.rig) {
    /* as wide as the hands actually are, so they fill the picture */
    var zm2 = 0, xs = [];
    ['hand-l', 'hand-r', 'uarm-l', 'uarm-r'].forEach(function (nm) { var e = R.fig.rig.byName[nm].bone.matrixWorld.elements; zm2 = Math.max(zm2, Math.abs(e[14])); xs.push(e[12]); });
    depth = zm2 * 2 + 3;
    minX = Math.min.apply(null, xs) - 6; maxX = Math.max.apply(null, xs) + 6;
    var hl = R.fig.rig.byName['hand-l'].bone.matrixWorld.elements, hr = R.fig.rig.byName['hand-r'].bone.matrixWorld.elements;
    var hs2 = [hl, hr], ymin = Math.min(hl[13], hr[13]);
    hs2 = hs2.filter(function (e) { return e[13] < ymin + 2.5; });     /* the hands on the floor (not one resting on the back) */
    cx = hs2.reduce(function (a, e) { return a + e[12]; }, 0) / hs2.length; cy = ymin + 1.5;
    /* look from beyond the hands, back toward the body */
    var pel = R.fig.rig.byName.pelvis.bone.matrixWorld.elements[12];
    az = (cx >= pel ? 1 : -1) * Math.PI / 2 + (spin || 0);
    var hw = Math.abs(hl[14] - hr[14]);
    if (hw < 6 || hs2.length < 2) {
      /* hands close together under the chest: look in low from the side so
         the body does not hide them */
      az = (cx >= pel ? 1 : -1) * 1.0 + (spin || 0); el = 0.42; depth = 18;
    }
    minY = cy - 4; maxY = cy + 4;
  }
  var spanX = handsView ? Math.max(28, depth * 1.2) : Math.max(18, (maxX - minX) * Math.abs(Math.cos(az)) + depth * Math.abs(Math.sin(az)));
  var spanY = handsView ? Math.max(20, depth * 0.85)
    : Math.max(22, (maxY - minY) * Math.abs(Math.cos(el)) + (depth + 8) * Math.abs(Math.sin(el)));
  var tanV = Math.tan(R.camera.fov * Math.PI / 360), asp = aspect || 1.4;
  var dist = Math.max(spanY / 2 / tanV, spanX / 2 / (tanV * asp)) * 1.03;
  /* looking along a long body (front/back of a plank): back off so the near
     end isn't blown up by perspective */
  dist += Math.abs(Math.sin(az)) * Math.abs(Math.cos(el)) * (maxX - minX) * 0.45;
  /* zoom: move in towards the look point, and slide across the picture */
  var z = zm && zm.z > 1 ? zm.z : 1, tx = cx, ty = cy, tz = 0;
  dist /= z;
  if (zm && zm.focus && R.fig && R.fig.rig && R.fig.rig.byName[zm.focus]) {
    /* (test tool) look straight at one bone */
    var fe = R.fig.rig.byName[zm.focus].bone.matrixWorld.elements; tx = fe[12]; ty = fe[13]; tz = fe[14];
    if (R.fig.root && R.fig.root.scale.z < 0) tz = -tz;
  } else if (z > 1) {
    var rx = Math.cos(az), rz = -Math.sin(az);                      /* camera right */
    var ux = -Math.sin(az) * Math.sin(el), uy = Math.cos(el), uz = -Math.cos(az) * Math.sin(el);   /* camera up */
    tx += rx * zm.px + ux * zm.py; ty += uy * zm.py; tz += rz * zm.px + uz * zm.py;
  }
  R.camera.position.set(
    tx + Math.sin(az) * Math.cos(el) * dist,
    ty + Math.sin(el) * dist,
    tz + Math.cos(az) * Math.cos(el) * dist
  );
  R.camera.lookAt(tx, ty, tz);
  R.camera.near = Math.max(0.3, dist * 0.08); R.camera.far = dist * 3 + 200;
  R.camera.updateProjectionMatrix();
  if (zm) { zm.wpp = 2 * dist * tanV; zm.span = Math.max(spanX, spanY); }   /* world units across the picture height */
}

/* ---------- which way the chest faces ---------- */
var FACE_OVERRIDE = {
  catUp: 'down', cowDown: 'down', child: 'down', wristRockA: 'down', wristRockB: 'down', abStandIn: 'down', abStandOut: 'down',
  neckA: 'right', neckB: 'right', doorA: 'right', doorB: 'right',
  hollow: 'up', hollow2: 'up', hollowTuck: 'up', dragon: 'up', dragonDown: 'up',
  dragonLow: 'up', dragonFlat: 'up', bridgeDown: 'up', bridgeUp: 'up',
  sliderOut: 'up', sliderIn: 'up', germanHang: 'up', bl: 'down', tuckBL: 'down', mannaTuck: 'up', mannaStraddle: 'up', mannaFull: 'up',
  pushup: 'hands', pushBottom: 'hands', pushSag: 'hands', plank: 'hands',
  lean: 'hands', leanBottom: 'hands', planche: 'hands', plancheBottom: 'hands',
  tuckPl: 'hands', tuckPlBottom: 'hands', advTuckPl: 'hands', advTuckPlBottom: 'hands',
  ftTuckPl: 'hands', crow: 'hands', elbowLever: 'hands', elbowLeverFwd: 'hands',
  sidePlank: 'hands', abWheel: 'hands', abWheelOut: 'hands', clapAir: 'hands',
  declinePU: 'hands', declinePUBottom: 'hands', inclinePU: 'hands', inclinePUBottom: 'hands',
  bentTuck: 'hands', bentPlanche: 'hands',
  pike: 'hands', pikeBottom: 'hands', fePike: 'hands', fePikeBottom: 'hands',
  nordicTop: 'hands', nordicMid: 'hands', nordicLow: 'hands'
};
function anterior(j, poseName) {
  var S = w2(j.s), Pv = w2(j.p), H = w2(j.h), W = w2(j.w);
  var u = unit2(sub(S, Pv)), n = unit2(perp(u));
  var mode = FACE_OVERRIDE[poseName];
  if (mode === 'up') return (n[1] >= 0) ? n : [-n[0], -n[1]];
  if (mode === 'down') return (n[1] <= 0) ? n : [-n[0], -n[1]];
  if (mode === 'right') return n[0] >= 0 ? n : [-n[0], -n[1]];
  if (mode === 'hands') {
    var side = dot2(sub(W, S), n);
    if (Math.abs(side) > 0.6) return side > 0 ? n : [-n[0], -n[1]];
    return (n[1] <= 0) ? n : [-n[0], -n[1]];
  }
  var hd = sub(H, S), pc = dot2(hd, n);
  if (Math.abs(pc) > 0.3 * (len2(hd) || 1)) return pc > 0 ? n : [-n[0], -n[1]];
  var s2 = dot2(sub(W, S), n);
  if (Math.abs(s2) > 0.6) return s2 > 0 ? n : [-n[0], -n[1]];
  return n[0] >= 0 ? n : [-n[0], -n[1]];
}
function parseExtras(x) {
  if (!x || !x.length) return null;
  var out = {}, seg = [];
  x.forEach(function (s) {
    var A = [s[0], s[1]], B = [s[2], s[3]];
    if (s[4] === 'a') { out.arm = out.arm || {}; out.arm.e = B; }
    else if (s[4] === 'f') { out.arm = out.arm || {}; out.arm.w = B; if (!out.arm.e) out.arm.e = A; }
    else seg.push([A, B]);
  });
  if (seg.length) out.leg = { k: seg[0][1], f: seg[1] ? seg[1][1] : seg[0][1] };
  if (out.arm && !out.arm.w) out.arm.w = out.arm.e;
  return (out.arm || out.leg) ? out : null;
}

/* ============================================================
   MOUNTS
   ============================================================ */
var mounts = [], io = null;
/* safety net: if a body part would jump between two animation frames, ease
   it there over a few frames instead of popping */
var _ep, _eq, _es, _tp2, _tq, _ts;
function easeJumps(m) {
  var bones = R.fig.rig.bones;
  if (!_ep) { _ep = new THREE.Vector3(); _eq = new THREE.Quaternion(); _es = new THREE.Vector3(); _tp2 = new THREE.Vector3(); _tq = new THREE.Quaternion(); _ts = new THREE.Vector3(); }
  var prev = m._bones, now = performance.now();
  if (!prev || prev.length !== bones.length || now - (m._bt || 0) > 250) {
    m._bones = bones.map(function (b) { return b.matrix.clone(); }); m._bt = now; return;
  }
  var maxD = 0;
  for (var i = 0; i < bones.length; i++) {
    var a = prev[i].elements, b = bones[i].matrix.elements;
    maxD = Math.max(maxD, Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]));
  }
  var k = maxD > 2.2 ? 0.34 : 1;
  for (var j = 0; j < bones.length; j++) {
    if (k < 1) {
      prev[j].decompose(_ep, _eq, _es); bones[j].matrix.decompose(_tp2, _tq, _ts);
      _ep.lerp(_tp2, k); _eq.slerp(_tq, k); _es.lerp(_ts, k);
      bones[j].matrix.compose(_ep, _eq, _es); bones[j].matrixWorld.copy(bones[j].matrix);
    }
    prev[j].copy(bones[j].matrix);
  }
  m._bt = now;
}
/* studio lighting that turns with the camera: key from upper front-right,
   cool fill from the left, rim from behind */
function aimLights() {
  if (!R.key) return;
  var c = new THREE.Vector3();
  if (R.fig && R.fig.rig) c.copy(R.fig.rig.worldOf('spine', R.fig.rig.byName['spine'].head));
  var d = R.camera.position.clone().sub(c); d.y = 0;
  if (d.lengthSq() < 1e-6) d.set(0, 0, 1);
  d.normalize();
  var side = new THREE.Vector3(d.z, 0, -d.x);
  function put(L, fwd, rt, up, dist) {
    L.position.copy(c).addScaledVector(d, fwd * dist).addScaledVector(side, rt * dist).add(new THREE.Vector3(0, up * dist, 0));
    if (L.target) { L.target.position.copy(c); L.target.updateMatrixWorld(); }
  }
  put(R.key, 0.38, -0.82, 0.95, 70);
  put(R.fill, 0.7, 0.75, 0.1, 60);
  put(R.rim, -0.9, 0.35, 0.6, 60);
}
/* any piece of equipment between the camera and the athlete turns see-through */
var _ray, _box, _hit, _tp;
function fadeOccluders(instant) {
  if (!R.props || !R.fig) return;
  if (!_ray) { _ray = new THREE.Ray(); _box = new THREE.Box3(); _hit = new THREE.Vector3(); _tp = new THREE.Vector3(); }
  var pts = [];
  if (R.fig.rig) {
    ['pelvis', 'spine', 'chest', 'head', 'thigh-l', 'thigh-r', 'shin-l', 'shin-r', 'uarm-l', 'uarm-r'].forEach(function (nm) {
      var b = R.fig.rig.byName[nm]; if (!b) return;
      var wp = R.fig.rig.worldOf(nm, b.head.clone().lerp(b.tail, 0.5));
      if (R.fig.mesh) { R.fig.mesh.updateMatrixWorld(true); wp.applyMatrix4(R.fig.mesh.matrixWorld); }   /* mirrored reps included */
      pts.push(wp);
    });
  } else if (R.fig.root) {
    var bb = new THREE.Box3().setFromObject(R.fig.root); pts.push(bb.getCenter(new THREE.Vector3()));
  }
  if (!pts.length) return;
  R.camera.updateMatrixWorld();
  var cp = R.camera.position;
  R.props.updateMatrixWorld(true);
  R.props.traverse(function (o) {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    _box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).expandByScalar(0.3);
    var block = 0;
    for (var i = 0; i < pts.length; i++) {
      _tp.copy(pts[i]).sub(cp); var dist = _tp.length(); _tp.normalize();
      _ray.set(cp, _tp);
      if (_ray.intersectBox(_box, _hit) && _hit.distanceTo(cp) < dist - 1.5 && !_box.containsPoint(pts[i])) block++;
    }
    var ud = o.userData;
    if (!ud.mat0) ud.mat0 = o.material;
    /* fade in when it clearly blocks the body, back out only once it clearly doesn't */
    if (block >= 1) ud.want = 1; else ud.want = 0;
    var f = ud.fa || 0, tgt = ud.want || 0;
    f = (instant || ud.fa == null) ? tgt : f + (tgt - f) * 0.18;   /* rebuilt equipment starts already faded */ if (Math.abs(f - tgt) < 0.02) f = tgt; ud.fa = f;
    if (f > 0) {
      if (!ud.matF) { var mf = ud.mat0.clone(); mf.transparent = true; mf.depthWrite = false; ud.matF = mf; }
      ud.matF.opacity = 1 - 0.86 * f; o.material = ud.matF; o.renderOrder = 2;
    } else { o.material = ud.mat0; o.renderOrder = 0; }
  });
}
function observe(m) {
  if (!global.IntersectionObserver) { m.visible = true; return; }
  if (!io) io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var mm = mounts.find(function (x) { return x.canvas === e.target; });
      if (mm) mm.visible = e.isIntersecting;
    });
  }, { rootMargin: '140px' });
  io.observe(m.canvas);
}
function drawTo(m) {
  var cvs = m.canvas;
  /* animated views draw at up to 1.5x (smooth on phones); stills at up to 2x */
  var dpr = Math.min(global.devicePixelRatio || 1, global.__dprCap || (m.still ? 2 : 1.5));
  var w = Math.max(32, Math.round((cvs.clientWidth || 300) * dpr));
  var h = Math.max(32, Math.round((cvs.clientHeight || 220) * dpr));
  R.camera.aspect = w / h; R.camera.updateProjectionMatrix();
  try { fadeOccluders(m.still || LIVE.owner !== m); } catch (e) { }
  try { aimLights(); } catch (e) { }
  if (LIVE.owner === m && LIVE.renderer) {
    /* the figure on screen: drawn straight by the one live renderer that sits
       over this canvas (no copy, no new WebGL context per exercise) */
    placeLive(m);
    var lw = Math.max(32, Math.round((cvs.clientWidth || 300) * LIVE.dpr)), lh = Math.max(32, Math.round((cvs.clientHeight || 220) * LIVE.dpr));
    R.camera.aspect = lw / lh; R.camera.updateProjectionMatrix();
    if (LIVE.el.width !== lw || LIVE.el.height !== lh) LIVE.renderer.setSize(lw, lh, false);
    LIVE.renderer.render(R.scene, R.camera);
    firstDraw(m);
    return;
  }
  if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h; }
  if (R.renderer.domElement.width !== w || R.renderer.domElement.height !== h) R.renderer.setSize(w, h, false);
  var _r0 = performance.now();
  R.renderer.render(R.scene, R.camera);
  if (global.__perf) global.__perf.r = (global.__perf.r || 0) + performance.now() - _r0;
  var ctx = cvs.getContext('2d'); cvs.__2d = 1;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(R.renderer.domElement, 0, 0, w, h);
  firstDraw(m);
}
function firstDraw(m) { if (!m.drawn) { m.drawn = true; if (m.onReady) try { m.onReady(); } catch (e) { } } }

/* ---------- the one live renderer ----------
   A single WebGL canvas is laid over whichever animated figure is on screen.
   Moving between exercises re-uses it, so there is no new context and no
   shader recompiling each time. Any other animated figure visible at the
   same moment is drawn through the shared still renderer instead. */
var LIVE = { renderer: null, el: null, owner: null, dpr: 1.5, shadows: true, slow: 0, fast: 0, lastT: 0 };
function makeLive() {
  try {
    var r = makeRenderer(null);
    r.domElement.className = 'fig3d-live';
    r.domElement.setAttribute('aria-hidden', 'true');
    var st = r.domElement.style;
    st.position = 'absolute'; st.pointerEvents = 'none'; st.display = 'block';
    r.domElement.addEventListener('webglcontextlost', function (e) { e.preventDefault(); dropLive(); LIVE.lost = true; }, false);
    LIVE.renderer = r; LIVE.el = r.domElement;
    LIVE.dpr = Math.min(global.devicePixelRatio || 1, global.__dprCap || 1.5);
    /* phones: no real-time shadow pass (the soft floor shadow stays). Decided
       once, up front: switching it later recompiles shaders and stalls */
    var coarse = global.matchMedia && global.matchMedia('(pointer: coarse)').matches;
    r.shadowMap.enabled = !coarse && !global.__noShadow;
    try { r.setSize(64, 64, false); r.compile(R.scene, R.camera); } catch (e) { }
  } catch (e) { LIVE.renderer = null; LIVE.failed = true; }
}
function dropLive() {
  if (LIVE.el && LIVE.el.parentNode) LIVE.el.parentNode.removeChild(LIVE.el);
  if (LIVE.renderer) { try { LIVE.renderer.dispose(); } catch (e) { } }
  LIVE.renderer = null; LIVE.el = null; LIVE.owner = null;
}
function claimLive(m) {
  if (LIVE.owner === m) return true;
  if (!LIVE.renderer && !LIVE.failed) makeLive();
  if (!LIVE.renderer) return false;
  var host = m.canvas.parentNode; if (!host) return false;
  if (global.getComputedStyle && getComputedStyle(host).position === 'static') host.style.position = 'relative';
  if (LIVE.owner && LIVE.owner.canvas.isConnected) LIVE.owner.done = false;
  LIVE.owner = m;
  host.insertBefore(LIVE.el, m.canvas.nextSibling);
  if (m.canvas.__2d) { var c = m.canvas.getContext('2d'); c.clearRect(0, 0, m.canvas.width, m.canvas.height); }
  return true;
}
function releaseLive(m) {
  if (LIVE.owner !== m) return;
  LIVE.owner = null;
  if (LIVE.el && LIVE.el.parentNode) LIVE.el.parentNode.removeChild(LIVE.el);
}
function placeLive(m) {
  var c = m.canvas, st = LIVE.el.style;
  var l = c.offsetLeft + 'px', t = c.offsetTop + 'px', w = c.clientWidth + 'px', h = c.clientHeight + 'px';
  if (st.left !== l) st.left = l; if (st.top !== t) st.top = t;
  if (st.width !== w) st.width = w; if (st.height !== h) st.height = h;
}
/* keep 60 fps: if frames run long, first drop the shadow pass, then
   resolution, then the frame rate; recover when there is headroom */
function adaptLive(dt) {
  if (!LIVE.renderer || document.hidden) return;
  if (dt > 24 && dt < 200) { LIVE.slow++; LIVE.fast = 0; } else if (dt < 18) { LIVE.fast++; LIVE.slow = Math.max(0, LIVE.slow - 1); }
  if (LIVE.slow > 40) {
    LIVE.slow = 0;
    if (LIVE.dpr > 1) LIVE.dpr = Math.max(1, LIVE.dpr - 0.25);
    else LIVE.half = true;
  }
  if (LIVE.fast > 600 && LIVE.half) { LIVE.half = false; LIVE.fast = 0; }
}
/* blend two poses the way a body moves: by joint angles (hip, knee,
   shoulder, elbow, neck), not by sliding joint positions in straight lines,
   which folds limbs through themselves mid-movement */
function _wrap(x) { while (x > Math.PI) x -= 2 * Math.PI; while (x <= -Math.PI) x += 2 * Math.PI; return x; }
function _band(x) { while (x > 1.5 * Math.PI) x -= 2 * Math.PI; while (x <= -0.5 * Math.PI) x += 2 * Math.PI; return x; }
function _ang(v) { return Math.atan2(v[1], v[0]); }
function poseAngles(J, ant) {
  var P = w2(J.p), S = w2(J.s), H = w2(J.h), E = w2(J.e), W = w2(J.w), K = w2(J.k), F = w2(J.f);
  var aT = _ang(sub(S, P)), down = aT + Math.PI;
  var pd = [-Math.sin(down), Math.cos(down)];
  var sg = (pd[0] * ant[0] + pd[1] * ant[1]) >= 0 ? 1 : -1;
  var aK0 = _ang(sub(K, P)), aE0 = _ang(sub(E, S));
  return { P: P, sg: sg, aT: aT, lT: len2(sub(S, P)),
    aH: _wrap(_ang(sub(H, S)) - aT), lH: len2(sub(H, S)),
    aK: _band((aK0 - down) * sg), lK: len2(sub(K, P)),
    aF: _band(-(_ang(sub(F, K)) - aK0) * sg), lF: len2(sub(F, K)),
    aE: _band((aE0 - down) * sg), lE: len2(sub(E, S)),
    aW: _band((_ang(sub(W, E)) - aE0) * sg), lW: len2(sub(W, E)) };
}
function fromAngles(q) {
  function at(o, a, l) { return [o[0] + Math.cos(a) * l, o[1] + Math.sin(a) * l]; }
  function v2w(p) { return [p[0] + MID_X, FLOOR_Y - p[1]]; }
  var down = q.aT + Math.PI;
  var S = at(q.P, q.aT, q.lT), H = at(S, q.aT + q.aH, q.lH);
  var aK0 = down + q.aK * q.sg, K = at(q.P, aK0, q.lK), F = at(K, aK0 - q.aF * q.sg, q.lF);
  var aE0 = down + q.aE * q.sg, E = at(S, aE0, q.lE), W = at(E, aE0 + q.aW * q.sg, q.lW);
  return { p: v2w(q.P), s: v2w(S), h: v2w(H), k: v2w(K), f: v2w(F), e: v2w(E), w: v2w(W) };
}
function blendPose(a, b, u) {
  var lin = function () {
    var j = {}; ['h', 's', 'e', 'w', 'p', 'k', 'f'].forEach(function (k) { var A = a.j[k], B = b.j[k] || A; j[k] = [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]; });
    return j;
  };
  if (u <= 0) return a.j; if (u >= 1) return b.j;
  try {
    var qa = poseAngles(a.j, anterior(a.j, a.name)), qb = poseAngles(b.j, anterior(b.j, b.name));
    if (qa.sg !== qb.sg) return lin();
    var L = function (x, y) { return x + (y - x) * u; };
    var q = { P: [L(qa.P[0], qb.P[0]), L(qa.P[1], qb.P[1])], sg: qa.sg,
      aT: qa.aT + _wrap(qb.aT - qa.aT) * u, lT: L(qa.lT, qb.lT),
      aH: qa.aH + _wrap(qb.aH - qa.aH) * u, lH: L(qa.lH, qb.lH) };
    ['K', 'F', 'E', 'W'].forEach(function (k) {
      var x = qa['a' + k], y = qb['a' + k], d = _wrap(y - x);
      /* short swings take the short way; big ones go through the front */
      q['a' + k] = Math.abs(d) < 2.6 ? x + d * u : L(x, y);
      q['l' + k] = L(qa['l' + k], qb['l' + k]);
    });
    var j = fromAngles(q), jl = lin();
    /* a hand or foot that stays put (bar, floor, bench) stays pinned; the
       elbow / knee bends to reach it, on the same side as the blended pose */
    function pin(root, mid, end) {
      var A0 = a.j[end], B0 = b.j[end] || A0;
      if (Math.hypot(A0[0] - B0[0], A0[1] - B0[1]) > 3) return;
      var R0 = j[root], T = jl[end], M = j[mid];
      var l1 = Math.hypot(M[0] - R0[0], M[1] - R0[1]), l2 = Math.hypot(j[end][0] - M[0], j[end][1] - M[1]);
      var dx = T[0] - R0[0], dy = T[1] - R0[1], d = Math.hypot(dx, dy) || 1e-6;
      d = Math.min(d, l1 + l2 - 1e-3); d = Math.max(d, Math.abs(l1 - l2) + 1e-3);
      var ux = dx / Math.hypot(dx, dy || 1e-9), uy = dy / Math.hypot(dx, dy || 1e-9);
      var xa = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - xa * xa));
      var side = ((M[0] - R0[0]) * -uy + (M[1] - R0[1]) * ux) >= 0 ? 1 : -1;
      j[mid] = [R0[0] + ux * xa - uy * h * side, R0[1] + uy * xa + ux * h * side];
      j[end] = [R0[0] + ux * d, R0[1] + uy * d];
    }
    pin('s', 'e', 'w'); pin('p', 'k', 'f');
    return j;
  } catch (e) { return lin(); }
}
/* a second arm or leg drawn apart from the first (one-leg squat, one-arm
   work): move it smoothly between the two keyframes as well */
function blendExtras(a, b, u, src) {
  if (a === b) return parseExtras(src.x);
  var A = parseExtras(a.x), B = parseExtras(b.x);
  if (!A && !B) return null;
  var out = {};
  [['arm', 'e', 'w'], ['leg', 'k', 'f']].forEach(function (d) {
    var pa = A && A[d[0]], pb = B && B[d[0]];
    if (!pa && !pb) return;
    var o = {};
    pa = pa || {}; pb = pb || {};
    [d[1], d[2]].forEach(function (n) {
      var p = pa[n] || a.j[n], q = pb[n] || b.j[n];
      o[n] = [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
    });
    out[d[0]] = o;
  });
  return out;
}
/* a move that goes from hanging under a bar to supporting above one (the
   muscle-up) happens on the SAME bar: the support keyframes are moved up to
   the pull-up bar instead of switching to the low parallel bars */
function prepFrames(frames) {
  var hasBar = frames.some(function (f) { return (f.pr || []).indexOf('bar') >= 0; });
  var hasLow = frames.some(function (f) { return (f.pr || []).indexOf('lowbar') >= 0; });
  if (!hasBar || !hasLow) return frames;
  return frames.map(function (f) {
    if ((f.pr || []).indexOf('lowbar') < 0) return f;
    var dy = f.j.w[1] - 10, j = {};
    for (var k in f.j) j[k] = [f.j[k][0], f.j[k][1] - dy];
    var o = {}; for (var q in f) o[q] = f[q];
    o.j = j; o.pr = f.pr.map(function (p) { return p === 'lowbar' ? 'bar' : p; }); o.overBar = true;
    return o;
  });
}
/* one pose of the movement: blend the two keyframes, then solve the body */
function solveBlend(a, b, u) {
  var j = blendPose(a, b, u);
  var src = u < .5 ? a : b;
  var srcPr = src.pr || [];
  var liftOf = function (f) { var pr = f.pr || []; return pr.indexOf('lowbar') >= 0 ? LOWBAR_LIFT : pr.indexOf('barMid') >= 0 ? 9 : 0; };
  /* a move between two bar heights rises or sinks smoothly, not at the midpoint */
  var lift = liftOf(a) + (liftOf(b) - liftOf(a)) * u;
  if (lift) {
    /* bars sized for this (taller) body: lift the whole drawing with them */
    var jl = {}; for (var kk in j) jl[kk] = [j[kk][0], j[kk][1] - lift]; j = jl;
  }
  var ex = blendExtras(a, b, u, src);
  R.fig.surfaces = surfacesFor(src.pr);
  R.fig.gripKind = src.gk || null;
  if (R.fig.rig) {
    /* sideways moves the side-on drawings can't show: weight shifts, shoulder
       taps, handstand steps */
    var La = LAT[a.name] || {}, Lb = LAT[b.name] || {}, lw = function (k) { return (La[k] || 0) * (1 - u) + (Lb[k] || 0) * u; };
    R.fig.rig.latShift = lw('shift'); R.fig.rig.liftW = lw('lift');
    R.fig.rig.liftMode = La.mode || Lb.mode || null; R.fig.rig.liftSide = 'r';
  }
  if (R.fig.rig) R.fig.rig.clapW = a.name === 'clapAir' && b.name === 'clapAir' ? 1 : b.name === 'clapAir' ? smooth01c(0.45, 0.9, u) : a.name === 'clapAir' ? smooth01c(0.45, 0.9, 1 - u) : 0;
  /* human flags: the body turns side-on to the pole, chest toward the viewer,
     arms and legs working in the plane of the drawing */
  if (R.fig.rig) R.fig.rig.sideFace = /^(tuckFlag|straddleFlag|fullFlag|flag|sidePlank)$/.test(src.name || '') ? -1 : 0;
  if (R.fig.rig) R.fig.rig.sideTuck = src.name === 'tuckFlag' ? 1 : 0;
  if (R.fig.rig) R.fig.rig.archerHang = /archer/i.test(a.name || '') || /archer/i.test(b.name || '');
  var antN = anterior(j, src.name);
  if (a !== b) {
    /* keep the facing direction steady through the whole movement */
    var aa = anterior(a.j, a.name), ab = anterior(b.j, b.name);
    var rf = [aa[0] + (ab[0] - aa[0]) * u, aa[1] + (ab[1] - aa[1]) * u];
    if (antN[0] * rf[0] + antN[1] * rf[1] < 0) antN = [-antN[0], -antN[1]];
  }
  var grip = gripFor(src.pr), onFloor = srcPr.indexOf('floor') >= 0;
  R.fig.tuckClear = srcPr.indexOf('bar') >= 0 ? -20 : srcPr.indexOf('barMid') >= 0 ? -6.5 : srcPr.indexOf('lowbar') >= 0 ? 14 : -7;
  if (R.fig.rig) { R.fig.rig.barAxis = srcPr.indexOf('lowbar') >= 0 ? 'x' : null;
    R.fig.rig.overhead = grip > 0.5 && !onFloor && srcPr.indexOf('lowbar') < 0 && /(^|,)(bar|barMid|apm)(,|$)/.test(srcPr.join ? srcPr.join(',') : String(srcPr)); }
  R.fig.pose(j, antN, ex, grip, onFloor);
  /* top of a pull-up: the drawing puts the chin over the bar; the real body's
     head is longer, so pull it higher (elbows bend more) until it clears */
  /* adjustments while hanging never take the hands off the bar: each one is
     tried, and undone if the arms can no longer reach */
  var hangAdj = grip > 0.5 && !onFloor && R.human && R.fig.rig;
  var handRef = hangAdj ? handsAt() : null;
  function tryJ(jn) {
    R.fig.pose(jn, antN, ex, grip, onFloor);
    if (handsAt().distanceTo(handRef) > 0.35) { R.fig.pose(j, antN, ex, grip, onFloor); return false; }
    j = jn; return true;
  }
  function shifted(dx, dy) { var o = {}; for (var k in j) o[k] = k === 'w' ? j[k] : [j[k][0] + dx, j[k][1] - dy]; return o; }
  /* top of a pull-up: the drawing puts the chin over the bar; the real body's
     head is longer, so pull it higher (elbows bend more) while it can */
  var over = hangAdj ? smooth01(-1, 3, j.w[1] - j.h[1]) : 0;
  if (over > 0) {
    var barY = w2(j.w)[1], rg = R.fig.rig, hb = rg.byName['head'];
    var chinP = new THREE.Vector3(hb.head.x + 2.2, hb.head.y + 0.4, 0);
    for (var it = 0; it < 4; it++) {
      var need = (barY + 2.8 - rg.worldOf('head', chinP).y) * over;
      if (need < 0.08) break;
      if (!tryJ(shifted(0, Math.min(need, 1.5)))) break;
    }
  }
  /* head and chest never pass through the bar: the body eases back behind it */
  var hangBar = hangAdj && R.fig.barHit && (srcPr.indexOf('bar') >= 0 || srcPr.indexOf('barMid') >= 0 || srcPr.indexOf('apm') >= 0);
  if (hangBar) {
    var bx = w2(j.w)[0], by = w2(j.w)[1], face = antN[0] >= 0 ? 1 : -1;
    for (var it2 = 0; it2 < 10; it2++) {
      var hit = R.fig.barHit(bx, by, 1.05 + 0.45);
      if (!hit) break;
      var stp = Math.min(hit.pen + 0.05, 1.2);
      if (hit.y > by + 0.6) { if (!tryJ(shifted(0, stp))) break; }
      else if (!tryJ(shifted(-face * stp, 0))) break;
    }
  }
  if (R.human && !global.__noResolve) resolveProps(src.pr, j, grip > 0.5);
  return { j: j, ex: ex, antN: antN, src: src };
}
/* ---------- nothing passes through the equipment ----------
   After the pose is solved, sample the skin and test it against every box and
   tube of the equipment. Anything inside is pushed out the shortest way: the
   whole body moves (lying on a bench, leaning on a wall, beside a pole), or a
   pad that rests on the body (Nordic ankle pad) moves instead. Hands and
   fingers wrapped around a bar are left to the grip. */
var _rs = null;
/* the point of each hand that touches the bar (not the wrist): the wrist
   rolls round the bar as the forearm angle changes, the grip point does not */
function handsAt() {
  var r = R.fig.rig, dip = r.barAxis === 'x', br = r.barR || 0.64, out = new THREE.Vector3();
  ['hand-l', 'hand-r'].forEach(function (nm) {
    var B = r.byName[nm], e = B.bone.matrix.elements, L = B.len || 2.6;
    var a = dip ? L * 0.42 : L * 0.8, b = dip ? br + 1.1 : br + 0.6;
    out.x += e[12] + e[4] * a + e[0] * b; out.y += e[13] + e[5] * a + e[1] * b; out.z += e[14] + e[6] * a + e[2] * b;
  });
  return out.multiplyScalar(0.5);
}
function resolveProps(pr, j, gripping) {
  var fig = R.fig; if (!fig.mesh || !fig.mesh.isSkinnedMesh) return;
  setProps(pr, j);
  if (!_rs) {
    var g = fig.mesh.geometry, P = g.attributes.position, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
    var names = fig.rig.bones.map(function (b) { return b.name; }), idx = [], hand = [];
    for (var a = 0; a < P.count; a += 7) {
      var best = 0, bw = -1;
      for (var c = 0; c < 4; c++) { var w = SW.getComponent(a, c); if (w > bw) { bw = w; best = SI.getComponent(a, c); } }
      idx.push(a); hand.push(/^(chest|spine|neck|head)$/.test(names[best]) ? 0 : /^(hand|farm|f\d)/.test(names[best]) ? 1 : 2);
    }
    _rs = { idx: idx, hand: hand, v: new THREE.Vector3(), l: new THREE.Vector3() };
  }
  R.props.updateMatrixWorld(true);
  var prims = [];
  R.props.traverse(function (o) {
    if (!o.isMesh || !o.geometry || !o.visible) return;
    var gp = o.geometry.parameters || {}, ty = o.geometry.type, pad = null;
    for (var q = o; q && q !== R.props; q = q.parent) if (q.userData && (q.userData.anchor || q.userData.kneePad)) { pad = q; break; }
    if (ty === 'BoxGeometry') prims.push({ o: o, box: true, w: gp.width / 2, h: gp.height / 2, d: gp.depth / 2, inv: o.matrixWorld.clone().invert(), pad: pad });
    /* while hanging/supporting on bars, the bars themselves are the grip's
       business (and the head/chest clearance above); only boxes count here */
    else if (ty === 'CylinderGeometry' && (!gripping || Math.abs(new THREE.Vector3(0, 1, 0).transformDirection(o.matrixWorld).y) > 0.8)) prims.push({ o: o, box: false, r: Math.max(gp.radiusTop, gp.radiusBottom), h: gp.height / 2, inv: o.matrixWorld.clone().invert(), pad: pad });
  });
  if (!prims.length) return;
  var mesh = fig.mesh, P2 = mesh.geometry.attributes.position, v = _rs.v, l = _rs.l;
  var lockDir = null;
  for (var it = 0; it < 10; it++) {
    mesh.updateMatrixWorld(true);
    var worst = null;
    for (var k = 0; k < _rs.idx.length; k++) {
      if (_rs.hand[k] === 1) continue;   /* hands and forearms are the contacts themselves */
      v.fromBufferAttribute(P2, _rs.idx[k]); mesh.applyBoneTransform(_rs.idx[k], v); v.applyMatrix4(mesh.matrixWorld);
      for (var p = 0; p < prims.length; p++) {
        var pm = prims[p]; l.copy(v).applyMatrix4(pm.inv);
        var d = 0, dir = null;
        if (pm.box) {
          var dx = pm.w - Math.abs(l.x), dy = pm.h - Math.abs(l.y), dz = pm.d - Math.abs(l.z);
          if (dx > 0 && dy > 0 && dz > 0) {
            d = Math.min(dx, dy, dz);
            dir = d === dy ? new THREE.Vector3(0, Math.sign(l.y) || 1, 0) : d === dx ? new THREE.Vector3(Math.sign(l.x) || 1, 0, 0) : new THREE.Vector3(0, 0, Math.sign(l.z) || 1);
          }
        } else {
          var rr = Math.hypot(l.x, l.z), dr = pm.r - rr, dyc = pm.h - Math.abs(l.y);
          if (dr > 0 && dyc > 0) { d = dr; dir = rr > 1e-4 ? new THREE.Vector3(l.x / rr, 0, l.z / rr) : new THREE.Vector3(1, 0, 0); }
        }
        if (d > 0.12 && (!worst || d > worst.d)) {
          var wd = dir.transformDirection(pm.o.matrixWorld);
          /* the body itself is only ever lifted straight up off a surface it is
             lying or sitting on; anything else is left to the pose */
          if (pm.pad || (wd.y > 0.7 && _rs.hand[k] === 0)) worst = { d: d, dir: wd, pad: pm.pad };
        }
      }
    }
    if (global.__dbgResolve) console.log('resolve it', it, worst ? worst.d.toFixed(2) + ' ' + worst.dir.toArray().map(function(x){return x.toFixed(2);}) + (worst.pad ? ' pad' : '') : 'none', prims.length);
    if (!worst) break;
    /* keep pushing the same way once started, so a thick body part never
       flips back and forth across a thin bar or bench top */
    if (lockDir && !worst.pad) worst.dir = lockDir.clone(); else if (!worst.pad) lockDir = worst.dir.clone();
    var push = Math.min(worst.d, 1.5) + 0.06;
    if (worst.pad) {
      /* a pad resting on the body moves off it instead */
      worst.pad.position.addScaledVector(worst.dir, -push); worst.pad.updateMatrixWorld(true);
      prims.forEach(function (pm) { pm.inv.copy(pm.o.matrixWorld).invert(); });
      if (worst.pad.userData.anchor && fig.anchorAt) fig.anchorAt.addScaledVector(worst.dir, -push);
    } else {
      fig.rig.bones.forEach(function (b) {
        b.matrix.elements[12] += worst.dir.x * push; b.matrix.elements[13] += worst.dir.y * push; b.matrix.elements[14] += worst.dir.z * push;
        b.matrixWorld.copy(b.matrix);
      });
    }
  }
}
function renderMount(m, t) {
  if (global.__perf) global.__perf.t0 = performance.now();
  var fr = m.frames; if (!fr.length) return;
  var a, b, u = 0;
  if (fr.length < 2 || m.still) {
    a = b = fr[m.still ? Math.min(m.stillIdx != null ? m.stillIdx : fr.length - 1, fr.length - 1) : 0];
  } else {
    /* one continuous rep: sweep through every keyframe and back, easing only
       at the two turning points (like a real rep) -- no stops in between */
    var nS = fr.length - 1, T = m.move * nS, L = 2 * T;
    var tt = (((t - m.t0) % L) + L) % L;
    /* one-sided moves (archer) alternate sides every rep: the body is drawn
       mirrored on every other rep */
    if (m.alt == null) m.alt = fr.some(function (f) { return f.gk === 'archer' || /archer|^wallHsTap$|^hsWalkB$/i.test(f.name || ''); });
    m.mirror = m.alt && (Math.floor((t - m.t0) / L) & 1) === 1;
    var x = tt < T ? tt / T : 2 - tt / T;
    var e = 0.5 - 0.5 * Math.cos(Math.PI * x);
    var sAll = e * nS, ka = Math.min(nS - 1, Math.floor(sAll));
    a = fr[ka]; b = fr[ka + 1]; u = sAll - ka;
    var cur = u < .5 ? ka : ka + 1;
    if (cur !== m.phase) { m.phase = cur; if (m.onPhase) m.onPhase(cur); }
  }
  var st = null, baked = false;
  if (m.clip && !m.still && a !== b) {
    var ia2 = fr.indexOf(a), ib2 = fr.indexOf(b);
    var cs = applyClip(m.clip, Math.min(ia2, ib2), u, ib2 < ia2);
    if (cs) { st = { j: cs.j, antN: cs.antN, src: u < .5 ? a : b }; st.ex = parseExtras(st.src.x); baked = true; }
  }
  /* a still picture of a moving exercise shows exactly the same pose the
     animation reaches (the baked clip), not a separate quick solve */
  if (!st && m.clip && m.still && fr.length > 1) {
    var si = fr.indexOf(a), seg = Math.max(0, Math.min(fr.length - 2, si - 1));
    var cs2 = applyClip(m.clip, seg, si === 0 ? 0 : 1, false);
    if (cs2) { st = { j: cs2.j, antN: cs2.antN, src: a }; st.ex = parseExtras(a.x); baked = true; }
  }
  if (!st && a === b && m._solo && m._solo.a === a) {
    /* a held position: solved once, then replayed */
    var so = m._solo, bns = R.fig.rig.bones;
    for (var q0 = 0; q0 < bns.length; q0++) { bns[q0].matrix.copy(so.mats[q0]); bns[q0].matrixWorld.copy(so.mats[q0]); }
    R.fig.propShift = so.ps; R.fig.handsX = so.hx; if (so.an) R.fig.anchorAt = so.an;
    st = so.st; baked = true;
  }
  if (!st) {
    st = solveBlend(a, b, u);
    if (a === b && R.human && R.fig.rig) m._solo = { a: a, st: st, mats: R.fig.rig.bones.map(function (bn) { return bn.matrix.clone(); }),
      ps: R.fig.propShift, hx: R.fig.handsX, an: R.fig.anchorAt ? R.fig.anchorAt.clone() : null };
  }
  var j = st.j, ex = st.ex, antN = st.antN, src = st.src;
  var mus = {}, ma = a.m || {}, mb = b.m || {};
  Object.keys(ma).concat(Object.keys(mb)).forEach(function (k) {
    mus[k] = (ma[k] || 0) * (1 - u) + (mb[k] || 0) * u;
  });
  if (fr.length < 2 && !m.still) {
    var pulse = 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(t / 640));
    for (var q in mus) mus[q] *= pulse;
  }
  if (!m.still && !baked && R.fig.rig) easeJumps(m);
  R.fig.setMuscles(mus);
  m.lastMus = mus;
  if (m.anat && R.human) setAnatomyPalette(m.anat, m.anatMus);
  setProps(m.staticPr ? unionPr(src.pr, m.staticPr) : src.pr, j);
  if (baked) pinToBar(src);
  R.ground.visible = (src.pr || []).indexOf('floor') >= 0;
  if (R.ground.visible) {
    var fy = Math.min(w2(j.f)[1], w2(j.w)[1]);
    var gy = fy - 0.4;
    if (baked || (R.fig.rig && R.fig.rig.soleY != null)) gy = -0.02;
    R.ground.position.set(w2(j.p)[0] * 0.5, gy, 0);
  }
  var cw = m.canvas.clientWidth || 300, ch = m.canvas.clientHeight || 220;
  /* the camera holds still for the whole movement: framed once around
     everything the body reaches through the rep, so only the athlete moves */
  var box = null, hd = 0;
  if (!m.still && fr.length > 1) {
    var key = m.clip ? 'clip' : 'kf';
    if (m.fboxKey !== key) { m.fbox = moveBox(m, fr); m.fboxKey = key; m.fhead = 0; }
    box = m.fbox;
    if (!m.fhead) { var an0 = antN; m.fhead = an0 && Math.abs(an0[0]) > 0.5 ? (an0[0] >= 0 ? 1 : -1) : ((w2(j.s)[0] - w2(j.p)[0]) >= 0 ? 1 : -1); }
    hd = m.fhead;
  }
  if (R.fig.updateToes) R.fig.updateToes(R.ground.visible ? 0 : -1e6);
  if (R.fig.root) { var mz = m.mirror && !m.still ? -1 : 1; if (R.fig.root.scale.z !== mz) { R.fig.root.scale.z = mz; R.fig.root.updateMatrixWorld(true); } }
  if (!m.zm) m.zm = { z: 1, px: 0, py: 0 };
  frame(j, ex, m.view, m.spin, cw / ch, m.tilt, antN, box, hd, m.zm);
  m.zm.ch = ch;
  if (global.__perf) global.__perf.js = (global.__perf.js || 0) + performance.now() - (global.__perf.t0 || 0);
  if (!global.__noDraw) drawTo(m);
}
var running = false, last = 0, lastSlow = 0, frameN = 0;
function tick(t) {
  requestAnimationFrame(tick);
  if (document.hidden || state !== 'ready' || !R || !R.fig) return;
  var dt = t - last; last = t; frameN++;
  /* the figure on screen gets the live renderer: the last animated one
     attached that is visible */
  var owner = null;
  for (var k = mounts.length - 1; k >= 0; k--) {
    var mk = mounts[k];
    if (!mk.still && mk.visible && mk.canvas.isConnected && mk.canvas.clientWidth > 0) { owner = mk; break; }
  }
  if (owner) { if (!claimLive(owner)) owner = null; }
  else if (LIVE.owner) releaseLive(LIVE.owner);
  if (owner) adaptLive(dt);
  var slowTurn = t - lastSlow >= 66; if (slowTurn) lastSlow = t;
  if (slowTurn && (frameN & 1)) followLeaders();
  for (var i = 0; i < mounts.length; i++) {
    var m = mounts[i];
    if (!m.visible || !m.canvas.isConnected) continue;
    if ((m.still || m.paused) && m.done) continue;
    if (m.waitClip) continue;
    /* animated figures without the live renderer refresh at ~15 fps */
    if (!m.still && m !== owner && !slowTurn && m.done) continue;
    if (m === owner && LIVE.half && (frameN & 1)) continue;
    try {
      var _t0 = performance.now();
      renderMount(m, m.paused ? m.t0 + m.pauseAt : t);
      m.done = true;
      var _dt = performance.now() - _t0; if (global.__perf) { global.__perf.n++; global.__perf.ms += _dt; }
    } catch (e) { m.done = true; if (!m._warned) { m._warned = 1; console.warn('[fig3d]', e); } }
  }
}
/* target-muscle views mirror how hard each muscle works at this moment of
   the animation they sit next to (about 15 updates a second) */
function followLeaders() {
  for (var i = 0; i < mounts.length; i++) {
    var m = mounts[i]; if (!m.followEl || !m.visible) continue;
    var L = null; for (var k = 0; k < mounts.length; k++) if (mounts[k].canvas === m.followEl) { L = mounts[k]; break; }
    var src = L && L.lastMus; if (!src) continue;
    if (L.frames.length < 2 && m.anatMus) continue;
    var prev = m.anatMus || {}, d = 0, key;
    for (key in src) d = Math.max(d, Math.abs((src[key] || 0) - (prev[key] || 0)));
    for (key in prev) if (!(key in src)) d = Math.max(d, prev[key]);
    if (d > 0.04) { var c = {}; for (key in src) c[key] = src[key]; m.anatMus = c; m.done = false; }
  }
}
function setPaused(canvas, p) {
  var now = performance.now();
  mounts.forEach(function (m) {
    if (m.canvas !== canvas || m.still) return;
    if (p && !m.paused) { m.paused = true; m.pauseAt = (now - m.t0); }
    else if (!p && m.paused) { m.paused = false; m.t0 = now - m.pauseAt; }
    m.done = false;
  });
}
function getMuscles(canvas) { for (var i = 0; i < mounts.length; i++) if (mounts[i].canvas === canvas) return mounts[i].lastMus || null; return null; }
function setAnatomy(canvas, an) { mounts.forEach(function (m) { if (m.canvas === canvas) { m.anat = an; m.done = false; } }); }
function isPaused(canvas) { var m = mounts.find(function (x) { return x.canvas === canvas; }); return !!(m && m.paused); }
function attach(canvas, opts) {
  opts = opts || {};
  var frames = prepFrames((opts.frames || []).filter(Boolean));
  if (!frames.length) return null;
  var m = {
    canvas: canvas, frames: frames, view: opts.view || 'q', spin: 0,
    still: !!opts.still, stillIdx: opts.stillIdx, done: false,
    visible: true, phase: -1, onPhase: opts.onPhase,
    hold: 0, move: opts.move || 3200, t0: performance.now()
  };
  m.onReady = opts.onReady || null;
  m.anat = opts.anatomy || null; m.followEl = opts.follow || null;
  if (opts.paused && !m.still) { m.paused = true; m.pauseAt = 0; }
  m.seq = frames.map(function (_, i) { return i; })
    .concat(frames.slice(1, -1).map(function (_, i) { return frames.length - 2 - i; }));
  detach(canvas);
  mounts.push(m);
  if (frames.length > 1 && !global.__noClips) {
    /* a still waits (briefly) for its clip, so it never shows a rough pose first */
    if (m.still) { m.waitClip = true; setTimeout(function () { if (m.waitClip) { m.waitClip = false; m.done = false; } }, 4000); }
    getClip(frames, function (c) { m.waitClip = false; if (c && mounts.indexOf(m) >= 0) m.clip = c; m.done = false; });
  }
  observe(m);
  if (!running) { running = true; requestAnimationFrame(tick); }
  return m;
}
function detach(canvas) {
  for (var i = mounts.length - 1; i >= 0; i--) if (mounts[i].canvas === canvas) {
    if (io) try { io.unobserve(canvas); } catch (e) { }
    releaseLive(mounts[i]);
    mounts.splice(i, 1);
  }
}
function setView(canvas, v) {
  mounts.forEach(function (m) { if (m.canvas === canvas) { m.view = v; m.spin = 0; m.tilt = 0; m.done = false; } });
}
function nudge(canvas, dx, dy) {
  mounts.forEach(function (m) { if (m.canvas === canvas) {
    m.spin = (m.spin || 0) + dx;
    var base = (VIEWS[m.view] || VIEWS.q)[1];
    m.tilt = Math.max(-1.36 - base, Math.min(1.42 - base, (m.tilt || 0) + (dy || 0)));
    m.done = false; } });
}
/* zoom by f around the point (ox, oy) pixels from the picture's centre */
function zoomBy(canvas, f, ox, oy) {
  mounts.forEach(function (m) { if (m.canvas === canvas) {
    var zm = m.zm || (m.zm = { z: 1, px: 0, py: 0 });
    var z0 = zm.z, z1 = Math.max(1, Math.min(5, z0 * f));
    if (z1 === z0) return;
    var per = (zm.wpp || 40) / (zm.ch || canvas.clientHeight || 300);   /* world units per pixel now */
    if (z1 <= 1.001) { zm.z = 1; zm.px = zm.py = 0; }
    else {
      var k = 1 - z0 / z1;
      zm.px += (ox || 0) * per * k; zm.py -= (oy || 0) * per * k; zm.z = z1;
      clampPan(zm);
    }
    m.done = false;
  } });
}
function panBy(canvas, dx, dy) {
  mounts.forEach(function (m) { if (m.canvas === canvas && m.zm && m.zm.z > 1) {
    var per = (m.zm.wpp || 40) / (m.zm.ch || canvas.clientHeight || 300);
    m.zm.px -= dx * per; m.zm.py += dy * per; clampPan(m.zm); m.done = false;
  } });
}
function clampPan(zm) { var L = (zm.span || 60) * 0.5; zm.px = Math.max(-L, Math.min(L, zm.px)); zm.py = Math.max(-L, Math.min(L, zm.py)); }
function resetZoom(canvas) { mounts.forEach(function (m) { if (m.canvas === canvas && m.zm) { m.zm.z = 1; m.zm.px = m.zm.py = 0; m.done = false; } }); }
function getZoom(canvas) { for (var i = 0; i < mounts.length; i++) if (mounts[i].canvas === canvas) return mounts[i].zm ? mounts[i].zm.z : 1; return 1; }
function sweep() {
  mounts = mounts.filter(function (m) {
    if (!m.canvas.isConnected) { releaseLive(m); if (io) try { io.unobserve(m.canvas); } catch (e) { } return false; }
    return true;
  });
}
/* leaving the page: give the GPU memory back */
function disposeAll() {
  mounts.forEach(function (m) { if (io) try { io.unobserve(m.canvas); } catch (e) { } });
  mounts = [];
  dropLive();
  if (R && R.renderer) { try { R.renderer.dispose(); } catch (e) { } }
}
if (global.addEventListener) global.addEventListener('pagehide', function (e) { if (!e.persisted) disposeAll(); });
function enableDrag(canvas) {
  if (canvas.__fig3dDrag) return;
  canvas.__fig3dDrag = 1;
  /* one finger / mouse drag: spin the figure
     two fingers: pinch to zoom, move to slide;  wheel / trackpad pinch: zoom
     zoom buttons in the app do the same */
  var pts = {}, moved = 0, pinch0 = 0, mid0 = null, lastTap = 0, lastTapXY = null;
  canvas.style.touchAction = 'none';
  function rel(e) { var r = canvas.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; }
  function two() { var k = Object.keys(pts); return k.length >= 2 ? [pts[k[0]], pts[k[1]]] : null; }
  canvas.addEventListener('pointerdown', function (e) {
    pts[e.pointerId] = { x: e.clientX, y: e.clientY };
    if (Object.keys(pts).length === 1) moved = 0;
    var t2 = two();
    if (t2) { pinch0 = Math.hypot(t2[0].x - t2[1].x, t2[0].y - t2[1].y); mid0 = [(t2[0].x + t2[1].x) / 2, (t2[0].y + t2[1].y) / 2]; moved += 10; }
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { }
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pts[e.pointerId]; if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    var t2 = two();
    if (t2) {
      var d = Math.hypot(t2[0].x - t2[1].x, t2[0].y - t2[1].y), mid = [(t2[0].x + t2[1].x) / 2, (t2[0].y + t2[1].y) / 2];
      var r = canvas.getBoundingClientRect();
      if (pinch0 > 0 && d > 0) zoomBy(canvas, d / pinch0, mid[0] - r.left - r.width / 2, mid[1] - r.top - r.height / 2);
      if (mid0) panBy(canvas, mid[0] - mid0[0], mid[1] - mid0[1]);
      pinch0 = d; mid0 = mid; e.preventDefault(); return;
    }
    moved += Math.abs(dx) + Math.abs(dy);
    if (moved > 4) {
      /* one finger / mouse: always spins; shift-drag or right-drag slides a zoomed view */
      if ((e.shiftKey || (e.buttons & 2)) && getZoom(canvas) > 1.05) panBy(canvas, dx, dy);
      else nudge(canvas, -dx * 0.012, dy * 0.01);
      e.preventDefault();
    }
  });
  function up(e) {
    if (!pts[e.pointerId]) return;
    delete pts[e.pointerId];
    if (!two()) { pinch0 = 0; mid0 = null; }
    if (moved > 6) { e.stopPropagation(); e.preventDefault(); }
    try { canvas.releasePointerCapture(e.pointerId); } catch (err) { }
  }
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', function (e) { delete pts[e.pointerId]; pinch0 = 0; mid0 = null; });
  canvas.addEventListener('wheel', function (e) {
    e.preventDefault();
    var xy = rel(e), k = e.ctrlKey ? 0.012 : 0.0022;
    zoomBy(canvas, Math.exp(-e.deltaY * k), xy[0], xy[1]);
  }, { passive: false });
  canvas.addEventListener('contextmenu', function (e) { if (getZoom(canvas) > 1.05) e.preventDefault(); });
  canvas.addEventListener('click', function (e) { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
}


/* ============================================================
   REAL BODY
   A skinned human (MakeHuman base mesh, CC0) replaces the
   procedural figure as soon as its geometry arrives.
   ============================================================ */
var BODY = null, bodyTried = false;

function bodyPath() {
  /* fig3d.js and the body files sit beside each other */
  var sc = document.currentScript;
  var src = (sc && sc.src) || '';
  if (!src) {
    var all = document.getElementsByTagName('script');
    for (var i = all.length - 1; i >= 0; i--) {
      if (/fig3d\.js/.test(all[i].src)) { src = all[i].src; break; }
    }
  }
  return src ? src.replace(/[^/]*$/, '') : '';
}
var BODY_BASE = bodyPath();

function b64buf(s) {
  var bin = atob(s), n = bin.length, u = new Uint8Array(n);
  for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
  return u.buffer;
}
var BODY_BUILD = '69199f685b';
function loadBody(cb) {
  if (bodyTried) return;
  bodyTried = true;
  function use() {
    var d = global.__FIG3D_BODY;
    if (!d) return;
    try { cb(makeBody(d.meta, b64buf(d.bin), d.tex, d.tan ? b64buf(d.tan) : null)); } catch (e) { console.warn('[fig3d] body', e); }
  }
  if (global.__FIG3D_BODY) return use();
  function attempt(src, next) {
    var sc = document.createElement('script');
    sc.src = src;
    sc.onload = use;
    sc.onerror = function () { if (next) next(); };
    document.head.appendChild(sc);
  }
  attempt(BODY_BASE + 'body-data.js?v=' + BODY_BUILD, function () { attempt(BODY_BASE + 'body-data.js'); });
}

function makeBody(meta, buf, tex, tan) {
  var n = meta.verts, t = meta.tris, o = 0;
  var pos, uv, nrm;
  if (meta.v >= 3) {
    /* compact: int16 positions in the body's box, uint16 UVs */
    var qp = new Int16Array(buf, o, n * 3); o += n * 6;
    pos = new Float32Array(n * 3);
    for (var a = 0; a < n; a++) for (var c = 0; c < 3; c++) {
      var lo = meta.qlo[c], hi = meta.qhi[c];
      pos[a * 3 + c] = lo + (qp[a * 3 + c] + 32768) / 65535 * (hi - lo);
    }
    nrm = new Int8Array(buf, o, n * 3); o += n * 3;
    o = Math.ceil(o / 4) * 4;
    var qu = new Uint16Array(buf, o, n * 2); o += n * 4;
    uv = new Float32Array(n * 2); for (var b = 0; b < n * 2; b++) uv[b] = qu[b] / 65535;
  } else {
    pos = new Float32Array(buf, o, n * 3); o += n * 12;
    nrm = new Int8Array(buf, o, n * 3); o += n * 3;
    o = Math.ceil(o / 4) * 4;
    uv = meta.uv ? new Float32Array(buf, o, n * 2) : null; if (uv) o += n * 8;
  }
  var si = new Uint8Array(buf, o, n * 4); o += n * 4;
  var sw = new Uint8Array(buf, o, n * 4); o += n * 4;
  var mu = new Uint8Array(buf, o, n); o += n;
  o = Math.ceil(o / 4) * 4;
  var ix = meta.i32 ? new Uint32Array(buf, o, t * 3) : new Uint16Array(buf, o, t * 3);
  /* points that sit at the same place (texture seams, the neck join) must
     move together, or a hairline crack opens between them as the body bends */
  (function () {
    var first = new Map(), dup = [];
    for (var i = 0; i < n; i++) {
      var k = Math.round(pos[i * 3] * 500) + ',' + Math.round(pos[i * 3 + 1] * 500) + ',' + Math.round(pos[i * 3 + 2] * 500);
      var f = first.get(k);
      if (f === undefined) { first.set(k, i); continue; }
      for (var c = 0; c < 4; c++) { si[i * 4 + c] = si[f * 4 + c]; sw[i * 4 + c] = sw[f * 4 + c]; }
      dup.push(i, f);
    }
    /* and share one shading normal, so no light line shows along the join */
    if (nrm) {
      var acc = new Map();
      for (var d = 0; d < dup.length; d += 2) { var f2 = dup[d + 1]; if (!acc.has(f2)) acc.set(f2, [nrm[f2 * 3], nrm[f2 * 3 + 1], nrm[f2 * 3 + 2], [f2]]); var A = acc.get(f2), i2 = dup[d]; A[0] += nrm[i2 * 3]; A[1] += nrm[i2 * 3 + 1]; A[2] += nrm[i2 * 3 + 2]; A[3].push(i2); }
      acc.forEach(function (A) { var L = Math.hypot(A[0], A[1], A[2]) || 1; A[3].forEach(function (v) { nrm[v * 3] = Math.round(A[0] / L * 127); nrm[v * 3 + 1] = Math.round(A[1] / L * 127); nrm[v * 3 + 2] = Math.round(A[2] / L * 127); }); });
    }
  })();
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3, true));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true));
  g.setAttribute('aMus', new THREE.BufferAttribute(mu, 1, false));
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  /* the normal map needs real (float) normals for tangent generation */
  if (uv && tan && tan.byteLength === n * 4) {
    /* tangents for the normal map were worked out when the body was built */
    g.setAttribute('tangent', new THREE.BufferAttribute(new Int8Array(tan), 4, true));
  } else if (uv) {
    var fn = new Float32Array(n * 3);
    for (var i = 0; i < n * 3; i++) fn[i] = nrm[i] / 127;
    g.setAttribute('normal', new THREE.BufferAttribute(fn, 3));
    try { g.computeTangents(); } catch (e) { }
  }
  /* the front of the neck above the collarbones belongs to the neck, not the chest */
  var MN = meta.muscles || [], iPC = MN.indexOf('pec_clav'), iPS = MN.indexOf('pec_stern'), iSC = MN.indexOf('scm');
  if (iSC >= 0) for (var q0 = 0; q0 < n; q0++) if ((mu[q0] === iPC || mu[q0] === iPS) && pos[q0 * 3 + 1] > THROAT_Y) mu[q0] = iSC;
  var bw = bellyWeights(pos, ix, mu, n, meta.muscles || []);
  g.setAttribute('aBelly', new THREE.BufferAttribute(bw.b, 1));
  g.setAttribute('aBellyG', new THREE.BufferAttribute(bw.g, 3));
  g.computeBoundingSphere();
  return { geo: g, meta: meta, tex: tex || null };
}

/* how far each point sits inside its muscle (0 at the edge, 1 in the
   middle of the belly): a working muscle swells most in the middle, so its
   outline stays put and its shape rounds out. Points at the same place on
   either side of a texture seam share one value, so nothing tears open. */
var THROAT_Y = 50.3;
function bellyWeights(pos, ix, mu, n, names) {
  var weld = new Int32Array(n), map = new Map(), wn = 0;
  for (var i = 0; i < n; i++) {
    var k = Math.round(pos[i * 3] * 200) + ',' + Math.round(pos[i * 3 + 1] * 200) + ',' + Math.round(pos[i * 3 + 2] * 200);
    var w = map.get(k); if (w === undefined) { w = wn++; map.set(k, w); } weld[i] = w;
  }
  /* heads of one muscle (the pec's two heads, the biceps' two heads, the
     three trapezius parts) swell as one belly, without a groove between */
  var canon = {}; [['pec_stern', 'pec_clav'], ['biceps_long', 'biceps_short'], ['traps_mid', 'traps_up', 'traps_low']].forEach(function (gp) {
    var c0 = names.indexOf(gp[0]); gp.forEach(function (nm) { var k = names.indexOf(nm); if (k >= 0 && c0 >= 0) canon[k] = c0; });
  });
  var wm = new Int16Array(wn).fill(-1);
  for (var i2 = 0; i2 < n; i2++) if (wm[weld[i2]] < 0) wm[weld[i2]] = canon[mu[i2]] != null ? canon[mu[i2]] : mu[i2];
  /* neighbour lists */
  var deg = new Int32Array(wn + 1), T = ix.length;
  for (var t = 0; t < T; t++) deg[weld[ix[t]] + 1] += 2;
  for (var a = 0; a < wn; a++) deg[a + 1] += deg[a];
  var nb = new Int32Array(deg[wn]), fill = deg.slice(0, wn);
  for (var t2 = 0; t2 < T; t2 += 3) {
    var A = weld[ix[t2]], B = weld[ix[t2 + 1]], C = weld[ix[t2 + 2]];
    nb[fill[A]++] = B; nb[fill[A]++] = C; nb[fill[B]++] = A; nb[fill[B]++] = C; nb[fill[C]++] = A; nb[fill[C]++] = B;
  }
  var plain = {}; ['shorts', 'skin', 'head', 'tendon', 'itb', 'achilles'].forEach(function (x) { plain[names.indexOf(x)] = 1; });
  var dist = new Float32Array(wn).fill(1e9), q = new Int32Array(wn), qh = 0, qt = 0;
  for (var v = 0; v < wn; v++) {
    for (var e = deg[v]; e < deg[v + 1]; e++) if (wm[nb[e]] !== wm[v]) { dist[v] = 0; q[qt++] = v; break; }
  }
  while (qh < qt) {
    var c = q[qh++];
    for (var e2 = deg[c]; e2 < deg[c + 1]; e2++) { var o = nb[e2]; if (dist[o] > dist[c] + 1) { dist[o] = dist[c] + 1; q[qt++] = o; } }
  }
  var out = new Float32Array(n), bv = new Float32Array(wn), wp = new Float32Array(wn * 3), wnn = new Float32Array(wn * 3);
  for (var i3 = 0; i3 < n; i3++) {
    var wv = weld[i3];
    if (plain[wm[wv]]) { out[i3] = 0; continue; }
    var x = Math.min(1, dist[wv] / 14);            /* ~1.6 units to full depth */
    out[i3] = Math.sqrt(x * (2 - x));                /* round, dome-like profile */
  }
  for (var i4 = 0; i4 < n; i4++) { var w4 = weld[i4]; bv[w4] = out[i4]; wp[w4 * 3] = pos[i4 * 3]; wp[w4 * 3 + 1] = pos[i4 * 3 + 1]; wp[w4 * 3 + 2] = pos[i4 * 3 + 2]; }
  /* the edge-count distance is stepped; relax it into a smooth dome (the
     muscle's border stays pinned at zero) */
  for (var sp = 0; sp < 8; sp++) {
    var bn2 = new Float32Array(wn);
    for (var v4 = 0; v4 < wn; v4++) {
      if (bv[v4] === 0) continue;
      var s4 = bv[v4], c4 = 1;
      for (var e4 = deg[v4]; e4 < deg[v4 + 1]; e4++) { s4 += bv[nb[e4]]; c4++; }
      bn2[v4] = s4 / c4;
    }
    bv = bn2;
  }
  for (var i8 = 0; i8 < n; i8++) out[i8] = bv[weld[i8]];
  /* slope of the swelling across the surface: tilts the shading normal so a
     working muscle's belly catches the light like a real mound */
  for (var t3 = 0; t3 < T; t3 += 3) {
    var a3 = weld[ix[t3]], b3 = weld[ix[t3 + 1]], c3 = weld[ix[t3 + 2]];
    var ux = wp[b3 * 3] - wp[a3 * 3], uy = wp[b3 * 3 + 1] - wp[a3 * 3 + 1], uz = wp[b3 * 3 + 2] - wp[a3 * 3 + 2];
    var vx = wp[c3 * 3] - wp[a3 * 3], vy = wp[c3 * 3 + 1] - wp[a3 * 3 + 1], vz = wp[c3 * 3 + 2] - wp[a3 * 3 + 2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    [a3, b3, c3].forEach(function (q3) { wnn[q3 * 3] += nx; wnn[q3 * 3 + 1] += ny; wnn[q3 * 3 + 2] += nz; });
  }
  var gW = new Float32Array(wn * 3);
  for (var v5 = 0; v5 < wn; v5++) {
    var nl = Math.hypot(wnn[v5 * 3], wnn[v5 * 3 + 1], wnn[v5 * 3 + 2]) || 1, Nx = wnn[v5 * 3] / nl, Ny = wnn[v5 * 3 + 1] / nl, Nz = wnn[v5 * 3 + 2] / nl;
    var gx = 0, gy = 0, gz = 0, cnt = 0;
    for (var e5 = deg[v5]; e5 < deg[v5 + 1]; e5++) {
      var o5 = nb[e5], dx5 = wp[o5 * 3] - wp[v5 * 3], dy5 = wp[o5 * 3 + 1] - wp[v5 * 3 + 1], dz5 = wp[o5 * 3 + 2] - wp[v5 * 3 + 2];
      var dd = dx5 * dx5 + dy5 * dy5 + dz5 * dz5; if (dd < 1e-8) continue;
      var db = (bv[o5] - bv[v5]) / dd; gx += db * dx5; gy += db * dy5; gz += db * dz5; cnt++;
    }
    if (cnt) { gx *= 2 / cnt; gy *= 2 / cnt; gz *= 2 / cnt; }
    var gn = gx * Nx + gy * Ny + gz * Nz; gx -= gn * Nx; gy -= gn * Ny; gz -= gn * Nz;
    var gl = Math.hypot(gx, gy, gz); if (gl > 1.5) { gx *= 1.5 / gl; gy *= 1.5 / gl; gz *= 1.5 / gl; }
    gW[v5 * 3] = gx; gW[v5 * 3 + 1] = gy; gW[v5 * 3 + 2] = gz;
  }
  /* smooth the slope a little so it shades without facets */
  for (var pass = 0; pass < 5; pass++) {
    var g2 = new Float32Array(wn * 3);
    for (var v6 = 0; v6 < wn; v6++) {
      var sx = gW[v6 * 3] * 2, sy = gW[v6 * 3 + 1] * 2, sz = gW[v6 * 3 + 2] * 2, c6 = 2;
      for (var e6 = deg[v6]; e6 < deg[v6 + 1]; e6++) { var o6 = nb[e6]; if (wm[o6] !== wm[v6]) continue; sx += gW[o6 * 3]; sy += gW[o6 * 3 + 1]; sz += gW[o6 * 3 + 2]; c6++; }
      g2[v6 * 3] = sx / c6; g2[v6 * 3 + 1] = sy / c6; g2[v6 * 3 + 2] = sz / c6;
    }
    gW = g2;
  }
  var gOut = new Float32Array(n * 3);
  for (var i7 = 0; i7 < n; i7++) { var w7 = weld[i7]; if (plain[wm[w7]]) continue; gOut[i7 * 3] = gW[w7 * 3]; gOut[i7 * 3 + 1] = gW[w7 * 3 + 1]; gOut[i7 * 3 + 2] = gW[w7 * 3 + 2]; }
  return { b: out, g: gOut };
}
function redrawAll() { mounts.forEach(function (m) { m.done = false; }); }
function loadTex(src, nearest, srgb) {
  var t = new THREE.TextureLoader().load(src, function () { redrawAll(); });
  if (nearest) {
    t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false;
  } else {
    t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4;
  }
  if (srgb && 'colorSpace' in t) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/* ---------- palette for the body's own muscle list ---------- */
var BPAL = null, BPALDATA = null, BMUS = null;
var SHORTS_IDX = -1;
/* direction the fibres run in each muscle, on the body's rest shape
   (x forward, y up, z out to the side; z flips for the other side) */
var FIBRE = {
  delt_front: [0.3, -1, 0.2], delt_mid: [0, -1, 0.4], delt_rear: [-0.3, -1, 0.2],
  pec_clav: [0.1, -0.45, 1], pec_stern: [0, 0.08, 1], serratus: [0.5, 0.55, 0.65],
  lats: [0, 0.85, 0.55], teres: [0, 0.3, 1], traps_up: [0, -0.65, 1], traps_mid: [0, 0, 1],
  traps_low: [0, 0.85, 0.55], rhomb: [0, 0.6, 1], infra: [0, 0.25, 1], erector: [0, 1, 0],
  lowback: [0, 1, 0], rectus_ab: [0, 1, 0], oblique: [0.6, 0.75, 0.3],
  biceps_long: [0, -0.72, 0.7], biceps_short: [0, -0.72, 0.7], brachialis: [0, -0.72, 0.7],
  triceps_long: [0, -0.72, 0.7], triceps_lat: [0, -0.72, 0.7], triceps_med: [0, -0.72, 0.7],
  brachiorad: [0, -0.72, 0.7], forearm_ext: [0, -0.72, 0.7], forearm_flex: [0, -0.72, 0.7],
  glute_max: [0, 0.5, 1], glute_med: [0, 0.45, 1], tfl: [0, 1, 0.2], rect_fem: [0.05, 1, 0],
  vastus_lat: [0, 1, 0.2], vastus_med: [0, 1, -0.25], adductor: [0, 1, -0.45], sartorius: [0.45, 1, -0.5],
  ham_bf: [0, 1, 0.1], ham_st: [0, 1, -0.1], gastroc_lat: [0, 1, 0], gastroc_med: [0, 1, 0],
  soleus: [0, 1, 0], tib_ant: [0, 1, 0], peroneal: [0, 1, 0], scm: [0.5, 1, -0.4], neck_post: [0, 1, 0]
};
function fibreTable() {
  var out = [];
  for (var i = 0; i < 64; i++) {
    var d = (BMUS && FIBRE[BMUS[i]]) || [0, 0, 0], l = Math.hypot(d[0], d[1], d[2]) || 1;
    out.push(new THREE.Vector3(d[0] / l, d[1] / l, d[2] / l));
  }
  return out;
}
function initBodyPalette(list) {
  BMUS = list; SHORTS_IDX = list.indexOf('shorts');
  BPALDATA = new Uint8Array(64 * 4);
  BPAL = new THREE.DataTexture(BPALDATA, 64, 1, THREE.RGBAFormat);
  BPAL.minFilter = BPAL.magFilter = THREE.NearestFilter;
  BPAL.needsUpdate = true;
  setBodyPalette({});
}
function setBodyPalette(weights) {
  if (!BMUS) return;
  var w = {};
  for (var key in MFEED) {
    var v = weights[key];
    if (v == null) continue;
    MFEED[key].forEach(function (g) { w[g] = Math.max(w[g] || 0, v); });
  }
  for (var i = 0; i < BMUS.length && i < 64; i++) {
    var name = BMUS[i], c;
    if (name === 'shorts') c = SHORTS;
    else if (name === 'skin' || name === 'head') c = TISSUE;
    else if (name === 'tendon' || name === 'itb' || name === 'achilles') c = TENDON;
    else c = muscleRGB(w[name] || 0);
    var act = (name === 'shorts' || name === 'skin' || name === 'head' || name === 'tendon' || name === 'itb' || name === 'achilles') ? 0 : clamp(w[name] || 0, 0, 1);
    BPALDATA[i * 4] = c[0]; BPALDATA[i * 4 + 1] = c[1]; BPALDATA[i * 4 + 2] = c[2]; BPALDATA[i * 4 + 3] = Math.round(act * 255);
  }
  BPAL.needsUpdate = true;
}

/* target-muscle view: primary movers in red, secondary in blue; the harder
   a muscle is working at this moment of the movement, the darker it is */
var ANAT_RED = [206, 46, 38], ANAT_BLUE = [52, 116, 216];
var RED_RAMP = [[246, 214, 208], [226, 104, 88], [196, 40, 30], [118, 12, 8]];
var BLUE_RAMP = [[214, 228, 248], [120, 166, 232], [50, 106, 210], [18, 44, 128]];
function rampAt(R0, v) {
  var x = clamp(v, 0, 1) * 3, i = Math.min(2, Math.floor(x)), f = x - i, a = R0[i], b = R0[i + 1];
  return [Math.round(a[0] + (b[0] - a[0]) * f), Math.round(a[1] + (b[1] - a[1]) * f), Math.round(a[2] + (b[2] - a[2]) * f)];
}
function setAnatomyPalette(an, mus) {
  if (!BMUS) return;
  mus = mus || an.mus || {};
  var role = {}, val = {};
  (an.secondary || []).forEach(function (k) { (MFEED[k] || []).forEach(function (n) { role[n] = 2; val[n] = Math.max(val[n] || 0, mus[k] || 0); }); });
  (an.primary || []).forEach(function (k) { (MFEED[k] || []).forEach(function (n) { role[n] = 1; val[n] = Math.max(val[n] || 0, mus[k] || 0); }); });
  for (var i = 0; i < BMUS.length && i < 64; i++) {
    var name = BMUS[i], c;
    if (name === 'shorts') c = SHORTS;
    else if (name === 'skin' || name === 'head') c = TISSUE;
    else if (name === 'tendon' || name === 'itb' || name === 'achilles') c = TENDON;
    else if (role[name]) c = rampAt(role[name] === 1 ? RED_RAMP : BLUE_RAMP, 0.05 + 0.95 * Math.pow(val[name] || 0, 1.5));
    else c = TISSUE;
    BPALDATA[i * 4] = c[0]; BPALDATA[i * 4 + 1] = c[1]; BPALDATA[i * 4 + 2] = c[2]; BPALDATA[i * 4 + 3] = 0;
  }
  BPAL.needsUpdate = true;
}
function anatomyPalette() {
  var h = function (c) { return '#' + c.map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''); };
  return { primary: h(ANAT_RED), secondary: h(ANAT_BLUE) };
}

/* ---------- toes ----------
   The skeleton has no toe joints, so the toes bend in the shader: each foot
   gets a rotation about the ball of the foot, chosen so the toes lie flat
   on the floor when the foot stands on its ball (push-ups, planks) instead
   of the body balancing on its toe tips. */
var TOE_U = { l: { value: null }, r: { value: null } };
function toeU() { if (!TOE_U.l.value) { TOE_U.l.value = new THREE.Matrix4(); TOE_U.r.value = new THREE.Matrix4(); } return TOE_U; }
function toeWeights(g, rig) {
  var P = g.getAttribute('position'), SI = g.getAttribute('skinIndex'), SW = g.getAttribute('skinWeight'), n = P.count;
  var out = new Float32Array(n), F = { l: rig.byName['foot-l'], r: rig.byName['foot-r'] };
  var v = new THREE.Vector3();
  for (var i = 0; i < n; i++) {
    ['l', 'r'].forEach(function (sd) {
      var B = F[sd]; if (!B) return; var w = 0;
      for (var c = 0; c < 4; c++) if (SI.getComponent(i, c) === B.i) w += SW.getComponent(i, c);
      if (w < 0.4) return;
      v.set(P.getX(i), P.getY(i), P.getZ(i)).sub(B.head);
      var t = v.dot(B.dir) / B.len, x = Math.max(0, Math.min(1, (t - 0.95) / 0.14)), k = x * x * (3 - 2 * x);
      if (k > 0) out[i] = (sd === 'r' ? 1 : -1) * k * Math.min(1, w * 1.3);
    });
  }
  return out;
}
var _toeTmp = null;
function toeMatrix(rig, sd, floorY, out) {
  var B = rig.byName['foot-' + sd]; out.identity(); if (!B) return 0;
  if (!_toeTmp) _toeTmp = { S: new THREE.Matrix4(), b: new THREE.Vector3(), t: new THREE.Vector3(), L: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), r: new THREE.Vector3(), m: new THREE.Matrix4() };
  var T = _toeTmp;
  T.S.multiplyMatrices(B.bone.matrixWorld, rig.skeleton.boneInverses[B.i]);
  T.b.copy(B.tail).applyMatrix4(T.S);
  T.t.copy(B.head).addScaledVector(B.dir, B.len * 1.4).applyMatrix4(T.S);
  T.L.setFromMatrixColumn(B.rest, 2).transformDirection(T.S);
  T.v.subVectors(T.t, T.b);
  var wC = smooth01(5.0, 2.4, T.b.y - floorY);        /* is the ball of the foot down at the floor? */
  if (wC <= 0) return 0;
  var need = -0.45;                                   /* toes no lower than the sole under the ball */
  if (T.v.y >= need) return 0;
  var rotY = function (a) { T.q.setFromAxisAngle(T.L, a); return T.r.copy(T.v).applyQuaternion(T.q).y; };
  var sg = rotY(0.05) > rotY(-0.05) ? 1 : -1, lo = 0, hi = 1.35;
  if (rotY(sg * hi) < need) lo = hi;
  else for (var it = 0; it < 12; it++) { var md = (lo + hi) / 2; if (rotY(sg * md) >= need) hi = md; else lo = md; }
  var a = sg * hi * wC;
  /* the same turn about the same axis, in the body's rest pose */
  var Lr = new THREE.Vector3().setFromMatrixColumn(B.rest, 2);
  T.m.makeRotationAxis(Lr, a);
  out.makeTranslation(B.tail.x, B.tail.y, B.tail.z).multiply(T.m).multiply(new THREE.Matrix4().makeTranslation(-B.tail.x, -B.tail.y, -B.tail.z));
  return a;
}

/* ---------- rig ---------- */
function V3(a) { return new THREE.Vector3(a[0], a[1], a[2]); }
function smooth01(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
function Rig(data) {
  this.meta = data.meta;
  this.bones = []; this.byName = {};
  var self = this, inv = [], m4 = new THREE.Matrix4();
  data.meta.bones.forEach(function (b, i) {
    var head = V3(b.h), tail = V3(b.t);
    var dir = tail.clone().sub(head).normalize();
    var ant = new THREE.Vector3(1, 0, 0);
    ant.addScaledVector(dir, -ant.dot(dir));
    if (ant.lengthSq() < 1e-6) ant.set(0, 0, 1).cross(dir);
    ant.normalize();
    var lat = new THREE.Vector3().crossVectors(ant, dir).normalize();
    m4.makeBasis(ant, dir, lat); m4.setPosition(head);
    var bone = new THREE.Bone();
    bone.name = b.n; bone.matrixAutoUpdate = false;
    bone.matrix.copy(m4); bone.matrixWorld.copy(m4);
    inv.push(new THREE.Matrix4().copy(m4).invert());
    self.bones.push(bone);
    self.byName[b.n] = { bone: bone, head: head, tail: tail, dir: dir,
                         len: tail.distanceTo(head), rest: m4.clone(), i: i };
  });
  this.skeleton = new THREE.Skeleton(this.bones, inv);
  this.root = new THREE.Group();
  this.bones.forEach(function (b) { self.root.add(b); });
}
var _bm = null, _ba = null, _bd = null, _bl = null;
Rig.prototype.place = function (name, head, dir, ant, stretch) {
  var B = this.byName[name]; if (!B) return;
  if (!_bm) { _bm = new THREE.Matrix4(); _ba = new THREE.Vector3(); _bd = new THREE.Vector3(); _bl = new THREE.Vector3(); }
  _bd.copy(dir).normalize();
  _ba.copy(ant); _ba.addScaledVector(_bd, -_ba.dot(_bd));
  if (_ba.lengthSq() < 1e-6) _ba.set(0, 0, 1).cross(_bd);
  _ba.normalize();
  _bl.crossVectors(_ba, _bd).normalize();
  if (!B.world0) B.world0 = new THREE.Matrix4();
  B.world0.makeBasis(_ba, _bd, _bl); B.world0.setPosition(head);
  _bm.makeBasis(_ba, _bd, _bl);
  if (stretch && stretch !== 1) _bm.scale(new THREE.Vector3(1, stretch, 1));
  _bm.setPosition(head);
  B.bone.matrix.copy(_bm); B.bone.matrixWorld.copy(_bm);
};
Rig.prototype.worldOf = function (p, pt) {
  var Pb = this.byName[p];
  if (!Pb.restInv) Pb.restInv = new THREE.Matrix4().copy(Pb.rest).invert();
  return pt.clone().applyMatrix4(new THREE.Matrix4().copy(Pb.bone.matrixWorld).multiply(Pb.restInv));
};
Rig.prototype.follow = function (name, p, ang) {
  var B = this.byName[name], Pb = this.byName[p];
  if (!B || !Pb) return;
  var m = new THREE.Matrix4().copy(Pb.world0 || Pb.rest)
    .multiply(new THREE.Matrix4().copy(Pb.rest).invert().multiply(B.rest));
  if (ang) m.multiply(new THREE.Matrix4().makeRotationZ(ang));
  B.bone.matrix.copy(m); B.bone.matrixWorld.copy(m);
  if (!B.world0) B.world0 = new THREE.Matrix4();
  B.world0.copy(m);
};
Rig.prototype.curl = function (sfx, t, thumb) {
  t = clamp(t, 0, 1);
  for (var n = 1; n <= 5; n++) {
    var a = (n === 1) ? [0.5, 0.45, 0.3] : [1.0, 1.1, 0.8];
    var tn = (n === 1 && thumb != null) ? t * thumb : t;
    for (var k = 1; k <= 3; k++) {
      this.follow('f' + n + k + '-' + sfx,
        k === 1 ? ('hand-' + sfx) : ('f' + n + (k - 1) + '-' + sfx), -a[k - 1] * tn);
    }
  }
};
/* a hand's (or finger's) 'front' axis is its thumb side; the palm faces
   along the bone's third axis, mirrored between the two hands. This gives
   the front axis that turns the palm toward N. */
function palmAnt(sfx, dir, N) { return new THREE.Vector3().crossVectors(dir, N).normalize().multiplyScalar((sfx === 'l' ? 1 : -1) * (window.__palmS || -1)); }
/* thumb closed round the bar from underneath (opposite the fingers), so it
   is seen wrapping the bar instead of being lost inside it */
Rig.prototype.wrapThumb = function (sfx, C, U, N, rho) {
  var B0 = this.byName['f11-' + sfx]; if (!B0) return;
  var e = B0.bone.matrix.elements, head = new THREE.Vector3(e[12], e[13], e[14]);
  var ang = function (P) { var v = P.clone().sub(C); return Math.atan2(v.dot(U), -v.dot(N)); };
  var pt = function (a) { return C.clone().addScaledVector(N, -rho * Math.cos(a)).addScaledVector(U, rho * Math.sin(a)); };
  var along = new THREE.Vector3().crossVectors(U, N).normalize(), zoff = head.clone().sub(C).dot(along);
  var th = Math.min(ang(head), 0.2);
  for (var k = 1; k <= 3; k++) {
    var nm = 'f1' + k + '-' + sfx, B = this.byName[nm]; if (!B) return;
    var L = B.len, lo = th - 2.6, hi = th, at = function (a) { return pt(a).addScaledVector(along, zoff * (k === 1 ? 0.85 : k === 2 ? 0.6 : 0.4)); };
    for (var it = 0; it < 14; it++) { var md = (lo + hi) / 2; if (at(md).distanceTo(head) < L) hi = md; else lo = md; }
    var tgt = at(lo);
    var dir = tgt.clone().sub(head).normalize();
    var inw = C.clone().sub(head.clone().addScaledVector(dir, L * 0.5)); inw.addScaledVector(dir, -inw.dot(dir)).normalize();
    this.place(nm, head, dir, palmAnt(sfx, dir, inw), 1);
    head = head.clone().addScaledVector(dir, L); th = lo;
  }
};
/* fingers closed round the bar: each joint laid on a circle about the bar's
   centre, so the fingers hug it from behind, over the top and down the front */
Rig.prototype.wrapFingers = function (sfx, C, U, N, rho) {
  for (var n = 2; n <= 5; n++) {
    var B1 = this.byName['f' + n + '1-' + sfx]; if (!B1) continue;
    var e = B1.bone.matrix.elements, head = new THREE.Vector3(e[12], e[13], e[14]);
    var ang = function (P) { var v = P.clone().sub(C); return Math.atan2(v.dot(U), -v.dot(N)); };
    var th = ang(head);
    for (var k = 1; k <= 3; k++) {
      var nm = 'f' + n + k + '-' + sfx, B = this.byName[nm]; if (!B) break;
      var L = B.len, pt = function (a) { return C.clone().addScaledVector(N, -rho * Math.cos(a)).addScaledVector(U, rho * Math.sin(a)); };
      var lo = th, hi = th + 2.6;
      for (var it = 0; it < 14; it++) { var md = (lo + hi) / 2; if (pt(md).distanceTo(head) < L) lo = md; else hi = md; }
      var tgt = pt(hi); tgt.addScaledVector(new THREE.Vector3().crossVectors(U, N).normalize(), 0);
      var dir = tgt.clone().sub(head).normalize();
      var inward = C.clone().sub(head.clone().addScaledVector(dir, L * 0.5)); inward.addScaledVector(dir, -inward.dot(dir)).normalize();
      this.place(nm, head, dir, palmAnt(sfx, dir, inward), 1);
      head = head.clone().addScaledVector(dir, L); th = hi;
    }
  }
};
Rig.prototype.pose = function (j, antXY, extras, grip, floor) {
  if (this.ankleH == null) { var fb0 = this.byName['foot-l']; this.ankleH = fb0 ? fb0.head.y : 2.5; }
  var floorRef = 0;
  /* 'floor' only counts when the drawing really touches it (not when lying on a bench) */
  if (floor) { var lowJ = Math.min.apply(null, ['w', 'f', 'k', 'p', 's'].map(function (q) { return w2(j[q])[1]; })); if (lowJ > 7) { floor = false; var onProp = true; } }
  var S = w2(j.s), Pv = w2(j.p), H = w2(j.h), E = w2(j.e), W = w2(j.w), K = w2(j.k), F = w2(j.f);
  var rsz0 = Math.abs(this.byName['uarm-l'].head.z);
  this.archShift = this.gripKind === 'archer' && floor ? -smooth01(12.5, 5.5, S[1] - W[1]) * rsz0 * 1.05
    : (this.archerHang && grip > 0.5 && W[1] > S[1]) ? -smooth01(15, 7, W[1] - S[1]) * rsz0 * 1.35
    : (this.latShift && floor) ? this.latShift * rsz0 : 0;
  /* hanging with straight arms: how far the shoulders are shrugged up toward
     the ears. A dead hang lets them rise; a scapular pull (or active hang)
     pulls them down, lifting the body a few cm with the arms still straight */
  this.shrug = 0;
  if (grip > 0.5 && W[1] > S[1] + 6) {
    var reach = Math.hypot(W[0] - S[0], W[1] - S[1]);
    var bendOff = Math.abs((E[0] - S[0]) * (W[1] - S[1]) - (E[1] - S[1]) * (W[0] - S[0])) / Math.max(reach, 1e-3);
    this.shrug = smooth01(14.2, 16.6, reach) * smooth01(2.5, 0.8, bendOff);
  }
  /* kneeling: hips can't be higher above the knee than this body's thigh allows */
  if (floor && K[1] <= floorRef + 5.5 && F[1] <= floorRef + 6 && (Pv[1] - K[1]) > 6) {
    var tL = this.byName['thigh-l'].len * 0.95, kdx = Pv[0] - K[0];
    var maxUp = Math.sqrt(Math.max(1, tL * tL - kdx * kdx));
    if (Pv[1] - K[1] > maxUp) Pv = [Pv[0], K[1] + maxUp];
  }
  var ant = this.sideFace ? new THREE.Vector3(0, 0, this.sideFace) : new THREE.Vector3(antXY[0], antXY[1], 0);
  var self = this;
  var up = unit2(sub(S, Pv));
  var upV = new THREE.Vector3(up[0], up[1], 0);
  function P3(p, z) { return new THREE.Vector3(p[0], p[1], z || 0); }

  /* torso: turn the whole rest spine rigidly so its natural S-curve is kept */
  var bP = this.byName['pelvis'], bC = this.byName['chest'], bN = this.byName['neck'], bH = this.byName['head'];
  var rUp = bC.tail.clone().sub(bP.head).normalize();
  var rAnt = new THREE.Vector3(1, 0, 0); rAnt.addScaledVector(rUp, -rAnt.dot(rUp)).normalize();
  var rLat = new THREE.Vector3().crossVectors(rAnt, rUp);
  var tAnt = ant.clone(); tAnt.addScaledVector(upV, -tAnt.dot(upV));
  if (tAnt.lengthSq() < 1e-6) tAnt.set(1, 0, 0);
  tAnt.normalize();
  var tLat = new THREE.Vector3().crossVectors(tAnt, upV);
  var Rm = new THREE.Matrix4().makeBasis(tAnt, upV, tLat)
    .multiply(new THREE.Matrix4().makeBasis(rAnt, rUp, rLat).transpose());
  var X0 = new THREE.Vector3(1, 0, 0);
  var spineLen = len2(sub(S, Pv));
  var restSpine = bC.tail.distanceTo(bP.head);
  var sStretch = clamp(spineLen / restSpine, 0.78, 1.3);
  var pelvisHead = P3(Pv, 0);
  /* deep tucks round the lower back: the pelvis tucks under (and the lumbar
     spine follows part way) so the knees reach the chest without passing
     into it. Measured from the drawing's hip fold. */
  var tuckQ = { pelvis: new THREE.Matrix4(), spine: new THREE.Matrix4() }, tiltP = 0;
  this.tuckAxis = null;
  if (!this.sideFace) {
    var dnT = upV.clone().negate(), antT = ant.clone(); antT.z = 0; antT.addScaledVector(dnT, -antT.dot(dnT));
    if (antT.lengthSq() > 1e-6) { antT.normalize();
      var fxReq = 0;
      [K, extras && extras.leg ? w2(extras.leg.k) : null].forEach(function (kk) { if (!kk) return;
        var v = new THREE.Vector3(kk[0] - Pv[0], kk[1] - Pv[1], 0); if (v.lengthSq() < 1e-6) return; v.normalize();
        var f = Math.atan2(v.dot(antT), v.dot(dnT)); if (f < -1.3) f += 2 * Math.PI; fxReq = Math.max(fxReq, f); });
      var tk = clamp(fxReq - 1.6, 0, 1.1) * (window.__noTuck ? 0 : 1);
      if (tk > 0) {
        var ax = new THREE.Vector3().crossVectors(dnT, antT).normalize();
        tiltP = tk * (window.__tiltK || 0.45);
        tuckQ.pelvis.makeRotationAxis(ax, tiltP); tuckQ.spine.makeRotationAxis(ax, tk * (window.__tiltS || 0.25));
        this.tuckAxis = ax;
      }
    }
  }
  this.pelvisTilt = tiltP;
  /* keep the chest (and so the shoulders) where the drawing puts it: the
     rounding moves the hips, not the shoulders */
  if (tiltP) {
    var topA = pelvisHead.clone(), topB = pelvisHead.clone();
    ['pelvis', 'spine', 'chest'].forEach(function (nm) { var B = self.byName[nm];
      topA.addScaledVector(B.dir.clone().applyMatrix4(Rm).normalize(), B.len * sStretch);
      topB.addScaledVector(B.dir.clone().applyMatrix4(tuckQ[nm] ? tuckQ[nm].clone().multiply(Rm) : Rm).normalize(), B.len * sStretch); });
    pelvisHead.add(topA.sub(topB));
  }
  var cur = pelvisHead.clone();
  ['pelvis', 'spine', 'chest'].forEach(function (nm) {
    var B = self.byName[nm];
    var Rb = tuckQ[nm] ? tuckQ[nm].clone().multiply(Rm) : Rm;
    var d = B.dir.clone().applyMatrix4(Rb).normalize();
    self.place(nm, cur.clone(), d, X0.clone().applyMatrix4(Rb), sStretch);
    cur.addScaledVector(d, B.len * sStretch);
  });

  /* neck + head: tip the rest neck toward the pose's head point, gently */
  var rN = bH.tail.clone().sub(bN.head).applyMatrix4(Rm);
  var nd = new THREE.Vector3(H[0] - S[0], H[1] - S[1], 0);
  var th = Math.atan2(nd.y, nd.x) - Math.atan2(rN.y, rN.x);
  while (th > Math.PI) th -= 2 * Math.PI;
  while (th < -Math.PI) th += 2 * Math.PI;
  th = clamp(th * 0.6, -0.6, 0.6);
  var Rn = new THREE.Matrix4().makeRotationZ(th).multiply(Rm);
  self.place('neck', self.worldOf('chest', bN.head), bN.dir.clone().applyMatrix4(Rn), X0.clone().applyMatrix4(Rn), 1);
  self.follow('head', 'neck');

  /* variants the side-on drawings can't show: a free arm (one-arm moves) and legs spread wide */
  var gripAll = grip, gkAll = String(self.gripKind || ''), freeArm = /free/.test(gkAll), freeOut = /freeOut/.test(gkAll), straddle = /straddle/.test(gkAll);
  var handPts = [], anklePts = [], lowPts = [], handsPlantedY = null, shPts = [], surfHands = [], plantedW = [], footSup = [], plantedSides = [], contacts = [], handSup = [];
  self.__freeHand = null;
  /* each limb's 'front' turns with the limb itself (no flip when a limb
     points the way the body faces) */
  var CH = (upV.y * ant.x - upV.x * ant.y) >= 0 ? 1 : -1;
  this.CH = CH;
  function frontOf(d) { var f = new THREE.Vector3(-d.y, d.x, 0).multiplyScalar(CH); return f.lengthSq() > 1e-8 ? f.normalize() : ant.clone(); }
  /* joints only bend one way: knees never forward, elbows never backward */
  /* clamp the bend angle in the movement plane (continuous, never collapses) */
  var prevH = self._prevHinge || (self._prevHinge = {});
  function limitHinge(d, parent, flexSign, deep, key) {
    var px = parent.x, py = parent.y, pl = Math.hypot(px, py), dl = Math.hypot(d.x, d.y);
    if (pl < 1e-6 || dl < 1e-6) return d;
    px /= pl; py /= pl;
    var th = Math.atan2(px * d.y - py * d.x, px * d.x + py * d.y);
    var f = th * flexSign * CH;          /* > 0 means bending the right way */
    if (f >= -0.03) { if (key) prevH[key] = f; return d; }
    /* past ~145 degrees the bend could be deep flexion or hyperextension:
       keep whichever is closer to the previous frame (straight for a still) */
    /* bent "backwards" by more than 90 degrees can only mean folded the right
       way past 180 in the drawing: treat as deep flexion; less than that is a
       slightly over-straight joint in the drawing: straighten it */
    var useDeep = f < -Math.PI / 2;
    var tc = useDeep ? 2.85 * flexSign * CH : -0.03 * flexSign * CH;
    if (key) prevH[key] = useDeep ? 2.85 : -0.03;
    var c = Math.cos(tc), sn = Math.sin(tc);
    d.x = (px * c - py * sn) * dl; d.y = (px * sn + py * c) * dl;
    return d;
  }
  var DOWN = new THREE.Vector3(0, -1, 0), UPW = new THREE.Vector3(0, 1, 0);
  /* which way the fingers point when a palm is planted: toward the head
     in a plank, otherwise forward along the body's front */
  /* fingers point toward the head when the body is level or upside down,
     forward when upright -- blended so planted palms never flip */
  var tl0 = Math.hypot(S[0] - Pv[0], S[1] - Pv[1]) || 1;
  var uprt = smooth01(0.35, 0.8, (S[1] - Pv[1]) / tl0);
  var headsC = clamp((S[0] - Pv[0]) / (0.35 * tl0), -1, 1), antC = clamp(ant.x * 3, -1, 1);
  var fxx = headsC * (1 - uprt) + antC * uprt + antC * (1 - Math.abs(headsC)) * (1 - uprt);
  var fingerFwd = new THREE.Vector3(fxx, 0, 0);
  if (Math.abs(fxx) < 0.35) fingerFwd.x = fxx >= 0 ? 0.35 : -0.35;
  fingerFwd.normalize();
  [['l', 1], ['r', -1]].forEach(function (p) {
    var sfx = p[0];
    self.follow('clav-' + sfx, 'chest');
    if (self.gripLocal) delete self.gripLocal[sfx];
    var ua = self.byName['uarm-' + sfx], fa = self.byName['farm-' + sfx], hb = self.byName['hand-' + sfx];
    var shoulder = self.worldOf('chest', ua.head);
    shPts.push({ fk: shoulder.clone(), want: P3(S, shoulder.z) });
    var far = (p[1] < 0) && extras && extras.arm;
    var isFree = freeArm && p[1] < 0, grip = isFree ? 0 : gripAll;
    var eP = far ? w2(extras.arm.e) : E, wP = far ? w2(extras.arm.w) : W;
    /* keep the pose's joint angles; segment lengths come from the body */
    var d1 = new THREE.Vector3(eP[0] - S[0], eP[1] - S[1], -shoulder.z * 0.06);
    if (d1.lengthSq() < 1e-6) d1.set(0, -1, 0);
    var d2p = new THREE.Vector3(wP[0] - eP[0], wP[1] - eP[1], 0);
    if (grip > 0.5 && self.barAxis === 'x') {
      /* parallel bars sit just outside the hips: arms angle slightly outward */
      var sgz = shoulder.z >= 0 ? 1 : -1;
      d1.z = sgz * 0.07 * d1.length(); d2p.z = sgz * 0.07 * d2p.length();
    }
    /* a seated reach toward the feet isn't a support: arms must be roughly
       vertical when the torso is upright */
    var torsoUp = (S[1] - Pv[1]) > 0.6 * Math.hypot(S[0] - Pv[0], S[1] - Pv[1]);
    var poseDown = ((wP[1] - eP[1]) < -0.5 || (wP[1] - S[1]) < -2);
    var wVert = torsoUp ? smooth01(0.95, 0.6, Math.abs(wP[0] - S[0]) / Math.max(0.5, Math.abs(wP[1] - S[1]))) : 1;
    /* hands planted (floor or bench): hand fixed, arm solved from shoulder to
       hand with the body's real arm length -- straight at the top of a press,
       bending smoothly to the bottom, elbows travelling back */
    var surf0 = null;
    (self.surfaces || []).forEach(function (q) { if (wP[0] > q.x0 - 1.5 && wP[0] < q.x1 + 1.5 && wP[1] > q.y - 1.5 && wP[1] < q.y + 9.5) surf0 = q; });
    var wArm = surf0 ? 1 : (floor ? smooth01(floorRef + 8, floorRef + 4.5, wP[1]) : 0);
    if (!(grip > 0.5) && d2p.y < -0.5 && wArm > 0 && d1.lengthSq() > 1e-6 && d2p.lengthSq() > 1e-6) {
      var poseArm = Math.hypot(eP[0] - S[0], eP[1] - S[1]) + Math.hypot(wP[0] - eP[0], wP[1] - eP[1]);
      var kA = (ua.len + fa.len) / Math.max(poseArm, 1e-3);
      var tv = new THREE.Vector3((wP[0] - S[0]) * kA, (wP[1] - S[1]) * kA, -shoulder.z * 0.05);
      /* a real push-up bottom keeps the shoulder about a forearm above the hand */
      var dlp = clamp(tv.length(), 0.56 * (ua.len + fa.len), ua.len + fa.len - 0.003);
      tv.normalize();
      var bxx = clamp((Pv[0] - S[0]) / 4, -1, 1) * (1 - uprt) + clamp(-ant.x * 3, -1, 1) * uprt;
      var backDir = new THREE.Vector3(Math.abs(bxx) < 0.2 ? (bxx >= 0 ? 0.2 : -0.2) : bxx, 0, 0);
      var plp = backDir.multiplyScalar(0.8).add(new THREE.Vector3(0, 0.55, Math.sign(shoulder.z || 1) * 0.35));
      plp.addScaledVector(tv, -plp.dot(tv)).normalize();
      var xap = (ua.len * ua.len - fa.len * fa.len + dlp * dlp) / (2 * dlp), hap = Math.sqrt(Math.max(0, ua.len * ua.len - xap * xap));
      var elp = tv.clone().multiplyScalar(xap).addScaledVector(plp, hap);
      var d2i = tv.clone().multiplyScalar(dlp).sub(elp);
      var l1 = d1.length(), l2 = d2p.length();
      d1.normalize().lerp(elp.normalize(), wArm).multiplyScalar(l1);
      d2p.normalize().lerp(d2i.normalize(), wArm).multiplyScalar(l2);
    }
    /* hanging from an overhead bar: hands a bit wider than the shoulders,
       elbows bending down and out to the sides like a real pull-up */
    /* overhead bar: the same arm solve all the way from the hang over the
       top of the bar (high pull, muscle-up), so the arm never switches rules */
    var hangIK = (grip > 0.5) && !far && !self.sideFace && (wP[1] > S[1] + 1.5 || (self.overhead && self.barAxis !== 'x'));
    var wSup = hangIK ? smooth01(S[1] + 1.5, S[1] - 4, wP[1]) : 0;   /* 0 hanging .. 1 in support over the bar */
    if (hangIK) {
      var side = shoulder.z >= 0 ? 1 : -1;
      var T = new THREE.Vector3(shoulder.x + (wP[0] - S[0]), shoulder.y + (wP[1] - S[1]), (self.restSZ || (self.restSZ = Math.abs(shoulder.z))) * side * (self.archerHang ? 2.5 : 1.55) - (self.archShift || 0));   /* grip width set from the shoulders at rest, so it never changes during the rep */
      var pa0 = new THREE.Vector2(eP[0] - S[0], eP[1] - S[1]), pb0 = new THREE.Vector2(wP[0] - eP[0], wP[1] - eP[1]);
      var pBend0 = (pa0.lengthSq() > 1e-6 && pb0.lengthSq() > 1e-6) ? Math.acos(clamp(pa0.normalize().dot(pb0.normalize()), -1, 1)) : 0;
      var wStraight = 1 - smooth01(0.15, 0.45, pBend0);
      if (wStraight < 1) {
      /* never let the bar pass through the head: at head height it sits
           in front of the face, chin over it */
        var hB = self.byName['head'];
        if (hB) {
          var hcW = self.worldOf('head', hB.head.clone().lerp(hB.tail, 0.45));
          var hr = hB.len * 0.62 + 0.9;
          var barY = T.y - 0.5 * self.byName['hand-' + sfx].len;
          var wNear = (1 - wStraight) * (1 - smooth01(hr, hr + 2.5, Math.abs(barY - hcW.y)));
          if (wNear > 0) {
            var antH = new THREE.Vector3(ant.x, ant.y, 0).normalize();
            var need = hcW.clone().sub(shoulder).dot(antH) + hr;
            var have = T.clone().sub(shoulder).dot(antH);
            if (have < need) T.addScaledVector(antH, (need - have) * wNear);
            /* top of a pull: chin clears the bar */
            var chinY = hcW.y - hB.len * 0.42;
            var wTop = smooth01(11, 7, wP[1] - S[1]) * wNear;
            if (barY > chinY - 0.4) T.y -= Math.min(3.5, barY - chinY + 0.4) * wTop;
          }
        }
      }
      var v = T.clone().sub(shoulder), dl = v.length();
      var a = ua.len, b2 = fa.len;
      /* a straight arm in the drawing stays straight here (dead/active hang) */
      var pa = new THREE.Vector2(eP[0] - S[0], eP[1] - S[1]), pb = new THREE.Vector2(wP[0] - eP[0], wP[1] - eP[1]);
      var pBend = (pa.lengthSq() > 1e-6 && pb.lengthSq() > 1e-6) ? Math.acos(clamp(pa.normalize().dot(pb.normalize()), -1, 1)) : 0;
      dl = dl + (a + b2 - 0.004 - dl) * (1 - smooth01(0.15, 0.45, pBend));
      dl = clamp(dl, Math.abs(a - b2) + 0.05, a + b2 - 0.003);
      v.normalize();
      var pole = new THREE.Vector3(0, 0, side).addScaledVector(ant, -0.35).add(new THREE.Vector3(0, -0.25, 0));
      if (wSup > 0) pole.lerp(new THREE.Vector3(0, 0.1, side * 0.35).addScaledVector(ant, -1), wSup);   /* elbows back over the bar */
      pole.addScaledVector(v, -pole.dot(v)).normalize();
      var xa = (a * a - b2 * b2 + dl * dl) / (2 * dl), ha = Math.sqrt(Math.max(0, a * a - xa * xa));
      var elbowIK = shoulder.clone().addScaledVector(v, xa).addScaledVector(pole, ha);
      d1.copy(elbowIK).sub(shoulder);
      var wristIK = shoulder.clone().addScaledVector(v, dl);
      d2p.copy(wristIK).sub(elbowIK);
      d2p.__z = true;
    }
    /* push-up hand placement: wide, diamond, archer, one-arm */
    var gk = self.gripKind;
    var latOn = !!(self.latShift || self.liftW);
    var onSurf0 = (self.surfaces || []).some(function (q) { return wP[0] > q.x0 - 1.5 && wP[0] < q.x1 + 1.5 && wP[1] > q.y - 1.5 && wP[1] < q.y + 9.5; });
    if ((gk && gk !== 'regular' || latOn) && !(grip > 0.5) && ((floor && wP[1] <= floorRef + 4.5) || onSurf0) && !hangIK) {
      var sd = shoulder.z >= 0 ? 1 : -1, az0 = Math.abs(shoulder.z);
      var dn1 = d1.clone().normalize(), dn2 = d2p.clone().normalize();
      var W0 = shoulder.clone().addScaledVector(dn1, ua.len).addScaledVector(dn2, fa.len);
      var behind = (gk === 'oneArm' && sd < 0);
      if (behind) {
        /* free hand rests on the lower back */
        /* hand on the lower back: a point behind the spine, just above the hips */
        var hipW = new THREE.Vector3(Pv[0], Pv[1], 0);
        var Tb = shoulder.clone().lerp(hipW, 0.72).addScaledVector(ant, -3.2); Tb.z = sd * 1.0;
        var vb = Tb.clone().sub(shoulder), dlb = clamp(vb.length(), Math.abs(ua.len - fa.len) + 0.1, ua.len + fa.len - 0.05); vb.normalize();
        var plb = new THREE.Vector3(0, 0, sd).addScaledVector(ant, -0.6); plb.addScaledVector(vb, -plb.dot(vb)).normalize();
        var xab = (ua.len * ua.len - fa.len * fa.len + dlb * dlb) / (2 * dlb), hab = Math.sqrt(Math.max(0, ua.len * ua.len - xab * xab));
        var elb = shoulder.clone().addScaledVector(vb, xab).addScaledVector(plb, hab);
        d1.copy(elb).sub(shoulder); d2p.copy(shoulder.clone().addScaledVector(vb, dlb)).sub(elb);
        d2p.__z = true; self.__freeHand = sfx;
      } else {
        var f = gk === 'wide' ? 2.05 : gk === 'diamond' ? 0.12 : gk === 'archer' ? 2.25 : gk === 'oneArm' ? 0.25 : 1;
        var T2 = W0.clone(); T2.z = sd * az0 * f;
        /* archer: both hands stay planted wide; the body travels over the
           bending arm while the other arm stays straight */
        if (gk === 'archer' || latOn) T2.z -= self.archShift || 0;
        /* one hand comes off the floor: a shoulder tap, or a handstand step */
        if (self.liftW > 0 && self.liftSide === sfx) {
          if (self.liftMode === 'tap') {
            var oppS = new THREE.Vector3(shoulder.x, shoulder.y, -shoulder.z * (window.__tapZ || 1.25)).addScaledVector(ant, window.__tapA || 4.2).addScaledVector(upV, -(window.__tapU || 2.6));   /* fingertips on the front of the other shoulder, hand outside the chest */
            T2.lerp(oppS, self.liftW);
          } else { T2.y += 3.2 * self.liftW; T2.addScaledVector(fingerFwd, 1.2 * self.liftW); }
          self.__liftW = self.__liftW || {}; self.__liftW[sfx] = self.liftW;
        }
        if (gk === 'diamond') T2.addScaledVector(fingerFwd, 0.6);
        var v2 = T2.clone().sub(shoulder), dl2 = v2.length(); v2.normalize();
        var A = ua.len, B = fa.len;
        if (gk === 'archer' && sd > 0) dl2 = A + B - 0.01;       /* the straight arm */
        dl2 = clamp(dl2, Math.abs(A - B) + 0.05, A + B - 0.003);
        var out = gk === 'wide' || gk === 'archer' ? 0.9 : gk === 'diamond' ? 1.15 : 0.5;
        var pl = fingerFwd.clone().negate().multiplyScalar(0.8).add(new THREE.Vector3(0, 0.6, sd * out));
        /* a shoulder tap: the elbow swings out in front, so the arm crosses
           in front of the chest instead of through it */
        if (self.liftW > 0 && self.liftSide === sfx && self.liftMode === 'tap') pl.lerp(ant.clone().multiplyScalar(1.0).add(new THREE.Vector3(0, 0, sd * 0.6)), self.liftW);
        pl.addScaledVector(v2, -pl.dot(v2)).normalize();
        var xa2 = (A * A - B * B + dl2 * dl2) / (2 * dl2), ha2 = Math.sqrt(Math.max(0, A * A - xa2 * xa2));
        var el2 = shoulder.clone().addScaledVector(v2, xa2).addScaledVector(pl, ha2);
        d1.copy(el2).sub(shoulder);
        d2p.copy(shoulder.clone().addScaledVector(v2, dl2)).sub(el2); d2p.__z = true;
      }
    }
    /* clap push-up: in the air the hands come together under the chest */
    var clapW = !(grip > 0.5) ? (self.clapW || 0) : 0;
    if (clapW > 0) {
      var sdc = shoulder.z >= 0 ? 1 : -1, Lc = ua.len + fa.len;
      var dn1c = d1.clone().normalize(), dn2c = d2p.clone().normalize();
      var W0c = shoulder.clone().addScaledVector(dn1c, ua.len).addScaledVector(dn2c, fa.len);
      var Tc = new THREE.Vector3(shoulder.x + fingerFwd.x * 2.2, shoulder.y - Lc * 0.62, sdc * 0.55);
      Tc.lerpVectors(W0c, Tc, clapW);
      var vc = Tc.clone().sub(shoulder), dlc = clamp(vc.length(), Math.abs(ua.len - fa.len) + 0.1, Lc - 0.02); vc.normalize();
      var plc = new THREE.Vector3(0, 0, sdc).addScaledVector(fingerFwd, -0.5); plc.addScaledVector(vc, -plc.dot(vc)).normalize();
      var xac = (ua.len * ua.len - fa.len * fa.len + dlc * dlc) / (2 * dlc), hac = Math.sqrt(Math.max(0, ua.len * ua.len - xac * xac));
      var elc = shoulder.clone().addScaledVector(vc, xac).addScaledVector(plc, hac);
      d1.copy(elc).sub(shoulder); d2p.copy(shoulder.clone().addScaledVector(vc, dlc)).sub(elc); d2p.__z = true;
    }
    if (isFree) { var szF = shoulder.z >= 0 ? 1 : -1; d1.z = szF * (freeOut ? 1.5 : 0.22) * Math.hypot(d1.x, d1.y); d2p.z = szF * (freeOut ? 1.5 : 0.05) * Math.hypot(d2p.x, d2p.y); d2p.__z = true; }
    /* arms overhead (handstand, hang, overhead press): the shoulder blade
       rotates up and the shoulder rises toward the ear, as a real one does,
       instead of the upper arm folding into the side of the chest */
    var tUp = self.worldOf('chest', self.byName['neck'].head).sub(self.worldOf('chest', self.byName['chest'].head)).normalize();
    var bendE = (d2p.lengthSq() > 1e-6) ? Math.acos(clamp(d1.clone().normalize().dot(d2p.clone().normalize()), -1, 1)) : 0;
    var elev = smooth01(0.1, 0.9, d1.clone().normalize().dot(tUp)) * (1 - 0.8 * smooth01(0.25, 0.9, bendE)) * (window.__noShrug ? 0 : 1);
    if (elev > 0) {
      var CB = self.byName['clav-' + sfx], clH = self.worldOf('chest', CB.head);
      var oldD = shoulder.clone().sub(clH);
      var outW = new THREE.Vector3(0, 0, shoulder.z >= 0 ? 1 : -1);
      shoulder.addScaledVector(tUp, elev * ua.len * 0.16).addScaledVector(outW, elev * ua.len * 0.04);
      var newD = shoulder.clone().sub(clH);
      var qc = new THREE.Quaternion().setFromUnitVectors(oldD.normalize(), newD.normalize());
      var mc = new THREE.Matrix4().makeTranslation(clH.x, clH.y, clH.z).multiply(new THREE.Matrix4().makeRotationFromQuaternion(qc))
        .multiply(new THREE.Matrix4().makeTranslation(-clH.x, -clH.y, -clH.z)).multiply(CB.bone.matrix);
      CB.bone.matrix.copy(mc); CB.bone.matrixWorld.copy(mc); if (CB.world0) CB.world0.copy(mc);
    }
    var armF = hangIK ? ant : frontOf(d1);
    if (!hangIK && elev > 0) { var aT = ant.clone(); armF = armF.clone().lerp(aT, elev).normalize(); }
    self.place('uarm-' + sfx, shoulder, d1, armF, 1);
    var elbow = shoulder.clone().addScaledVector(d1.normalize(), ua.len);
    var d2 = new THREE.Vector3(d2p.x, d2p.y, d2p.__z ? d2p.z : -shoulder.z * 0.05);
    if (d2.lengthSq() < 1e-6) d2.copy(d1);
    if (!hangIK && !d2p.__z) { limitHinge(d2, d1, 1, true, 'e' + sfx); d2.normalize(); }
    self.place('farm-' + sfx, elbow, d2, hangIK ? ant : frontOf(d2), 1);
    /* the forearm turns with the hand (half of the turn at the elbow end), so
       a rotated grip twists the whole forearm smoothly, not just the wrist */
    var alignFarm = function (hAnt) {
      var dn = d2.clone().normalize(), a0 = (hangIK ? ant.clone() : frontOf(d2)); a0.addScaledVector(dn, -a0.dot(dn)).normalize();
      var a1 = hAnt.clone(); a1.addScaledVector(dn, -a1.dot(dn)); if (a1.lengthSq() < 1e-6) return; a1.normalize();
      var mid = a0.clone().add(a1); if (mid.lengthSq() < 1e-4) mid = new THREE.Vector3().crossVectors(dn, a0);
      self.place('farm-' + sfx, elbow, d2, mid.normalize().lerp(a1, 0.3).normalize(), 1);
    };
    var wrist = elbow.clone().addScaledVector(d2.normalize(), fa.len);
    var surf = null;
    (self.surfaces || []).forEach(function (q) { if (wP[0] > q.x0 - 1.5 && wP[0] < q.x1 + 1.5 && wP[1] > q.y - 1.5 && wP[1] < q.y + 9.5) surf = q; });
    var wPl = (!(grip > 0.5) && poseDown && self.__freeHand !== sfx) ? (1 - ((self.liftSide === sfx && self.liftW) || 0)) * wVert * (surf ? smooth01(surf.y + 9.5, surf.y + 5.5, wP[1]) : (floor ? smooth01(floorRef + 8, floorRef + 4.5, wP[1]) : 0)) : 0;
    var planted = wPl > 0.5;
    if (planted && surf) surfHands.push({ fk: wrist, wantY: surf.y + 0.85, wantX: wP[0] });
    if (planted && surf) contacts.push({ q: surf, kind: 'hand', side: sfx, poseX: wP[0] });
    if (planted) { plantedW.push(wrist); plantedSides.push(sfx); }
    if (wPl > 0) handSup.push({ side: sfx, y: surf ? surf.y : 0, w: wPl });
    if (wPl > 0) {
      /* palm flat on the floor, fingers forward (eased in as the hand lands) */
      var hdF = fingerFwd.clone();
      var nrm = p[1] > 0 ? DOWN : UPW;
      var haF = new THREE.Vector3().crossVectors(hdF, nrm);
      var hd = d2.clone().normalize().lerp(hdF, wPl).normalize();
      var ha = frontOf(d2).lerp(haF, wPl).normalize();
      self.place('hand-' + sfx, wrist, hd, ha, 1); alignFarm(ha);
      self.curl(sfx, 0.08 * wPl + (grip || 0) * (1 - wPl));
      lowPts.push(wrist.y - 0.85, wrist.y + hd.y * hb.len - 0.45);
      if (!surf && wPl > 0.5) handsPlantedY = handsPlantedY == null ? wrist.y - 0.85 : Math.min(handsPlantedY, wrist.y - 0.85);
    } else if (clapW > 0) {
      /* palms turned in to meet, fingers forward */
      var hdc = d2.clone().normalize().lerp(fingerFwd.clone().addScaledVector(DOWN, 0.35).normalize(), clapW).normalize();
      var hac2 = palmAnt(sfx, hdc, new THREE.Vector3(0, 0, shoulder.z >= 0 ? -1 : 1));
      self.place('hand-' + sfx, wrist, hdc, hac2, 1); alignFarm(hac2);
      self.curl(sfx, 0.12);
      lowPts.push(wrist.y - 0.6, wrist.y + hdc.y * hb.len - 0.4);
    } else {
      /* parallel bars run front-to-back: turn the hand so the bar lies
         across the palm and the fingers close around it */
      var haG = hangIK ? ant : frontOf(d2), hdG = d2;
      /* the hand rolls around the bar with the forearm: straight up in a
         hang, over the top in a high pull or muscle-up -- the palm and
         fingers stay wrapped on the bar the whole way */
      var antH = new THREE.Vector3(ant.x >= 0 ? 1 : -1, 0, 0);
      var fxy = new THREE.Vector3(d2.x, d2.y, 0); var rollA = 0;
      if (fxy.lengthSq() > 1e-6) { fxy.normalize();
        var ang = Math.atan2(fxy.dot(antH), fxy.y); if (ang < -Math.PI / 2) ang += 2 * Math.PI;
        rollA = clamp(ang, -0.6, 2.0) * smooth01(0.6, -0.15, fxy.y); }
      var rq = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), antH).normalize(), rollA);
      var rollU = new THREE.Vector3(0, 1, 0).applyQuaternion(rq), rollN = ant.clone().applyQuaternion(rq);
      if (grip > 0.5 && self.barAxis === 'x') {
        /* palm on top of the bar, hand pointing forward and a little inward so
           the bar runs across the palm and the fingers close round its inner
           side -- held the same way the whole rep (the wrist bends instead) */
        hdG = dipHandDir(antH, shoulder.z);
        haG = palmAnt(sfx, hdG, new THREE.Vector3(0, -1, 0).addScaledVector(hdG, hdG.y).normalize());
      }
      /* overhead bar: the hand points straight up the near side of the bar,
         palm toward it, whatever angle the forearm is at */
      if (grip > 0.5 && hangIK && self.barAxis !== 'x') { hdG = rollU.clone(); haG = palmAnt(sfx, rollU, rollN); }
      /* human flag: each hand wraps round the vertical pole */
      var poleC = null;
      if (self.sideFace && grip > 0.5) {
        var pcx = w2([30, 0])[0];
        poleC = new THREE.Vector3(pcx, wrist.y, 0);
        var Np = poleC.clone().sub(wrist); Np.y = 0; if (Np.lengthSq() < 1e-6) Np.set(-1, 0, 0); Np.normalize();
        var Up = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), Np).normalize().multiplyScalar(sfx === 'l' ? -1 : 1);
        hdG = Up; haG = palmAnt(sfx, Up, Np);
        poleC.addScaledVector(Np, 0);
      }
      /* cable bar: an overhand grip, palms facing down at the top of the
         pull and back toward the thighs at the bottom */
      var cabN = null;
      if (grip > 0.3 && grip < 0.5) {
        var sgA = ant.x >= 0 ? 1 : -1, dn2g = d2.clone().normalize();
        cabN = new THREE.Vector3(dn2g.y * sgA, -dn2g.x * sgA, 0).multiplyScalar(-1); if (cabN.lengthSq() < 1e-6) cabN.set(0, -1, 0); cabN.normalize();
        hdG = dn2g; haG = palmAnt(sfx, hdG, cabN);
      }
      self.place('hand-' + sfx, wrist, hdG, haG, 1); alignFarm(haG);
      if (poleC) {
        self.curl(sfx, 0.64, 0.85);
        var wr0 = self.worldOf('hand-' + sfx, hb.head);
        var Cp = new THREE.Vector3(poleC.x, wr0.y, 0).addScaledVector(hdG, hb.len * GRIP_UP);
        self.wrapFingers(sfx, Cp, hdG, poleC.clone().sub(wrist).setY(0).normalize(), 1.5 + 0.36);
        self.wrapThumb(sfx, Cp, hdG, poleC.clone().sub(wrist).setY(0).normalize(), 1.5 + 0.42);
      } else if (cabN) {
        self.curl(sfx, 0.64, 0.85);
        var Cc = wrist.clone().addScaledVector(hdG, hb.len * GRIP_UP).addScaledVector(cabN, 0.55 + GRIP_OFF);
        self.wrapFingers(sfx, Cc, hdG, cabN, 0.55 + 0.36);
        self.wrapThumb(sfx, Cc, hdG, cabN, 0.55 + 0.42);
        (self.gripLocal || (self.gripLocal = {}))[sfx] = Cc.clone().applyMatrix4(new THREE.Matrix4().copy(hb.bone.matrix).invert());
      } else self.curl(sfx, (grip || 0) * (hangIK && self.barAxis !== 'x' ? 0.64 : (self.barAxis === 'x' ? 0.68 : 0.8)), hangIK && self.barAxis !== 'x' ? 0.85 : (self.barAxis === 'x' ? 0.05 : 0.5));
      if (grip > 0.5 && self.barAxis === 'x' && !hangIK) {
        /* parallel bars: the thumb closes round the inside of the bar */
        var hdD2 = dipHandDir(new THREE.Vector3(ant.x >= 0 ? 1 : -1, 0, 0), shoulder.z), up0 = new THREE.Vector3(0, 1, 0);
        var Cd = wrist.clone().addScaledVector(hdD2, hb.len * 0.42).addScaledVector(up0, -((self.barR || 1.0) + 1.1));
        self.wrapThumb(sfx, Cd, up0, new THREE.Vector3(0, 0, shoulder.z >= 0 ? 1 : -1), 1.0 + 0.62);
      }
      if (grip > 0.5 && hangIK && self.barAxis !== 'x') {
        var Cb = wrist.clone().addScaledVector(rollU, hb.len * GRIP_UP).addScaledVector(rollN, (self.barR || 0.64) + GRIP_OFF);
        self.wrapFingers(sfx, Cb, rollU, rollN, (self.barR || 0.64) + 0.36);
        (self.gripLocal || (self.gripLocal = {}))[sfx] = Cb.clone().applyMatrix4(new THREE.Matrix4().copy(hb.bone.matrix).invert());
        self.wrapThumb(sfx, Cb, rollU, rollN, (self.barR || 0.64) + 0.42);
      }
      lowPts.push(wrist.y - 0.6, wrist.y + d2.y * hb.len * 1.6);
    }
    var wantW = P3(wP, shoulder.z * 0.88);
    if (grip > 0.5 && hangIK && self.barAxis !== 'x') {
      /* hanging: the bar sits against the palm at the base of the fingers,
         which wrap over the top and down the far side */
      wantW.addScaledVector(rollU, -hb.len * GRIP_UP);
      wantW.addScaledVector(rollN, -(self.barR || 0.64) - GRIP_OFF);
    } else if (grip > 0.5) {
      /* support on parallel bars: palm on top of the bar, fingers around it */
      var hdD = dipHandDir(new THREE.Vector3(ant.x >= 0 ? 1 : -1, 0, 0), shoulder.z);
      wantW.y += (self.barR || 1.0) + 1.1; wantW.addScaledVector(hdD, -hb.len * 0.42);   /* palm centre on the bar top */
    } else if (grip > 0.5) wantW.addScaledVector(d2.clone().normalize(), -hb.len * 0.5);   /* bar in the palm */
    if (!isFree) handPts.push({ fk: wrist, want: wantW });

    var th = self.byName['thigh-' + sfx], sh = self.byName['shin-' + sfx], fb = self.byName['foot-' + sfx];
    var hip = self.worldOf('pelvis', th.head);
    var farL = (p[1] < 0) && extras && extras.leg;
    var kP = farL ? w2(extras.leg.k) : K, fP = farL ? w2(extras.leg.f) : F;
    var d3 = new THREE.Vector3(kP[0] - Pv[0], kP[1] - Pv[1], 0);
    if (d3.lengthSq() < 1e-6) d3.set(0, -1, 0);
    /* a real hip can only fold so far before the thigh meets the belly:
       past that the knees stop at the chest instead of sinking into it */
    if (!self.sideFace) {
      var dnH = upV.clone().negate(), antP = ant.clone(); antP.z = 0; antP.addScaledVector(dnH, -antP.dot(dnH));
      if (self.tuckAxis && self.pelvisTilt) { var qT = new THREE.Quaternion().setFromAxisAngle(self.tuckAxis, self.pelvisTilt); dnH.applyQuaternion(qT); antP.applyQuaternion(qT); }
      if (antP.lengthSq() > 1e-6) { antP.normalize();
        var d3l = d3.length(), d3n = d3.clone().normalize();
        var fxH = Math.atan2(d3n.dot(antP), d3n.dot(dnH)), MAXF = window.__maxHip || 2.3;
        if (fxH < -1.3) fxH = 2 * Math.PI + fxH;   /* folded past the belly in the drawing: still a fold, not a kick back */
        var legRotQ = null;
        if (fxH > MAXF) { var d3old = d3.clone().normalize();
          d3.copy(dnH.clone().multiplyScalar(Math.cos(MAXF)).addScaledVector(antP, Math.sin(MAXF))).multiplyScalar(d3l);
          legRotQ = new THREE.Quaternion().setFromUnitVectors(d3old, d3.clone().normalize()); fxH = MAXF; }
        /* deep tucks: the knees part a little so they come up beside the
           belly, not into it */
        var abdW = smooth01(1.55, 2.3, fxH) * (window.__abd != null ? window.__abd : 0.3 * (1 - 0.55 * Math.abs(upV.y)));
        if (abdW > 0.001) { var sdz = hip.z >= 0 ? 1 : -1, d3o = d3.clone().normalize();
          d3.copy(d3o.multiplyScalar(Math.cos(abdW)).add(new THREE.Vector3(0, 0, sdz * Math.sin(abdW)))).multiplyScalar(d3l);
          var qA = new THREE.Quaternion().setFromUnitVectors(d3o.clone().normalize().setZ(0).normalize(), d3.clone().normalize());
          var qHalf = new THREE.Quaternion().slerp(qA, 0.6);
          legRotQ = legRotQ ? qHalf.multiply(legRotQ) : qHalf; }
      }
    }
    /* tuck flag: the drawn knee lift is a tuck toward the chest */
    var sideTk = function (v) { if (!self.sideTuck) return v; var dn = upV.clone().negate(), al = v.dot(dn), pp = v.clone().addScaledVector(dn, -al);
      return dn.multiplyScalar(al).addScaledVector(ant, pp.length()); };
    d3 = sideTk(d3);
    if (straddle) d3.z = (hip.z >= 0 ? 1 : -1) * 0.62 * Math.hypot(d3.x, d3.y);
    var thF = frontOf(d3);
    self.place('thigh-' + sfx, hip, d3, thF, 1);
    var knee = hip.clone().addScaledVector(d3.normalize(), th.len);
    var d4 = new THREE.Vector3(fP[0] - kP[0], fP[1] - kP[1], -hip.z * 0.08);
    if (d4.lengthSq() < 1e-6) d4.copy(d3);
    if (typeof legRotQ !== 'undefined' && legRotQ) d4.applyQuaternion(legRotQ);   /* the knee keeps its bend when the hip is limited */
    if (self.sideTuck) { var dnT = upV.clone().negate(), alT = d4.dot(dnT); var ppT = d4.clone().addScaledVector(dnT, -alT), sgT = Math.sign(ppT.dot(new THREE.Vector3(kP[0] - Pv[0], kP[1] - Pv[1], 0).addScaledVector(dnT, -(new THREE.Vector3(kP[0] - Pv[0], kP[1] - Pv[1], 0)).dot(dnT)))) || 1;
      d4 = dnT.multiplyScalar(alT).addScaledVector(ant, sgT * ppT.length()); }
    if (straddle) d4.z = (hip.z >= 0 ? 1 : -1) * 0.62 * Math.hypot(d4.x, d4.y);
    limitHinge(d4, d3, -1, false, 'k' + sfx); d4.normalize();
    var shF = frontOf(d4);
    self.place('shin-' + sfx, knee, d4, shF, 1);
    var ankle = knee.clone().addScaledVector(d4.normalize(), sh.len);
    /* balancing on the hands with the feet in the air (tuck planche, crow):
       the body's legs are longer than the drawing's, so tuck tighter rather
       than let the feet touch down */
    if (handsPlantedY != null && fP[1] - floorRef > 5 && Math.abs(upV.y) < 0.7) {
      var wantA = handsPlantedY + fb.len * 0.9 + Math.max(2.0, 0.6 * (fP[1] - floorRef - 3.5));
      if (ankle.y < wantA) {
        /* smallest extra knee bend that lifts the ankle enough (continuous) */
        var d40 = d4.clone(), lo2 = 0, hi2 = 1.8;
        var at = function (a) { return d40.clone().addScaledVector(thF, -a).normalize(); };
        if (knee.y + at(hi2).y * sh.len >= wantA) {
          for (var bi = 0; bi < 10; bi++) { var md = (lo2 + hi2) / 2; if (knee.y + at(md).y * sh.len >= wantA) hi2 = md; else lo2 = md; }
        }
        d4.copy(at(hi2)); ankle = knee.clone().addScaledVector(d4, sh.len);
      }
      shF = frontOf(d4);
      self.place('shin-' + sfx, knee, d4, shF, 1);
    }
    /* foot at a right angle to the shin, toes toward the front */
    var fd = shF.clone().multiplyScalar(0.92).addScaledVector(d4, 0.40).normalize();
    /* kneeling (shin low and level): the foot lies back along the shin, so the
       knee -- not the toes -- carries the weight */
    var kneelW = smooth01(0.55, 0.3, Math.abs(d4.y)) * (floor ? smooth01(floorRef + 8.5, floorRef + 6, kP[1]) * smooth01(3.5, 6, Pv[1] - kP[1]) : 0);
    if (kneelW > 0) fd.multiplyScalar(1 - kneelW).add(d4.clone().multiplyScalar(0.96).addScaledVector(shF, 0.28).normalize().multiplyScalar(kneelW)).normalize();
    /* feet off the ground (L-sits, levers, planches, hangs): toes pointed
       along the shin, the way gymnasts hold them */
    var airW = smooth01(3.0, 6.0, fP[1] - floorRef) * (1 - kneelW);
    (self.surfaces || []).forEach(function (q) { if (fP[0] > q.x0 - 2 && fP[0] < q.x1 + 2 && fP[1] > q.y - 1.5 && fP[1] < q.y + 9.5) airW = 0; });
    if (airW > 0) fd.multiplyScalar(1 - airW * 0.8).add(d4.clone().multiplyScalar(0.85).addScaledVector(shF, 0.35).normalize().multiplyScalar(airW * 0.8)).normalize();
    var antF = d4.clone().negate();
    self.place('foot-' + sfx, ankle, fd, antF, 1);
    var toe = ankle.clone().addScaledVector(fd, fb.len * 1.25);
    lowPts.push(ankle.y - self.ankleH, toe.y - 0.35);
    anklePts.push({ fk: ankle, want: P3(fP, hip.z * 0.92) });
    var fs = null;
    (self.surfaces || []).forEach(function (q) { if (fP[0] > q.x0 - 2 && fP[0] < q.x1 + 2 && fP[1] > q.y - 1.5 && fP[1] < q.y + 9.5) fs = q; });
    if (fs) { footSup.push({ side: sfx, y: fs.y }); contacts.push({ q: fs, kind: 'foot', side: sfx, poseX: fP[0] }); }
    else if (floor && fP[1] <= floorRef + 9) footSup.push({ side: sfx, y: 0, kneel: kP[1] <= floorRef + 5.5 && (Pv[1] - kP[1]) > 6, w: smooth01(floorRef + 9, floorRef + 5.5, fP[1]) });
  });

  /* slide the whole figure so the contact point lands where the pose says */
  /* anchor on the hands or the feet -- blended, so the body never jumps
     sideways when the drawing's hand and foot heights cross */
  function avgShift(L) { var x = 0, y = 0; L.forEach(function (c) { x += c.want.x - c.fk.x; y += c.want.y - c.fk.y; }); return [x / L.length, y / L.length]; }
  var dx, dy;
  if (onProp && !(grip > 0.5) && Math.abs(upV.y) < 0.6) { var sS = avgShift(shPts); dx = sS[0]; dy = sS[1]; }   /* lying on a bench: back rests on it */
  else {
    var shH = avgShift(handPts), shA = avgShift(anklePts);
    var wA = (grip > 0.5) ? 0 : smooth01(-2, 2, w2(j.w)[1] - w2(j.f)[1]);
    dx = shH[0] + (shA[0] - shH[0]) * wA; dy = shH[1] + (shA[1] - shH[1]) * wA;
  }
  if (surfHands.length) {
    /* palms rest on the bench/box top; the floor only stops the feet sinking */
    dy = 0; dx = 0;
    surfHands.forEach(function (c) { dy += c.wantY - c.fk.y; dx += c.wantX - c.fk.x; });
    dy /= surfHands.length; dx /= surfHands.length;
  } else if (floor && !(grip > 0.5)) {
    var hdB = this.byName['head'];
    if (hdB) {
      var crown = this.worldOf('head', hdB.tail), hc = this.worldOf('head', hdB.head.clone().lerp(hdB.tail, 0.5));
      lowPts.push(crown.y - 0.3, hc.y - hdB.len * 0.45);
    }
    /* on the floor: whatever is lowest (soles, toes, palms) touches it */
    dy = 0.02 - Math.min.apply(null, lowPts);
  }
  if (dx || dy) {
    this.bones.forEach(function (b) {
      b.matrix.elements[12] += dx; b.matrix.elements[13] += dy;
      b.matrixWorld.copy(b.matrix);
    });
  }
  this.lastShift = [dx, dy];
  this.soleY = (floor || onProp) ? 0 : null;
  this.floorEff = !!floor;
  this.footSup = footSup; this.handSup = handSup; this.contacts = contacts; this.plantedSides = plantedSides;
  this.handPivot = null;
  if (plantedW.length && !(grip > 0.5)) {
    var hp = new THREE.Vector3(); plantedW.forEach(function (w) { hp.add(w); }); hp.divideScalar(plantedW.length);
    hp.x += dx; hp.y += dy; this.handPivot = hp;
  }
  this.surfMode = surfHands.length > 0;
};

var GRIP_OFF = 0.6, GRIP_UP = 0.8;   /* overhead bars: palm line to bar surface; bar centre up the hand from the wrist */
function dipHandDir(antH, sz) {
  return new THREE.Vector3(antH.x * 0.85, -0.38, -(sz >= 0 ? 1 : -1) * 0.36).normalize();
}
/* ---------- the drop-in figure ---------- */
function HumanFigure(data) {
  initBodyPalette(data.meta.muscles);
  this.rig = new Rig(data);
  var mat;
  if (data.tex && data.geo.getAttribute('uv')) {
    var idT = loadTex(data.tex.id, true, false);
    var aoT = loadTex(data.tex.ao, false, false);
    var nT = loadTex(data.tex.nrm, false, false);
    mat = new THREE.MeshStandardMaterial({
      color: 0xffffff, roughness: 0.62, metalness: 0.0,
      normalMap: nT, normalScale: new THREE.Vector2(window.__nscale != null ? window.__nscale : 1.05, window.__nscale != null ? window.__nscale : 1.05)
    });
    var MN2 = data.meta.muscles || [], MIDX_PC = MN2.indexOf('pec_clav'), MIDX_PS = MN2.indexOf('pec_stern'), MIDX_SCM = MN2.indexOf('scm');
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uPal = { value: BPAL };
      sh.uniforms.uId = { value: idT };
      sh.uniforms.uAo = { value: aoT };
      sh.uniforms.uShIdx = { value: SHORTS_IDX };
      sh.uniforms.uTissue = { value: new THREE.Vector3(TISSUE[0] / 255, TISSUE[1] / 255, TISSUE[2] / 255) };
      sh.uniforms.uShorts = { value: new THREE.Vector3(SHORTS[0] / 255, SHORTS[1] / 255, SHORTS[2] / 255) };
      sh.uniforms.uPump = { value: window.__pump != null ? window.__pump : 2.3 };
      sh.uniforms.uFib = { value: fibreTable() };
      toeU(); sh.uniforms.uToeL = TOE_U.l; sh.uniforms.uToeR = TOE_U.r;
      /* a working muscle swells: its belly (away from the grooves between
         muscles) pushes out in proportion to how hard it is working */
      sh.vertexShader = 'attribute float aMus;\nattribute float aBelly;\nattribute vec3 aBellyG;\nattribute float aToe;\nuniform mat4 uToeL;\nuniform mat4 uToeR;\nuniform sampler2D uPal;\nuniform sampler2D uAo;\nuniform float uPump;\nvarying vec2 vMuv;\nvarying vec3 vRest;\nvarying vec3 vRestN;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', ['#include <beginnormal_vertex>',
          '  float mAct0 = texture2D(uPal, vec2((floor(aMus + 0.5) + 0.5) / 64.0, 0.5)).a;',
          '  objectNormal = normalize(objectNormal - aBellyG * (uPump * mAct0 * 1.1));',
          '  mat4 TM = aToe > 0.0 ? uToeR : uToeL; float tw = abs(aToe);',
          '  if (tw > 0.001) objectNormal = normalize(mix(objectNormal, mat3(TM) * objectNormal, tw));'].join('\n'))
        .replace('#include <begin_vertex>', ['#include <begin_vertex>',
          '  vMuv = uv; vRest = position; vRestN = normal;',
          '  float mAct = texture2D(uPal, vec2((floor(aMus + 0.5) + 0.5) / 64.0, 0.5)).a;',
          '  float belly = aBelly;',
          '  transformed += normal * (uPump * mAct * belly);',
          '  if (tw > 0.001) transformed = mix(transformed, (TM * vec4(transformed, 1.0)).xyz, tw);'].join('\n'));
      sh.uniforms.uIdN = { value: 2048.0 };
      sh.fragmentShader = 'uniform sampler2D uPal;\nuniform sampler2D uId;\nuniform sampler2D uAo;\nuniform float uIdN;\nuniform float uShIdx;\nuniform vec3 uTissue;\nuniform vec3 uShorts;\nuniform vec3 uFib[64];\nvarying vec2 vMuv;\nvarying vec3 vRest;\nvarying vec3 vRestN;\n'
        + 'float idAt(vec2 q) { float m = floor(texture2D(uId, q).r * 255.0 + 0.5); if (vRest.y > ' + THROAT_Y.toFixed(2) + ' && (abs(m - ' + MIDX_PC + '.0) < 0.5 || abs(m - ' + MIDX_PS + '.0) < 0.5)) m = ' + MIDX_SCM + '.0; return m; }\n'
        + 'vec4 palAt(vec2 q) { float m = idAt(q); if (abs(m - uShIdx) < 0.5) return vec4(uTissue, 0.0); return texture2D(uPal, vec2((m + 0.5) / 64.0, 0.5)); }\n'
        + sh.fragmentShader.replace('#include <color_fragment>', [
          '#include <color_fragment>',
          /* soft muscle borders: a small tent-weighted neighbourhood of the
             muscle map, so colour edges are smooth instead of stair-stepped */
          /* sample spacing grows with how much texture one pixel covers, so the
             map never sparkles or crawls when the figure is small or moving */
          'float fp = max(max(fwidth(vMuv.x), fwidth(vMuv.y)) * uIdN, 1.0);',
          'vec2 st = vec2(max(1.6, fp * 0.9)) / uIdN; vec4 mc4 = vec4(0.0); float wsum = 0.0;',
          'for (int i = -1; i <= 1; i++) for (int k = -1; k <= 1; k++) { float w = (2.0 - abs(float(i))) * (2.0 - abs(float(k))); mc4 += w * palAt(vMuv + vec2(float(i), float(k)) * st); wsum += w; }',
          'vec3 mc = mc4.rgb / wsum; float actF = mc4.a / wsum;',
          /* the shorts: cut by clean planes on the body's rest shape, so the hem
             and waistband are straight, smooth lines at any zoom */
          'float sw = fwidth(vRest.y) * 0.8 + 0.02;',
          'float shM = smoothstep(27.95 - sw, 27.95 + sw, vRest.y) * (1.0 - smoothstep(37.2 - sw, 37.2 + sw, vRest.y)) * (1.0 - smoothstep(8.4, 9.4, abs(vRest.z)));',
          'mc = mix(mc, uShorts, shM);',
          'float shW = smoothstep(27.0, 28.6, vRest.y) * (1.0 - smoothstep(36.6, 38.1, vRest.y)) * (1.0 - smoothstep(8.4, 10.0, abs(vRest.z)));',
          'float cut = (1.0 - smoothstep(8.4, 10.0, abs(vRest.z))) * max(1.0 - smoothstep(0.5, 1.5, abs(vRest.y - 37.2)), 1.0 - smoothstep(0.5, 1.5, abs(vRest.y - 27.95)));',
          'shW = max(shW, cut); actF *= (1.0 - shW);',
          'float cavR = texture2D(uAo, vMuv).r;',
          /* a working muscle reads as muscle: its belly stands out from the
             grooves around it, and its fibres show as fine striations */
          'float cav = mix(mix(pow(cavR, 1.35 + 2.2 * actF), 1.0, max(0.0, 0.12 - 0.12 * actF)), 1.0, shW * 0.7);',
          'float mId = idAt(vMuv);',
          'vec3 fd = uFib[int(clamp(mId, 0.0, 63.0))]; fd.z *= (vRest.z < 0.0 ? -1.0 : 1.0);',
          'float fib = 0.0;',
          'if (dot(fd, fd) > 0.5 && actF > 0.02) {',
          '  vec3 across = normalize(cross(fd, normalize(vRestN)) + 1e-5);',
          '  float ph = dot(vRest, across) * 5.5 + 0.6 * sin(dot(vRest, fd) * 1.7 + dot(vRest, across) * 0.9);',
          '  float aa = clamp(1.0 - fwidth(ph) * 1.6, 0.0, 1.0);',
          '  fib = (0.5 + 0.5 * sin(ph * 6.2832)) * aa * actF;',
          '}',
          /* outline every muscle: a fine dark line where one muscle meets the
             next, deeper the harder the muscles either side are working */
          'vec2 eo = vec2(max(1.3, fp * 1.1)) / uIdN; float ed = 0.0;',
          'ed += step(0.5, abs(idAt(vMuv + vec2(eo.x, 0.0)) - mId));',
          'ed += step(0.5, abs(idAt(vMuv - vec2(eo.x, 0.0)) - mId));',
          'ed += step(0.5, abs(idAt(vMuv + vec2(0.0, eo.y)) - mId));',
          'ed += step(0.5, abs(idAt(vMuv - vec2(0.0, eo.y)) - mId));',
          'float edgeK = (abs(mId - uShIdx) < 0.5) ? 0.0 : clamp(ed * 0.5, 0.0, 1.0) * (1.0 - shW);',
          'diffuseColor.rgb *= mc * cav * (1.0 - 0.22 * fib) * (1.0 - edgeK * (0.3 + 0.35 * actF));'
        ].join('\n'))
        /* working muscles: deeper separation lines and a tighter, shinier surface */
        .replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale * (1.55 + 2.6 * actF) * (1.0 - 0.85 * shW - 0.15 * cut);')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n  roughnessFactor *= (1.0 - 0.3 * actF);');
    };
    mat.customProgramCacheKey = function () { return 'body-tex10'; };
  } else {
    mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.0 });
    mat.onBeforeCompile = function (sh) {
      sh.uniforms.uPal = { value: BPAL };
      sh.vertexShader = 'attribute float aMus;\nattribute float aBelly;\nuniform sampler2D uPal;\nvarying vec3 vMC;\n'
        + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n  vMC = texture2D(uPal, vec2((floor(aMus + 0.5) + 0.5) / 64.0, 0.5)).rgb;');
      sh.fragmentShader = 'varying vec3 vMC;\n'
        + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= vMC;');
    };
  }
  if (!data.geo.getAttribute('aToe')) data.geo.setAttribute('aToe', new THREE.BufferAttribute(toeWeights(data.geo, this.rig), 1));
  this.mesh = new THREE.SkinnedMesh(data.geo, mat);
  this.mesh.bind(this.rig.skeleton);
  this.mesh.frustumCulled = false;
  this.mesh.castShadow = true; this.mesh.receiveShadow = !!window.__selfShadow;
  this.root = new THREE.Group();
  this.root.add(this.rig.root);
  this.root.add(this.mesh);
}
HumanFigure.prototype.pose = function (j, ant, extras, grip, floor) {
  this.rig.surfaces = this.surfaces;
  this.rig.gripKind = this.gripKind;
  this.rig.pose(j, ant, extras, grip, floor);
  if (this.rig.archShift) { var dz = this.rig.archShift; this.rig.bones.forEach(function (bn) { bn.matrix.elements[14] += dz; bn.matrixWorld.copy(bn.matrix); }); }
  var fsup = this.rig.footSup || [], onBox = fsup.filter(function (f) { return f.y > 0.5; });
  this._kneel = fsup.some(function (f) { return f.kneel; });
  var hsup = this.rig.handSup || [];
  if (hsup.length && !(grip > 0.5)) {
    /* hands planted: palms exactly on their support; if the feet rest on
       something too (floor, box, bench), pivot the body so they land on it;
       then make sure nothing else sinks into the floor */
    this.seatHands();
    /* hips high (pike, downward dog): reach the feet to the floor by opening
       or closing the hips, so the arms stay in line with the body instead
       of the whole body tipping forward over the hands */
    if (fsup.length) { for (var pv = 0; pv < 3; pv++) { this.pivotToFeet(); this.seatHands(); } }
    if (this.rig.floorEff || floor) this.clearFloor(!fsup.length && hsup.every(function (h) { return h.y < 0.5; }));
  } else if (grip > 0.5 && floor && fsup.length && w2(j.w)[1] <= 6 && w2(j.f)[1] <= 6) {
    /* hands on something that rolls/rests on the floor (ab wheel) with the
       knees or feet down too: settle, then pivot so both touch */
    /* hands wrap the wheel's handle, whose centre is 3.4 above the floor */
    this.rig.plantedSides = ['l', 'r'];
    var hm = Math.min(this.partMin('hand-l').y, this.partMin('hand-r').y);
    this.shiftY(2.5 - hm);
    this.pivotToFeet();
    this.settle(true);
    var hA = this.handsAt(); this.handsX = hA ? hA.x : null;
  } else if (onBox.length && !(grip > 0.5)) {
    /* standing on a box: the supporting sole sits on its top */
    var lo = Infinity, self = this;
    onBox.forEach(function (f) { lo = Math.min(lo, self.soleY(f.side) - f.y); });
    if (isFinite(lo)) this.shiftY(-lo + 0.02);
    if (this.rig.floorEff) this.settle(true);
  } else if (this.rig.floorEff) this.settle(this.rig.surfMode);
  if (grip > 0.5 && !floor && this.rig.shrug > 0.01) {
    /* shoulders elevated: arms and collarbones stay with the bar, the rest of
       the body hangs lower */
    var dropY = 2.6 * this.rig.shrug;
    this.rig.bones.forEach(function (b) {
      if (/^(uarm|farm|hand|clav|f\d)/.test(b.name)) return;
      b.matrix.elements[13] -= dropY; b.matrixWorld.copy(b.matrix);
    });
  }
  if (grip > 0.5 && !floor) this.tuckFeetOffFloor(this.tuckClear != null ? this.tuckClear : -7);   /* frame base below the feet */
  /* the body's proportions differ from the drawing, so slide each box/bench
     to sit under the hand or foot that uses it */
  var rr = this.rig, sh = {};
  (rr.contacts || []).forEach(function (c) {
    var b = rr.byName[(c.kind === 'hand' ? 'hand-' : 'foot-') + c.side];
    var x = rr.worldOf((c.kind === 'hand' ? 'hand-' : 'foot-') + c.side, c.kind === 'hand' ? b.head.clone().lerp(b.tail, 0.4) : b.head.clone().lerp(b.tail, 0.35)).x;
    var k = c.q.i; (sh[k] = sh[k] || []).push(x - c.poseX);
  });
  this.propShift = {};
  /* ankle pad (Nordic curls) sits on top of the ankles */
  var aL = rr.worldOf('foot-l', rr.byName['foot-l'].head), aR = rr.worldOf('foot-r', rr.byName['foot-r'].head);
  this.anchorAt = aL.clone().add(aR).multiplyScalar(0.5);
  for (var k in sh) { var a = sh[k]; this.propShift[k] = a.reduce(function (s, v) { return s + v; }, 0) / a.length; }
};
/* put the real lowest point of the posed body (hips, back, heels, palms...)
   exactly on the floor: nothing sinks in, nothing floats */
HumanFigure.prototype.settle = function (upOnly) {
  var g = this.mesh.geometry, rig = this.rig, sk = rig.skeleton;
  if (!this._samp) {
    var P = g.getAttribute('position'), SI = g.getAttribute('skinIndex'), SW = g.getAttribute('skinWeight');
    var n = P.count, step = n > 30000 ? 8 : 3, m = Math.ceil(n / step);
    var sp = new Float32Array(m * 3), si = new Uint8Array(m * 4), sw = new Float32Array(m * 4);
    for (var a = 0, k = 0; a < n; a += step, k++) {
      sp[k * 3] = P.getX(a); sp[k * 3 + 1] = P.getY(a); sp[k * 3 + 2] = P.getZ(a);
      for (var c = 0; c < 4; c++) { si[k * 4 + c] = SI.getComponent(a, c); sw[k * 4 + c] = SW.getComponent(a, c); }
    }
    this._samp = { p: sp, i: si, w: sw, m: m };
    this._M = sk.bones.map(function () { return new THREE.Matrix4(); });
  }
  var S = this._samp, M = this._M;
  for (var b = 0; b < sk.bones.length; b++) M[b].multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
  var minY = Infinity;
  for (var q = 0; q < S.m; q++) {
    var x = S.p[q * 3], y = S.p[q * 3 + 1], z = S.p[q * 3 + 2], yy = 0, ws = 0;
    for (var c2 = 0; c2 < 4; c2++) {
      var w = S.w[q * 4 + c2]; if (w <= 0) continue;
      var e = M[S.i[q * 4 + c2]].elements;
      yy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); ws += w;
    }
    if (ws > 0) { yy /= ws; if (yy < minY) minY = yy; }
  }
  if (!isFinite(minY)) return;
  var dy = 0.02 - minY;
  if (upOnly && dy < 0) return;
  if (Math.abs(dy) < 1e-4) return;
  rig.bones.forEach(function (bn) { bn.matrix.elements[13] += dy; bn.matrixWorld.copy(bn.matrix); });
};
HumanFigure.prototype.setMuscles = function (m) { setBodyPalette(m || {}); };
HumanFigure.prototype.shiftY = function (dy) {
  this.rig.bones.forEach(function (bn) { bn.matrix.elements[13] += dy; bn.matrixWorld.copy(bn.matrix); });
  if (this.rig.handPivot) this.rig.handPivot.y += dy;
};
/* exact lowest point of a body part, measured on the skinned mesh
   (part: 'hand-l', 'hand-r', 'foot-l', 'foot-r', or 'rest' = everything but
   the hands) */
HumanFigure.prototype._parts = function () {
  if (this._pt) return this._pt;
  var g = this.mesh.geometry, P = g.getAttribute('position'), SI = g.getAttribute('skinIndex'), SW = g.getAttribute('skinWeight');
  var names = this.rig.bones.map(function (b) { return b.name; });
  function partOf(bi) {
    var n = names[bi];
    if (/^hand-|^f\d\d-/.test(n)) return n.slice(-1) === 'l' ? 1 : 2;
    if (/^foot-/.test(n)) return n.slice(-1) === 'l' ? 3 : 4;
    if (/^shin-/.test(n)) return n.slice(-1) === 'l' ? 5 : 6;
    return 0;
  }
  var lists = [[], [], [], [], [], [], []];
  for (var a = 0; a < P.count; a++) {
    var best = 0, bw = -1;
    for (var c = 0; c < 4; c++) { var w = SW.getComponent(a, c); if (w > bw) { bw = w; best = SI.getComponent(a, c); } }
    var pid = partOf(best);
    if (pid ? (a % 3 === 0) : (a % 8 === 0)) lists[pid].push(a);
  }
  var self = this;
  this._pt = lists.map(function (L) {
    var n = L.length, p = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    var TW = g.getAttribute('aToe'), tw = new Float32Array(n);
    L.forEach(function (a, k) {
      p[k * 3] = P.getX(a); p[k * 3 + 1] = P.getY(a); p[k * 3 + 2] = P.getZ(a);
      for (var c = 0; c < 4; c++) { si[k * 4 + c] = SI.getComponent(a, c); sw[k * 4 + c] = SW.getComponent(a, c); }
      if (TW) tw[k] = TW.getX(a);
    });
    return { n: n, p: p, i: si, w: sw, tw: tw };
  });
  this._PM = this.rig.bones.map(function () { return new THREE.Matrix4(); });
  return this._pt;
};
/* how deep the head, neck and upper torso cut into a bar running along z
   at (bx, by): returns the worst point, or null if nothing touches */
HumanFigure.prototype.barHit = function (bx, by, r) {
  if (!this._bp) {
    var g = this.mesh.geometry, P = g.getAttribute('position'), SI = g.getAttribute('skinIndex'), SW = g.getAttribute('skinWeight');
    var names = this.rig.bones.map(function (b) { return b.name; }), L = [];
    for (var a = 0; a < P.count; a += 3) {
      if (P.getY(a) < 29) continue;
      var best = 0, bw = -1;
      for (var c = 0; c < 4; c++) { var w = SW.getComponent(a, c); if (w > bw) { bw = w; best = SI.getComponent(a, c); } }
      if (!/^(head|neck|chest|spine)$/.test(names[best])) continue;   /* face, neck, chest */
      L.push(a);
    }
    var n = L.length, p = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Float32Array(n * 4);
    L.forEach(function (a, k) {
      p[k * 3] = P.getX(a); p[k * 3 + 1] = P.getY(a); p[k * 3 + 2] = P.getZ(a);
      for (var c = 0; c < 4; c++) { si[k * 4 + c] = SI.getComponent(a, c); sw[k * 4 + c] = SW.getComponent(a, c); }
    });
    this._bp = { n: n, p: p, i: si, w: sw };
    this._parts();
  }
  var S = this._bp, sk = this.rig.skeleton, M = this._PM, worst = null;
  for (var b = 0; b < sk.bones.length; b++) M[b].multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
  for (var q = 0; q < S.n; q++) {
    var x = S.p[q * 3], y = S.p[q * 3 + 1], z = S.p[q * 3 + 2], yy = 0, xx = 0, ws = 0;
    for (var c2 = 0; c2 < 4; c2++) {
      var w2_ = S.w[q * 4 + c2]; if (w2_ <= 0) continue;
      var e = M[S.i[q * 4 + c2]].elements;
      yy += w2_ * (e[1] * x + e[5] * y + e[9] * z + e[13]); xx += w2_ * (e[0] * x + e[4] * y + e[8] * z + e[12]); ws += w2_;
    }
    xx /= ws; yy /= ws;
    var pen = r - Math.hypot(xx - bx, yy - by);
    if (pen > 0 && (!worst || pen > worst.pen)) worst = { pen: pen, x: xx, y: yy };
  }
  return worst;
};
HumanFigure.prototype.partMin = function (part) {
  var pts = this._parts(), sk = this.rig.skeleton, M = this._PM;
  for (var b = 0; b < sk.bones.length; b++) M[b].multiplyMatrices(sk.bones[b].matrixWorld, sk.boneInverses[b]);
  var ids = part === 'rest' ? [0, 3, 4, 5, 6] : part === 'leg-l' ? [3, 5] : part === 'leg-r' ? [4, 6] : [{ 'hand-l': 1, 'hand-r': 2, 'foot-l': 3, 'foot-r': 4, 'shin-l': 5, 'shin-r': 6 }[part]];
  var best = { y: Infinity, x: 0 };
  if (!this._tm) this._tm = { l: new THREE.Matrix4(), r: new THREE.Matrix4() };
  var TMl = this._tm.l, TMr = this._tm.r, needToe = ids.some(function (k) { return k === 3 || k === 4; });
  if (needToe) { toeMatrix(this.rig, 'l', 0, TMl); toeMatrix(this.rig, 'r', 0, TMr); }
  ids.forEach(function (pid) {
    var S = pts[pid];
    for (var q = 0; q < S.n; q++) {
      var x = S.p[q * 3], y = S.p[q * 3 + 1], z = S.p[q * 3 + 2], yy = 0, xx = 0, ws = 0;
      var tq = S.tw ? S.tw[q] : 0;
      if (tq) {
        var te = (tq > 0 ? TMr : TMl).elements, ta = Math.abs(tq);
        var x2 = te[0] * x + te[4] * y + te[8] * z + te[12], y2 = te[1] * x + te[5] * y + te[9] * z + te[13], z2 = te[2] * x + te[6] * y + te[10] * z + te[14];
        x += (x2 - x) * ta; y += (y2 - y) * ta; z += (z2 - z) * ta;
      }
      for (var c = 0; c < 4; c++) {
        var w = S.w[q * 4 + c]; if (w <= 0) continue;
        var e = M[S.i[q * 4 + c]].elements;
        yy += w * (e[1] * x + e[5] * y + e[9] * z + e[13]); xx += w * (e[0] * x + e[4] * y + e[8] * z + e[12]); ws += w;
      }
      if (ws > 0 && yy / ws < best.y) { best.y = yy / ws; best.x = xx / ws; }
    }
  });
  return best;
};
/* hands planted: their real lowest skin sits exactly on the floor/bench */
HumanFigure.prototype.seatHands = function () {
  var hs = this.rig.handSup || [], self = this, d = Infinity, w = 0;
  hs.forEach(function (h) { d = Math.min(d, self.partMin('hand-' + h.side).y - h.y); w = Math.max(w, h.w == null ? 1 : h.w); });
  if (isFinite(d)) this.shiftY((0.02 - d) * w);
};
/* nothing else may sink into the floor: fold the knees on hand balances,
   otherwise lift the body */
HumanFigure.prototype.clearFloor = function (balance) {
  var lo = this.partMin('rest').y;
  if (lo >= -0.05) return;
  /* balancing on the hands (tuck planche, crow): tuck the knees in */
  if (balance && Math.min(this.partMin('foot-l').y, this.partMin('foot-r').y) < 0.3) {
    this.tuckFeetOffFloor(0.4);
    lo = this.partMin('rest').y;
    if (lo >= -0.05) return;
  }
  this.shiftY(-lo + 0.02);
};
HumanFigure.prototype.updateToes = function (floorY) {
  toeU(); toeMatrix(this.rig, 'l', floorY || 0, TOE_U.l.value);
  toeMatrix(this.rig, 'r', floorY || 0, TOE_U.r.value);
};
/* lowest point of one foot (heel or ball), from its bone */
HumanFigure.prototype.soleY = function (sfx) {
  if (this.mesh) return this.partMin((this._kneel ? 'shin-' : 'leg-') + sfx).y;
  var r = this.rig, fb = r.byName['foot-' + sfx]; if (!fb) return 0;
  var a = r.worldOf('foot-' + sfx, fb.head), t = r.worldOf('foot-' + sfx, fb.tail);
  var toe = t.clone().add(t.clone().sub(a).multiplyScalar(0.25));
  return Math.min(a.y - r.ankleH * 0.92, toe.y - 0.35);
};
/* palms on the floor: put the planted hands at floor height */
/* hanging or supported on a bar: if the straight legs would reach the floor,
   bend the knees (shins back) until the feet clear it */
HumanFigure.prototype.tuckFeetOffFloor = function (clear) {
  /* bend each knee just enough (found by bisection, always in the knee's
     natural direction) that the foot clears the floor -- smooth frame to frame */
  var CL = clear != null ? clear : 2.0;
  var r = this.rig, self = this, flex = -(r.CH || 1);
  ['l', 'r'].forEach(function (sx) {
    if (self.soleY(sx) >= CL) return;
    var sb = r.byName['shin-' + sx]; if (!sb) return;
    var bs = r.bones.filter(function (bn) { return bn.name === 'shin-' + sx || bn.name === 'foot-' + sx; });
    var saved = bs.map(function (bn) { return bn.matrix.clone(); });
    var kc = r.worldOf('shin-' + sx, sb.head);
    var T1 = new THREE.Matrix4().makeTranslation(kc.x, kc.y, kc.z), T2 = new THREE.Matrix4().makeTranslation(-kc.x, -kc.y, -kc.z);
    function setAng(th) {
      var M = T1.clone().multiply(new THREE.Matrix4().makeRotationZ(flex * th)).multiply(T2);
      bs.forEach(function (bn, i) { bn.matrix.copy(saved[i]).premultiply(M); bn.matrixWorld.copy(bn.matrix); });
    }
    var lo = 0, hi = 1.9;
    setAng(hi); if (self.soleY(sx) < CL) return;
    for (var it = 0; it < 9; it++) { var mid = (lo + hi) / 2; setAng(mid); if (self.soleY(sx) >= CL) hi = mid; else lo = mid; }
    setAng(hi);
  });
};
HumanFigure.prototype.handsAt = function () {
  var r = this.rig, hsS = (r.handSup || []).map(function (h) { return h.side; }), ps = hsS.length ? hsS : (r.plantedSides || []), v = new THREE.Vector3(), n = 0;
  ps.forEach(function (sfx) { var hb = r.byName['hand-' + sfx]; v.add(r.worldOf('hand-' + sfx, hb.head)); n++; });
  return n ? v.divideScalar(n) : null;
};
HumanFigure.prototype.settleHands = function () {
  var hp = this.handsAt(); if (!hp) return;
  this.shiftY(0.85 - hp.y);
};
HumanFigure.prototype.hipsHigh = function () {
  var r = this.rig, pv = r.worldOf('pelvis', r.byName['pelvis'].head), sh = r.worldOf('chest', r.byName['uarm-l'].head);
  return pv.y > sh.y + 6;
};
HumanFigure.prototype.pivotLegs = function () {
  var r = this.rig, fs = r.footSup, self = this;
  var legs = r.bones.filter(function (bn) { return /^(thigh|shin|foot)-/.test(bn.name); });
  var saved = legs.map(function (bn) { return bn.matrix.clone(); });
  var hc = r.worldOf('thigh-l', r.byName['thigh-l'].head).add(r.worldOf('thigh-r', r.byName['thigh-r'].head)).multiplyScalar(0.5);
  var T1 = new THREE.Matrix4().makeTranslation(hc.x, hc.y, hc.z), T2 = new THREE.Matrix4().makeTranslation(-hc.x, -hc.y, -hc.z);
  function setA(th) {
    var M = T1.clone().multiply(new THREE.Matrix4().makeRotationZ(th)).multiply(T2);
    legs.forEach(function (bn, i) { bn.matrix.copy(saved[i]).premultiply(M); bn.matrixWorld.copy(bn.matrix); });
  }
  function err(th) { setA(th); var e = 0; fs.forEach(function (f) { e += self.soleY(f.side) - f.y; }); return e / fs.length; }
  var e0 = err(0);
  if (Math.abs(e0) < 0.3) { setA(0); return; }
  /* search the smaller hip change that lands the feet (at most ~30 degrees) */
  var best = null;
  [0.55, -0.55].forEach(function (lim) {
    var el = err(lim); if ((el > 0) === (e0 > 0)) return;
    var lo = 0, hi = lim;
    for (var it = 0; it < 14; it++) { var mid = (lo + hi) / 2; if ((err(mid) > 0) === (e0 > 0)) lo = mid; else hi = mid; }
    if (best == null || Math.abs(hi) < Math.abs(best)) best = hi;
  });
  setA(best == null ? 0 : best);
};
/* rotate the whole body about the planted hands so the supported feet land
   on their surface (decline push-up feet on the box, heels on the floor...) */
HumanFigure.prototype.pivotToFeet = function () {
  var r = this.rig, hp = this.handsAt(), fs = r.footSup, self = this;
  if (!hp || !fs.length) return;
  var Rm = new THREE.Matrix4(), T1 = new THREE.Matrix4(), T2 = new THREE.Matrix4();
  function rotAbout(c, th, filter) {
    T1.makeTranslation(c.x, c.y, c.z); Rm.makeRotationZ(th); T2.makeTranslation(-c.x, -c.y, -c.z);
    var M = T1.clone().multiply(Rm).multiply(T2);
    r.bones.forEach(function (bn) { if (!filter || filter(bn.name)) { bn.matrix.premultiply(M); bn.matrixWorld.copy(bn.matrix); } });
  }
  function err() {
    var e = 0, fx = 0;
    fs.forEach(function (f) { e += (self.soleY(f.side) - f.y) * (f.w == null ? 1 : f.w); var fb = r.byName['foot-' + f.side]; fx += r.worldOf('foot-' + f.side, fb.head).x; });
    var hw = 0; (r.handSup || []).forEach(function (h) { hw = Math.max(hw, h.w == null ? 1 : h.w); }); if (!(r.handSup || []).length) hw = 1;
    return [e / fs.length * hw, fx / fs.length];
  }
  /* kneeling: rotate each thigh at the hip so the knee rests on the floor,
     then lay the shin flat behind it -- no whole-body tipping */
  if (self._kneel) {
    var hx = hp.x;
    var kneelOnce = function () { fs.forEach(function (f) {
      var sx = f.side, tb = r.byName['thigh-' + sx], sb = r.byName['shin-' + sx]; if (!tb || !sb) return;
      var Hh = r.worldOf('thigh-' + sx, tb.head), K = r.worldOf('shin-' + sx, sb.head);
      var vx = K.x - Hh.x, vy = K.y - Hh.y, L = Math.hypot(vx, vy);
      var ty = f.y + 0.9, s0 = clamp((ty - Hh.y) / L, -1, 1);
      var cur = Math.atan2(vy, vx), a1 = Math.asin(s0), a2 = Math.PI - a1;
      var d1 = Math.atan2(Math.sin(a1 - cur), Math.cos(a1 - cur)), d2 = Math.atan2(Math.sin(a2 - cur), Math.cos(a2 - cur));
      var th = Math.abs(d1) < Math.abs(d2) ? d1 : d2;
      rotAbout(Hh, th, function (nm) { return /^(thigh|shin|foot)-/.test(nm) && nm.slice(-1) === sx; });
      K = r.worldOf('shin-' + sx, sb.head); var A = r.worldOf('shin-' + sx, sb.tail);
      var Ls = Math.hypot(A.x - K.x, A.y - K.y); if (Ls < 1e-3) return;
      var hgt = clamp(K.y - (f.y + 1.1), -Ls * 0.5, Ls * 0.98);
      var sgn = (K.x - hx) >= 0 ? 1 : -1;
      var tx = sgn * Math.sqrt(Math.max(0, Ls * Ls - hgt * hgt)), ty2 = -hgt;
      var dx = A.x - K.x, dy = A.y - K.y;
      rotAbout(K, Math.atan2(dx * ty2 - dy * tx, dx * tx + dy * ty2), function (nm) { return nm === 'shin-' + sx || nm === 'foot-' + sx; });
    }); };
    for (var kt = 0; kt < 4; kt++) {
      kneelOnce();
      /* hips drawn too high for these thighs: tip the body about the hands
         until the knees reach the floor */
      var kn = Math.min(r.worldOf('shin-l', r.byName['shin-l'].head).y, r.worldOf('shin-r', r.byName['shin-r'].head).y) - 1.0;
      if (kn < 0.4) break;
      var kb = r.byName['shin-l'], kx = r.worldOf('shin-l', kb.head).x, lev = kx - hp.x;
      if (Math.abs(lev) < 4) break;
      rotAbout(hp, clamp(-kn / lev, -0.35, 0.35));
    }
    return;
  }
  /* 1) bend at the hips (legs only) -- within a natural range */
  var legTotal = 0;
  for (var it = 0; it < 5; it++) {
    var ef = err(); if (Math.abs(ef[0]) < 0.05) break;
    var sides = {}; fs.forEach(function (f) { sides[f.side] = 1; });
    var hipC = new THREE.Vector3(), n = 0;
    Object.keys(sides).forEach(function (sx) { var tb = r.byName['thigh-' + sx]; hipC.add(r.worldOf('thigh-' + sx, tb.head)); n++; });
    hipC.divideScalar(n);
    var lever = ef[1] - hipC.x; if (Math.abs(lever) < 3) break;
    var th = clamp(-ef[0] / lever, -0.25, 0.25);
    var LIM = self._kneel ? 1.3 : 0.6;
    if (Math.abs(legTotal + th) > LIM) th = (legTotal >= 0 ? LIM : -LIM) - legTotal;
    if (Math.abs(th) < 1e-3) break;
    legTotal += th;
    rotAbout(hipC, th, function (nm) { return /^(thigh|shin|foot|toe)/.test(nm); });
  }
  /* 2) whatever is left: tip the whole body about the planted hands */
  for (var k = 0; k < 4; k++) {
    var e2 = err(); var lever2 = e2[1] - hp.x;
    if (Math.abs(e2[0]) < 0.05 || Math.abs(lever2) < 4) break;
    rotAbout(hp, clamp(-e2[0] / lever2, -0.3, 0.3));
  }
};

/* ============================================================
   BAKED ANIMATION CLIPS
   Each exercise's movement is solved once, offline (bakeClip), and
   stored as per-bone keyframes: position, rotation and stretch for
   every bone at 17 points through each move. At run time the figure
   only interpolates between stored keyframes, so the expensive pose
   solver no longer runs every frame, and every frame of the loop is
   the same every time it plays.
   ============================================================ */
var CLIP_RAW = 49, CLIP_N = 17, CLIP_V = 1;
var CLIP_INDEX = {"58275087":1,"68440801":1,"77782755":1,"30c49f08":1,"855bac63":1,"1175391e":1,"e65ad23c":1,"460cfdbe":1,"bb032273":1,"081e3990":1,"528587cd":1,"a26a9367":1,"23a31cf9":1,"edf5078f":1,"26e1e43a":1,"70b940fb":1,"44db6c03":1,"597bcbf6":1,"e3496dd4":1,"e41911a8":1,"8caad300":1,"912c1e55":1,"73c927f4":1,"92c38810":1,"57e71502":1,"ebc2bec6":1,"e445255a":1,"a22895e5":1,"03d94257":1,"9a2ebc39":1,"6bd719ed":1,"d62a6587":1,"6d41d7d1":1,"b19d8879":1,"bcdf38b0":1,"8caad3de":1,"b3baec49":1,"ea40b52f":1,"10c52085":1,"67996b7d":1,"ca284f52":1,"d6902bb5":1,"79a7cd1f":1,"b93fdf87":1,"512bcb9d":1,"51cc56c3":1,"29bc927c":1,"4807bc8d":1,"df3923ff":1,"63f5d3cd":1,"dac900fb":1,"ad3ec7a9":1,"7dd4950e":1,"92fa0a3e":1,"00966f00":1,"fc014670":1,"a4ccdf8b":1,"d81a4977":1,"d59b5717":1,"53da5ae9":1,"3b72fe9d":1,"16740c4e":1,"f5008307":1,"f7d445cf":1,"8ab84dc7":1,"f4cf538c":1,"a5f26a87":1,"8cbf24e1":1,"044eed54":1,"1cc760bc":1,"0afb1754":1,"ae09d1fd":1,"01ad0c77":1,"ac9b7ad9":1,"b1a492f2":1,"0210aaf7":1,"c115a7b7":1,"81bda5ed":1,"376cc145":1,"13a6d32d":1,"9616b5be":1,"c5fbdad5":1,"5160ad5f":1,"63a0eed5":1,"f949b3c5":1,"03079dab":1,"41f6cbd1":1,"8eaf9878":1};          /* key hash -> 1, filled at build */
var CLIP_BUILD = 'goalrep1';
var clipStore = {}, clipWaiting = {};

function clipHash(key) {
  var h = 0x811c9dc5;
  for (var i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}
function clipKey(frames) {
  return frames.map(function (f) { return f.name; }).join('+') + (frames[0] && frames[0].gk ? '@' + frames[0].gk : '');
}

/* ---------- offline: solve one exercise into keyframes ---------- */
function smoothstep01(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
/* keyframes are stored per joint, relative to the parent bone (rotation
   only, no stretch), so blending two keyframes bends joints instead of
   sliding bones apart */
function boneParents() {
  if (R.fig.rig._par) return R.fig.rig._par;
  var names = R.fig.rig.bones.map(function (b) { return b.name; });
  return (R.fig.rig._par = R.fig.rig.meta.bones.map(function (b) { return b.p ? names.indexOf(b.p) : -1; }));
}
var _m1 = null, _m2 = null, _m3 = null, _v1 = null, _q1 = null, _v2 = null, _one = null;
function tmp() { if (!_m1) { _m1 = new THREE.Matrix4(); _m2 = new THREE.Matrix4(); _m3 = new THREE.Matrix4(); _v1 = new THREE.Vector3(); _q1 = new THREE.Quaternion(); _v2 = new THREE.Vector3(); _one = new THREE.Vector3(1, 1, 1); } }
function captureLocal(nb) {
  tmp();
  var bones = R.fig.rig.bones, par = boneParents(), out = new Float64Array(nb * 8), err = 0;
  var rt = [];
  for (var b = 0; b < nb; b++) {
    bones[b].matrix.decompose(_v1, _q1, _v2);
    err = Math.max(err, Math.abs(_v2.x - 1), Math.abs(_v2.z - 1));
    var m = new THREE.Matrix4().compose(_v1, _q1, _one); rt.push(m);
    var sy = _v2.y;
    if (par[b] >= 0) { _m1.copy(rt[par[b]]).invert().multiply(m); _m1.decompose(_v1, _q1, _v2); }
    var o = b * 8;
    out[o] = _v1.x; out[o + 1] = _v1.y; out[o + 2] = _v1.z;
    out[o + 3] = _q1.x; out[o + 4] = _q1.y; out[o + 5] = _q1.z; out[o + 6] = _q1.w; out[o + 7] = sy;
  }
  out.err = err;
  return out;
}
/* world positions of the joints for a local keyframe (for measuring motion) */
function jointWorld(x, nb) {
  tmp();
  var par = boneParents(), rt = [], pos = new Float64Array(nb * 3);
  for (var b = 0; b < nb; b++) {
    var o = b * 8;
    _v1.set(x[o], x[o + 1], x[o + 2]); _q1.set(x[o + 3], x[o + 4], x[o + 5], x[o + 6]);
    var m = new THREE.Matrix4().compose(_v1, _q1, _one);
    if (par[b] >= 0) m.premultiply(rt[par[b]]);
    rt.push(m);
    pos[b * 3] = m.elements[12]; pos[b * 3 + 1] = m.elements[13]; pos[b * 3 + 2] = m.elements[14];
  }
  return pos;
}
function handIdx() { var n = R.fig.rig.bones.map(function (b) { return b.name; }); return [n.indexOf('hand-l'), n.indexOf('hand-r')]; }
function pinKey(x, nb, tgt) {
  var W = jointWorld(x, nb), hi = handIdx();
  var cx = (W[hi[0] * 3] + W[hi[1] * 3]) / 2, cy = (W[hi[0] * 3 + 1] + W[hi[1] * 3 + 1]) / 2, cz = (W[hi[0] * 3 + 2] + W[hi[1] * 3 + 2]) / 2;
  var par = boneParents();
  for (var b = 0; b < nb; b++) if (par[b] < 0) { x[b * 8] += tgt[0] - cx; x[b * 8 + 1] += tgt[1] - cy; x[b * 8 + 2] += tgt[2] - cz; }
}
function bakeClip(frames) {
  frames = prepFrames(frames);
  var nb = R.fig.rig.bones.length;
  /* clips where both hands hold the same bar the whole way */
  var pinHands = null;
  var hangAll = frames.every(function (f) { var pr = f.pr || []; return (pr.indexOf('bar') >= 0 || pr.indexOf('barMid') >= 0 || pr.indexOf('apm') >= 0) && f.j.w[1] < f.j.s[1] - 3; });
  if (hangAll && !frames[0].gk) {
    solveBlend(frames[0], frames[0], 0);
    var W0 = jointWorld(captureLocal(nb), nb), hi0 = handIdx();
    pinHands = [(W0[hi0[0] * 3] + W0[hi0[1] * 3]) / 2, (W0[hi0[0] * 3 + 1] + W0[hi0[1] * 3 + 1]) / 2, (W0[hi0[0] * 3 + 2] + W0[hi0[1] * 3 + 2]) / 2];
  }
  var segs = [], report = { maxScaleErr: 0, jumps: [] };
  for (var k = 0; k < frames.length - 1; k++) {
    var a = frames[k], b = frames[k + 1], X = [], ST = [];
    for (var i = 0; i < CLIP_RAW; i++) {
      var u = i / (CLIP_RAW - 1);
      var st = solveBlend(a, b, u);
      var arr = captureLocal(nb);
      report.maxScaleErr = Math.max(report.maxScaleErr, arr.err);
      X.push(arr);
      var f = R.fig, ps = {};
      for (var pk in (f.propShift || {})) ps[pk] = f.propShift[pk];
      ST.push({
        j: ['h', 's', 'e', 'w', 'p', 'k', 'f'].map(function (n) { return [st.j[n][0], st.j[n][1]]; }),
        a: [st.antN[0], st.antN[1]],
        hx: f.handsX == null ? null : f.handsX,
        an: f.anchorAt ? [f.anchorAt.x, f.anchorAt.y] : null,
        ps: ps
      });
    }
    /* keep each joint's rotation on one hemisphere so blending never flips */
    for (var i2 = 1; i2 < CLIP_RAW; i2++) for (var b2 = 0; b2 < nb; b2++) {
      var o = b2 * 8 + 3, pv = X[i2 - 1], c = X[i2];
      if (pv[o] * c[o] + pv[o + 1] * c[o + 1] + pv[o + 2] * c[o + 2] + pv[o + 3] * c[o + 3] < 0)
        for (var q = 0; q < 4; q++) c[o + q] = -c[o + q];
    }
    report.jumps = report.jumps.concat(fixJumps(X, nb, k));
    var rs = retime(X, ST, nb);
    /* hands that hold a bar stay exactly where they hold it: any blending
       above that nudged them is taken out by moving the whole body instead */
    if (pinHands && global.__pinHands) rs.X.forEach(function (x) { pinKey(x, nb, pinHands); });
    segs.push({ d: encodeClip(rs.X, nb), st: rs.ST.map(roundState) });
  }
  return { v: CLIP_V, build: BODY_BUILD, nb: nb, n: CLIP_N, local: 1, segs: segs, report: report };
}
function roundState(s) {
  var r = function (v, d) { return v == null ? null : +v.toFixed(d); }, ps = {};
  for (var k in s.ps) ps[k] = r(s.ps[k], 3);
  return { j: s.j.map(function (p) { return [r(p[0], 2), r(p[1], 2)]; }), a: [r(s.a[0], 4), r(s.a[1], 4)],
    hx: r(s.hx, 3), an: s.an ? [r(s.an[0], 3), r(s.an[1], 3)] : null, ps: ps };
}
/* how far the body moves between two keyframes (mean joint travel, fingers excluded) */
function travel(PA, PB, nb) {
  var names = R.fig.rig.bones, d = 0, n = 0;
  for (var b = 0; b < nb; b++) {
    if (/^f\d/.test(names[b].name)) continue;
    d += Math.hypot(PA[b * 3] - PB[b * 3], PA[b * 3 + 1] - PB[b * 3 + 1], PA[b * 3 + 2] - PB[b * 3 + 2]); n++;
  }
  return d / n;
}
function maxTravel(PA, PB, nb) {
  var d = 0;
  for (var b = 0; b < nb; b++) d = Math.max(d, Math.hypot(PA[b * 3] - PB[b * 3], PA[b * 3 + 1] - PB[b * 3 + 1], PA[b * 3 + 2] - PB[b * 3 + 2]));
  return d;
}
function lerpKey(A, B, f, nb) {
  tmp();
  var o = new Float64Array(nb * 8), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  for (var b = 0; b < nb; b++) {
    var i = b * 8;
    for (var e = 0; e < 3; e++) o[i + e] = A[i + e] + (B[i + e] - A[i + e]) * f;
    o[i + 7] = A[i + 7] + (B[i + 7] - A[i + 7]) * f;
    qa.set(A[i + 3], A[i + 4], A[i + 5], A[i + 6]); qb.set(B[i + 3], B[i + 4], B[i + 5], B[i + 6]); qa.slerp(qb, f);
    o[i + 3] = qa.x; o[i + 4] = qa.y; o[i + 5] = qa.z; o[i + 6] = qa.w;
  }
  return o;
}
function lerpState(A, B, f) {
  var L = function (x, y) { return x == null ? y : y == null ? x : x + (y - x) * f; }, ps = {};
  var keys = Object.keys(A.ps).concat(Object.keys(B.ps));
  keys.forEach(function (k) { ps[k] = L(A.ps[k], B.ps[k]); });
  return { j: A.j.map(function (p, i) { return [L(p[0], B.j[i][0]), L(p[1], B.j[i][1])]; }),
    a: [L(A.a[0], B.a[0]), L(A.a[1], B.a[1])], hx: L(A.hx, B.hx),
    an: A.an && B.an ? [L(A.an[0], B.an[0]), L(A.an[1], B.an[1])] : (A.an || B.an), ps: ps };
}
/* where the solver switched rules between two neighbouring poses (a pop),
   spread the change over the surrounding frames, as a joint-angle blend */
function fixJumps(X, nb, segI) {
  var N = X.length, out = [];
  for (var pass = 0; pass < 4; pass++) {
    var W = X.map(function (x) { return jointWorld(x, nb); }), D = [];
    for (var i = 1; i < N; i++) D.push(maxTravel(W[i - 1], W[i], nb));
    var sorted = D.slice().sort(function (x, y) { return x - y; });
    var med = sorted[Math.floor(sorted.length / 2)] || 0;
    var worst = -1, wv = 0;
    for (var i2 = 0; i2 < D.length; i2++) {
      var around = [];
      for (var q2 = i2 - 7; q2 <= i2 + 7; q2++) if (q2 >= 0 && q2 < D.length && Math.abs(q2 - i2) > 2) around.push(D[q2]);
      around.sort(function (x, y) { return x - y; });
      var loc = around[Math.floor(around.length / 2)] || med;
      /* a pop: a step far bigger than the motion around it */
      if (D[i2] > Math.max(1.6, med * 2.5, loc * 2.5) && D[i2] > wv) { wv = D[i2]; worst = i2 + 1; }
    }
    if (worst < 0) break;
    out.push({ seg: segI, at: worst, size: +wv.toFixed(2), med: +med.toFixed(2) });
    var w = wv > 8 ? 10 : 7, lo = Math.max(1, worst - w), hi = Math.min(N - 2, worst + w - 1);
    var A = X[lo - 1], B = X[hi + 1];
    /* replace the window by a blend between the last good pose before it and
       the first good pose after it */
    for (var k = lo; k <= hi; k++) X[k] = lerpKey(A, B, smoothstep01((k - lo + 1) / (hi - lo + 2)), nb);
  }
  return out;
}
/* spread the motion evenly through the move (equal body travel per
   keyframe), so no part of the move is rushed, then keep 17 keyframes */
function retime(X, ST, nb) {
  var W = X.map(function (x) { return jointWorld(x, nb); }), s = [0];
  for (var i = 1; i < X.length; i++) s.push(s[i - 1] + travel(W[i - 1], W[i], nb));
  var tot = s[s.length - 1] || 1, N = X.length;
  var arc = s.map(function (v, i) { return 0.7 * v / tot + 0.3 * i / (N - 1); });
  var OX = [], OS = [], j = 0;
  for (var k = 0; k < CLIP_N; k++) {
    var t = k / (CLIP_N - 1);
    while (j < N - 2 && arc[j + 1] < t) j++;
    var f = (t - arc[j]) / ((arc[j + 1] - arc[j]) || 1); f = Math.max(0, Math.min(1, f));
    if (k === 0) { OX.push(X[0]); OS.push(ST[0]); continue; }
    if (k === CLIP_N - 1) { OX.push(X[N - 1]); OS.push(ST[N - 1]); continue; }
    OX.push(lerpKey(X[j], X[j + 1], f, nb)); OS.push(lerpState(ST[j], ST[j + 1], f));
  }
  return { X: OX, ST: OS };
}
function encodeClip(keep, nb) {
  var a = new Int16Array(keep.length * nb * 8);
  keep.forEach(function (x, s) {
    for (var b = 0; b < nb; b++) {
      var o = b * 8, d = (s * nb + b) * 8;
      for (var e = 0; e < 3; e++) a[d + e] = Math.max(-32767, Math.min(32767, Math.round(x[o + e] * 100)));
      var qn = Math.hypot(x[o + 3], x[o + 4], x[o + 5], x[o + 6]) || 1;
      for (var q = 0; q < 4; q++) a[d + 3 + q] = Math.round(x[o + 3 + q] / qn * 32767);
      a[d + 7] = Math.max(-32767, Math.min(32767, Math.round((x[o + 7] - 1) * 20000)));
    }
  });
  var u8 = new Uint8Array(a.buffer), s2 = '';
  for (var i = 0; i < u8.length; i += 8192) s2 += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  return btoa(s2);
}

/* ---------- run time: load and play a clip ---------- */
function decodeClip(c) {
  c.segs.forEach(function (sg) {
    var bin = atob(sg.d), u8 = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    var a = new Int16Array(u8.buffer), f = new Float32Array(a.length);
    for (var k = 0; k < a.length; k += 8) {
      f[k] = a[k] / 100; f[k + 1] = a[k + 1] / 100; f[k + 2] = a[k + 2] / 100;
      f[k + 3] = a[k + 3] / 32767; f[k + 4] = a[k + 4] / 32767; f[k + 5] = a[k + 5] / 32767; f[k + 6] = a[k + 6] / 32767;
      f[k + 7] = 1 + a[k + 7] / 20000;
    }
    sg.f = f; delete sg.d;
    sg.st.forEach(function (s) {
      var J = {}; ['h', 's', 'e', 'w', 'p', 'k', 'f'].forEach(function (n, i) { J[n] = s.j[i]; }); s.J = J;
    });
  });
  return c;
}
global.__fig3dClip = function (hash, c) {
  try {
    if (!c || c.v !== CLIP_V || c.build !== BODY_BUILD) { clipStore[hash] = false; }
    else clipStore[hash] = decodeClip(c);
  } catch (e) { clipStore[hash] = false; }
  (clipWaiting[hash] || []).forEach(function (cb) { cb(clipStore[hash]); });
  delete clipWaiting[hash];
};
function getClip(frames, cb) {
  if (frames.length < 2) return cb(false);
  var h = clipHash(clipKey(frames));
  if (!CLIP_INDEX[h]) return cb(false);
  if (h in clipStore) return cb(clipStore[h]);
  if (clipWaiting[h]) { clipWaiting[h].push(cb); return; }
  clipWaiting[h] = [cb];
  var sc = document.createElement('script');
  sc.src = BODY_BASE + 'clips/' + h + '.js?v=' + CLIP_BUILD;
  sc.onerror = function () { global.__fig3dClip(h, null); };
  document.head.appendChild(sc);
}

var _cp = null, _cq = null, _cq2 = null, _cs = null, _crt = null, _one2 = null;
/* put the body in the pose at point u (0..1) of segment k */
function applyClip(clip, k, u, reverse) {
  if (!_cp) { _cp = new THREE.Vector3(); _cq = new THREE.Quaternion(); _cq2 = new THREE.Quaternion(); _cs = new THREE.Vector3(); }
  var sg = clip.segs[k]; if (!sg) return null;
  if (reverse) u = 1 - u;
  var x = u * (clip.n - 1), i = Math.min(clip.n - 2, Math.floor(x)), f = x - i;
  var A = sg.f, nb = clip.nb, bones = R.fig.rig.bones, par = boneParents();
  if (!_crt) { _crt = []; for (var z = 0; z < 64; z++) _crt.push(new THREE.Matrix4()); _one2 = new THREE.Vector3(1, 1, 1); }
  for (var b = 0; b < nb && b < bones.length; b++) {
    var o0 = (i * nb + b) * 8, o1 = ((i + 1) * nb + b) * 8;
    _cp.set(A[o0] + (A[o1] - A[o0]) * f, A[o0 + 1] + (A[o1 + 1] - A[o0 + 1]) * f, A[o0 + 2] + (A[o1 + 2] - A[o0 + 2]) * f);
    _cq.set(A[o0 + 3], A[o0 + 4], A[o0 + 5], A[o0 + 6]);
    _cq2.set(A[o1 + 3], A[o1 + 4], A[o1 + 5], A[o1 + 6]);
    _cq.slerp(_cq2, f);
    var sy = A[o0 + 7] + (A[o1 + 7] - A[o0 + 7]) * f;
    var rt = _crt[b];
    rt.compose(_cp, _cq, _one2);
    if (par[b] >= 0) rt.premultiply(_crt[par[b]]);
    var bn = bones[b];
    bn.matrix.copy(rt);
    if (sy !== 1) { _cs.set(1, sy, 1); bn.matrix.scale(_cs); }
    bn.matrixWorld.copy(bn.matrix);
  }
  /* body-relative state (camera framing, equipment that follows the hands) */
  var s0 = sg.st[i], s1 = sg.st[i + 1], L = function (p, q) { return p + (q - p) * f; };
  var J = {};
  for (var n in s0.J) J[n] = [L(s0.J[n][0], s1.J[n][0]), L(s0.J[n][1], s1.J[n][1])];
  var fig = R.fig;
  fig.handsX = s0.hx == null ? null : L(s0.hx, s1.hx == null ? s0.hx : s1.hx);
  if (s0.an) { fig.anchorAt = fig.anchorAt || new THREE.Vector3(); fig.anchorAt.set(L(s0.an[0], (s1.an || s0.an)[0]), L(s0.an[1], (s1.an || s0.an)[1]), 0); }
  var ps = {}; for (var pk in s0.ps) ps[pk] = L(s0.ps[pk], s1.ps[pk] != null ? s1.ps[pk] : s0.ps[pk]);
  fig.propShift = ps;
  return { j: J, antN: [L(s0.a[0], s1.a[0]), L(s0.a[1], s1.a[1])] };
}

global.Fig3D = {
  ready: ready, attach: attach, detach: detach, setView: setView, nudge: nudge,
  setPaused: setPaused, isPaused: isPaused, setAnatomy: setAnatomy, getMuscles: getMuscles, dispose: disposeAll, anatomy: anatomyPalette,
  sweep: sweep, enableDrag: enableDrag, zoomBy: zoomBy, panBy: panBy, resetZoom: resetZoom, getZoom: getZoom, ok: function () { return state === 'ready'; },
  muscleRGB: muscleRGB,
  _mounts: function () { return mounts; },
  _internals: function () { return { R: R, THREE: THREE, anterior: anterior, gripFor: gripFor, parseExtras: parseExtras, surfacesFor: surfacesFor, w2: w2, blendPose: blendPose, renderMount: renderMount, bakeClip: bakeClip, solveBlend: solveBlend, clipKey: clipKey, clipHash: clipHash }; }
};

})(window);
