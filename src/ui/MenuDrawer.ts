import type { GameEngine, GameSnapshot, WinEventPayload } from '../game/gameState';
import { LEVELS, type LevelTier } from '../game/levels';
import type { CasingStyle, Language, PlatformEdition } from '../game/storage';
import { formatText, getControlsText, getStrings } from '../i18n/translations';

export type MenuTab = 'main' | 'levels' | 'settings';

export interface MenuDrawerCallbacks {
  onMenuOpenChange: (isOpen: boolean) => void;
  onAction: (action: 'hint' | 'undo' | 'reset' | 'resetView') => void;
  onSelectLevel: (id: number) => void;
  onPrevLevel: () => void;
  onNextLevel: () => void;
  onSelectCasing: (style: CasingStyle) => void;
  onSelectLanguage: (lang: Language) => void;
  onToggleSound: (enabled: boolean) => void;
  onToggleCrossGuide: (enabled: boolean) => void;
  onResetAllProgress: () => void;
  onVictoryNext: () => void;
  onVictoryReplay: () => void;
}

const TIERS: readonly LevelTier[] = ['novice', 'apprentice', 'tactician', 'expert', 'master'];
const CASINGS: readonly CasingStyle[] = ['handheld', 'artisan', 'mechanical'];
const LANGUAGES: readonly { code: Language; label: string }[] = [
  { code: 'zh-HK', label: '繁體中文' },
  { code: 'zh-CN', label: '简体中文' },
  { code: 'en', label: 'English' },
];

