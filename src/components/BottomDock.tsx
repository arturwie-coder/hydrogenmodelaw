import React from 'react';
import {
  Activity,
  BarChart3,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  CloudFog,
  CloudRain,
  Eye,
  Layers,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Zap,
} from 'lucide-react';
import {
  AppMode,
  CameraPresetId,
  ComputedTask,
  ConstructionPhase,
  ScenarioDef,
  SeasonId,
  ZoneId,
} from '../types/bim';
import {
  addDaysToIso,
  diffDaysIso,
  formatPlDate,
  getSeasonFromIsoDate,
} from '../engine/scheduler';
import {
  Lang,
  tr,
  translatePhase,
  translateScenarioName,
  translateScenarioSummary,
  translateTaskName,
} from '../i18n/translations';

interface Props {
  lang: Lang;
  drawerOpen: boolean;
  sequenceStatusText: string | null;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  startDate: string;
  endDate: string;
  totalDays: number;
  currentDay: number;
  onDayChange: (day: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  playSpeedDaysPerSec: number;
  onPlaySpeedChange: (speed: number) => void;
  zoneFilter: ZoneId | 'ALL';
  onZoneFilterChange: (zone: ZoneId | 'ALL') => void;
  phaseFilter: ConstructionPhase | 'ALL';
  onPhaseFilterChange: (phase: ConstructionPhase | 'ALL') => void;
  showPreStartGhost: boolean;
  onTogglePreStartGhost: () => void;
  showZoneOverlays: boolean;
  onToggleZoneOverlays: () => void;
  showWorkBars: boolean;
  onToggleWorkBars: () => void;
  showSimBars: boolean;
  onToggleSimBars: () => void;
  season: SeasonId;
  onSeasonChange: (season: SeasonId) => void;
  fogEnabled: boolean;
  onToggleFog: () => void;
  activeTasksNow: ComputedTask[];
  scenarios: ScenarioDef[];
  activeScenarioId: string;
  onScenarioChange: (id: string) => void;
  flowSpeedMultiplier: number;
  onFlowSpeedChange: (mult: number) => void;
  cameraPreset: CameraPresetId;
  onSelectCameraPreset: (preset: CameraPresetId) => void;
}

const PHASES: (ConstructionPhase | 'ALL')[] = [
  'ALL',
  'Budowlanka',
  'Technologia',
  'Elektryczne + Sygnałowe',
  'Rozruch na zimno',
  'Rozruch na gorąco',
  'Odbiór i przekazanie',
];

const ZONES: (ZoneId | 'ALL')[] = ['ALL', 'A', 'B', 'C', 'D', 'E', 'F'];

export const BottomDock: React.FC<Props> = ({
  lang,
  drawerOpen,
  sequenceStatusText,
  collapsed,
  onToggleCollapse,
  mode,
  onModeChange,
  startDate,
  endDate,
  totalDays,
  currentDay,
  onDayChange,
  isPlaying,
  onTogglePlay,
  playSpeedDaysPerSec,
  onPlaySpeedChange,
  zoneFilter,
  onZoneFilterChange,
  phaseFilter,
  onPhaseFilterChange,
  showPreStartGhost,
  onTogglePreStartGhost,
  showZoneOverlays,
  onToggleZoneOverlays,
  showWorkBars,
  onToggleWorkBars,
  showSimBars,
  onToggleSimBars,
  season,
  onSeasonChange,
  fogEnabled,
  onToggleFog,
  activeTasksNow,
  scenarios,
  activeScenarioId,
  onScenarioChange,
  flowSpeedMultiplier,
  onFlowSpeedChange,
  cameraPreset,
  onSelectCameraPreset,
}) => {
  const currentIso = addDaysToIso(startDate, Math.round(currentDay));
  const autoSeason = mode === '4d' ? getSeasonFromIsoDate(currentIso) : 'summer';
  const seasonLabelMap: Record<Exclude<SeasonId, 'auto' | 'off'>, string> = {
    spring: tr(lang, 'seasonSpring'),
    summer: tr(lang, 'seasonSummer'),
    autumn: tr(lang, 'seasonAutumn'),
    winter: tr(lang, 'seasonWinter'),
  };

  const cameraLabels: { id: CameraPresetId; label: string }[] = [
    { id: 'all', label: tr(lang, 'camAll') },
    { id: 'h2_hrs', label: tr(lang, 'camH2Hrs') },
    { id: 'office_factory', label: tr(lang, 'camOfficeFactory') },
    { id: 'oze', label: tr(lang, 'camOze') },
  ];

  const currentScenario =
    scenarios.find((s) => s.id === activeScenarioId) || scenarios[0];

  const ozeMw =
    (currentScenario?.objectTelemetry.wind_turbine?.powerMw || 0) +
    (currentScenario?.objectTelemetry.pv_field?.powerMw || 0);
  const demandMw = Math.abs(
    (currentScenario?.objectTelemetry.factory_plant?.powerMw || 0) +
      (currentScenario?.objectTelemetry.office_building?.powerMw || 0) +
      (currentScenario?.objectTelemetry.electrolyzer?.powerMw || 0)
  );

  const renderTimelineControls = () => (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 min-w-0">
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onTogglePlay}
          className="flex items-center justify-center w-9 h-9 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer shrink-0"
          title={isPlaying ? tr(lang, 'pauseTitle') : tr(lang, 'playTitle')}
        >
          {isPlaying ? (
            <Pause className="w-4 h-4" />
          ) : (
            <Play className="w-4 h-4 ml-0.5" />
          )}
        </button>
        <button
          type="button"
          onClick={() => onDayChange(0)}
          className="flex items-center justify-center w-9 h-9 rounded-lg bg-[#162133] hover:bg-[#1e2d44] text-slate-300 border border-slate-800 transition-colors cursor-pointer shrink-0"
          title={tr(lang, 'resetTitle')}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <select
          value={playSpeedDaysPerSec}
          onChange={(e) => onPlaySpeedChange(Number(e.target.value))}
          aria-label={tr(lang, 'speedAria')}
          className="h-9 px-2 text-xs font-mono-tabular bg-[#162133] text-slate-200 border border-slate-800 rounded-lg focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          <option value={2}>2 d/s</option>
          <option value={5}>5 d/s</option>
          <option value={10}>10 d/s</option>
          <option value={20}>20 d/s</option>
        </select>
      </div>

      {/* Timeline Slider */}
      <div className="flex-1 min-w-[230px] flex flex-col gap-1">
        <input
          type="range"
          min={0}
          max={totalDays}
          step={0.5}
          value={currentDay}
          onChange={(e) => onDayChange(Number(e.target.value))}
          className="bim-slider w-full"
          aria-label="4D timeline"
        />
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-[11px] font-mono-tabular text-slate-400">
          <span className="whitespace-nowrap">
            {tr(lang, 'timelineStart')} {formatPlDate(startDate)} ({tr(lang, 'dayWord')} 0)
          </span>
          <span className="text-amber-400 font-medium whitespace-nowrap">
            {tr(lang, 'dayWord')} {Math.round(currentDay)} / {totalDays} ·{' '}
            {formatPlDate(currentIso)}
          </span>
          <span className="whitespace-nowrap">
            {tr(lang, 'timelineHandover')} {formatPlDate(endDate)}
          </span>
        </div>
      </div>

      {/* Direct Date Input */}
      <div className="flex items-center gap-2 shrink-0 ml-auto sm:ml-0">
        <input
          type="date"
          min={startDate}
          max={endDate}
          value={currentIso}
          onChange={(e) => {
            if (!e.target.value) return;
            const d = Math.max(
              0,
              Math.min(totalDays, diffDaysIso(startDate, e.target.value))
            );
            onDayChange(d);
          }}
          className="h-9 px-2.5 max-w-full text-xs font-mono-tabular bg-[#162133] text-slate-200 border border-slate-800 rounded-lg focus:outline-none focus:border-amber-500"
        />
      </div>
    </div>
  );

