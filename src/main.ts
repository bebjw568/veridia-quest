import './style.css';
import type { GameSnapshot } from './types/game.ts';
import { initTouchControls } from './engine/touchControls.ts';
import { GameEngine } from './game/gameEngine.ts';
import { LORE_CHAPTERS } from './world/storyData.ts';

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const regionBadge = document.getElementById('region-badge') as HTMLElement;
const btnInstall = document.getElementById('btn-install') as HTMLButtonElement | null;
const btnHelp = document.getElementById('btn-help') as HTMLButtonElement;
const btnSave = document.getElementById('btn-save') as HTMLButtonElement;
const btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
const btnFullscreen = document.getElementById('btn-fullscreen') as HTMLButtonElement;
const btnTouch = document.getElementById('btn-touch') as HTMLButtonElement;
const touchSection = document.getElementById('touch-controls') as HTMLElement;
const helpDialog = document.getElementById('help-dialog') as HTMLDialogElement;
const objectiveBanner = document.getElementById('objective-banner') as HTMLElement;
const questSummary = document.getElementById('quest-summary') as HTMLElement;
const questChecklist = document.getElementById('quest-checklist') as HTMLElement;
const loreCount = document.getElementById('lore-count') as HTMLElement;
const loreList = document.getElementById('lore-list') as HTMLElement;
const volumeSlider = document.getElementById('volume-slider') as HTMLInputElement;
const volumeValue = document.getElementById('volume-value') as HTMLElement;
const srAnnouncer = document.getElementById('sr-announcer') as HTMLElement;

let lastAnnounce = '';
let announceTimer: number | null = null;
let lastLoreSig = '__init__';
let deferredInstallPrompt: BeforeInstallPromptEvent | null = null;

function announce(message: string): void {
  if (!message || message === lastAnnounce || helpDialog.open) return;
  lastAnnounce = message;
  if (announceTimer !== null) window.clearTimeout(announceTimer);
  announceTimer = window.setTimeout(() => {
    srAnnouncer.textContent = message;
  }, 60);
}

function renderLoreCodex(discovered: string[]): void {
  const sig = discovered.join(',');
  if (sig === lastLoreSig) return;
  lastLoreSig = sig;
  loreCount.textContent = `(${discovered.length}/${LORE_CHAPTERS.length})`;
  loreList.innerHTML = '';
  for (const ch of LORE_CHAPTERS) {
    const found = discovered.includes(ch.id);
    const li = document.createElement('li');
    li.className = found ? 'lore-entry is-found' : 'lore-entry';
    const title = document.createElement('strong');
    title.textContent = found ? ch.title : `${ch.title} — Undiscovered`;
    const body = document.createElement('span');
    body.textContent = found ? ch.excerpt : `Seek the carved Lore Stele near ${ch.location}.`;
    li.appendChild(title);
    li.appendChild(body);
    loreList.appendChild(li);
  }
}

function updateQuestUI(snap: GameSnapshot): void {
  regionBadge.textContent = snap.regionLabel;
  btnMute.setAttribute('aria-pressed', String(snap.muted));
  btnMute.textContent = snap.muted ? 'Audio Muted' : 'Audio On';
  btnSave.disabled = snap.mode === 'intro' || snap.mode === 'title' || snap.mode === 'gameover';

  objectiveBanner.textContent = snap.objectiveText;
  questSummary.textContent =
    `Hearts: ${snap.hp / 2}/${snap.maxHp / 2} · Magic: ${snap.magic}% · Rupees: ${snap.rupees} · Dungeons: ${snap.defeatedBosses.length}/4 · Treasures: ${snap.openedChestsCount}/${snap.totalChestsCount}`;

  const statusMap: Record<string, boolean> = {
    sword: true,
    sunblade: snap.swordTier >= 2,
    master_blade: snap.swordTier >= 3,
    shield: true,
    mirror_shield: snap.shieldTier >= 2,
    boots: snap.hasPegasusBoots,
    boomerang: snap.unlockedItems.includes('boomerang'),
    bombs: snap.unlockedItems.includes('bombs'),
    bow: snap.unlockedItems.includes('bow'),
    hookshot: snap.unlockedItems.includes('hookshot'),
    lantern: snap.unlockedItems.includes('lantern'),
    fire_rod: snap.unlockedItems.includes('fire_rod'),
    crest_roots: snap.crests.includes('roots'),
    crest_tides: snap.crests.includes('tides'),
    crest_ember: snap.crests.includes('ember'),
    citadel_clear: snap.emeraldCrestClaimed,
  };

  for (const li of questChecklist.querySelectorAll('li[data-quest]')) {
    const key = li.getAttribute('data-quest') ?? '';
    li.classList.toggle('is-complete', Boolean(statusMap[key]));
  }

  renderLoreCodex(snap.discoveredLore);
}

