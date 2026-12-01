import React, { useEffect, useRef, useState } from 'react';
import { Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { Lang, tr } from '../i18n/translations';

interface Props {
  lang: Lang;
  onLangChange: (lang: Lang) => void;
  onUnlock: () => void;
}

export const AccessGateOverlay: React.FC<Props> = ({
  lang,
  onLangChange,
  onUnlock,
}) => {
  const [password, setPassword] = useState('');
  const [isStaticNoise, setIsStaticNoise] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isStaticNoise) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [isStaticNoise]);

  // Low-res B&W TV static noise canvas for smooth, battery-friendly CRT effect on Android
  useEffect(() => {
    if (!isStaticNoise) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const resize = () => {
      const w = Math.max(160, Math.min(340, Math.floor(window.innerWidth * 0.35)));
      const h = Math.max(120, Math.min(240, Math.floor(window.innerHeight * 0.35)));
      canvas.width = w;
      canvas.height = h;
    };
    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    let lastDraw = 0;
    let imgData = ctx.createImageData(canvas.width, canvas.height);

    const drawFrame = (now: number) => {
      rafId = requestAnimationFrame(drawFrame);
      // Pace ~28fps to stay super crisp & save battery on mobile
      if (now - lastDraw < 34) return;
      lastDraw = now;

      if (imgData.width !== canvas.width || imgData.height !== canvas.height) {
        imgData = ctx.createImageData(canvas.width, canvas.height);
      }
      const data = imgData.data;
      const len = data.length;
      const bandY = Math.floor(Math.random() * canvas.height);
      for (let i = 0; i < len; i += 4) {
        const pxRow = Math.floor((i / 4) / canvas.width);
        const boost = Math.abs(pxRow - bandY) < 4 ? 48 : 0;
        const v = Math.min(255, Math.floor(Math.random() * 235) + boost);
        data[i] = v;
        data[i + 1] = v;
        data[i + 2] = v;
        data[i + 3] = 255;
      }
      ctx.putImageData(imgData, 0, 0);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [isStaticNoise]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.trim() === '1') {
      setIsStaticNoise(false);
      onUnlock();
    } else {
      setIsStaticNoise(true);
    }
  };

  const handleRetry = () => {
    setIsStaticNoise(false);
    setPassword('');
  };

  return (
    <div
      className="fixed inset-0 z-50 min-h-[100dvh] max-h-[100dvh] overflow-y-auto flex flex-col items-center justify-center p-4 bg-[#080d14]/82 backdrop-blur-md"
      style={{
        paddingTop: 'max(1rem, env(safe-area-inset-top))',
        paddingBottom: 'max(1rem, env(safe-area-inset-bottom))',
        paddingLeft: 'max(1rem, env(safe-area-inset-left))',
        paddingRight: 'max(1rem, env(safe-area-inset-right))',
      }}
    >
      {/* B&W Snowing TV Static Noise Layer */}
      {isStaticNoise && (
        <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
          <canvas
            ref={canvasRef}
            className="w-full h-full object-cover crt-static-canvas"
          />
          <div className="absolute inset-0 crt-scanlines" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_45%,rgba(0,0,0,0.75)_100%)]" />
        </div>
      )}

      {/* Centered Card (stays visible & scrollable when Android keyboard opens) */}
      <div className="relative z-10 w-full max-w-md my-auto rounded-2xl border border-slate-700/90 bg-[#0d1522]/94 shadow-2xl p-5 sm:p-7">
        {/* Top Row: Monogram badge + Discreet PL | EN Switch */}
        <div className="flex items-center justify-between gap-2 mb-5">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-[#111e30] border border-cyan-500/40 flex items-center justify-center font-mono-tabular font-bold text-xs text-cyan-300 shadow-inner">
              H2-AW
            </div>
            <div>
              <div className="text-xs font-semibold text-white leading-tight">
                {tr(lang, 'gateTitle')}
              </div>
              <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                {tr(lang, 'gateSubtitle')}
              </div>
            </div>
          </div>

          <div
            className="flex items-center p-0.5 rounded-md bg-[#162133] border border-slate-700 shrink-0"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => onLangChange('pl')}
              className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                lang === 'pl'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              PL
            </button>
            <button
              type="button"
              onClick={() => onLangChange('en')}
              className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {!isStaticNoise ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="p-3.5 rounded-xl bg-[#131e30]/90 border border-slate-700/80 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <div className="text-base font-semibold text-white">
                  {tr(lang, 'gatePrompt')}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  {tr(lang, 'authorCredit')}
                </div>
              </div>
            </div>

            <div>
              <input
                ref={inputRef}
                type="text"
                inputMode="text"
                autoComplete="off"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onFocus={(e) => {
                  window.setTimeout(() => {
                    e.target.scrollIntoView({ block: 'center', behavior: 'smooth' });
                  }, 250);
                }}
                placeholder={tr(lang, 'gatePlaceholder')}
                aria-label={tr(lang, 'gatePrompt')}
                className="w-full h-12 px-4 text-base font-mono-tabular bg-[#09101a] text-white placeholder:text-slate-500 border border-slate-600 rounded-xl focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/30"
              />
            </div>

            <button
              type="submit"
              className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 text-base font-semibold rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 shadow-lg transition-all cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5" />
              <span>{tr(lang, 'gateEnter')}</span>
            </button>
          </form>
        ) : (
          <div className="space-y-4 text-center py-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-white/10 border border-white/30 text-xs font-mono-tabular font-semibold tracking-wider text-white">
              {tr(lang, 'gateWrongTitle')}
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {tr(lang, 'gateWrongHint')}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="w-full min-h-[48px] flex items-center justify-center gap-2 px-5 py-3 text-base font-semibold rounded-xl bg-white hover:bg-slate-200 active:scale-[0.99] text-slate-950 shadow-lg transition-all cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>{tr(lang, 'gateRetry')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
