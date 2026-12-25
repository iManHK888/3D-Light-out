import * as THREE from 'three';

export interface TextureBundle {
  absPlasticBump: THREE.CanvasTexture;
  absPlasticRoughness: THREE.CanvasTexture;
  brushedMetalMap: THREE.CanvasTexture;
  brushedMetalBump: THREE.CanvasTexture;
  brushedMetalRoughness: THREE.CanvasTexture;
  walnutMap: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  walnutRoughness: THREE.CanvasTexture;
  steelMap: THREE.CanvasTexture;
  steelBump: THREE.CanvasTexture;
  steelRoughness: THREE.CanvasTexture;
  deskRoughness: THREE.CanvasTexture;
  deskBump: THREE.CanvasTexture;
  ledHotspotMap: THREE.CanvasTexture;
  ledBarHotspotMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
}

function makeCanvas(width: number, height: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function buildAbsPlastic(): { bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  const size = 256;
  const [bumpC, bCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const rand = seededRand(101);

  for (let i = 0; i < size * size; i++) {
    const n = rand() * 0.6 + rand() * 0.4;
    const bVal = Math.floor(110 + n * 48);
    const rVal = Math.floor(145 + n * 52); // ~0.57–0.77 matte molded ABS
    const idx = i * 4;
    bImg.data[idx] = bVal;
    bImg.data[idx + 1] = bVal;
    bImg.data[idx + 2] = bVal;
    bImg.data[idx + 3] = 255;

    rImg.data[idx] = rVal;
    rImg.data[idx + 1] = rVal;
    rImg.data[idx + 2] = rVal;
    rImg.data[idx + 3] = 255;
  }

  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    bump: configureTexture(bumpC, false, 3, 3),
    roughness: configureTexture(roughC, false, 3, 3),
  };
}

function buildBrushedMetal(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const [mapC, mCtx] = makeCanvas(w, h);
  const [bumpC, bCtx] = makeCanvas(w, h);
  const [roughC, rCtx] = makeCanvas(w, h);
  const rand = seededRand(202);

  mCtx.fillStyle = '#333b46';
  mCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, w, h);
  rCtx.fillStyle = '#5c5c5c';
  rCtx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y++) {
    const tone = (rand() - 0.5) * 16;
    const base = Math.max(30, Math.min(92, Math.floor(55 + tone)));
    mCtx.fillStyle = `rgb(${base - 3}, ${base}, ${base + 7})`;
    mCtx.fillRect(0, y, w, 1);

    const b = Math.floor(128 + tone * 2.5);
    bCtx.fillStyle = `rgb(${b},${b},${b})`;
    bCtx.fillRect(0, y, w, 1);

    const r = Math.max(58, Math.min(135, Math.floor(86 - tone * 1.4)));
    rCtx.fillStyle = `rgb(${r},${r},${r})`;
    rCtx.fillRect(0, y, w, 1);
  }

  // Subtle horizontal streaks for authentic anodized brushed aluminum
  for (let i = 0; i < 650; i++) {
    const x = rand() * w;
    const y = Math.floor(rand() * h);
    const len = 30 + rand() * 180;
    const light = rand() > 0.5;
    mCtx.fillStyle = light ? 'rgba(180,200,220,0.06)' : 'rgba(0,0,0,0.07)';
    mCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = light ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
    bCtx.fillRect(x, y, len, 1);
  }

  return {
    map: configureTexture(mapC, true, 1, 1),
    bump: configureTexture(bumpC, false, 1, 1),
    roughness: configureTexture(roughC, false, 1, 1),
  };
}

