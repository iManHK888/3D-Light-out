import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GRID_SIZE } from '../game/solver';
import type { CasingStyle } from '../game/storage';
import {
  createBrandPlateTexture,
  createSilkscreenTexture,
  getTextureBundle,
} from './ProceduralTextures';

export type AuxAction = 'prev' | 'next' | 'undo' | 'hint' | 'reset';

export interface ButtonRig {
  index: number;
  root: THREE.Group;
  capGroup: THREE.Group;
  baseY: number;
  maxPressDepth: number;
  outerMat: THREE.MeshPhysicalMaterial;
  coreMat: THREE.MeshStandardMaterial;
  hintRingMat: THREE.MeshBasicMaterial;
  guideRingMat: THREE.MeshBasicMaterial;
  glowLevel: number;
  pressOffset: number;
  pressVel: number;
  // Casing-specific visual tuning
  offColor: THREE.Color;
  onColor: THREE.Color;
  offEmissive: THREE.Color;
  onEmissive: THREE.Color;
  coreOffColor: THREE.Color;
  coreOnColor: THREE.Color;
  outerEmissivePeak: number;
  coreEmissivePeak: number;
}

export interface AuxButtonRig {
  action: AuxAction;
  capGroup: THREE.Group;
  baseY: number;
  maxPressDepth: number;
  pressOffset: number;
  pressVel: number;
}

export interface HardwareRig {
  style: CasingStyle;
  root: THREE.Group;
  buttons: ButtonRig[];
  auxButtons: AuxButtonRig[];
  hitTargets: THREE.Object3D[];
  displayMaterial: THREE.MeshBasicMaterial;
  displayCenterY: number;
  dispose: () => void;
}

export const GRID_PITCH = 1.02;
export const GRID_CENTER_Z = 0.96;

const AUX_ITEMS: readonly { action: AuxAction; label: string; x: number }[] = [
  { action: 'prev', label: '◀', x: -1.98 },
  { action: 'next', label: '▶', x: -0.99 },
  { action: 'undo', label: 'UND', x: 0.0 },
  { action: 'hint', label: 'HNT', x: 0.99 },
  { action: 'reset', label: 'RST', x: 1.98 },
];

export function cellPosition(index: number): { x: number; z: number } {
  const r = Math.floor(index / GRID_SIZE);
  const c = index % GRID_SIZE;
  return {
    x: (c - 2) * GRID_PITCH,
    z: GRID_CENTER_Z + (r - 2) * GRID_PITCH,
  };
}

function createFrameGeometry(
  outerSize: number,
  innerSize: number,
  cornerRadius: number,
): THREE.ShapeGeometry {
  const halfO = outerSize / 2;
  const halfI = innerSize / 2;
  const rO = Math.min(cornerRadius, halfO * 0.45);
  const rI = Math.min(cornerRadius * 0.82, halfI * 0.45);

  const shape = new THREE.Shape();
  roundedRectPath(shape, -halfO, -halfO, outerSize, outerSize, rO);

  const hole = new THREE.Path();
  roundedRectPath(hole, -halfI, -halfI, innerSize, innerSize, rI);
  shape.holes.push(hole);

  const geo = new THREE.ShapeGeometry(shape, 10);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

function roundedRectPath(
  path: THREE.Shape | THREE.Path,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  path.moveTo(x + r, y);
  path.lineTo(x + w - r, y);
  path.quadraticCurveTo(x + w, y, x + w, y + r);
  path.lineTo(x + w, y + h - r);
  path.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  path.lineTo(x + r, y + h);
  path.quadraticCurveTo(x, y + h, x, y + h - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);
}

class DisposalTracker {
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];

  geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  mat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  tex<T extends THREE.Texture>(t: T): T {
    this.textures.push(t);
    return t;
  }

  disposeAll(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
  }
}

function addContactShadow(
  parent: THREE.Group,
  tracker: DisposalTracker,
  width: number,
  depth: number,
): void {
  const bundle = getTextureBundle();
  const geo = tracker.geo(new THREE.PlaneGeometry(width, depth));
  geo.rotateX(-Math.PI / 2);
  const mat = tracker.mat(
    new THREE.MeshBasicMaterial({
      map: bundle.contactShadowMap,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    }),
  );
  const shadowMesh = new THREE.Mesh(geo, mat);
  shadowMesh.position.y = 0.004;
  parent.add(shadowMesh);
}

