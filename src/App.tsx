import { useCallback, useEffect, useRef, useState } from 'react';
import { ChapterCodexModal } from './components/ChapterCodexModal';
import { DialogueOverlay } from './components/DialogueOverlay';
import { GameHud } from './components/GameHud';
import { GestureOverlay } from './components/GestureOverlay';
import { PuzzleModal } from './components/PuzzleModal';
import { RotatePortraitOverlay } from './components/RotatePortraitOverlay';
import { SettingsModal, type TouchMode } from './components/SettingsModal';
import { StatusModal } from './components/StatusModal';
import { TitleScreen } from './components/TitleScreen';
import { PersianAudioEngine } from './game/audio';
import { GameEngine } from './game/engine';
import { UI_STRINGS } from './game/i18n';
import {
  createDefaultSave,
  detectIsMobileDevice,
  purchaseUpgrade,
  sanitizeSave,
} from './game/rules';
import { CHAPTERS, PUZZLES } from './game/storyData';
import type {
  DialogueChoice,
  DialogueLine,
  GamePhase,
  HudSnapshot,
  Language,
  SaveData,
  UpgradeKey,
} from './game/types';

const SAVE_KEY = 'trc_samurai_iran_save_v1';
const TOUCH_MODE_KEY = 'trc_touch_mode_v1';

function loadTouchMode(): TouchMode {
  try {
    const raw = window.localStorage.getItem(TOUCH_MODE_KEY);
    if (raw === 'always' || raw === 'hide' || raw === 'auto') return raw;
  } catch {
    // Ignore storage read errors
  }
  // Mobile-first build: smart touch gestures enabled by default!
  return 'always';
}

function loadSave(): { save: SaveData; exists: boolean } {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return { save: createDefaultSave(), exists: false };
    return { save: sanitizeSave(JSON.parse(raw)), exists: true };
  } catch {
    return { save: createDefaultSave(), exists: false };
  }
}