  const renderFogToggle = () => (
    <button
      type="button"
      onClick={onToggleFog}
      title={tr(lang, 'fogTitle')}
      className={`flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
        fogEnabled
          ? 'bg-[#1b293f] border-sky-500/60 text-sky-200'
          : 'bg-[#162133] border-slate-800 text-slate-400 hover:text-slate-200'
      }`}
    >
      <CloudFog className="w-3.5 h-3.5" />
      <span>{tr(lang, 'fogLabel')}</span>
    </button>
  );

  const hasPanelBelowHandle = !collapsed || mode === '4d';

  return (
    <div
      className={`fixed bottom-3 sm:bottom-4 z-20 flex flex-col items-center pointer-events-none transition-[left,width,transform] duration-200 ${
        drawerOpen
          ? 'left-1/2 -translate-x-1/2 w-[min(1060px,calc(100vw-1rem))] md:left-4 md:translate-x-0 md:w-[min(1060px,calc(100vw-clamp(300px,33vw,400px)-2.75rem))]'
          : 'left-1/2 -translate-x-1/2 w-[min(1060px,calc(100vw-1rem))]'
      }`}
    >
      {/* Collapse / Expand Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        className={`pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-slate-200 bg-[#101927] border border-slate-700/80 hover:bg-[#172336] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
          hasPanelBelowHandle ? 'border-b-0 rounded-t-lg' : 'rounded-lg'
        }`}
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5 text-amber-400" />
            <span>{tr(lang, 'showControls')}</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
            <span>{tr(lang, 'hideControls')}</span>
          </>
        )}
      </button>

      {/* Compact 4D Timeline Bar when panel is collapsed in Budowa 4D */}
      {collapsed && mode === '4d' && (
        <div className="pointer-events-auto w-full bg-[#0e1623]/96 border border-slate-700/80 rounded-xl shadow-2xl px-3.5 py-2.5">
          {renderTimelineControls()}
        </div>
      )}

      {/* Main Dock Panel */}
      {!collapsed && (
        <div className="pointer-events-auto w-full max-h-[62dvh] overflow-y-auto bim-scroll bg-[#0e1623]/96 border border-slate-700/80 rounded-xl shadow-2xl p-3 sm:p-3.5 flex flex-col gap-3">
          {/* Row 1: Mode Switch + Camera Presets + View Toggles */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800 min-w-0">
            {/* Mode Segmented Switch */}
            <div className="flex items-center gap-1 p-1 bg-[#162133] rounded-lg border border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => onModeChange('4d')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === '4d'
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>{tr(lang, 'mode4d')}</span>
              </button>
              <button
                type="button"
                onClick={() => onModeChange('simulation')}
                className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  mode === 'simulation'
                    ? 'bg-emerald-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Zap className="w-3.5 h-3.5" />
                <span>{tr(lang, 'modeSim')}</span>
              </button>
            </div>

            {/* Camera Quick Presets */}
            <div className="flex items-center gap-1 flex-wrap min-w-0">
              <span className="text-xs text-slate-400 mr-0.5 flex items-center gap-1 shrink-0">
                <Camera className="w-3.5 h-3.5" />
                {tr(lang, 'viewLabel')}
              </span>
              {cameraLabels.map((cam) => (
                <button
                  key={cam.id}
                  type="button"
                  onClick={() => onSelectCameraPreset(cam.id)}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    cameraPreset === cam.id
                      ? 'bg-slate-200 text-slate-900'
                      : 'bg-[#162133] text-slate-300 hover:bg-[#1e2d44] hover:text-white border border-slate-800'
                  }`}
                >
                  {cam.label}
                </button>
              ))}
            </div>

            {/* Scene Layers & Prace / Media Bars Button */}
            <div className="flex items-center gap-1.5 flex-wrap min-w-0">
              {mode === '4d' ? (
                <button
                  type="button"
                  onClick={onToggleWorkBars}
                  title={tr(lang, 'btnWorksTitle')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showWorkBars
                      ? 'bg-[#2a1b3d] border-purple-500/70 text-purple-200'
                      : 'bg-[#162133] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'btnWorks')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onToggleSimBars}
                  title={tr(lang, 'btnMediaTitle')}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showSimBars
                      ? 'bg-emerald-950/80 border-emerald-500/70 text-emerald-200'
                      : 'bg-[#162133] border-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'btnMedia')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onToggleZoneOverlays}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showZoneOverlays
                    ? 'bg-[#1b293f] border-sky-500/60 text-sky-300'
                    : 'bg-[#162133] border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{tr(lang, 'btnZones')}</span>
              </button>
              {mode === '4d' && (
                <button
                  type="button"
                  onClick={onTogglePreStartGhost}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showPreStartGhost
                      ? 'bg-[#1b293f] border-amber-500/60 text-amber-300'
                      : 'bg-[#162133] border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'btnGhost')}</span>
                </button>
              )}
            </div>
          </div>

          {/* Row 2: Mode-specific controls */}
          {mode === '4d' ? (
            <div className="flex flex-col gap-2.5 min-w-0">
              {/* Timeline Playback + Slider + Date Input */}
              {renderTimelineControls()}

              {/* Filters & Active Tasks Summary */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs min-w-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <label className="flex items-center gap-1.5 text-slate-400">
                    <span>{tr(lang, 'zoneFilter')}</span>
                    <select
                      value={zoneFilter}
                      onChange={(e) =>
                        onZoneFilterChange(e.target.value as ZoneId | 'ALL')
                      }
                      className="px-2 py-1 bg-[#162133] text-slate-200 border border-slate-800 rounded-md focus:outline-none focus:border-amber-500 cursor-pointer"
                    >
                      {ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z === 'ALL'
                            ? tr(lang, 'allZones')
                            : `${tr(lang, 'zonePrefix')} ${z}`}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 text-slate-400">
                    <span>{tr(lang, 'phaseFilter')}</span>
                    <select
                      value={phaseFilter}
                      onChange={(e) =>
                        onPhaseFilterChange(
                          e.target.value as ConstructionPhase | 'ALL'
                        )
                      }
                      className="px-2 py-1 bg-[#162133] text-slate-200 border border-slate-800 rounded-md focus:outline-none focus:border-amber-500 cursor-pointer"
                    >
                      {PHASES.map((p) => (
                        <option key={p} value={p}>
                          {p === 'ALL'
                            ? tr(lang, 'allPhases')
                            : translatePhase(lang, p)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-1.5 text-slate-400">
                    <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                    <select
                      value={season}
                      onChange={(e) => onSeasonChange(e.target.value as SeasonId)}
                      aria-label="Weather"
                      className="px-2 py-1 bg-[#162133] text-slate-200 border border-slate-800 rounded-md focus:outline-none focus:border-amber-500 cursor-pointer"
                    >
                      <option value="auto">
                        {tr(lang, 'weatherAuto')} ({seasonLabelMap[autoSeason]})
                      </option>
                      <option value="off">{tr(lang, 'weatherOff')}</option>
                      <option value="spring">{tr(lang, 'weatherSpring')}</option>
                      <option value="summer">{tr(lang, 'weatherSummer')}</option>
                      <option value="autumn">{tr(lang, 'weatherAutumn')}</option>
                      <option value="winter">{tr(lang, 'weatherWinter')}</option>
                    </select>
                  </label>

                  {renderFogToggle()}
                </div>

                <div className="text-slate-300 truncate max-w-full sm:max-w-[380px]">
                  <span className="text-slate-500 mr-1.5">
                    {tr(lang, 'activeWorks')}
                  </span>
                  {activeTasksNow.length > 0 ? (
                    <span>
                      {activeTasksNow.length === 1
                        ? translateTaskName(
                            lang,
                            activeTasksNow[0].id,
                            activeTasksNow[0].name
                          )
                        : `${translateTaskName(
                            lang,
                            activeTasksNow[0].id,
                            activeTasksNow[0].name
                          )} (+${activeTasksNow.length - 1} ${tr(lang, 'otherSuffix')})`}
                    </span>
                  ) : currentDay >= totalDays ? (
                    <span className="text-emerald-400">
                      {tr(lang, 'handedOverDone')}
                    </span>
                  ) : (
                    <span>{tr(lang, 'interPhaseBreak')}</span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Simulation Mode Controls */
            <div className="flex flex-col gap-2.5 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  <span className="text-xs text-slate-400 mr-1">
                    {tr(lang, 'scenarioLabel')}
                  </span>
                  {scenarios.map((sc) => {
                    const isActive = sc.id === activeScenarioId;
                    const activeClass =
                      sc.kind === 'shutdown'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                        : sc.kind === 'startup'
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                          : 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        onClick={() => onScenarioChange(sc.id)}
                        className={`px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? activeClass
                            : 'bg-[#162133] border-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {translateScenarioName(lang, sc.id, sc.name, sc.nameEn)}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <label className="flex items-center gap-1.5 text-slate-400">
                    <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                    <select
                      value={season}
                      onChange={(e) => onSeasonChange(e.target.value as SeasonId)}
                      aria-label="Weather"
                      className="px-2 py-1 bg-[#162133] text-slate-200 border border-slate-800 rounded-md cursor-pointer"
                    >
                      <option value="auto">
                        {tr(lang, 'weatherAuto')} ({tr(lang, 'seasonSummer')})
                      </option>
                      <option value="off">{tr(lang, 'weatherOff')}</option>
                      <option value="spring">{tr(lang, 'weatherSpring')}</option>
                      <option value="summer">{tr(lang, 'weatherSummer')}</option>
                      <option value="autumn">{tr(lang, 'weatherAutumn')}</option>
                      <option value="winter">{tr(lang, 'weatherWinter')}</option>
                    </select>
                  </label>

                  {renderFogToggle()}

                  <div className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-slate-400" />
                    <span>{tr(lang, 'flowSpeedLabel')}</span>
                    <select
                      value={flowSpeedMultiplier}
                      onChange={(e) => onFlowSpeedChange(Number(e.target.value))}
                      className="px-2 py-1 bg-[#162133] text-slate-200 border border-slate-800 rounded-md cursor-pointer"
                    >
                      <option value={0.5}>0.5x</option>
                      <option value={1}>1.0x</option>
                      <option value={2}>2.0x</option>
                    </select>
                  </div>
                </div>
              </div>

              {sequenceStatusText && (
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium ${
                    currentScenario?.kind === 'shutdown'
                      ? 'bg-rose-950/45 border-rose-500/50 text-rose-200'
                      : 'bg-amber-950/45 border-amber-500/50 text-amber-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 animate-pulse ${
                      currentScenario?.kind === 'shutdown'
                        ? 'bg-rose-400'
                        : 'bg-amber-400'
                    }`}
                  />
                  <span className="truncate">{sequenceStatusText}</span>
                </div>
              )}

              {currentScenario && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-0.5 min-w-0">
                  <p className="text-slate-300 truncate max-w-full sm:max-w-[520px]">
                    {translateScenarioSummary(
                      lang,
                      currentScenario.id,
                      currentScenario.summary,
                      currentScenario.summaryEn
                    )}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 font-mono-tabular text-slate-300 shrink-0">
                    <span>
                      {tr(lang, 'windLabel')}{' '}
                      <strong className="text-amber-300">
                        {currentScenario.windSpeedMs.toFixed(1)} m/s
                      </strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      {tr(lang, 'ozeLabel')}{' '}
                      <strong className="text-emerald-300">
                        {ozeMw.toFixed(2)} MW
                      </strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      {tr(lang, 'demandLabel')}{' '}
                      <strong className="text-sky-300">
                        {demandMw.toFixed(2)} MW
                      </strong>
                    </span>
                    <span className="text-slate-600">·</span>
                    <span>
                      {tr(lang, 'gridLabel')}{' '}
                      <strong
                        className={
                          currentScenario.islandMode
                            ? 'text-amber-300'
                            : currentScenario.gridImportExportMw >= 0
                              ? 'text-emerald-300'
                              : 'text-rose-300'
                        }
                      >
                        {currentScenario.islandMode
                          ? tr(lang, 'gridIsland')
                          : currentScenario.gridImportExportMw >= 0
                            ? `+${currentScenario.gridImportExportMw.toFixed(2)} MW ${tr(lang, 'gridExport')}`
                            : `${currentScenario.gridImportExportMw.toFixed(2)} MW ${tr(lang, 'gridImport')}`}
                      </strong>
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

