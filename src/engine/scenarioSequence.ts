import { ObjectKind } from '../types/bim';

export type SequenceModeKind = 'shutdown' | 'startup';

export interface SequenceStepDef {
  objectId: ObjectKind;
  startSec: number;
  rampSec: number;
}

export const SHUTDOWN_PRE_DELAY_SEC = 3.0;
export const SHUTDOWN_STEP_INTERVAL_SEC = 2.0;
export const STARTUP_STEP_INTERVAL_SEC = 2.0;
export const STARTUP_POST_HOLD_SEC = 3.0;

// Logical technological shutdown order:
// 1) Loads & HRS/compression -> 2) H2 production & water -> 3) Conversion, BESS, grid, lighting -> 4) RES sources
// Office building remains on critical/dispatch power.
const SHUTDOWN_RAW_ORDER: { id: ObjectKind; rampSec: number }[] = [
  { id: 'factory_plant', rampSec: 2.2 },
  { id: 'hrs_dispenser', rampSec: 1.5 },
  { id: 'hrs_buffer_high_p', rampSec: 1.4 },
  { id: 'h2_chiller_hrs', rampSec: 1.4 },
  { id: 'h2_compressor_dryer', rampSec: 1.7 },
  { id: 'electrolyzer', rampSec: 2.0 },
  { id: 'water_treatment', rampSec: 1.5 },
  { id: 'water_well', rampSec: 1.3 },
  { id: 'h2_storage_main', rampSec: 1.6 },
  { id: 'fuel_cell_chp', rampSec: 2.0 },
  { id: 'thermal_chiller_buffers', rampSec: 1.7 },
  { id: 'bess_inverter_hub', rampSec: 1.9 },
  { id: 'grid_connection', rampSec: 1.6 },
  { id: 'site_lighting', rampSec: 1.2 },
  { id: 'wind_turbine', rampSec: 2.4 },
  { id: 'pv_field', rampSec: 1.6 },
];

// Logical technological startup order:
// 1) BESS bus energization, grid & lighting -> 2) RES -> 3) Water, H2 production/compression/buffers, HRS -> 4) CHP, thermal & plant
const STARTUP_RAW_ORDER: { id: ObjectKind; rampSec: number }[] = [
  { id: 'bess_inverter_hub', rampSec: 1.8 },
  { id: 'grid_connection', rampSec: 1.6 },
  { id: 'site_lighting', rampSec: 1.2 },
  { id: 'pv_field', rampSec: 1.6 },
  { id: 'wind_turbine', rampSec: 2.3 },
  { id: 'water_well', rampSec: 1.3 },
  { id: 'water_treatment', rampSec: 1.5 },
  { id: 'electrolyzer', rampSec: 2.0 },
  { id: 'h2_compressor_dryer', rampSec: 1.7 },
  { id: 'h2_storage_main', rampSec: 1.5 },
  { id: 'h2_chiller_hrs', rampSec: 1.4 },
  { id: 'hrs_buffer_high_p', rampSec: 1.4 },
  { id: 'hrs_dispenser', rampSec: 1.5 },
  { id: 'fuel_cell_chp', rampSec: 2.0 },
  { id: 'thermal_chiller_buffers', rampSec: 1.7 },
  { id: 'factory_plant', rampSec: 2.2 },
];

export const SHUTDOWN_STEPS: SequenceStepDef[] = SHUTDOWN_RAW_ORDER.map((item, idx) => ({
  objectId: item.id,
  startSec: 3.6 + idx * SHUTDOWN_STEP_INTERVAL_SEC,
  rampSec: item.rampSec,
}));

export const STARTUP_STEPS: SequenceStepDef[] = STARTUP_RAW_ORDER.map((item, idx) => ({
  objectId: item.id,
  startSec: 1.0 + idx * STARTUP_STEP_INTERVAL_SEC,
  rampSec: item.rampSec,
}));

