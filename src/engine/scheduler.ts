import {
  BimObjectDef,
  ComputedTask,
  ConstructionPhase,
  NetworkType,
  Object4DState,
  ObjectKind,
  PhaseProgressMap,
  PipeRouteDef,
  ProjectModel,
  ScenarioDef,
  ScheduleTaskDef,
  SeasonId,
} from '../types/bim';

const MS_PER_DAY = 86_400_000;

export function addDaysToIso(startDateIso: string, days: number): string {
  const [y, m, d] = startDateIso.split('-').map(Number);
  const utc = Date.UTC(y, (m || 1) - 1, d || 1) + Math.round(days) * MS_PER_DAY;
  const dt = new Date(utc);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function diffDaysIso(startDateIso: string, targetDateIso: string): number {
  const [y1, m1, d1] = startDateIso.split('-').map(Number);
  const [y2, m2, d2] = targetDateIso.split('-').map(Number);
  const utc1 = Date.UTC(y1, (m1 || 1) - 1, d1 || 1);
  const utc2 = Date.UTC(y2, (m2 || 1) - 1, d2 || 1);
  return Math.round((utc2 - utc1) / MS_PER_DAY);
}

export function formatPlDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  if (!y || !m || !d) return iso;
  return `${d}.${m}.${y}`;
}

export function getSeasonFromIsoDate(iso: string): Exclude<SeasonId, 'auto' | 'off'> {
  const parts = iso.split('-').map(Number);
  const m = parts[1] || 3;
  const d = parts[2] || 1;
  // Astronomical/meteorological seasons in Poland
  if (m === 12 || m === 1 || m === 2 || (m === 3 && d < 18)) return 'winter';
  if (m >= 3 && m <= 5) return 'spring';
  if (m >= 6 && m <= 8) return 'summer';
  if (m >= 9 && m <= 11) return 'autumn';
  return 'spring';
}

export function computeSchedule(project: ProjectModel): {
  tasks: ComputedTask[];
  totalDays: number;
  endDate: string;
} {
  const taskMap = new Map<string, ScheduleTaskDef>();
  for (const t of project.tasks) {
    taskMap.set(t.id, t);
  }

  const memo = new Map<string, ComputedTask>();
  const visiting = new Set<string>();

  function resolve(id: string): ComputedTask {
    const cached = memo.get(id);
    if (cached) return cached;

    const def = taskMap.get(id);
    if (!def) {
      throw new Error(`Nieznane zadanie w harmonogramie: ${id}`);
    }
    if (visiting.has(id)) {
      throw new Error(`Wykryto cykl zależności przy zadaniu: ${id}`);
    }

    visiting.add(id);
    let startDay = 0;
    for (const predId of def.predecessors) {
      if (taskMap.has(predId)) {
        const pred = resolve(predId);
        if (pred.endDay > startDay) {
          startDay = pred.endDay;
        }
      }
    }
    visiting.delete(id);

    const endDay = startDay + Math.max(1, def.durationDays);
    const computed: ComputedTask = {
      ...def,
      startDay,
      endDay,
      startDate: addDaysToIso(project.startDate, startDay),
      endDate: addDaysToIso(project.startDate, endDay),
    };
    memo.set(id, computed);
    return computed;
  }

  const tasks: ComputedTask[] = [];
  let totalDays = 0;
  for (const t of project.tasks) {
    const c = resolve(t.id);
    tasks.push(c);
    if (c.endDay > totalDays) {
      totalDays = c.endDay;
    }
  }

  tasks.sort((a, b) => a.startDay - b.startDay || a.endDay - b.endDay);

  return {
    tasks,
    totalDays,
    endDate: addDaysToIso(project.startDate, totalDays),
  };
}

function calcTaskPct(task: ComputedTask | undefined, currentDay: number): number {
  if (!task) return 0;
  if (currentDay <= task.startDay) return 0;
  if (currentDay >= task.endDay) return 100;
  return Math.min(
    100,
    Math.max(0, ((currentDay - task.startDay) / Math.max(1, task.durationDays)) * 100)
  );
}

