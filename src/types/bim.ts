export type ZoneId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'GLOBAL';

export type ConstructionPhase =
  | 'Budowlanka'
  | 'Technologia'
  | 'Elektryczne + Sygnałowe'
  | 'Rozruch na zimno'
  | 'Rozruch na gorąco'
  | 'Odbiór i przekazanie';

export type NetworkType =
  | 'electric'
  | 'water'
  | 'hydrogen'
  | 'thermal_heat'
  | 'thermal_cool';

export type AppMode = '4d' | 'simulation';

export type SeasonId = 'auto' | 'off' | 'spring' | 'summer' | 'autumn' | 'winter';

export type CameraPresetId = 'all' | 'h2_hrs' | 'office_factory' | 'oze';

export type ObjectKind =
  | 'site_roads_prep'
  | 'site_lighting'
  | 'wind_turbine'
  | 'pv_field'
  | 'water_well'
  | 'water_treatment'
  | 'electrolyzer'
  | 'h2_compressor_dryer'
  | 'h2_storage_main'
  | 'fuel_cell_chp'
  | 'thermal_chiller_buffers'
  | 'bess_inverter_hub'
  | 'grid_connection'
  | 'h2_chiller_hrs'
  | 'hrs_buffer_high_p'
  | 'hrs_dispenser'
  | 'factory_plant'
  | 'office_building';

export interface BimObjectDef {
  id: ObjectKind;
  code: string;
  name: string;
  nameEn?: string;
  zone: ZoneId;
  category: string;
  categoryEn?: string;
  description: string;
  descriptionEn?: string;
  position: [number, number, number];
  dimensions: [number, number, number];
  shape: 'box' | 'cylinder_v' | 'cylinder_h' | 'turbine' | 'pv' | 'lighting' | 'site';
  color: string;
  accentColor: string;
  safetyRadiusM?: number;
  nominalPowerKw?: number;
  nominalCapacity?: string;
  nominalCapacityEn?: string;
}

export interface ScheduleTaskDef {
  id: string;
  name: string;
  nameEn?: string;
  zone: ZoneId;
  phase: ConstructionPhase;
  durationDays: number;
  predecessors: string[];
  objectIds: string[];
}

export interface ComputedTask extends ScheduleTaskDef {
  startDay: number;
  endDay: number;
  startDate: string;
  endDate: string;
}

export interface PipeRouteDef {
  id: string;
  name: string;
  nameEn?: string;
  network: NetworkType;
  fromObject: ObjectKind;
  toObject: ObjectKind;
  installPhase: 'Technologia' | 'Elektryczne + Sygnałowe';
  phaseTaskId?: string;
  diameterMm: number;
  mediumLabel: string;
  mediumLabelEn?: string;
  points: [number, number, number][];
}

export interface ObjectTelemetrySpec {
  powerMw: number;
  thermalMw?: number;
  h2KgPerHour?: number;
  waterM3PerHour?: number;
  socPercent?: number;
  unitLabel?: string;
  displayValue?: number;
  statusLabel: string;
  statusLabelEn?: string;
}

export interface PipeFlowSpec {
  active: boolean;
  direction: 1 | -1;
  rateLabel: string;
  rateLabelEn?: string;
  intensity: number;
}

export interface ScenarioDef {
  id: string;
  name: string;
  nameEn?: string;
  summary: string;
  summaryEn?: string;
  kind?: 'standard' | 'shutdown' | 'startup';
  windSpeedMs: number;
  solarIrradiancePct: number;
  gridImportExportMw: number;
  islandMode: boolean;
  objectTelemetry: Record<string, ObjectTelemetrySpec>;
  pipeFlows: Record<string, PipeFlowSpec>;
}

export interface ZoneDef {
  id: Exclude<ZoneId, 'GLOBAL'>;
  name: string;
  color: string;
  bounds: { x: number; z: number; w: number; d: number };
}

export interface ProjectModel {
  projectName: string;
  startDate: string;
  siteSize: { x: number; z: number };
  zones: ZoneDef[];
  objects: BimObjectDef[];
  pipes: PipeRouteDef[];
  tasks: ScheduleTaskDef[];
  scenarios: ScenarioDef[];
}

export type PhaseProgressMap = Record<ConstructionPhase, number>; // 0..100

export interface Object4DState {
  phase: ConstructionPhase | 'Przed rozpoczęciem' | 'Zakończono';
  constructionProgress: number;
  phaseProgress: PhaseProgressMap;
  civilDone: boolean;
  techDone: boolean;
  elecDone: boolean;
  coldCommActive: boolean;
  hotCommActive: boolean;
  handedOver: boolean;
  activeTask?: ComputedTask;
  visible: boolean;
}

export type SelectionTarget =
  | { type: 'object'; id: ObjectKind }
  | { type: 'pipe'; id: string }
  | null;
