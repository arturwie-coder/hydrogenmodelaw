import { ConstructionPhase } from '../types/bim';

export type Lang = 'pl' | 'en';

const DICT = {
  pl: {
    appTitle: 'BIM 4D Wyspa Energetyczna',
    navInspector: 'Inspektor',
    navSchedule: 'Harmonogram 4D',
    navJson: 'Model JSON',
    soundOnTitle: 'Wyłącz dźwięk obiektów i otoczenia',
    soundOffTitle: 'Włącz delikatne dźwięki obiektów i prac',
    soundAriaOn: 'Wyłącz dźwięk',
    soundAriaOff: 'Włącz dźwięk',
    mode4d: 'Budowa 4D',
    modeSim: 'Symulacja pracy',
    lockTest: 'Zablokuj (test hasła)',
    lockTestShort: 'Zablokuj',
    legendPower: 'Prąd SN/nN',
    legendWater: 'Woda',
    legendH2: 'Wodór H2',
    legendHeat: 'Ciepło',
    legendCool: 'Chłód',
    authorCredit: 'KONCEPCJA & REALIZACJA: Artur Wierzbicki',
    showControls: 'Pokaż sterowanie',
    hideControls: 'Ukryj sterowanie',
    viewLabel: 'Widok:',
    camAll: 'Całość',
    camH2Hrs: 'Wyspa H2 i HRS',
    camOfficeFactory: 'Biuro i Fabryka',
    camOze: 'OZE',
    btnWorks: 'Prace',
    btnWorksTitle: 'Pokaż lub ukryj 6 kolorowych pasków postępu prac nad każdym obiektem',
    btnMedia: 'Media (P/Z)',
    btnMediaTitle: 'Pokaż lub ukryj paski produkcji (+) i zapotrzebowania (-) dla 5 sieci mediów',
    btnZones: 'Strefy A–F',
    btnGhost: 'Szkic przed startem',
    playTitle: 'Odtwórz harmonogram 4D',
    pauseTitle: 'Pauza',
    resetTitle: 'Resetuj do 2027-03-01',
    speedAria: 'Prędkość symulacji 4D',
    timelineStart: 'Start:',
    dayWord: 'Dzień',
    timelineHandover: 'Odbiór:',
    zoneFilter: 'Strefa:',
    allZones: 'Wszystkie (A–F)',
    zonePrefix: 'Strefa',
    phaseFilter: 'Branża / Etap:',
    allPhases: 'Wszystkie branże',
    weatherAuto: 'Pogoda: Auto',
    weatherOff: 'Pogoda: Wyłączony',
    weatherSpring: 'Wiosna (deszcz)',
    weatherSummer: 'Lato (deszcz)',
    weatherAutumn: 'Jesień (deszcz)',
    weatherWinter: 'Zima (śnieg)',
    fogLabel: 'Mgła horyzontu',
    fogTitle: 'Włącz lub wyłącz subtelne zamglenie horyzontu',
    seasonSpring: 'Wiosna',
    seasonSummer: 'Lato',
    seasonAutumn: 'Jesień',
    seasonWinter: 'Zima',
    activeWorks: 'Aktywne prace:',
    otherSuffix: 'inne',
    handedOverDone: 'Inwestycja przekazana do eksploatacji',
    interPhaseBreak: 'Przerwa międzyetapowa',
    scenarioLabel: 'Scenariusz:',
    flowSpeedLabel: 'Prędkość przepływów:',
    windLabel: 'Wiatr:',
    ozeLabel: 'OZE:',
    demandLabel: 'Pobór wyspy:',
    gridLabel: 'Sieć:',
    gridIsland: 'Wyspa (0,00 MW)',
    gridExport: 'eksport',
    gridImport: 'import',
    // Sequence live statuses
    seqShutdownPre: 'Przygotowanie procedury wyłączenia (strzałki za chwilę opadną)...',
    seqShutdownStep: 'Wygaszanie:',
    seqShutdownDone: 'Wyspa wyłączona — aktywne wyłącznie zasilanie awaryjne: 16. Budynek biurowy',
    seqStartupPre: 'Inicjalizacja procedury załączenia (oczekiwanie na szynę BESS)...',
    seqStartupStep: 'Uruchamianie:',
    seqStartupHold: 'Wszystkie obiekty uruchomione — stabilizacja i przejście do trybu pracy...',
    // Access Gate
    gateTitle: 'BIM 4D Wyspa Energetyczna',
    gateSubtitle: 'Interaktywna makieta 3D i symulator pracy instalacji',
    gatePrompt: 'Podaj HASŁO: 1',
    gatePlaceholder: 'Wpisz hasło...',
    gateEnter: 'Wejdź',
    gateWrongTitle: 'BŁĘDNE HASŁO — BRAK SYGNAŁU',
    gateWrongHint: 'Wskazówka: wpisz dokładnie cyfrę „1”, aby uruchomić prezentację.',
    gateRetry: 'Spróbuj ponownie',
    // Intro
    introCaption:
      'BIM 4D Wyspa Energetyczna — Koncepcja, układ technologiczny i realizacja: Artur Wierzbicki',
    introSkip: 'Pomiń intro',
    // SideDrawer
    tabInspector: 'Inspektor',
    tabSchedule: 'Harmonogram',
    tabJson: 'Model JSON',
    closePanel: 'Zamknij panel',
    inspectorPrompt:
      'Kliknij dowolny obiekt, budynek lub odcinek rury/przewodu w widoku 3D, aby otworzyć kartę inspektora BIM oraz parametry przepływu.',
    quickSelectObj: 'Szybki wybór obiektu',
    posLabel: 'Pozycja (X, Y, Z)',
    dimsLabel: 'Gabaryty (S × W × G)',
    nominalLabel: 'Parametr nominalny',
    currentPhaseLabel: 'Realizowana faza',
    mediaBalanceHeader: 'Bilans mediów (Produkcja / Zapotrzebowanie):',
    mediaBalanceDir: '− lewo · + prawo',
    objectTasksHeader: 'Zadania harmonogramu obiektu',
    scenarioPrefix: 'Scenariusz:',
    continuousOp: 'Praca ciągła',
    powerBalance: 'Bilans mocy:',
    h2Label: 'Wodór H2:',
    socLabel: 'Napełnienie / SoC:',
    linkedPipes: 'Powiązane magistrale i przewody',
    sourceObj: 'Obiekt źródłowy:',
    targetObj: 'Obiekt docelowy:',
    installPhaseLabel: 'Faza montażu:',
    scenarioStatusLabel: 'Status w scenariuszu:',
    noFlow: 'Brak przepływu',
    installProgress4d: 'Postęp montażu 4D:',
    waypointsLabel: 'Punkty łamania trasy w korytarzu (X, Y, Z)',
    cpmSchedule: 'Harmonogram CPM',
    tasksCount: 'zadań',
    totalWord: 'Razem:',
    daysShort: 'dni',
    wholeIsland: 'Cała wyspa',
    applyJson: 'Zastosuj JSON',
    downloadJson: 'Pobierz',
    uploadJson: 'Wgraj',
    defaultJson: 'Domyślny',
    jsonApplied: 'Zastosowano model JSON',
    jsonUploaded: 'Wgrano plik JSON',
    // PWA
    installApp: 'Zainstaluj',
    installIosTitle: 'Zainstaluj na iPhone / iPad',
    installIosStep1: '1. Dotknij ikony Udostępnij na pasku Safari.',
    installIosStep2: '2. Wybierz „Dodaj do ekranu początkowego”.',
    closeBtn: 'Zamknij',
  },
  en: {
    appTitle: 'BIM 4D Energy Island',
    navInspector: 'Inspector',
    navSchedule: '4D Schedule',
    navJson: 'JSON Model',
    soundOnTitle: 'Mute site & equipment audio',
    soundOffTitle: 'Enable subtle site & equipment audio',
    soundAriaOn: 'Mute sound',
    soundAriaOff: 'Enable sound',
    mode4d: '4D Construction',
    modeSim: 'Operation Sim',
    lockTest: 'Lock (password test)',
    lockTestShort: 'Lock',
    legendPower: 'Power MV/LV',
    legendWater: 'Water',
    legendH2: 'Hydrogen H2',
    legendHeat: 'Heat',
    legendCool: 'Cooling',
    authorCredit: 'CONCEPT & IMPLEMENTATION: Artur Wierzbicki',
    showControls: 'Show controls',
    hideControls: 'Hide controls',
    viewLabel: 'View:',
    camAll: 'Overview',
    camH2Hrs: 'H2 Island & HRS',
    camOfficeFactory: 'Office & Plant',
    camOze: 'Renewables',
    btnWorks: 'Works',
    btnWorksTitle: 'Show or hide 6 colored work-progress bars above each object',
    btnMedia: 'Media (P/D)',
    btnMediaTitle: 'Show or hide production (+) and demand (-) bars for all 5 networks',
    btnZones: 'Zones A–F',
    btnGhost: 'Pre-start ghost',
    playTitle: 'Play 4D schedule',
    pauseTitle: 'Pause',
    resetTitle: 'Reset to 2027-03-01',
    speedAria: '4D playback speed',
    timelineStart: 'Start:',
    dayWord: 'Day',
    timelineHandover: 'Handover:',
    zoneFilter: 'Zone:',
    allZones: 'All (A–F)',
    zonePrefix: 'Zone',
    phaseFilter: 'Trade / Stage:',
    allPhases: 'All trades',
    weatherAuto: 'Weather: Auto',
    weatherOff: 'Weather: Off',
    weatherSpring: 'Spring (rain)',
    weatherSummer: 'Summer (rain)',
    weatherAutumn: 'Autumn (rain)',
    weatherWinter: 'Winter (snow)',
    fogLabel: 'Horizon fog',
    fogTitle: 'Toggle subtle horizon atmospheric fog',
    seasonSpring: 'Spring',
    seasonSummer: 'Summer',
    seasonAutumn: 'Autumn',
    seasonWinter: 'Winter',
    activeWorks: 'Active works:',
    otherSuffix: 'more',
    handedOverDone: 'Investment handed over to operation',
    interPhaseBreak: 'Inter-stage break',
    scenarioLabel: 'Scenario:',
    flowSpeedLabel: 'Flow speed:',
    windLabel: 'Wind:',
    ozeLabel: 'RES:',
    demandLabel: 'Island load:',
    gridLabel: 'Grid:',
    gridIsland: 'Island (0.00 MW)',
    gridExport: 'export',
    gridImport: 'import',
    // Sequence live statuses
    seqShutdownPre: 'Arming shutdown sequence (indicator arrows engaging)...',
    seqShutdownStep: 'Shutting down:',
    seqShutdownDone: 'Island shut down — critical backup active only on: 16. Office Building',
    seqStartupPre: 'Initializing startup sequence (preparing BESS busbars)...',
    seqStartupStep: 'Starting up:',
    seqStartupHold: 'All systems online — stabilizing before switching to operating mode...',
    // Access Gate
    gateTitle: 'BIM 4D Energy Island',
    gateSubtitle: 'Interactive 3D digital twin & energy island simulator',
    gatePrompt: 'Enter PASSWORD: 1',
    gatePlaceholder: 'Enter password...',
    gateEnter: 'Enter',
    gateWrongTitle: 'INVALID PASSWORD — NO SIGNAL',
    gateWrongHint: 'Hint: enter “1” to start the presentation.',
    gateRetry: 'Try again',
    // Intro
    introCaption:
      'BIM 4D Energy Island — Concept, technological layout and implementation: Artur Wierzbicki',
    introSkip: 'Skip intro',
    // SideDrawer
    tabInspector: 'Inspector',
    tabSchedule: 'Schedule',
    tabJson: 'JSON Model',
    closePanel: 'Close panel',
    inspectorPrompt:
      'Click any building, facility, or utility pipeline in the 3D scene to inspect BIM details and live flow telemetry.',
    quickSelectObj: 'Quick object select',
    posLabel: 'Position (X, Y, Z)',
    dimsLabel: 'Dimensions (W × H × D)',
    nominalLabel: 'Nominal rating',
    currentPhaseLabel: 'Active stage',
    mediaBalanceHeader: 'Media balance (Production / Demand):',
    mediaBalanceDir: '− left · + right',
    objectTasksHeader: 'Object schedule tasks',
    scenarioPrefix: 'Scenario:',
    continuousOp: 'Continuous operation',
    powerBalance: 'Power balance:',
    h2Label: 'Hydrogen H2:',
    socLabel: 'Fill / SoC:',
    linkedPipes: 'Connected pipelines & feeders',
    sourceObj: 'Source object:',
    targetObj: 'Target object:',
    installPhaseLabel: 'Install trade:',
    scenarioStatusLabel: 'Scenario status:',
    noFlow: 'No flow',
    installProgress4d: '4D install progress:',
    waypointsLabel: 'Corridor waypoints (X, Y, Z)',
    cpmSchedule: 'CPM Schedule',
    tasksCount: 'tasks',
    totalWord: 'Total:',
    daysShort: 'days',
    wholeIsland: 'Whole island',
    applyJson: 'Apply JSON',
    downloadJson: 'Download',
    uploadJson: 'Upload',
    defaultJson: 'Default',
    jsonApplied: 'JSON model applied',
    jsonUploaded: 'JSON file loaded',
    // PWA
    installApp: 'Install app',
    installIosTitle: 'Install on iPhone / iPad',
    installIosStep1: '1. Tap the Share button in Safari toolbar.',
    installIosStep2: '2. Choose “Add to Home Screen”.',
    closeBtn: 'Close',
  },
} as const;

