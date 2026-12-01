import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Code2,
  Download,
  FileText,
  GanttChart,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import {
  AppMode,
  ComputedTask,
  ConstructionPhase,
  ProjectModel,
  ScenarioDef,
  SelectionTarget,
} from '../types/bim';
import {
  computeObject4DStates,
  computeObjectMediaBalances,
  formatPlDate,
  getPipe4DStatus,
} from '../engine/scheduler';
import { normalizeProjectJson } from '../engine/projectNormalizer';
import {
  Lang,
  tr,
  translateMediaShort,
  translateNetworkName,
  translateObjectCapacity,
  translateObjectCategory,
  translateObjectDescription,
  translateObjectName,
  translatePhase,
  translatePipeMedium,
  translatePipeName,
  translateScenarioName,
  translateTaskName,
  translateTelemetryText,
} from '../i18n/translations';

const PHASE_PROGRESS_UI: {
  phase: ConstructionPhase;
  barClass: string;
  dotColor: string;
  isPulsing?: boolean;
}[] = [
  { phase: 'Budowlanka', barClass: 'bg-orange-500', dotColor: '#f97316' },
  { phase: 'Technologia', barClass: 'bg-blue-500', dotColor: '#3b82f6' },
  { phase: 'Elektryczne + Sygnałowe', barClass: 'bg-green-500', dotColor: '#22c55e' },
  { phase: 'Rozruch na zimno', barClass: 'bg-yellow-500', dotColor: '#eab308' },
  { phase: 'Rozruch na gorąco', barClass: 'bg-red-500', dotColor: '#ef4444' },
  {
    phase: 'Odbiór i przekazanie',
    barClass: 'bg-purple-500 progress-purple-pulse',
    dotColor: '#a855f7',
    isPulsing: true,
  },
];

export type DrawerTab = 'inspector' | 'schedule' | 'json';

interface Props {
  lang: Lang;
  open: boolean;
  onClose: () => void;
  activeTab: DrawerTab;
  onTabChange: (tab: DrawerTab) => void;
  project: ProjectModel;
  computedTasks: ComputedTask[];
  totalDays: number;
  mode: AppMode;
  currentDay: number;
  activeScenario: ScenarioDef;
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onJumpToDay: (day: number) => void;
  onApplyProjectJson: (nextProject: ProjectModel) => void;
  onResetDefaultProject: () => void;
}

