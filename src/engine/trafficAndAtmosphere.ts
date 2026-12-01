import * as THREE from 'three';
import { AppMode, ObjectKind, SeasonId, ZoneId } from '../types/bim';

type VehicleKind = 'car' | 'van' | 'crane' | 'utility' | 'tanker';

interface ActiveVehicle {
  kind: VehicleKind;
  mesh: THREE.Group;
  waypoints: THREE.Vector3[];
  segIdx: number;
  segProgress: number;
  speed: number;
  pauseTimer: number;
  pausePointIdx: number;
  pausedDone: boolean;
  beacon?: THREE.Mesh;
  speedFactor?: number;
  avoidLateral?: number;
  hornCooldown?: number;
}

interface WalkingPerson {
  mesh: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  waypoints: THREE.Vector3[];
  segIdx: number;
  segProgress: number;
  speed: number;
  walkPhase: number;
  speedFactor?: number;
  avoidLateral?: number;
}

type FlyerKind = 'geese' | 'stork' | 'eagle' | 'ufo';

interface ActiveFlyer {
  kind: FlyerKind;
  mesh: THREE.Group;
  wings: THREE.Object3D[];
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  progress: number;
  duration: number;
}

interface SheepAgent {
  id: string;
  mesh: THREE.Group;
  headPivot: THREE.Group;
  legs: THREE.Mesh[];
  target: THREE.Vector3;
  state: 'walking' | 'grazing';
  stateTimer: number;
  walkPhase: number;
  hopTimer: number;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface SeasonalTree {
  crownMat: THREE.MeshStandardMaterial;
  autumnColor: THREE.Color;
  blossomGroup?: THREE.Group;
  appleGroup?: THREE.Group;
  isOrchard: boolean;
}

const _dir = new THREE.Vector3();
const _springLeaf = new THREE.Color('#65a30d');
const _springOrchard = new THREE.Color('#84cc16');
const _summerLeaf = new THREE.Color('#16a34a');
const _summerOrchard = new THREE.Color('#15803d');
const _winterFrost = new THREE.Color('#cbd5e1');

// Build road paths from Brama Główna (80, 0, 2) to any object zone
function buildRoadRouteToObject(objId: ObjectKind): {
  waypoints: THREE.Vector3[];
  pauseIdx: number;
} {
  const gate = new THREE.Vector3(80, 0, 2);
  const cross = new THREE.Vector3(80, 0, 75);

  let approach: THREE.Vector3[] = [];
  switch (objId) {
    case 'office_building':
      approach = [new THREE.Vector3(80, 0, 32.5), new THREE.Vector3(64, 0, 32.5)];
      break;
    case 'factory_plant':
      approach = [
        cross.clone(),
        new THREE.Vector3(165, 0, 75),
        new THREE.Vector3(165, 0, 64),
      ];
      break;
    case 'hrs_dispenser':
    case 'hrs_buffer_high_p':
    case 'h2_chiller_hrs':
      approach = [
        new THREE.Vector3(80, 0, 105),
        new THREE.Vector3(24, 0, 105),
        new THREE.Vector3(24, 0, 124),
        new THREE.Vector3(44, 0, 124),
      ];
      return {
        waypoints: [
          gate,
          ...approach,
          new THREE.Vector3(80, 0, 124),
          new THREE.Vector3(80, 0, 2),
        ],
        pauseIdx: 4,
      };
    case 'pv_field':
      approach = [new THREE.Vector3(80, 0, 130), new THREE.Vector3(55, 0, 130)];
      break;
    case 'wind_turbine':
      approach = [new THREE.Vector3(80, 0, 130), new THREE.Vector3(205, 0, 130)];
      break;
    case 'bess_inverter_hub':
      approach = [new THREE.Vector3(80, 0, 124), new THREE.Vector3(104, 0, 124)];
      break;
    case 'fuel_cell_chp':
      approach = [new THREE.Vector3(80, 0, 124), new THREE.Vector3(132, 0, 124)];
      break;
    case 'thermal_chiller_buffers':
      approach = [new THREE.Vector3(80, 0, 124), new THREE.Vector3(154, 0, 124)];
      break;
    case 'grid_connection':
      approach = [new THREE.Vector3(80, 0, 124), new THREE.Vector3(174, 0, 124)];
      break;
    case 'water_well':
    case 'water_treatment':
    case 'electrolyzer':
    case 'h2_compressor_dryer':
    case 'h2_storage_main': {
      const targetX =
        objId === 'water_well'
          ? 95
          : objId === 'water_treatment'
            ? 112
            : objId === 'electrolyzer'
              ? 132
              : objId === 'h2_compressor_dryer'
                ? 150
                : 166;
      approach = [
        cross.clone(),
        new THREE.Vector3(targetX, 0, 75),
        new THREE.Vector3(targetX, 0, 82),
      ];
      break;
    }
    default:
      approach = [cross.clone(), new THREE.Vector3(120, 0, 75)];
      break;
  }

  const back = [...approach].slice(0, -1).reverse();
  return {
    waypoints: [gate, ...approach, ...back, gate.clone()],
    pauseIdx: approach.length,
  };
}

function buildOfficeParkingRoute(): { waypoints: THREE.Vector3[]; pauseIdx: number } {
  return {
    waypoints: [
      new THREE.Vector3(80, 0, 2),
      new THREE.Vector3(80, 0, 32.5),
      new THREE.Vector3(65.5, 0, 32.5),
      new THREE.Vector3(65.5, 0, 23.0), // Strefa A Parking bay by building 16
      new THREE.Vector3(65.5, 0, 32.5),
      new THREE.Vector3(80, 0, 32.5),
      new THREE.Vector3(80, 0, 2),
    ],
    pauseIdx: 3,
  };
}

function buildFactoryParkingRoute(): { waypoints: THREE.Vector3[]; pauseIdx: number } {
  return {
    waypoints: [
      new THREE.Vector3(80, 0, 2),
      new THREE.Vector3(80, 0, 75),
      new THREE.Vector3(103, 0, 75),
      new THREE.Vector3(103, 0, 64.5), // Strefa B Parking
      new THREE.Vector3(103, 0, 75),
      new THREE.Vector3(80, 0, 75),
      new THREE.Vector3(80, 0, 2),
    ],
    pauseIdx: 3,
  };
}

function buildHrsRefuelRoute(): { waypoints: THREE.Vector3[]; pauseIdx: number } {
  return {
    waypoints: [
      new THREE.Vector3(80, 0, 2),
      new THREE.Vector3(80, 0, 105),
      new THREE.Vector3(24, 0, 105),
      new THREE.Vector3(24, 0, 124),
      new THREE.Vector3(42, 0, 124), // stop right beside dispenser 10
      new THREE.Vector3(80, 0, 124),
      new THREE.Vector3(80, 0, 2),
    ],
    pauseIdx: 4,
  };
}

function buildMainRoadCruiseRoute(): { waypoints: THREE.Vector3[]; pauseIdx: number } {
  return {
    waypoints: [
      new THREE.Vector3(80, 0, 2),
      new THREE.Vector3(80, 0, 75),
      new THREE.Vector3(165, 0, 75),
      new THREE.Vector3(165, 0, 65), // Factory gate apron
      new THREE.Vector3(165, 0, 75),
      new THREE.Vector3(80, 0, 75),
      new THREE.Vector3(80, 0, 2),
    ],
    pauseIdx: 3,
  };
}

function createVehicleMesh(
  kind: VehicleKind,
  fixedColor?: string
): { group: THREE.Group; beacon?: THREE.Mesh } {
  const g = new THREE.Group();
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    roughness: 0.15,
    metalness: 0.5,
  });

  const addWheel = (x: number, z: number, r = 0.38) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.25, 12), wheelMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, r, z);
    g.add(w);
  };

  let beacon: THREE.Mesh | undefined;

  if (kind === 'car') {
    const palette = ['#e2e8f0', '#38bdf8', '#ef4444', '#10b981', '#cbd5e1', '#f59e0b'];
    const col = fixedColor || palette[Math.floor(Math.random() * palette.length)];
    const bodyMat = new THREE.MeshStandardMaterial({
      color: col,
      roughness: 0.3,
      metalness: 0.5,
    });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.68, 4.2), bodyMat);
    chassis.position.y = 0.62;
    chassis.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.55, 2.1), glassMat);
    cabin.position.set(0, 1.18, -0.15);
    g.add(chassis, cabin);
    addWheel(-0.9, 1.25);
    addWheel(0.9, 1.25);
    addWheel(-0.9, -1.25);
    addWheel(0.9, -1.25);
  } else if (kind === 'van' || kind === 'utility') {
    const isUtil = kind === 'utility';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isUtil ? '#f59e0b' : '#f8fafc',
      roughness: 0.4,
      metalness: 0.25,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.85, 5.1), bodyMat);
    body.position.y = 1.28;
    body.castShadow = true;
    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.65, 1.1), glassMat);
    cabGlass.position.set(0, 1.65, 1.9);
    g.add(body, cabGlass);
    if (isUtil) {
      const ladder = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.14, 3.2),
        new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8 })
      );
      ladder.position.set(0, 2.28, -0.4);
      g.add(ladder);
      beacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.18, 0.22, 10),
        new THREE.MeshStandardMaterial({
          color: '#fbbf24',
          emissive: new THREE.Color('#f59e0b'),
          emissiveIntensity: 1.5,
        })
      );
      beacon.position.set(0, 2.35, 1.8);
      g.add(beacon);
    }
    addWheel(-1.02, 1.65, 0.42);
    addWheel(1.02, 1.65, 0.42);
    addWheel(-1.02, -1.55, 0.42);
    addWheel(1.02, -1.55, 0.42);
  } else if (kind === 'crane') {
    const yellowMat = new THREE.MeshStandardMaterial({
      color: '#eab308',
      roughness: 0.4,
      metalness: 0.35,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: '#334155',
      roughness: 0.5,
      metalness: 0.6,
    });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 7.2), darkMat);
    deck.position.y = 0.95;
    deck.castShadow = true;
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.6, 2.1), yellowMat);
    cab.position.set(0, 1.8, 2.4);
    const turret = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.4, 2.8), yellowMat);
    turret.position.set(0, 2.1, -0.8);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 11.0), yellowMat);
    boom.position.set(0, 3.25, 1.4);
    boom.rotation.x = -0.22;
    boom.castShadow = true;
    g.add(deck, cab, turret, boom);
    beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.25, 10),
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: new THREE.Color('#f59e0b'),
        emissiveIntensity: 1.5,
      })
    );
    beacon.position.set(0, 2.75, 2.4);
    g.add(beacon);
    [-2.4, 0, 2.4].forEach((zOff) => {
      addWheel(-1.28, zOff, 0.52);
      addWheel(1.28, zOff, 0.52);
    });
  } else {
    // Hydrogen Tube-Trailer Tanker (Cysterna H2)
    const cabMat = new THREE.MeshStandardMaterial({
      color: '#0ea5e9',
      roughness: 0.35,
      metalness: 0.45,
    });
    const tankMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.25,
      metalness: 0.75,
    });
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.6,
      metalness: 0.6,
    });

    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.6, 2.6), cabMat);
    cab.position.set(0, 1.75, 4.2);
    cab.castShadow = true;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.9, 0.2), glassMat);
    windshield.position.set(0, 2.25, 5.45);
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.5, 10.8), frameMat);
    chassis.position.set(0, 0.85, -0.2);

    for (let row = 0; row < 2; row++) {
      for (let col = -1; col <= 1; col += 2) {
        const tube = new THREE.Mesh(
          new THREE.CylinderGeometry(0.42, 0.42, 7.6, 12),
          tankMat
        );
        tube.rotation.x = Math.PI / 2;
        tube.position.set(col * 0.5, 1.55 + row * 0.9, -1.6);
        tube.castShadow = true;
        g.add(tube);
      }
    }
    g.add(cab, windshield, chassis);
    [4.2, -0.5, -3.5, -4.8].forEach((zOff) => {
      addWheel(-1.2, zOff, 0.5);
      addWheel(1.2, zOff, 0.5);
    });
  }

  g.scale.setScalar(kind === 'car' ? 0.8 : 0.76);
  return { group: g, beacon };
}