export type TranslationKey = keyof typeof DICT.pl;

export function tr(lang: Lang, key: TranslationKey): string {
  return DICT[lang]?.[key] ?? DICT.pl[key] ?? key;
}

const PHASE_EN: Record<string, string> = {
  Budowlanka: 'Civil Works',
  Technologia: 'Technology & Piping',
  'Elektryczne + Sygnałowe': 'Electrical & I&C',
  'Rozruch na zimno': 'Cold Commissioning',
  'Rozruch na gorąco': 'Hot Commissioning',
  'Odbiór i przekazanie': 'Handover & Acceptance',
  'Przed rozpoczęciem': 'Pre-start',
  Zakończono: 'Completed',
};

export function translatePhase(
  lang: Lang,
  phase: ConstructionPhase | 'Przed rozpoczęciem' | 'Zakończono' | string
): string {
  if (lang === 'pl') return phase;
  return PHASE_EN[phase] ?? phase;
}

const SCENARIO_EN: Record<string, { name: string; summary: string }> = {
  scen1_oze_surplus: {
    name: 'Scenario 1: RES Surplus',
    summary:
      'High wind (2.4 MW) and solar PV (3.2 MW) generation, BESS charging (85% SoC), H2 production (65 kg/h), and 1.40 MW surplus export to the national grid.',
  },
  scen2_factory_peak: {
    name: 'Scenario 2: Plant & HRS Peak',
    summary:
      'Peak Manufacturing Plant load (3.6 MW) and HRS refueling (42 kg H2/h) — supported by BESS discharge (40% SoC), CHP Fuel Cell (1.8 MW), and +0.9 MW grid import.',
  },
  scen3_island_mode: {
    name: 'Scenario 3: Island Mode',
    summary:
      'Autonomous internal balancing (RES 3.3 MW + BESS 62% SoC + CHP 1.4 MW + H2 40 kg/h) with zero exchange at the Grid Interconnection Point (0.00 MW).',
  },
  scen4_shutdown: {
    name: 'SHUTDOWN',
    summary:
      'Sequential, safe plant shutdown at 2 s intervals (from loads & HRS through H2 production, BESS/CHP to RES) while keeping critical power on the Office Building.',
  },
  scen5_startup: {
    name: 'STARTUP',
    summary:
      'Sequential island startup at 2 s intervals (from BESS/grid & RES through water/H2 & HRS to CHP and plant), followed by automatic transition into normal operation.',
  },
  // Legacy aliases kept for backwards compatibility with older saved JSONs
  summer_peak_oze: {
    name: 'Scenario 1: RES Surplus',
    summary:
      'Strong wind and full sun: electrolyzer produces 65 kg H2/h, BESS charges, excess exported to grid.',
  },
  night_calm_chp: {
    name: 'Scenario 2: Plant & HRS Peak',
    summary:
      'Peak plant & HRS demand covered by CHP fuel cell, BESS discharge, and grid support.',
  },
  island_grid_outage: {
    name: 'Scenario 3: Island Mode',
    summary:
      'Grid connection open (0 MW): local RES + BESS + CHP stabilize voltage and supply critical loads.',
  },
};

