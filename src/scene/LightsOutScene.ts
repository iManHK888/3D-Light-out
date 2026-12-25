import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import type { PlatformProfile } from '../app/platformProfile';
import { getNeighborIndices } from '../game/solver';
import type { CasingStyle } from '../game/storage';
import {
  buildHardwareCasing,
  cellPosition,
  type AuxAction,
  type HardwareRig,
} from './Casings';
import { DisplayScreen, type DisplayState } from './DisplayScreen';
import { getTextureBundle } from './ProceduralTextures';

export interface SceneCallbacks {
  onCellPress: (index: number) => void;
  onAuxPress: (action: AuxAction) => void;
  onFirstInteract?: () => void;
}

interface PointerTrack {
  startX: number;
  startY: number;
  maxTravel: number;
  downTime: number;
}

export class LightsOutScene {
  private readonly container: HTMLElement;
  private readonly profile: PlatformProfile;
  private readonly callbacks: SceneCallbacks;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly composer: EffectComposer | null;
  private readonly bloomPass: UnrealBloomPass | null;
  private readonly displayScreen: DisplayScreen;

  private readonly techLight: THREE.PointLight;
  private readonly techLightTargetPos = new THREE.Vector3(0, 1.85, 0.9);
  private targetTechIntensity = 0;

  private rig: HardwareRig;
  private boardMask = 0;
  private litCount = 0;
  private hintIndex: number | null = null;
  private hoveredIndex: number | null = null;
  private crossGuide = false;

  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private disposed = false;

  // Victory chase wave state
  private victoryActive = false;
  private victoryElapsed = 0;
  private readonly victoryDuration = 1.15;

  // Camera smooth reset tween
  private camTweenActive = false;
  private camTweenT = 0;
  private readonly camTweenDuration = 0.55;
  private readonly camStartPos = new THREE.Vector3();
  private readonly camStartTarget = new THREE.Vector3();
  private readonly camEndPos = new THREE.Vector3();
  private readonly camEndTarget = new THREE.Vector3();

  // Pointer & raycast tracking for reliable click vs orbit disambiguation
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndc = new THREE.Vector2();
  private readonly pointers = new Map<number, PointerTrack>();
  private multiTouchOccurred = false;
  private interactedOnce = false;

  private readonly tempColor = new THREE.Color();
  private readonly resizeObserver: ResizeObserver;