function createPersonMesh(): {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
} {
  const g = new THREE.Group();
  const vestMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.8 });
  const helmMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.35 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), pantsMat);
  leftLeg.position.set(-0.12, 0.39, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.78, 0.18), pantsMat);
  rightLeg.position.set(0.12, 0.39, 0);
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.64, 0.26), vestMat);
  torso.position.y = 1.1;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), helmMat);
  head.position.y = 1.62;
  g.add(leftLeg, rightLeg, torso, head);
  g.scale.setScalar(0.84);
  return { group: g, leftLeg, rightLeg };
}

function createSheepMesh(id: string): {
  group: THREE.Group;
  headPivot: THREE.Group;
  legs: THREE.Mesh[];
} {
  const g = new THREE.Group();
  const woolMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.92 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.75 });

  // Fluffy body puffs
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), woolMat);
  torso.scale.set(0.85, 0.82, 1.28);
  torso.position.set(0, 0.82, 0);
  torso.castShadow = true;
  g.add(torso);

  const puffFront = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), woolMat);
  puffFront.position.set(0, 0.86, 0.36);
  const puffBack = new THREE.Mesh(new THREE.SphereGeometry(0.48, 10, 8), woolMat);
  puffBack.position.set(0, 0.84, -0.36);
  g.add(puffFront, puffBack);

  // Head pivot for grazing animation
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.95, 0.68);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.36, 0.48), darkMat);
  head.position.set(0, 0, 0.2);
  head.castShadow = true;
  const earL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.14), darkMat);
  earL.position.set(-0.26, 0.08, 0.08);
  earL.rotation.z = 0.25;
  const earR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.14), darkMat);
  earR.position.set(0.26, 0.08, 0.08);
  earR.rotation.z = -0.25;
  const woolTop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), woolMat);
  woolTop.position.set(0, 0.2, 0.12);
  headPivot.add(head, earL, earR, woolTop);
  g.add(headPivot);

  // 4 legs
  const legGeo = new THREE.CylinderGeometry(0.075, 0.065, 0.56, 8);
  const legCoords: [number, number][] = [
    [-0.24, 0.35],
    [0.24, 0.35],
    [-0.24, -0.35],
    [0.24, -0.35],
  ];
  const legs = legCoords.map(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, darkMat);
    leg.position.set(lx, 0.28, lz);
    leg.castShadow = true;
    g.add(leg);
    return leg;
  });

  // Invisible slightly padded hitbox so clicking a sheep is effortless
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 1.5, 1.8),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.set(0, 0.75, 0.1);
  g.add(hitMesh);

  g.traverse((child) => {
    child.userData.hitType = 'sheep';
    child.userData.hitId = id;
    if ((child as THREE.Mesh).isMesh) {
      child.layers.enable(1);
    }
  });

  return { group: g, headPivot, legs };
}