export function translateScenarioName(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || SCENARIO_EN[id]?.name || fallback;
}

export function translateScenarioSummary(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || SCENARIO_EN[id]?.summary || fallback;
}

const NETWORK_NAMES_I18N: Record<Lang, Record<string, string>> = {
  pl: {
    electric: 'Instalacja elektryczna SN/nN',
    water: 'Rurociąg wodny',
    hydrogen: 'Rurociąg wodorowy H2',
    thermal_heat: 'Sieć ciepła technologicznego',
    thermal_cool: 'Sieć wody lodowej / chłodu',
  },
  en: {
    electric: 'Electrical Feeder MV/LV',
    water: 'Water Pipeline',
    hydrogen: 'Hydrogen H2 Pipeline',
    thermal_heat: 'Process Heat Network',
    thermal_cool: 'Chilled Water / Cooling Network',
  },
};

export function translateNetworkName(lang: Lang, net: string): string {
  return NETWORK_NAMES_I18N[lang]?.[net] ?? NETWORK_NAMES_I18N.pl[net] ?? net;
}

const MEDIA_SHORT_EN: Record<string, string> = {
  electric: 'Power MV/LV',
  water: 'Water',
  hydrogen: 'Hydrogen H2',
  thermal_heat: 'Heat',
  thermal_cool: 'Cooling',
};