export function computeObject4DStates(
  currentDay: number,
  computedTasks: ComputedTask[],
  objects: BimObjectDef[]
): Record<ObjectKind, Object4DState> {
  const result = {} as Record<ObjectKind, Object4DState>;

  const globalHot = computedTasks.find((t) => t.phase === 'Rozruch na gorąco');
  const globalHandover = computedTasks.find((t) => t.phase === 'Odbiór i przekazanie');

  const tasksByObj = new Map<string, ComputedTask[]>();
  for (const obj of objects) {
    tasksByObj.set(obj.id, []);
  }
  for (const task of computedTasks) {
    for (const oid of task.objectIds) {
      if (oid === 'ALL_SYSTEM' || oid === 'HANDOVER') {
        for (const obj of objects) {
          if (oid === 'ALL_SYSTEM' && (obj.id === 'site_roads_prep' || obj.id === 'site_lighting')) {
            continue;
          }
          tasksByObj.get(obj.id)?.push(task);
        }
      } else {
        tasksByObj.get(oid)?.push(task);
      }
    }
  }

  for (const obj of objects) {
    const list = tasksByObj.get(obj.id) ?? [];
    const civilTask = list.find((t) => t.phase === 'Budowlanka');
    const techTask = list.find((t) => t.phase === 'Technologia');
    const elecTask = list.find((t) => t.phase === 'Elektryczne + Sygnałowe');
    const coldTask = list.find((t) => t.phase === 'Rozruch na zimno');
    const hotTask = list.find((t) => t.phase === 'Rozruch na gorąco') || globalHot;
    const handoverTask =
      list.find((t) => t.phase === 'Odbiór i przekazanie') || globalHandover;

    const isDone = (t?: ComputedTask) => (t ? currentDay >= t.endDay : false);
    const isStarted = (t?: ComputedTask) => (t ? currentDay >= t.startDay : false);
    const isActive = (t?: ComputedTask) =>
      t ? currentDay >= t.startDay && currentDay < t.endDay : false;

    const civilDone = civilTask ? isDone(civilTask) : true;
    const techDone = techTask ? isDone(techTask) : civilDone;
    const elecDone = elecTask ? isDone(elecTask) : techDone;
    const handedOver = isDone(handoverTask);

    const coldCommActive = isActive(coldTask);
    const hotCommActive = isActive(hotTask);
    const handoverActive = isActive(handoverTask);

    // 0-100% progress for all 6 phases
    // Note: site_roads_prep (only civil) and site_lighting (only elec) inherit 100% for skipped pre-stages once done or keep 0 if N/A
    const phaseProgress: PhaseProgressMap = {
      Budowlanka: civilTask ? calcTaskPct(civilTask, currentDay) : isDone(elecTask) ? 100 : 0,
      Technologia: techTask ? calcTaskPct(techTask, currentDay) : civilTask && isDone(civilTask) ? 100 : isDone(elecTask) ? 100 : 0,
      'Elektryczne + Sygnałowe': elecTask
        ? calcTaskPct(elecTask, currentDay)
        : civilTask && isDone(civilTask) && !techTask
          ? 100
          : 0,
      'Rozruch na zimno': coldTask
        ? calcTaskPct(coldTask, currentDay)
        : hotTask && currentDay >= hotTask.startDay
          ? 100
          : 0,
      'Rozruch na gorąco': calcTaskPct(hotTask, currentDay),
      'Odbiór i przekazanie': calcTaskPct(handoverTask, currentDay),
    };

    const buildTasks = [civilTask, techTask, elecTask].filter(Boolean) as ComputedTask[];
    let constructionProgress = 0;
    if (buildTasks.length > 0) {
      let totalDur = 0;
      let doneDur = 0;
      for (const bt of buildTasks) {
        totalDur += bt.durationDays;
        if (currentDay >= bt.endDay) doneDur += bt.durationDays;
        else if (currentDay > bt.startDay) doneDur += currentDay - bt.startDay;
      }
      constructionProgress = totalDur > 0 ? Math.min(1, doneDur / totalDur) : 1;
    }

    let phase: ConstructionPhase | 'Przed rozpoczęciem' | 'Zakończono' = 'Przed rozpoczęciem';
    let activeTask: ComputedTask | undefined;

    if (handedOver) {
      phase = 'Zakończono';
    } else if (handoverActive && handoverTask) {
      phase = 'Odbiór i przekazanie';
      activeTask = handoverTask;
    } else if (hotCommActive && hotTask) {
      phase = 'Rozruch na gorąco';
      activeTask = hotTask;
    } else if (coldCommActive && coldTask) {
      phase = 'Rozruch na zimno';
      activeTask = coldTask;
    } else if (isActive(elecTask)) {
      phase = 'Elektryczne + Sygnałowe';
      activeTask = elecTask;
    } else if (isActive(techTask)) {
      phase = 'Technologia';
      activeTask = techTask;
    } else if (isActive(civilTask)) {
      phase = 'Budowlanka';
      activeTask = civilTask;
    } else {
      const anyStarted = list.some((t) => isStarted(t));
      if (anyStarted) {
        if (elecDone) phase = 'Elektryczne + Sygnałowe';
        else if (techDone) phase = 'Technologia';
        else if (civilDone) phase = 'Budowlanka';
      }
    }

    const visible =
      list.some((t) => currentDay > t.startDay && t.phase !== 'Rozruch na gorąco' && t.phase !== 'Odbiór i przekazanie') ||
      (obj.id === 'site_roads_prep' && currentDay >= 0);

    result[obj.id] = {
      phase,
      constructionProgress,
      phaseProgress,
      civilDone,
      techDone,
      elecDone,
      coldCommActive,
      hotCommActive,
      handedOver,
      activeTask,
      visible,
    };
  }

  return result;
}