function createBikeRackShelter(bikeCount: number): THREE.Group {
  const g = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    metalness: 0.7,
    roughness: 0.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.45,
    roughness: 0.15,
  });

  // Shelter frame
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.12, 2.4), glassMat);
  roof.position.set(0, 2.2, 0);
  g.add(roof);
  [
    [-1.9, -1.0],
    [1.9, -1.0],
    [-1.9, 1.0],
    [1.9, 1.0],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8), steelMat);
    post.position.set(px, 1.1, pz);
    g.add(post);
  });

  // Bikes inside rack
  const frameColors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7'];
  const wheelGeo = new THREE.TorusGeometry(0.3, 0.04, 6, 14);
  const darkWheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.8 });

  for (let i = 0; i < bikeCount; i++) {
    const bx = -1.4 + i * 0.72;
    const bike = new THREE.Group();
    bike.position.set(bx, 0, 0);

    const w1 = new THREE.Mesh(wheelGeo, darkWheelMat);
    w1.rotation.y = Math.PI / 2;
    w1.position.set(0, 0.32, -0.45);
    const w2 = new THREE.Mesh(wheelGeo, darkWheelMat);
    w2.rotation.y = Math.PI / 2;
    w2.position.set(0, 0.32, 0.45);

    const fMat = new THREE.MeshStandardMaterial({
      color: frameColors[i % frameColors.length],
      roughness: 0.4,
    });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.92), fMat);
    bar.position.set(0, 0.65, 0);
    const seatPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), steelMat);
    seatPost.position.set(0, 0.6, -0.2);

    bike.add(w1, w2, bar, seatPost);
    g.add(bike);
  }

  return g;
}

function createTreeMesh(isOrchard: boolean, scale = 1): {
  group: THREE.Group;
  seasonal: SeasonalTree;
} {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({
    color: isOrchard ? '#5c4033' : '#4a3525',
    roughness: 0.9,
  });
  const trunkH = (isOrchard ? 1.8 : 3.0) * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.28 * scale, trunkH, 8),
    trunkMat
  );
  trunk.position.y = trunkH / 2;
  trunk.castShadow = true;
  g.add(trunk);

  const autumnPalette = ['#ea580c', '#d97706', '#dc2626', '#eab308', '#c2410c'];
  const autumnColor = new THREE.Color(
    autumnPalette[Math.floor(Math.random() * autumnPalette.length)]
  );

  const crownMat = new THREE.MeshStandardMaterial({
    color: isOrchard ? '#15803d' : '#16a34a',
    roughness: 0.85,
  });

  const crownR = (isOrchard ? 1.45 : 2.35) * scale;
  const mainCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(crownR, 1), crownMat);
  mainCrown.position.set(0, trunkH + crownR * 0.72, 0);
  mainCrown.castShadow = true;
  g.add(mainCrown);

  const sideCrownA = new THREE.Mesh(
    new THREE.DodecahedronGeometry(crownR * 0.68, 1),
    crownMat
  );
  sideCrownA.position.set(crownR * 0.55, trunkH + crownR * 0.5, 0.25 * scale);
  const sideCrownB = new THREE.Mesh(
    new THREE.DodecahedronGeometry(crownR * 0.65, 1),
    crownMat
  );
  sideCrownB.position.set(-crownR * 0.5, trunkH + crownR * 0.55, -0.25 * scale);
  g.add(sideCrownA, sideCrownB);

  let blossomGroup: THREE.Group | undefined;
  let appleGroup: THREE.Group | undefined;

  if (isOrchard) {
    blossomGroup = new THREE.Group();
    appleGroup = new THREE.Group();
    const blossomMat = new THREE.MeshStandardMaterial({
      color: '#fbcfe8',
      emissive: new THREE.Color('#f9a8d4'),
      emissiveIntensity: 0.25,
    });
    const appleMat = new THREE.MeshStandardMaterial({
      color: '#ef4444',
      roughness: 0.35,
    });
    const blossomGeo = new THREE.SphereGeometry(0.14 * scale, 6, 6);
    const appleGeo = new THREE.SphereGeometry(0.16 * scale, 8, 8);

    const offsets: [number, number, number][] = [
      [0.95, 0.1, 0.75],
      [-0.85, 0.3, 0.8],
      [0.45, 0.7, -0.9],
      [-0.65, -0.1, -0.85],
      [1.05, -0.2, -0.2],
      [-0.1, 0.9, 0.65],
    ];
    offsets.forEach(([ox, oy, oz]) => {
      const bl = new THREE.Mesh(blossomGeo, blossomMat);
      bl.position.set(
        ox * scale,
        trunkH + crownR * 0.72 + oy * scale,
        oz * scale
      );
      blossomGroup!.add(bl);

      const ap = new THREE.Mesh(appleGeo, appleMat);
      ap.position.set(
        ox * scale,
        trunkH + crownR * 0.72 + oy * scale,
        oz * scale
      );
      appleGroup!.add(ap);
    });
    g.add(blossomGroup, appleGroup);
  }

  return {
    group: g,
    seasonal: {
      crownMat,
      autumnColor,
      blossomGroup,
      appleGroup,
      isOrchard,
    },
  };
}