function buildWalnutWood(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const w = 512;
  const h = 512;
  const [mapC, mCtx] = makeCanvas(w, h);
  const [bumpC, bCtx] = makeCanvas(w, h);
  const [roughC, rCtx] = makeCanvas(w, h);
  const mImg = mCtx.createImageData(w, h);
  const bImg = bCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);
  const rand = seededRand(303);

  const phaseA = rand() * 6.28;
  const phaseB = rand() * 6.28;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      const warp =
        Math.sin(nx * Math.PI * 2 + phaseA) * 0.045 +
        Math.sin(ny * Math.PI * 4 + nx * 5 + phaseB) * 0.025 +
        (rand() - 0.5) * 0.015;
      const ring = Math.sin((ny * 10 + warp * 8) * Math.PI) * 0.5 + 0.5;
      const streak = Math.sin(ny * 58 + nx * 12 + ring * 3.5) * 0.5 + 0.5;
      const micro = rand() * 0.14;
      const grain = ring * 0.42 + streak * 0.44 + micro;

      // Rich satin American walnut tones with subtle organic variation
      const r = Math.floor(42 + grain * 30);
      const g = Math.floor(27 + grain * 18);
      const b = Math.floor(19 + grain * 11);
      const pore = grain < 0.24 ? 0.8 : 1.0;

      const idx = (y * w + x) * 4;
      mImg.data[idx] = Math.floor(r * pore);
      mImg.data[idx + 1] = Math.floor(g * pore);
      mImg.data[idx + 2] = Math.floor(b * pore);
      mImg.data[idx + 3] = 255;

      const bv = Math.floor((112 + grain * 42) * pore);
      bImg.data[idx] = bv;
      bImg.data[idx + 1] = bv;
      bImg.data[idx + 2] = bv;
      bImg.data[idx + 3] = 255;

      // Satin oiled wood finish
      const rv = Math.floor(132 + (1 - grain) * 44);
      rImg.data[idx] = rv;
      rImg.data[idx + 1] = rv;
      rImg.data[idx + 2] = rv;
      rImg.data[idx + 3] = 255;
    }
  }

  mCtx.putImageData(mImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: configureTexture(mapC, true, 1.5, 1.5),
    bump: configureTexture(bumpC, false, 1.5, 1.5),
    roughness: configureTexture(roughC, false, 1.5, 1.5),
  };
}

function buildIndustrialSteel(): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 256;
  const [mapC, mCtx] = makeCanvas(size, size);
  const [bumpC, bCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  const mImg = mCtx.createImageData(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const rand = seededRand(404);

  for (let i = 0; i < size * size; i++) {
    const speckle = rand();
    const coarse = rand() > 0.985 ? 16 : 0;
    const base = Math.floor(38 + speckle * 18 + coarse);
    const idx = i * 4;
    mImg.data[idx] = base;
    mImg.data[idx + 1] = base + 3;
    mImg.data[idx + 2] = base + 7;
    mImg.data[idx + 3] = 255;

    const b = Math.floor(96 + speckle * 76);
    bImg.data[idx] = b;
    bImg.data[idx + 1] = b;
    bImg.data[idx + 2] = b;
    bImg.data[idx + 3] = 255;

    const r = Math.floor(138 + speckle * 52);
    rImg.data[idx] = r;
    rImg.data[idx + 1] = r;
    rImg.data[idx + 2] = r;
    rImg.data[idx + 3] = 255;
  }

  mCtx.putImageData(mImg, 0, 0);
  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    map: configureTexture(mapC, true, 2, 2),
    bump: configureTexture(bumpC, false, 2, 2),
    roughness: configureTexture(roughC, false, 2, 2),
  };
}

function buildDeskSurface(): { bump: THREE.CanvasTexture; roughness: THREE.CanvasTexture } {
  const size = 256;
  const [bumpC, bCtx] = makeCanvas(size, size);
  const [roughC, rCtx] = makeCanvas(size, size);
  const bImg = bCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const rand = seededRand(505);

  for (let i = 0; i < size * size; i++) {
    const n = rand();
    const idx = i * 4;
    const bv = Math.floor(120 + n * 24);
    bImg.data[idx] = bv;
    bImg.data[idx + 1] = bv;
    bImg.data[idx + 2] = bv;
    bImg.data[idx + 3] = 255;

    const rv = Math.floor(195 + n * 38); // Matte charcoal studio slate
    rImg.data[idx] = rv;
    rImg.data[idx + 1] = rv;
    rImg.data[idx + 2] = rv;
    rImg.data[idx + 3] = 255;
  }

  bCtx.putImageData(bImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);
  return {
    bump: configureTexture(bumpC, false, 8, 8),
    roughness: configureTexture(roughC, false, 8, 8),
  };
}