function casingThumbSvg(style: CasingStyle): string {
  if (style === 'handheld') {
    return `<svg viewBox="0 0 40 48" fill="none" aria-hidden="true">
      <rect x="4" y="2" width="32" height="44" rx="7" fill="#232a35" stroke="#53657d" stroke-width="1.5"/>
      <rect x="2" y="16" width="3" height="20" rx="1.5" fill="#131820"/>
      <rect x="35" y="16" width="3" height="20" rx="1.5" fill="#131820"/>
      <rect x="8" y="6" width="24" height="8" rx="1.8" fill="#062235" stroke="#18bfff" stroke-width="0.9"/>
      <rect x="10" y="17" width="4" height="2" rx="1" fill="#465568"/>
      <rect x="18" y="17" width="4" height="2" rx="1" fill="#465568"/>
      <rect x="26" y="17" width="4" height="2" rx="1" fill="#465568"/>
      <rect x="8" y="22" width="7" height="6" rx="2" fill="#1cc8ff"/>
      <rect x="16.5" y="22" width="7" height="6" rx="2" fill="#2c3747"/>
      <rect x="25" y="22" width="7" height="6" rx="2" fill="#1cc8ff"/>
      <rect x="8" y="29.5" width="7" height="6" rx="2" fill="#2c3747"/>
      <rect x="16.5" y="29.5" width="7" height="6" rx="2" fill="#1cc8ff"/>
      <rect x="25" y="29.5" width="7" height="6" rx="2" fill="#2c3747"/>
      <rect x="8" y="37" width="7" height="6" rx="2" fill="#1cc8ff"/>
      <rect x="16.5" y="37" width="7" height="6" rx="2" fill="#2c3747"/>
      <rect x="25" y="37" width="7" height="6" rx="2" fill="#1cc8ff"/>
    </svg>`;
  }
  if (style === 'artisan') {
    return `<svg viewBox="0 0 40 48" fill="none" aria-hidden="true">
      <rect x="3" y="2" width="34" height="44" rx="4" fill="#4d3221" stroke="#7d553a" stroke-width="1.5"/>
      <rect x="6" y="5" width="28" height="38" rx="2.5" fill="#2c3440" stroke="#11161d" stroke-width="1"/>
      <rect x="9" y="8" width="22" height="6.5" rx="1" fill="#07111a" stroke="#4cd4ff" stroke-width="0.7"/>
      <circle cx="12" cy="17.5" r="1.6" fill="#63748a"/>
      <circle cx="20" cy="17.5" r="1.6" fill="#63748a"/>
      <circle cx="28" cy="17.5" r="1.6" fill="#63748a"/>
      <rect x="9" y="22" width="6.5" height="6" rx="1" fill="#32d5ff"/>
      <rect x="16.75" y="22" width="6.5" height="6" rx="1" fill="#1d2836" stroke="#3c4c60" stroke-width="0.6"/>
      <rect x="24.5" y="22" width="6.5" height="6" rx="1" fill="#32d5ff"/>
      <rect x="9" y="29" width="6.5" height="6" rx="1" fill="#1d2836" stroke="#3c4c60" stroke-width="0.6"/>
      <rect x="16.75" y="29" width="6.5" height="6" rx="1" fill="#32d5ff"/>
      <rect x="24.5" y="29" width="6.5" height="6" rx="1" fill="#32d5ff"/>
      <rect x="9" y="36" width="6.5" height="5" rx="1" fill="#1d2836" stroke="#3c4c60" stroke-width="0.6"/>
      <rect x="16.75" y="36" width="6.5" height="5" rx="1" fill="#1d2836" stroke="#3c4c60" stroke-width="0.6"/>
      <rect x="24.5" y="36" width="6.5" height="5" rx="1" fill="#32d5ff"/>
    </svg>`;
  }
  return `<svg viewBox="0 0 40 48" fill="none" aria-hidden="true">
    <rect x="2" y="3" width="3" height="42" rx="1" fill="#596473"/>
    <rect x="35" y="3" width="3" height="42" rx="1" fill="#596473"/>
    <rect x="4" y="2" width="32" height="44" rx="2" fill="#232830" stroke="#4f5b6b" stroke-width="1.2"/>
    <circle cx="7.5" cy="5.5" r="1.4" fill="#8f9bad"/>
    <circle cx="32.5" cy="5.5" r="1.4" fill="#8f9bad"/>
    <circle cx="7.5" cy="42.5" r="1.4" fill="#8f9bad"/>
    <circle cx="32.5" cy="42.5" r="1.4" fill="#8f9bad"/>
    <rect x="10" y="6" width="20" height="7" rx="0.8" fill="#04131f" stroke="#22cfff" stroke-width="0.8"/>
    <rect x="9" y="16" width="5" height="3" rx="0.5" fill="#3b4554"/>
    <rect x="17.5" y="16" width="5" height="3" rx="0.5" fill="#3b4554"/>
    <rect x="26" y="16" width="5" height="3" rx="0.5" fill="#3b4554"/>
    <rect x="8.5" y="21.5" width="7" height="6" rx="0.8" fill="#28303b" stroke="#1ac8ff" stroke-width="1"/>
    <rect x="10.2" y="24" width="3.6" height="1.4" rx="0.5" fill="#6ae8ff"/>
    <rect x="16.5" y="21.5" width="7" height="6" rx="0.8" fill="#28303b" stroke="#3c4654" stroke-width="0.7"/>
    <rect x="24.5" y="21.5" width="7" height="6" rx="0.8" fill="#28303b" stroke="#1ac8ff" stroke-width="1"/>
    <rect x="26.2" y="24" width="3.6" height="1.4" rx="0.5" fill="#6ae8ff"/>
    <rect x="8.5" y="29" width="7" height="6" rx="0.8" fill="#28303b" stroke="#3c4654" stroke-width="0.7"/>
    <rect x="16.5" y="29" width="7" height="6" rx="0.8" fill="#28303b" stroke="#1ac8ff" stroke-width="1"/>
    <rect x="18.2" y="31.5" width="3.6" height="1.4" rx="0.5" fill="#6ae8ff"/>
    <rect x="24.5" y="29" width="7" height="6" rx="0.8" fill="#28303b" stroke="#3c4654" stroke-width="0.7"/>
  </svg>`;
}