export function translateMediaShort(lang: Lang, network: string, fallbackPl: string): string {
  if (lang === 'pl') return fallbackPl;
  return MEDIA_SHORT_EN[network] ?? fallbackPl;
}

interface ObjectEnEntry {
  name: string;
  category: string;
  description: string;
  capacity?: string;
}

const OBJECT_EN: Record<string, ObjectEnEntry> = {
  site_roads_prep: {
    name: 'F1. Site Roads, Grading, Fencing & Site Office',
    category: 'Zone F: Site Infrastructure',
    description:
      'Site handover (240×160 m plot), grading, main gate (X=80, Z=0), north-south and east-west service roads, office driveway, one-way HRS drive-through lane, perimeter fence, and construction site office.',
  },
  site_lighting: {
    name: 'F2. Site & Roadway Lighting',
    category: 'Zone F: Site Infrastructure',
    description:
      'LED roadway lighting poles along the main gate boulevard (X=80), east-west spine road (Z=75), office driveway, and HRS refueling loop.',
  },
  wind_turbine: {
    name: '1. Wind Turbine',
    category: 'Zone E: Renewables (RES)',
    description:
      'Tubular mast Ø 3.5×45 m, rotor Ø 28 m. Safety exclusion zone R = 15 m.',
    capacity: '2.4 MW',
  },
  pv_field: {
    name: '2. Solar PV Array',
    category: 'Zone E: Renewables (RES)',
    description:
      'Tilted south-facing PV tracker/table array spanning 70×18 m footprint.',
    capacity: '3.2 MWp',
  },
  water_well: {
    name: '3. Deep Water Well',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Raw groundwater wellhead housing Ø 3.0×4.0 m (head of the water-to-hydrogen train).',
    capacity: '12 m³/h',
  },
  water_treatment: {
    name: '4. Water Treatment Plant (WTP)',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'RO/EDI demineralization module (14×10 m) supplying ultra-pure feedwater to the H2 electrolyzer.',
    capacity: '10.5 m³/h EDI',
  },
  electrolyzer: {
    name: '5. H2 Electrolyzer',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Electrolytic H2 production unit with low-grade waste heat recovery. Safety zone R = 12 m.',
    capacity: '65 kg H2/h',
  },
  h2_compressor_dryer: {
    name: '6. H2 Compression & Drying',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Multi-stage H2 gas compression and PSA drying upstream of the main buffer. Safety zone R = 15 m.',
    capacity: '65 kg H2/h',
  },
  h2_storage_main: {
    name: '7. H2 Buffer Storage',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Horizontal pressure vessel Ø 4.5 m, length 14 m on concrete saddles. Safety zone R = 25 m.',
    capacity: 'H2 Buffer 300 bar',
  },
  fuel_cell_chp: {
    name: '11. Fuel Cell (CHP)',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Combined heat and power generation for the Manufacturing Plant and Office Building. Safety zone R = 12 m.',
    capacity: '1.8 MW el.',
  },
  thermal_chiller_buffers: {
    name: '12. Heat, Chiller & Thermal Buffers',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Absorption/compression chiller plant with hot-water and chilled-water thermal buffer tanks (14×9 m).',
    capacity: '2.4 MW th/cool',
  },
  bess_inverter_hub: {
    name: '13. BESS & Power Electronics Hub',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'Battery energy storage system with bidirectional DC/AC and DC/DC converters coupling the island bus. Safety zone R = 8 m.',
    capacity: 'BESS Dynamic Buffer',
  },
  grid_connection: {
    name: '14. Grid Interconnection Point',
    category: 'Zone C: H2 Island, Conversion & Grid',
    description:
      'MV/HV substation switchgear and bidirectional revenue metering at the national grid tie-in.',
    capacity: 'Grid Tie MV/HV',
  },
  h2_chiller_hrs: {
    name: '8. H2 HRS Chiller',
    category: 'Zone D: HRS Refueling Station',
    description:
      'Hydrogen pre-cooling unit (-40°C) upstream of the HRS dispenser. Safety zone R = 10 m.',
    capacity: '110 kW cooling',
  },
  hrs_buffer_high_p: {
    name: '9. HRS High-Pressure Buffer',
    category: 'Zone D: HRS Refueling Station',
    description:
      'Vertical high-pressure cascade storage Ø 2.6×9 m (700/900 bar). Safety zone R = 18 m.',
    capacity: '700 bar Cascade',
  },
  hrs_dispenser: {
    name: '10. HRS Dispenser & Canopy',
    category: 'Zone D: HRS Refueling Station',
    description:
      'Drive-through hydrogen refueling bay for passenger FCEVs and tube trailers without reversing. Safety zone R = 15 m.',
    capacity: '42 kg H2/h',
  },
  factory_plant: {
    name: '15. Manufacturing Plant (Main Load)',
    category: 'Zone B: Manufacturing Plant',
    description:
      'Production hall 55×36 m (height 14 m): consuming MV electricity, process heat, and chilled water.',
    capacity: '3.6 MW (utilities)',
  },
  office_building: {
    name: '16. Office Building',
    category: 'Zone A: Office & Entrance',
    description:
      'Main entrance office & control center 28×16 m (height 10.5 m): LV power, HVAC heating/cooling, and island SCADA dispatch.',
    capacity: '0.35 MW (utilities)',
  },
};