function buildDisplayModule(
  parent: THREE.Group,
  tracker: DisposalTracker,
  displayTexture: THREE.Texture,
  yTop: number,
  zCenter: number,
  width: number,
  height: number,
  bezelColor: number,
  glassTint: number,
  bezelMetalness = 0.3,
  bezelRoughness = 0.45,
): THREE.MeshBasicMaterial {
  // Recessed dark surround bezel
  const bezelGeo = tracker.geo(new RoundedBoxGeometry(width + 0.34, 0.09, height + 0.28, 3, 0.04));
  const bezelMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: bezelColor,
      metalness: bezelMetalness,
      roughness: bezelRoughness,
    }),
  );
  const bezel = new THREE.Mesh(bezelGeo, bezelMat);
  bezel.position.set(0, yTop + 0.015, zCenter);
  bezel.receiveShadow = true;
  bezel.castShadow = true;
  parent.add(bezel);

  // Dark inner trough backing
  const troughGeo = tracker.geo(new THREE.PlaneGeometry(width + 0.08, height + 0.08));
  troughGeo.rotateX(-Math.PI / 2);
  const troughMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x05080d, roughness: 0.9, metalness: 0.0 }),
  );
  const trough = new THREE.Mesh(troughGeo, troughMat);
  trough.position.set(0, yTop + 0.061, zCenter);
  parent.add(trough);

  // Active backlit LCD / OLED / VFD canvas screen
  const screenGeo = tracker.geo(new THREE.PlaneGeometry(width, height));
  screenGeo.rotateX(-Math.PI / 2);
  const displayMaterial = tracker.mat(
    new THREE.MeshBasicMaterial({
      map: displayTexture,
      color: 0xffffff,
    }),
  );
  const screen = new THREE.Mesh(screenGeo, displayMaterial);
  screen.position.set(0, yTop + 0.065, zCenter);
  parent.add(screen);

  // Thin glossy protective glass cover catching subtle studio reflections
  const glassGeo = tracker.geo(new THREE.PlaneGeometry(width + 0.08, height + 0.08));
  glassGeo.rotateX(-Math.PI / 2);
  const glassMat = tracker.mat(
    new THREE.MeshPhysicalMaterial({
      color: glassTint,
      transparent: true,
      opacity: 0.14,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    }),
  );
  const glass = new THREE.Mesh(glassGeo, glassMat);
  glass.position.set(0, yTop + 0.072, zCenter);
  parent.add(glass);

  return displayMaterial;
}