  constructor(
    container: HTMLElement,
    profile: PlatformProfile,
    initialCasing: CasingStyle,
    callbacks: SceneCallbacks,
  ) {
    this.container = container;
    this.profile = profile;
    this.callbacks = callbacks;

    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.dprCap));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f141c);
    this.scene.fog = new THREE.Fog(0x0f141c, 22, 46);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.52;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(profile.cameraFov, width / height, 0.1, 100);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.enablePan = false;
    this.controls.minPolarAngle = 0.08;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.14;
    this.controls.minDistance = profile.minDistance;
    this.controls.maxDistance = profile.maxDistance;
    this.controls.rotateSpeed = profile.edition === 'mobile' ? 0.65 : 0.72;
    this.controls.zoomSpeed = profile.edition === 'mobile' ? 0.9 : 0.85;
    this.controls.addEventListener('start', () => {
      this.camTweenActive = false;
      this.markFirstInteract();
    });

    this.setupStudioEnvironment();

    // Dynamic Tech Blue spill light that tracks the centroid of lit buttons
    this.techLight = new THREE.PointLight(0x16c8ff, 0, 10.5, 1.8);
    this.techLight.position.copy(this.techLightTargetPos);
    this.scene.add(this.techLight);

    // Physical built-in hardware LCD / OLED / VFD texture
    this.displayScreen = new DisplayScreen();
    this.rig = buildHardwareCasing(initialCasing, this.displayScreen.texture);
    this.scene.add(this.rig.root);

    // Post-processing composer with restrained selective bloom for Tech Blue LEDs
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    if (profile.enableBloom) {
      try {
        composer = new EffectComposer(this.renderer);
        const renderPass = new RenderPass(this.scene, this.camera);
        composer.addPass(renderPass);

        bloomPass = new UnrealBloomPass(
          new THREE.Vector2(
            Math.max(1, Math.floor(width * profile.bloomScale)),
            Math.max(1, Math.floor(height * profile.bloomScale)),
          ),
          profile.bloomStrength,
          profile.bloomRadius,
          0.95,
        );
        composer.addPass(bloomPass);

        const outputPass = new OutputPass();
        composer.addPass(outputPass);
      } catch {
        composer = null;
        bloomPass = null;
      }
    }
    this.composer = composer;
    this.bloomPass = bloomPass;

    // Position camera accurately for current desktop/mobile aspect ratio
    const defaultCam = this.computeDefaultCameraPose(width, height);
    this.camera.position.copy(defaultCam.position);
    this.controls.target.copy(defaultCam.target);
    this.controls.update();

    this.bindEvents();

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.tick(this.lastTime);
  }

  private setupStudioEnvironment(): void {
    const bundle = getTextureBundle();

    // Matte dark studio slate tabletop (no grid lines)
    const deskGeo = new THREE.CircleGeometry(28, 64);
    deskGeo.rotateX(-Math.PI / 2);
    const deskMat = new THREE.MeshStandardMaterial({
      color: 0x151a22,
      roughnessMap: bundle.deskRoughness,
      bumpMap: bundle.deskBump,
      bumpScale: 0.008,
      roughness: 0.88,
      metalness: 0.1,
    });
    const desk = new THREE.Mesh(deskGeo, deskMat);
    desk.receiveShadow = true;
    this.scene.add(desk);

    // Subtle soft studio hemisphere light
    const hemi = new THREE.HemisphereLight(0xd4e6f8, 0x11161f, 0.55);
    this.scene.add(hemi);

    // Key warm-neutral studio softbox directional light
    const keyLight = new THREE.DirectionalLight(0xf6f9ff, 1.95);
    keyLight.position.set(5.5, 11.5, 6.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(this.profile.shadowMapSize, this.profile.shadowMapSize);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 28;
    const d = 6.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d + 1.5;
    keyLight.shadow.camera.bottom = -d - 1.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    this.scene.add(keyLight);

    // Crisp cool rim backlight separating the dark chassis silhouettes from the backdrop
    const rimLight = new THREE.DirectionalLight(0x88ccff, 0.9);
    rimLight.position.set(-6.5, 6.2, -7.8);
    this.scene.add(rimLight);

    // Gentle side fill light to preserve matte material texture in shadows
    const fillLight = new THREE.DirectionalLight(0xc8dcf0, 0.48);
    fillLight.position.set(-7.2, 4.5, 4.2);
    this.scene.add(fillLight);
  }

  private computeDefaultCameraPose(
    width: number,
    height: number,
  ): { position: THREE.Vector3; target: THREE.Vector3 } {
    const aspect = width / Math.max(1, height);
    const target = new THREE.Vector3(0, 0.52, this.profile.defaultPolarOffset.targetZ);
    const baseOffset = new THREE.Vector3(
      this.profile.defaultPolarOffset.x,
      this.profile.defaultPolarOffset.y,
      this.profile.defaultPolarOffset.z,
    );

    // Calculate distance scaling so the ~6.5 x 8.8 unit hardware body frames beautifully on any aspect
    const vFovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const hFovRad = 2 * Math.atan(Math.tan(vFovRad / 2) * aspect);

    const fillWidthFactor = this.profile.edition === 'mobile' ? 0.88 : 0.74;
    const fillHeightFactor = this.profile.edition === 'mobile' ? 0.76 : 0.78;

    const neededDistW = (6.6 / 2) / (Math.tan(hFovRad / 2) * fillWidthFactor);
    const neededDistH = (8.9 / 2) / (Math.tan(vFovRad / 2) * fillHeightFactor);
    const baseLength = baseOffset.length();
    const targetDist = Math.max(baseLength, neededDistW, neededDistH);

    // Keep within safe zoom bounds while adapting to narrow portrait phones
    this.controls.maxDistance = Math.max(this.profile.maxDistance, targetDist * 1.45);
    const finalOffset = baseOffset.normalize().multiplyScalar(targetDist);

    return {
      position: target.clone().add(finalOffset),
      target,
    };
  }

  setCasing(style: CasingStyle): void {
    if (this.rig.style === style) return;
    this.scene.remove(this.rig.root);
    this.rig.dispose();

    this.rig = buildHardwareCasing(style, this.displayScreen.texture);
    this.scene.add(this.rig.root);
    this.hoveredIndex = null;

    // Immediately snap current board illumination onto the new casing so swap feels seamless
    for (let i = 0; i < 25; i++) {
      const lit = ((this.boardMask >>> i) & 1) === 1;
      this.rig.buttons[i].glowLevel = lit ? 1 : 0;
    }
    this.updateTechLightTarget();
  }

  setBoardMask(mask: number): void {
    this.boardMask = mask >>> 0;
    this.updateTechLightTarget();
  }

  setHintIndex(index: number | null): void {
    this.hintIndex = index;
  }

  setCrossGuide(enabled: boolean): void {
    this.crossGuide = enabled;
  }

  setOrbitEnabled(enabled: boolean): void {
    this.controls.enabled = enabled;
    if (!enabled) {
      this.pointers.clear();
      this.hoveredIndex = null;
      this.renderer.domElement.style.cursor = 'default';
    }
  }

  updateDisplay(state: DisplayState): void {
    this.displayScreen.update(state);
  }

  pulseButtonPress(index: number): void {
    const btn = this.rig.buttons[index];
    if (!btn) return;
    btn.pressOffset = btn.maxPressDepth;
    btn.pressVel = 0;
  }

  pulseAuxPress(action: AuxAction): void {
    const aux = this.rig.auxButtons.find((a) => a.action === action);
    if (!aux) return;
    aux.pressOffset = aux.maxPressDepth;
    aux.pressVel = 0;
  }

  playVictoryChase(): void {
    this.victoryActive = true;
    this.victoryElapsed = 0;
  }

  resetView(): void {
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const pose = this.computeDefaultCameraPose(width, height);
    this.camStartPos.copy(this.camera.position);
    this.camStartTarget.copy(this.controls.target);
    this.camEndPos.copy(pose.position);
    this.camEndTarget.copy(pose.target);
    this.camTweenT = 0;
    this.camTweenActive = true;
  }

  private updateTechLightTarget(): void {
    let sumX = 0;
    let sumZ = 0;
    let count = 0;
    for (let i = 0; i < 25; i++) {
      if ((this.boardMask >>> i) & 1) {
        const p = cellPosition(i);
        sumX += p.x;
        sumZ += p.z;
        count++;
      }
    }
    this.litCount = count;
    if (count > 0) {
      this.techLightTargetPos.set(sumX / count, 2.05, sumZ / count);
      this.targetTechIntensity = Math.min(4.8, 1.1 + count * 0.16);
    } else {
      this.targetTechIntensity = 0;
    }
  }

  private markFirstInteract(): void {
    if (!this.interactedOnce) {
      this.interactedOnce = true;
      this.callbacks.onFirstInteract?.();
    }
  }

  private pickTarget(clientX: number, clientY: number):
    | { kind: 'button'; index: number }
    | { kind: 'aux'; action: AuxAction }
    | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.rig.hitTargets, true);
    for (const hit of hits) {
      let node: THREE.Object3D | null = hit.object;
      while (node) {
        if (typeof node.userData.buttonIndex === 'number') {
          return { kind: 'button', index: node.userData.buttonIndex as number };
        }
        if (typeof node.userData.auxAction === 'string') {
          return { kind: 'aux', action: node.userData.auxAction as AuxAction };
        }
        node = node.parent;
      }
    }
    return null;
  }

  private lastHandledTapAt = 0;
  private lastDragAt = 0;

  private readonly onPointerDown = (e: PointerEvent): void => {
    if (!this.controls.enabled) return;
    if (e.target !== this.renderer.domElement) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    this.markFirstInteract();

    // A mouse only ever holds one primary pointer; clear stale entries if a previous pointerup was lost outside the viewport.
    if (e.pointerType === 'mouse') {
      this.pointers.clear();
      this.multiTouchOccurred = false;
    } else if (this.pointers.size >= 1) {
      this.multiTouchOccurred = true;
    } else {
      this.multiTouchOccurred = false;
    }

    this.pointers.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      maxTravel: 0,
      downTime: performance.now(),
    });
  };

  private readonly onPointerMove = (e: PointerEvent): void => {
    if (!this.controls.enabled) return;

    const tracked = this.pointers.get(e.pointerId);
    if (tracked) {
      const dx = e.clientX - tracked.startX;
      const dy = e.clientY - tracked.startY;
      const dist = Math.hypot(dx, dy);
      if (dist > tracked.maxTravel) {
        tracked.maxTravel = dist;
      }
      if (dist > this.profile.tapDragThresholdPx) {
        this.lastDragAt = performance.now();
      }
      return;
    }

    // Hover feedback for desktop mouse pointers
    if (e.pointerType === 'mouse' && this.profile.edition === 'desktop') {
      const hit = this.pickTarget(e.clientX, e.clientY);
      if (hit?.kind === 'button') {
        this.hoveredIndex = hit.index;
        this.renderer.domElement.style.cursor = 'pointer';
      } else if (hit?.kind === 'aux') {
        this.hoveredIndex = null;
        this.renderer.domElement.style.cursor = 'pointer';
      } else {
        this.hoveredIndex = null;
        this.renderer.domElement.style.cursor = 'grab';
      }
    }
  };

  private fireTapAt(clientX: number, clientY: number): void {
    this.lastHandledTapAt = performance.now();
    const hit = this.pickTarget(clientX, clientY);
    if (hit?.kind === 'button') {
      this.pulseButtonPress(hit.index);
      this.callbacks.onCellPress(hit.index);
    } else if (hit?.kind === 'aux') {
      this.pulseAuxPress(hit.action);
      this.callbacks.onAuxPress(hit.action);
    }
  }

  private readonly onPointerUp = (e: PointerEvent): void => {
    const tracked = this.pointers.get(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (!tracked || !this.controls.enabled) {
      if (this.pointers.size === 0) this.multiTouchOccurred = false;
      return;
    }

    const travelEnd = Math.hypot(e.clientX - tracked.startX, e.clientY - tracked.startY);
    const maxTravel = Math.max(tracked.maxTravel, travelEnd);
    const isTap =
      !this.multiTouchOccurred &&
      this.pointers.size === 0 &&
      maxTravel <= this.profile.tapDragThresholdPx;

    if (isTap) {
      this.fireTapAt(tracked.startX, tracked.startY);
    } else if (maxTravel > this.profile.tapDragThresholdPx) {
      this.lastDragAt = performance.now();
    }

    if (this.pointers.size === 0) {
      this.multiTouchOccurred = false;
    }
  };

  private readonly onCanvasClick = (e: MouseEvent): void => {
    if (!this.controls.enabled) return;
    if (e.button !== 0) return;
    const now = performance.now();
    if (now - this.lastHandledTapAt < 300) return;
    if (now - this.lastDragAt < 300) return;
    this.fireTapAt(e.clientX, e.clientY);
  };

  private readonly onPointerCancel = (e: PointerEvent): void => {
    this.pointers.delete(e.pointerId);
    if (this.pointers.size === 0) {
      this.multiTouchOccurred = false;
    }
  };

  private readonly onPointerLeave = (): void => {
    this.hoveredIndex = null;
  };

  private bindEvents(): void {
    const el = this.renderer.domElement;
    window.addEventListener('pointerdown', this.onPointerDown, true);
    window.addEventListener('pointermove', this.onPointerMove, true);
    window.addEventListener('pointerup', this.onPointerUp, true);
    window.addEventListener('pointercancel', this.onPointerCancel, true);
    el.addEventListener('click', this.onCanvasClick);
    el.addEventListener('pointerleave', this.onPointerLeave);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);

    if (this.composer && this.bloomPass) {
      this.composer.setSize(width, height);
      this.bloomPass.setSize(
        Math.max(1, Math.floor(width * this.profile.bloomScale)),
        Math.max(1, Math.floor(height * this.profile.bloomScale)),
      );
    }

    if (!this.interactedOnce) {
      const pose = this.computeDefaultCameraPose(width, height);
      this.camera.position.copy(pose.position);
      this.controls.target.copy(pose.target);
      this.controls.update();
    }
  }

  private readonly tick = (now: number): void => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.tick);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // Smooth camera reset tween
    if (this.camTweenActive) {
      this.camTweenT = Math.min(1, this.camTweenT + dt / this.camTweenDuration);
      const ease = 1 - Math.pow(1 - this.camTweenT, 3);
      this.camera.position.lerpVectors(this.camStartPos, this.camEndPos, ease);
      this.controls.target.lerpVectors(this.camStartTarget, this.camEndTarget, ease);
      if (this.camTweenT >= 1) {
        this.camTweenActive = false;
      }
    }

    this.controls.update();

    // Advance victory wave timer
    if (this.victoryActive) {
      this.victoryElapsed += dt;
      if (this.victoryElapsed >= this.victoryDuration) {
        this.victoryActive = false;
      }
    }

    // Cross-guide neighbor set for desktop hover
    let guideNeighbors: Set<number> | null = null;
    if (this.hoveredIndex !== null && this.crossGuide) {
      guideNeighbors = new Set(getNeighborIndices(this.hoveredIndex));
    }

    // Update all 25 tactile buttons
    let chaseGlowSum = 0;
    for (let i = 0; i < 25; i++) {
      const btn = this.rig.buttons[i];
      let targetGlow = (this.boardMask >>> i) & 1;

      if (this.victoryActive) {
        const r = Math.floor(i / 5);
        const c = i % 5;
        const distFromCenter = Math.hypot(r - 2, c - 2);
        const waveFront = (this.victoryElapsed / this.victoryDuration) * 4.4 - distFromCenter * 0.52;
        if (waveFront > 0 && waveFront < 1.35) {
          targetGlow = Math.sin((waveFront / 1.35) * Math.PI);
        } else {
          targetGlow = 0;
        }
        chaseGlowSum += targetGlow;
      }

      const lerpRate = targetGlow > btn.glowLevel ? 18 : 11;
      btn.glowLevel += (targetGlow - btn.glowLevel) * Math.min(1, dt * lerpRate);
      const g = Math.max(0, Math.min(1, btn.glowLevel));

      // Blend outer casing diffuser color & emissive
      this.tempColor.copy(btn.offColor).lerp(btn.onColor, g);
      btn.outerMat.color.copy(this.tempColor);
      this.tempColor.copy(btn.offEmissive).lerp(btn.onEmissive, g);
      btn.outerMat.emissive.copy(this.tempColor);
      btn.outerMat.emissiveIntensity = g * btn.outerEmissivePeak;

      // Blend internal LED diode hotspot core
      this.tempColor.copy(btn.coreOffColor).lerp(btn.coreOnColor, g);
      btn.coreMat.color.copy(this.tempColor);
      btn.coreMat.emissiveIntensity = g * btn.coreEmissivePeak;
      if (btn.coreMat.transparent) {
        btn.coreMat.opacity = 0.22 + g * 0.78;
      }

      // Damped spring button depression bounce
      if (btn.pressOffset > 0.0005 || Math.abs(btn.pressVel) > 0.0005) {
        const spring = -btn.pressOffset * 260;
        const damping = -btn.pressVel * 19;
        btn.pressVel += (spring + damping) * dt;
        btn.pressOffset += btn.pressVel * dt;
        if (btn.pressOffset < 0) {
          btn.pressOffset = 0;
          btn.pressVel = 0;
        }
      } else {
        btn.pressOffset = 0;
        btn.pressVel = 0;
      }
      btn.capGroup.position.y = btn.baseY - btn.pressOffset;

      // Hint amber-gold pulse ring
      if (this.hintIndex === i && !this.victoryActive) {
        const pulse = 0.72 + Math.sin(this.elapsed * 7.0) * 0.28;
        btn.hintRingMat.opacity = pulse;
      } else {
        btn.hintRingMat.opacity = 0;
      }

      // Hover & orthogonal cross-guide subtle ice-blue rim
      if (this.hoveredIndex === i) {
        btn.guideRingMat.opacity = 0.72;
      } else if (guideNeighbors?.has(i)) {
        btn.guideRingMat.opacity = 0.34;
      } else {
        btn.guideRingMat.opacity = 0;
      }
    }

    // Update auxiliary hardware buttons spring depression
    for (const aux of this.rig.auxButtons) {
      if (aux.pressOffset > 0.0005 || Math.abs(aux.pressVel) > 0.0005) {
        const spring = -aux.pressOffset * 280;
        const damping = -aux.pressVel * 20;
        aux.pressVel += (spring + damping) * dt;
        aux.pressOffset += aux.pressVel * dt;
        if (aux.pressOffset < 0) {
          aux.pressOffset = 0;
          aux.pressVel = 0;
        }
      } else {
        aux.pressOffset = 0;
        aux.pressVel = 0;
      }
      aux.capGroup.position.y = aux.baseY - aux.pressOffset;
    }

    // Smoothly track dynamic Tech Blue spill light
    const desiredIntensity = this.victoryActive
      ? Math.min(8.5, chaseGlowSum * 0.65)
      : this.targetTechIntensity;
    this.techLight.intensity += (desiredIntensity - this.techLight.intensity) * Math.min(1, dt * 8);
    this.techLight.position.lerp(this.techLightTargetPos, Math.min(1, dt * 6));

    // Scale bloom strength dynamically so dense boards (e.g. Level 100) stay rich Tech Blue without white haze
    if (this.bloomPass) {
      const targetStrength = this.victoryActive
        ? this.profile.bloomStrength
        : this.profile.bloomStrength * (1 - 0.38 * (this.litCount / 25));
      this.bloomPass.strength += (targetStrength - this.bloomPass.strength) * Math.min(1, dt * 6);
    }

    if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObserver.disconnect();

    const el = this.renderer.domElement;
    window.removeEventListener('pointerdown', this.onPointerDown, true);
    window.removeEventListener('pointermove', this.onPointerMove, true);
    window.removeEventListener('pointerup', this.onPointerUp, true);
    window.removeEventListener('pointercancel', this.onPointerCancel, true);
    el.removeEventListener('click', this.onCanvasClick);
    el.removeEventListener('pointerleave', this.onPointerLeave);

    this.controls.dispose();
    this.rig.dispose();
    this.displayScreen.dispose();
    this.envTarget.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    el.remove();
  }
}
