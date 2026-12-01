import * as THREE from 'three';
import {
  BimObjectDef,
  ConstructionPhase,
  NetworkType,
  PipeRouteDef,
} from '../types/bim';
import { ProceduralTextureSet } from './proceduralTextures';

export const PROGRESS_BAR_LEN = 12.0;

export const PHASE_BAR_SPECS: {
  phase: ConstructionPhase;
  color: string;
}[] = [
  { phase: 'Budowlanka', color: '#f97316' }, // pomarańczowa (najniżej)
  { phase: 'Technologia', color: '#3b82f6' }, // niebieska
  { phase: 'Elektryczne + Sygnałowe', color: '#22c55e' }, // zielona
  { phase: 'Rozruch na zimno', color: '#eab308' }, // żółta
  { phase: 'Rozruch na gorąco', color: '#ef4444' }, // czerwona
  { phase: 'Odbiór i przekazanie', color: '#a855f7' }, // pulsujący fioletowy (najwyżej)
];

export interface ProgressBarItem {
  phase: ConstructionPhase;
  fillMesh: THREE.Mesh;
  fillMat: THREE.MeshStandardMaterial;
}

export const SIM_MEDIA_SPECS: {
  network: NetworkType;
  color: string;
}[] = [
  { network: 'electric', color: '#22c55e' }, // Prąd SN/nN
  { network: 'water', color: '#0ea5e9' }, // Woda
  { network: 'hydrogen', color: '#38bdf8' }, // Wodór H2
  { network: 'thermal_heat', color: '#ef4444' }, // Ciepło
  { network: 'thermal_cool', color: '#f97316' }, // Chłód
];

export interface SimMediaBarItem {
  network: NetworkType;
  fillMesh: THREE.Mesh;
  fillMat: THREE.MeshStandardMaterial;
}

export interface BuiltObjectHandle {
  def: BimObjectDef;
  root: THREE.Group;
  civilGroup: THREE.Group;
  techGroup: THREE.Group;
  elecGroup: THREE.Group;
  ghostGroup: THREE.Group;
  progressGroup?: THREE.Group;
  progressBars: ProgressBarItem[];
  simBarsGroup?: THREE.Group;
  simBars: SimMediaBarItem[];
  arrowGroup?: THREE.Group;
  arrowMat?: THREE.MeshStandardMaterial;
  arrowBaseY?: number;
  rotorPivot?: THREE.Group;
  hitBox: THREE.Mesh;
  materials: THREE.MeshStandardMaterial[];
  lampEmissiveMat?: THREE.MeshStandardMaterial;
  sitePlanTopMat?: THREE.MeshStandardMaterial;
}

export interface BuiltPipeHandle {
  def: PipeRouteDef;
  root: THREE.Group;
  tubeMesh: THREE.Mesh;
  supportGroup: THREE.Group;
  curve: THREE.CurvePath<THREE.Vector3>;
  flowMarkers: THREE.Mesh[];
  tubeMat: THREE.MeshStandardMaterial;
  markerMat: THREE.MeshStandardMaterial;
}

const NETWORK_COLORS: Record<NetworkType, string> = {
  electric: '#22c55e', // green power line matching diagram
  water: '#0ea5e9',
  hydrogen: '#38bdf8',
  thermal_heat: '#ef4444',
  thermal_cool: '#f97316',
};

function tagClickable(obj: THREE.Object3D, hitType: 'object' | 'pipe', hitId: string) {
  obj.traverse((child) => {
    child.userData.hitType = hitType;
    child.userData.hitId = hitId;
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
    }
  });
}

function makeMat(
  color: string | number,
  roughness = 0.55,
  metalness = 0.25,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Group,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: THREE.Material,
  radialSegments = 24
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, radialSegments), mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

function buildOverheadProgressBars(
  def: BimObjectDef
): { group: THREE.Group; items: ProgressBarItem[] } {
  const group = new THREE.Group();
  const [, H] = def.dimensions;
  // Base elevation parallel to roof: above roof top
  let roofTopY = H;
  if (def.shape === 'cylinder_h') {
    roofTopY = H / 2; // centered at Y=2.25, radius 2.25
  } else if (def.shape === 'turbine') {
    roofTopY = 12; // float cleanly beside mast / above base level so visible without zooming 60m up
  } else if (def.shape === 'lighting') {
    roofTopY = 9.5;
  }

  group.position.set(0, roofTopY + 2.2, 0);
  group.visible = false;

  const trackGeo = new THREE.BoxGeometry(PROGRESS_BAR_LEN, 0.24, 0.26);
  const trackMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.6,
    metalness: 0.2,
    transparent: true,
    opacity: 0.65,
  });
  const fillGeo = new THREE.BoxGeometry(PROGRESS_BAR_LEN, 0.28, 0.3);

  const items: ProgressBarItem[] = [];
  PHASE_BAR_SPECS.forEach((spec, idx) => {
    const yOff = idx * 0.72; // stacked bottom-to-top: Budowlanka lowest -> Odbiór highest
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.position.set(0, yOff, 0);
    group.add(track);

    const fillMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      emissive: new THREE.Color(spec.color),
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.15,
    });
    const fillMesh = new THREE.Mesh(fillGeo, fillMat);
    fillMesh.position.set(-PROGRESS_BAR_LEN / 2, yOff, 0);
    fillMesh.scale.x = 0.001;
    group.add(fillMesh);

    items.push({
      phase: spec.phase,
      fillMesh,
      fillMat,
    });
  });

  return { group, items };
}

