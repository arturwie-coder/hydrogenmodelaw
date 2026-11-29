import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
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

export default function App() {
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
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const [isRaining, setIsRaining] = useState<boolean>(false);
  const soundEngineRef = useRef<SoundEngine | null>(null);

  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    DEFAULT_PROJECT.scenarios[0].id
  );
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

  // Keyboard shortcuts (H = hide/show dock, Space = play/pause when in 4D mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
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
  }, [mode, currentDay, schedule.totalDays]);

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

  const handleSelect3D = (target: SelectionTarget) => {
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
    }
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

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#0b111a] text-slate-100">
      {/* Slim 3-Zone Top Bar */}
      <header className="fixed top-0 inset-x-0 h-12 z-30 flex items-center justify-between gap-8 px-5 bg-[#0e1623]/95 border-b border-slate-800">
        {/* Zone 1: Single-line Brand Title */}
        <div className="text-sm font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
          BIM 4D Wyspa Energetyczna
        </div>

        {/* Zone 2: Clean Nav Links */}
        <nav className="flex items-center gap-6 text-xs font-medium text-slate-300">
          <button
            type="button"
            onClick={() => handleOpenDrawerTab('inspector')}
            className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawerOpen && drawerTab === 'inspector'
                ? 'text-amber-400 underline underline-offset-4'
                : ''
            }`}
          >
            Inspektor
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
            Harmonogram 4D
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
            Model JSON
          </button>
        </nav>

        {/* Zone 3: Sound Toggle & Primary Mode Action */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleSound}
            title={
              soundEnabled
                ? 'Wyłącz dźwięk obiektów i otoczenia'
                : 'Włącz delikatne dźwięki obiektów i prac'
            }
            aria-label={soundEnabled ? 'Wyłącz dźwięk' : 'Włącz dźwięk'}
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
            className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {mode === '4d' ? 'Symulacja pracy' : 'Budowa 4D'}
          </button>
        </div>
      </header>

      {/* Subtle top-left network legend (clean unboxed text + color swatches + author line) */}
      <div className="fixed top-14 left-4 z-10 pointer-events-none hidden sm:flex flex-col items-start gap-1 px-3 py-1.5 rounded-lg bg-[#0e1623]/90 border border-slate-800/90 text-[11px] text-slate-300">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-green-500 inline-block" />
            <span>Prąd SN/nN</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-sky-500 inline-block" />
            <span>Woda</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-cyan-400 inline-block" />
            <span>Wodór H2</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-500 inline-block" />
            <span>Ciepło</span>
          </span>
          <span className="text-slate-600">·</span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-orange-500 inline-block" />
            <span>Chłód</span>
          </span>
        </div>
        <div
          className="text-slate-400 tracking-wide leading-tight"
          style={{ fontSize: '0.8em' }}
        >
          KONCEPCJA &amp; REALIZACJA: Artur Wierzbicki
        </div>
      </div>

      {/* Full-screen 3D WebGL Viewport */}
      <main className="w-full h-full pt-12">
        <EnergyIslandViewport
          project={project}
          computedTasks={schedule.tasks}
          mode={mode}
          currentDay={currentDay}
          activeScenario={activeScenario}
          zoneFilter={zoneFilter}
          phaseFilter={phaseFilter}
          showPreStartGhost={showPreStartGhost}
          showZoneOverlays={showZoneOverlays}
          showWorkBars={showWorkBars}
          showSimBars={showSimBars}
          season={season}
          flowSpeedMultiplier={flowSpeedMultiplier}
          cameraPreset={cameraPreset}
          cameraPresetTrigger={cameraPresetTrigger}
          selection={selection}
          onSelect={handleSelect3D}
          onWeatherChange={setIsRaining}
          onUfoFlyover={() => soundEngineRef.current?.playUfoShimmer()}
          onSheepClick={() => soundEngineRef.current?.playSheepBleat()}
        />
      </main>

      {/* Collapsible Bottom Control Dock */}
      <BottomDock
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
        activeTasksNow={activeTasksNow}
        scenarios={project.scenarios}
        activeScenarioId={activeScenario.id}
        onScenarioChange={setActiveScenarioId}
        flowSpeedMultiplier={flowSpeedMultiplier}
        onFlowSpeedChange={setFlowSpeedMultiplier}
        cameraPreset={cameraPreset}
        onSelectCameraPreset={handleSelectCameraPreset}
      />

      {/* On-Demand Slide-Over Engineering Drawer */}
      <SideDrawer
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
    </div>
  );
}