function buildLedHotspotMap(): THREE.CanvasTexture {
  const size = 256;
  const [canvas, ctx] = makeCanvas(size, size);
  const grad = ctx.createRadialGradient(size / 2, size / 2, 8, size / 2, size / 2, size * 0.5);
  grad.addColorStop(0.0, '#f0fdff');
  grad.addColorStop(0.22, '#62ebff');
  grad.addColorStop(0.55, '#00b8ff');
  grad.addColorStop(0.84, '#006fd6');
  grad.addColorStop(1.0, '#003e85');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildLedBarHotspotMap(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 64);
  const grad = ctx.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0.0, '#006fd6');
  grad.addColorStop(0.22, '#00c6ff');
  grad.addColorStop(0.5, '#d8fbff');
  grad.addColorStop(0.78, '#00c6ff');
  grad.addColorStop(1.0, '#006fd6');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildContactShadowMap(): THREE.CanvasTexture {
  const w = 512;
  const h = 640;
  const [canvas, ctx] = makeCanvas(w, h);
  ctx.clearRect(0, 0, w, h);

  // Soft layered rounded-rect AO shadow underneath the hardware body
  const layers = [
    { inset: 22, r: 64, alpha: 0.14 },
    { inset: 42, r: 54, alpha: 0.2 },
    { inset: 64, r: 44, alpha: 0.28 },
    { inset: 82, r: 36, alpha: 0.38 },
  ];

  for (const layer of layers) {
    ctx.fillStyle = `rgba(0, 0, 0, ${layer.alpha})`;
    ctx.beginPath();
    ctx.roundRect(layer.inset, layer.inset, w - layer.inset * 2, h - layer.inset * 2, layer.r);
    ctx.fill();
  }

  // Blur pass using offscreen filter copy
  const [blurred, bCtx] = makeCanvas(w, h);
  bCtx.filter = 'blur(18px)';
  bCtx.drawImage(canvas, 0, 0);

  const tex = new THREE.CanvasTexture(blurred);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

let cachedBundle: TextureBundle | null = null;

export function getTextureBundle(): TextureBundle {
  if (cachedBundle) return cachedBundle;

  const abs = buildAbsPlastic();
  const brushed = buildBrushedMetal();
  const walnut = buildWalnutWood();
  const steel = buildIndustrialSteel();
  const desk = buildDeskSurface();

  cachedBundle = {
    absPlasticBump: abs.bump,
    absPlasticRoughness: abs.roughness,
    brushedMetalMap: brushed.map,
    brushedMetalBump: brushed.bump,
    brushedMetalRoughness: brushed.roughness,
    walnutMap: walnut.map,
    walnutBump: walnut.bump,
    walnutRoughness: walnut.roughness,
    steelMap: steel.map,
    steelBump: steel.bump,
    steelRoughness: steel.roughness,
    deskRoughness: desk.roughness,
    deskBump: desk.bump,
    ledHotspotMap: buildLedHotspotMap(),
    ledBarHotspotMap: buildLedBarHotspotMap(),
    contactShadowMap: buildContactShadowMap(),
  };

  return cachedBundle;
}

export function createSilkscreenTexture(
  label: string,
  options: {
    width?: number;
    height?: number;
    bg?: string;
    fg?: string;
    fontSize?: number;
    border?: string;
    tracking?: string;
  } = {},
): THREE.CanvasTexture {
  const width = options.width ?? 192;
  const height = options.height ?? 96;
  const [canvas, ctx] = makeCanvas(width, height);

  if (options.bg && options.bg !== 'transparent') {
    ctx.fillStyle = options.bg;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  if (options.border) {
    ctx.strokeStyle = options.border;
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, width - 8, height - 8);
  }

  ctx.fillStyle = options.fg ?? '#c7e9f8';
  ctx.font = `700 ${options.fontSize ?? 34}px "JetBrains Mono", "SF Mono", "Inter", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, width / 2, height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function createBrandPlateTexture(
  title: string,
  subtitle: string,
  style: 'handheld' | 'artisan' | 'mechanical',
): THREE.CanvasTexture {
  const w = 512;
  const h = 80;
  const [canvas, ctx] = makeCanvas(w, h);

  if (style === 'mechanical') {
    ctx.fillStyle = '#20262f';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(130, 175, 205, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = '#bfe8ff';
    ctx.font = '700 28px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 26, h / 2 + 1);
    ctx.fillStyle = '#4ecbff';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(subtitle, w - 26, h / 2 + 1);
  } else if (style === 'artisan') {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(205, 224, 240, 0.72)';
    ctx.font = '600 24px "Inter", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${title}  ·  ${subtitle}`, w / 2, h / 2);
  } else {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0d9fe0';
    ctx.font = '800 32px "Inter", "JetBrains Mono", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 18, h / 2);
    ctx.fillStyle = 'rgba(195, 225, 245, 0.8)';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(subtitle, w - 18, h / 2 + 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}