function buildHandheldCasing(displayTexture: THREE.Texture): HardwareRig {
  const tracker = new DisposalTracker();
  const bundle = getTextureBundle();
  const root = new THREE.Group();
  const buttons: ButtonRig[] = [];
  const auxButtons: AuxButtonRig[] = [];
  const hitTargets: THREE.Object3D[] = [];

  addContactShadow(root, tracker, 7.6, 9.7);

  // ABS matte shell materials
  const shellUpperMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x242a34,
      bumpMap: bundle.absPlasticBump,
      bumpScale: 0.012,
      roughnessMap: bundle.absPlasticRoughness,
      roughness: 0.92,
      metalness: 0.08,
    }),
  );
  const shellLowerMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1f27,
      bumpMap: bundle.absPlasticBump,
      bumpScale: 0.015,
      roughnessMap: bundle.absPlasticRoughness,
      roughness: 0.95,
      metalness: 0.06,
    }),
  );
  const rubberMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x12161d,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  // Lower molded clamshell base
  const lowerGeo = tracker.geo(new RoundedBoxGeometry(6.02, 0.44, 8.32, 3, 0.2));
  const lowerShell = new THREE.Mesh(lowerGeo, shellLowerMat);
  lowerShell.position.set(0, 0.26, 0);
  lowerShell.castShadow = true;
  lowerShell.receiveShadow = true;
  root.add(lowerShell);

  // Visible dark parting seam strip between upper and lower clamshell halves
  const seamGeo = tracker.geo(new RoundedBoxGeometry(6.08, 0.045, 8.36, 3, 0.02));
  const seam = new THREE.Mesh(seamGeo, rubberMat);
  seam.position.set(0, 0.48, 0);
  root.add(seam);

  // Upper molded clamshell body (classic Tiger handheld rounded contour)
  const deckY = 0.86;
  const upperGeo = tracker.geo(new RoundedBoxGeometry(5.96, 0.4, 8.26, 3, 0.22));
  const upperShell = new THREE.Mesh(upperGeo, shellUpperMat);
  upperShell.position.set(0, 0.66, 0);
  upperShell.castShadow = true;
  upperShell.receiveShadow = true;
  root.add(upperShell);

  // Ergonomic side palm grip bolsters with tactile horizontal ribs
  const gripGeo = tracker.geo(new RoundedBoxGeometry(0.32, 0.42, 4.9, 4, 0.14));
  const ribGeo = tracker.geo(new RoundedBoxGeometry(0.36, 0.045, 0.12, 2, 0.015));
  for (const side of [-1, 1]) {
    const grip = new THREE.Mesh(gripGeo, rubberMat);
    grip.position.set(side * 2.94, 0.5, 0.92);
    grip.castShadow = true;
    grip.receiveShadow = true;
    root.add(grip);

    for (let i = 0; i < 12; i++) {
      const rib = new THREE.Mesh(ribGeo, shellLowerMat);
      rib.position.set(side * 2.97, 0.6, -1.0 + i * 0.35);
      root.add(rib);
    }
  }

  // Subtle recessed dark tray framing the 5x5 Tiger button pad
  const padTrayGeo = tracker.geo(new RoundedBoxGeometry(5.32, 0.06, 5.32, 4, 0.22));
  const padTrayMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x151922,
      roughness: 0.72,
      metalness: 0.12,
    }),
  );
  const padTray = new THREE.Mesh(padTrayGeo, padTrayMat);
  padTray.position.set(0, deckY - 0.012, GRID_CENTER_Z);
  padTray.receiveShadow = true;
  root.add(padTray);

  // Subtle metallic cyan pinstripe accent echoing retro Tiger stripe graphic
  const stripeGeo = tracker.geo(new RoundedBoxGeometry(5.26, 0.018, 0.045, 2, 0.008));
  const stripeMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x0f8ec8,
      metalness: 0.55,
      roughness: 0.32,
      emissive: 0x00496e,
      emissiveIntensity: 0.35,
    }),
  );
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.set(0, deckY + 0.008, -2.38);
  root.add(stripe);

  // Built-in speaker grille hole dots on upper-left and upper-right shoulders
  const dotGeo = tracker.geo(new THREE.CylinderGeometry(0.036, 0.036, 0.02, 10));
  const dotMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x080a0e, roughness: 0.95 }));
  for (const side of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        if ((r === 0 || r === 2) && (c === 0 || c === 2)) continue;
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.set(side * (2.56 + (c - 1) * 0.12), deckY + 0.002, -3.1 + (r - 1) * 0.14);
        root.add(dot);
      }
    }
  }

  // Top backlit matrix LCD screen
  const displayMaterial = buildDisplayModule(
    root,
    tracker,
    displayTexture,
    deckY,
    -3.1,
    4.28,
    1.18,
    0x12161f,
    0x8adfff,
    0.12,
    0.65,
  );

  // Brand plate along bottom chin
  const brandTex = tracker.tex(
    createBrandPlateTexture('LIGHTS OUT', 'TECH-BLUE 100', 'handheld'),
  );
  const brandGeo = tracker.geo(new THREE.PlaneGeometry(4.4, 0.48));
  brandGeo.rotateX(-Math.PI / 2);
  const brandMat = tracker.mat(
    new THREE.MeshBasicMaterial({ map: brandTex, transparent: true }),
  );
  const brand = new THREE.Mesh(brandGeo, brandMat);
  brand.position.set(0, deckY + 0.006, 3.84);
  root.add(brand);

  // 5 oval soft-rubber auxiliary buttons
  const auxWellGeo = tracker.geo(new RoundedBoxGeometry(0.84, 0.06, 0.42, 3, 0.18));
  const auxCapGeo = tracker.geo(new RoundedBoxGeometry(0.74, 0.16, 0.32, 4, 0.12));
  const auxCapMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x313a48,
      roughness: 0.62,
      metalness: 0.15,
    }),
  );
  for (const item of AUX_ITEMS) {
    const well = new THREE.Mesh(auxWellGeo, rubberMat);
    well.position.set(item.x, deckY - 0.004, -1.96);
    root.add(well);

    const auxRoot = new THREE.Group();
    auxRoot.position.set(item.x, 0, -1.96);
    auxRoot.userData.auxAction = item.action;

    const capGroup = new THREE.Group();
    const baseY = deckY + 0.075;
    capGroup.position.y = baseY;

    const cap = new THREE.Mesh(auxCapGeo, auxCapMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    capGroup.add(cap);

    const labelTex = tracker.tex(
      createSilkscreenTexture(item.label, {
        width: 192,
        height: 80,
        bg: 'transparent',
        fg: '#c2e9ff',
        fontSize: item.label.length === 1 ? 42 : 34,
      }),
    );
    const lblGeo = tracker.geo(new THREE.PlaneGeometry(0.6, 0.24));
    lblGeo.rotateX(-Math.PI / 2);
    const lblMat = tracker.mat(
      new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }),
    );
    const lbl = new THREE.Mesh(lblGeo, lblMat);
    lbl.position.y = 0.083;
    capGroup.add(lbl);

    auxRoot.add(capGroup);
    root.add(auxRoot);
    hitTargets.push(auxRoot);
    auxButtons.push({
      action: item.action,
      capGroup,
      baseY,
      maxPressDepth: 0.065,
      pressOffset: 0,
      pressVel: 0,
    });
  }

  // 25 softly domed translucent silicone Lights Out buttons with internal LED core
  const ringGeo = tracker.geo(new RoundedBoxGeometry(0.95, 0.05, 0.95, 3, 0.16));
  const siliconeGeo = tracker.geo(new RoundedBoxGeometry(0.84, 0.24, 0.84, 3, 0.18));
  const coreGeo = tracker.geo(new THREE.CylinderGeometry(0.24, 0.3, 0.04, 24));
  const hintGeo = tracker.geo(createFrameGeometry(1.01, 0.83, 0.18));
  const guideGeo = tracker.geo(createFrameGeometry(0.95, 0.88, 0.16));

  for (let i = 0; i < 25; i++) {
    const pos = cellPosition(i);
    const seat = new THREE.Mesh(ringGeo, rubberMat);
    seat.position.set(pos.x, deckY + 0.012, pos.z);
    seat.receiveShadow = true;
    root.add(seat);

    const btnRoot = new THREE.Group();
    btnRoot.position.set(pos.x, 0, pos.z);
    btnRoot.userData.buttonIndex = i;

    const capGroup = new THREE.Group();
    const baseY = deckY + 0.125;
    capGroup.position.y = baseY;

    const offColor = new THREE.Color(0x283444);
    const onColor = new THREE.Color(0x16c8ff);
    const offEmissive = new THREE.Color(0x000000);
    const onEmissive = new THREE.Color(0x0098ee);
    const coreOffColor = new THREE.Color(0x121d2b);
    const coreOnColor = new THREE.Color(0xcffaff);

    const outerMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: offColor.clone(),
        roughness: 0.34,
        metalness: 0.02,
        clearcoat: 0.45,
        clearcoatRoughness: 0.26,
        emissive: offEmissive.clone(),
        emissiveIntensity: 0,
      }),
    );

    const pad = new THREE.Mesh(siliconeGeo, outerMat);
    pad.castShadow = true;
    pad.receiveShadow = true;
    capGroup.add(pad);

    // Translucent top LED hotspot diffuser embedded slightly flush with the dome face
    const coreMat = tracker.mat(
      new THREE.MeshStandardMaterial({
        color: coreOffColor.clone(),
        map: bundle.ledHotspotMap,
        roughness: 0.22,
        metalness: 0.0,
        emissive: new THREE.Color(0x00c8ff),
        emissiveMap: bundle.ledHotspotMap,
        emissiveIntensity: 0,
        transparent: true,
        opacity: 0.22,
      }),
    );
    const core = new THREE.Mesh(coreGeo, coreMat);
    core.position.y = 0.104;
    capGroup.add(core);

    const hintRingMat = tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xffb703,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const hintRing = new THREE.Mesh(hintGeo, hintRingMat);
    hintRing.position.set(pos.x, baseY + 0.132, pos.z);
    hintRing.renderOrder = 2;
    root.add(hintRing);

    const guideRingMat = tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0x8be4ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const guideRing = new THREE.Mesh(guideGeo, guideRingMat);
    guideRing.position.set(pos.x, deckY + 0.046, pos.z);
    root.add(guideRing);

    btnRoot.add(capGroup);
    root.add(btnRoot);
    hitTargets.push(btnRoot);

    buttons.push({
      index: i,
      root: btnRoot,
      capGroup,
      baseY,
      maxPressDepth: 0.095,
      outerMat,
      coreMat,
      hintRingMat,
      guideRingMat,
      glowLevel: 0,
      pressOffset: 0,
      pressVel: 0,
      offColor,
      onColor,
      offEmissive,
      onEmissive,
      coreOffColor,
      coreOnColor,
      outerEmissivePeak: 0.88,
      coreEmissivePeak: 1.55,
    });
  }

  return {
    style: 'handheld',
    root,
    buttons,
    auxButtons,
    hitTargets,
    displayMaterial,
    displayCenterY: deckY,
    dispose: () => tracker.disposeAll(),
  };
}

