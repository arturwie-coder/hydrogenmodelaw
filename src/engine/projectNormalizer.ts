import { DEFAULT_PROJECT } from '../data/defaultProject';
import {
  BimObjectDef,
  ConstructionPhase,
  NetworkType,
  ObjectKind,
  PipeRouteDef,
  ProjectModel,
  ScenarioDef,
  ScheduleTaskDef,
  ZoneId,
} from '../types/bim';

interface ExternalJsonSchema {
  project?: {
    name_pl?: string;
    name_en?: string;
    site_dimensions_m?: { width_x?: number; depth_z?: number };
    construction_start_date?: string;
  };
  objects?: Array<{
    id: string;
    build_no?: string;
    name_pl?: string;
    name_en?: string;
    zone?: string;
    shape_type?: string;
    dimensions_m?: { x_or_diameter?: number; height_y?: number; z_or_length?: number };
    position_m?: { x?: number; y?: number; z?: number };
    safety_radius_m?: number;
    notes?: string;
    notes_en?: string;
  }>;
  connections?: Array<{
    id: string;
    name_pl?: string;
    name_en?: string;
    medium?: string;
    from_id?: string;
    to_id?: string;
    phase_task_id?: string;
    points_m?: Array<{ x: number; y: number; z: number }>;
  }>;
  schedule_tasks?: Array<{
    id: string;
    zone?: string;
    object_ids?: string[];
    name_pl?: string;
    name_en?: string;
    phase?: string;
    duration_days?: number;
    predecessor_ids?: string[];
  }>;
  scenarios?: Record<
    string,
    { name_pl?: string; name_en?: string; description_pl?: string; description_en?: string }
  >;
  operating_state?: Array<{
    object_id: string;
    name_pl?: string;
    role_pl?: string;
    unit?: string;
    values?: Record<string, number>;
  }>;
}

function mapZone(zoneText?: string): ZoneId {
  if (!zoneText) return 'C';
  if (zoneText.includes('Strefa A')) return 'A';
  if (zoneText.includes('Strefa B')) return 'B';
  if (zoneText.includes('Strefa C')) return 'C';
  if (zoneText.includes('Strefa D')) return 'D';
  if (zoneText.includes('Strefa E')) return 'E';
  if (zoneText.includes('Strefa F')) return 'F';
  return 'GLOBAL';
}

function mapMedium(medium?: string): NetworkType {
  if (medium === 'power') return 'electric';
  if (medium === 'water') return 'water';
  if (medium === 'h2') return 'hydrogen';
  if (medium === 'thermal') return 'thermal_heat';
  return 'electric';
}

function mapPhase(p?: string): ConstructionPhase {
  if (
    p === 'Budowlanka' ||
    p === 'Technologia' ||
    p === 'Elektryczne + Sygnałowe' ||
    p === 'Rozruch na zimno' ||
    p === 'Rozruch na gorąco' ||
    p === 'Odbiór i przekazanie'
  ) {
    return p;
  }
  return 'Budowlanka';
}