export const SHUTDOWN_LAST_END_SEC = Math.max(
  ...SHUTDOWN_STEPS.map((s) => s.startSec + s.rampSec)
);
export const SHUTDOWN_FINALIZE_SEC = SHUTDOWN_LAST_END_SEC + 0.5;

export const STARTUP_LAST_END_SEC = Math.max(
  ...STARTUP_STEPS.map((s) => s.startSec + s.rampSec)
);
export const STARTUP_COMPLETE_SEC = STARTUP_LAST_END_SEC + STARTUP_POST_HOLD_SEC;

export interface ArrowVisualState {
  visible: boolean;
  dropProgress: number; // 0 = high above, 1 = landed above object
  colorFrom: 'yellow' | 'navy' | 'red' | 'black';
  colorTo: 'yellow' | 'navy' | 'red' | 'black';
  colorBlend: number; // 0..1
}

export interface SequenceRuntimeState {
  kind: SequenceModeKind;
  elapsedSec: number;
  activeStepIndex: number; // -1 if waiting/complete
  activeObjectId: ObjectKind | null;
  completedCount: number;
  totalSteps: number;
  phaseTag: 'pre' | 'stepping' | 'hold' | 'done';
  completed: boolean;
  objectActivity: Record<ObjectKind, number>; // 1 = full active, 0 = off
  arrows: Record<ObjectKind, ArrowVisualState>;
}

const ALL_OBJECT_IDS: ObjectKind[] = [
  'site_roads_prep',
  'site_lighting',
  'wind_turbine',
  'pv_field',
  'water_well',
  'water_treatment',
  'electrolyzer',
  'h2_compressor_dryer',
  'h2_storage_main',
  'fuel_cell_chp',
  'thermal_chiller_buffers',
  'bess_inverter_hub',
  'grid_connection',
  'h2_chiller_hrs',
  'hrs_buffer_high_p',
  'hrs_dispenser',
  'factory_plant',
  'office_building',
];

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