export function translateObjectName(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || OBJECT_EN[id]?.name || fallback;
}

export function translateObjectCategory(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || OBJECT_EN[id]?.category || fallback;
}

export function translateObjectDescription(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || OBJECT_EN[id]?.description || fallback;
}

export function translateObjectCapacity(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || OBJECT_EN[id]?.capacity || fallback;
}

const PIPE_EN: Record<string, { name: string; medium: string }> = {
  conn_pwr_wind_bess: {
    name: 'MV/LV Feeder: Wind Turbine → BESS Hub',
    medium: 'RES MV/LV Power',
  },
  conn_pwr_pv_bess: {
    name: 'DC/AC Feeder: Solar PV Array → BESS Hub',
    medium: 'Solar PV DC/AC Power',
  },
  conn_pwr_bess_grid: {
    name: 'Main Tie Feeder: BESS Hub ↔ Grid Interconnection',
    medium: '15 kV MV Power (Bidirectional)',
  },
  conn_pwr_bess_h2: {
    name: 'Power Feeder: BESS Hub → Electrolyzer & Compressor',
    medium: 'DC/AC Process Power',
  },
  conn_pwr_hub_factory: {
    name: 'Main Feeder: Power Hub → Manufacturing Plant',
    medium: 'MV Supply — Plant',
  },
  conn_pwr_hub_office: {
    name: 'Power Feeder: Power Hub → Office Building',
    medium: 'LV Supply + SCADA — Office',
  },
  conn_pwr_bess_well: {
    name: 'Zone C Feeder: BESS → 3. Deep Water Well',
    medium: '0.4 kV LV Supply — Well',
  },
  conn_pwr_bess_comp: {
    name: 'Zone C Feeder: BESS → 6. H2 Compression & Drying',
    medium: 'MV/LV Supply — H2 Compressor',
  },
  conn_pwr_bess_chiller8: {
    name: 'Zone D Feeder: BESS → 8. H2 HRS Chiller',
    medium: 'LV Supply — HRS Chiller',
  },
  conn_pwr_bess_hrs9: {
    name: 'Zone D Feeder: BESS → 9. HRS High-Pressure Buffer',
    medium: 'LV Supply + I&C — HP Buffer',
  },
  conn_pwr_bess_disp10: {
    name: 'Zone D Feeder: BESS → 10. HRS Dispenser',
    medium: 'LV Supply + POS — HRS Dispenser',
  },
  conn_h2o_well_suw: {
    name: 'Raw Water Line: Deep Well → WTP',
    medium: 'Raw Groundwater',
  },
  conn_h2o_suw_ely: {
    name: 'Demineralized Water Line: WTP → H2 Electrolyzer',
    medium: 'EDI Demineralized Water',
  },
  conn_h2_ely_comp: {
    name: 'H2 Pipeline (LP): Electrolyzer → Compression & Drying',
    medium: 'Hydrogen H2 (LP)',
  },
  conn_h2_comp_buf: {
    name: 'H2 Pipeline (MP/HP): Compressor → H2 Buffer Storage',
    medium: 'Hydrogen H2 (MP/HP)',
  },
  conn_h2_buf_chp: {
    name: 'H2 Pipeline: H2 Buffer Storage → Fuel Cell (CHP)',
    medium: 'Hydrogen H2 to CHP',
  },
  conn_h2_buf_hrs: {
    name: 'H2 Trunk to HRS: Buffer Storage → Chiller / HP Buffer',
    medium: 'Hydrogen H2 to HRS',
  },
  conn_h2_hrs_disp: {
    name: 'H2 High-Pressure Line (700 bar): HP Buffer → Dispenser',
    medium: 'Pre-cooled H2 700 bar (-40°C)',
  },
  conn_th_chp_buffers: {
    name: 'HEAT Trunk: Fuel Cell CHP → Heat & Thermal Buffers',
    medium: 'CHP Process Heat (90/70°C)',
  },
  conn_th_buffers_factory: {
    name: 'HEAT Trunk: Thermal Buffers → Manufacturing Plant',
    medium: 'Process Heat (90/70°C)',
  },
  conn_cool_buffers_factory: {
    name: 'COOLING Trunk: Chiller Hub → Manufacturing Plant',
    medium: 'Chilled Water / Cooling (6/12°C)',
  },
  conn_th_buffers_office: {
    name: 'HEAT Trunk: Thermal Buffers → Office Building',
    medium: 'HVAC Heating (80/60°C)',
  },
  conn_cool_buffers_office: {
    name: 'COOLING Trunk: Chiller Hub → Office Building',
    medium: 'HVAC Chilled Water (6/12°C)',
  },
  conn_cool_buffers_hrs: {
    name: 'COOLING Trunk: Chiller Hub → 8. H2 HRS Chiller',
    medium: 'Glycol Pre-cooling Loop for HRS',
  },
};