export const SideDrawer: React.FC<Props> = ({
  lang,
  open,
  onClose,
  activeTab,
  onTabChange,
  project,
  computedTasks,
  totalDays,
  mode,
  currentDay,
  activeScenario,
  selection,
  onSelect,
  onJumpToDay,
  onApplyProjectJson,
  onResetDefaultProject,
}) => {
  const [jsonText, setJsonText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [jsonSavedMsg, setJsonSavedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setJsonText(JSON.stringify(project, null, 2));
    setJsonError(null);
  }, [project]);

  if (!open) return null;

  const objStates = computeObject4DStates(
    currentDay,
    computedTasks,
    project.objects
  );

  const selectedObj =
    selection?.type === 'object'
      ? project.objects.find((o) => o.id === selection.id)
      : undefined;

  const selectedPipe =
    selection?.type === 'pipe'
      ? project.pipes.find((p) => p.id === selection.id)
      : undefined;

  const handleApplyJson = () => {
    try {
      const raw = JSON.parse(jsonText);
      const normalized = normalizeProjectJson(raw);
      setJsonError(null);
      onApplyProjectJson(normalized);
      setJsonSavedMsg(tr(lang, 'jsonApplied'));
      setTimeout(() => setJsonSavedMsg(null), 2500);
    } catch (err) {
      setJsonError(
        err instanceof Error ? `JSON: ${err.message}` : 'Invalid JSON'
      );
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(project, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wyspa_energetyczna_bim4d.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleUploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setJsonText(reader.result);
        try {
          const raw = JSON.parse(reader.result);
          const normalized = normalizeProjectJson(raw);
          onApplyProjectJson(normalized);
          setJsonError(null);
          setJsonSavedMsg(tr(lang, 'jsonUploaded'));
          setTimeout(() => setJsonSavedMsg(null), 2500);
        } catch (err) {
          setJsonError(
            err instanceof Error ? err.message : 'JSON load error'
          );
        }
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <aside className="fixed top-14 right-3 sm:right-4 bottom-16 md:bottom-4 w-[min(400px,92vw)] md:w-[clamp(300px,33vw,400px)] z-20 bg-[#0e1623]/97 border border-slate-700/80 rounded-xl shadow-2xl flex flex-col overflow-hidden">
      {/* Header + Tabs */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-[#121c2d]">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onTabChange('inspector')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'inspector'
                ? 'bg-slate-200 text-slate-900'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{tr(lang, 'tabInspector')}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('schedule')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'schedule'
                ? 'bg-slate-200 text-slate-900'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <GanttChart className="w-3.5 h-3.5" />
            <span>{tr(lang, 'tabSchedule')}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('json')}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'json'
                ? 'bg-slate-200 text-slate-900'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{tr(lang, 'tabJson')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          aria-label={tr(lang, 'closePanel')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto bim-scroll p-4">
        {activeTab === 'inspector' && (
          <div className="flex flex-col gap-4">
            {!selectedObj && !selectedPipe && (
              <div className="text-sm text-slate-400 space-y-3">
                <p>{tr(lang, 'inspectorPrompt')}</p>
                <div className="border-t border-slate-800 pt-3">
                  <div className="text-xs font-medium text-slate-300 mb-2">
                    {tr(lang, 'quickSelectObj')} ({project.objects.length})
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {project.objects.map((o) => (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => onSelect({ type: 'object', id: o.id })}
                        className="flex items-center justify-between px-3 py-2 text-left text-xs bg-[#152031] hover:bg-[#1b2a40] border border-slate-800 rounded-lg transition-colors cursor-pointer"
                      >
                        <span className="text-slate-200 font-medium truncate">
                          {translateObjectName(lang, o.id, o.name, o.nameEn)}
                        </span>
                        <span className="font-mono-tabular text-slate-400 shrink-0 ml-2">
                          {tr(lang, 'zonePrefix')} {o.zone}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {selectedObj && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                    <span>
                      {tr(lang, 'zonePrefix')} {selectedObj.zone}
                    </span>
                    <span>·</span>
                    <span>
                      {translateObjectCategory(
                        lang,
                        selectedObj.id,
                        selectedObj.category,
                        selectedObj.categoryEn
                      )}
                    </span>
                    <span>·</span>
                    <span className="font-mono-tabular">{selectedObj.code}</span>
                  </div>
                  <h3 className="text-base font-semibold text-white mt-1">
                    {translateObjectName(
                      lang,
                      selectedObj.id,
                      selectedObj.name,
                      selectedObj.nameEn
                    )}
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed mt-1.5">
                    {translateObjectDescription(
                      lang,
                      selectedObj.id,
                      selectedObj.description,
                      selectedObj.descriptionEn
                    )}
                  </p>
                </div>

                {/* Geometry & Specs */}
                <div className="grid grid-cols-2 gap-2 p-3 bg-[#131d2d] border border-slate-800 rounded-lg text-xs">
                  <div>
                    <div className="text-slate-500">{tr(lang, 'posLabel')}</div>
                    <div className="font-mono-tabular text-slate-200 mt-0.5">
                      {selectedObj.position.join(' / ')} m
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">{tr(lang, 'dimsLabel')}</div>
                    <div className="font-mono-tabular text-slate-200 mt-0.5">
                      {selectedObj.dimensions.join(' × ')} m
                    </div>
                  </div>
                  {selectedObj.nominalCapacity && (
                    <div className="col-span-2 pt-1 border-t border-slate-800/80">
                      <div className="text-slate-500">
                        {tr(lang, 'nominalLabel')}
                      </div>
                      <div className="font-mono-tabular text-amber-300 mt-0.5">
                        {translateObjectCapacity(
                          lang,
                          selectedObj.id,
                          selectedObj.nominalCapacity,
                          selectedObj.nominalCapacityEn
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* 6 Phase Progress Bars vs 5 Network Media Balance Bars */}
                {mode === '4d' ? (
                  <div className="p-3 bg-[#131d2d] border border-slate-800 rounded-lg space-y-2.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-400">
                        {tr(lang, 'currentPhaseLabel')} ({tr(lang, 'dayWord')}{' '}
                        {Math.round(currentDay)}):
                      </span>
                      <span className="font-semibold text-amber-300 text-right">
                        {translatePhase(
                          lang,
                          objStates[selectedObj.id]?.phase || ''
                        )}
                      </span>
                    </div>

                    <div className="space-y-2 pt-1 border-t border-slate-800/80">
                      {PHASE_PROGRESS_UI.map((item) => {
                        const rawPct =
                          objStates[selectedObj.id]?.phaseProgress[item.phase] ?? 0;
                        const pct = Math.round(rawPct);
                        return (
                          <div key={item.phase} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-slate-200">
                                <span
                                  className="w-2 h-2 rounded-xs inline-block shrink-0"
                                  style={{ backgroundColor: item.dotColor }}
                                />
                                <span>{translatePhase(lang, item.phase)}</span>
                              </span>
                              <span className="font-mono-tabular text-slate-300 font-medium">
                                {pct}%
                              </span>
                            </div>
                            <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800/80">
                              <div
                                className={`h-full rounded-full transition-all duration-150 ${item.barClass}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#131d2d] border border-slate-800 rounded-lg space-y-2.5">
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="text-slate-400">
                        {tr(lang, 'mediaBalanceHeader')}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                        {tr(lang, 'mediaBalanceDir')}
                      </span>
                    </div>

                    <div className="space-y-2 pt-1 border-t border-slate-800/80">
                      {computeObjectMediaBalances(
                        selectedObj.id,
                        activeScenario,
                        lang
                      ).map((item) => {
                        const absPct = Math.round(
                          Math.abs(item.normalized) * 50
                        );
                        const isProd = item.normalized >= 0;
                        return (
                          <div key={item.network} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-slate-200">
                                <span
                                  className="w-2 h-2 rounded-xs inline-block shrink-0"
                                  style={{ backgroundColor: item.color }}
                                />
                                <span>
                                  {translateMediaShort(
                                    lang,
                                    item.network,
                                    item.label
                                  )}
                                </span>
                              </span>
                              <span className="font-mono-tabular text-slate-300 font-medium">
                                {item.valueLabel}
                              </span>
                            </div>
                            <div className="relative w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800/80">
                              <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-500/70 z-10" />
                              {absPct > 0 && (
                                <div
                                  className="absolute top-0 bottom-0 rounded-xs transition-all duration-150"
                                  style={{
                                    backgroundColor: item.color,
                                    left: isProd ? '50%' : `${50 - absPct}%`,
                                    width: `${absPct}%`,
                                  }}
                                />
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Mode-dependent Status */}
                {mode === '4d' ? (
                  <div className="p-3 bg-[#131d2d] border border-slate-800 rounded-lg space-y-2">
                    <div className="text-xs text-slate-400 font-medium">
                      {tr(lang, 'objectTasksHeader')}
                    </div>
                    <div className="space-y-1.5 pt-1">
                      {computedTasks
                        .filter((t) => t.objectIds.includes(selectedObj.id))
                        .map((t) => {
                          const isCurrent =
                            currentDay >= t.startDay && currentDay < t.endDay;
                          const isDone = currentDay >= t.endDay;
                          return (
                            <button
                              key={t.id}
                              type="button"
                              onClick={() => onJumpToDay(t.startDay)}
                              className={`w-full text-left px-2.5 py-2 rounded-md border text-xs transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'bg-amber-500/15 border-amber-500/60 text-amber-200'
                                  : isDone
                                    ? 'bg-emerald-500/10 border-emerald-700/40 text-emerald-300'
                                    : 'bg-[#172336] border-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <div className="flex items-center justify-between font-medium">
                                <span>{translatePhase(lang, t.phase)}</span>
                                <span className="font-mono-tabular">
                                  D{t.startDay}–D{t.endDay} ({t.durationDays}d)
                                </span>
                              </div>
                              <div className="text-[11px] font-mono-tabular opacity-80 mt-0.5">
                                {formatPlDate(t.startDate)} →{' '}
                                {formatPlDate(t.endDate)}
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 bg-[#131d2d] border border-slate-800 rounded-lg space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-400">
                        {tr(lang, 'scenarioPrefix')}{' '}
                        {translateScenarioName(
                          lang,
                          activeScenario.id,
                          activeScenario.name,
                          activeScenario.nameEn
                        )}
                      </span>
                      <span className="text-emerald-300 font-medium text-right">
                        {activeScenario.objectTelemetry[selectedObj.id]
                          ?.statusLabel
                          ? translateTelemetryText(
                              lang,
                              activeScenario.objectTelemetry[selectedObj.id]
                                .statusLabel,
                              activeScenario.objectTelemetry[selectedObj.id]
                                .statusLabelEn
                            )
                          : tr(lang, 'continuousOp')}
                      </span>
                    </div>
                    {activeScenario.objectTelemetry[selectedObj.id] && (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 font-mono-tabular">
                        <div>
                          <span className="text-slate-500">
                            {tr(lang, 'powerBalance')}{' '}
                          </span>
                          <span className="text-slate-100">
                            {activeScenario.objectTelemetry[selectedObj.id]
                              .powerMw > 0
                              ? '+'
                              : ''}
                            {activeScenario.objectTelemetry[
                              selectedObj.id
                            ].powerMw.toFixed(2)}{' '}
                            MW
                          </span>
                        </div>
                        {activeScenario.objectTelemetry[selectedObj.id]
                          .h2KgPerHour !== undefined && (
                          <div>
                            <span className="text-slate-500">
                              {tr(lang, 'h2Label')}{' '}
                            </span>
                            <span className="text-emerald-300">
                              {
                                activeScenario.objectTelemetry[selectedObj.id]
                                  .h2KgPerHour
                              }{' '}
                              kg/h
                            </span>
                          </div>
                        )}
                        {activeScenario.objectTelemetry[selectedObj.id]
                          .socPercent !== undefined && (
                          <div>
                            <span className="text-slate-500">
                              {tr(lang, 'socLabel')}{' '}
                            </span>
                            <span className="text-amber-300">
                              {
                                activeScenario.objectTelemetry[selectedObj.id]
                                  .socPercent
                              }
                              %
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Linked utility routes */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-400">
                    {tr(lang, 'linkedPipes')}
                  </div>
                  {project.pipes
                    .filter(
                      (p) =>
                        p.fromObject === selectedObj.id ||
                        p.toObject === selectedObj.id
                    )
                    .map((p) => {
                      const pf = activeScenario.pipeFlows[p.id];
                      const pipeLabel = pf?.rateLabel
                        ? translateTelemetryText(lang, pf.rateLabel, pf.rateLabelEn)
                        : translatePipeMedium(lang, p.id, p.mediumLabel, p.mediumLabelEn);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onSelect({ type: 'pipe', id: p.id })}
                          className="w-full flex items-center justify-between px-2.5 py-2 text-left text-xs bg-[#131d2d] hover:bg-[#1a273d] border border-slate-800 rounded-md transition-colors cursor-pointer"
                        >
                          <span className="text-slate-200 truncate">
                            {translatePipeName(lang, p.id, p.name)}
                          </span>
                          <span className="text-[11px] font-mono-tabular text-slate-400 ml-2 shrink-0">
                            {pipeLabel}
                          </span>
                        </button>
                      );
                    })}
                </div>
              </div>
            )}

            {selectedPipe && (
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-slate-400">
                    {translateNetworkName(lang, selectedPipe.network)} · DN{' '}
                    {selectedPipe.diameterMm} mm
                  </div>
                  <h3 className="text-base font-semibold text-white mt-1">
                    {translatePipeName(lang, selectedPipe.id, selectedPipe.name)}
                  </h3>
                  <p className="text-xs text-slate-300 mt-1">
                    Medium:{' '}
                    {translatePipeMedium(
                      lang,
                      selectedPipe.id,
                      selectedPipe.mediumLabel,
                      selectedPipe.mediumLabelEn
                    )}
                  </p>
                </div>

                <div className="p-3 bg-[#131d2d] border border-slate-800 rounded-lg space-y-2 text-xs">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">{tr(lang, 'sourceObj')}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onSelect({ type: 'object', id: selectedPipe.fromObject })
                      }
                      className="text-sky-300 hover:underline cursor-pointer text-right"
                    >
                      {translateObjectName(
                        lang,
                        selectedPipe.fromObject,
                        project.objects.find(
                          (o) => o.id === selectedPipe.fromObject
                        )?.name || selectedPipe.fromObject,
                        project.objects.find(
                          (o) => o.id === selectedPipe.fromObject
                        )?.nameEn
                      )}
                    </button>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">{tr(lang, 'targetObj')}</span>
                    <button
                      type="button"
                      onClick={() =>
                        onSelect({ type: 'object', id: selectedPipe.toObject })
                      }
                      className="text-sky-300 hover:underline cursor-pointer text-right"
                    >
                      {translateObjectName(
                        lang,
                        selectedPipe.toObject,
                        project.objects.find(
                          (o) => o.id === selectedPipe.toObject
                        )?.name || selectedPipe.toObject,
                        project.objects.find(
                          (o) => o.id === selectedPipe.toObject
                        )?.nameEn
                      )}
                    </button>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">
                      {tr(lang, 'installPhaseLabel')}
                    </span>
                    <span className="text-slate-200">
                      {translatePhase(lang, selectedPipe.installPhase)}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-400">
                      {tr(lang, 'scenarioStatusLabel')}
                    </span>
                    <span className="font-mono-tabular text-emerald-300">
                      {activeScenario.pipeFlows[selectedPipe.id]?.active
                        ? translateTelemetryText(
                            lang,
                            activeScenario.pipeFlows[selectedPipe.id].rateLabel,
                            activeScenario.pipeFlows[selectedPipe.id].rateLabelEn
                          )
                        : tr(lang, 'noFlow')}
                    </span>
                  </div>
                  {mode === '4d' && (
                    <div className="flex justify-between border-t border-slate-800 pt-2">
                      <span className="text-slate-400">
                        {tr(lang, 'installProgress4d')}
                      </span>
                      <span className="font-mono-tabular text-amber-300">
                        {Math.round(
                          getPipe4DStatus(selectedPipe, currentDay, computedTasks)
                            .progress * 100
                        )}
                        %
                      </span>
                    </div>
                  )}
                </div>

                <div className="p-3 bg-[#131d2d] border border-slate-800 rounded-lg text-xs">
                  <div className="text-slate-400 mb-1.5">
                    {tr(lang, 'waypointsLabel')}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-slate-300 space-y-1">
                    {selectedPipe.points.map((pt, idx) => (
                      <div key={idx}>
                        P{idx + 1}: [{pt.join(', ')}]
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                {tr(lang, 'cpmSchedule')} ({computedTasks.length}{' '}
                {tr(lang, 'tasksCount')})
              </span>
              <span className="font-mono-tabular text-slate-200">
                {tr(lang, 'totalWord')} {totalDays} {tr(lang, 'daysShort')}
              </span>
            </div>

            <div className="space-y-1.5">
              {computedTasks.map((t) => {
                const leftPct = (t.startDay / Math.max(1, totalDays)) * 100;
                const widthPct = Math.max(
                  2,
                  (t.durationDays / Math.max(1, totalDays)) * 100
                );
                const isActive =
                  currentDay >= t.startDay && currentDay < t.endDay;
                const isDone = currentDay >= t.endDay;

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onJumpToDay(t.startDay)}
                    className={`w-full text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-amber-500/15 border-amber-500/60'
                        : 'bg-[#131d2d] border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-slate-200 font-medium truncate">
                        {translateTaskName(lang, t.id, t.name)}
                      </span>
                      <span className="font-mono-tabular text-[11px] text-slate-400 shrink-0">
                        {t.durationDays}d
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-slate-400 mt-0.5">
                      <span>
                        {t.zone === 'GLOBAL'
                          ? tr(lang, 'wholeIsland')
                          : `${tr(lang, 'zonePrefix')} ${t.zone}`}{' '}
                        · {translatePhase(lang, t.phase)}
                      </span>
                      <span>
                        {formatPlDate(t.startDate)} – {formatPlDate(t.endDate)}
                      </span>
                    </div>
                    {/* Mini Gantt bar */}
                    <div className="w-full h-1.5 bg-slate-800 rounded-full mt-1.5 relative overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isDone
                            ? 'bg-emerald-500'
                            : isActive
                              ? 'bg-amber-400'
                              : 'bg-sky-500/70'
                        }`}
                        style={{
                          marginLeft: `${leftPct}%`,
                          width: `${widthPct}%`,
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'json' && (
          <div className="flex flex-col h-full gap-3">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleApplyJson}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 rounded-md transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'applyJson')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#162133] hover:bg-[#1e2d44] text-slate-200 border border-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'downloadJson')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-[#162133] hover:bg-[#1e2d44] text-slate-200 border border-slate-700 rounded-md transition-colors cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{tr(lang, 'uploadJson')}</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleUploadFile}
                  className="hidden"
                />
              </div>

              <button
                type="button"
                onClick={onResetDefaultProject}
                className="flex items-center gap-1 px-2 py-1.5 text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{tr(lang, 'defaultJson')}</span>
              </button>
            </div>

            {jsonError && (
              <div className="p-2.5 text-xs bg-rose-950/70 border border-rose-700/60 text-rose-200 rounded-md">
                {jsonError}
              </div>
            )}
            {jsonSavedMsg && (
              <div className="p-2 text-xs bg-emerald-950/70 border border-emerald-700/60 text-emerald-200 rounded-md">
                {jsonSavedMsg}
              </div>
            )}

            <textarea
              value={jsonText}
              onChange={(e) => setJsonText(e.target.value)}
              spellCheck={false}
              className="flex-1 min-h-[380px] w-full p-3 font-mono-tabular text-[11px] leading-relaxed bg-[#080d14] text-slate-200 border border-slate-800 rounded-lg focus:outline-none focus:border-amber-500 resize-none bim-scroll"
            />
          </div>
        )}
      </div>
    </aside>
  );
};

