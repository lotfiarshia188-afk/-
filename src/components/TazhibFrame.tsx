import type { ReactNode } from 'react';
import { GAME_ASSETS } from '../game/assets';

interface TazhibFrameProps {
  children: ReactNode;
  maxWidthClass?: string;
  aspectClass?: string;
  className?: string;
}

/**
 * Exact safe-interior wrapper matching `persian_menu_frame_ornate` (896x1200).
 * Keeps every pixel of text, rings, and buttons strictly inside the dark midnight
 * lapis box (~21% X margin, ~15% Y margin) with smooth inner scrolling so nothing
 * ever spills onto the ornate gold & turquoise Tazhib borders.
 */
export function TazhibFrame({
  children,
  maxWidthClass = 'max-w-[340px] sm:max-w-[420px]',
  aspectClass = 'aspect-[3/4]',
  className = '',
}: TazhibFrameProps) {
  return (
    <div
      className={`relative w-full ${maxWidthClass} ${aspectClass} max-h-[88dvh] overflow-hidden rounded-xl shadow-[0_28px_64px_rgba(4,8,14,0.92)] ${className}`}
    >
      <img
        src={GAME_ASSETS.persianMenuFrameOrnate}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-fill"
      />
      <div
        className="absolute inset-x-[21%] inset-y-[15%] z-10 flex flex-col overflow-y-auto overscroll-contain pr-0.5 pl-0.5 [scrollbar-width:thin] [scrollbar-color:rgba(216,164,73,0.45)_transparent]"
      >
        {children}
      </div>
    </div>
  );
}