function persistSave(save: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  language: 'fa',
  chapterIndex: 0,
  zoneIndex: 0,
  chapterTitle: CHAPTERS[0].title,
  zoneTitle: CHAPTERS[0].zones[0].title,
  objective: CHAPTERS[0].zones[0].objective,
  sealsLit: 0,
  sealsTotal: 0,
  questProgress: 0,
  questTarget: 0,
  questKind: 'none',
  isCutscene: false,
  isBurning: false,
  chaseDanger: 0,
  hp: 6,
  maxHp: 6,
  hpGhost: 6,
  stamina: 100,
  pebbles: 4,
  maxPebbles: 4,
  honor: 0,
  score: 0,
  combo: 0,
  stealthState: 'clear',
  alertLevel: 0,
  enemiesAlive: 0,
  bossName: null,
  bossHp: 0,
  bossMaxHp: 0,
  bossPhase: 1,
  parryReady: true,
  muted: false,
  nearPrompt: null,
  bannerMessage: null,
  elapsedSec: 0,
  parryCount: 0,
  stealthCount: 0,
  defeatedCount: 0,
  damageTaken: 0,
  codexFoundCount: 0,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const audioRef = useRef<PersianAudioEngine | null>(null);
  const dialogueDoneRef = useRef<(() => void) | null>(null);

  const [initialLoad] = useState(() => loadSave());
  const [hasSave, setHasSave] = useState(initialLoad.exists);
  const [save, setSave] = useState<SaveData>(initialLoad.save);
  const saveRef = useRef<SaveData>(initialLoad.save);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    ...INITIAL_HUD,
    language: initialLoad.save.language,
  }));
  const [dialogueLines, setDialogueLines] = useState<DialogueLine[] | null>(null);
  const [activePuzzleId, setActivePuzzleId] = useState<string | null>(null);
  const [codexOpen, setCodexOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [touchMode, setTouchMode] = useState<TouchMode>(() => loadTouchMode());
  const [detectedMobile, setDetectedMobile] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? detectIsMobileDevice({
          hasCoarsePointer: window.matchMedia?.('(pointer: coarse)').matches ?? false,
          maxTouchPoints: navigator.maxTouchPoints ?? 0,
          userAgent: navigator.userAgent ?? '',
        })
      : false
  );

  const [isPortrait, setIsPortrait] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );

  useEffect(() => {
    const mq = window.matchMedia?.('(pointer: coarse)');
    const sync = () => {
      setDetectedMobile(
        detectIsMobileDevice({
          hasCoarsePointer: mq?.matches ?? false,
          maxTouchPoints: navigator.maxTouchPoints ?? 0,
          userAgent: navigator.userAgent ?? '',
        })
      );
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    mq?.addEventListener?.('change', sync);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      mq?.removeEventListener?.('change', sync);
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const isMobileMode = touchMode === 'always' || (touchMode === 'auto' && detectedMobile);
  const [endStats, setEndStats] = useState({
    score: 0,
    bestScore: 0,
    elapsedSec: 0,
    parries: 0,
    stealth: 0,
    defeated: 0,
    damageTaken: 0,
    bossHpRemaining: 0,
  });

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      saveRef.current = next;
      engineRef.current?.setSaveData(next);
      persistSave(next);
      setHasSave(true);
      return next;
    });
  }, []);

  useEffect(() => {
    const lang = save.language;
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.title = UI_STRINGS[lang].gameTitle;
  }, [save.language]);

  const handleChangeLanguage = useCallback(
    (lang: Language) => {
      updateSave((prev) => ({ ...prev, language: lang }));
      setHud((h) => ({ ...h, language: lang }));
    },
    [updateSave]
  );

  const handleChangeTouchMode = useCallback((mode: TouchMode) => {
    setTouchMode(mode);
    try {
      window.localStorage.setItem(TOUCH_MODE_KEY, mode);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const handleToggleMute = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.unlock();
    audio.setMuted(!audio.isMuted());
    setHud((h) => ({ ...h, muted: audio.isMuted() }));
  }, []);

  const syncBodyState = useCallback((nextPhase: GamePhase) => {
    const mapped =
      nextPhase === 'title'
        ? 'title'
        : nextPhase === 'paused'
        ? 'paused'
        : nextPhase === 'victory' || nextPhase === 'defeat' || nextPhase === 'chapterClear'
        ? 'gameover'
        : 'playing';
    document.body.dataset.state = mapped;
  }, []);

  const goPhase = useCallback(
    (next: GamePhase) => {
      setPhase(next);
      syncBodyState(next);
      engineRef.current?.setPhase(next);
    },
    [syncBodyState]
  );

  // Mount Canvas2D engine once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const audio = new PersianAudioEngine();
    audioRef.current = audio;

    const engine = new GameEngine(canvas, saveRef.current, audio, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onStartDialogue: (lines, onDone) => {
        dialogueDoneRef.current = onDone ?? null;
        setDialogueLines(lines);
        setPhase('dialogue');
        syncBodyState('dialogue');
        engine.setPhase('dialogue');
      },
      onOpenPuzzle: (puzzleId) => {
        setActivePuzzleId(puzzleId);
        setPhase('puzzle');
        syncBodyState('puzzle');
        engine.setPhase('puzzle');
      },
      onUnlockCodex: (codexId) => {
        updateSave((prev) =>
          prev.unlockedCodex.includes(codexId)
            ? prev
            : { ...prev, unlockedCodex: [...prev.unlockedCodex, codexId] }
        );
      },
      onEarnHonor: (amount) => {
        updateSave((prev) => ({
          ...prev,
          honor: prev.honor + amount,
          totalHonorEarned: prev.totalHonorEarned + amount,
        }));
      },
      onZoneCleared: (chIdx, _zIdx, isFinalBoss, stats) => {
        const nextChapter = Math.min(CHAPTERS.length - 1, chIdx + 1);
        updateSave((prev) => ({
          ...prev,
          highestChapter: Math.max(prev.highestChapter, isFinalBoss ? chIdx : nextChapter),
          currentChapter: isFinalBoss ? 0 : nextChapter,
          currentZone: 0,
          bestScore: Math.max(prev.bestScore, stats.score),
          totalParries: prev.totalParries + stats.parries,
          totalStealthTakedowns: prev.totalStealthTakedowns + stats.stealth,
          totalDefeated: prev.totalDefeated + stats.defeated,
          totalPlayTimeSec: prev.totalPlayTimeSec + stats.elapsedSec,
        }));
        setEndStats({
          ...stats,
          bestScore: Math.max(saveRef.current.bestScore, stats.score),
          bossHpRemaining: 0,
        });
        const nextPhase: GamePhase = isFinalBoss ? 'victory' : 'chapterClear';
        setPhase(nextPhase);
        syncBodyState(nextPhase);
        engine.setPhase(nextPhase);
      },
      onDefeat: (stats) => {
        updateSave((prev) => ({
          ...prev,
          bestScore: Math.max(prev.bestScore, stats.score),
        }));
        setEndStats({
          ...stats,
          damageTaken: 0,
          bestScore: Math.max(saveRef.current.bestScore, stats.score),
        });
        setPhase('defeat');
        syncBodyState('defeat');
        engine.setPhase('defeat');
      },
    });

    engineRef.current = engine;
    engine.startLoop();

    // Support ?autostart=1 for direct gameplay entry
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      engine.loadZone(0, 0, false);
      setPhase('playing');
      syncBodyState('playing');
      engine.setPhase('playing');
    } else {
      syncBodyState('title');
    }

    return () => {
      engine.dispose();
      audio.dispose();
      engineRef.current = null;
      audioRef.current = null;
    };
  }, [syncBodyState, updateSave]);

  // Global keyboard shortcuts (Title start, Pause, Mute)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        const audio = audioRef.current;
        if (!audio) return;
        audio.unlock();
        audio.setMuted(!audio.isMuted());
        setHud((h) => ({ ...h, muted: audio.isMuted() }));
        return;
      }

      if (phase === 'title' && !codexOpen && !settingsOpen && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        audioRef.current?.unlock();
        if (hasSave) {
          engineRef.current?.loadZone(saveRef.current.currentChapter, saveRef.current.currentZone, false);
          goPhase('playing');
        } else {
          const fresh: SaveData = {
            ...createDefaultSave(),
            language: saveRef.current.language,
          };
          saveRef.current = fresh;
          setSave(fresh);
          persistSave(fresh);
          engineRef.current?.setSaveData(fresh);
          engineRef.current?.loadZone(0, 0, true);
        }
        return;
      }

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (settingsOpen) {
          setSettingsOpen(false);
          return;
        }
        if (codexOpen) {
          setCodexOpen(false);
          return;
        }
        if (phase === 'playing') {
          setEndStats({
            score: hud.score,
            bestScore: saveRef.current.bestScore,
            elapsedSec: hud.elapsedSec,
            parries: hud.parryCount,
            stealth: hud.stealthCount,
            defeated: hud.defeatedCount,
            damageTaken: hud.damageTaken,
            bossHpRemaining: 0,
          });
          goPhase('paused');
        } else if (phase === 'paused') {
          goPhase('playing');
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, codexOpen, settingsOpen, hasSave, hud, goPhase]);

  const handleStartNew = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    const fresh: SaveData = {
      ...createDefaultSave(),
      language: saveRef.current.language,
    };
    saveRef.current = fresh;
    setSave(fresh);
    persistSave(fresh);
    setHasSave(true);
    engineRef.current?.setSaveData(fresh);
    engineRef.current?.loadZone(0, 0, true);
    canvasRef.current?.focus();
  };

  const handleContinue = () => {
    (document.activeElement as HTMLElement | null)?.blur?.();
    audioRef.current?.unlock();
    engineRef.current?.loadZone(saveRef.current.currentChapter, saveRef.current.currentZone, true);
    canvasRef.current?.focus();
  };

  const handleChoiceSelected = (choice: DialogueChoice) => {
    updateSave((prev) => ({
      ...prev,
      honor: prev.honor + choice.honorDelta,
      totalHonorEarned: prev.totalHonorEarned + choice.honorDelta,
      unlockedCodex:
        choice.codexId && !prev.unlockedCodex.includes(choice.codexId)
          ? [...prev.unlockedCodex, choice.codexId]
          : prev.unlockedCodex,
    }));
  };

  const handleDialogueComplete = () => {
    const cb = dialogueDoneRef.current;
    dialogueDoneRef.current = null;
    setDialogueLines(null);
    if (cb) {
      cb();
    } else {
      goPhase('playing');
      canvasRef.current?.focus();
    }
  };

  const handlePuzzleSolved = (puzzleId: string) => {
    const p = PUZZLES[puzzleId];
    setActivePuzzleId(null);
    if (p) {
      updateSave((prev) => ({
        ...prev,
        honor: prev.honor + p.rewardHonor,
        totalHonorEarned: prev.totalHonorEarned + p.rewardHonor,
        solvedPuzzles: prev.solvedPuzzles.includes(puzzleId)
          ? prev.solvedPuzzles
          : [...prev.solvedPuzzles, puzzleId],
        unlockedCodex:
          p.rewardCodexId && !prev.unlockedCodex.includes(p.rewardCodexId)
            ? [...prev.unlockedCodex, p.rewardCodexId]
            : prev.unlockedCodex,
      }));
    }
    audioRef.current?.playChime(true);
    goPhase('playing');
    engineRef.current?.markPuzzleSolved(puzzleId);
  };

  const handleSelectChapter = (chIdx: number) => {
    setCodexOpen(false);
    audioRef.current?.unlock();
    updateSave((prev) => ({ ...prev, currentChapter: chIdx, currentZone: 0 }));
    engineRef.current?.loadZone(chIdx, 0, true);
  };

  const handleUpgrade = (key: UpgradeKey) => {
    const res = purchaseUpgrade(saveRef.current, key);
    if (!res.ok) return;
    audioRef.current?.playChime(true);
    updateSave(() => res.save);
  };

  const activePuzzle = activePuzzleId ? PUZZLES[activePuzzleId] : null;

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e1928]">
      {/* Isolated full-bleed 2D Canvas */}
      <canvas
        ref={canvasRef}
        tabIndex={0}
        data-testid="game-canvas"
        className="block h-full w-full outline-none"
      />

      {/* Title Screen */}
      {phase === 'title' && (
        <TitleScreen
          language={save.language}
          hasSave={hasSave}
          onStartNew={handleStartNew}
          onContinue={handleContinue}
          onOpenCodex={() => setCodexOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      {/* Full-screen buttonless mobile gesture surface */}
      {phase === 'playing' && isMobileMode && !hud.isCutscene && !isPortrait && (
        <GestureOverlay
          active={phase === 'playing' && isMobileMode && !codexOpen && !settingsOpen && !isPortrait}
          onMove={(dir, active) => engineRef.current?.setTouchMove(dir, active)}
          onMoveSpeed={(mult) => engineRef.current?.setTouchMoveSpeed(mult)}
          onJump={() => engineRef.current?.triggerJump()}
          onDashDir={(dir) => engineRef.current?.triggerDashDir(dir)}
          onToggleCrouch={() => engineRef.current?.toggleTouchCrouch()}
          onPebbleDir={(dir) => engineRef.current?.triggerPebbleDir(dir)}
          onTapAttackAtClient={(x, y) => engineRef.current?.triggerTapAttackAtClient(x, y) ?? false}
          findInteractableAtClient={(x, y) => engineRef.current?.findInteractableAtClient(x, y) ?? null}
          onInteractId={(id) => engineRef.current?.interactWithId(id)}
        />
      )}

      {/* Active Gameplay HUD */}
      {(phase === 'playing' || phase === 'dialogue' || phase === 'puzzle') && (
        <GameHud
          hud={hud}
          showTouchControls={phase === 'playing'}
          isMobileMode={isMobileMode}
          onToggleMute={handleToggleMute}
          onPause={() => {
            setEndStats({
              score: hud.score,
              bestScore: saveRef.current.bestScore,
              elapsedSec: hud.elapsedSec,
              parries: hud.parryCount,
              stealth: hud.stealthCount,
              defeated: hud.defeatedCount,
              damageTaken: hud.damageTaken,
              bossHpRemaining: 0,
            });
            goPhase('paused');
          }}
          onOpenCodex={() => setCodexOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onInteract={() => engineRef.current?.triggerInteract()}
        />
      )}

      {/* Visual Cinematic Cutscene (narrator) + Character Dialogue */}
      {phase === 'dialogue' && dialogueLines && (
        <DialogueOverlay
          language={save.language}
          backdrop={CHAPTERS[hud.chapterIndex]?.zones[hud.zoneIndex]?.backdrop ?? 'persepolis'}
          chapterTitle={hud.chapterTitle}
          lines={dialogueLines}
          onChoiceSelected={handleChoiceSelected}
          onComplete={handleDialogueComplete}
        />
      )}

      {/* Monument Puzzle Modal */}
      {phase === 'puzzle' && activePuzzle && (
        <PuzzleModal
          language={save.language}
          puzzle={activePuzzle}
          onSolved={handlePuzzleSolved}
          onClose={() => {
            setActivePuzzleId(null);
            goPhase('playing');
          }}
          onClickSound={() => audioRef.current?.playPuzzleClick()}
        />
      )}

      {/* Pause / Chapter Clear / Victory / Defeat */}
      {(phase === 'paused' ||
        phase === 'chapterClear' ||
        phase === 'victory' ||
        phase === 'defeat') && (
        <StatusModal
          kind={phase}
          language={save.language}
          chapterTitle={hud.chapterTitle}
          stats={endStats}
          onResume={() => goPhase('playing')}
          onNextChapter={() => {
            const nextCh = Math.min(CHAPTERS.length - 1, hud.chapterIndex + 1);
            setCodexOpen(false);
            setSettingsOpen(false);
            const hasIntro = Boolean(CHAPTERS[nextCh]?.zones[0]?.introDialogue?.length);
            engineRef.current?.loadZone(nextCh, 0, true);
            if (!hasIntro) {
              goPhase('playing');
            }
            canvasRef.current?.focus();
          }}
          onRestart={() => {
            (document.activeElement as HTMLElement | null)?.blur?.();
            setCodexOpen(false);
            setSettingsOpen(false);
            audioRef.current?.unlock();
            if (phase === 'victory') {
              handleStartNew();
            } else {
              engineRef.current?.restartZone();
              goPhase('playing');
              canvasRef.current?.focus();
            }
          }}
          onOpenCodex={() => setCodexOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          onTitle={() => goPhase('title')}
        />
      )}

      {/* Chapters, Upgrades & Persian Heritage Codex */}
      {codexOpen && (
        <ChapterCodexModal
          language={save.language}
          save={save}
          onSelectChapter={handleSelectChapter}
          onUpgrade={handleUpgrade}
          onClose={() => setCodexOpen(false)}
        />
      )}

      {/* Settings (Language, Audio, Adaptive Platform Mode) */}
      {settingsOpen && (
        <SettingsModal
          language={save.language}
          muted={hud.muted}
          touchMode={touchMode}
          detectedMobile={detectedMobile}
          onChangeLanguage={handleChangeLanguage}
          onToggleMute={handleToggleMute}
          onChangeTouchMode={handleChangeTouchMode}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {/* Mandatory Landscape Lock Guard when rotated vertically on mobile */}
      {isPortrait && <RotatePortraitOverlay language={save.language} />}
    </div>
  );
}
