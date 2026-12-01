import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  AppMode,
  CameraPresetId,
  ComputedTask,
  ConstructionPhase,
  Object4DState,
  ObjectKind,
  ProjectModel,
  ScenarioDef,
  SeasonId,
  SelectionTarget,
  ZoneId,
} from '../types/bim';
import {
  BuiltObjectHandle,
  BuiltPipeHandle,
  PROGRESS_BAR_LEN,
  buildBimObject,
  buildPipeRoute,
} from '../engine/modelBuilders';
import { createProceduralTextures } from '../engine/proceduralTextures';
import {
  addDaysToIso,
  computeObject4DStates,
  computeObjectMediaBalances,
  getPipe4DStatus,
  getSeasonFromIsoDate,
} from '../engine/scheduler';
import {
  ArrowVisualState,
  SequenceRuntimeState,
  evaluateSequenceState,
} from '../engine/scenarioSequence';
import { TrafficAndAtmosphereManager } from '../engine/trafficAndAtmosphere';

interface Props {
  lang?: 'pl' | 'en';
  project: ProjectModel;
  computedTasks: ComputedTask[];
  mode: AppMode;
  currentDay: number;
  activeScenario: ScenarioDef;
  scenarioTrigger: number;
  onSequenceAutoSwitch?: () => void;
  zoneFilter: ZoneId | 'ALL';
  phaseFilter: ConstructionPhase | 'ALL';
  showPreStartGhost: boolean;
  showZoneOverlays: boolean;
  showWorkBars: boolean;
  showSimBars: boolean;
  season: SeasonId;
  flowSpeedMultiplier: number;
  cameraPreset: CameraPresetId;
  cameraPresetTrigger: number;
  selection: SelectionTarget;
  onSelect: (target: SelectionTarget) => void;
  onWeatherChange?: (isRaining: boolean) => void;
  onUfoFlyover?: () => void;
  onSheepClick?: () => void;
  onVehicleHorn?: () => void;
  fogEnabled: boolean;
  introActive: boolean;
  onIntroProgress?: (progress: number) => void;
  onIntroComplete?: () => void;
}

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  all: { pos: [-25, 115, -55], target: [120, 5, 82] },
  h2_hrs: { pos: [105, 58, 28], target: [108, 4, 102] },
  office_factory: { pos: [105, 62, -28], target: [110, 6, 40] },
  oze: { pos: [135, 68, 228], target: [130, 16, 142] },
};

// Reusable math objects (zero per-frame allocations)
const _tmpPos = new THREE.Vector3();
const _tmpTargetPos = new THREE.Vector3();
const _tmpCamTarget = new THREE.Vector3();
const _tmpColorA = new THREE.Color('#475569');
const _tmpColorCold = new THREE.Color('#06b6d4');
const _tmpColorHot = new THREE.Color('#f59e0b');
const _tmpColorSelect = new THREE.Color('#ffffff');
const _arrowYellow = new THREE.Color('#facc15');
const _arrowNavy = new THREE.Color('#1e3a8a');
const _arrowRed = new THREE.Color('#ef4444');
const _arrowBlack = new THREE.Color('#0f172a');
const _arrowBlackEmissive = new THREE.Color('#334155');
const _tmpArrowColor = new THREE.Color();

function getArrowPaletteColor(tag: ArrowVisualState['colorFrom']): THREE.Color {
  switch (tag) {
    case 'yellow':
      return _arrowYellow;
    case 'navy':
      return _arrowNavy;
    case 'red':
      return _arrowRed;
    case 'black':
    default:
      return _arrowBlack;
  }
}