const engine = new GameEngine(canvas, {
  isDialogOpen: () => helpDialog.open,
  onSnapshot: updateQuestUI,
  onAnnounce: announce,
});

const touchCtrl = initTouchControls(touchSection, (action, active) => {
  engine.setTouchAction(action, active);
});

canvas.addEventListener('pointerdown', () => {
  engine.handleCanvasClick();
});
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

btnHelp.addEventListener('click', () => {
  touchCtrl.clearAll();
  helpDialog.showModal();
  const inner = helpDialog.querySelector('.dialog-inner');
  if (inner) inner.scrollTop = 0;
});

btnSave.addEventListener('click', () => {
  const ok = engine.saveCurrentProgress();
  if (ok) {
    btnSave.textContent = 'Saved!';
    window.setTimeout(() => {
      btnSave.textContent = 'Save';
    }, 1100);
  }
});

btnMute.addEventListener('click', () => {
  engine.toggleMute();
});

function syncFullscreenUi(): void {
  const active = Boolean(document.fullscreenElement);
  btnFullscreen.setAttribute('aria-pressed', String(active));
  btnFullscreen.textContent = active ? 'Exit Full' : 'Fullscreen';
}

if (!document.fullscreenEnabled) {
  btnFullscreen.hidden = true;
} else {
  btnFullscreen.addEventListener('click', () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void document.documentElement.requestFullscreen();
    }
  });
  document.addEventListener('fullscreenchange', syncFullscreenUi);
  syncFullscreenUi();
}

const coarseQuery = window.matchMedia('(pointer: coarse)');
const tabletopQuery = window.matchMedia('(vertical-viewport-segments: 2)');

function setTouchVisible(show: boolean): void {
  if (!show) touchCtrl.clearAll();
  touchSection.hidden = !show;
  document.body.classList.toggle('touch-active', show);
  btnTouch.setAttribute('aria-pressed', String(show));
}

const autoShowTouch =
  coarseQuery.matches ||
  tabletopQuery.matches ||
  (navigator.maxTouchPoints > 0 && window.innerWidth <= 960);
setTouchVisible(autoShowTouch);

tabletopQuery.addEventListener('change', (e) => {
  if (e.matches) setTouchVisible(true);
});

btnTouch.addEventListener('click', () => {
  setTouchVisible(Boolean(touchSection.hidden));
});

helpDialog.addEventListener('close', () => {
  const result = helpDialog.returnValue;
  helpDialog.returnValue = '';
  if (result === 'save') {
    engine.saveCurrentProgress();
  } else if (result === 'intro') {
    engine.playIntro(0);
  } else if (result === 'reset') {
    engine.resetSave();
    engine.startNewGame();
  }
  canvas.focus();
});

// Light-dismiss fallback for browsers without <dialog closedby="any">
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (e: PointerEvent, dialog: HTMLDialogElement) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  helpDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e, helpDialog);
  });
  helpDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e, helpDialog)) {
      helpDialog.close();
    }
  });
}

// Audio volume control
volumeSlider.addEventListener('input', () => {
  const pct = Number(volumeSlider.value);
  volumeValue.textContent = `${pct}%`;
  engine.setVolume(pct / 100);
});

if (import.meta.env.DEV) {
  (window as unknown as Record<string, unknown>).__veridiaTouchTest = {
    setTouchVisible,
    isTouchActive: () => document.body.classList.contains('touch-active'),
    clearAll: () => touchCtrl.clearAll(),
  };
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e as BeforeInstallPromptEvent;
  if (btnInstall) btnInstall.hidden = false;
});

if (btnInstall) {
  btnInstall.addEventListener('click', () => {
    const promptEvent = deferredInstallPrompt;
    if (!promptEvent) return;
    void (async () => {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      deferredInstallPrompt = null;
      if (choice.outcome === 'accepted') {
        btnInstall.hidden = true;
      }
    })();
  });
}

window.addEventListener('appinstalled', () => {
  deferredInstallPrompt = null;
  if (btnInstall) btnInstall.hidden = true;
});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('./sw.js', { scope: './' });
  });
}

engine.start();
