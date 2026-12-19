import { useEffect, useRef, useState } from 'react';
import {
  classifySwipeGesture,
  computeHoldProgress,
  detectCircleGesture,
} from '../game/rules';

interface InteractTarget {
  id: string;
  label: string;
  kind: string;
  screenX: number;
  screenY: number;
}

interface GestureOverlayProps {
  active: boolean;
  onMove: (dir: 'left' | 'right', active: boolean) => void;
  onJump: () => void;
  onDashDir: (dir: -1 | 1) => void;
  onToggleCrouch: () => void;
  onPebbleDir: (dir: -1 | 1) => void;
  onTapAttackAtClient: (clientX: number, clientY: number) => boolean;
  findInteractableAtClient: (clientX: number, clientY: number) => InteractTarget | null;
  onInteractId: (id: string) => void;
}

const HOLD_REQUIRED_MS = 650;

/**
 * Full-screen gesture controller for mobile / touch devices (no cluttered buttons):
 * - Hold left / right half -> run left / right
 * - Swipe up -> jump | Swipe down -> toggle crouch-walk stealth
 * - Swipe left / right -> dash left / right
 * - Tap on an enemy -> strike/lunge toward them
 * - Draw a circle on right/left half -> throw pebble right/left
 * - Hold finger on an interactable -> radial circle fills; release empties; 100% interacts!
 */
