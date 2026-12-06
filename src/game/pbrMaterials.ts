import * as THREE from 'three';

function createTangentNormalFromCanvas(
  source: HTMLCanvasElement,
  strength: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const w = source.width;
  const h = source.height;
  const srcCtx = source.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  const sampleLuma = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    const idx = (cy * w + cx) * 4;
    return (srcData[idx] * 0.299 + srcData[idx + 1] * 0.587 + srcData[idx + 2] * 0.114) / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (sampleLuma(x + 1, y) - sampleLuma(x - 1, y)) * strength;
      const dy = (sampleLuma(x, y + 1) - sampleLuma(x, y - 1)) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      const idx = (y * w + x) * 4;
      dst[idx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      dst[idx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      dst[idx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      dst[idx + 3] = 255;
    }
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

function createLinearRoughnessFromCanvas(
  source: HTMLCanvasElement,
  minRough: number,
  maxRough: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const w = source.width;
  const h = source.height;
  const srcCtx = source.getContext('2d')!;
  const srcData = srcCtx.getImageData(0, 0, w, h).data;

  const outCanvas = document.createElement('canvas');
  outCanvas.width = w;
  outCanvas.height = h;
  const outCtx = outCanvas.getContext('2d')!;
  const outImg = outCtx.createImageData(w, h);
  const dst = outImg.data;

  for (let i = 0; i < w * h; i++) {
    const idx = i * 4;
    const luma = (srcData[idx] * 0.299 + srcData[idx + 1] * 0.587 + srcData[idx + 2] * 0.114) / 255;
    const r = Math.round((minRough + (1 - luma) * (maxRough - minRough)) * 255);
    dst[idx] = r;
    dst[idx + 1] = r;
    dst[idx + 2] = r;
    dst[idx + 3] = 255;
  }
  outCtx.putImageData(outImg, 0, 0);

  const tex = new THREE.CanvasTexture(outCanvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

export interface SharedPbrNormals {
  metalBrushedNormal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  armorPlateNormal: THREE.CanvasTexture;
  tireTreadNormal: THREE.CanvasTexture;
  rockStrataNormal: THREE.CanvasTexture;
  concreteRoughNormal: THREE.CanvasTexture;
  concreteRoughness: THREE.CanvasTexture;
}

export interface WeaponPbrMaps {
  woodMap: THREE.CanvasTexture;
  woodNormal: THREE.CanvasTexture;
  woodRoughness: THREE.CanvasTexture;
  metalNormal: THREE.CanvasTexture;
  metalRoughness: THREE.CanvasTexture;
  polymerNormal: THREE.CanvasTexture;
  polymerRoughness: THREE.CanvasTexture;
  fabricNormal: THREE.CanvasTexture;
  fabricRoughness: THREE.CanvasTexture;
}

let _cachedNormals: SharedPbrNormals | null = null;
let _cachedWeaponMaps: WeaponPbrMaps | null = null;

export function getSharedPbrNormals(): SharedPbrNormals {
  if (_cachedNormals) return _cachedNormals;

  // 1. Brushed steel / fuselage rivet panels
  const metalCanvas = document.createElement('canvas');
  metalCanvas.width = 128;
  metalCanvas.height = 128;
  const mCtx = metalCanvas.getContext('2d')!;
  mCtx.fillStyle = '#808080';
  mCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    mCtx.fillStyle = y % 4 === 0 ? '#8c8c8c' : '#767676';
    mCtx.fillRect(0, y, 128, 1);
  }
  mCtx.strokeStyle = '#505050';
  mCtx.lineWidth = 2;
  mCtx.strokeRect(2, 2, 124, 60);
  mCtx.strokeRect(2, 66, 124, 60);
  mCtx.fillStyle = '#c4c4c4';
  for (let rx = 10; rx < 122; rx += 16) {
    mCtx.fillRect(rx, 6, 2, 2);
    mCtx.fillRect(rx, 54, 2, 2);
    mCtx.fillRect(rx, 70, 2, 2);
    mCtx.fillRect(rx, 118, 2, 2);
  }
  const metalBrushedNormal = createTangentNormalFromCanvas(metalCanvas, 1.8, 2, 2);
  const metalRoughness = createLinearRoughnessFromCanvas(metalCanvas, 0.22, 0.44, 2, 2);

  // 2. Rolled armor plating + weld seams
  const armorCanvas = document.createElement('canvas');
  armorCanvas.width = 128;
  armorCanvas.height = 128;
  const aCtx = armorCanvas.getContext('2d')!;
  aCtx.fillStyle = '#7e7e7e';
  aCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const px = (i * 47) % 128;
    const py = (i * 83) % 128;
    aCtx.fillStyle = i % 2 === 0 ? '#8a8a8a' : '#707070';
    aCtx.fillRect(px, py, 3, 2);
  }
  aCtx.strokeStyle = '#484848';
  aCtx.lineWidth = 2;
  aCtx.strokeRect(1, 1, 62, 126);
  aCtx.strokeRect(65, 1, 62, 126);
  const armorPlateNormal = createTangentNormalFromCanvas(armorCanvas, 2.2, 2, 2);

  // 3. Heavy off-road tire chevron tread
  const tireCanvas = document.createElement('canvas');
  tireCanvas.width = 128;
  tireCanvas.height = 128;
  const tCtx = tireCanvas.getContext('2d')!;
  tCtx.fillStyle = '#505050';
  tCtx.fillRect(0, 0, 128, 128);
  tCtx.strokeStyle = '#dcdcdc';
  tCtx.lineWidth = 7;
  for (let y = -16; y < 144; y += 16) {
    tCtx.beginPath();
    tCtx.moveTo(0, y);
    tCtx.lineTo(64, y + 12);
    tCtx.lineTo(128, y);
    tCtx.stroke();
  }
  const tireTreadNormal = createTangentNormalFromCanvas(tireCanvas, 3.0, 2, 3);

  // 4. Stratified wet basalt / granite cave rock
  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = 128;
  rockCanvas.height = 128;
  const rCtx = rockCanvas.getContext('2d')!;
  rCtx.fillStyle = '#787878';
  rCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    const x = (i * 37) % 128;
    const y = (i * 59) % 128;
    const w = 8 + (i % 18);
    const h = 4 + (i % 9);
    rCtx.fillStyle = i % 3 === 0 ? '#a8a8a8' : i % 3 === 1 ? '#4e4e4e' : '#858585';
    rCtx.fillRect(x, y, w, h);
  }
  const rockStrataNormal = createTangentNormalFromCanvas(rockCanvas, 3.2, 4, 4);

  // 5. Poured concrete slab / blast-wall grain
  const concCanvas = document.createElement('canvas');
  concCanvas.width = 128;
  concCanvas.height = 128;
  const cCtx = concCanvas.getContext('2d')!;
  cCtx.fillStyle = '#808080';
  cCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 600; i++) {
    const x = (i * 53) % 128;
    const y = (i * 97) % 128;
    cCtx.fillStyle = i % 2 === 0 ? '#929292' : '#6c6c6c';
    cCtx.fillRect(x, y, 2, 2);
  }
  cCtx.strokeStyle = '#565656';
  cCtx.lineWidth = 1.5;
  cCtx.strokeRect(0, 0, 128, 64);
  const concreteRoughNormal = createTangentNormalFromCanvas(concCanvas, 2.0, 2, 2);
  const concreteRoughness = createLinearRoughnessFromCanvas(concCanvas, 0.72, 0.96, 2, 2);

  _cachedNormals = {
    metalBrushedNormal,
    metalRoughness,
    armorPlateNormal,
    tireTreadNormal,
    rockStrataNormal,
    concreteRoughNormal,
    concreteRoughness,
  };
  return _cachedNormals;
}

export function getWeaponPbrMaps(): WeaponPbrMaps {
  if (_cachedWeaponMaps) return _cachedWeaponMaps;
  const base = getSharedPbrNormals();

  // Varnished dark walnut wood grain (AK-47 / SVD furniture)
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 512;
  woodCanvas.height = 512;
  const wCtx = woodCanvas.getContext('2d')!;
  wCtx.fillStyle = '#4e2612';
  wCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 2) {
    const wave = Math.sin(y * 0.085) * 18 + Math.cos(y * 0.23) * 9 + Math.sin(y * 0.51) * 4;
    const r = Math.min(255, Math.max(26, Math.round(92 + wave)));
    const g = Math.min(255, Math.max(12, Math.round(44 + wave * 0.52)));
    const b = Math.min(255, Math.max(6, Math.round(21 + wave * 0.24)));
    wCtx.fillStyle = `rgb(${r},${g},${b})`;
    wCtx.fillRect(0, y, 512, 2);
  }
  for (let i = 0; i < 1100; i++) {
    const x = (i * 73) % 490;
    const y = (i * 137) % 510;
    wCtx.fillStyle = i % 3 === 0 ? 'rgba(24, 10, 4, 0.34)' : 'rgba(146, 78, 38, 0.18)';
    wCtx.fillRect(x, y, 22 + (i % 28), 1.5);
  }
  const woodMap = new THREE.CanvasTexture(woodCanvas);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.repeat.set(2, 2);
  const woodNormal = createTangentNormalFromCanvas(woodCanvas, 2.15, 2, 2);
  const woodRoughness = createLinearRoughnessFromCanvas(woodCanvas, 0.26, 0.48, 2, 2);

  // Micro-stippled tactical polymer grip & handguard
  const polyCanvas = document.createElement('canvas');
  polyCanvas.width = 128;
  polyCanvas.height = 128;
  const pCtx = polyCanvas.getContext('2d')!;
  pCtx.fillStyle = '#7e7e7e';
  pCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 3) {
    for (let x = 0; x < 128; x += 3) {
      const shade = ((x * 13 + y * 29) % 2 === 0) ? 156 : 102;
      pCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      pCtx.fillRect(x, y, 2, 2);
    }
  }
  const polymerNormal = createTangentNormalFromCanvas(polyCanvas, 1.5, 4, 4);
  const polymerRoughness = createLinearRoughnessFromCanvas(polyCanvas, 0.45, 0.72, 4, 4);

  // Tactical ripstop combat sleeve weave
  const fabCanvas = document.createElement('canvas');
  fabCanvas.width = 128;
  fabCanvas.height = 128;
  const fCtx = fabCanvas.getContext('2d')!;
  fCtx.fillStyle = '#808080';
  fCtx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const v = ((x + y) % 4 === 0 ? 148 : 108) + ((x % 12 === 0 || y % 12 === 0) ? 26 : 0);
      fCtx.fillStyle = `rgb(${v},${v},${v})`;
      fCtx.fillRect(x, y, 2, 2);
    }
  }
  const fabricNormal = createTangentNormalFromCanvas(fabCanvas, 1.4, 4, 4);
  const fabricRoughness = createLinearRoughnessFromCanvas(fabCanvas, 0.76, 0.94, 4, 4);

  // Blued stamped gunmetal steel sheen + fine brushed grain
  const gunCanvas = document.createElement('canvas');
  gunCanvas.width = 256;
  gunCanvas.height = 256;
  const gCtx = gunCanvas.getContext('2d')!;
  gCtx.fillStyle = '#8a8a8a';
  gCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const streak = 124 + ((y * 17) % 24) - 12;
    gCtx.fillStyle = `rgb(${streak},${streak},${streak})`;
    gCtx.fillRect(0, y, 256, 1);
  }
  for (let i = 0; i < 180; i++) {
    const sx = (i * 59) % 240;
    const sy = (i * 97) % 250;
    gCtx.fillStyle = i % 2 === 0 ? 'rgba(210,210,210,0.22)' : 'rgba(65,65,65,0.22)';
    gCtx.fillRect(sx, sy, 14 + (i % 18), 1);
  }
  const gunMetalNormal = createTangentNormalFromCanvas(gunCanvas, 1.15, 2, 2);
  const gunMetalRoughness = createLinearRoughnessFromCanvas(gunCanvas, 0.16, 0.36, 2, 2);

  _cachedWeaponMaps = {
    woodMap,
    woodNormal,
    woodRoughness,
    metalNormal: gunMetalNormal,
    metalRoughness: gunMetalRoughness,
    polymerNormal,
    polymerRoughness,
    fabricNormal,
    fabricRoughness,
  };
  void base;
  return _cachedWeaponMaps;
}