export const EnergyIslandViewport: React.FC<Props> = ({
  lang = 'pl',
  project,
  computedTasks,
  mode,
  currentDay,
  activeScenario,
  scenarioTrigger,
  onSequenceAutoSwitch,
  zoneFilter,
  phaseFilter,
  showPreStartGhost,
  showZoneOverlays,
  showWorkBars,
  showSimBars,
  season,
  flowSpeedMultiplier,
  cameraPreset,
  cameraPresetTrigger,
  selection,
  onSelect,
  onWeatherChange,
  onUfoFlyover,
  onSheepClick,
  onVehicleHorn,
  fogEnabled,
  introActive,
  onIntroProgress,
  onIntroComplete,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Store latest reactive state in refs so WebGL scene never tears down on UI changes
  const stateRef = useRef({
    lang,
    mode,
    currentDay,
    activeScenario,
    scenarioTrigger,
    zoneFilter,
    phaseFilter,
    showPreStartGhost,
    showZoneOverlays,
    showWorkBars,
    showSimBars,
    season,
    flowSpeedMultiplier,
    selection,
    computedTasks,
    fogEnabled,
    introActive,
  });
  stateRef.current = {
    lang,
    mode,
    currentDay,
    activeScenario,
    scenarioTrigger,
    zoneFilter,
    phaseFilter,
    showPreStartGhost,
    showZoneOverlays,
    showWorkBars,
    showSimBars,
    season,
    flowSpeedMultiplier,
    selection,
    computedTasks,
    fogEnabled,
    introActive,
  };

  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const onSequenceAutoSwitchRef = useRef(onSequenceAutoSwitch);
  onSequenceAutoSwitchRef.current = onSequenceAutoSwitch;
  const onWeatherChangeRef = useRef(onWeatherChange);
  onWeatherChangeRef.current = onWeatherChange;
  const onUfoFlyoverRef = useRef(onUfoFlyover);
  onUfoFlyoverRef.current = onUfoFlyover;
  const onSheepClickRef = useRef(onSheepClick);
  onSheepClickRef.current = onSheepClick;
  const onVehicleHornRef = useRef(onVehicleHorn);
  onVehicleHornRef.current = onVehicleHorn;
  const onIntroProgressRef = useRef(onIntroProgress);
  onIntroProgressRef.current = onIntroProgress;
  const onIntroCompleteRef = useRef(onIntroComplete);
  onIntroCompleteRef.current = onIntroComplete;

  const camAnimRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(...CAMERA_PRESETS.all.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.all.target),
  });

  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraPreset];
    if (preset) {
      camAnimRef.current.pos.set(...preset.pos);
      camAnimRef.current.target.set(...preset.target);
      camAnimRef.current.active = true;
    }
  }, [cameraPreset, cameraPresetTrigger]);

  useEffect(() => {
    if (!introActive) {
      camAnimRef.current.pos.set(...CAMERA_PRESETS.all.pos);
      camAnimRef.current.target.set(...CAMERA_PRESETS.all.target);
      camAnimRef.current.active = true;
    }
  }, [introActive]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const canvas = renderer.domElement;
    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0f1724');
    const horizonFog = new THREE.FogExp2('#1c2d42', 0.00112);
    scene.fog = stateRef.current.fogEnabled ? horizonFog : null;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 1600);
    camera.position.set(...CAMERA_PRESETS.all.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...CAMERA_PRESETS.all.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 18;
    controls.maxDistance = 420;
    controls.update();

    const cancelCamAnim = () => {
      camAnimRef.current.active = false;
    };
    controls.addEventListener('start', cancelCamAnim);

    // 3-point outdoor engineering lighting rig (<= 1 shadow caster)
    const hemiLight = new THREE.HemisphereLight('#93c5fd', '#1e293b', 0.92);
    hemiLight.position.set(120, 120, 80);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff5e4', 2.05);
    keyLight.position.set(40, 145, -35);
    keyLight.target.position.set(120, 0, 80);
    scene.add(keyLight.target);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 20;
    keyLight.shadow.camera.far = 380;
    keyLight.shadow.camera.left = -155;
    keyLight.shadow.camera.right = 155;
    keyLight.shadow.camera.top = 135;
    keyLight.shadow.camera.bottom = -135;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#bae6fd', 0.72);
    rimLight.position.set(220, 85, 220);
    scene.add(rimLight);

    // Surrounding terrain context (so plot doesn't float in void)
    const terrainGeo = new THREE.PlaneGeometry(1600, 1600);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = new THREE.MeshStandardMaterial({
      color: '#111a27',
      roughness: 0.95,
      metalness: 0.02,
    });
    const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
    terrainMesh.position.set(120, -0.32, 80);
    terrainMesh.receiveShadow = true;
    scene.add(terrainMesh);

    // Procedural Textures & BIM Models
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(project, maxAniso);

    const objectHandles = new Map<ObjectKind, BuiltObjectHandle>();
    const clickableRoots: THREE.Object3D[] = [];

    for (const objDef of project.objects) {
      const handle = buildBimObject(objDef, textures);
      scene.add(handle.root);
      objectHandles.set(objDef.id, handle);
      clickableRoots.push(handle.root);
    }

    // Zone border highlight frames (toggleable)
    const zoneFrameGroup = new THREE.Group();
    for (const z of project.zones) {
      if (z.id === 'F') continue;
      const geo = new THREE.EdgesGeometry(
        new THREE.BoxGeometry(z.bounds.w, 0.2, z.bounds.d)
      );
      const mat = new THREE.LineBasicMaterial({
        color: z.color,
        transparent: true,
        opacity: 0.7,
      });
      const line = new THREE.LineSegments(geo, mat);
      line.position.set(
        z.bounds.x + z.bounds.w / 2,
        0.12,
        z.bounds.z + z.bounds.d / 2
      );
      line.userData.zoneId = z.id;
      zoneFrameGroup.add(line);
    }
    scene.add(zoneFrameGroup);

    // Pipe & Cable Networks (excluded from camera collision so camera can pass through pipes)
    const pipeHandles = new Map<string, BuiltPipeHandle>();
    for (const pipeDef of project.pipes) {
      const pHandle = buildPipeRoute(pipeDef);
      scene.add(pHandle.root);
      pipeHandles.set(pipeDef.id, pHandle);
      clickableRoots.push(pHandle.root);
    }

    // Building collision bounds (camera cannot pass through buildings/objects, only pipes)
    interface BuildingCollider {
      id: ObjectKind;
      isCyl: boolean;
      cx: number;
      cz: number;
      halfW: number;
      halfD: number;
      radius: number;
      minY: number;
      maxY: number;
    }
    const buildingColliders: BuildingCollider[] = [];
    for (const objDef of project.objects) {
      if (objDef.id === 'site_roads_prep' || objDef.id === 'site_lighting') continue;
      const [ox, oy, oz] = objDef.position;
      const [w, h, d] = objDef.dimensions;
      if (objDef.shape === 'cylinder_v' || objDef.shape === 'turbine') {
        const radius = objDef.shape === 'turbine' ? Math.max(w / 2, 2.6) : w / 2;
        buildingColliders.push({
          id: objDef.id,
          isCyl: true,
          cx: ox,
          cz: oz,
          halfW: radius,
          halfD: radius,
          radius,
          minY: oy,
          maxY: oy + h + (objDef.shape === 'turbine' ? 4.5 : 0.8),
        });
      } else if (objDef.shape === 'cylinder_h') {
        buildingColliders.push({
          id: objDef.id,
          isCyl: false,
          cx: ox,
          cz: oz,
          halfW: w / 2,
          halfD: d / 2,
          radius: 0,
          minY: Math.max(0, oy - h / 2),
          maxY: oy + h / 2 + 0.6,
        });
      } else {
        buildingColliders.push({
          id: objDef.id,
          isCyl: false,
          cx: ox,
          cz: oz,
          halfW: w / 2,
          halfD: d / 2,
          radius: 0,
          minY: oy,
          maxY: oy + h + 0.8,
        });
      }
    }

    // Traffic, Pedestrians, Sky Flyers & Weather Manager
    const trafficAndAtmosphere = new TrafficAndAtmosphereManager(scene);
    clickableRoots.push(trafficAndAtmosphere.getSheepClickableRoot());
    let lastRainingState = false;
    let lastGreenMode = false;
    const activeConstructionIds: ObjectKind[] = [];

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for object, pipe & sheep selection
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastMoveTime = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const findHitResult = (): { target: SelectionTarget; sheepId?: string } => {
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableRoots, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (cur.userData?.hitType && cur.userData?.hitId) {
            if (!cur.visible) break;
            if (cur.userData.hitType === 'sheep') {
              return { target: null, sheepId: cur.userData.hitId as string };
            }
            if (cur.userData.hitType === 'object') {
              return {
                target: { type: 'object', id: cur.userData.hitId as ObjectKind },
              };
            }
            if (cur.userData.hitType === 'pipe') {
              return {
                target: { type: 'pipe', id: cur.userData.hitId as string },
              };
            }
          }
          cur = cur.parent;
        }
      }
      return { target: null };
    };

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      updatePointer(e);
      const res = findHitResult();
      if (res.sheepId) {
        trafficAndAtmosphere.triggerSheepHop(res.sheepId);
        onSheepClickRef.current?.();
        return;
      }
      onSelectRef.current(res.target);
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastMoveTime < 60) return;
      lastMoveTime = now;
      updatePointer(e);
      const res = findHitResult();
      canvas.style.cursor = res.target || res.sheepId ? 'pointer' : 'grab';
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('pointermove', onPointerMove);

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Animation loop (with software WebGL fence pacing)
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let seqKey = '';
    let seqStartElapsed: number | null = null;
    let seqAutoSwitched = false;

    const applySceneState = (delta: number, elapsed: number) => {
      const st = stateRef.current;
      scene.fog = st.fogEnabled ? horizonFog : null;
      zoneFrameGroup.visible = st.showZoneOverlays;
      if (st.showZoneOverlays) {
        for (const child of zoneFrameGroup.children) {
          child.visible =
            st.zoneFilter === 'ALL' || child.userData.zoneId === st.zoneFilter;
        }
      }

      // Toggle landscaped green grass ground in Simulation mode vs construction pad in 4D
      const isGreenNow = st.mode === 'simulation';
      if (isGreenNow !== lastGreenMode) {
        lastGreenMode = isGreenNow;
        const siteHandle = objectHandles.get('site_roads_prep');
        if (siteHandle?.sitePlanTopMat) {
          siteHandle.sitePlanTopMat.map = isGreenNow
            ? textures.sitePlanGreen
            : textures.sitePlan;
          siteHandle.sitePlanTopMat.needsUpdate = true;
        }
        terrainMat.color.set(isGreenNow ? '#1e3c1c' : '#111a27');
      }

      const objStates: Record<ObjectKind, Object4DState> | null =
        st.mode === '4d'
          ? computeObject4DStates(st.currentDay, st.computedTasks, project.objects)
          : null;

      // Evaluate shutdown / startup sequential state when active in simulation mode
      let seqState: SequenceRuntimeState | null = null;
      const scenKind = st.activeScenario.kind;
      if (
        st.mode === 'simulation' &&
        (scenKind === 'shutdown' || scenKind === 'startup')
      ) {
        const nextKey = `${st.mode}:${st.activeScenario.id}:${st.scenarioTrigger}`;
        if (nextKey !== seqKey || seqStartElapsed === null) {
          seqKey = nextKey;
          seqStartElapsed = elapsed;
          seqAutoSwitched = false;
        }
        seqState = evaluateSequenceState(scenKind, elapsed - seqStartElapsed);
        if (scenKind === 'startup' && seqState.completed && !seqAutoSwitched) {
          seqAutoSwitched = true;
          onSequenceAutoSwitchRef.current?.();
        }
      } else {
        seqKey = '';
        seqStartElapsed = null;
        seqAutoSwitched = false;
      }

      const handoverTask = st.computedTasks.find(
        (t) => t.phase === 'Odbiór i przekazanie'
      );
      const handoverActiveNow = handoverTask
        ? st.currentDay >= handoverTask.startDay && st.currentDay < handoverTask.endDay
        : false;

      activeConstructionIds.length = 0;

      // Update BIM Objects
      objectHandles.forEach((handle, id) => {
        const isSelected =
          st.selection?.type === 'object' && st.selection.id === id;
        const zoneMatches =
          st.zoneFilter === 'ALL' || handle.def.zone === st.zoneFilter;

        if (st.mode === 'simulation' || !objStates) {
          const isGroundPad = id === 'site_roads_prep';
          handle.root.visible = isGroundPad ? true : zoneMatches;
          handle.civilGroup.visible = true;
          handle.civilGroup.scale.set(1, 1, 1);
          handle.techGroup.visible = true;
          handle.techGroup.scale.set(1, 1, 1);
          handle.elecGroup.visible = true;
          handle.ghostGroup.visible = false;

          const act = seqState ? (seqState.objectActivity[id] ?? 1) : 1;

          const dimGround = isGroundPad && !zoneMatches;
          for (const m of handle.materials) {
            m.opacity = dimGround ? 0.55 : 1;
            m.transparent = dimGround;
            if (isSelected) {
              m.emissive.copy(_tmpColorSelect);
              m.emissiveIntensity = 0.24;
            } else if (m === handle.lampEmissiveMat) {
              m.emissive.set('#fde047');
              m.emissiveIntensity = 1.1 * act;
            } else {
              m.emissive.setHex(0x000000);
              m.emissiveIntensity = 0;
            }
          }

          // Turn OFF Budowa 4D progress bars in Simulation mode
          if (handle.progressGroup) {
            handle.progressGroup.visible = false;
          }

          // Update 3D sequence indicator arrows (WYŁĄCZENIE / WŁĄCZENIE)
          if (handle.arrowGroup && handle.arrowMat && handle.arrowBaseY !== undefined) {
            const arrowSt = seqState?.arrows[id];
            if (seqState && arrowSt && arrowSt.visible && handle.root.visible) {
              handle.arrowGroup.visible = true;
              const dropOffset = (1 - arrowSt.dropProgress) * 18;
              const hoverOffset =
                arrowSt.dropProgress >= 0.99 ? Math.sin(elapsed * 3.4) * 0.16 : 0;
              handle.arrowGroup.position.y =
                handle.arrowBaseY + dropOffset + hoverOffset;

              const cFrom = getArrowPaletteColor(arrowSt.colorFrom);
              const cTo = getArrowPaletteColor(arrowSt.colorTo);
              _tmpArrowColor.lerpColors(cFrom, cTo, arrowSt.colorBlend);
              handle.arrowMat.color.copy(_tmpArrowColor);

              const isNearBlack =
                arrowSt.colorFrom === 'black' &&
                arrowSt.colorTo === 'yellow' &&
                arrowSt.colorBlend < 0.22;
              if (isNearBlack) {
                handle.arrowMat.emissive.lerpColors(
                  _arrowBlackEmissive,
                  _arrowYellow,
                  arrowSt.colorBlend
                );
                handle.arrowMat.emissiveIntensity = 0.25 + arrowSt.colorBlend * 0.4;
              } else {
                handle.arrowMat.emissive.copy(_tmpArrowColor);
                handle.arrowMat.emissiveIntensity = 0.62;
              }
            } else {
              handle.arrowGroup.visible = false;
            }
          }

          // Show Simulation 5-network Production (+) / Demand (-) bars
          if (handle.simBarsGroup) {
            handle.simBarsGroup.visible = st.showSimBars && handle.root.visible;
            if (handle.simBarsGroup.visible) {
              const balances = computeObjectMediaBalances(
                id,
                st.activeScenario,
                st.lang,
                act
              );
              for (let i = 0; i < handle.simBars.length; i++) {
                const bar = handle.simBars[i];
                const bal = balances.find((b) => b.network === bar.network);
                const v = bal?.normalized ?? 0;
                const halfLen = PROGRESS_BAR_LEN / 2;
                if (Math.abs(v) < 0.01) {
                  bar.fillMesh.visible = false;
                } else {
                  bar.fillMesh.visible = true;
                  const frac = Math.min(1, Math.abs(v));
                  bar.fillMesh.scale.x = frac;
                  // Right (+X) = Produkcja, Left (-X) = Zapotrzebowanie
                  bar.fillMesh.position.x =
                    v >= 0 ? (halfLen * frac) / 2 : -(halfLen * frac) / 2;
                  bar.fillMat.emissiveIntensity = v >= 0 ? 0.72 : 0.32;
                }
              }
            }
          }

          // Wind turbine rotor animation proportional to scenario wind speed & sequence activity
          if (handle.rotorPivot) {
            const windFactor = Math.max(0.15, st.activeScenario.windSpeedMs / 8);
            handle.rotorPivot.rotation.z -= delta * 1.45 * windFactor * act;
          }
          return;
        }

        // Turn OFF simulation media bars & sequence arrows in 4D Construction mode
        if (handle.simBarsGroup) {
          handle.simBarsGroup.visible = false;
        }
        if (handle.arrowGroup) {
          handle.arrowGroup.visible = false;
        }

        // 4D Construction Mode
        const oState = objStates[id];
        const phaseMatches =
          st.phaseFilter === 'ALL' || oState.phase === st.phaseFilter;
        const isPreStart = oState.phase === 'Przed rozpoczęciem';
        const isGroundPad = id === 'site_roads_prep';

        if (isPreStart) {
          handle.root.visible =
            st.showPreStartGhost && zoneMatches && st.phaseFilter === 'ALL';
          handle.civilGroup.visible = false;
          handle.techGroup.visible = false;
          handle.elecGroup.visible = false;
          handle.ghostGroup.visible = st.showPreStartGhost;
        } else {
          handle.root.visible = isGroundPad
            ? true
            : zoneMatches && phaseMatches;
          handle.ghostGroup.visible = false;

          const activeCivil = oState.phase === 'Budowlanka';
          const activeTech = oState.phase === 'Technologia';
          const activeElec = oState.phase === 'Elektryczne + Sygnałowe';

          // Civil stage visibility & rise animation
          handle.civilGroup.visible = true;
          if (activeCivil && !oState.civilDone && oState.activeTask) {
            const p = THREE.MathUtils.clamp(
              (st.currentDay - oState.activeTask.startDay) /
                Math.max(1, oState.activeTask.durationDays),
              0.12,
              1
            );
            handle.civilGroup.scale.set(1, p, 1);
          } else {
            handle.civilGroup.scale.set(1, 1, 1);
          }

          // Tech stage
          handle.techGroup.visible = oState.civilDone || oState.techDone || activeTech;
          if (activeTech && !oState.techDone && oState.activeTask) {
            const p = THREE.MathUtils.clamp(
              (st.currentDay - oState.activeTask.startDay) /
                Math.max(1, oState.activeTask.durationDays),
              0.15,
              1
            );
            handle.techGroup.scale.set(1, p, 1);
          } else {
            handle.techGroup.scale.set(1, 1, 1);
          }

          // Elec stage
          handle.elecGroup.visible = oState.techDone || oState.elecDone || activeElec;

          // Material feedback by phase & filters
          const dimGround = isGroundPad && (!zoneMatches || !phaseMatches);
          for (const m of handle.materials) {
            m.opacity = dimGround ? 0.45 : 1;
            m.transparent = dimGround;

            if (isSelected) {
              m.emissive.copy(_tmpColorSelect);
              m.emissiveIntensity = 0.28;
            } else if (oState.coldCommActive) {
              m.emissive.copy(_tmpColorCold);
              m.emissiveIntensity = 0.22 + Math.sin(elapsed * 4) * 0.08;
            } else if (oState.hotCommActive) {
              m.emissive.copy(_tmpColorHot);
              m.emissiveIntensity = 0.24 + Math.sin(elapsed * 3.5) * 0.08;
            } else if (activeCivil || activeTech || activeElec) {
              m.emissive.copy(_tmpColorA);
              m.emissiveIntensity = 0.14;
            } else if (m === handle.lampEmissiveMat && oState.elecDone) {
              m.emissive.set('#fde047');
              m.emissiveIntensity = 0.9;
            } else {
              m.emissive.setHex(0x000000);
              m.emissiveIntensity = 0;
            }
          }

          // Spin turbine gently during hot commissioning or after handover
          if (handle.rotorPivot) {
            if (oState.hotCommActive) {
              handle.rotorPivot.rotation.z -= delta * 0.75;
            } else if (oState.handedOver) {
              handle.rotorPivot.rotation.z -= delta * 1.3;
            }
          }
        }

        if (
          handle.root.visible &&
          id !== 'site_roads_prep' &&
          id !== 'site_lighting' &&
          (oState.phase === 'Budowlanka' ||
            oState.phase === 'Technologia' ||
            oState.phase === 'Elektryczne + Sygnałowe' ||
            oState.phase === 'Rozruch na zimno' ||
            oState.phase === 'Rozruch na gorąco')
        ) {
          activeConstructionIds.push(id);
        }

        // Overhead 6-bar work progress lines ("Prace")
        if (handle.progressGroup) {
          handle.progressGroup.visible = st.showWorkBars && handle.root.visible;
          if (handle.progressGroup.visible) {
            for (const bar of handle.progressBars) {
              const pct = oState.phaseProgress[bar.phase] ?? 0;
              const frac = Math.max(0.001, pct / 100);
              bar.fillMesh.scale.x = frac;
              bar.fillMesh.position.x =
                -PROGRESS_BAR_LEN / 2 + (PROGRESS_BAR_LEN * frac) / 2;
              if (bar.phase === 'Odbiór i przekazanie') {
                bar.fillMat.emissiveIntensity =
                  pct > 0 ? 0.55 + Math.sin(elapsed * 5.5) * 0.45 : 0.1;
              }
            }
          }
        }
      });

      // Update Pipes & Animated Medium Flow
      pipeHandles.forEach((pHandle, pipeId) => {
        const isSelected =
          st.selection?.type === 'pipe' && st.selection.id === pipeId;
        const fromObj = objectHandles.get(pHandle.def.fromObject)?.def;
        const toObj = objectHandles.get(pHandle.def.toObject)?.def;
        const zoneMatches =
          st.zoneFilter === 'ALL' ||
          fromObj?.zone === st.zoneFilter ||
          toObj?.zone === st.zoneFilter;

        if (st.mode === 'simulation') {
          pHandle.root.visible = zoneMatches;
          const flowSpec = st.activeScenario.pipeFlows[pipeId];
          const pipeAct = seqState
            ? Math.min(
                seqState.objectActivity[pHandle.def.fromObject] ?? 1,
                seqState.objectActivity[pHandle.def.toObject] ?? 1
              )
            : 1;
          const isActive = (flowSpec?.active ?? false) && pipeAct > 0.04;
          const intensity = (flowSpec?.intensity ?? 0.5) * (0.35 + 0.65 * pipeAct);
          const dir = flowSpec?.direction ?? 1;

          pHandle.tubeMat.opacity = isActive ? 0.42 + 0.54 * pipeAct : 0.38;
          pHandle.tubeMat.transparent = !isActive || pipeAct < 0.99;
          pHandle.tubeMat.emissiveIntensity = isSelected
            ? 0.75
            : isActive
              ? 0.04 + 0.19 * pipeAct
              : 0.02;

          for (const marker of pHandle.flowMarkers) {
            marker.visible = isActive && zoneMatches;
            if (marker.visible) {
              const offset = (marker.userData.phaseOffset as number) || 0;
              const speed = (0.14 + intensity * 0.18) * st.flowSpeedMultiplier;
              let t = (elapsed * speed * dir + offset) % 1;
              if (t < 0) t += 1;
              pHandle.curve.getPointAt(t, _tmpPos);
              marker.position.copy(_tmpPos);
            }
          }
          return;
        }

        // 4D Pipe Construction Mode
        const pStatus = getPipe4DStatus(pHandle.def, st.currentDay, st.computedTasks);
        let pipePhaseMatches = true;
        if (st.phaseFilter !== 'ALL') {
          if (st.phaseFilter === 'Budowlanka') {
            pipePhaseMatches = false;
          } else if (st.phaseFilter === 'Technologia') {
            pipePhaseMatches = pHandle.def.installPhase === 'Technologia';
          } else if (st.phaseFilter === 'Elektryczne + Sygnałowe') {
            pipePhaseMatches =
              pHandle.def.installPhase === 'Elektryczne + Sygnałowe';
          } else if (st.phaseFilter === 'Rozruch na zimno') {
            pipePhaseMatches = pStatus.commissioning;
          } else if (st.phaseFilter === 'Rozruch na gorąco') {
            pipePhaseMatches = pStatus.hotCommissioning;
          } else if (st.phaseFilter === 'Odbiór i przekazanie') {
            pipePhaseMatches = handoverActiveNow || pStatus.completed;
          }
        }

        pHandle.root.visible = pStatus.installed && zoneMatches && pipePhaseMatches;
        pHandle.tubeMat.opacity = pStatus.progress < 1 ? 0.65 : 0.95;
        pHandle.tubeMat.transparent = pStatus.progress < 1;
        pHandle.tubeMat.emissiveIntensity = isSelected
          ? 0.7
          : pStatus.hotCommissioning
            ? 0.35
            : pStatus.commissioning
              ? 0.25
              : 0.08;

        const showTestFlow = pStatus.hotCommissioning || pStatus.completed;
        for (const marker of pHandle.flowMarkers) {
          marker.visible = showTestFlow && pHandle.root.visible;
          if (marker.visible) {
            const offset = (marker.userData.phaseOffset as number) || 0;
            const t = (elapsed * 0.22 + offset) % 1;
            pHandle.curve.getPointAt(t, _tmpPos);
            marker.position.copy(_tmpPos);
          }
        }
      });

      // Update Traffic, Pedestrians, Flyers & Seasonal Weather
      const weatherEnabled = st.season !== 'off';
      const effectiveSeason: Exclude<SeasonId, 'auto' | 'off'> =
        st.season !== 'auto' && st.season !== 'off'
          ? st.season
          : st.mode === '4d'
            ? getSeasonFromIsoDate(
                addDaysToIso(project.startDate, Math.round(st.currentDay))
              )
            : 'summer';

      const handoverEndDay = handoverTask
        ? handoverTask.endDay
        : st.computedTasks.reduce((m, t) => Math.max(m, t.endDay), 0);
      const isHandoverOrDone =
        st.mode === '4d' && st.currentDay >= handoverEndDay;
      const isLateConstruction =
        st.mode === '4d' && st.currentDay >= Math.max(30, handoverEndDay - 35);
      const isSitePrepared = st.mode === '4d' && st.currentDay >= 14;

      trafficAndAtmosphere.update({
        delta,
        elapsed,
        mode: st.mode,
        season: effectiveSeason,
        weatherEnabled,
        zoneFilter: st.zoneFilter,
        activeObjectIds: activeConstructionIds,
        isHandoverOrDone,
        isLateConstruction,
        isSitePrepared,
        onUfoSpawn: () => onUfoFlyoverRef.current?.(),
        onVehicleHorn: () => onVehicleHornRef.current?.(),
      });

      const rainingNow = trafficAndAtmosphere.isPrecipitating();
      if (rainingNow !== lastRainingState) {
        lastRainingState = rainingNow;
        onWeatherChangeRef.current?.(rainingNow);
      }
    };

    const resolveCameraBuildingCollisions = () => {
      // Keep camera above ground
      if (camera.position.y < 1.2) {
        camera.position.y = 1.2;
      }
      const margin = 1.85;
      for (let i = 0; i < buildingColliders.length; i++) {
        const c = buildingColliders[i];
        const handle = objectHandles.get(c.id);
        if (!handle || !handle.root.visible) continue;
        // Skip pre-start wireframe outlines so user can inspect freely before build starts
        if (!handle.civilGroup.visible && !handle.techGroup.visible && !handle.elecGroup.visible) {
          continue;
        }
        if (camera.position.y < c.minY - 0.5 || camera.position.y > c.maxY + margin) {
          continue;
        }

        if (c.isCyl) {
          const dx = camera.position.x - c.cx;
          const dz = camera.position.z - c.cz;
          const dist = Math.hypot(dx, dz);
          const minR = c.radius + margin;
          if (dist < minR) {
            if (dist > 0.001) {
              const scale = minR / dist;
              camera.position.x = c.cx + dx * scale;
              camera.position.z = c.cz + dz * scale;
            } else {
              camera.position.y = c.maxY + margin;
            }
          }
        } else {
          const minX = c.cx - c.halfW - margin;
          const maxX = c.cx + c.halfW + margin;
          const minZ = c.cz - c.halfD - margin;
          const maxZ = c.cz + c.halfD + margin;
          if (
            camera.position.x > minX &&
            camera.position.x < maxX &&
            camera.position.z > minZ &&
            camera.position.z < maxZ
          ) {
            const penLeft = camera.position.x - minX;
            const penRight = maxX - camera.position.x;
            const penBack = camera.position.z - minZ;
            const penFront = maxZ - camera.position.z;
            const penTop = c.maxY + margin - camera.position.y;
            const minPen = Math.min(penLeft, penRight, penBack, penFront, penTop);
            if (minPen === penTop) {
              camera.position.y = c.maxY + margin;
            } else if (minPen === penLeft) {
              camera.position.x = minX;
            } else if (minPen === penRight) {
              camera.position.x = maxX;
            } else if (minPen === penBack) {
              camera.position.z = minZ;
            } else {
              camera.position.z = maxZ;
            }
          }
        }
      }
    };

    // 5-second aerial intro flyover curves
    const introPosCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(235, 52, 185),
      new THREE.Vector3(175, 56, 98),
      new THREE.Vector3(48, 72, 16),
      new THREE.Vector3(...CAMERA_PRESETS.all.pos),
    ]);
    const introTargetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(145, 10, 132),
      new THREE.Vector3(98, 6, 100),
      new THREE.Vector3(114, 6, 78),
      new THREE.Vector3(...CAMERA_PRESETS.all.target),
    ]);
    const INTRO_DURATION = 5.0;
    let introStartElapsed: number | null = null;
    let wasIntroActive = false;

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(0.08, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const introActiveNow = stateRef.current.introActive;

      if (introActiveNow) {
        if (!wasIntroActive) {
          introStartElapsed = elapsed;
          wasIntroActive = true;
          camAnimRef.current.active = false;
        }
        controls.enabled = false;
        const startT = introStartElapsed ?? elapsed;
        const rawP = THREE.MathUtils.clamp((elapsed - startT) / INTRO_DURATION, 0, 1);
        // Smooth ease-in-out cubic
        const eased =
          rawP < 0.5
            ? 4 * rawP * rawP * rawP
            : 1 - Math.pow(-2 * rawP + 2, 3) / 2;

        introPosCurve.getPointAt(eased, _tmpTargetPos);
        introTargetCurve.getPointAt(eased, _tmpCamTarget);
        camera.position.copy(_tmpTargetPos);
        controls.target.copy(_tmpCamTarget);
        onIntroProgressRef.current?.(rawP);

        if (rawP >= 1) {
          wasIntroActive = false;
          introStartElapsed = null;
          controls.enabled = true;
          onIntroCompleteRef.current?.();
        }
      } else {
        if (wasIntroActive) {
          wasIntroActive = false;
          introStartElapsed = null;
          controls.enabled = true;
        }
        // Smooth damped camera preset transitions
        if (camAnimRef.current.active) {
          const lambda = 6.5;
          camera.position.x = THREE.MathUtils.damp(
            camera.position.x,
            camAnimRef.current.pos.x,
            lambda,
            delta
          );
          camera.position.y = THREE.MathUtils.damp(
            camera.position.y,
            camAnimRef.current.pos.y,
            lambda,
            delta
          );
          camera.position.z = THREE.MathUtils.damp(
            camera.position.z,
            camAnimRef.current.pos.z,
            lambda,
            delta
          );

          controls.target.x = THREE.MathUtils.damp(
            controls.target.x,
            camAnimRef.current.target.x,
            lambda,
            delta
          );
          controls.target.y = THREE.MathUtils.damp(
            controls.target.y,
            camAnimRef.current.target.y,
            lambda,
            delta
          );
          controls.target.z = THREE.MathUtils.damp(
            controls.target.z,
            camAnimRef.current.target.z,
            lambda,
            delta
          );

          _tmpTargetPos.copy(camAnimRef.current.pos);
          _tmpCamTarget.copy(camAnimRef.current.target);
          if (
            camera.position.distanceTo(_tmpTargetPos) < 0.35 &&
            controls.target.distanceTo(_tmpCamTarget) < 0.25
          ) {
            camAnimRef.current.active = false;
          }
        }
      }

      controls.update();
      applySceneState(delta, elapsed);
      resolveCameraBuildingCollisions();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCamAnim);
      controls.dispose();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      scene.traverse((obj) => {
        if (
          (obj as THREE.Mesh).isMesh ||
          (obj as THREE.Points).isPoints ||
          (obj as THREE.LineSegments).isLineSegments
        ) {
          const renderable = obj as THREE.Mesh | THREE.Points | THREE.LineSegments;
          renderable.geometry?.dispose();
          if (Array.isArray(renderable.material)) {
            renderable.material.forEach((m) => m.dispose());
          } else {
            renderable.material?.dispose();
          }
        }
      });

      textures.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [project]);

  return (
    <div className="relative w-full h-full bg-[#0f1724] select-none">
      <div ref={mountRef} className="w-full h-full" />
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#0b111a]/90 text-slate-200 p-6">
          <div className="max-w-md border border-slate-700 bg-[#131d2b] rounded-lg p-5 text-center">
            <h2 className="text-base font-semibold text-white mb-2">
              Kontekst WebGL został tymczasowo zawieszony
            </h2>
            <p className="text-sm text-slate-400">
              Trwa przywracanie akceleracji grafiki 3D dla makiety wyspy energetycznej.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
