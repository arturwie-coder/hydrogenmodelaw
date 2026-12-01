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
    camOfficeFactory: 'Office & Factory',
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
  summer_peak_oze: {
    name: 'OZE Peak + H2 Production',
    summary:
      'Strong wind and full sun: electrolyzer produces 62 kg H2/h, BESS charges, excess exported to grid.',
  },
  night_calm_chp: {
    name: 'Windless Night + CHP Backup',
    summary:
      'No PV and weak wind: fuel cell CHP and BESS cover factory & office load using stored H2.',
  },
  island_grid_outage: {
    name: 'Island Mode (Grid Outage)',
    summary:
      'Grid connection open (0 MW): local OZE + BESS + CHP stabilize voltage and supply critical loads.',
  },
};

export function translateScenarioName(lang: Lang, id: string, fallback: string): string {
  if (lang === 'pl') return fallback;
  return SCENARIO_EN[id]?.name ?? fallback;
}

export function translateScenarioSummary(lang: Lang, id: string, fallback: string): string {
  if (lang === 'pl') return fallback;
  return SCENARIO_EN[id]?.summary ?? fallback;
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

const OBJECT_EN: Record<string, { name: string; category: string }> = {
  site_roads_prep: {
    name: '0. Internal Roads, Grading & Site Office',
    category: 'Zone F: Site Infrastructure',
  },
  site_lighting: {
    name: '0b. Site & Road Lighting',
    category: 'Zone F: Site Infrastructure',
  },
  wind_turbine: {
    name: '1. Wind Turbine (3.4 MW)',
    category: 'Zone E: Renewables',
  },
  pv_field: {
    name: '2. Solar PV Farm (1.8 MWp)',
    category: 'Zone E: Renewables',
  },
  water_well: {
    name: '3. Deep Water Well',
    category: 'Zone C: H2, Water & Grid Island',
  },
  water_treatment: {
    name: '4. Water Treatment Plant (EDI)',
    category: 'Zone C: H2, Water & Grid Island',
  },
  electrolyzer: {
    name: '5. PEM Electrolyzer (3.2 MW)',
    category: 'Zone C: H2, Water & Grid Island',
  },
  h2_compressor_dryer: {
    name: '6. H2 Compressor & Dryer',
    category: 'Zone C: H2, Water & Grid Island',
  },
  h2_storage_main: {
    name: '7. Main H2 Storage Buffer (45 bar)',
    category: 'Zone C: H2, Water & Grid Island',
  },
  fuel_cell_chp: {
    name: '11. Hydrogen Fuel Cell CHP',
    category: 'Zone C: H2, Water & Grid Island',
  },
  thermal_chiller_buffers: {
    name: '12. Heat, Chiller & Thermal Buffers',
    category: 'Zone C: H2, Water & Grid Island',
  },
  bess_inverter_hub: {
    name: '13. BESS Battery & Power Electronics',
    category: 'Zone C: H2, Water & Grid Island',
  },
  grid_connection: {
    name: '14. Grid Connection / Export Point',
    category: 'Zone C: H2, Water & Grid Island',
  },
  h2_chiller_hrs: {
    name: '8. HRS Hydrogen Pre-Chiller (-40°C)',
    category: 'Zone D: HRS Refueling Station',
  },
  hrs_buffer_high_p: {
    name: '9. High-Pressure HRS Buffer (700 bar)',
    category: 'Zone D: HRS Refueling Station',
  },
  hrs_dispenser: {
    name: '10. HRS Refueling Dispenser & Canopy',
    category: 'Zone D: HRS Refueling Station',
  },
  factory_plant: {
    name: '15. Industrial Factory (Main Load)',
    category: 'Zone B: Factory',
  },
  office_building: {
    name: '16. Office & Dispatch Building',
    category: 'Zone A: Office',
  },
};

export function translateObjectName(lang: Lang, id: string, fallback: string): string {
  if (lang === 'pl') return fallback;
  return OBJECT_EN[id]?.name ?? fallback;
}

export function translateObjectCategory(lang: Lang, id: string, fallback: string): string {
  if (lang === 'pl') return fallback;
  return OBJECT_EN[id]?.category ?? fallback;
}