export interface UrbanSurfacePbrMaps {
  asphaltMap: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  stuccoMap: THREE.CanvasTexture;
  stuccoNormal: THREE.CanvasTexture;
  stuccoRoughness: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickNormal: THREE.CanvasTexture;
  brickRoughness: THREE.CanvasTexture;
  shutterMap: THREE.CanvasTexture;
  shutterNormal: THREE.CanvasTexture;
  shutterRoughness: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  sidewalkNormal: THREE.CanvasTexture;
  sidewalkRoughness: THREE.CanvasTexture;
}

let _cachedUrbanMaps: UrbanSurfacePbrMaps | null = null;

export function getUrbanSurfacePbrMaps(maxAnisotropy = 8): UrbanSurfacePbrMaps {
  if (_cachedUrbanMaps) return _cachedUrbanMaps;

  // Deterministic pseudo-random helper so puddles & cracks look natural without flickering
  const hash2 = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const smoothNoise = (x: number, y: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy);
    const b = hash2(ix + 1, iy);
    const c = hash2(ix, iy + 1);
    const d = hash2(ix + 1, iy + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
  const fbm = (x: number, y: number) =>
    smoothNoise(x, y) * 0.55 +
    smoothNoise(x * 2.1 + 13.7, y * 2.1 + 7.1) * 0.3 +
    smoothNoise(x * 4.3 + 29.1, y * 4.3 + 19.3) * 0.15;

  // 1. Wet Urban Asphalt with Mirror Specular Puddles, Cracks & Worn Markings (512 x 1024)
  const aw = 512;
  const ah = 1024;
  const aCanvas = document.createElement('canvas');
  aCanvas.width = aw;
  aCanvas.height = ah;
  const aCtx = aCanvas.getContext('2d')!;

  const aNormCanvas = document.createElement('canvas');
  aNormCanvas.width = aw;
  aNormCanvas.height = ah;
  const aNormCtx = aNormCanvas.getContext('2d')!;

  const aRoughCanvas = document.createElement('canvas');
  aRoughCanvas.width = aw;
  aRoughCanvas.height = ah;
  const aRoughCtx = aRoughCanvas.getContext('2d')!;

  const aImg = aCtx.createImageData(aw, ah);
  const rImg = aRoughCtx.createImageData(aw, ah);
  const heightField = new Float32Array(aw * ah);
  const puddleMask = new Float32Array(aw * ah);

  for (let y = 0; y < ah; y++) {
    const v = y / ah;
    for (let x = 0; x < aw; x++) {
      const u = x / aw;
      const idx = y * aw + x;
      const pIdx = idx * 4;

      // Asphalt stone aggregate + broad moisture patches
      const grain = hash2(x * 0.9, y * 0.9);
      const broad = fbm(u * 5.0, v * 10.0);
      // Tire wear darker bands in both lanes
      const laneL = Math.exp(-Math.pow((u - 0.28) / 0.11, 2));
      const laneR = Math.exp(-Math.pow((u - 0.72) / 0.11, 2));
      const tireWear = Math.max(laneL, laneR);

      // Puddle pockets concentrated along tire depressions & curb shoulders
      const puddleNoise = fbm(u * 3.8 + 4.2, v * 7.6 + 1.8);
      const puddleBias = tireWear * 0.12 + (u < 0.22 || u > 0.78 ? 0.09 : 0);
      const rawPuddle = puddleNoise + puddleBias;
      const puddle = Math.max(0, Math.min(1, (rawPuddle - 0.62) / 0.12));
      puddleMask[idx] = puddle;

      const damp = Math.max(0, Math.min(1, (rawPuddle - 0.50) / 0.14));
      const baseVal = 46 + broad * 18 + grain * 14 - tireWear * 9;
      // Wet asphalt absorbs light and turns deeper charcoal
      const wetFactor = 1 - damp * 0.24 - puddle * 0.26;
      let colR = baseVal * wetFactor * 0.98;
      let colG = baseVal * wetFactor * 0.99;
      let colB = baseVal * wetFactor * 1.02;

      // Curbside sand dust near outer edges
      const edgeDust = Math.max(0, 1 - Math.min(u, 1 - u) / 0.085);
      colR += edgeDust * 26 * (1 - puddle * 0.7);
      colG += edgeDust * 22 * (1 - puddle * 0.7);
      colB += edgeDust * 14 * (1 - puddle * 0.7);

      aImg.data[pIdx] = Math.max(12, Math.min(240, Math.round(colR)));
      aImg.data[pIdx + 1] = Math.max(12, Math.min(240, Math.round(colG)));
      aImg.data[pIdx + 2] = Math.max(14, Math.min(240, Math.round(colB)));
      aImg.data[pIdx + 3] = 255;

      // Smooth flat height inside puddles, gritty aggregate outside
      heightField[idx] = (grain * 0.65 + broad * 0.35) * (1 - puddle);

      // Mirror-smooth roughness inside puddles (0.03), damp rim (0.34), dry aggregate (0.86)
      const roughVal =
        puddle > 0.02
          ? THREE.MathUtils.lerp(0.38, 0.035, puddle)
          : damp > 0.02
            ? THREE.MathUtils.lerp(0.84, 0.38, damp)
            : 0.78 + (1 - grain) * 0.16;
      const rByte = Math.max(8, Math.min(250, Math.round(roughVal * 255)));
      rImg.data[pIdx] = rByte;
      rImg.data[pIdx + 1] = rByte;
      rImg.data[pIdx + 2] = rByte;
      rImg.data[pIdx + 3] = 255;
    }
  }
  aCtx.putImageData(aImg, 0, 0);
  aRoughCtx.putImageData(rImg, 0, 0);

  // Overlay worn asphalt tar cracks & road markings cleanly onto albedo & roughness
  aCtx.strokeStyle = 'rgba(18, 19, 22, 0.62)';
  aCtx.lineWidth = 1.6;
  for (let c = 0; c < 14; c++) {
    let cx = (hash2(c, 3.1) * 0.8 + 0.1) * aw;
    let cy = hash2(c, 9.7) * ah;
    aCtx.beginPath();
    aCtx.moveTo(cx, cy);
    for (let s = 0; s < 10; s++) {
      cx += (hash2(c * 13 + s, 1.2) - 0.5) * 44;
      cy += 22 + hash2(c * 7 + s, 4.4) * 34;
      aCtx.lineTo(cx, cy);
    }
    aCtx.stroke();
  }
  // Worn double center & shoulder road lines
  aCtx.fillStyle = 'rgba(226, 220, 206, 0.58)';
  for (let dash = 0; dash < ah; dash += 64) {
    aCtx.fillRect(aw * 0.486, dash + 6, 4, 34);
    aCtx.fillRect(aw * 0.508, dash + 6, 4, 34);
  }
  aCtx.fillStyle = 'rgba(218, 212, 198, 0.46)';
  aCtx.fillRect(10, 0, 6, ah);
  aCtx.fillRect(aw - 16, 0, 6, ah);

  // Tangent normal map from heightField (respecting flat puddle pools!)
  const aNormImg = aNormCtx.createImageData(aw, ah);
  for (let y = 0; y < ah; y++) {
    const ym = (y - 1 + ah) % ah;
    const yp = (y + 1) % ah;
    for (let x = 0; x < aw; x++) {
      const xm = (x - 1 + aw) % aw;
      const xp = (x + 1) % aw;
      const idx = y * aw + x;
      const pIdx = idx * 4;
      const strength = 2.6 * (1 - puddleMask[idx] * 0.96);
      const dx = (heightField[y * aw + xp] - heightField[y * aw + xm]) * strength;
      const dy = (heightField[yp * aw + x] - heightField[ym * aw + x]) * strength;
      const nx = -dx;
      const ny = -dy;
      const nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      aNormImg.data[pIdx] = Math.round(((nx / len) * 0.5 + 0.5) * 255);
      aNormImg.data[pIdx + 1] = Math.round(((ny / len) * 0.5 + 0.5) * 255);
      aNormImg.data[pIdx + 2] = Math.round(((nz / len) * 0.5 + 0.5) * 255);
      aNormImg.data[pIdx + 3] = 255;
    }
  }
  aNormCtx.putImageData(aNormImg, 0, 0);

  const asphaltMap = new THREE.CanvasTexture(aCanvas);
  asphaltMap.colorSpace = THREE.SRGBColorSpace;
  asphaltMap.wrapS = THREE.RepeatWrapping;
  asphaltMap.wrapT = THREE.RepeatWrapping;
  asphaltMap.repeat.set(1, 22);
  asphaltMap.anisotropy = maxAnisotropy;

  const asphaltNormal = new THREE.CanvasTexture(aNormCanvas);
  asphaltNormal.colorSpace = THREE.NoColorSpace;
  asphaltNormal.wrapS = THREE.RepeatWrapping;
  asphaltNormal.wrapT = THREE.RepeatWrapping;
  asphaltNormal.repeat.set(1, 22);
  asphaltNormal.anisotropy = maxAnisotropy;

  const asphaltRoughness = new THREE.CanvasTexture(aRoughCanvas);
  asphaltRoughness.colorSpace = THREE.NoColorSpace;
  asphaltRoughness.wrapS = THREE.RepeatWrapping;
  asphaltRoughness.wrapT = THREE.RepeatWrapping;
  asphaltRoughness.repeat.set(1, 22);
  asphaltRoughness.anisotropy = maxAnisotropy;

  // 2. Weathered Concrete Stucco Plaster (512 x 512) — rain drips, joint lines, hairline cracks
  const stCanvas = document.createElement('canvas');
  stCanvas.width = 512;
  stCanvas.height = 512;
  const stCtx = stCanvas.getContext('2d')!;
  const stImg = stCtx.createImageData(512, 512);
  for (let y = 0; y < 512; y++) {
    const v = y / 512;
    for (let x = 0; x < 512; x++) {
      const u = x / 512;
      const pIdx = (y * 512 + x) * 4;
      const n = fbm(u * 8, v * 8);
      const fine = hash2(x, y);
      // Vertical rain-streak grime under top edges and near base
      const drip = fbm(u * 26, v * 3.2);
      const topWeather = Math.exp(-v * 4.5) * drip * 42;
      const botDamp = Math.exp(-(1 - v) * 5.2) * (0.6 + drip * 0.4) * 34;
      const base = 222 - n * 28 - fine * 14 - topWeather - botDamp;
      stImg.data[pIdx] = Math.max(85, Math.min(242, Math.round(base * 1.01)));
      stImg.data[pIdx + 1] = Math.max(80, Math.min(238, Math.round(base * 0.97)));
      stImg.data[pIdx + 2] = Math.max(70, Math.min(228, Math.round(base * 0.89)));
      stImg.data[pIdx + 3] = 255;
    }
  }
  stCtx.putImageData(stImg, 0, 0);
  // Subtle concrete panel formwork joints & tie holes
  stCtx.strokeStyle = 'rgba(72, 64, 54, 0.28)';
  stCtx.lineWidth = 2;
  for (let y = 0; y < 512; y += 128) {
    stCtx.beginPath();
    stCtx.moveTo(0, y);
    stCtx.lineTo(512, y);
    stCtx.stroke();
  }
  for (let x = 0; x < 512; x += 256) {
    stCtx.beginPath();
    stCtx.moveTo(x, 0);
    stCtx.lineTo(x, 512);
    stCtx.stroke();
  }
  // Hairline plaster cracks
  stCtx.strokeStyle = 'rgba(58, 50, 42, 0.34)';
  stCtx.lineWidth = 1.2;
  for (let c = 0; c < 7; c++) {
    let cx = hash2(c, 2.2) * 512;
    let cy = hash2(c, 5.8) * 512;
    stCtx.beginPath();
    stCtx.moveTo(cx, cy);
    for (let s = 0; s < 6; s++) {
      cx += (hash2(c * 11 + s, 3.3) - 0.5) * 36;
      cy += 14 + hash2(c * 5 + s, 7.1) * 24;
      stCtx.lineTo(cx, cy);
    }
    stCtx.stroke();
  }
  const stuccoMap = new THREE.CanvasTexture(stCanvas);
  stuccoMap.colorSpace = THREE.SRGBColorSpace;
  stuccoMap.wrapS = THREE.RepeatWrapping;
  stuccoMap.wrapT = THREE.RepeatWrapping;
  stuccoMap.repeat.set(2, 2);
  stuccoMap.anisotropy = maxAnisotropy;
  const stuccoNormal = createTangentNormalFromCanvas(stCanvas, 2.1, 2, 2);
  stuccoNormal.anisotropy = maxAnisotropy;
  const stuccoRoughness = createLinearRoughnessFromCanvas(stCanvas, 0.76, 0.97, 2, 2);

  // 3. Aged Terracotta / Iraqi Red-Brown Brick Masonry (512 x 512)
  const brCanvas = document.createElement('canvas');
  brCanvas.width = 512;
  brCanvas.height = 512;
  const brCtx = brCanvas.getContext('2d')!;
  brCtx.fillStyle = '#a29688'; // sandy recessed mortar
  brCtx.fillRect(0, 0, 512, 512);
  const brickRows = 16;
  const brickCols = 8;
  const bH = 512 / brickRows;
  const bW = 512 / brickCols;
  for (let r = 0; r < brickRows; r++) {
    const offset = (r % 2) * (bW * 0.5);
    for (let c = -1; c <= brickCols; c++) {
      const bx = c * bW + offset + 3;
      const by = r * bH + 3;
      const hVal = hash2(c + r * 17, r * 31);
      const cr = Math.round(148 + (hVal - 0.5) * 46);
      const cg = Math.round(84 + (hVal - 0.5) * 28);
      const cb = Math.round(60 + (hVal - 0.5) * 20);
      brCtx.fillStyle = `rgb(${cr},${cg},${cb})`;
      brCtx.fillRect(bx, by, bW - 6, bH - 6);
      // Subtle soot / weathered edge on brick
      brCtx.fillStyle = `rgba(38, 24, 18, ${0.12 + hVal * 0.16})`;
      brCtx.fillRect(bx, by + bH - 11, bW - 6, 5);
    }
  }
  // Weathering rain wash across masonry
  for (let i = 0; i < 650; i++) {
    const gx = (i * 53) % 510;
    const gy = (i * 97) % 510;
    brCtx.fillStyle = i % 2 === 0 ? 'rgba(32, 24, 20, 0.14)' : 'rgba(218, 205, 188, 0.12)';
    brCtx.fillRect(gx, gy, 3 + (i % 5), 6 + (i % 10));
  }
  const brickMap = new THREE.CanvasTexture(brCanvas);
  brickMap.colorSpace = THREE.SRGBColorSpace;
  brickMap.wrapS = THREE.RepeatWrapping;
  brickMap.wrapT = THREE.RepeatWrapping;
  brickMap.repeat.set(2, 2);
  brickMap.anisotropy = maxAnisotropy;
  const brickNormal = createTangentNormalFromCanvas(brCanvas, 2.8, 2, 2);
  brickNormal.anisotropy = maxAnisotropy;
  const brickRoughness = createLinearRoughnessFromCanvas(brCanvas, 0.78, 0.97, 2, 2);

  // 4. Corrugated Steel Shop Roll-Up Shutter (256 x 256)
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 256;
  shCanvas.height = 256;
  const shCtx = shCanvas.getContext('2d')!;
  shCtx.fillStyle = '#73787d';
  shCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    const grad = shCtx.createLinearGradient(0, y, 0, y + 16);
    grad.addColorStop(0.0, '#3a3e42');
    grad.addColorStop(0.25, '#8e959c');
    grad.addColorStop(0.65, '#72787f');
    grad.addColorStop(1.0, '#2a2e33');
    shCtx.fillStyle = grad;
    shCtx.fillRect(0, y, 256, 16);
  }
  // Vertical center lock seam & lower dust weathering
  shCtx.fillStyle = 'rgba(24, 26, 28, 0.45)';
  shCtx.fillRect(125, 0, 6, 256);
  const dustGrad = shCtx.createLinearGradient(0, 175, 0, 256);
  dustGrad.addColorStop(0, 'rgba(92, 78, 60, 0)');
  dustGrad.addColorStop(1, 'rgba(92, 78, 60, 0.45)');
  shCtx.fillStyle = dustGrad;
  shCtx.fillRect(0, 175, 256, 81);
  const shutterMap = new THREE.CanvasTexture(shCanvas);
  shutterMap.colorSpace = THREE.SRGBColorSpace;
  shutterMap.wrapS = THREE.RepeatWrapping;
  shutterMap.wrapT = THREE.RepeatWrapping;
  shutterMap.anisotropy = maxAnisotropy;
  const shutterNormal = createTangentNormalFromCanvas(shCanvas, 3.2, 1, 1);
  const shutterRoughness = createLinearRoughnessFromCanvas(shCanvas, 0.34, 0.72, 1, 1);

  // 5. Weathered Concrete Sidewalk Pavers (512 x 512)
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 512;
  swCanvas.height = 512;
  const swCtx = swCanvas.getContext('2d')!;
  swCtx.fillStyle = '#9b9182';
  swCtx.fillRect(0, 0, 512, 512);
  const tileStep = 64;
  for (let ty = 0; ty < 512; ty += tileStep) {
    for (let tx = 0; tx < 512; tx += tileStep) {
      const n = hash2(tx, ty);
      const tone = 148 + Math.round((n - 0.5) * 26);
      swCtx.fillStyle = `rgb(${tone + 6}, ${tone}, ${tone - 10})`;
      swCtx.fillRect(tx + 3, ty + 3, tileStep - 6, tileStep - 6);
    }
  }
  for (let i = 0; i < 4200; i++) {
    const px = (i * 67) % 510;
    const py = (i * 113) % 510;
    swCtx.fillStyle = i % 2 === 0 ? 'rgba(64, 56, 46, 0.22)' : 'rgba(205, 196, 182, 0.16)';
    swCtx.fillRect(px, py, 2, 2);
  }
  swCtx.strokeStyle = 'rgba(58, 52, 44, 0.45)';
  swCtx.lineWidth = 3;
  for (let g = 0; g <= 512; g += tileStep) {
    swCtx.beginPath();
    swCtx.moveTo(g, 0);
    swCtx.lineTo(g, 512);
    swCtx.stroke();
    swCtx.beginPath();
    swCtx.moveTo(0, g);
    swCtx.lineTo(512, g);
    swCtx.stroke();
  }
  const sidewalkMap = new THREE.CanvasTexture(swCanvas);
  sidewalkMap.colorSpace = THREE.SRGBColorSpace;
  sidewalkMap.wrapS = THREE.RepeatWrapping;
  sidewalkMap.wrapT = THREE.RepeatWrapping;
  sidewalkMap.repeat.set(8, 12);
  sidewalkMap.anisotropy = maxAnisotropy;
  const sidewalkNormal = createTangentNormalFromCanvas(swCanvas, 2.2, 8, 12);
  sidewalkNormal.anisotropy = maxAnisotropy;
  const sidewalkRoughness = createLinearRoughnessFromCanvas(swCanvas, 0.74, 0.96, 8, 12);

  _cachedUrbanMaps = {
    asphaltMap,
    asphaltNormal,
    asphaltRoughness,
    stuccoMap,
    stuccoNormal,
    stuccoRoughness,
    brickMap,
    brickNormal,
    brickRoughness,
    shutterMap,
    shutterNormal,
    shutterRoughness,
    sidewalkMap,
    sidewalkNormal,
    sidewalkRoughness,
  };
  return _cachedUrbanMaps;
}

