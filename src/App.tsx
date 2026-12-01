import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_PROJECT } from './data/defaultProject';
import { computeSchedule } from './engine/scheduler';
import { SoundEngine } from './engine/soundEngine';
import {
  AppMode,
  CameraPresetId,
  ConstructionPhase,
  ProjectModel,
  SeasonId,
  SelectionTarget,
  ZoneId,
} from './types/bim';
import { EnergyIslandViewport } from './components/EnergyIslandViewport';
import { BottomDock } from './components/BottomDock';
import { DrawerTab, SideDrawer } from './components/SideDrawer';
import { AccessGateOverlay } from './components/AccessGateOverlay';
import { IntroOverlay } from './components/IntroOverlay';
import { PWAInstallButton } from './components/PWAInstallButton';
import { Lang, tr, translateObjectName } from './i18n/translations';
import { evaluateSequenceState } from './engine/scenarioSequence';

export default function App() {
  const [lang, setLang] = useState<Lang>('pl');
  const [gateOpen, setGateOpen] = useState<boolean>(true);
  const [introActive, setIntroActive] = useState<boolean>(false);
  const [introProgress, setIntroProgress] = useState<number>(0);

  const [project, setProject] = useState<ProjectModel>(DEFAULT_PROJECT);
  const [mode, setMode] = useState<AppMode>('4d');
  const [currentDay, setCurrentDay] = useState<number>(48);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(5);

  const [zoneFilter, setZoneFilter] = useState<ZoneId | 'ALL'>('ALL');
  const [phaseFilter, setPhaseFilter] = useState<ConstructionPhase | 'ALL'>('ALL');
  const [showPreStartGhost, setShowPreStartGhost] = useState<boolean>(true);
  const [showZoneOverlays, setShowZoneOverlays] = useState<boolean>(true);
  const [showWorkBars, setShowWorkBars] = useState<boolean>(false);
  const [showSimBars, setShowSimBars] = useState<boolean>(true);
  const [season, setSeason] = useState<SeasonId>('auto');
  const [fogEnabled, setFogEnabled] = useState<boolean>(true);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [isRaining, setIsRaining] = useState<boolean>(false);
  const soundEngineRef = useRef<SoundEngine | null>(null);

  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    DEFAULT_PROJECT.scenarios[0].id
  );
  const [scenarioTrigger, setScenarioTrigger] = useState<number>(0);
  const [sequenceElapsed, setSequenceElapsed] = useState<number>(0);
  const [flowSpeedMultiplier, setFlowSpeedMultiplier] = useState<number>(1);

  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('all');
  const [cameraPresetTrigger, setCameraPresetTrigger] = useState<number>(0);

  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('inspector');
  const [selection, setSelection] = useState<SelectionTarget>(null);

  const schedule = useMemo(() => {
    try {
      return computeSchedule(project);
    } catch {
      return computeSchedule(DEFAULT_PROJECT);
    }
  }, [project]);

  const activeScenario = useMemo(() => {
    return (
      project.scenarios.find((s) => s.id === activeScenarioId) ||
      project.scenarios[0]
    );
  }, [project.scenarios, activeScenarioId]);

  const activeTasksNow = useMemo(() => {
    return schedule.tasks.filter(
      (t) => currentDay >= t.startDay && currentDay < t.endDay
    );
  }, [schedule.tasks, currentDay]);

  // 4D timeline playback loop
  useEffect(() => {
    if (!isPlaying || mode !== '4d') return;
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;
      setCurrentDay((prev) => {
        const next = prev + dt * playSpeed;
        if (next >= schedule.totalDays) {
          setIsPlaying(false);
          return schedule.totalDays;
        }
        return next;
      });
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, mode, playSpeed, schedule.totalDays]);

  // Sequence live status clock when WYŁĄCZENIE or WŁĄCZENIE is running
  const isSequenceScenario =
    mode === 'simulation' &&
    (activeScenario.kind === 'shutdown' || activeScenario.kind === 'startup');

  useEffect(() => {
    if (!isSequenceScenario) {
      setSequenceElapsed(0);
      return;
    }
    const startMs = performance.now();
    setSequenceElapsed(0);
    const intervalId = window.setInterval(() => {
      setSequenceElapsed((performance.now() - startMs) / 1000);
    }, 160);
    return () => window.clearInterval(intervalId);
  }, [isSequenceScenario, activeScenario.id, scenarioTrigger]);

  const sequenceStatusText = useMemo(() => {
    if (
      mode !== 'simulation' ||
      (activeScenario.kind !== 'shutdown' && activeScenario.kind !== 'startup')
    ) {
      return null;
    }
    const seq = evaluateSequenceState(activeScenario.kind, sequenceElapsed);
    const activeObj = seq.activeObjectId
      ? project.objects.find((o) => o.id === seq.activeObjectId)
      : undefined;
    const objLabel = seq.activeObjectId
      ? translateObjectName(
          lang,
          seq.activeObjectId,
          activeObj?.name || seq.activeObjectId,
          activeObj?.nameEn
        )
      : '';

    if (activeScenario.kind === 'shutdown') {
      if (seq.phaseTag === 'pre') return tr(lang, 'seqShutdownPre');
      if (seq.phaseTag === 'done') return tr(lang, 'seqShutdownDone');
      return `${tr(lang, 'seqShutdownStep')} ${objLabel} (${seq.completedCount}/${seq.totalSteps})`;
    }

    if (seq.phaseTag === 'pre') return tr(lang, 'seqStartupPre');
    if (seq.phaseTag === 'hold' || seq.phaseTag === 'done') {
      return tr(lang, 'seqStartupHold');
    }
    return `${tr(lang, 'seqStartupStep')} ${objLabel} (${seq.completedCount}/${seq.totalSteps})`;
  }, [
    mode,
    activeScenario.kind,
    sequenceElapsed,
    project.objects,
    lang,
  ]);

  // Keyboard shortcuts (H = hide/show dock, Space = play/pause when in 4D mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gateOpen || introActive) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((c) => !c);
      } else if (e.code === 'Space' && mode === '4d') {
        e.preventDefault();
        setIsPlaying((p) => {
          if (!p && currentDay >= schedule.totalDays) {
            setCurrentDay(0);
          }
          return !p;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gateOpen, introActive, mode, currentDay, schedule.totalDays]);

  // Initialize & dispose SoundEngine
  useEffect(() => {
    const engine = new SoundEngine();
    soundEngineRef.current = engine;
    return () => {
      engine.dispose();
      soundEngineRef.current = null;
    };
  }, []);

  // Periodic subtle ambient & work audio update
  useEffect(() => {
    if (!soundEnabled) return;
    const id = window.setInterval(() => {
      soundEngineRef.current?.update({
        mode,
        activeTasksCount: activeTasksNow.length,
        windSpeedMs: activeScenario.windSpeedMs,
        isRaining,
        selectedObjectId: selection?.type === 'object' ? selection.id : null,
        nowSec: performance.now() / 1000,
      });
    }, 350);
    return () => window.clearInterval(id);
  }, [
    soundEnabled,
    mode,
    activeTasksNow.length,
    activeScenario.windSpeedMs,
    isRaining,
    selection,
  ]);

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundEngineRef.current?.setEnabled(next);
      return next;
    });
  };

  const handleUnlockGate = () => {
    setGateOpen(false);
    setIntroProgress(0);
    setIntroActive(true);
  };

  const handleLockForTest = () => {
    setIsPlaying(false);
    setIntroActive(false);
    setDrawerOpen(false);
    setGateOpen(true);
  };

  const handleSelect3D = (target: SelectionTarget) => {
    if (gateOpen || introActive) return;
    setSelection(target);
    if (target) {
      soundEngineRef.current?.playSelectPing(target.type);
      setDrawerTab('inspector');
      setDrawerOpen(true);
    }
  };

  const handleOpenDrawerTab = (tab: DrawerTab) => {
    if (drawerOpen && drawerTab === tab) {
      setDrawerOpen(false);
    } else {
      setDrawerTab(tab);
      setDrawerOpen(true);
    }
  };

  const handleSelectCameraPreset = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    setCameraPresetTrigger((n) => n + 1);
  };

  const handleModeChange = (nextMode: AppMode) => {
    setMode(nextMode);
    if (nextMode === 'simulation') {
      setIsPlaying(false);
      setScenarioTrigger((n) => n + 1);
    }
  };

  const handleScenarioChange = (id: string) => {
    setActiveScenarioId(id);
    setScenarioTrigger((n) => n + 1);
  };

  const handleSequenceAutoSwitch = () => {
    const standardScenarios = project.scenarios.filter(
      (s) => s.kind !== 'shutdown' && s.kind !== 'startup'
    );
    const pool = standardScenarios.length > 0 ? standardScenarios : project.scenarios;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setActiveScenarioId(pick.id);
    setScenarioTrigger((n) => n + 1);
  };

  const handleApplyProjectJson = (nextProject: ProjectModel) => {
    setProject(nextProject);
    if (
      nextProject.scenarios.length > 0 &&
      !nextProject.scenarios.some((s) => s.id === activeScenarioId)
    ) {
      setActiveScenarioId(nextProject.scenarios[0].id);
    }
  };

  const handleResetDefaultProject = () => {
    setProject(DEFAULT_PROJECT);
    setActiveScenarioId(DEFAULT_PROJECT.scenarios[0].id);
  };

  const handleJumpToDay = (day: number) => {
    setMode('4d');
    setIsPlaying(false);
    setCurrentDay(Math.max(0, Math.min(schedule.totalDays, day)));
  };

  const uiVisible = !gateOpen && !introActive;

  return (
    <div className="relative w-screen h-[100dvh] overflow-hidden bg-[#0b111a] text-slate-100">
      {/* Slim 3-Zone Top Bar */}
      <header className="fixed top-0 inset-x-0 h-12 z-30 flex items-center justify-between gap-2 sm:gap-5 px-3 sm:px-5 bg-[#0e1623]/95 border-b border-slate-800">
        {/* Zone 1: H2-AW Brand Icon + Title */}
        <div className="flex items-center gap-2 min-w-0">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 32 32"
            width="26"
            height="26"
            aria-hidden="true"
            className="shrink-0 rounded-md shadow-sm"
          >
            <defs>
              <linearGradient id="hdrBgGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#0b111a" />
                <stop offset="100%" stopColor="#132236" />
              </linearGradient>
              <linearGradient id="hdrAccentGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#22c55e" />
              </linearGradient>
            </defs>
            <rect width="32" height="32" rx="6.5" fill="url(#hdrBgGrad)" />
            <rect
              x="1"
              y="1"
              width="30"
              height="30"
              rx="5.5"
              fill="none"
              stroke="url(#hdrAccentGrad)"
              strokeWidth="1.4"
              strokeOpacity="0.85"
            />
            <rect x="5" y="15.5" width="22" height="1.2" rx="0.6" fill="url(#hdrAccentGrad)" />
            <text
              x="16"
              y="12.5"
              textAnchor="middle"
              fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
              fontWeight="800"
              fontSize="9.5"
              fill="#38bdf8"
            >
              H<tspan fontSize="6.8" dy="1.5" fill="#22c55e">2</tspan>
            </text>
            <text
              x="16"
              y="26.5"
              textAnchor="middle"
              fontFamily="system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
              fontWeight="800"
              fontSize="8.8"
              letterSpacing="0.8"
              fill="#f8fafc"
            >
              AW
            </text>
          </svg>
          <span className="text-xs sm:text-sm font-semibold tracking-tight text-white truncate">
            {tr(lang, 'appTitle')}
          </span>
        </div>

        {/* Zone 2: Clean Nav Links */}
        <nav className="hidden md:flex items-center gap-5 text-xs font-medium text-slate-300 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenDrawerTab('inspector')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawerOpen && drawerTab === 'inspector'
                ? 'text-amber-400 underline underline-offset-4'
                : ''
            }`}
          >
            {tr(lang, 'navInspector')}
          </button>
          <button
            type="button"
            onClick={() => handleOpenDrawerTab('schedule')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawerOpen && drawerTab === 'schedule'
                ? 'text-amber-400 underline underline-offset-4'
                : ''
            }`}
          >
            {tr(lang, 'navSchedule')}
          </button>
          <button
            type="button"
            onClick={() => handleOpenDrawerTab('json')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawerOpen && drawerTab === 'json'
                ? 'text-amber-400 underline underline-offset-4'
                : ''
            }`}
          >
            {tr(lang, 'navJson')}
          </button>
        </nav>

        {/* Zone 3: PL/EN Switch + PWA Install + Lock Test + Sound + Mode */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Discreet PL | EN Switch */}
          <div
            className="flex items-center p-0.5 rounded-md bg-[#162133] border border-slate-700 shrink-0"
            role="group"
            aria-label="Language"
          >
            <button
              type="button"
              onClick={() => setLang('pl')}
              className={`px-1.5 py-0.5 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                lang === 'pl'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              PL
            </button>
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-1.5 py-0.5 text-[11px] font-semibold rounded transition-colors cursor-pointer ${
                lang === 'en'
                  ? 'bg-cyan-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              EN
            </button>
          </div>

          <PWAInstallButton lang={lang} />

          {/* Discreet Lock / Password Test button */}
          <button
            type="button"
            onClick={handleLockForTest}
            title={tr(lang, 'lockTest')}
            className="flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md bg-[#162133] border border-slate-700 text-slate-300 hover:text-white hover:border-slate-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Lock className="w-3 h-3 text-amber-400" />
            <span className="hidden lg:inline">{tr(lang, 'lockTest')}</span>
            <span className="hidden sm:inline lg:hidden">
              {tr(lang, 'lockTestShort')}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            title={
              soundEnabled
                ? tr(lang, 'soundOnTitle')
                : tr(lang, 'soundOffTitle')
            }
            aria-label={
              soundEnabled ? tr(lang, 'soundAriaOn') : tr(lang, 'soundAriaOff')
            }
            className={`flex items-center justify-center w-8 h-8 rounded-md border transition-colors cursor-pointer ${
              soundEnabled
                ? 'bg-[#1a2b44] border-sky-500/70 text-sky-300 hover:bg-[#223656]'
                : 'bg-[#162133] border-slate-700 text-slate-400 hover:text-slate-200'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4" />
            ) : (
              <VolumeX className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              handleModeChange(mode === '4d' ? 'simulation' : '4d')
            }
            className="px-2.5 sm:px-3.5 py-1.5 text-xs font-semibold rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mode === '4d' ? tr(lang, 'modeSim') : tr(lang, 'mode4d')}
          </button>
        </div>
      </header>

      {/* Top-left network legend + author credit */}
      {uiVisible && (
        <div className="fixed top-14 left-4 z-10 pointer-events-none hidden sm:flex flex-col items-start gap-1 px-3 py-1.5 rounded-lg bg-[#0e1623]/90 border border-slate-800/90 text-[11px] text-slate-300">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-green-500 inline-block" />
              <span>{tr(lang, 'legendPower')}</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-sky-500 inline-block" />
              <span>{tr(lang, 'legendWater')}</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-cyan-400 inline-block" />
              <span>{tr(lang, 'legendH2')}</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-red-500 inline-block" />
              <span>{tr(lang, 'legendHeat')}</span>
            </span>
            <span className="text-slate-600">·</span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-orange-500 inline-block" />
              <span>{tr(lang, 'legendCool')}</span>
            </span>
          </div>
          <div
            className="text-slate-400 tracking-wide leading-tight"
            style={{ fontSize: '0.8em' }}
          >
            {tr(lang, 'authorCredit')}
          </div>
        </div>
      )}

      {/* Full-screen 3D WebGL Viewport */}
      <main className="w-full h-full pt-12">
        <EnergyIslandViewport
          lang={lang}
          project={project}
          computedTasks={schedule.tasks}
          mode={mode}
          currentDay={currentDay}
          activeScenario={activeScenario}
          scenarioTrigger={scenarioTrigger}
          onSequenceAutoSwitch={handleSequenceAutoSwitch}
          zoneFilter={zoneFilter}
          phaseFilter={phaseFilter}
          showPreStartGhost={showPreStartGhost}
          showZoneOverlays={showZoneOverlays}
          showWorkBars={showWorkBars}
          showSimBars={showSimBars}
          season={season}
          fogEnabled={fogEnabled}
          introActive={introActive}
          onIntroProgress={setIntroProgress}
          onIntroComplete={() => setIntroActive(false)}
          flowSpeedMultiplier={flowSpeedMultiplier}
          cameraPreset={cameraPreset}
          cameraPresetTrigger={cameraPresetTrigger}
          selection={selection}
          onSelect={handleSelect3D}
          onWeatherChange={setIsRaining}
          onUfoFlyover={() => soundEngineRef.current?.playUfoShimmer()}
          onSheepClick={() => soundEngineRef.current?.playSheepBleat()}
          onVehicleHorn={() => soundEngineRef.current?.playVehicleHorn()}
        />
      </main>

      {/* Collapsible Bottom Control Dock */}
      {uiVisible && (
        <BottomDock
          lang={lang}
          drawerOpen={drawerOpen}
          sequenceStatusText={sequenceStatusText}
          collapsed={dockCollapsed}
          onToggleCollapse={() => setDockCollapsed((c) => !c)}
          mode={mode}
          onModeChange={handleModeChange}
          startDate={project.startDate}
          endDate={schedule.endDate}
          totalDays={schedule.totalDays}
          currentDay={currentDay}
          onDayChange={(d) => {
            setIsPlaying(false);
            setCurrentDay(d);
          }}
          isPlaying={isPlaying}
          onTogglePlay={() => {
            setIsPlaying((p) => {
              if (!p && currentDay >= schedule.totalDays) {
                setCurrentDay(0);
              }
              return !p;
            });
          }}
          playSpeedDaysPerSec={playSpeed}
          onPlaySpeedChange={setPlaySpeed}
          zoneFilter={zoneFilter}
          onZoneFilterChange={setZoneFilter}
          phaseFilter={phaseFilter}
          onPhaseFilterChange={setPhaseFilter}
          showPreStartGhost={showPreStartGhost}
          onTogglePreStartGhost={() => setShowPreStartGhost((v) => !v)}
          showZoneOverlays={showZoneOverlays}
          onToggleZoneOverlays={() => setShowZoneOverlays((v) => !v)}
          showWorkBars={showWorkBars}
          onToggleWorkBars={() => setShowWorkBars((v) => !v)}
          showSimBars={showSimBars}
          onToggleSimBars={() => setShowSimBars((v) => !v)}
          season={season}
          onSeasonChange={setSeason}
          fogEnabled={fogEnabled}
          onToggleFog={() => setFogEnabled((f) => !f)}
          activeTasksNow={activeTasksNow}
          scenarios={project.scenarios}
          activeScenarioId={activeScenario.id}
          onScenarioChange={handleScenarioChange}
          flowSpeedMultiplier={flowSpeedMultiplier}
          onFlowSpeedChange={setFlowSpeedMultiplier}
          cameraPreset={cameraPreset}
          onSelectCameraPreset={handleSelectCameraPreset}
        />
      )}

      {/* On-Demand Slide-Over Engineering Drawer */}
      {uiVisible && (
        <SideDrawer
          lang={lang}
          open={drawerOpen}
          onClose={() => setDrawerOpen(false)}
          activeTab={drawerTab}
          onTabChange={setDrawerTab}
          project={project}
          computedTasks={schedule.tasks}
          totalDays={schedule.totalDays}
          mode={mode}
          currentDay={currentDay}
          activeScenario={activeScenario}
          selection={selection}
          onSelect={setSelection}
          onJumpToDay={handleJumpToDay}
          onApplyProjectJson={handleApplyProjectJson}
          onResetDefaultProject={handleResetDefaultProject}
        />
      )}

      {/* 5-second Animated Intro Overlay */}
      {introActive && !gateOpen && (
        <IntroOverlay
          lang={lang}
          progress={introProgress}
          onSkip={() => setIntroActive(false)}
        />
      )}

      {/* Welcome / Password Gate Overlay with B&W Snowing TV Effect */}
      {gateOpen && (
        <AccessGateOverlay
          lang={lang}
          onLangChange={setLang}
          onUnlock={handleUnlockGate}
        />
      )}
    </div>
  );
}

