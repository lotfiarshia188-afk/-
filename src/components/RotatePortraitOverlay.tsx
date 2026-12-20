import { Smartphone } from 'lucide-react';
import type { Language } from '../game/types';

interface RotatePortraitOverlayProps {
  language: Language;
}

/**
 * Mobile landscape lock prompt: displays cleanly whenever viewport height exceeds width
 * so the entire game is experienced in widescreen horizontal orientation.
 */
export function RotatePortraitOverlay({ language }: RotatePortraitOverlayProps) {
  const isEn = language === 'en';
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#0a1422] px-6 text-center"
      dir={isEn ? 'ltr' : 'rtl'}
      data-testid="rotate-overlay"
    >
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_center,rgba(216,164,73,0.16),transparent_65%)]" />
      <div className="relative z-10 flex max-w-xs flex-col items-center gap-5 rounded-2xl border border-[#d8a449]/45 bg-[#0e1b2c]/92 p-7 shadow-2xl">
        <div className="flex h-20 w-20 items-center justify-center rounded-full border border-[#ecc06d]/50 bg-[#14253a]">
          <Smartphone className="animate-rotate-phone h-10 w-10 text-[#ecc06d]" />
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-[#f7ecd7]">
            {isEn ? 'Rotate to Landscape' : 'گوشی را افقی بچرخانید'}
          </h2>
          <p className="mt-2 text-xs leading-6 text-[#d8c5a0]/90">
            {isEn
              ? 'Samurai in Iran is crafted for horizontal mobile play.'
              : '«سامورایی در ایران» برای نمایش تمام‌صفحه افقی در موبایل طراحی شده است.'}
          </p>
        </div>
        <span className="text-[11px] font-medium tracking-wide text-[#e5cfa1]/70" dir="ltr">
          Trc studio
        </span>
      </div>
    </div>
  );
}