export function getPipe4DStatus(
  pipe: PipeRouteDef,
  currentDay: number,
  computedTasks: ComputedTask[]
): {
  installed: boolean;
  progress: number;
  commissioning: boolean;
  hotCommissioning: boolean;
  completed: boolean;
} {
  let matchTasks: ComputedTask[] = [];
  if (pipe.phaseTaskId) {
    const exact = computedTasks.find((t) => t.id === pipe.phaseTaskId);
    if (exact) matchTasks = [exact];
  }
  if (matchTasks.length === 0) {
    matchTasks = computedTasks.filter(
      (t) =>
        t.phase === pipe.installPhase &&
        (t.objectIds.includes(pipe.fromObject) || t.objectIds.includes(pipe.toObject))
    );
  }

  if (matchTasks.length === 0) {
    return {
      installed: false,
      progress: 0,
      commissioning: false,
      hotCommissioning: false,
      completed: false,
    };
  }

  const startDay = Math.min(...matchTasks.map((t) => t.startDay));
  const endDay = Math.max(...matchTasks.map((t) => t.endDay));

  const progress =
    currentDay <= startDay
      ? 0
      : currentDay >= endDay
        ? 1
        : (currentDay - startDay) / Math.max(1, endDay - startDay);

  const installed = currentDay > startDay;

  const coldTasks = computedTasks.filter(
    (t) =>
      t.phase === 'Rozruch na zimno' &&
      (t.objectIds.includes(pipe.fromObject) || t.objectIds.includes(pipe.toObject))
  );
  const commissioning = coldTasks.some(
    (t) => currentDay >= t.startDay && currentDay < t.endDay
  );

  const hotTask = computedTasks.find((t) => t.phase === 'Rozruch na gorąco');
  const hotCommissioning = hotTask
    ? currentDay >= hotTask.startDay && currentDay < hotTask.endDay
    : false;

  const handoverTask = computedTasks.find((t) => t.phase === 'Odbiór i przekazanie');
  const completed = handoverTask ? currentDay >= handoverTask.endDay : currentDay >= endDay;

  return {
    installed,
    progress,
    commissioning,
    hotCommissioning,
    completed,
  };
}