function buildSimulationMediaBars(
  def: BimObjectDef
): { group: THREE.Group; items: SimMediaBarItem[] } {
  const group = new THREE.Group();
  const [, H] = def.dimensions;
  let roofTopY = H;
  if (def.shape === 'cylinder_h') {
    roofTopY = H / 2;
  } else if (def.shape === 'turbine') {
    roofTopY = 12;
  } else if (def.shape === 'lighting') {
    roofTopY = 9.5;
  }

  group.position.set(0, roofTopY + 2.2, 0);
  group.visible = false;

  const trackGeo = new THREE.BoxGeometry(PROGRESS_BAR_LEN, 0.24, 0.26);
  const trackMat = new THREE.MeshStandardMaterial({
    color: '#0f172a',
    roughness: 0.6,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
  });
  // Half-track width (6m left for demand, 6m right for production)
  const fillGeo = new THREE.BoxGeometry(PROGRESS_BAR_LEN / 2, 0.3, 0.32);
  const centerTickGeo = new THREE.BoxGeometry(0.16, 0.42, 0.38);
  const centerTickMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    emissive: new THREE.Color('#94a3b8'),
    emissiveIntensity: 0.4,
  });

  const items: SimMediaBarItem[] = [];
  SIM_MEDIA_SPECS.forEach((spec, idx) => {
    const yOff = idx * 0.78;
    const track = new THREE.Mesh(trackGeo, trackMat);
    track.position.set(0, yOff, 0);
    group.add(track);

    const tick = new THREE.Mesh(centerTickGeo, centerTickMat);
    tick.position.set(0, yOff, 0);
    group.add(tick);

    const fillMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      emissive: new THREE.Color(spec.color),
      emissiveIntensity: 0.55,
      roughness: 0.28,
      metalness: 0.15,
    });
    const fillMesh = new THREE.Mesh(fillGeo, fillMat);
    fillMesh.position.set(0, yOff, 0);
    fillMesh.scale.x = 0.001;
    group.add(fillMesh);

    items.push({
      network: spec.network,
      fillMesh,
      fillMat,
    });
  });

  return { group, items };
}

function buildSequenceArrow(
  def: BimObjectDef
): { group: THREE.Group; mat: THREE.MeshStandardMaterial; baseY: number } {
  const [, H] = def.dimensions;
  let roofTopY = H;
  if (def.shape === 'cylinder_h') {
    roofTopY = H / 2;
  } else if (def.shape === 'turbine') {
    roofTopY = 12;
  } else if (def.shape === 'lighting') {
    roofTopY = 9.5;
  }

  // Positioned cleanly above the 5 simulation media bars (roofTopY + 2.2 + 3.12 = roofTopY + 5.32)
  const baseY = roofTopY + 7.1;

  const group = new THREE.Group();
  group.position.set(0, baseY, 0);
  group.visible = false;

  const scale =
    def.id === 'factory_plant'
      ? 1.45
      : def.id === 'office_building' || def.id === 'pv_field' || def.id === 'wind_turbine'
        ? 1.25
        : 1.05;
  group.scale.setScalar(scale);

  const mat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: new THREE.Color('#facc15'),
    emissiveIntensity: 0.58,
    roughness: 0.28,
    metalness: 0.22,
  });

  const tipGeo = new THREE.ConeGeometry(1.45, 2.3, 18);
  tipGeo.rotateX(Math.PI); // tip points downward toward roof
  const tip = new THREE.Mesh(tipGeo, mat);
  tip.position.y = 1.15;
  tip.castShadow = true;

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.24, 18), mat);
  collar.position.y = 2.32;

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 3.2, 16), mat);
  shaft.position.y = 3.95;
  shaft.castShadow = true;

  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.68, 0.45, 16), mat);
  cap.position.y = 5.7;

  group.add(tip, collar, shaft, cap);
  return { group, mat, baseY };
}