export function evaluateSequenceState(
  kind: SequenceModeKind,
  elapsedSec: number
): SequenceRuntimeState {
  const t = Math.max(0, elapsedSec);
  const objectActivity = {} as Record<ObjectKind, number>;
  const arrows = {} as Record<ObjectKind, ArrowVisualState>;

  if (kind === 'shutdown') {
    const arrowsDropped = t >= SHUTDOWN_PRE_DELAY_SEC;
    const dropProgress = arrowsDropped
      ? easeOutCubic((t - SHUTDOWN_PRE_DELAY_SEC) / 0.55)
      : 0;
    const finalized = t >= SHUTDOWN_FINALIZE_SEC;

    let activeStepIndex = -1;
    let activeObjectId: ObjectKind | null = null;
    let completedCount = 0;

    for (const id of ALL_OBJECT_IDS) {
      if (id === 'site_roads_prep') {
        objectActivity[id] = 1;
        arrows[id] = {
          visible: false,
          dropProgress: 0,
          colorFrom: 'yellow',
          colorTo: 'yellow',
          colorBlend: 0,
        };
        continue;
      }

      if (id === 'office_building') {
        // Office remains on critical/dispatch supply; arrow turns red once all others are shut down
        objectActivity[id] = 1;
        arrows[id] = {
          visible: arrowsDropped,
          dropProgress,
          colorFrom: finalized ? 'red' : 'yellow',
          colorTo: 'red',
          colorBlend: finalized ? 1 : 0,
        };
        continue;
      }

      const stepIdx = SHUTDOWN_STEPS.findIndex((s) => s.objectId === id);
      const step = stepIdx >= 0 ? SHUTDOWN_STEPS[stepIdx] : undefined;

      if (!step) {
        objectActivity[id] = 1;
        arrows[id] = {
          visible: false,
          dropProgress: 0,
          colorFrom: 'yellow',
          colorTo: 'yellow',
          colorBlend: 0,
        };
        continue;
      }

      const localProgress = Math.max(
        0,
        Math.min(1, (t - step.startSec) / step.rampSec)
      );
      objectActivity[id] = 1 - localProgress;

      if (t >= step.startSec && t < step.startSec + step.rampSec) {
        activeStepIndex = stepIdx;
        activeObjectId = id;
      }
      if (t >= step.startSec + step.rampSec) {
        completedCount++;
      }

      arrows[id] = {
        visible: arrowsDropped && !finalized,
        dropProgress,
        colorFrom: 'yellow',
        colorTo: 'navy',
        colorBlend: localProgress,
      };
    }

    // Pick most recent active step if currently between two ramps
    if (!activeObjectId && !finalized && t >= SHUTDOWN_STEPS[0].startSec) {
      for (let i = SHUTDOWN_STEPS.length - 1; i >= 0; i--) {
        if (t >= SHUTDOWN_STEPS[i].startSec) {
          activeStepIndex = i;
          activeObjectId = SHUTDOWN_STEPS[i].objectId;
          break;
        }
      }
    }

    return {
      kind,
      elapsedSec: t,
      activeStepIndex,
      activeObjectId,
      completedCount,
      totalSteps: SHUTDOWN_STEPS.length,
      phaseTag: !arrowsDropped ? 'pre' : finalized ? 'done' : 'stepping',
      completed: finalized,
      objectActivity,
      arrows,
    };
  }

  // STARTUP sequence
  const dropProgress = easeOutCubic(t / 0.55);
  const allStarted = t >= STARTUP_LAST_END_SEC;
  const completed = t >= STARTUP_COMPLETE_SEC;

  let activeStepIndex = -1;
  let activeObjectId: ObjectKind | null = null;
  let completedCount = 0;

  for (const id of ALL_OBJECT_IDS) {
    if (id === 'site_roads_prep') {
      objectActivity[id] = 1;
      arrows[id] = {
        visible: false,
        dropProgress: 0,
        colorFrom: 'black',
        colorTo: 'black',
        colorBlend: 0,
      };
      continue;
    }

    if (id === 'office_building') {
      // Office starts active with yellow arrow, disappears after 3s post-hold
      objectActivity[id] = 1;
      arrows[id] = {
        visible: !completed,
        dropProgress,
        colorFrom: 'yellow',
        colorTo: 'yellow',
        colorBlend: 1,
      };
      continue;
    }

    const stepIdx = STARTUP_STEPS.findIndex((s) => s.objectId === id);
    const step = stepIdx >= 0 ? STARTUP_STEPS[stepIdx] : undefined;

    if (!step) {
      objectActivity[id] = 0;
      arrows[id] = {
        visible: false,
        dropProgress: 0,
        colorFrom: 'black',
        colorTo: 'black',
        colorBlend: 0,
      };
      continue;
    }

    const localProgress = Math.max(
      0,
      Math.min(1, (t - step.startSec) / step.rampSec)
    );
    objectActivity[id] = localProgress;

    if (t >= step.startSec && t < step.startSec + step.rampSec) {
      activeStepIndex = stepIdx;
      activeObjectId = id;
    }
    if (t >= step.startSec + step.rampSec) {
      completedCount++;
    }

    arrows[id] = {
      visible: !completed,
      dropProgress,
      colorFrom: 'black',
      colorTo: 'yellow',
      colorBlend: localProgress,
    };
  }

  if (!activeObjectId && !allStarted && t >= STARTUP_STEPS[0].startSec) {
    for (let i = STARTUP_STEPS.length - 1; i >= 0; i--) {
      if (t >= STARTUP_STEPS[i].startSec) {
        activeStepIndex = i;
        activeObjectId = STARTUP_STEPS[i].objectId;
        break;
      }
    }
  }

  return {
    kind,
    elapsedSec: t,
    activeStepIndex,
    activeObjectId,
    completedCount,
    totalSteps: STARTUP_STEPS.length,
    phaseTag: completed ? 'done' : allStarted ? 'hold' : t < STARTUP_STEPS[0].startSec ? 'pre' : 'stepping',
    completed,
    objectActivity,
    arrows,
  };
}
