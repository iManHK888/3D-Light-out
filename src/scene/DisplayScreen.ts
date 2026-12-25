import * as THREE from 'three';
import type { CasingStyle, Language } from '../game/storage';
import { getStrings } from '../i18n/translations';

export interface DisplayState {
  levelId: number;
  tier: string;
  moves: number;
  par: number;
  bestStars: number;
  isWon: boolean;
  casing: CasingStyle;
  language: Language;
  litCount: number;
}

export class DisplayScreen {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  readonly texture: THREE.CanvasTexture;

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 512;
    this.canvas.height = 144;
    this.ctx = this.canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 4;
  }

  update(state: DisplayState): void {
    const { ctx } = this;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const strings = getStrings(state.language);

    // Background styled to match the physical hardware screen technology
    if (state.casing === 'handheld') {
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#071b28');
      grad.addColorStop(1, '#04121c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Subtle classic backlit LCD pixel matrix grid
      ctx.fillStyle = 'rgba(0, 180, 255, 0.05)';
      for (let x = 0; x < w; x += 6) {
        ctx.fillRect(x, 0, 1, h);
      }
      for (let y = 0; y < h; y += 6) {
        ctx.fillRect(0, y, w, 1);
      }
    } else if (state.casing === 'artisan') {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#060a10');
      grad.addColorStop(1, '#0b121b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    } else {
      // Industrial VFD readout
      ctx.fillStyle = '#040b12';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(0, 198, 255, 0.045)';
      for (let y = 0; y < h; y += 4) {
        ctx.fillRect(0, y, w, 1);
      }
    }

    // Crisp hairline inner border
    ctx.strokeStyle =
      state.casing === 'artisan' ? 'rgba(130, 215, 255, 0.16)' : 'rgba(0, 196, 255, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(8, 8, w - 16, h - 16);

    const lvlStr = String(state.levelId).padStart(3, '0');
    const movStr = String(state.moves).padStart(2, '0');
    const parStr = String(state.par).padStart(2, '0');

    // Left block: Level readout
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = 'rgba(128, 218, 255, 0.72)';
    ctx.font = '600 17px "JetBrains Mono", "SF Mono", monospace';
    ctx.fillText(`${strings.lcd.lvl}  •  ${state.tier.toUpperCase()}`, 26, 22);

    ctx.fillStyle = state.isWon ? '#7cf7ff' : '#2ee0ff';
    ctx.font = '700 56px "JetBrains Mono", "SF Mono", monospace';
    ctx.shadowColor = 'rgba(0, 198, 255, 0.65)';
    ctx.shadowBlur = 12;
    ctx.fillText(`${lvlStr}`, 24, 52);

    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(155, 225, 255, 0.45)';
    ctx.font = '600 22px "JetBrains Mono", "SF Mono", monospace';
    ctx.fillText('/100', 132, 78);

    // Subtle vertical separator
    ctx.fillStyle = 'rgba(90, 200, 255, 0.18)';
    ctx.fillRect(216, 24, 2, h - 48);

    if (state.isWon) {
      // Celebratory CLEAR readout directly on the physical console screen
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#9cf9ff';
      ctx.font = '800 44px "JetBrains Mono", monospace';
      ctx.shadowColor = 'rgba(0, 220, 255, 0.85)';
      ctx.shadowBlur = 16;
      ctx.fillText(strings.lcd.clear, 354, 58);

      ctx.shadowBlur = 0;
      ctx.font = '700 28px system-ui, sans-serif';
      let starLine = '';
      for (let i = 0; i < 3; i++) {
        starLine += i < state.bestStars ? '★ ' : '☆ ';
      }
      ctx.fillStyle = '#ffd166';
      ctx.fillText(starLine.trim(), 354, 104);
    } else {
      // Right columns: MOV & PAR + Stars
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillStyle = 'rgba(128, 218, 255, 0.68)';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillText(strings.lcd.mov, 286, 24);
      ctx.fillText(strings.lcd.par, 396, 24);

      ctx.fillStyle = '#d9faff';
      ctx.font = '700 44px "JetBrains Mono", monospace';
      ctx.shadowColor = 'rgba(0, 198, 255, 0.55)';
      ctx.shadowBlur = 10;
      ctx.fillText(movStr, 286, 48);

      ctx.fillStyle = '#38d8ff';
      ctx.fillText(parStr, 396, 48);
      ctx.shadowBlur = 0;

      // Bottom tiny status line: lit count & earned stars
      ctx.textAlign = 'left';
      ctx.font = '600 16px "JetBrains Mono", monospace';
      ctx.fillStyle = 'rgba(120, 212, 255, 0.72)';
      ctx.fillText(`● ${String(state.litCount).padStart(2, '0')}/25`, 244, 103);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#ffd166';
      let stars = '';
      for (let i = 0; i < 3; i++) {
        stars += i < state.bestStars ? '★' : '☆';
      }
      ctx.fillText(stars, 482, 103);
    }

    this.texture.needsUpdate = true;
  }

  dispose(): void {
    this.texture.dispose();
  }
}