export function GestureOverlay({
  active,
  onMove,
  onJump,
  onDashDir,
  onToggleCrouch,
  onPebbleDir,
  onTapAttackAtClient,
  findInteractableAtClient,
  onInteractId,
}: GestureOverlayProps) {
  const [holdRing, setHoldRing] = useState<{
    x: number;
    y: number;
    label: string;
    progress: number;
  } | null>(null);
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([]);
  const [ripple, setRipple] = useState<{ x: number; y: number; color: string; id: number } | null>(null);

  const ptrRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startTime: number;
    movingSide: 'left' | 'right' | null;
    moveTimer: number | null;
    points: { x: number; y: number }[];
    holdTarget: InteractTarget | null;
    holdStart: number;
    holdFired: boolean;
    didSwipe: boolean;
  } | null>(null);
  const rafRef = useRef<number | null>(null);
  const drainRef = useRef<{ x: number; y: number; label: string; progress: number } | null>(null);

  const flashRipple = (x: number, y: number, color: string) => {
    const id = Date.now();
    setRipple({ x, y, color, id });
    window.setTimeout(() => {
      setRipple((r) => (r && r.id === id ? null : r));
    }, 360);
  };

  useEffect(() => {
    const step = () => {
      const p = ptrRef.current;
      if (p && p.holdTarget && !p.holdFired) {
        const prog = computeHoldProgress(performance.now() - p.holdStart, HOLD_REQUIRED_MS);
        setHoldRing({
          x: p.holdTarget.screenX,
          y: p.holdTarget.screenY,
          label: p.holdTarget.label,
          progress: prog,
        });
        drainRef.current = {
          x: p.holdTarget.screenX,
          y: p.holdTarget.screenY,
          label: p.holdTarget.label,
          progress: prog,
        };
        if (prog >= 1) {
          p.holdFired = true;
          const targetId = p.holdTarget.id;
          flashRipple(p.holdTarget.screenX, p.holdTarget.screenY, '#5dd6cc');
          onInteractId(targetId);
          setHoldRing(null);
          drainRef.current = null;
        }
      } else if (drainRef.current) {
        // Smoothly empty circle when finger released early
        const next = Math.max(0, drainRef.current.progress - 0.085);
        if (next <= 0.01) {
          drainRef.current = null;
          setHoldRing(null);
        } else {
          drainRef.current = { ...drainRef.current, progress: next };
          setHoldRing({ ...drainRef.current });
        }
      }
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, [onInteractId]);

  // Clear movement if deactivated
  useEffect(() => {
    if (!active) {
      onMove('left', false);
      onMove('right', false);
      ptrRef.current = null;
      setHoldRing(null);
      setTrail([]);
    }
  }, [active, onMove]);

  if (!active) return null;

  const stopMove = () => {
    const p = ptrRef.current;
    if (p?.moveTimer) window.clearTimeout(p.moveTimer);
    onMove('left', false);
    onMove('right', false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Only handle primary touch/pointer
    if (ptrRef.current !== null) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const x = e.clientX;
    const y = e.clientY;
    const holdTarget = findInteractableAtClient(x, y);
    const half: 'left' | 'right' = x >= window.innerWidth * 0.5 ? 'right' : 'left';

    const state = {
      id: e.pointerId,
      startX: x,
      startY: y,
      startTime: performance.now(),
      movingSide: null as 'left' | 'right' | null,
      moveTimer: null as number | null,
      points: [{ x, y }],
      holdTarget,
      holdStart: performance.now(),
      holdFired: false,
      didSwipe: false,
    };

    // Start running if holding left/right half (skip if holding directly on an interactable)
    if (!holdTarget) {
      state.moveTimer = window.setTimeout(() => {
        if (ptrRef.current && ptrRef.current.id === e.pointerId && !ptrRef.current.didSwipe) {
          ptrRef.current.movingSide = half;
          onMove(half, true);
        }
      }, 130);
    }

    ptrRef.current = state;
    setTrail([{ x, y }]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = ptrRef.current;
    if (!p || p.id !== e.pointerId) return;
    const x = e.clientX;
    const y = e.clientY;
    const distFromStart = Math.hypot(x - p.startX, y - p.startY);

    // Cancel hold-to-interact if finger slides off the object
    if (p.holdTarget && distFromStart > 56) {
      p.holdTarget = null;
    }

    p.points.push({ x, y });
    if (p.points.length > 48) p.points.shift();
    setTrail([...p.points]);

    // If finger drags away noticeably, cancel pending hold-run timer so swipe/circle is clean
    if (distFromStart > 28 && p.moveTimer && !p.movingSide) {
      window.clearTimeout(p.moveTimer);
      p.moveTimer = null;
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = ptrRef.current;
    if (!p || p.id !== e.pointerId) return;
    const dx = e.clientX - p.startX;
    const dy = e.clientY - p.startY;
    const dur = performance.now() - p.startTime;
    const dist = Math.hypot(dx, dy);

    stopMove();

    if (!p.holdFired) {
      // 1. Check circle gesture -> throw pebble left/right!
      const circleSide = detectCircleGesture(p.points, window.innerWidth);
      if (circleSide) {
        onPebbleDir(circleSide === 'right' ? 1 : -1);
        flashRipple(e.clientX, e.clientY, '#ecc06d');
      } else {
        // 2. Check directional swipe (up=jump, down=crouch, left/right=dash)
        const swipe = classifySwipeGesture(dx, dy, dur);
        if (swipe) {
          p.didSwipe = true;
          if (swipe === 'jump') {
            onJump();
            flashRipple(e.clientX, e.clientY, '#5dd6cc');
          } else if (swipe === 'crouch') {
            onToggleCrouch();
            flashRipple(e.clientX, e.clientY, '#8da8c8');
          } else if (swipe === 'dash-left') {
            onDashDir(-1);
            flashRipple(e.clientX, e.clientY, '#5dd6cc');
          } else if (swipe === 'dash-right') {
            onDashDir(1);
            flashRipple(e.clientX, e.clientY, '#5dd6cc');
          }
        } else if (dist < 28 && dur < 320) {
          // 3. Quick tap directly on an enemy -> strike / lunge!
          const hitEnemy = onTapAttackAtClient(e.clientX, e.clientY);
          if (hitEnemy) {
            flashRipple(e.clientX, e.clientY, '#ff8e52');
          }
        }
      }
    }

    ptrRef.current = null;
    setTrail([]);
  };

  const radius = 34;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="fixed inset-0 z-10 touch-none select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Mobile touch gesture surface"
    >
      {/* Subtle finger swipe/circle trail */}
      {trail.length > 2 && (
        <svg className="pointer-events-none fixed inset-0 h-full w-full">
          <polyline
            fill="none"
            stroke="rgba(236, 192, 109, 0.55)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={trail.map((pt) => `${pt.x},${pt.y}`).join(' ')}
          />
        </svg>
      )}

      {/* Ephemeral gesture feedback ripple */}
      {ripple && (
        <div
          className="pointer-events-none fixed h-14 w-14 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2"
          style={{ left: ripple.x, top: ripple.y, borderColor: ripple.color }}
        />
      )}

      {/* Hold-to-Interact Radial Progress Circle */}
      {holdRing && (
        <div
          className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          style={{ left: holdRing.x, top: holdRing.y }}
        >
          <svg width="84" height="84" viewBox="0 0 84 84" className="drop-shadow-[0_0_12px_rgba(93,214,204,0.65)]">
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="rgba(8, 18, 30, 0.52)"
              stroke="rgba(236, 192, 109, 0.3)"
              strokeWidth="5"
            />
            <circle
              cx="42"
              cy="42"
              r={radius}
              fill="none"
              stroke={holdRing.progress >= 0.9 ? '#5dd6cc' : '#ecc06d'}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - holdRing.progress)}
              transform="rotate(-90 42 42)"
            />
          </svg>
          <span className="mt-1 rounded bg-[#0c1a2a]/85 px-2 py-0.5 text-[11px] font-bold text-[#f7ecd7] whitespace-nowrap">
            {holdRing.label}
          </span>
        </div>
      )}
    </div>
  );
}
