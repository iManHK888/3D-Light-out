import type { PlatformEdition } from '../game/storage';

export interface PlatformProfile {
  edition: PlatformEdition;
  dprCap: number;
  shadowMapSize: number;
  enableBloom: boolean;
  bloomScale: number;
  bloomStrength: number;
  bloomRadius: number;
  tapDragThresholdPx: number;
  cameraFov: number;
  defaultPolarOffset: { y: number; z: number; x: number; targetZ: number };
  minDistance: number;
  maxDistance: number;
  keyboardShortcuts: boolean;
  haptics: boolean;
}

export const DESKTOP_PROFILE: PlatformProfile = {
  edition: 'desktop',
  dprCap: 2.0,
  shadowMapSize: 1024,
  enableBloom: true,
  bloomScale: 0.5,
  bloomStrength: 0.34,
  bloomRadius: 0.42,
  tapDragThresholdPx: 8,
  cameraFov: 36,
  defaultPolarOffset: { x: 0.0, y: 9.8, z: 6.1, targetZ: 0.05 },
  minDistance: 6.2,
  maxDistance: 17.5,
  keyboardShortcuts: true,
  haptics: false,
};

export const MOBILE_PROFILE: PlatformProfile = {
  edition: 'mobile',
  dprCap: 1.75,
  shadowMapSize: 512,
  enableBloom: true,
  bloomScale: 0.35,
  bloomStrength: 0.24,
  bloomRadius: 0.34,
  tapDragThresholdPx: 14,
  cameraFov: 40,
  defaultPolarOffset: { x: 0.0, y: 11.4, z: 5.8, targetZ: 0.35 },
  minDistance: 6.4,
  maxDistance: 21.0,
  keyboardShortcuts: false,
  haptics: true,
};

export function getPlatformProfile(edition: PlatformEdition): PlatformProfile {
  return edition === 'mobile' ? MOBILE_PROFILE : DESKTOP_PROFILE;
}

export function detectInitialPlatform(): PlatformEdition {
  if (typeof window === 'undefined') return 'desktop';

  const params = new URLSearchParams(window.location.search);
  const queryMode = params.get('mode');
  if (queryMode === 'mobile' || queryMode === 'desktop') {
    return queryMode;
  }

  const htmlAttr = document.documentElement.dataset.platform;
  if (htmlAttr === 'mobile' || htmlAttr === 'desktop') {
    return htmlAttr;
  }

  const coarsePointer =
    typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  const narrowViewport = window.innerWidth < 820;
  const mobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);

  if (narrowViewport || (coarsePointer && mobileUA)) {
    return 'mobile';
  }
  return 'desktop';
}