export function buildBimObject(
  def: BimObjectDef,
  textures: ProceduralTextureSet
): BuiltObjectHandle {
  const root = new THREE.Group();
  root.position.set(def.position[0], def.position[1], def.position[2]);
  root.name = `bim_${def.id}`;

  const civilGroup = new THREE.Group();
  const techGroup = new THREE.Group();
  const elecGroup = new THREE.Group();
  const ghostGroup = new THREE.Group();
  root.add(civilGroup, techGroup, elecGroup, ghostGroup);

  const materials: THREE.MeshStandardMaterial[] = [];
  const track = (m: THREE.MeshStandardMaterial) => {
    materials.push(m);
    return m;
  };

  const concreteMat = track(makeMat('#64748b', 0.88, 0.05));
  const darkSteelMat = track(makeMat('#1e293b', 0.38, 0.78));
  const brushedSteelMat = track(makeMat('#cbd5e1', 0.25, 0.85));
  const bodyMat = track(makeMat(def.color, 0.48, 0.35));
  const accentMat = track(makeMat(def.accentColor, 0.32, 0.55));
  const cabinetMat = track(makeMat('#334155', 0.42, 0.6));
  const signalLedMat = track(
    makeMat(def.accentColor, 0.2, 0.2, {
      emissive: new THREE.Color(def.accentColor),
      emissiveIntensity: 0.45,
    })
  );

  const [W, H, D] = def.dimensions;
  let rotorPivot: THREE.Group | undefined;
  let lampEmissiveMat: THREE.MeshStandardMaterial | undefined;
  let sitePlanTopMat: THREE.MeshStandardMaterial | undefined;

  if (def.id !== 'site_roads_prep' && def.id !== 'site_lighting') {
    const shadowScaleW = Math.max(W, 4) * 1.3;
    const shadowScaleD = Math.max(D, 4) * 1.3;
    const shadGeo = new THREE.PlaneGeometry(shadowScaleW, shadowScaleD);
    shadGeo.rotateX(-Math.PI / 2);
    const shadMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const shadMesh = new THREE.Mesh(shadGeo, shadMat);
    shadMesh.position.y = def.id === 'h2_storage_main' ? -2.23 : 0.02;
    root.add(shadMesh);
  }

  if (def.id !== 'site_roads_prep' && def.id !== 'site_lighting') {
    const ghostGeo =
      def.shape === 'cylinder_v'
        ? new THREE.CylinderGeometry(W / 2, W / 2, H, 18)
        : def.shape === 'cylinder_h'
          ? new THREE.CylinderGeometry(H / 2, H / 2, W, 18)
          : new THREE.BoxGeometry(W, H, D);
    if (def.shape === 'cylinder_h') ghostGeo.rotateZ(Math.PI / 2);
    const edges = new THREE.EdgesGeometry(ghostGeo, 15);
    const lineMat = new THREE.LineBasicMaterial({
      color: '#64748b',
      transparent: true,
      opacity: 0.35,
    });
    const line = new THREE.LineSegments(edges, lineMat);
    line.position.y = def.shape === 'cylinder_h' ? 0 : H / 2;
    ghostGroup.add(line);
  }

  switch (def.id) {
    case 'site_roads_prep': {
      const slabGeo = new THREE.BoxGeometry(W, H, D);
      const sideMat = track(makeMat('#1e293b', 0.9, 0.05));
      const topMat = track(
        makeMat('#ffffff', 0.88, 0.04, {
          map: textures.sitePlan,
        })
      );
      sitePlanTopMat = topMat;
      const slab = new THREE.Mesh(slabGeo, [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      slab.receiveShadow = true;
      civilGroup.add(slab);

      // Perimeter fence posts (leaving gap at main gate X=80, Z=0 -> local x=-40, z=-80)
      const postPositions: [number, number][] = [];
      for (let x = -W / 2 + 4; x <= W / 2 - 4; x += 12) {
        if (Math.abs(x - -40) > 7) {
          postPositions.push([x, -D / 2 + 0.5]);
        }
        postPositions.push([x, D / 2 - 0.5]);
      }
      for (let z = -D / 2 + 8; z <= D / 2 - 8; z += 12) {
        postPositions.push([-W / 2 + 0.5, z], [W / 2 - 0.5, z]);
      }
      const postGeo = new THREE.CylinderGeometry(0.09, 0.09, 2.2, 6);
      const postMesh = new THREE.InstancedMesh(postGeo, darkSteelMat, postPositions.length);
      const dummy = new THREE.Object3D();
      postPositions.forEach(([px, pz], idx) => {
        dummy.position.set(px, 1.25, pz);
        dummy.updateMatrix();
        postMesh.setMatrixAt(idx, dummy.matrix);
      });
      postMesh.instanceMatrix.needsUpdate = true;
      postMesh.computeBoundingSphere();
      civilGroup.add(postMesh);

      // Gatehouse / construction office kiosk right next to Brama Główna (world X=72, Z=4 -> local -48, -76)
      addBox(civilGroup, 5.5, 2.8, 3.2, -48, 1.55, -75, cabinetMat);
      addBox(civilGroup, 5.9, 0.25, 3.6, -48, 3.05, -75, accentMat);
      // Gate pillars at X=76 & X=84, Z=0.5 -> local x=-44 & -36, z=-79
      addBox(civilGroup, 0.8, 3.2, 0.8, -44, 1.75, -79, accentMat);
      addBox(civilGroup, 0.8, 3.2, 0.8, -36, 1.75, -79, accentMat);
      break;
    }

    case 'site_lighting': {
      // Root is at [78, 0, 75]. Place poles neatly along vertical road (X=80 -> local +2),
      // horizontal spine road (Z=75 -> local 0), office road (X=68, Z=32 -> local -10, -43), and HRS loop
      const worldPoles: [number, number][] = [
        // Main vertical road (X=76 & X=84)
        [76, 8], [84, 24], [76, 40], [84, 56], [76, 88], [84, 102], [76, 118], [84, 130],
        // Main horizontal road (Z=71 & Z=79)
        [14, 71], [34, 79], [54, 71], [102, 79], [126, 71], [150, 79], [174, 71], [198, 79], [222, 71],
        // Office drive
        [66, 29], [73, 36],
        // HRS loop
        [21, 106], [21, 124], [40, 127], [60, 127], [62, 101],
      ];

      const mastGeo = new THREE.CylinderGeometry(0.12, 0.17, 7.6, 8);
      const headGeo = new THREE.BoxGeometry(1.2, 0.22, 0.45);
      const lensGeo = new THREE.BoxGeometry(0.85, 0.09, 0.35);
      lampEmissiveMat = track(
        makeMat('#fef08a', 0.2, 0.1, {
          emissive: new THREE.Color('#fde047'),
          emissiveIntensity: 0.9,
        })
      );

      const masts = new THREE.InstancedMesh(mastGeo, brushedSteelMat, worldPoles.length);
      const heads = new THREE.InstancedMesh(headGeo, darkSteelMat, worldPoles.length);
      const lenses = new THREE.InstancedMesh(lensGeo, lampEmissiveMat, worldPoles.length);

      const dummy = new THREE.Object3D();
      worldPoles.forEach(([wx, wz], i) => {
        const lx = wx - def.position[0];
        const lz = wz - def.position[2];
        dummy.position.set(lx, 3.8, lz);
        dummy.updateMatrix();
        masts.setMatrixAt(i, dummy.matrix);

        dummy.position.set(lx, 7.65, lz + 0.3);
        dummy.updateMatrix();
        heads.setMatrixAt(i, dummy.matrix);

        dummy.position.set(lx, 7.52, lz + 0.35);
        dummy.updateMatrix();
        lenses.setMatrixAt(i, dummy.matrix);
      });
      [masts, heads, lenses].forEach((im) => {
        im.instanceMatrix.needsUpdate = true;
        im.computeBoundingSphere();
        elecGroup.add(im);
      });
      break;
    }

    case 'wind_turbine': {
      const mastRadiusBottom = W / 2;
      const mastRadiusTop = 1.05;
      const mastHeight = H;
      const rotorDia = D;

      addCyl(civilGroup, 4.6, 5.2, 1.1, 0, 0.55, 0, concreteMat, 8);
      addCyl(civilGroup, 2.2, 2.4, 0.6, 0, 1.3, 0, darkSteelMat, 16);
      addCyl(techGroup, mastRadiusTop, mastRadiusBottom, mastHeight, 0, mastHeight / 2, 0, bodyMat, 24);
      addBox(techGroup, 3.2, 3.2, 7.2, 0, mastHeight + 1.2, 0.6, bodyMat);
      addBox(techGroup, 2.4, 1.4, 2.4, 0, mastHeight + 3.2, 2.2, darkSteelMat);

      rotorPivot = new THREE.Group();
      rotorPivot.position.set(0, mastHeight + 1.2, -3.2);
      techGroup.add(rotorPivot);

      const spinner = new THREE.Mesh(
        new THREE.ConeGeometry(1.5, 3.2, 20),
        brushedSteelMat
      );
      spinner.rotation.x = -Math.PI / 2;
      spinner.position.z = -1.2;
      spinner.castShadow = true;
      rotorPivot.add(spinner);

      const bladeLen = rotorDia / 2;
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(0, 0);
      bladeShape.lineTo(0.85, 1.8);
      bladeShape.lineTo(0.45, bladeLen);
      bladeShape.lineTo(0.08, bladeLen);
      bladeShape.lineTo(-0.22, 1.4);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.22,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 2,
      });
      bladeGeo.translate(-0.2, 0, -0.11);

      for (let i = 0; i < 3; i++) {
        const bladeHolder = new THREE.Group();
        bladeHolder.rotation.z = (i * Math.PI * 2) / 3;
        const blade = new THREE.Mesh(bladeGeo, bodyMat);
        blade.rotation.y = 0.18;
        blade.castShadow = true;
        bladeHolder.add(blade);

        const tip = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 2.2, 0.28),
          track(makeMat('#ef4444', 0.4, 0.2))
        );
        tip.position.set(0.16, bladeLen - 1.1, 0);
        bladeHolder.add(tip);

        rotorPivot.add(bladeHolder);
      }

      addBox(elecGroup, 2.6, 2.4, 2.2, 4.2, 1.2, -2.5, cabinetMat);
      addBox(elecGroup, 0.4, 0.5, 0.4, 0, mastHeight + 4.1, 2.6, signalLedMat);
      break;
    }

    case 'pv_field': {
      addBox(civilGroup, W, 0.25, D, 0, 0.125, 0, concreteMat, false);

      const rows = 4;
      const cols = 10;
      const panelW = 6.2;
      const panelD = 3.2;
      const pvMat = track(
        makeMat('#ffffff', 0.22, 0.45, {
          map: textures.pvGrid,
        })
      );

      const rackGeo = new THREE.BoxGeometry(panelW, 0.14, panelD);
      const legGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6);
      const racks = new THREE.InstancedMesh(rackGeo, pvMat, rows * cols);
      const legs = new THREE.InstancedMesh(legGeo, brushedSteelMat, rows * cols * 2);
      const dummy = new THREE.Object3D();

      let rIdx = 0;
      let lIdx = 0;
      for (let r = 0; r < rows; r++) {
        const pz = -D / 2 + 2.4 + r * 4.3;
        for (let c = 0; c < cols; c++) {
          const px = -W / 2 + 3.8 + c * 6.9;
          dummy.position.set(px, 1.65, pz);
          dummy.rotation.set(0.38, 0, 0);
          dummy.updateMatrix();
          racks.setMatrixAt(rIdx++, dummy.matrix);

          dummy.rotation.set(0, 0, 0);
          dummy.position.set(px - 2.0, 0.8, pz);
          dummy.updateMatrix();
          legs.setMatrixAt(lIdx++, dummy.matrix);
          dummy.position.set(px + 2.0, 0.8, pz);
          dummy.updateMatrix();
          legs.setMatrixAt(lIdx++, dummy.matrix);
        }
      }
      racks.instanceMatrix.needsUpdate = true;
      legs.instanceMatrix.needsUpdate = true;
      racks.computeBoundingSphere();
      legs.computeBoundingSphere();
      racks.castShadow = true;
      techGroup.add(racks);
      civilGroup.add(legs);

      addBox(elecGroup, 3.2, 2.2, 2.0, -W / 2 + 3, 1.1, -D / 2 - 1.5, cabinetMat);
      addBox(elecGroup, 3.2, 2.2, 2.0, 0, 1.1, -D / 2 - 1.5, cabinetMat);
      addBox(elecGroup, 0.8, 1.2, 0.6, 4, 0.6, -D / 2 - 1.4, signalLedMat);
      break;
    }

    case 'water_well': {
      addCyl(civilGroup, 1.8, 2.0, 0.5, 0, 0.25, 0, concreteMat, 20);
      addCyl(civilGroup, 1.4, 1.4, 2.4, 0, 1.45, 0, bodyMat, 20);
      addCyl(techGroup, 0.5, 0.5, 1.2, 0, 3.2, 0, brushedSteelMat, 16);
      addCyl(techGroup, 1.5, 1.5, 0.25, 0, 2.75, 0, accentMat, 20);
      addBox(elecGroup, 0.9, 1.5, 0.6, 1.7, 1.0, 0, cabinetMat);
      addBox(elecGroup, 0.25, 0.25, 0.25, 1.7, 1.9, 0, signalLedMat);
      break;
    }

    case 'water_treatment': {
      addBox(civilGroup, W, 0.5, D, 0, 0.25, 0, concreteMat);
      addBox(civilGroup, W - 0.8, 4.4, D - 0.8, 0, 2.7, 0, bodyMat);
      addCyl(techGroup, 1.1, 1.1, 5.0, -4.2, 2.7, -2.2, brushedSteelMat, 18);
      addCyl(techGroup, 1.1, 1.1, 5.0, -1.6, 2.7, -2.2, brushedSteelMat, 18);
      addBox(techGroup, 5.2, 0.6, 3.2, 2.8, 5.15, 0, accentMat);
      addBox(elecGroup, 1.6, 2.2, 0.9, -W / 2 + 1.5, 1.35, D / 2 + 0.1, cabinetMat);
      addBox(elecGroup, 0.4, 0.4, 0.4, 0, 5.65, 0, signalLedMat);
      break;
    }

    case 'electrolyzer': {
      addBox(civilGroup, W, 0.55, D, 0, 0.275, 0, concreteMat);
      addBox(techGroup, W - 1.0, 3.8, 3.4, 0, 2.45, -2.1, bodyMat);
      addBox(techGroup, W - 1.0, 3.8, 3.4, 0, 2.45, 2.1, bodyMat);
      addBox(techGroup, W - 2.6, 1.4, 6.2, 0, 5.05, 0, brushedSteelMat);
      addCyl(techGroup, 0.4, 0.45, 1.6, -5.0, 6.2, 0, darkSteelMat, 12);
      addCyl(techGroup, 0.4, 0.45, 1.6, 5.0, 6.2, 0, darkSteelMat, 12);
      addBox(elecGroup, 3.4, 2.6, 1.2, -4.2, 1.85, D / 2 + 0.15, cabinetMat);
      addBox(elecGroup, 3.4, 2.6, 1.2, 4.2, 1.85, D / 2 + 0.15, cabinetMat);
      addBox(elecGroup, 0.5, 0.5, 0.5, 0, 6.0, 0, signalLedMat);
      break;
    }

    case 'h2_compressor_dryer': {
      addBox(civilGroup, W, 0.5, D, 0, 0.25, 0, concreteMat);
      addBox(techGroup, W - 1.2, 3.2, D - 1.2, 0, 2.1, 0, bodyMat);
      addCyl(techGroup, 0.75, 0.75, 4.1, -2.8, 2.3, -1.6, brushedSteelMat, 16);
      addCyl(techGroup, 0.75, 0.75, 4.1, -0.9, 2.3, -1.6, brushedSteelMat, 16);
      addBox(techGroup, 4.2, 0.7, 2.8, 2.0, 4.05, 0, accentMat);
      addBox(elecGroup, 1.6, 2.2, 0.9, 2.8, 1.35, D / 2 + 0.1, cabinetMat);
      addBox(elecGroup, 0.4, 0.4, 0.4, 2.0, 4.55, 0, signalLedMat);
      break;
    }

    case 'h2_storage_main': {
      [-4.6, 0, 4.6].forEach((sx) => {
        addBox(civilGroup, 1.3, 1.8, 4.4, sx, -1.35, 0, concreteMat);
      });
      const cylGeo = new THREE.CylinderGeometry(2.25, 2.25, W - 2.6, 28);
      cylGeo.rotateZ(Math.PI / 2);
      const cyl = new THREE.Mesh(cylGeo, bodyMat);
      cyl.castShadow = true;
      cyl.receiveShadow = true;
      techGroup.add(cyl);

      const capGeo = new THREE.SphereGeometry(2.25, 24, 16);
      const capL = new THREE.Mesh(capGeo, brushedSteelMat);
      capL.position.x = -(W - 2.6) / 2;
      capL.scale.set(0.65, 1, 1);
      capL.castShadow = true;
      const capR = capL.clone();
      capR.position.x = (W - 2.6) / 2;
      techGroup.add(capL, capR);

      [-3.5, 0, 3.5].forEach((rx) => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.28, 0.1, 10, 28), darkSteelMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.x = rx;
        techGroup.add(ring);
      });

      addBox(elecGroup, 1.8, 0.7, 1.2, 0, 2.45, 0, cabinetMat);
      addBox(elecGroup, 0.35, 0.4, 0.35, 0, 3.0, 0, signalLedMat);
      break;
    }

    case 'fuel_cell_chp': {
      addBox(civilGroup, W, 0.5, D, 0, 0.25, 0, concreteMat);
      addBox(techGroup, W - 0.8, 3.8, D - 0.8, 0, 2.4, 0, bodyMat);
      for (let i = -1.5; i <= 1.5; i += 1) {
        addBox(techGroup, 2.4, 0.9, 5.2, i * 3.1, 4.75, 0, accentMat);
      }
      addCyl(techGroup, 0.45, 0.55, 2.2, 4.5, 5.8, -1.8, darkSteelMat, 14);
      addBox(elecGroup, 2.6, 2.4, 1.1, -3.5, 1.7, D / 2 + 0.1, cabinetMat);
      addBox(elecGroup, 0.4, 0.4, 0.4, 0, 5.4, 0, signalLedMat);
      break;
    }

    case 'thermal_chiller_buffers': {
      addBox(civilGroup, W, 0.5, D, 0, 0.25, 0, concreteMat);
      addBox(techGroup, 7.6, 4.2, D - 1.2, -2.6, 2.6, 0, darkSteelMat);
      addCyl(techGroup, 1.75, 1.75, 5.5, 3.2, 3.25, -2.0, bodyMat, 22);
      addCyl(
        techGroup,
        1.75,
        1.75,
        5.5,
        3.2,
        3.25,
        2.0,
        track(makeMat('#3b82f6', 0.4, 0.45)),
        22
      );
      [-4.2, -1.0].forEach((fx) => {
        addCyl(techGroup, 1.1, 1.1, 0.6, fx, 5.0, 0, brushedSteelMat, 16);
      });
      addBox(elecGroup, 2.2, 2.2, 1.0, -3.0, 1.6, D / 2 + 0.1, cabinetMat);
      addBox(elecGroup, 0.4, 0.4, 0.4, -2.6, 5.5, 0, signalLedMat);
      break;
    }

    case 'bess_inverter_hub': {
      addBox(civilGroup, W, 0.45, D, 0, 0.225, 0, concreteMat);
      addBox(techGroup, W - 0.6, 3.0, 2.8, 0, 1.95, -2.2, bodyMat);
      addBox(techGroup, W - 0.6, 3.0, 2.8, 0, 1.95, 2.2, bodyMat);
      addBox(techGroup, 4.5, 3.4, 1.8, 0, 2.15, 0, darkSteelMat);
      [-3.5, 3.5].forEach((hx) => {
        addBox(techGroup, 1.8, 0.55, 1.8, hx, 3.7, -2.2, brushedSteelMat);
        addBox(techGroup, 1.8, 0.55, 1.8, hx, 3.7, 2.2, brushedSteelMat);
      });
      addBox(elecGroup, 2.8, 2.6, 1.2, -3.5, 1.75, 0, cabinetMat);
      addBox(elecGroup, 0.45, 0.45, 0.45, 0, 4.05, 0, signalLedMat);
      break;
    }

    case 'grid_connection': {
      addBox(civilGroup, W, 0.5, D, 0, 0.25, 0, concreteMat);
      addBox(techGroup, 4.8, 3.6, D - 1.2, -2.1, 2.3, 0, cabinetMat);
      addBox(techGroup, 3.4, 3.2, 3.8, 2.4, 2.1, 0, bodyMat);
      addCyl(techGroup, 0.22, 0.26, 1.8, 1.8, 4.5, -1.0, brushedSteelMat, 12);
      addCyl(techGroup, 0.22, 0.26, 1.8, 2.4, 4.5, 0, brushedSteelMat, 12);
      addCyl(techGroup, 0.22, 0.26, 1.8, 3.0, 4.5, 1.0, brushedSteelMat, 12);
      addBox(elecGroup, 0.35, 5.2, 0.35, 4.2, 2.85, -3.2, darkSteelMat);
      addBox(elecGroup, 0.35, 5.2, 0.35, 4.2, 2.85, 3.2, darkSteelMat);
      addBox(elecGroup, 0.35, 0.35, 6.8, 4.2, 5.3, 0, darkSteelMat);
      addBox(elecGroup, 0.45, 0.45, 0.45, -2.1, 4.3, 0, signalLedMat);
      break;
    }

    case 'h2_chiller_hrs': {
      addBox(civilGroup, W, 0.45, D, 0, 0.225, 0, concreteMat);
      addBox(techGroup, W - 0.8, 2.8, D - 0.8, 0, 1.85, 0, bodyMat);
      addCyl(techGroup, 1.0, 1.0, 0.65, -1.6, 3.55, 0, brushedSteelMat, 16);
      addCyl(techGroup, 1.0, 1.0, 0.65, 1.6, 3.55, 0, brushedSteelMat, 16);
      addBox(elecGroup, 1.4, 1.8, 0.8, 0, 1.3, D / 2 + 0.05, cabinetMat);
      addBox(elecGroup, 0.35, 0.35, 0.35, 0, 3.45, 0, signalLedMat);
      break;
    }

    case 'hrs_buffer_high_p': {
      addCyl(civilGroup, 2.0, 2.2, 0.6, 0, 0.3, 0, concreteMat, 20);
      addBox(
        civilGroup,
        2.6,
        8.2,
        2.6,
        0,
        4.4,
        0,
        track(makeMat('#334155', 0.4, 0.7, { wireframe: true })),
        false
      );
      const offsets: [number, number][] = [
        [-0.6, -0.6],
        [0.6, -0.6],
        [-0.6, 0.6],
        [0.6, 0.6],
      ];
      offsets.forEach(([ox, oz]) => {
        addCyl(techGroup, 0.48, 0.48, 8.2, ox, 4.5, oz, bodyMat, 16);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 10), brushedSteelMat);
        cap.position.set(ox, 8.6, oz);
        techGroup.add(cap);
      });
      addBox(elecGroup, 0.8, 1.4, 0.5, 1.4, 1.2, 0, cabinetMat);
      addBox(elecGroup, 0.35, 0.35, 0.35, 0, 9.05, 0, signalLedMat);
      break;
    }

    case 'hrs_dispenser': {
      addBox(civilGroup, W, 0.35, 3.6, 0, 0.175, 0, concreteMat);
      addCyl(civilGroup, 0.32, 0.36, 4.4, -4.4, 2.35, 0, darkSteelMat, 12);
      addCyl(civilGroup, 0.32, 0.36, 4.4, 4.4, 2.35, 0, darkSteelMat, 12);
      addBox(techGroup, W, 0.65, D, 0, 4.68, 0, brushedSteelMat);
      addBox(techGroup, W + 0.2, 0.25, D + 0.2, 0, 4.92, 0, accentMat);
      addBox(techGroup, 1.6, 2.4, 1.1, -2.0, 1.55, 0, bodyMat);
      addBox(techGroup, 1.6, 2.4, 1.1, 2.0, 1.55, 0, bodyMat);
      addBox(elecGroup, 0.9, 2.1, 0.7, 0, 1.4, 0, cabinetMat);
      addBox(elecGroup, W - 0.6, 0.12, 0.2, 0, 4.3, D / 2 - 0.2, signalLedMat);
      break;
    }

    case 'factory_plant': {
      const cladMat = track(
        makeMat('#ffffff', 0.58, 0.35, {
          map: textures.industrialCladding,
        })
      );
      addBox(civilGroup, W, 0.6, D, 0, 0.3, 0, concreteMat);
      addBox(civilGroup, W - 0.6, H - 2.2, D - 0.6, 0, (H - 2.2) / 2 + 0.6, 0, cladMat);

      for (let rx = -18; rx <= 18; rx += 12) {
        addBox(techGroup, 8.5, 1.6, D - 4, rx, H - 0.8, 0, darkSteelMat);
      }
      for (let lx = -16; lx <= 16; lx += 8) {
        addBox(techGroup, 4.2, 4.4, 0.5, lx, 2.8, D / 2 - 0.1, darkSteelMat);
      }
      addBox(techGroup, 8, 1.8, 5, -16, H + 0.3, 8, brushedSteelMat);
      addBox(techGroup, 8, 1.8, 5, 16, H + 0.3, -8, brushedSteelMat);

      addBox(elecGroup, 5.2, 3.8, 4.2, -W / 2 - 2.6, 1.9, D / 2 - 5, cabinetMat);
      addBox(elecGroup, W - 0.4, 0.35, D - 0.4, 0, H - 1.5, 0, signalLedMat);
      break;
    }

    case 'office_building': {
      const curtainMat = track(
        makeMat('#ffffff', 0.22, 0.5, {
          map: textures.officeCurtainWall,
        })
      );
      const wallMat = track(makeMat('#334155', 0.65, 0.2));
      addBox(civilGroup, W, 0.5, D, 0, 0.25, 0, concreteMat);
      const core = new THREE.Mesh(new THREE.BoxGeometry(W - 0.6, H - 1.4, D - 0.6), [
        wallMat,
        wallMat,
        concreteMat,
        concreteMat,
        curtainMat,
        curtainMat,
      ]);
      core.position.y = (H - 1.4) / 2 + 0.5;
      core.castShadow = true;
      core.receiveShadow = true;
      civilGroup.add(core);

      // Entrance canopy facing east road (X+)
      addBox(techGroup, 3.2, 0.35, 6.5, W / 2 + 1.2, 3.4, 0, brushedSteelMat);
      addBox(techGroup, 8.0, 1.1, 4.5, 0, H - 0.35, 0, darkSteelMat);

      addCyl(elecGroup, 0.08, 0.14, 3.2, 6, H + 1.0, -2, brushedSteelMat, 8);
      addBox(elecGroup, W, 0.28, D, 0, H - 0.95, 0, signalLedMat);
      break;
    }
  }

  // Overhead 6-line progress bars (Budowa 4D) & 5-line media balance bars (Symulacja pracy)
  let progressGroup: THREE.Group | undefined;
  let progressBars: ProgressBarItem[] = [];
  let simBarsGroup: THREE.Group | undefined;
  let simBars: SimMediaBarItem[] = [];
  let arrowGroup: THREE.Group | undefined;
  let arrowMat: THREE.MeshStandardMaterial | undefined;
  let arrowBaseY: number | undefined;
  if (def.id !== 'site_roads_prep') {
    const built = buildOverheadProgressBars(def);
    progressGroup = built.group;
    progressBars = built.items;
    root.add(progressGroup);

    const builtSim = buildSimulationMediaBars(def);
    simBarsGroup = builtSim.group;
    simBars = builtSim.items;
    root.add(simBarsGroup);

    const builtArrow = buildSequenceArrow(def);
    arrowGroup = builtArrow.group;
    arrowMat = builtArrow.mat;
    arrowBaseY = builtArrow.baseY;
    root.add(arrowGroup);
  }

  // Invisible raycast proxy hitbox
  const hitW = def.id === 'site_lighting' ? 6 : Math.max(W, 3.2);
  const hitH = def.id === 'site_lighting' ? 9 : Math.max(H, 3.5);
  const hitD = def.id === 'site_lighting' ? 6 : Math.max(D, 3.2);
  const hitGeo = new THREE.BoxGeometry(hitW, hitH, hitD);
  const hitMesh = new THREE.Mesh(
    hitGeo,
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = def.shape === 'cylinder_h' ? 0 : hitH / 2;
  root.add(hitMesh);

  tagClickable(root, 'object', def.id);

  return {
    def,
    root,
    civilGroup,
    techGroup,
    elecGroup,
    ghostGroup,
    progressGroup,
    progressBars,
    simBarsGroup,
    simBars,
    arrowGroup,
    arrowMat,
    arrowBaseY,
    rotorPivot,
    hitBox: hitMesh,
    materials,
    lampEmissiveMat,
    sitePlanTopMat,
  };
}