export function translatePipeName(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || PIPE_EN[id]?.name || fallback;
}

export function translatePipeMedium(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || PIPE_EN[id]?.medium || fallback;
}

const TASK_EN: Record<string, string> = {
  T01: 'F1. Site Roads, Grading, Fencing & Site Office',
  T02: 'F2. Site & Roadway Lighting',
  T03: '1. Wind Turbine — Civil Works (Foundation)',
  T04: '1. Wind Turbine — Technology (Tower, Nacelle, Rotor)',
  T05: '1. Wind Turbine — Electrical & I&C',
  T06: '2. Solar PV Array — Civil Works (Mounting Structure)',
  T07: '2. Solar PV Array — Technology (PV Module Installation)',
  T08: '2. Solar PV Array — Electrical & I&C (DC/AC Inverters)',
  T09: '10. HRS Dispenser — Civil Works',
  T10: '10. HRS Dispenser — Technology',
  T11: '10. HRS Dispenser — Electrical & I&C',
  T12: '9. HRS High-Pressure Buffer — Civil Works',
  T13: '9. HRS High-Pressure Buffer — Technology',
  T14: '9. HRS High-Pressure Buffer — Electrical & I&C',
  T15: '8. H2 HRS Chiller — Civil Works',
  T16: '8. H2 HRS Chiller — Technology',
  T17: '8. H2 HRS Chiller — Electrical & I&C',
  T18: '3. Deep Water Well — Civil Works',
  T19: '3. Deep Water Well — Technology',
  T20: '3. Deep Water Well — Electrical & I&C',
  T21: '13. BESS & Power Electronics — Civil Works',
  T22: '13. BESS & Power Electronics — Technology',
  T23: '13. BESS & Power Electronics — Electrical & I&C',
  T24: '4. Water Treatment Plant (WTP) — Civil Works',
  T25: '4. Water Treatment Plant (WTP) — Technology',
  T26: '4. Water Treatment Plant (WTP) — Electrical & I&C',
  T27: '5. H2 Electrolyzer — Civil Works',
  T28: '5. H2 Electrolyzer — Technology',
  T29: '5. H2 Electrolyzer — Electrical & I&C',
  T30: '6. H2 Compression & Drying — Civil Works',
  T31: '6. H2 Compression & Drying — Technology',
  T32: '6. H2 Compression & Drying — Electrical & I&C',
  T33: '7. H2 Buffer Storage — Civil Works',
  T34: '7. H2 Buffer Storage — Technology',
  T35: '7. H2 Buffer Storage — Electrical & I&C',
  T36: '11. Fuel Cell (CHP) — Civil Works',
  T37: '11. Fuel Cell (CHP) — Technology',
  T38: '11. Fuel Cell (CHP) — Electrical & I&C',
  T39: '12. Heat, Chiller & Thermal Buffers — Civil Works',
  T40: '12. Heat, Chiller & Thermal Buffers — Technology',
  T41: '12. Heat, Chiller & Thermal Buffers — Electrical & I&C',
  T42: '14. Grid Interconnection Point — Civil Works',
  T43: '14. Grid Interconnection Point — Technology',
  T44: '14. Grid Interconnection Point — Electrical & I&C',
  T45: '15. Manufacturing Plant — Civil Works (Structure & Slab)',
  T46: '15. Manufacturing Plant — Technology (Process Lines)',
  T47: '15. Manufacturing Plant — Electrical & I&C',
  T48: '16. Office Building — Civil Works (Shell & Fit-Out)',
  T49: '16. Office Building — Technology (HVAC & Plumbing)',
  T50: '16. Office Building — Electrical & I&C (BMS, Power)',
  T51: 'M1. Electrical Trunk — Trenching & Pipe Racks',
  T52: 'M1. Electrical Trunk — Cable Trays & Power Cables',
  T53: 'M1. Electrical Trunk — Terminations, Tests & I&C',
  T54: 'M2. Heat & Cooling Network — Trenching & Supports',
  T55: 'M2. Heat & Cooling Network — Pre-insulated Piping',
  T56: 'M2. Heat & Cooling Network — Valves & Instrumentation',
  T57: 'M3. Hydrogen H2 Trunk — Racks & Foundations',
  T58: 'M3. Hydrogen H2 Trunk — High-Pressure H2 Piping',
  T59: 'M3. Hydrogen H2 Trunk — Gas Detection & Safety Valves',
  T60: 'CC-1: Raw & Treated Water Train (Units 3 + 4)',
  T61: 'CC-2: Electrical Bus, BESS & Grid Tie (Units 13 + 14)',
  T62: 'CC-3: RES Generation — Wind & PV (Units 1 + 2)',
  T63: 'CC-4: H2 Production & Storage Train (Units 5 + 6 + 7)',
  T64: 'CC-5: HRS Hydrogen Refueling Station (Units 8 + 9 + 10)',
  T65: 'CC-6: Fuel Cell CHP & Thermal Hub (Units 11 + 12)',
  T66: 'CC-7: End Loads & Grid Integration (Plant + Office)',
  T67: 'HC: Full Energy Island Hot Commissioning & Trial Run',
  T68: 'Final Completion & Handover to Client',
};

