import { SoundEngine } from '../audio/SoundEngine';
import { GameEngine } from '../game/gameState';
import type { CasingStyle, PlatformEdition } from '../game/storage';
import { getStrings } from '../i18n/translations';
import type { AuxAction } from '../scene/Casings';
import { LightsOutScene } from '../scene/LightsOutScene';
import { MenuDrawer } from '../ui/MenuDrawer';
import { getPlatformProfile } from './platformProfile';

function vibrateLight(enabled: boolean, pattern: number | number[]): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(pattern);
  } catch {
    // Ignore unsupported vibration errors silently.
  }
}

export function bootstrapApp(edition: PlatformEdition): () => void {
  document.documentElement.dataset.platform = edition;
  document.documentElement.classList.remove('edition-desktop', 'edition-mobile');
  document.documentElement.classList.add(`edition-${edition}`);

  const profile = getPlatformProfile(edition);
  const appRoot = document.getElementById('app-root');
  const canvasHost = document.getElementById('scene-canvas');
  if (!appRoot || !canvasHost) {
    throw new Error('Missing #app-root or #scene-canvas container');
  }

  const engine = new GameEngine();
  const audio = new SoundEngine();
  const initialSnap = engine.getSnapshot();
  audio.setEnabled(initialSnap.soundEnabled);

  const syncDisplay = (scene: LightsOutScene): void => {
    const snap = engine.getSnapshot();
    const strings = getStrings(snap.language);
    scene.updateDisplay({
      levelId: snap.level.id,
      tier: strings.tiers[snap.level.tier],
      moves: snap.moves,
      par: snap.level.par,
      bestStars: snap.isWon
        ? (snap.lastStars ?? snap.currentLevelProgress?.stars ?? 0)
        : (snap.currentLevelProgress?.stars ?? 0),
      isWon: snap.isWon,
      casing: snap.casing,
      language: snap.language,
      litCount: snap.litCount,
    });
  };

  const handleAuxPress = (action: AuxAction): void => {
    audio.unlock();
    vibrateLight(profile.haptics, 10);
    switch (action) {
      case 'prev':
        audio.playAuxClick();
        menu.hideVictory();
        engine.prevLevel();
        break;
      case 'next':
        audio.playAuxClick();
        menu.hideVictory();
        engine.nextLevel();
        break;
      case 'undo':
        if (engine.undo()) {
          audio.playUndo();
        } else {
          audio.playAuxClick();
        }
        break;
      case 'hint': {
        const hint = engine.requestHint();
        if (hint !== null) audio.playHint();
        break;
      }
      case 'reset':
        audio.playAuxClick();
        menu.hideVictory();
        engine.resetLevel();
        break;
    }
  };

  const scene = new LightsOutScene(canvasHost, profile, initialSnap.casing, {
    onCellPress: (index) => {
      audio.unlock();
      if (engine.pressCell(index)) {
        vibrateLight(profile.haptics, 12);
      }
    },
    onAuxPress: handleAuxPress,
  });

  scene.setBoardMask(initialSnap.boardMask);
  scene.setCrossGuide(initialSnap.crossGuide);
  syncDisplay(scene);

  const menu = new MenuDrawer(appRoot, edition, engine, {
    onMenuOpenChange: (isOpen) => {
      scene.setOrbitEnabled(!isOpen);
    },
    onAction: (action) => {
      audio.unlock();
      if (action === 'hint') {
        const hint = engine.requestHint();
        if (hint !== null) audio.playHint();
      } else if (action === 'undo') {
        if (engine.undo()) audio.playUndo();
      } else if (action === 'reset') {
        audio.playAuxClick();
        menu.hideVictory();
        engine.resetLevel();
      } else if (action === 'resetView') {
        audio.playAuxClick();
        scene.resetView();
      }
    },
    onSelectLevel: (id) => {
      audio.playAuxClick();
      menu.hideVictory();
      engine.selectLevel(id);
    },
    onPrevLevel: () => {
      audio.playAuxClick();
      menu.hideVictory();
      engine.prevLevel();
    },
    onNextLevel: () => {
      audio.playAuxClick();
      menu.hideVictory();
      engine.nextLevel();
    },
    onSelectCasing: (style: CasingStyle) => {
      audio.playAuxClick();
      engine.setCasing(style);
    },
    onSelectLanguage: (lang) => {
      audio.playAuxClick();
      engine.setLanguage(lang);
    },
    onToggleSound: (enabled) => {
      engine.setSoundEnabled(enabled);
      audio.setEnabled(enabled);
      if (enabled) audio.playAuxClick();
    },
    onToggleCrossGuide: (enabled) => {
      audio.playAuxClick();
      engine.setCrossGuide(enabled);
    },
    onResetAllProgress: () => {
      audio.playAuxClick();
      menu.hideVictory();
      engine.resetAllProgress();
    },
    onVictoryNext: () => {
      audio.playAuxClick();
      engine.nextLevel();
    },
    onVictoryReplay: () => {
      audio.playAuxClick();
      engine.resetLevel();
    },
  });

  // Subscribe engine events to 3D scene + audio + UI
  const unsubPress = engine.on('press', ({ index, becameLit }) => {
    audio.playKeyPress(engine.getSnapshot().casing, index, becameLit);
  });

  const unsubWin = engine.on('win', (payload) => {
    audio.playVictory();
    vibrateLight(profile.haptics, [18, 40, 28, 40, 48]);
    scene.playVictoryChase();
    menu.showVictoryAfterDelay(payload, 1150);
  });

  const unsubCasing = engine.on('casing', (style) => {
    scene.setCasing(style);
    syncDisplay(scene);
  });

  const unsubChange = engine.on('change', () => {
    const snap = engine.getSnapshot();
    audio.setEnabled(snap.soundEnabled);
    scene.setBoardMask(snap.boardMask);
    scene.setHintIndex(snap.hintIndex);
    scene.setCrossGuide(snap.crossGuide);
    syncDisplay(scene);
    menu.render(snap);
  });

  // Desktop keyboard shortcuts
  const onKeyDown = (e: KeyboardEvent): void => {
    if (!profile.keyboardShortcuts) return;
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

    const key = e.key.toLowerCase();
    if (key === 'escape') {
      if (menu.getIsOpen()) menu.close();
      return;
    }
    if (key === 'm') {
      e.preventDefault();
      menu.toggle();
      return;
    }
    if (key === 'h') {
      audio.unlock();
      const hint = engine.requestHint();
      if (hint !== null) audio.playHint();
      return;
    }
    if (key === 'z') {
      e.preventDefault();
      audio.unlock();
      if (engine.undo()) audio.playUndo();
      return;
    }
    if (key === 'r' && !e.ctrlKey && !e.metaKey) {
      audio.unlock();
      audio.playAuxClick();
      scene.resetView();
      return;
    }
    if (key === '1') {
      audio.playAuxClick();
      engine.setCasing('handheld');
      return;
    }
    if (key === '2') {
      audio.playAuxClick();
      engine.setCasing('artisan');
      return;
    }
    if (key === '3') {
      audio.playAuxClick();
      engine.setCasing('mechanical');
      return;
    }
    if (key === '[') {
      audio.playAuxClick();
      menu.hideVictory();
      engine.prevLevel();
      return;
    }
    if (key === ']') {
      audio.playAuxClick();
      menu.hideVictory();
      engine.nextLevel();
    }
  };

  if (profile.keyboardShortcuts) {
    window.addEventListener('keydown', onKeyDown);
  }

  return () => {
    unsubPress();
    unsubWin();
    unsubCasing();
    unsubChange();
    window.removeEventListener('keydown', onKeyDown);
    scene.dispose();
  };
}