export class MenuDrawer {
  private readonly edition: PlatformEdition;
  private readonly engine: GameEngine;
  private readonly callbacks: MenuDrawerCallbacks;

  private readonly triggerBtn: HTMLButtonElement;
  private readonly backdrop: HTMLDivElement;
  private readonly panel: HTMLElement;
  private readonly victoryOverlay: HTMLDivElement;

  private isOpen = false;
  private activeTab: MenuTab = 'main';
  private activeTier: LevelTier = 'novice';
  private confirmReset = false;
  private victoryVisible = false;
  private victoryTimer: number | null = null;
  private lastWinPayload: WinEventPayload | null = null;

  constructor(
    root: HTMLElement,
    edition: PlatformEdition,
    engine: GameEngine,
    callbacks: MenuDrawerCallbacks,
  ) {
    this.edition = edition;
    this.engine = engine;
    this.callbacks = callbacks;
    this.activeTier = engine.getLevel().tier;

    this.triggerBtn = document.createElement('button');
    this.triggerBtn.id = 'btn-menu-trigger';
    this.triggerBtn.type = 'button';
    this.triggerBtn.className = 'menu-trigger';
    this.triggerBtn.setAttribute('aria-haspopup', 'dialog');
    this.triggerBtn.setAttribute('aria-expanded', 'false');
    this.triggerBtn.setAttribute('aria-controls', 'menu-panel');
    this.triggerBtn.addEventListener('click', () => this.toggle());

    this.backdrop = document.createElement('div');
    this.backdrop.id = 'menu-backdrop';
    this.backdrop.className = 'menu-backdrop';
    this.backdrop.addEventListener('click', () => this.close());

    this.panel = document.createElement('aside');
    this.panel.id = 'menu-panel';
    this.panel.className = 'menu-panel';
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-modal', 'true');
    this.panel.setAttribute('aria-hidden', 'true');

    this.victoryOverlay = document.createElement('div');
    this.victoryOverlay.id = 'victory-overlay';
    this.victoryOverlay.className = 'victory-overlay';
    this.victoryOverlay.setAttribute('aria-hidden', 'true');

    root.appendChild(this.triggerBtn);
    root.appendChild(this.backdrop);
    root.appendChild(this.panel);
    root.appendChild(this.victoryOverlay);

    this.render(this.engine.getSnapshot());
  }

  getIsOpen(): boolean {
    return this.isOpen;
  }

  open(tab?: MenuTab): void {
    if (tab) this.activeTab = tab;
    if (this.activeTab === 'levels') {
      this.activeTier = this.engine.getLevel().tier;
    }
    this.confirmReset = false;
    this.isOpen = true;
    this.syncOpenState();
    this.render(this.engine.getSnapshot());
  }

  close(): void {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.confirmReset = false;
    this.syncOpenState();
  }

  toggle(): void {
    if (this.isOpen) {
      this.close();
    } else {
      this.open();
    }
  }

  showVictoryAfterDelay(payload: WinEventPayload, delayMs = 1100): void {
    this.clearVictoryTimer();
    this.lastWinPayload = payload;
    this.victoryTimer = window.setTimeout(() => {
      this.victoryVisible = true;
      this.renderVictory(this.engine.getSnapshot());
    }, delayMs);
  }

  hideVictory(): void {
    this.clearVictoryTimer();
    this.victoryVisible = false;
    this.lastWinPayload = null;
    this.victoryOverlay.classList.remove('is-visible');
    this.victoryOverlay.setAttribute('aria-hidden', 'true');
  }

  private clearVictoryTimer(): void {
    if (this.victoryTimer !== null) {
      window.clearTimeout(this.victoryTimer);
      this.victoryTimer = null;
    }
  }