export function translateTaskName(
  lang: Lang,
  id: string,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  return overrideEn || TASK_EN[id] || fallback;
}

const STATUS_REPLACEMENTS_EN: [RegExp, string][] = [
  [/(\d+),(\d+)/g, '$1.$2'],
  [/napełnienia/gi, 'fill level'],
  [/kW chłodu/gi, 'kW cooling'],
  [/MW chłodu/gi, 'MW cooling'],
  [/MW ciepła/gi, 'MW heat'],
  [/MW th\/chł\./gi, 'MW th/cool'],
  [/MW el\. \(postój\)/gi, 'MW el. (standby)'],
  [/MW el\./gi, 'MW el.'],
  [/\(ładowanie\)/gi, '(charging)'],
  [/\(rozładowanie\)/gi, '(discharging)'],
  [/\(eksport do KSE\)/gi, '(grid export)'],
  [/\(pobór z KSE\)/gi, '(grid import)'],
  [/\(praca wyspowa\)/gi, '(island mode)'],
  [/\(SZR otwarty\)/gi, '(breaker open)'],
  [/\(media\)/gi, '(utilities)'],
  [/\beksport\b/gi, 'export'],
  [/\bimport\b/gi, 'import'],
  [/\bsynchr\./gi, 'sync'],
  [/\(awaryjne\)/gi, '(critical)'],
  [/\(podtrzymanie\)/gi, '(backup)'],
];

export function translateTelemetryText(
  lang: Lang,
  fallback: string,
  overrideEn?: string
): string {
  if (lang === 'pl') return fallback;
  if (overrideEn) return overrideEn;
  let out = fallback;
  for (const [re, rep] of STATUS_REPLACEMENTS_EN) {
    out = out.replace(re, rep);
  }
  return out;
}