export function normalizeProjectJson(raw: unknown): ProjectModel {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Pusty lub niepoprawny obiekt JSON.');
  }

  // Case 1: Native ProjectModel format
  const candidate = raw as Partial<ProjectModel>;
  if (
    Array.isArray(candidate.objects) &&
    Array.isArray(candidate.pipes) &&
    Array.isArray(candidate.tasks) &&
    Array.isArray(candidate.scenarios) &&
    candidate.startDate
  ) {
    const existingIds = new Set(candidate.scenarios.map((s) => s.id));
    const seqDefaults = DEFAULT_PROJECT.scenarios.filter(
      (s) => (s.kind === 'shutdown' || s.kind === 'startup') && !existingIds.has(s.id)
    );
    return {
      ...(candidate as ProjectModel),
      scenarios: [...candidate.scenarios, ...seqDefaults],
    };
  }

  // Case 2: External attached JSON format (Wyspa_Energetyczna_BIM4D_*.json)
  const ext = raw as ExternalJsonSchema;
  if (!ext.project || !Array.isArray(ext.objects) || !Array.isArray(ext.schedule_tasks)) {
    throw new Error(
      'Nierozpoznany schemat JSON. Wymagane są obiekty (objects), połączenia (pipes/connections) oraz zadania (tasks/schedule_tasks).'
    );
  }

  const defaultObjMap = new Map(DEFAULT_PROJECT.objects.map((o) => [o.id, o]));

  const objects: BimObjectDef[] = [];
  for (const eo of ext.objects) {
    if (eo.shape_type === 'pipe_corridor') continue;
    const fallback = defaultObjMap.get(eo.id as ObjectKind);
    const id = eo.id as ObjectKind;
    const w = eo.dimensions_m?.x_or_diameter ?? fallback?.dimensions[0] ?? 10;
    const h = eo.dimensions_m?.height_y ?? fallback?.dimensions[1] ?? 5;
    const d = eo.dimensions_m?.z_or_length ?? fallback?.dimensions[2] ?? 10;

    let shape: BimObjectDef['shape'] = fallback?.shape ?? 'box';
    if (!fallback) {
      if (eo.shape_type === 'cylinder') {
        shape = id === 'h2_storage_main' ? 'cylinder_h' : 'cylinder_v';
      } else {
        shape = 'box';
      }
    }

    objects.push({
      id,
      code: eo.build_no ?? fallback?.code ?? id,
      name: eo.name_pl ?? fallback?.name ?? id,
      nameEn: eo.name_en ?? fallback?.nameEn,
      zone: mapZone(eo.zone),
      category: fallback?.category ?? eo.zone ?? 'Obiekt technologiczny',
      categoryEn: fallback?.categoryEn,
      description: eo.notes ?? fallback?.description ?? '',
      descriptionEn: eo.notes_en ?? fallback?.descriptionEn,
      position: [
        eo.position_m?.x ?? fallback?.position[0] ?? 120,
        eo.position_m?.y ?? fallback?.position[1] ?? 0,
        eo.position_m?.z ?? fallback?.position[2] ?? 80,
      ],
      dimensions: [w, h, d],
      shape,
      color: fallback?.color ?? '#475569',
      accentColor: fallback?.accentColor ?? '#38bdf8',
      safetyRadiusM: eo.safety_radius_m ?? fallback?.safetyRadiusM ?? 0,
      nominalPowerKw: fallback?.nominalPowerKw,
      nominalCapacity: fallback?.nominalCapacity,
      nominalCapacityEn: fallback?.nominalCapacityEn,
    });
  }

  const pipes: PipeRouteDef[] = (ext.connections ?? []).map((c) => {
    const fallbackPipe = DEFAULT_PROJECT.pipes.find((p) => p.id === c.id);
    const net = mapMedium(c.medium);
    // Offset Y slightly if multiple networks share exact coordinates so they don't overlap
    const yShift = net === 'electric' ? 0.35 : net === 'thermal_heat' ? -0.35 : 0;
    return {
      id: c.id,
      name: c.name_pl ?? c.id,
      nameEn: c.name_en ?? fallbackPipe?.nameEn,
      network: net,
      fromObject: (c.from_id ?? 'bess_inverter_hub') as ObjectKind,
      toObject: (c.to_id ?? 'factory_plant') as ObjectKind,
      installPhase: net === 'electric' ? 'Elektryczne + Sygnałowe' : 'Technologia',
      phaseTaskId: c.phase_task_id,
      diameterMm: fallbackPipe?.diameterMm ?? (net === 'electric' ? 220 : 240),
      mediumLabel:
        fallbackPipe?.mediumLabel ??
        (net === 'electric'
          ? 'Prąd SN/nN'
          : net === 'hydrogen'
            ? 'Wodór H2'
            : net === 'water'
              ? 'Woda'
              : 'Ciepło / Chłód'),
      mediumLabelEn: fallbackPipe?.mediumLabelEn,
      points: (c.points_m ?? []).map((p) => [p.x, Math.max(0.4, p.y + yShift), p.z]),
    };
  });

  const tasks: ScheduleTaskDef[] = (ext.schedule_tasks ?? []).map((t) => ({
    id: t.id,
    name: t.name_pl ?? t.id,
    nameEn: t.name_en,
    zone: mapZone(t.zone),
    phase: mapPhase(t.phase),
    durationDays: t.duration_days ?? 1,
    predecessors: t.predecessor_ids ?? [],
    objectIds: t.object_ids ?? [],
  }));

  let scenarios: ScenarioDef[] = DEFAULT_PROJECT.scenarios;
  if (ext.scenarios && Array.isArray(ext.operating_state)) {
    const scenEntries = Object.entries(ext.scenarios);
    if (scenEntries.length > 0) {
      scenarios = scenEntries.map(([scenId, sInfo]) => {
        const fallbackScen =
          DEFAULT_PROJECT.scenarios.find((ds) => ds.id === scenId) ||
          DEFAULT_PROJECT.scenarios[0];
        const objectTelemetry = { ...fallbackScen.objectTelemetry };

        for (const op of ext.operating_state ?? []) {
          const val = op.values?.[scenId];
          if (val !== undefined) {
            const prev = objectTelemetry[op.object_id];
            objectTelemetry[op.object_id] = {
              powerMw:
                op.unit?.includes('MW') && op.object_id !== 'grid_connection'
                  ? op.object_id === 'factory_plant' || op.object_id === 'office_building'
                    ? -val
                    : val
                  : prev?.powerMw ?? 0,
              unitLabel: op.unit,
              displayValue: val,
              socPercent: op.unit?.includes('%') ? val : prev?.socPercent,
              h2KgPerHour: op.unit?.includes('kg H2') ? val : prev?.h2KgPerHour,
              waterM3PerHour: op.unit?.includes('m3') ? val : prev?.waterM3PerHour,
              statusLabel: `${val} ${op.unit ?? ''}`.trim(),
            };
          }
        }

        const gridVal = objectTelemetry.grid_connection?.displayValue ?? 0;
        return {
          ...fallbackScen,
          id: scenId,
          name: sInfo.name_pl ?? fallbackScen.name,
          nameEn: sInfo.name_en ?? fallbackScen.nameEn,
          summary: sInfo.description_pl ?? fallbackScen.summary,
          summaryEn: sInfo.description_en ?? fallbackScen.summaryEn,
          gridImportExportMw: -gridVal,
          islandMode: scenId.includes('island') || gridVal === 0,
          objectTelemetry,
        };
      });
      const seqDefaults = DEFAULT_PROJECT.scenarios.filter(
        (ds) => ds.kind === 'shutdown' || ds.kind === 'startup'
      );
      scenarios = [...scenarios, ...seqDefaults];
    }
  }

  return {
    projectName: ext.project.name_pl ?? DEFAULT_PROJECT.projectName,
    startDate: ext.project.construction_start_date ?? '2027-03-01',
    siteSize: {
      x: ext.project.site_dimensions_m?.width_x ?? 240,
      z: ext.project.site_dimensions_m?.depth_z ?? 160,
    },
    zones: DEFAULT_PROJECT.zones,
    objects,
    pipes,
    tasks,
    scenarios,
  };
}