  private syncOpenState(): void {
    this.triggerBtn.setAttribute('aria-expanded', String(this.isOpen));
    this.panel.setAttribute('aria-hidden', String(!this.isOpen));
    this.backdrop.classList.toggle('is-open', this.isOpen);
    this.panel.classList.toggle('is-open', this.isOpen);
    this.callbacks.onMenuOpenChange(this.isOpen);
  }

  render(snapshot: GameSnapshot): void {
    const s = getStrings(snapshot.language);
    document.title = s.pageTitle;
    document.documentElement.lang = snapshot.language;

    this.triggerBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true">
        <line x1="4" y1="7" x2="20" y2="7"/>
        <line x1="4" y1="12" x2="20" y2="12"/>
        <line x1="4" y1="17" x2="20" y2="17"/>
      </svg>
      <span>${s.menuButton}</span>
    `;

    this.panel.setAttribute('aria-label', s.menuTitle);
    const bodyScrollTop = this.panel.querySelector('.menu-body')?.scrollTop ?? 0;

    this.panel.innerHTML = `
      <div class="sheet-grabber" aria-hidden="true"></div>
      <div class="menu-header">
        <h2 class="menu-header-title">
          <span class="menu-header-dot" aria-hidden="true"></span>
          <span>${s.menuTitle}</span>
        </h2>
        <button id="btn-menu-close" type="button" class="icon-close-btn" aria-label="${s.close}">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
            <line x1="6" y1="6" x2="18" y2="18"/>
            <line x1="18" y1="6" x2="6" y2="18"/>
          </svg>
        </button>
      </div>

      <div class="menu-tabs" role="tablist">
        <button id="tab-main" type="button" role="tab" class="menu-tab ${this.activeTab === 'main' ? 'is-active' : ''}" aria-selected="${this.activeTab === 'main'}">${s.tabs.main}</button>
        <button id="tab-levels" type="button" role="tab" class="menu-tab ${this.activeTab === 'levels' ? 'is-active' : ''}" aria-selected="${this.activeTab === 'levels'}">${s.tabs.levels}</button>
        <button id="tab-settings" type="button" role="tab" class="menu-tab ${this.activeTab === 'settings' ? 'is-active' : ''}" aria-selected="${this.activeTab === 'settings'}">${s.tabs.settings}</button>
      </div>

      <div class="menu-body">
        ${this.renderMainTab(snapshot)}
        ${this.renderLevelsTab(snapshot)}
        ${this.renderSettingsTab(snapshot)}
      </div>
    `;

    this.bindPanelEvents(snapshot);

    const newBody = this.panel.querySelector('.menu-body');
    if (newBody && bodyScrollTop > 0) {
      newBody.scrollTop = bodyScrollTop;
    }

    if (this.victoryVisible) {
      this.renderVictory(snapshot);
    }
  }

  private renderMainTab(snapshot: GameSnapshot): string {
    const s = getStrings(snapshot.language);
    const { level, moves, litCount, canUndo, casing, isWon } = snapshot;

    const casingCards = CASINGS.map((style) => {
      const selected = casing === style;
      const meta = s.casings[style];
      return `
        <button id="casing-${style}" type="button" class="casing-card ${selected ? 'is-selected' : ''}" data-casing="${style}" aria-pressed="${selected}">
          <div class="casing-thumb">${casingThumbSvg(style)}</div>
          <div class="casing-info">
            <div class="casing-name">${meta.name}</div>
            <div class="casing-desc">${meta.desc}</div>
          </div>
          <div class="casing-check" aria-hidden="true"></div>
        </button>
      `;
    }).join('');

    return `
      <div class="tab-pane" id="pane-main" ${this.activeTab !== 'main' ? 'hidden' : ''}>
        <div class="level-stepper">
          <button id="btn-prev-level" type="button" class="stepper-btn" aria-label="${s.prevLevel}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
          </button>
          <div class="stepper-info">
            <div class="stepper-level">${s.lcd.lvl} ${String(level.id).padStart(3, '0')} / 100</div>
            <div class="stepper-meta">${s.movesLabel} ${moves} · ${s.parLabel} ${level.par} · ${s.litLabel} ${litCount}/25</div>
          </div>
          <button id="btn-next-level-step" type="button" class="stepper-btn" aria-label="${s.nextLevel}">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
          </button>
        </div>

        <div class="actions-grid">
          <button id="action-hint" type="button" class="action-btn is-hint" ${isWon ? 'disabled' : ''}>
            <span class="action-btn-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6"/><path d="M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2v.3h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2Z"/></svg>
              <span>${s.actions.hint}</span>
            </span>
            <span class="shortcut-chip">H</span>
          </button>

          <button id="action-undo" type="button" class="action-btn" ${!canUndo ? 'disabled' : ''}>
            <span class="action-btn-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 14 4 9 9 4"/><path d="M20 20v-7a4 4 0 0 0-4-4H4"/></svg>
              <span>${s.actions.undo}</span>
            </span>
            <span class="shortcut-chip">Z</span>
          </button>

          <button id="action-reset" type="button" class="action-btn">
            <span class="action-btn-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>
              <span>${s.actions.reset}</span>
            </span>
          </button>

          <button id="action-reset-view" type="button" class="action-btn">
            <span class="action-btn-label">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6"/><path d="M9 21H3v-6"/><path d="M21 3l-7 7"/><path d="M3 21l7-7"/></svg>
              <span>${s.actions.resetView}</span>
            </span>
            <span class="shortcut-chip">R</span>
          </button>
        </div>

        <div>
          <div class="section-label">${s.casingTitle}</div>
          <div class="casing-list">${casingCards}</div>
        </div>
      </div>
    `;
  }

  private renderLevelsTab(snapshot: GameSnapshot): string {
    const s = getStrings(snapshot.language);
    const pills = TIERS.map((tier) => {
      const active = this.activeTier === tier;
      return `
        <button id="tier-${tier}" type="button" class="tier-pill ${active ? 'is-active' : ''}" data-tier="${tier}">
          <span class="tier-pill-name">${s.tiers[tier]}</span>
          <span class="tier-pill-range">${s.tierRanges[tier]}</span>
        </button>
      `;
    }).join('');

    const tierLevels = LEVELS.filter((lvl) => lvl.tier === this.activeTier);
    const grid = tierLevels
      .map((lvl) => {
        const prog = snapshot.completed[lvl.id];
        const isCurrent = snapshot.level.id === lvl.id;
        const starsHtml = prog
          ? `<span class="level-cell-stars">${'★'.repeat(prog.stars)}${'☆'.repeat(3 - prog.stars)}</span>`
          : `<span class="level-cell-par">P${lvl.par}</span>`;
        return `
          <button id="level-btn-${lvl.id}" type="button" class="level-cell ${isCurrent ? 'is-current' : ''} ${prog ? 'is-cleared' : ''}" data-level="${lvl.id}">
            <span class="level-cell-num">${lvl.id}</span>
            ${starsHtml}
          </button>
        `;
      })
      .join('');

    return `
      <div class="tab-pane" id="pane-levels" ${this.activeTab !== 'levels' ? 'hidden' : ''}>
        <div class="progress-bar-row">
          <span>${formatText(s.progressSummary, { cleared: snapshot.clearedCount })}</span>
          <span class="progress-stars">${formatText(s.starsSummary, { stars: snapshot.totalStars })}</span>
        </div>
        <div class="tier-pills">${pills}</div>
        <div class="level-grid">${grid}</div>
      </div>
    `;
  }

  private renderSettingsTab(snapshot: GameSnapshot): string {
    const s = getStrings(snapshot.language);
    const langButtons = LANGUAGES.map(
      ({ code, label }) => `
        <button id="lang-${code}" type="button" class="seg-btn ${snapshot.language === code ? 'is-active' : ''}" data-lang="${code}">
          ${label}
        </button>
      `,
    ).join('');

    const resetSection = this.confirmReset
      ? `
        <div class="danger-row">
          <button id="btn-reset-confirm" type="button" class="danger-btn">${s.settings.resetProgressConfirm}</button>
          <button id="btn-reset-cancel" type="button" class="secondary-btn">${s.settings.cancel}</button>
        </div>
      `
      : `
        <button id="btn-reset-progress" type="button" class="danger-btn" style="width: 100%;">${s.settings.resetProgress}</button>
      `;

    return `
      <div class="tab-pane" id="pane-settings" ${this.activeTab !== 'settings' ? 'hidden' : ''}>
        <div class="setting-group">
          <div class="section-label">${s.settings.language}</div>
          <div class="segmented cols-3">${langButtons}</div>
        </div>

        <div class="setting-group">
          <div class="section-label">${s.settings.edition}</div>
          <div class="segmented cols-2">
            <a id="edition-desktop" href="./desktop.html" class="seg-btn ${this.edition === 'desktop' ? 'is-active' : ''}">${s.settings.editionDesktop}</a>
            <a id="edition-mobile" href="./mobile.html" class="seg-btn ${this.edition === 'mobile' ? 'is-active' : ''}">${s.settings.editionMobile}</a>
          </div>
        </div>

        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">${s.settings.sound}</div>
            <div class="toggle-desc">${s.settings.soundDesc}</div>
          </div>
          <button id="toggle-sound" type="button" role="switch" aria-checked="${snapshot.soundEnabled}" aria-label="${s.settings.sound}" class="switch-btn ${snapshot.soundEnabled ? 'is-on' : ''}"></button>
        </div>

        <div class="toggle-row">
          <div class="toggle-info">
            <div class="toggle-title">${s.settings.crossGuide}</div>
            <div class="toggle-desc">${s.settings.crossGuideDesc}</div>
          </div>
          <button id="toggle-cross-guide" type="button" role="switch" aria-checked="${snapshot.crossGuide}" aria-label="${s.settings.crossGuide}" class="switch-btn ${snapshot.crossGuide ? 'is-on' : ''}"></button>
        </div>

        <div class="info-box">
          <div class="info-box-title">${s.settings.controlsTitle}</div>
          <p class="info-box-body">${getControlsText(snapshot.language, this.edition)}</p>
        </div>

        <div class="info-box">
          <div class="info-box-title">${s.settings.rulesTitle}</div>
          <p class="info-box-body">${s.settings.rulesBody}</p>
        </div>

        ${resetSection}
      </div>
    `;
  }

  private renderVictory(snapshot: GameSnapshot): void {
    if (!this.lastWinPayload) return;
    const s = getStrings(snapshot.language);
    const { levelId, moves, par, stars, isNewBest } = this.lastWinPayload;
    const isBoss = levelId === 100;

    this.victoryOverlay.innerHTML = `
      <div class="victory-card" role="dialog" aria-label="${s.victory.title}">
        <div class="victory-stars" aria-label="${stars} / 3">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>
        <h3 class="victory-title">${s.victory.title}</h3>
        ${isBoss ? `<p class="victory-subtitle">${s.victory.subtitleBoss}</p>` : ''}
        ${isNewBest ? `<span class="victory-badge">${s.victory.newBest}</span>` : ''}
        <div class="victory-stats">
          <div class="victory-stat">
            <div class="victory-stat-label">${s.victory.moves}</div>
            <div class="victory-stat-value">${moves}</div>
          </div>
          <div class="victory-stat">
            <div class="victory-stat-label">${s.victory.par}</div>
            <div class="victory-stat-value" style="color: var(--accent);">${par}</div>
          </div>
        </div>
        <div class="victory-actions">
          <button id="btn-replay-level" type="button" class="secondary-btn">${s.victory.replay}</button>
          <button id="btn-next-level" type="button" class="primary-btn">${s.victory.nextLevel}</button>
        </div>
      </div>
    `;

    this.victoryOverlay.classList.add('is-visible');
    this.victoryOverlay.setAttribute('aria-hidden', 'false');

    this.victoryOverlay.querySelector('#btn-replay-level')?.addEventListener('click', () => {
      this.hideVictory();
      this.callbacks.onVictoryReplay();
    });
    this.victoryOverlay.querySelector('#btn-next-level')?.addEventListener('click', () => {
      this.hideVictory();
      this.callbacks.onVictoryNext();
    });
  }

  private bindPanelEvents(snapshot: GameSnapshot): void {
    this.panel.querySelector('#btn-menu-close')?.addEventListener('click', () => this.close());

    this.panel.querySelector('#tab-main')?.addEventListener('click', () => {
      this.activeTab = 'main';
      this.confirmReset = false;
      this.render(this.engine.getSnapshot());
    });
    this.panel.querySelector('#tab-levels')?.addEventListener('click', () => {
      this.activeTab = 'levels';
      this.activeTier = this.engine.getLevel().tier;
      this.confirmReset = false;
      this.render(this.engine.getSnapshot());
    });
    this.panel.querySelector('#tab-settings')?.addEventListener('click', () => {
      this.activeTab = 'settings';
      this.confirmReset = false;
      this.render(this.engine.getSnapshot());
    });

    this.panel.querySelector('#btn-prev-level')?.addEventListener('click', () => {
      this.callbacks.onPrevLevel();
    });
    this.panel.querySelector('#btn-next-level-step')?.addEventListener('click', () => {
      this.callbacks.onNextLevel();
    });

    this.panel.querySelector('#action-hint')?.addEventListener('click', () => {
      this.callbacks.onAction('hint');
      this.close();
    });
    this.panel.querySelector('#action-undo')?.addEventListener('click', () => {
      this.callbacks.onAction('undo');
    });
    this.panel.querySelector('#action-reset')?.addEventListener('click', () => {
      this.callbacks.onAction('reset');
      this.close();
    });
    this.panel.querySelector('#action-reset-view')?.addEventListener('click', () => {
      this.callbacks.onAction('resetView');
      this.close();
    });

    this.panel.querySelectorAll<HTMLButtonElement>('[data-casing]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const style = btn.dataset.casing as CasingStyle;
        this.callbacks.onSelectCasing(style);
      });
    });

    this.panel.querySelectorAll<HTMLButtonElement>('[data-tier]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTier = btn.dataset.tier as LevelTier;
        this.render(this.engine.getSnapshot());
      });
    });

    this.panel.querySelectorAll<HTMLButtonElement>('[data-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.level);
        this.callbacks.onSelectLevel(id);
        this.close();
      });
    });

    this.panel.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lang = btn.dataset.lang as Language;
        this.callbacks.onSelectLanguage(lang);
      });
    });

    this.panel.querySelector('#toggle-sound')?.addEventListener('click', () => {
      this.callbacks.onToggleSound(!snapshot.soundEnabled);
    });
    this.panel.querySelector('#toggle-cross-guide')?.addEventListener('click', () => {
      this.callbacks.onToggleCrossGuide(!snapshot.crossGuide);
    });

    this.panel.querySelector('#btn-reset-progress')?.addEventListener('click', () => {
      this.confirmReset = true;
      this.render(this.engine.getSnapshot());
    });
    this.panel.querySelector('#btn-reset-cancel')?.addEventListener('click', () => {
      this.confirmReset = false;
      this.render(this.engine.getSnapshot());
    });
    this.panel.querySelector('#btn-reset-confirm')?.addEventListener('click', () => {
      this.confirmReset = false;
      this.callbacks.onResetAllProgress();
      this.close();
    });
  }
}