function createFlyerMesh(kind: FlyerKind): { mesh: THREE.Group; wings: THREE.Object3D[] } {
  const g = new THREE.Group();
  const wings: THREE.Object3D[] = [];

  if (kind === 'ufo') {
    const discMat = new THREE.MeshStandardMaterial({
      color: '#cbd5e1',
      metalness: 0.88,
      roughness: 0.18,
    });
    const domeMat = new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: new THREE.Color('#0284c7'),
      emissiveIntensity: 0.7,
      roughness: 0.1,
    });
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#a855f7',
      emissive: new THREE.Color('#c084fc'),
      emissiveIntensity: 1.8,
    });
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 4.2, 1.1, 24), discMat);
    const bottom = new THREE.Mesh(
      new THREE.CylinderGeometry(4.2, 1.6, 0.7, 24),
      discMat
    );
    bottom.position.y = -0.85;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      domeMat
    );
    dome.position.y = 0.5;
    const lightRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.22, 8, 24),
      rimMat
    );
    lightRing.rotation.x = Math.PI / 2;
    lightRing.position.y = -0.7;
    g.add(saucer, bottom, dome, lightRing);
    return { mesh: g, wings };
  }

  const makeBird = (
    bodyCol: string,
    wingCol: string,
    scale: number,
    longNeck = false
  ) => {
    const bird = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.65 });
    const wMat = new THREE.MeshStandardMaterial({ color: wingCol, roughness: 0.65 });
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.42 * scale, 0.35 * scale, 1.25 * scale),
      bMat
    );
    bird.add(body);

    if (longNeck) {
      const neck = new THREE.Mesh(
        new THREE.BoxGeometry(0.16 * scale, 0.16 * scale, 0.85 * scale),
        bMat
      );
      neck.position.set(0, 0.1 * scale, 0.9 * scale);
      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.08 * scale, 0.5 * scale, 6),
        new THREE.MeshStandardMaterial({ color: '#ef4444' })
      );
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.1 * scale, 1.55 * scale);
      bird.add(neck, beak);
    }

    const leftWingPivot = new THREE.Group();
    const lw = new THREE.Mesh(
      new THREE.BoxGeometry(1.5 * scale, 0.08 * scale, 0.55 * scale),
      wMat
    );
    lw.position.x = -0.75 * scale;
    leftWingPivot.add(lw);

    const rightWingPivot = new THREE.Group();
    const rw = new THREE.Mesh(
      new THREE.BoxGeometry(1.5 * scale, 0.08 * scale, 0.55 * scale),
      wMat
    );
    rw.position.x = 0.75 * scale;
    rightWingPivot.add(rw);

    bird.add(leftWingPivot, rightWingPivot);
    wings.push(leftWingPivot, rightWingPivot);
    return bird;
  };

  if (kind === 'geese') {
    const offsets: [number, number][] = [
      [0, 0],
      [-2.2, -2.0],
      [2.2, -2.0],
      [-4.4, -4.0],
      [4.4, -4.0],
      [-6.6, -6.0],
      [6.6, -6.0],
    ];
    offsets.forEach(([ox, oz]) => {
      const b = makeBird('#cbd5e1', '#64748b', 0.9, true);
      b.position.set(ox, 0, oz);
      g.add(b);
    });
  } else if (kind === 'stork') {
    g.add(makeBird('#f8fafc', '#1e293b', 1.45, true));
  } else {
    g.add(makeBird('#78350f', '#92400e', 1.7, false));
  }

  return { mesh: g, wings };
}

export class TrafficAndAtmosphereManager {
  private root = new THREE.Group();
  private vehicles: ActiveVehicle[] = [];
  private people: WalkingPerson[] = [];
  private flyers: ActiveFlyer[] = [];
  private clouds: THREE.Group[] = [];
  private sheep: SheepAgent[] = [];
  private sheepGroup = new THREE.Group();
  private perimeterTreesGroup = new THREE.Group();
  private orchardGroup = new THREE.Group();
  private parkingPropsGroup = new THREE.Group();
  private shrubsGroup = new THREE.Group();
  private seasonalTrees: SeasonalTree[] = [];

  private precipPoints: THREE.Points;
  private precipPositions: Float32Array;
  private precipCount = 900;
  private precipMat: THREE.PointsMaterial;
  private activePrecip = false;
  private precipTimer = 6;
  private currentIsSnow = false;

  private spawnVehicleTimer = 2.0;
  private spawnOfficeCarTimer = 4.0;
  private spawnHrsTimer = 3.5;
  private spawnFlyerTimer = 5.0;