function buildArtisanCasing(displayTexture: THREE.Texture): HardwareRig {
  const tracker = new DisposalTracker();
  const bundle = getTextureBundle();
  const root = new THREE.Group();
  const buttons: ButtonRig[] = [];
  const auxButtons: AuxButtonRig[] = [];
  const hitTargets: THREE.Object3D[] = [];

  addContactShadow(root, tracker, 7.8, 9.9);

  // 4 subtle matte rubber isolation feet
  const footGeo = tracker.geo(new THREE.CylinderGeometry(0.28, 0.3, 0.08, 20));
  const footMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0e1014, roughness: 0.92 }));
  for (const fx of [-2.45, 2.45]) {
    for (const fz of [-3.55, 3.55]) {
      const foot = new THREE.Mesh(footGeo, footMat);
      foot.position.set(fx, 0.04, fz);
      foot.castShadow = true;
      root.add(foot);
    }
  }

  // Solid dark American walnut outer plinth
  const walnutMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      map: bundle.walnutMap,
      bumpMap: bundle.walnutBump,
      bumpScale: 0.018,
      roughnessMap: bundle.walnutRoughness,
      roughness: 0.85,
      metalness: 0.03,
    }),
  );
  const plinthGeo = tracker.geo(new RoundedBoxGeometry(6.24, 0.62, 8.5, 4, 0.14));
  const plinth = new THREE.Mesh(plinthGeo, walnutMat);
  plinth.position.set(0, 0.37, 0);
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  root.add(plinth);

  // Dark recessed shadow reveal collar separating walnut wood & aluminum plate
  const revealGeo = tracker.geo(new RoundedBoxGeometry(5.68, 0.08, 7.94, 3, 0.08));
  const revealMat = tracker.mat(new THREE.MeshStandardMaterial({ color: 0x0d1015, roughness: 0.7 }));
  const reveal = new THREE.Mesh(revealGeo, revealMat);
  reveal.position.set(0, 0.69, 0);
  root.add(reveal);

  // Inlaid brushed dark-titanium aluminum top deck plate
  const deckY = 0.84;
  const aluminumMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      map: bundle.brushedMetalMap,
      bumpMap: bundle.brushedMetalBump,
      bumpScale: 0.008,
      roughnessMap: bundle.brushedMetalRoughness,
      roughness: 0.62,
      metalness: 0.84,
    }),
  );
  const deckGeo = tracker.geo(new RoundedBoxGeometry(5.58, 0.16, 7.84, 3, 0.06));
  const deck = new THREE.Mesh(deckGeo, aluminumMat);
  deck.position.set(0, deckY - 0.08, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  root.add(deck);

  // Ultra-clean flush smoked-glass OLED display strip
  const displayMaterial = buildDisplayModule(
    root,
    tracker,
    displayTexture,
    deckY,
    -3.05,
    4.56,
    1.12,
    0x161c24,
    0xbceeff,
    0.72,
    0.26,
  );

  // Subtle etched logo line
  const brandTex = tracker.tex(
    createBrandPlateTexture('LIGHTS OUT', 'EDITION 100', 'artisan'),
  );
  const brandGeo = tracker.geo(new THREE.PlaneGeometry(4.2, 0.42));
  brandGeo.rotateX(-Math.PI / 2);
  const brandMat = tracker.mat(new THREE.MeshBasicMaterial({ map: brandTex, transparent: true }));
  const brand = new THREE.Mesh(brandGeo, brandMat);
  brand.position.set(0, deckY + 0.004, 3.68);
  root.add(brand);

  // 5 machined cylindrical anodized aluminum auxiliary buttons with chamfered bright collars
  const collarGeo = tracker.geo(new THREE.CylinderGeometry(0.32, 0.34, 0.04, 28));
  const collarMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x627082, metalness: 0.92, roughness: 0.24 }),
  );
  const auxCapGeo = tracker.geo(new THREE.CylinderGeometry(0.27, 0.27, 0.11, 28));
  const auxCapMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x222934, metalness: 0.72, roughness: 0.34 }),
  );
  for (const item of AUX_ITEMS) {
    const collar = new THREE.Mesh(collarGeo, collarMat);
    collar.position.set(item.x, deckY + 0.015, -1.96);
    collar.receiveShadow = true;
    root.add(collar);

    const auxRoot = new THREE.Group();
    auxRoot.position.set(item.x, 0, -1.96);
    auxRoot.userData.auxAction = item.action;

    const capGroup = new THREE.Group();
    const baseY = deckY + 0.075;
    capGroup.position.y = baseY;

    const cap = new THREE.Mesh(auxCapGeo, auxCapMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    capGroup.add(cap);

    const labelTex = tracker.tex(
      createSilkscreenTexture(item.label, {
        width: 128,
        height: 128,
        bg: 'transparent',
        fg: '#c4e8ff',
        fontSize: item.label.length === 1 ? 46 : 36,
      }),
    );
    const lblGeo = tracker.geo(new THREE.PlaneGeometry(0.42, 0.42));
    lblGeo.rotateX(-Math.PI / 2);
    const lblMat = tracker.mat(new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
    const lbl = new THREE.Mesh(lblGeo, lblMat);
    lbl.position.y = 0.058;
    capGroup.add(lbl);

    auxRoot.add(capGroup);
    root.add(auxRoot);
    hitTargets.push(auxRoot);
    auxButtons.push({
      action: item.action,
      capGroup,
      baseY,
      maxPressDepth: 0.05,
      pressOffset: 0,
      pressVel: 0,
    });
  }

  // 25 precision-chamfered frosted crystal / acrylic prism blocks in milled aluminum wells
  const wellGeo = tracker.geo(new RoundedBoxGeometry(0.95, 0.04, 0.95, 2, 0.08));
  const wellMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x0f141b, metalness: 0.5, roughness: 0.55 }),
  );
  const prismGeo = tracker.geo(new RoundedBoxGeometry(0.86, 0.28, 0.86, 3, 0.065));
  const innerPlateGeo = tracker.geo(new RoundedBoxGeometry(0.64, 0.06, 0.64, 2, 0.04));
  const hintGeo = tracker.geo(createFrameGeometry(1.01, 0.84, 0.095));
  const guideGeo = tracker.geo(createFrameGeometry(0.95, 0.89, 0.08));

  for (let i = 0; i < 25; i++) {
    const pos = cellPosition(i);
    const well = new THREE.Mesh(wellGeo, wellMat);
    well.position.set(pos.x, deckY + 0.01, pos.z);
    well.receiveShadow = true;
    root.add(well);

    const btnRoot = new THREE.Group();
    btnRoot.position.set(pos.x, 0, pos.z);
    btnRoot.userData.buttonIndex = i;

    const capGroup = new THREE.Group();
    const baseY = deckY + 0.14;
    capGroup.position.y = baseY;

    const offColor = new THREE.Color(0x283546);
    const onColor = new THREE.Color(0x2ad2ff);
    const offEmissive = new THREE.Color(0x000000);
    const onEmissive = new THREE.Color(0x008ee0);
    const coreOffColor = new THREE.Color(0x162230);
    const coreOnColor = new THREE.Color(0xe6fcff);

    const outerMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: offColor.clone(),
        roughness: 0.14,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
        reflectivity: 0.9,
        emissive: offEmissive.clone(),
        emissiveIntensity: 0,
      }),
    );
    const prism = new THREE.Mesh(prismGeo, outerMat);
    prism.castShadow = true;
    prism.receiveShadow = true;
    capGroup.add(prism);

    const coreMat = tracker.mat(
      new THREE.MeshStandardMaterial({
        color: coreOffColor.clone(),
        map: bundle.ledHotspotMap,
        emissive: new THREE.Color(0x1ad6ff),
        emissiveMap: bundle.ledHotspotMap,
        emissiveIntensity: 0,
        roughness: 0.18,
      }),
    );
    const innerPlate = new THREE.Mesh(innerPlateGeo, coreMat);
    innerPlate.position.y = 0.115;
    capGroup.add(innerPlate);

    const hintRingMat = tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xffb703,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const hintRing = new THREE.Mesh(hintGeo, hintRingMat);
    hintRing.position.set(pos.x, baseY + 0.152, pos.z);
    hintRing.renderOrder = 2;
    root.add(hintRing);

    const guideRingMat = tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xa4ecff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const guideRing = new THREE.Mesh(guideGeo, guideRingMat);
    guideRing.position.set(pos.x, deckY + 0.038, pos.z);
    root.add(guideRing);

    btnRoot.add(capGroup);
    root.add(btnRoot);
    hitTargets.push(btnRoot);

    buttons.push({
      index: i,
      root: btnRoot,
      capGroup,
      baseY,
      maxPressDepth: 0.08,
      outerMat,
      coreMat,
      hintRingMat,
      guideRingMat,
      glowLevel: 0,
      pressOffset: 0,
      pressVel: 0,
      offColor,
      onColor,
      offEmissive,
      onEmissive,
      coreOffColor,
      coreOnColor,
      outerEmissivePeak: 0.8,
      coreEmissivePeak: 1.55,
    });
  }

  return {
    style: 'artisan',
    root,
    buttons,
    auxButtons,
    hitTargets,
    displayMaterial,
    displayCenterY: deckY,
    dispose: () => tracker.disposeAll(),
  };
}