export interface MediaBalanceItem {
  network: NetworkType;
  label: string;
  color: string;
  /** Signed normalized balance in [-1, 1]: >0 Produkcja/Dostawa, <0 Zapotrzebowanie */
  normalized: number;
  valueLabel: string;
}

export function computeObjectMediaBalances(
  objId: ObjectKind,
  scenario: ScenarioDef,
  lang: 'pl' | 'en' = 'pl',
  activityFactor = 1
): MediaBalanceItem[] {
  const tele = scenario.objectTelemetry[objId];
  const clamp1 = (v: number) => Math.max(-1, Math.min(1, v));
  const act = Math.max(0, Math.min(1, activityFactor));
  const isEn = lang === 'en';
  const pMw = (tele?.powerMw ?? 0) * act;

  const wProd = isEn ? 'prod.' : 'prod.';
  const wDem = isEn ? 'dem.' : 'zap.';
  const wOut = isEn ? 'out.' : 'wyd.';
  const wRecov = isEn ? 'recov.' : 'odzysk';
  const wCompr = isEn ? 'compr.' : 'spręż.';
  const wCool = isEn ? 'cool.' : 'chłodz.';
  const wHeat = isEn ? 'heat' : 'ciepła';
  const wChilled = isEn ? 'cool.' : 'chłodu';

  let elVal = 0;
  let elText = isEn ? '0.00 MW' : '0,00 MW';
  let wVal = 0;
  let wText = '—';
  let h2Val = 0;
  let h2Text = '—';
  let heatVal = 0;
  let heatText = '—';
  let coolVal = 0;
  let coolText = '—';

  switch (objId) {
    case 'wind_turbine':
    case 'pv_field':
      elVal = clamp1(pMw / 3.4);
      elText = `+${pMw.toFixed(2)} MW ${wProd}`;
      break;

    case 'water_well': {
      elVal = act > 0.02 ? -Math.max(0.18 * act, Math.abs(pMw) / 3.4) : 0;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const w = (tele?.waterM3PerHour ?? 10) * act;
      wVal = clamp1(w / 14);
      wText = `+${w.toFixed(1)} m³/h ${wOut}`;
      break;
    }

    case 'water_treatment': {
      elVal = act > 0.02 ? -Math.max(0.18 * act, Math.abs(pMw) / 3.4) : 0;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const w = (tele?.waterM3PerHour ?? 9) * act;
      wVal = clamp1(w / 14);
      wText = `+${w.toFixed(1)} m³/h EDI`;
      break;
    }

    case 'electrolyzer': {
      elVal = clamp1(pMw / 3.4);
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const suwW = (scenario.objectTelemetry.water_treatment?.waterM3PerHour ?? 8) * act;
      wVal = -clamp1(suwW / 14);
      wText = `-${suwW.toFixed(1)} m³/h ${wDem}`;
      const h2 = Math.round((tele?.h2KgPerHour ?? 0) * act);
      h2Val = clamp1(h2 / 75);
      h2Text = `+${h2} kg/h ${wProd}`;
      if (h2 > 0) {
        heatVal = 0.35 * act;
        heatText = isEn
          ? `+${(0.45 * act).toFixed(2)} MWth ${wRecov}`
          : `+${(0.45 * act).toFixed(2).replace('.', ',')} MWth ${wRecov}`;
      }
      break;
    }

    case 'h2_compressor_dryer': {
      elVal = act > 0.02 ? -Math.max(0.22 * act, Math.abs(pMw) / 2.2) : 0;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const h2 = Math.round((tele?.h2KgPerHour ?? 0) * act);
      h2Val = clamp1(h2 / 75);
      h2Text = `+${h2} kg/h ${wCompr}`;
      coolVal = -0.24 * act;
      coolText = isEn
        ? `-${(0.08 * act).toFixed(2)} MW ${wCool}`
        : `-${(0.08 * act).toFixed(2).replace('.', ',')} MW ${wCool}`;
      break;
    }

    case 'h2_storage_main': {
      const soc = tele?.socPercent ?? 60;
      h2Val = clamp1((soc / 100) * 0.85 * Math.max(0.2, act));
      h2Text = isEn ? `${soc}% H2 buffer` : `${soc}% bufor H2`;
      break;
    }

    case 'h2_chiller_hrs':
      elVal = act > 0.02 ? -Math.max(0.2 * act, Math.abs(pMw) / 1.5) : 0;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      coolVal = 0.65 * act;
      coolText = isEn
        ? `+${Math.round(110 * act)} kW cool (-40°C)`
        : `+${Math.round(110 * act)} kW chłodu (-40°C)`;
      break;

    case 'hrs_buffer_high_p': {
      elVal = -0.14 * act;
      elText = isEn ? `${(-0.015 * act).toFixed(3)} MW ${wDem}` : '-0,015 MW zap.';
      const soc = tele?.socPercent ?? 75;
      h2Val = clamp1((soc / 100) * 0.8 * Math.max(0.2, act));
      h2Text = `${soc}% 700 bar`;
      break;
    }

    case 'hrs_dispenser': {
      elVal = act > 0.02 ? -Math.max(0.15 * act, Math.abs(pMw) / 1.5) : 0;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const h2 = Math.round((tele?.h2KgPerHour ?? 0) * act);
      h2Val = -clamp1(h2 / 48);
      h2Text = isEn ? `-${h2} kg/h fueling` : `-${h2} kg/h tankowanie`;
      coolVal = -0.35 * act;
      coolText = isEn
        ? `-${(0.06 * act).toFixed(2)} MW H2 cool`
        : `-${(0.06 * act).toFixed(2).replace('.', ',')} MW chłód H2`;
      break;
    }

    case 'fuel_cell_chp':
      elVal = pMw > 0.01 ? clamp1(pMw / 2.4) : 0;
      elText =
        pMw > 0.01
          ? `+${pMw.toFixed(2)} MW ${wProd}`
          : isEn
            ? '0.00 MW (idle)'
            : '0,00 MW (postój)';
      h2Val = pMw > 0.01 ? -0.78 * act : 0;
      h2Text = pMw > 0.01 ? `-${Math.round(95 * act)} kg/h ${wDem}` : '0 kg/h';
      heatVal = pMw > 0.01 ? 0.78 * act : 0;
      heatText =
        pMw > 0.01
          ? isEn
            ? `+${(1.4 * act).toFixed(2)} MWth ${wProd}`
            : `+${(1.4 * act).toFixed(2).replace('.', ',')} MWth ${wProd}`
          : '0 MWth';
      break;

    case 'thermal_chiller_buffers': {
      elVal = act > 0.02 ? -Math.max(0.22 * act, Math.abs(pMw) / 1.6) : 0;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const th = (tele?.thermalMw ?? 1.4) * act;
      heatVal = clamp1(th / 2.6);
      heatText = `+${(th * 0.6).toFixed(2)} MW ${wHeat}`;
      coolVal = clamp1(th / 2.8);
      coolText = `+${(th * 0.4).toFixed(2)} MW ${wChilled}`;
      break;
    }

    case 'bess_inverter_hub': {
      const soc = tele?.socPercent ?? 60;
      if (act < 0.05) {
        elVal = 0;
        elText = isEn ? `${soc}% SoC (isolated)` : `${soc}% SoC (odłączony)`;
      } else if (Math.abs(pMw) < 0.01) {
        elVal = 0.12 * act;
        elText = `${soc}% SoC (standby)`;
      } else if (pMw > 0) {
        elVal = clamp1(Math.max(0.35 * act, pMw / 1.6));
        elText = isEn
          ? `+${pMw.toFixed(2)} MW disch. (${soc}%)`
          : `+${pMw.toFixed(2)} MW rozład. (${soc}%)`;
      } else {
        elVal = -clamp1(Math.max(0.35 * act, Math.abs(pMw) / 1.6));
        elText = isEn
          ? `${pMw.toFixed(2)} MW chrg. (${soc}%)`
          : `${pMw.toFixed(2)} MW ładow. (${soc}%)`;
      }
      break;
    }

    case 'grid_connection':
      if (Math.abs(pMw) < 0.01) {
        elVal = 0;
        elText = isEn ? '0.00 MW (island/open)' : '0,00 MW (wyspa)';
      } else if (pMw > 0) {
        elVal = clamp1(pMw / 2.0);
        elText = isEn ? `+${pMw.toFixed(2)} MW grid imp.` : `+${pMw.toFixed(2)} MW pobór KSE`;
      } else {
        elVal = -clamp1(Math.abs(pMw) / 2.0);
        elText = isEn
          ? `${Math.abs(pMw).toFixed(2)} MW grid exp.`
          : `${Math.abs(pMw).toFixed(2)} MW eksport KSE`;
      }
      break;

    case 'factory_plant': {
      elVal = clamp1(pMw / 3.8);
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      const thF = scenario.pipeFlows.conn_th_buffers_factory?.active ? -0.7 * act : 0;
      const clF = scenario.pipeFlows.conn_cool_buffers_factory?.active ? -0.55 * act : 0;
      heatVal = thF;
      const fHeatLabel = isEn
        ? scenario.pipeFlows.conn_th_buffers_factory?.rateLabelEn ||
          `0.85 MW ${wHeat}`
        : scenario.pipeFlows.conn_th_buffers_factory?.rateLabel || '0,85 MW zap.';
      heatText = act > 0.02 ? `-${fHeatLabel}` : '0 MW';
      coolVal = clF;
      const fCoolLabel = isEn
        ? scenario.pipeFlows.conn_cool_buffers_factory?.rateLabelEn ||
          `0.50 MW ${wChilled}`
        : scenario.pipeFlows.conn_cool_buffers_factory?.rateLabel || '0,50 MW zap.';
      coolText = act > 0.02 ? `-${fCoolLabel}` : '0 MW';
      break;
    }

    case 'office_building': {
      elVal = -Math.max(0.24 * act, Math.abs(pMw) / 1.2);
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      heatVal = -0.32 * act;
      const oHeatLabel = isEn
        ? scenario.pipeFlows.conn_th_buffers_office?.rateLabelEn || `0.10 MW ${wHeat}`
        : scenario.pipeFlows.conn_th_buffers_office?.rateLabel || '0,10 MW zap.';
      heatText = `-${oHeatLabel}`;
      coolVal = -0.28 * act;
      const oCoolLabel = isEn
        ? scenario.pipeFlows.conn_cool_buffers_office?.rateLabelEn || `0.08 MW ${wChilled}`
        : scenario.pipeFlows.conn_cool_buffers_office?.rateLabel || '0,08 MW zap.';
      coolText = `-${oCoolLabel}`;
      break;
    }

    case 'site_lighting':
      elVal = -0.18 * act;
      elText = `${pMw.toFixed(2)} MW ${wDem}`;
      break;

    default:
      break;
  }

  return [
    {
      network: 'electric',
      label: isEn ? 'Power MV/LV' : 'Prąd SN/nN',
      color: '#22c55e',
      normalized: elVal,
      valueLabel: elText,
    },
    {
      network: 'water',
      label: isEn ? 'Water' : 'Woda',
      color: '#0ea5e9',
      normalized: wVal,
      valueLabel: wText,
    },
    {
      network: 'hydrogen',
      label: isEn ? 'Hydrogen H2' : 'Wodór H2',
      color: '#38bdf8',
      normalized: h2Val,
      valueLabel: h2Text,
    },
    {
      network: 'thermal_heat',
      label: isEn ? 'Heat' : 'Ciepło',
      color: '#ef4444',
      normalized: heatVal,
      valueLabel: heatText,
    },
    {
      network: 'thermal_cool',
      label: isEn ? 'Cooling' : 'Chłód',
      color: '#f97316',
      normalized: coolVal,
      valueLabel: coolText,
    },
  ];
}