export function buildPipeRoute(def: PipeRouteDef): BuiltPipeHandle {
  const root = new THREE.Group();
  root.name = `pipe_${def.id}`;

  const path = new THREE.CurvePath<THREE.Vector3>();
  const vecs = def.points.map((p) => new THREE.Vector3(p[0], p[1], p[2]));

  for (let i = 0; i < vecs.length - 1; i++) {
    path.add(new THREE.LineCurve3(vecs[i], vecs[i + 1]));
  }

  const radius = Math.max(0.11, (def.diameterMm / 1000) * 0.72);
  const segments = Math.max(24, vecs.length * 14);
  const tubeGeo = new THREE.TubeGeometry(path, segments, radius, 10, false);

  const baseColor = NETWORK_COLORS[def.network];
  const tubeMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.35,
    metalness: 0.65,
    emissive: new THREE.Color(baseColor),
    emissiveIntensity: 0.08,
  });

  const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
  tubeMesh.castShadow = true;
  tubeMesh.receiveShadow = true;
  root.add(tubeMesh);

  const supportGroup = new THREE.Group();
  const supportMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.65,
    metalness: 0.55,
  });

  for (let i = 0; i < vecs.length; i++) {
    const pt = vecs[i];
    if (pt.y > 0.75) {
      const isGantryCol = pt.y >= 5.5;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(
          isGantryCol ? 0.14 : 0.08,
          isGantryCol ? 0.17 : 0.1,
          pt.y,
          8
        ),
        supportMat
      );
      col.position.set(pt.x, pt.y / 2, pt.z);
      supportGroup.add(col);
    }
    if (i < vecs.length - 1) {
      const nextPt = vecs[i + 1];
      if (pt.y >= 5.5 && nextPt.y >= 5.5) {
        const spanLen = pt.distanceTo(nextPt);
        if (spanLen >= 4.0) {
          const beam = new THREE.Mesh(
            new THREE.BoxGeometry(0.24, 0.24, spanLen),
            supportMat
          );
          beam.position.lerpVectors(pt, nextPt, 0.5);
          beam.position.y -= 0.34;
          beam.lookAt(nextPt.x, beam.position.y, nextPt.z);
          supportGroup.add(beam);
        }
      }
    }
    if (i > 0 && i < vecs.length - 1) {
      const joint = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.28, 10, 10),
        tubeMat
      );
      joint.position.copy(pt);
      supportGroup.add(joint);
    }
  }
  root.add(supportGroup);

  const totalLen = path.getLength();
  const markerCount = Math.max(3, Math.min(14, Math.floor(totalLen / 10)));
  const markerGeo = new THREE.SphereGeometry(radius * 1.65, 10, 10);
  const markerMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: new THREE.Color(baseColor),
    emissiveIntensity: 1.6,
    roughness: 0.15,
    metalness: 0.1,
  });

  const flowMarkers: THREE.Mesh[] = [];
  for (let i = 0; i < markerCount; i++) {
    const marker = new THREE.Mesh(markerGeo, markerMat);
    marker.visible = false;
    marker.userData.phaseOffset = i / markerCount;
    root.add(marker);
    flowMarkers.push(marker);
  }

  tagClickable(root, 'pipe', def.id);

  return {
    def,
    root,
    tubeMesh,
    supportGroup,
    curve: path,
    flowMarkers,
    tubeMat,
    markerMat,
  };
}