  constructor(scene: THREE.Scene) {
    this.root.name = 'traffic_and_atmosphere';
    scene.add(this.root);

    // 1. Clouds
    const cloudMat = new THREE.MeshStandardMaterial({
      color: '#e2e8f0',
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 0.84,
    });
    const puffGeo = new THREE.SphereGeometry(1, 12, 10);
    for (let i = 0; i < 6; i++) {
      const cGroup = new THREE.Group();
      const puffs = 4 + (i % 3);
      for (let p = 0; p < puffs; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set((p - 1.5) * 6.5, (p % 2) * 1.6, ((p * 3) % 3 - 1) * 3.5);
        const s = 5.5 + (p % 2) * 2.5;
        puff.scale.set(s * 1.4, s * 0.65, s);
        cGroup.add(puff);
      }
      cGroup.position.set(20 + i * 38, 66 + (i % 3) * 5, 25 + ((i * 47) % 115));
      this.root.add(cGroup);
      this.clouds.push(cGroup);
    }

    // 2. Precipitation (Rain / Snow)
    this.precipPositions = new Float32Array(this.precipCount * 3);
    for (let i = 0; i < this.precipCount; i++) {
      this.precipPositions[i * 3] = Math.random() * 240;
      this.precipPositions[i * 3 + 1] = Math.random() * 68;
      this.precipPositions[i * 3 + 2] = Math.random() * 160;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.precipPositions, 3));
    this.precipMat = new THREE.PointsMaterial({
      color: '#93c5fd',
      size: 0.55,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    this.precipPoints = new THREE.Points(pGeo, this.precipMat);
    this.precipPoints.visible = false;
    this.root.add(this.precipPoints);

    // 3. Pedestrians walking strictly along the 1.5m concrete sidewalks
    const sidewalkRoutes: THREE.Vector3[][] = [
      // Strefa A: Office sidewalk & connector to spine road
      [
        new THREE.Vector3(76, 0, 29.25),
        new THREE.Vector3(59, 0, 29.25),
        new THREE.Vector3(59, 0, 35.75),
        new THREE.Vector3(76, 0, 35.75),
      ],
      [
        new THREE.Vector3(45, 0, 40.5),
        new THREE.Vector3(45, 0, 71.25),
        new THREE.Vector3(75, 0, 71.25),
        new THREE.Vector3(45, 0, 71.25),
      ],
      // Strefa B: Main road -> Parking B -> Factory facade -> spine road
      [
        new THREE.Vector3(84, 0, 55.25),
        new THREE.Vector3(137, 0, 55.25),
        new THREE.Vector3(137, 0, 59.75),
        new THREE.Vector3(190, 0, 59.75),
        new THREE.Vector3(165, 0, 59.75),
        new THREE.Vector3(165, 0, 71.25),
        new THREE.Vector3(165, 0, 59.75),
        new THREE.Vector3(137, 0, 59.75),
        new THREE.Vector3(137, 0, 55.25),
      ],
      // Strefa C: Lower H2 row (3,4,5,6,7) -> cross-walkway -> upper row (13,11,12,14)
      [
        new THREE.Vector3(90, 0, 78.5),
        new THREE.Vector3(90, 0, 85.25),
        new THREE.Vector3(166, 0, 85.25),
        new THREE.Vector3(142, 0, 85.25),
        new THREE.Vector3(142, 0, 112.25),
        new THREE.Vector3(120, 0, 112.25),
        new THREE.Vector3(120, 0, 85.25),
        new THREE.Vector3(90, 0, 85.25),
      ],
      // Strefa C upper sidewalk (13 <-> 11 <-> 12 <-> 14)
      [
        new THREE.Vector3(84, 0, 112.25),
        new THREE.Vector3(173, 0, 112.25),
      ],
      // Strefa D: HRS sidewalk (main road -> 8 -> 9 -> 10)
      [
        new THREE.Vector3(76, 0, 88.0),
        new THREE.Vector3(44, 0, 88.0),
        new THREE.Vector3(44, 0, 108.0),
        new THREE.Vector3(44, 0, 88.0),
      ],
    ];
    sidewalkRoutes.forEach((wp) => {
      const p = createPersonMesh();
      p.group.position.copy(wp[0]);
      p.group.visible = false;
      this.root.add(p.group);
      this.people.push({
        mesh: p.group,
        leftLeg: p.leftLeg,
        rightLeg: p.rightLeg,
        waypoints: wp,
        segIdx: 0,
        segProgress: Math.random(),
        speed: 1.5,
        walkPhase: Math.random() * 6,
      });
    });

    // 4. Strefa E Moving & Grazing Sheep (clickable for 1s bleat)
    const sheepZones: { x: number; z: number; minX: number; maxX: number }[] = [
      { x: 105, z: 141, minX: 95, maxX: 192 },
      { x: 122, z: 147, minX: 95, maxX: 192 },
      { x: 138, z: 139, minX: 95, maxX: 192 },
      { x: 154, z: 149, minX: 95, maxX: 192 },
      { x: 170, z: 142, minX: 95, maxX: 192 },
      { x: 184, z: 146, minX: 95, maxX: 192 },
      { x: 220, z: 143, minX: 213, maxX: 230 },
    ];
    sheepZones.forEach((sz, idx) => {
      const id = `sheep_${idx + 1}`;
      const sm = createSheepMesh(id);
      sm.group.position.set(sz.x, 0, sz.z);
      sm.group.rotation.y = Math.random() * Math.PI * 2;
      this.sheepGroup.add(sm.group);
      this.sheep.push({
        id,
        mesh: sm.group,
        headPivot: sm.headPivot,
        legs: sm.legs,
        target: new THREE.Vector3(
          sz.minX + Math.random() * (sz.maxX - sz.minX),
          0,
          135 + Math.random() * 17
        ),
        state: idx % 2 === 0 ? 'grazing' : 'walking',
        stateTimer: 2 + Math.random() * 4,
        walkPhase: Math.random() * 6,
        hopTimer: 0,
        minX: sz.minX,
        maxX: sz.maxX,
        minZ: 135,
        maxZ: 152,
      });
    });
    this.root.add(this.sheepGroup);

    // 5. Perimeter Deciduous Trees along fence (around whole 3D site)
    const fenceTreeCoords: [number, number, number][] = [
      [12, 3, 1.0],
      [34, 3, 1.15],
      [58, 3, 0.95],
      [96, 3, 1.1],
      [124, 3, 1.05],
      [152, 3, 1.2],
      [182, 3, 1.0],
      [212, 3, 1.15],
      [236, 18, 1.05],
      [236, 46, 1.15],
      [236, 86, 1.0],
      [236, 118, 1.1],
      [236, 148, 0.95],
      [220, 157, 1.1],
      [184, 157, 1.05],
      [146, 157, 1.15],
      [112, 157, 1.0],
      [76, 157, 1.1],
      [38, 157, 1.05],
      [10, 157, 1.15],
      [3, 134, 1.0],
      [3, 98, 1.15],
      [3, 60, 1.05],
      [3, 24, 1.1],
    ];
    fenceTreeCoords.forEach(([tx, tz, sc]) => {
      const { group, seasonal } = createTreeMesh(false, sc);
      group.position.set(tx, 0, tz);
      group.rotation.y = Math.random() * Math.PI * 2;
      this.perimeterTreesGroup.add(group);
      this.seasonalTrees.push(seasonal);
    });
    this.root.add(this.perimeterTreesGroup);

    // 6. Apple Orchards (Sad jabłkowy) in Strefa A & Strefa B (visible late construction & Simulation)
    const orchardCoords: [number, number][] = [
      // Strefa A Orchard (west of Biuro 16)
      [11, 12],
      [18, 12],
      [25, 12],
      [11, 20],
      [18, 20],
      [25, 20],
      // Strefa B Orchard (lawn west of Factory 15)
      [97, 16],
      [106, 16],
      [115, 16],
      [124, 16],
      [97, 26],
      [106, 26],
      [115, 26],
      [124, 26],
    ];
    orchardCoords.forEach(([ox, oz]) => {
      const { group, seasonal } = createTreeMesh(true, 0.92);
      group.position.set(ox, 0, oz);
      group.rotation.y = Math.random() * Math.PI * 2;
      this.orchardGroup.add(group);
      this.seasonalTrees.push(seasonal);
    });
    this.root.add(this.orchardGroup);

    // 7. Strefa A & Strefa B Parking Props (parked cars + covered bike racks)
    const bikeA = createBikeRackShelter(4);
    bikeA.position.set(56.8, 0, 20);
    bikeA.rotation.y = Math.PI / 2;
    this.parkingPropsGroup.add(bikeA);

    const bikeB = createBikeRackShelter(5);
    bikeB.position.set(118.2, 0, 62);
    bikeB.rotation.y = Math.PI / 2;
    this.parkingPropsGroup.add(bikeB);

    const parkedCars: { x: number; z: number; rotY: number; color: string }[] = [
      // Strefa A Parking
      { x: 62.5, z: 17.5, rotY: 0, color: '#e2e8f0' },
      { x: 68.5, z: 17.5, rotY: Math.PI, color: '#38bdf8' },
      { x: 71.5, z: 17.5, rotY: 0, color: '#ef4444' },
      // Strefa B Parking
      { x: 93.6, z: 59.5, rotY: 0, color: '#cbd5e1' },
      { x: 100.0, z: 59.5, rotY: Math.PI, color: '#10b981' },
      { x: 106.4, z: 59.5, rotY: 0, color: '#38bdf8' },
      { x: 112.8, z: 59.5, rotY: Math.PI, color: '#f59e0b' },
    ];
    parkedCars.forEach((pc) => {
      const { group } = createVehicleMesh('car', pc.color);
      group.position.set(pc.x, 0, pc.z);
      group.rotation.y = pc.rotY;
      this.parkingPropsGroup.add(group);
    });
    this.root.add(this.parkingPropsGroup);

    // 8. Ornamental Shrubs (Krzaki ozdobne — shown in Simulation mode on green grass)
    const shrubMatA = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.85 });
    const shrubMatB = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.85 });
    const flowerMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.6 });
    const shrubCoords: [number, number][] = [
      // Along Biuro 16 entrance & lawn
      [30, 25], [30, 32], [30, 39], [60, 38], [62, 12], [74, 12],
      [40, 42], [50, 42], [38, 22], [52, 22],
      // Along Strefa B Factory frontage & Parking B
      [88, 56], [88, 69], [116, 69], [134, 42], [134, 52],
      [196, 30], [196, 46], [202, 24], [208, 36],
      // Along Strefa C & D walkways
      [86, 82], [86, 98], [86, 114], [74, 82], [74, 96],
      [182, 118], [182, 96], [102, 126], [132, 126], [154, 126],
      // Near HRS
      [30, 94], [30, 116], [56, 118],
    ];
    const shrubGeo = new THREE.DodecahedronGeometry(0.85, 1);
    const blossomGeo = new THREE.SphereGeometry(0.16, 6, 6);
    shrubCoords.forEach(([sx, sz], i) => {
      const sh = new THREE.Group();
      const s1 = new THREE.Mesh(shrubGeo, i % 2 === 0 ? shrubMatA : shrubMatB);
      s1.scale.set(1.2, 0.72, 1.1);
      s1.position.y = 0.45;
      s1.castShadow = true;
      const s2 = new THREE.Mesh(shrubGeo, i % 2 === 0 ? shrubMatB : shrubMatA);
      s2.scale.set(0.8, 0.65, 0.85);
      s2.position.set(0.6, 0.35, 0.2);
      sh.add(s1, s2);
      if (i % 3 === 0) {
        const fl = new THREE.Mesh(blossomGeo, flowerMat);
        fl.position.set(0.1, 0.92, 0.2);
        const fl2 = new THREE.Mesh(blossomGeo, flowerMat);
        fl2.position.set(-0.35, 0.82, -0.15);
        sh.add(fl, fl2);
      }
      sh.position.set(sx, 0, sz);
      this.shrubsGroup.add(sh);
    });
    this.root.add(this.shrubsGroup);
  }

  public getSheepClickableRoot(): THREE.Object3D {
    return this.sheepGroup;
  }

  public triggerSheepHop(sheepId: string): void {
    const found = this.sheep.find((s) => s.id === sheepId);
    if (found) {
      found.hopTimer = 1.0;
    }
  }

  public isPrecipitating(): boolean {
    return this.activePrecip && !this.currentIsSnow;
  }

  private updateSeasonalFoliage(season: Exclude<SeasonId, 'auto' | 'off'>): void {
    for (let i = 0; i < this.seasonalTrees.length; i++) {
      const t = this.seasonalTrees[i];
      if (season === 'spring') {
        t.crownMat.color.copy(t.isOrchard ? _springOrchard : _springLeaf);
      } else if (season === 'summer') {
        t.crownMat.color.copy(t.isOrchard ? _summerOrchard : _summerLeaf);
      } else if (season === 'autumn') {
        t.crownMat.color.copy(t.autumnColor);
      } else {
        t.crownMat.color.copy(_winterFrost);
      }

      if (t.blossomGroup) {
        t.blossomGroup.visible = season === 'spring';
      }
      if (t.appleGroup) {
        t.appleGroup.visible = season === 'summer' || season === 'autumn';
      }
    }
  }

  public update(params: {
    delta: number;
    elapsed: number;
    mode: AppMode;
    season: Exclude<SeasonId, 'auto' | 'off'>;
    weatherEnabled?: boolean;
    zoneFilter?: ZoneId | 'ALL';
    activeObjectIds: ObjectKind[];
    isHandoverOrDone: boolean;
    isLateConstruction: boolean;
    isSitePrepared: boolean;
    onUfoSpawn?: () => void;
    onVehicleHorn?: () => void;
  }): void {
    const {
      delta,
      elapsed,
      mode,
      season,
      weatherEnabled = true,
      zoneFilter = 'ALL',
      activeObjectIds,
      isHandoverOrDone,
      isLateConstruction,
      isSitePrepared,
    } = params;

    // 0. Landscape & Seasonal Foliage
    this.updateSeasonalFoliage(season);
    const showZoneAB = zoneFilter === 'ALL' || zoneFilter === 'A' || zoneFilter === 'B';
    const showZoneE = zoneFilter === 'ALL' || zoneFilter === 'E';
    this.orchardGroup.visible = (mode === 'simulation' || isLateConstruction) && showZoneAB;
    this.parkingPropsGroup.visible = (mode === 'simulation' || isLateConstruction) && showZoneAB;
    this.shrubsGroup.visible = mode === 'simulation' && zoneFilter === 'ALL';
    this.sheepGroup.visible = (mode === 'simulation' || isSitePrepared) && showZoneE;

    // 1. Clouds & Rain/Snow Weather Cycle
    if (!weatherEnabled) {
      for (let i = 0; i < this.clouds.length; i++) {
        this.clouds[i].visible = false;
      }
      this.activePrecip = false;
      this.precipPoints.visible = false;
    } else {
      for (let i = 0; i < this.clouds.length; i++) {
        const cl = this.clouds[i];
        cl.visible = true;
        cl.position.x += delta * (1.8 + (i % 3) * 0.4);
        if (cl.position.x > 265) cl.position.x = -25;
      }

      this.precipTimer -= delta;
      if (this.precipTimer <= 0) {
        this.activePrecip = !this.activePrecip;
        this.precipTimer = this.activePrecip ? 10 + Math.random() * 8 : 12 + Math.random() * 10;
      }

      this.currentIsSnow = season === 'winter';
      this.precipPoints.visible = this.activePrecip;
      if (this.activePrecip) {
        if (this.currentIsSnow) {
          this.precipMat.color.set('#f8fafc');
          this.precipMat.size = 0.72;
          this.precipMat.opacity = 0.85;
        } else {
          this.precipMat.color.set('#7dd3fc');
          this.precipMat.size = 0.46;
          this.precipMat.opacity = 0.65;
        }
        const fallSpeed = this.currentIsSnow ? 6.5 : 34.0;
        const driftX = this.currentIsSnow ? Math.sin(elapsed * 1.4) * 2.5 : 4.2;
        for (let i = 0; i < this.precipCount; i++) {
          this.precipPositions[i * 3] += driftX * delta;
          this.precipPositions[i * 3 + 1] -= fallSpeed * delta;
          if (this.precipPositions[i * 3 + 1] < 0) {
            this.precipPositions[i * 3 + 1] = 66 + Math.random() * 8;
            this.precipPositions[i * 3] = Math.random() * 240;
            this.precipPositions[i * 3 + 2] = Math.random() * 160;
          }
          if (this.precipPositions[i * 3] > 240) this.precipPositions[i * 3] -= 240;
          if (this.precipPositions[i * 3] < 0) this.precipPositions[i * 3] += 240;
        }
        this.precipPoints.geometry.attributes.position.needsUpdate = true;
      }
    }

    // 2. Airborne Flyers (Geese V, Stork, Eagle, UFO) in BOTH modes
    this.spawnFlyerTimer -= delta;
    if (this.spawnFlyerTimer <= 0 && this.flyers.length < 2) {
      this.spawnFlyerTimer = 9 + Math.random() * 10;
      const roll = Math.random();
      const kind: FlyerKind =
        roll < 0.35 ? 'geese' : roll < 0.62 ? 'stork' : roll < 0.85 ? 'eagle' : 'ufo';
      const { mesh, wings } = createFlyerMesh(kind);
      const y = kind === 'ufo' ? 54 + Math.random() * 12 : 42 + Math.random() * 16;
      const fromLeft = Math.random() > 0.5;
      const z1 = 15 + Math.random() * 130;
      const z2 = 15 + Math.random() * 130;
      const startPos = new THREE.Vector3(fromLeft ? -20 : 260, y, z1);
      const endPos = new THREE.Vector3(fromLeft ? 260 : -20, y, z2);
      mesh.position.copy(startPos);
      mesh.lookAt(endPos);
      this.root.add(mesh);
      this.flyers.push({
        kind,
        mesh,
        wings,
        startPos,
        endPos,
        progress: 0,
        duration: kind === 'ufo' ? 11 : 18 + Math.random() * 6,
      });
      if (kind === 'ufo' && params.onUfoSpawn) {
        params.onUfoSpawn();
      }
    }

    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.progress += delta / f.duration;
      if (f.progress >= 1) {
        this.root.remove(f.mesh);
        this.flyers.splice(i, 1);
        continue;
      }
      f.mesh.position.lerpVectors(f.startPos, f.endPos, f.progress);
      if (f.kind === 'ufo') {
        f.mesh.rotation.y += delta * 2.5;
        f.mesh.position.y += Math.sin(elapsed * 3) * 0.08;
      } else {
        const flapSpeed = f.kind === 'geese' ? 8.5 : f.kind === 'stork' ? 5.2 : 3.4;
        const flapAmp = f.kind === 'eagle' ? 0.22 : 0.45;
        const angle = Math.sin(elapsed * flapSpeed) * flapAmp;
        for (let w = 0; w < f.wings.length; w++) {
          f.wings[w].rotation.z = w % 2 === 0 ? angle : -angle;
        }
      }
    }

    // 3. Strefa E Moving & Grazing Sheep
    if (this.sheepGroup.visible) {
      for (const s of this.sheep) {
        if (s.hopTimer > 0) {
          s.hopTimer = Math.max(0, s.hopTimer - delta);
          s.mesh.position.y = Math.abs(Math.sin(s.hopTimer * Math.PI * 3)) * 0.55;
        } else {
          s.mesh.position.y = 0;
        }

        s.stateTimer -= delta;
        if (s.state === 'grazing') {
          // Lower head to graze gently
          s.headPivot.rotation.x = 0.55 + Math.sin(elapsed * 4.5 + s.walkPhase) * 0.14;
          for (const leg of s.legs) leg.rotation.x = 0;
          if (s.stateTimer <= 0) {
            s.state = 'walking';
            s.stateTimer = 4 + Math.random() * 6;
            s.target.set(
              s.minX + Math.random() * (s.maxX - s.minX),
              0,
              s.minZ + Math.random() * (s.maxZ - s.minZ)
            );
          }
        } else {
          s.headPivot.rotation.x = 0.08;
          _dir.subVectors(s.target, s.mesh.position);
          _dir.y = 0;
          const dist = _dir.length();
          if (dist < 0.6 || s.stateTimer <= 0) {
            s.state = 'grazing';
            s.stateTimer = 3.5 + Math.random() * 5.0;
          } else {
            _dir.normalize();
            s.mesh.position.x += _dir.x * 1.15 * delta;
            s.mesh.position.z += _dir.z * 1.15 * delta;
            s.mesh.rotation.y = Math.atan2(_dir.x, _dir.z);
            s.walkPhase += delta * 6.0;
            const swing = Math.sin(s.walkPhase) * 0.38;
            s.legs[0].rotation.x = swing;
            s.legs[1].rotation.x = -swing;
            s.legs[2].rotation.x = -swing;
            s.legs[3].rotation.x = swing;
          }
        }
      }
    }

    // 4. People walking along the 1.5m concrete sidewalks with collision avoidance
    for (let pi = 0; pi < this.people.length; pi++) {
      const p = this.people[pi];
      p.mesh.visible = mode === 'simulation';
      if (mode !== 'simulation') continue;

      const a = p.waypoints[p.segIdx];
      const b = p.waypoints[(p.segIdx + 1) % p.waypoints.length];
      _dir.subVectors(b, a);
      const segLen = Math.max(0.1, _dir.length());
      _dir.divideScalar(segLen);
      const rightX = -_dir.z;
      const rightZ = _dir.x;

      let targetSpeedFactor = 1.0;
      let targetLateral = 0.0;

      // Avoid vehicles smoothly
      for (const v of this.vehicles) {
        const dx = v.mesh.position.x - p.mesh.position.x;
        const dz = v.mesh.position.z - p.mesh.position.z;
        const d = Math.hypot(dx, dz);
        const vRad = v.kind === 'tanker' || v.kind === 'crane' ? 3.2 : 2.2;
        if (d < vRad + 3.6) {
          targetSpeedFactor = Math.min(targetSpeedFactor, d < vRad + 1.8 ? 0.08 : 0.45);
          const sideSign = dx * rightX + dz * rightZ >= 0 ? -1 : 1;
          targetLateral = sideSign * 0.9;
        }
      }

      // Avoid overlapping other pedestrians
      for (let pj = 0; pj < this.people.length; pj++) {
        if (pi === pj) continue;
        const op = this.people[pj];
        if (!op.mesh.visible) continue;
        const dx = op.mesh.position.x - p.mesh.position.x;
        const dz = op.mesh.position.z - p.mesh.position.z;
        const d = Math.hypot(dx, dz);
        const along = dx * _dir.x + dz * _dir.z;
        if (d < 1.6 && along > 0) {
          targetSpeedFactor = Math.min(targetSpeedFactor, 0.35);
          targetLateral = (dx * rightX + dz * rightZ >= 0 ? -0.45 : 0.45);
        }
      }

      p.speedFactor = THREE.MathUtils.damp(p.speedFactor ?? 1, targetSpeedFactor, 5.0, delta);
      p.avoidLateral = THREE.MathUtils.damp(p.avoidLateral ?? 0, targetLateral, 4.5, delta);

      p.segProgress += (p.speed * p.speedFactor * delta) / segLen;
      if (p.segProgress >= 1) {
        p.segProgress = 0;
        p.segIdx = (p.segIdx + 1) % p.waypoints.length;
      }
      p.mesh.position.lerpVectors(a, b, p.segProgress);
      p.mesh.position.x += rightX * p.avoidLateral;
      p.mesh.position.z += rightZ * p.avoidLateral;
      p.mesh.rotation.y = Math.atan2(_dir.x, _dir.z);
      p.walkPhase += delta * 6.5 * p.speedFactor;
      p.leftLeg.rotation.x = Math.sin(p.walkPhase) * 0.45 * p.speedFactor;
      p.rightLeg.rotation.x = -Math.sin(p.walkPhase) * 0.45 * p.speedFactor;
    }

    // 5. Road Vehicles Spawning (including occasional car to Building 16 parking)
    this.spawnVehicleTimer -= delta;
    this.spawnOfficeCarTimer -= delta;
    this.spawnHrsTimer -= delta;

    // Occasional passenger car driving to Building 16 parking (in late 4D / handover & simulation)
    if (
      (mode === 'simulation' || isLateConstruction || isHandoverOrDone) &&
      this.spawnOfficeCarTimer <= 0 &&
      this.vehicles.length < 5
    ) {
      this.spawnOfficeCarTimer = 9 + Math.random() * 7;
      const useOfficeParking = Math.random() < 0.7;
      const route = useOfficeParking
        ? buildOfficeParkingRoute()
        : buildFactoryParkingRoute();
      const { group, beacon } = createVehicleMesh('car');
      group.position.copy(route.waypoints[0]);
      this.root.add(group);
      this.vehicles.push({
        kind: 'car',
        mesh: group,
        waypoints: route.waypoints,
        segIdx: 0,
        segProgress: 0,
        speed: 12.5,
        pauseTimer: 4.5 + Math.random() * 2.5,
        pausePointIdx: route.pauseIdx,
        pausedDone: false,
        beacon,
      });
    }

    if (mode === '4d') {
      if (isHandoverOrDone) {
        if (this.spawnVehicleTimer <= 0 && this.vehicles.length < 3) {
          this.spawnVehicleTimer = 7 + Math.random() * 6;
          const route = buildMainRoadCruiseRoute();
          const { group, beacon } = createVehicleMesh('car');
          group.position.copy(route.waypoints[0]);
          this.root.add(group);
          this.vehicles.push({
            kind: 'car',
            mesh: group,
            waypoints: route.waypoints,
            segIdx: 0,
            segProgress: 0,
            speed: 13.5,
            pauseTimer: 2.0,
            pausePointIdx: route.pauseIdx,
            pausedDone: false,
            beacon,
          });
        }
      } else if (activeObjectIds.length > 0) {
        if (this.spawnVehicleTimer <= 0 && this.vehicles.length < 3) {
          this.spawnVehicleTimer = 4.5 + Math.random() * 4.5;
          const targetObj =
            activeObjectIds[Math.floor(Math.random() * activeObjectIds.length)];
          const kinds: VehicleKind[] = ['van', 'crane', 'utility'];
          const kind = kinds[Math.floor(Math.random() * kinds.length)];
          const route = buildRoadRouteToObject(targetObj);
          const { group, beacon } = createVehicleMesh(kind);
          group.position.copy(route.waypoints[0]);
          this.root.add(group);
          this.vehicles.push({
            kind,
            mesh: group,
            waypoints: route.waypoints,
            segIdx: 0,
            segProgress: 0,
            speed: kind === 'crane' ? 8.5 : 11.5,
            pauseTimer: 4.5 + Math.random() * 3,
            pausePointIdx: route.pauseIdx,
            pausedDone: false,
            beacon,
          });
        }
      }
    } else {
      // Simulation Mode: road vehicles + HRS refueling tankers & cars
      if (this.spawnVehicleTimer <= 0 && this.vehicles.length < 4) {
        this.spawnVehicleTimer = 5.5 + Math.random() * 4.0;
        const route = buildMainRoadCruiseRoute();
        const kind: VehicleKind = Math.random() < 0.7 ? 'car' : 'utility';
        const { group, beacon } = createVehicleMesh(kind);
        group.position.copy(route.waypoints[0]);
        this.root.add(group);
        this.vehicles.push({
          kind,
          mesh: group,
          waypoints: route.waypoints,
          segIdx: 0,
          segProgress: 0,
          speed: 13.0,
          pauseTimer: 2.5,
          pausePointIdx: route.pauseIdx,
          pausedDone: false,
          beacon,
        });
      }

      if (this.spawnHrsTimer <= 0 && this.vehicles.length < 5) {
        this.spawnHrsTimer = 7.0 + Math.random() * 5.0;
        const route = buildHrsRefuelRoute();
        const kind: VehicleKind = Math.random() < 0.48 ? 'tanker' : 'car';
        const { group, beacon } = createVehicleMesh(kind);
        group.position.copy(route.waypoints[0]);
        this.root.add(group);
        this.vehicles.push({
          kind,
          mesh: group,
          waypoints: route.waypoints,
          segIdx: 0,
          segProgress: 0,
          speed: kind === 'tanker' ? 9.5 : 12.5,
          pauseTimer: kind === 'tanker' ? 4.5 : 2.8,
          pausePointIdx: route.pauseIdx,
          pausedDone: false,
          beacon,
        });
      }
    }

    // Advance all active vehicles along waypoints with proximity avoidance & horn
    const getVehicleRadius = (kind: VehicleKind) =>
      kind === 'tanker' || kind === 'crane' ? 3.1 : kind === 'van' || kind === 'utility' ? 2.3 : 1.9;

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      if (v.beacon) {
        const mat = v.beacon.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = Math.sin(elapsed * 8) > 0 ? 1.8 : 0.2;
      }
      if ((v.hornCooldown ?? 0) > 0) {
        v.hornCooldown = Math.max(0, (v.hornCooldown ?? 0) - delta);
      }

      if (v.segIdx >= v.waypoints.length - 1) {
        this.root.remove(v.mesh);
        this.vehicles.splice(i, 1);
        continue;
      }

      if (v.segIdx === v.pausePointIdx && !v.pausedDone) {
        v.pauseTimer -= delta;
        if (v.pauseTimer <= 0) {
          v.pausedDone = true;
        }
        continue;
      }

      const a = v.waypoints[v.segIdx];
      const b = v.waypoints[v.segIdx + 1];
      _dir.subVectors(b, a);
      const dist = Math.max(0.1, _dir.length());
      _dir.divideScalar(dist);
      const rightX = -_dir.z;
      const rightZ = _dir.x;

      const myRad = getVehicleRadius(v.kind);
      let targetFactor = 1.0;
      let targetLateral = 0.0;
      let shouldHorn = false;

      // Check other vehicles (smooth deceleration + lane-edge sidestep)
      for (let j = 0; j < this.vehicles.length; j++) {
        if (i === j) continue;
        const ov = this.vehicles[j];
        const dx = ov.mesh.position.x - v.mesh.position.x;
        const dz = ov.mesh.position.z - v.mesh.position.z;
        const along = dx * _dir.x + dz * _dir.z;
        const lat = dx * rightX + dz * rightZ;
        const oRad = getVehicleRadius(ov.kind);
        const safeFront = myRad + oRad + 4.8;
        if (along > -0.6 && along < safeFront && Math.abs(lat) < myRad + oRad + 1.2) {
          const brakeFrac = THREE.MathUtils.clamp(
            (along - (myRad + oRad + 0.8)) / 4.0,
            0.05,
            1.0
          );
          targetFactor = Math.min(targetFactor, brakeFrac);
          targetLateral = lat >= 0 ? -1.35 : 1.35;
          if (along > 0 && along < myRad + oRad + 3.8) {
            shouldHorn = true;
          }
        }
      }

      // Check pedestrians (prevent ghost overlap + horn alert)
      for (const p of this.people) {
        if (!p.mesh.visible) continue;
        const dx = p.mesh.position.x - v.mesh.position.x;
        const dz = p.mesh.position.z - v.mesh.position.z;
        const along = dx * _dir.x + dz * _dir.z;
        const lat = dx * rightX + dz * rightZ;
        const safePed = myRad + 4.2;
        if (along > -0.4 && along < safePed && Math.abs(lat) < myRad + 1.4) {
          const brakeFrac = THREE.MathUtils.clamp(
            (along - (myRad + 0.9)) / 3.3,
            0.04,
            1.0
          );
          targetFactor = Math.min(targetFactor, brakeFrac);
          targetLateral = lat >= 0 ? -1.1 : 1.1;
          if (along > 0 && along < myRad + 3.8) {
            shouldHorn = true;
          }
        }
      }

      if (shouldHorn && (v.hornCooldown ?? 0) <= 0) {
        v.hornCooldown = 5.0;
        params.onVehicleHorn?.();
      }

      v.speedFactor = THREE.MathUtils.damp(v.speedFactor ?? 1, targetFactor, 4.5, delta);
      v.avoidLateral = THREE.MathUtils.damp(v.avoidLateral ?? 0, targetLateral, 4.0, delta);

      v.segProgress += (v.speed * v.speedFactor * delta) / dist;
      if (v.segProgress >= 1) {
        v.segProgress = 0;
        v.segIdx += 1;
        if (v.segIdx >= v.waypoints.length - 1) continue;
      }

      const pA = v.waypoints[v.segIdx];
      const pB = v.waypoints[v.segIdx + 1];
      _dir.subVectors(pB, pA);
      const segLen = Math.max(0.1, _dir.length());
      _dir.divideScalar(segLen);
      const rX = -_dir.z;
      const rZ = _dir.x;

      v.mesh.position.lerpVectors(pA, pB, v.segProgress);
      v.mesh.position.x += rX * (v.avoidLateral ?? 0);
      v.mesh.position.z += rZ * (v.avoidLateral ?? 0);
      if (segLen > 0.001) {
        v.mesh.rotation.y = Math.atan2(_dir.x, _dir.z);
      }
    }
  }
}
