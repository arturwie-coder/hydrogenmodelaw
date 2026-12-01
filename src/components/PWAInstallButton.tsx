import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Lang, tr } from '../i18n/translations';

interface Props {
  lang: Lang;
}

export const PWAInstallButton: React.FC<Props> = ({ lang }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-cyan-500/20 border border-cyan-400/60 text-cyan-200 hover:bg-cyan-500/30 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        title={tr(lang, 'installApp')}
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden md:inline">{tr(lang, 'installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span className="hidden md:inline">{tr(lang, 'installApp')}</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4">
            <div className="w-full max-w-sm rounded-xl bg-[#0e1623] border border-slate-700 p-5 shadow-2xl text-slate-200">
              <h3 className="text-base font-semibold text-white">
                {tr(lang, 'installIosTitle')}
              </h3>
              <p className="mt-2.5 text-xs text-slate-300 leading-relaxed">
                {tr(lang, 'installIosStep1')}
                <br />
                {tr(lang, 'installIosStep2')}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded-lg bg-slate-800 hover:bg-slate-700 py-2.5 text-xs font-medium text-white cursor-pointer"
              >
                {tr(lang, 'closeBtn')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