function buildMechanicalCasing(displayTexture: THREE.Texture): HardwareRig {
  const tracker = new DisposalTracker();
  const bundle = getTextureBundle();
  const root = new THREE.Group();
  const buttons: ButtonRig[] = [];
  const auxButtons: AuxButtonRig[] = [];
  const hitTargets: THREE.Object3D[] = [];

  addContactShadow(root, tracker, 8.1, 10.0);

  // Heavy powder-coated dark steel chassis
  const steelMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      map: bundle.steelMap,
      bumpMap: bundle.steelBump,
      bumpScale: 0.015,
      roughnessMap: bundle.steelRoughness,
      roughness: 0.85,
      metalness: 0.62,
    }),
  );
  const railMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x4b5563,
      metalness: 0.88,
      roughness: 0.34,
    }),
  );
  const screwMat = tracker.mat(
    new THREE.MeshStandardMaterial({
      color: 0x8d99a8,
      metalness: 0.94,
      roughness: 0.25,
    }),
  );
  const socketMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x10141a, roughness: 0.85, metalness: 0.3 }),
  );

  // Main rugged instrument enclosure
  const deckY = 0.88;
  const chassisGeo = tracker.geo(new RoundedBoxGeometry(6.16, 0.82, 8.46, 3, 0.09));
  const chassis = new THREE.Mesh(chassisGeo, steelMat);
  chassis.position.set(0, 0.47, 0);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  root.add(chassis);

  // Protective machined aluminum bumper rails along both sides
  const sideRailGeo = tracker.geo(new RoundedBoxGeometry(0.26, 0.64, 8.58, 3, 0.06));
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(sideRailGeo, railMat);
    rail.position.set(side * 3.12, 0.48, 0);
    rail.castShadow = true;
    rail.receiveShadow = true;
    root.add(rail);
  }

  // Lower rubber base skirt
  const skirtGeo = tracker.geo(new RoundedBoxGeometry(6.02, 0.1, 8.28, 2, 0.04));
  const skirt = new THREE.Mesh(skirtGeo, socketMat);
  skirt.position.set(0, 0.05, 0);
  root.add(skirt);

  // 4 corner metallic hex-socket cap screws
  const screwHeadGeo = tracker.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 20));
  const hexRecessGeo = tracker.geo(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 6));
  for (const sx of [-2.68, 2.68]) {
    for (const sz of [-3.82, 3.82]) {
      const head = new THREE.Mesh(screwHeadGeo, screwMat);
      head.position.set(sx, deckY + 0.025, sz);
      head.castShadow = true;
      root.add(head);

      const recess = new THREE.Mesh(hexRecessGeo, socketMat);
      recess.position.set(sx, deckY + 0.045, sz);
      root.add(recess);
    }
  }

  // Recessed angled steel instrument hood over VFD screen
  const hoodGeo = tracker.geo(new RoundedBoxGeometry(4.92, 0.18, 0.18, 2, 0.04));
  const hood = new THREE.Mesh(hoodGeo, railMat);
  hood.position.set(0, deckY + 0.1, -3.86);
  hood.castShadow = true;
  root.add(hood);

  // Industrial tech-blue VFD digital display
  const displayMaterial = buildDisplayModule(
    root,
    tracker,
    displayTexture,
    deckY,
    -3.1,
    4.46,
    1.18,
    0x161b22,
    0x7edaff,
    0.65,
    0.35,
  );

  // Brushed riveted nameplate along bottom bezel
  const plateTex = tracker.tex(
    createBrandPlateTexture('LO-100 // MK-III', 'TECH-BLUE', 'mechanical'),
  );
  const plateGeo = tracker.geo(new THREE.PlaneGeometry(4.2, 0.5));
  plateGeo.rotateX(-Math.PI / 2);
  const plateMat = tracker.mat(new THREE.MeshBasicMaterial({ map: plateTex }));
  const plate = new THREE.Mesh(plateGeo, plateMat);
  plate.position.set(0, deckY + 0.008, 3.8);
  root.add(plate);

  // Recessed switch bed framing the 25 mechanical switches
  const switchBedGeo = tracker.geo(new RoundedBoxGeometry(5.32, 0.08, 5.32, 2, 0.06));
  const switchBedMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x0e1218, roughness: 0.82, metalness: 0.3 }),
  );
  const switchBed = new THREE.Mesh(switchBedGeo, switchBedMat);
  switchBed.position.set(0, deckY - 0.015, GRID_CENTER_Z);
  switchBed.receiveShadow = true;
  root.add(switchBed);

  // 5 chunky square industrial mechanical push-switches
  const auxHousingGeo = tracker.geo(new RoundedBoxGeometry(0.84, 0.08, 0.48, 2, 0.04));
  const auxCapGeo = tracker.geo(new RoundedBoxGeometry(0.74, 0.2, 0.38, 2, 0.05));
  const auxCapMat = tracker.mat(
    new THREE.MeshStandardMaterial({ color: 0x2a323e, roughness: 0.55, metalness: 0.2 }),
  );
  for (const item of AUX_ITEMS) {
    const housing = new THREE.Mesh(auxHousingGeo, switchBedMat);
    housing.position.set(item.x, deckY + 0.015, -1.96);
    root.add(housing);

    const auxRoot = new THREE.Group();
    auxRoot.position.set(item.x, 0, -1.96);
    auxRoot.userData.auxAction = item.action;

    const capGroup = new THREE.Group();
    const baseY = deckY + 0.11;
    capGroup.position.y = baseY;

    const cap = new THREE.Mesh(auxCapGeo, auxCapMat);
    cap.castShadow = true;
    cap.receiveShadow = true;
    capGroup.add(cap);

    const labelTex = tracker.tex(
      createSilkscreenTexture(item.label, {
        width: 192,
        height: 96,
        bg: 'transparent',
        fg: '#c8ecff',
        fontSize: item.label.length === 1 ? 44 : 34,
      }),
    );
    const lblGeo = tracker.geo(new THREE.PlaneGeometry(0.62, 0.3));
    lblGeo.rotateX(-Math.PI / 2);
    const lblMat = tracker.mat(new THREE.MeshBasicMaterial({ map: labelTex, transparent: true }));
    const lbl = new THREE.Mesh(lblGeo, lblMat);
    lbl.position.y = 0.103;
    capGroup.add(lbl);

    auxRoot.add(capGroup);
    root.add(auxRoot);
    hitTargets.push(auxRoot);
    auxButtons.push({
      action: item.action,
      capGroup,
      baseY,
      maxPressDepth: 0.085,
      pressOffset: 0,
      pressVel: 0,
    });
  }

  // 25 sculpted mechanical keycaps: frosted polycarbonate LED collar + matte PBT cap + inset LED bar lens
  const collarGeo = tracker.geo(new RoundedBoxGeometry(0.9, 0.14, 0.9, 3, 0.07));
  const keycapGeo = tracker.geo(new RoundedBoxGeometry(0.79, 0.25, 0.79, 3, 0.08));
  const lensGeo = tracker.geo(new RoundedBoxGeometry(0.56, 0.036, 0.2, 2, 0.025));
  const hintGeo = tracker.geo(createFrameGeometry(1.01, 0.83, 0.095));
  const guideGeo = tracker.geo(createFrameGeometry(0.96, 0.89, 0.085));

  for (let i = 0; i < 25; i++) {
    const pos = cellPosition(i);
    const btnRoot = new THREE.Group();
    btnRoot.position.set(pos.x, 0, pos.z);
    btnRoot.userData.buttonIndex = i;

    const capGroup = new THREE.Group();
    const baseY = deckY + 0.18;
    capGroup.position.y = baseY;

    const offColor = new THREE.Color(0x232a35);
    const onColor = new THREE.Color(0x14c6ff);
    const offEmissive = new THREE.Color(0x000000);
    const onEmissive = new THREE.Color(0x00a2ff);
    const coreOffColor = new THREE.Color(0x14202f);
    const coreOnColor = new THREE.Color(0xe3fbff);

    // Translucent polycarbonate under-glow diffuser collar around the switch base
    const outerMat = tracker.mat(
      new THREE.MeshPhysicalMaterial({
        color: offColor.clone(),
        roughness: 0.36,
        metalness: 0.05,
        clearcoat: 0.4,
        clearcoatRoughness: 0.25,
        emissive: offEmissive.clone(),
        emissiveIntensity: 0,
      }),
    );
    const collar = new THREE.Mesh(collarGeo, outerMat);
    collar.position.y = -0.06;
    collar.castShadow = true;
    collar.receiveShadow = true;
    capGroup.add(collar);

    // Sculpted dark matte PBT keycap top body
    const pbtMat = tracker.mat(
      new THREE.MeshStandardMaterial({
        color: 0x262c36,
        bumpMap: bundle.absPlasticBump,
        bumpScale: 0.009,
        roughness: 0.72,
        metalness: 0.08,
      }),
    );
    const keycap = new THREE.Mesh(keycapGeo, pbtMat);
    keycap.position.y = 0.03;
    keycap.scale.set(0.95, 1, 0.95);
    keycap.castShadow = true;
    keycap.receiveShadow = true;
    capGroup.add(keycap);

    // Inset glowing Tech Blue lens bar on the keycap face
    const coreMat = tracker.mat(
      new THREE.MeshStandardMaterial({
        color: coreOffColor.clone(),
        map: bundle.ledBarHotspotMap,
        emissive: new THREE.Color(0x19d4ff),
        emissiveMap: bundle.ledBarHotspotMap,
        emissiveIntensity: 0,
        roughness: 0.16,
      }),
    );
    const lens = new THREE.Mesh(lensGeo, coreMat);
    lens.position.set(0, 0.145, 0.08);
    capGroup.add(lens);

    const hintRingMat = tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0xffb703,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    const hintRing = new THREE.Mesh(hintGeo, hintRingMat);
    hintRing.position.set(pos.x, baseY + 0.165, pos.z);
    hintRing.renderOrder = 2;
    root.add(hintRing);

    const guideRingMat = tracker.mat(
      new THREE.MeshBasicMaterial({
        color: 0x8de6ff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const guideRing = new THREE.Mesh(guideGeo, guideRingMat);
    guideRing.position.set(pos.x, deckY + 0.038, pos.z);
    root.add(guideRing);

    btnRoot.add(capGroup);
    root.add(btnRoot);
    hitTargets.push(btnRoot);

    buttons.push({
      index: i,
      root: btnRoot,
      capGroup,
      baseY,
      maxPressDepth: 0.115,
      outerMat,
      coreMat,
      hintRingMat,
      guideRingMat,
      glowLevel: 0,
      pressOffset: 0,
      pressVel: 0,
      offColor,
      onColor,
      offEmissive,
      onEmissive,
      coreOffColor,
      coreOnColor,
      outerEmissivePeak: 0.92,
      coreEmissivePeak: 1.6,
    });
  }

  return {
    style: 'mechanical',
    root,
    buttons,
    auxButtons,
    hitTargets,
    displayMaterial,
    displayCenterY: deckY,
    dispose: () => tracker.disposeAll(),
  };
}

export function buildHardwareCasing(
  style: CasingStyle,
  displayTexture: THREE.Texture,
): HardwareRig {
  switch (style) {
    case 'artisan':
      return buildArtisanCasing(displayTexture);
    case 'mechanical':
      return buildMechanicalCasing(displayTexture);
    case 'handheld':
    default:
      return buildHandheldCasing(displayTexture);
  }
}
