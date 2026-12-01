import React from 'react';
import { FastForward } from 'lucide-react';
import { Lang, tr } from '../i18n/translations';

interface Props {
  lang: Lang;
  progress: number;
  onSkip: () => void;
}

export const IntroOverlay: React.FC<Props> = ({ lang, progress, onSkip }) => {
  return (
    <div
      className="fixed inset-0 z-40 pointer-events-none flex flex-col justify-between"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* Top right Skip Intro button (safe-area aware, works cleanly in portrait & landscape) */}
      <div className="flex justify-end pt-10 sm:pt-12">
        <button
          type="button"
          onClick={onSkip}
          className="pointer-events-auto min-h-[44px] flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-xl bg-[#0e1623]/92 hover:bg-[#17253a] text-white border border-cyan-400/60 shadow-xl backdrop-blur-md transition-colors cursor-pointer"
        >
          <span>{tr(lang, 'introSkip')}</span>
          <FastForward className="w-4 h-4 text-cyan-300" />
        </button>
      </div>

      {/* Bottom readable title caption for both phone portrait and landscape */}
      <div className="w-full flex justify-center pb-2 sm:pb-4">
        <div className="w-full max-w-3xl rounded-2xl bg-[#0b121d]/88 border border-slate-700/85 px-4 py-3 sm:px-6 sm:py-4 shadow-2xl backdrop-blur-md">
          <p className="text-center font-semibold text-white leading-snug text-[clamp(0.82rem,2.4vw,1.125rem)]">
            {tr(lang, 'introCaption')}
          </p>
          <div className="w-full h-1 bg-slate-800 rounded-full overflow-hidden mt-2.5">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-[width] duration-75"
              style={{ width: `${Math.min(100, Math.max(0, progress * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
