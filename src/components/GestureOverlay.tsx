import { useEffect, useRef, useState } from 'react';
import {
  classifySwipeGesture,
  computeHoldProgress,
  computeTouchMoveSpeedMultiplier,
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
  onMoveSpeed?: (mult: number) => void;
  onJump: () => void;
  onDashDir: (dir: -1 | 1) => void;
  onToggleCrouch: () => void;
  onPebbleDir: (dir: -1 | 1) => void;
  onTapAttackAtClient: (clientX: number, clientY: number) => boolean;
  findInteractableAtClient: (clientX: number, clientY: number) => InteractTarget | null;
  onInteractId: (id: string) => void;
}

// Faster, snappier hold-to-interact timing on mobile landscape
const HOLD_REQUIRED_MS = 420;

/**
 * Smart buttonless mobile gesture controller:
 * - Hold left/right half -> walk smoothly; drag slightly outward -> seamless sprint boost!
 * - Swipe up -> jump | Swipe down -> toggle crouch stealth | Swipe left/right -> dash
 * - Tap enemy -> automatic facing lunge slash
 * - Draw a circle on left/right half -> throw pebble that direction
 * - Hold directly on an interactable -> compact sleek radial progress ring fills smoothly!
 */
export function GestureOverlay({
  active,
  onMove,
  onMoveSpeed,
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
  const [moveAnchor, setMoveAnchor] = useState<{ x: number; y: number; side: 'left' | 'right'; boost: boolean } | null>(null);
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
    }, 300);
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
        const next = Math.max(0, drainRef.current.progress - 0.11);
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

  useEffect(() => {
    if (!active) {
      onMove('left', false);
      onMove('right', false);
      onMoveSpeed?.(1);
      ptrRef.current = null;
      setHoldRing(null);
      setMoveAnchor(null);
      setTrail([]);
    }
  }, [active, onMove, onMoveSpeed]);

  if (!active) return null;

  const stopMove = () => {
    const p = ptrRef.current;
    if (p?.moveTimer) window.clearTimeout(p.moveTimer);
    onMove('left', false);
    onMove('right', false);
    onMoveSpeed?.(1);
    setMoveAnchor(null);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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

    if (!holdTarget) {
      state.moveTimer = window.setTimeout(() => {
        if (ptrRef.current && ptrRef.current.id === e.pointerId && !ptrRef.current.didSwipe) {
          ptrRef.current.movingSide = half;
          onMove(half, true);
          onMoveSpeed?.(0.92);
          setMoveAnchor({ x, y, side: half, boost: false });
        }
      }, 95);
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

    if (p.holdTarget && distFromStart > 48) {
      p.holdTarget = null;
    }

    p.points.push({ x, y });
    if (p.points.length > 42) p.points.shift();
    setTrail([...p.points]);

    // Smart analog walking: once running, dragging slightly outward smoothly boosts to sprint!
    if (p.movingSide) {
      const horiz = x - p.startX;
      const mult = computeTouchMoveSpeedMultiplier(Math.abs(horiz));
      onMoveSpeed?.(mult);
      // Seamlessly flip walk direction if thumb glides past the anchor point by > 36px
      if (Math.abs(horiz) > 36) {
        const nextSide: 'left' | 'right' = horiz > 0 ? 'right' : 'left';
        if (nextSide !== p.movingSide) {
          onMove(p.movingSide, false);
          onMove(nextSide, true);
          p.movingSide = nextSide;
        }
      }
      setMoveAnchor({ x: p.startX, y: p.startY, side: p.movingSide, boost: mult > 1.08 });
    } else if (distFromStart > 26 && p.moveTimer) {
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
    const wasMoving = p.movingSide !== null;

    stopMove();

    if (!p.holdFired) {
      const circleSide = detectCircleGesture(p.points, window.innerWidth);
      if (circleSide) {
        onPebbleDir(circleSide === 'right' ? 1 : -1);
        flashRipple(e.clientX, e.clientY, '#ecc06d');
      } else {
        const swipe = classifySwipeGesture(dx, dy, dur);
        if (swipe && (!wasMoving || swipe === 'jump' || swipe === 'crouch')) {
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

  // Compact, refined radial interaction ring (~54px outer box instead of oversized 84px!)
  const radius = 20;
  const circumference = 2 * Math.PI * radius;

  return (
    <div
      className="fixed inset-0 z-10 touch-none select-none"
      data-testid="gesture-overlay"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Mobile touch gesture surface"
    >
      {/* Subtle finger swipe/circle trail */}
      {trail.length > 2 && !moveAnchor && (
        <svg className="pointer-events-none fixed inset-0 h-full w-full">
          <polyline
            fill="none"
            stroke="rgba(236, 192, 109, 0.52)"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={trail.map((pt) => `${pt.x},${pt.y}`).join(' ')}
          />
        </svg>
      )}

      {/* Subtle minimalist directional anchor ring while holding to run */}
      {moveAnchor && (
        <div
          className="pointer-events-none fixed flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border transition-transform"
          style={{
            left: moveAnchor.x,
            top: moveAnchor.y,
            borderColor: moveAnchor.boost ? 'rgba(93,214,204,0.85)' : 'rgba(236,192,109,0.55)',
            backgroundColor: 'rgba(10,20,34,0.22)',
            transform: `translate(-50%, -50%) scale(${moveAnchor.boost ? 1.18 : 1})`,
          }}
        >
          <span className="text-[11px] font-bold text-[#f7ecd7]/85">
            {moveAnchor.side === 'right' ? '›' : '‹'}
          </span>
        </div>
      )}

      {/* Ephemeral gesture feedback ripple */}
      {ripple && (
        <div
          className="pointer-events-none fixed h-10 w-10 -translate-x-1/2 -translate-y-1/2 animate-ping rounded-full border-2"
          style={{ left: ripple.x, top: ripple.y, borderColor: ripple.color }}
        />
      )}

      {/* Compact sleek Hold-to-Interact Radial Progress Circle */}
      {holdRing && (
        <div
          className="pointer-events-none fixed flex -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          style={{ left: holdRing.x, top: holdRing.y }}
          data-testid="interact-ring"
        >
          <svg
            width="54"
            height="54"
            viewBox="0 0 54 54"
            className="drop-shadow-[0_0_8px_rgba(93,214,204,0.65)]"
          >
            <circle
              cx="27"
              cy="27"
              r={radius}
              fill="rgba(8, 18, 30, 0.56)"
              stroke="rgba(236, 192, 109, 0.34)"
              strokeWidth="3.8"
            />
            <circle
              cx="27"
              cy="27"
              r={radius}
              fill="none"
              stroke={holdRing.progress >= 0.88 ? '#5dd6cc' : '#ecc06d'}
              strokeWidth="3.8"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - holdRing.progress)}
              transform="rotate(-90 27 27)"
            />
          </svg>
          <span className="mt-0.5 whitespace-nowrap rounded bg-[#0c1a2a]/85 px-1.5 py-0.5 text-[10px] font-bold text-[#f7ecd7]">
            {holdRing.label}
          </span>
        </div>
      )}
    </div>
  );
}
