import * as THREE from 'three';
import { ProjectModel } from '../types/bim';

export interface ProceduralTextureSet {
  sitePlan: THREE.CanvasTexture;
  sitePlanGreen: THREE.CanvasTexture;
  pvGrid: THREE.CanvasTexture;
  industrialCladding: THREE.CanvasTexture;
  officeCurtainWall: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  dispose: () => void;
}

function paintSitePlanCanvas(
  project: ProjectModel,
  isGreenTerrain: boolean
): HTMLCanvasElement {
  const siteCanvas = document.createElement('canvas');
  siteCanvas.width = 2048;
  siteCanvas.height = 1365;
  const ctx = siteCanvas.getContext('2d')!;

  const W = siteCanvas.width;
  const H = siteCanvas.height;
  const sx = (x: number) => (x / project.siteSize.x) * W;
  const sz = (z: number) => (z / project.siteSize.z) * H;
  const sw = (w: number) => (w / project.siteSize.x) * W;
  const sh = (d: number) => (d / project.siteSize.z) * H;

  // Base terrain: dark slate construction pad vs lush green landscaped grass
  if (isGreenTerrain) {
    ctx.fillStyle = '#2a5627';
    ctx.fillRect(0, 0, W, H);
    // Subtle natural mowing / meadow grass bands & organic patches
    for (let x = 0; x < project.siteSize.x; x += 6) {
      ctx.fillStyle = (x / 6) % 2 === 0 ? 'rgba(74, 155, 62, 0.14)' : 'rgba(20, 48, 22, 0.12)';
      ctx.fillRect(sx(x), 0, sw(6), H);
    }
    // Brighter pasture tint in Strefa E (for sheep)
    ctx.fillStyle = 'rgba(101, 163, 13, 0.18)';
    ctx.fillRect(sx(5), sz(133), sw(229), sh(22));
  } else {
    ctx.fillStyle = '#1b2430';
    ctx.fillRect(0, 0, W, H);
  }

  // 10m engineering grid
  ctx.strokeStyle = isGreenTerrain
    ? 'rgba(226, 232, 240, 0.06)'
    : 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= project.siteSize.x; x += 10) {
    ctx.beginPath();
    ctx.moveTo(sx(x), 0);
    ctx.lineTo(sx(x), H);
    ctx.stroke();
  }
  for (let z = 0; z <= project.siteSize.z; z += 10) {
    ctx.beginPath();
    ctx.moveTo(0, sz(z));
    ctx.lineTo(W, sz(z));
    ctx.stroke();
  }

  // Draw Zone Pads (A..E)
  for (const zone of project.zones) {
    if (zone.id === 'F') continue;
    const { x, z, w, d } = zone.bounds;
    ctx.fillStyle = isGreenTerrain ? `${zone.color}10` : `${zone.color}18`;
    ctx.fillRect(sx(x), sz(z), sw(w), sh(d));
    ctx.strokeStyle = `${zone.color}88`;
    ctx.lineWidth = 2.5;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(sx(x), sz(z), sw(w), sh(d));
    ctx.setLineDash([]);

    ctx.fillStyle = isGreenTerrain ? '#e2e8f0d0' : `${zone.color}d0`;
    ctx.font = '600 17px "DM Sans", sans-serif';
    ctx.fillText(zone.name.toUpperCase(), sx(x + 2), sz(z + 3.2));
  }

  // Safety Radius Zones (R)
  for (const obj of project.objects) {
    if (!obj.safetyRadiusM || obj.safetyRadiusM <= 0) continue;
    const [ox, , oz] = obj.position;
    const rx = sw(obj.safetyRadiusM);
    const rz = sh(obj.safetyRadiusM);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(sx(ox), sz(oz), rx, rz, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(239, 68, 68, 0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 113, 113, 0.35)';
    ctx.lineWidth = 1.6;
    ctx.setLineDash([6, 6]);
    ctx.stroke();
    ctx.restore();
  }

  // Asphalt Road Helper (6m main roads)
  const drawRoadRect = (
    x: number,
    z: number,
    w: number,
    d: number,
    fill = '#2d3748',
    stroke = '#64748b'
  ) => {
    ctx.fillStyle = fill;
    ctx.fillRect(sx(x), sz(z), sw(w), sh(d));
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.strokeRect(sx(x), sz(z), sw(w), sh(d));
  };

  // Sidewalk Helper (1.5m wide = exact 25% of 6m road width)
  const drawSidewalkRect = (x: number, z: number, w: number, d: number) => {
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(sx(x), sz(z), sw(w), sh(d));
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(sx(x), sz(z), sw(w), sh(d));
  };

  // 1) Main Vertical Access Road from Brama Główna (X=77..83, Z=0..132)
  drawRoadRect(77, 0, 6, 132);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(sx(80), sz(1));
  ctx.lineTo(sx(80), sz(130));
  ctx.stroke();
  ctx.setLineDash([]);

  // 2) Main Horizontal Spine Road (X=5..233, Z=72..78)
  drawRoadRect(5, 72, 228, 6);
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.7)';
  ctx.lineWidth = 2;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(sx(7), sz(75));
  ctx.lineTo(sx(231), sz(75));
  ctx.stroke();
  ctx.setLineDash([]);

  // Clean intersection patch at X=77..83, Z=72..78
  ctx.fillStyle = '#2d3748';
  ctx.fillRect(sx(77), sz(72), sw(6), sh(6));

  // 3) Office Access Road & Strefa A Parking (X=59..77, Z=30..35 & Parking X=59..75, Z=14..30)
  drawRoadRect(59, 30, 18, 5);
  drawRoadRect(59, 14, 16, 16, '#26303f', '#475569');
  // Parking A stalls
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = 1.5;
  for (let px = 61; px <= 73; px += 3.0) {
    ctx.beginPath();
    ctx.moveTo(sx(px), sz(14.5));
    ctx.lineTo(sx(px), sz(20.5));
    ctx.stroke();
  }
  // Bike rack pad in Strefa A
  ctx.fillStyle = '#475569';
  ctx.fillRect(sx(54.5), sz(17), sw(4.5), sh(6));

  // 4) Strefa B: Factory Gate Access Roads (bramy budynku 15) + Strefa B Parking
  // Driveway directly connecting main horizontal road (Z=72) to all 5 Factory loading gates (Z=60)
  drawRoadRect(138, 60, 54, 12, '#2d3748', '#64748b');
  // East service access lane along Factory (X=192.5..198.5, Z=36..72)
  drawRoadRect(192.5, 36, 6, 36, '#2d3748', '#64748b');
  // Gate bay lane markings leading directly into each of the 5 gates (X = 149, 157, 165, 173, 181)
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.65)';
  ctx.lineWidth = 1.6;
  ctx.setLineDash([6, 5]);
  for (const gx of [149, 157, 165, 173, 181]) {
    ctx.beginPath();
    ctx.moveTo(sx(gx), sz(71.5));
    ctx.lineTo(sx(gx), sz(60.5));
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Strefa B Parking (X=90..116, Z=56..69) + connector to horizontal road (X=100..106, Z=69..72)
  drawRoadRect(100, 69, 6, 3, '#2d3748', '#64748b');
  drawRoadRect(90, 56, 26, 13, '#26303f', '#475569');
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
  ctx.lineWidth = 1.5;
  for (let px = 92; px <= 114; px += 3.2) {
    ctx.beginPath();
    ctx.moveTo(sx(px), sz(56.5));
    ctx.lineTo(sx(px), sz(62.2));
    ctx.stroke();
  }
  // Bike rack pad in Strefa B
  ctx.fillStyle = '#475569';
  ctx.fillRect(sx(116), sz(59), sw(4.5), sh(6));

  // 5) HRS One-Way Drive-Through Loop (Purple/Violet: no reversing!)
  drawRoadRect(22, 102, 55, 6, '#4c3a7a', '#a78bfa');
  drawRoadRect(22, 102, 4, 24, '#4c3a7a', '#a78bfa');
  drawRoadRect(22, 122, 55, 4.5, '#4c3a7a', '#a78bfa');
  drawRoadRect(22, 121.5, 25, 5, '#5b3fa3', '#c4b5fd');
  drawRoadRect(34, 115.5, 16, 6.5, '#3b2c63', '#8b5cf6');

  // One-way arrows on HRS loop
  const drawArrow = (x: number, z: number, angleRad: number, color = '#ddd6fe') => {
    ctx.save();
    ctx.translate(sx(x), sz(z));
    ctx.rotate(angleRad);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(11, 0);
    ctx.lineTo(-7, -6);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-7, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  drawArrow(64, 105, Math.PI);
  drawArrow(40, 105, Math.PI);
  drawArrow(24, 114, Math.PI / 2);
  drawArrow(36, 124, 0);
  drawArrow(58, 124, 0);

  // 6) SIDEWALKS (1.5 m wide = 25% of 6 m road width) connecting buildings & roads
  // Strefa A sidewalks
  drawSidewalkRect(59, 35, 18, 1.5); // along office drive south edge to main road
  drawSidewalkRect(59, 28.5, 18, 1.5); // along office drive north edge
  drawSidewalkRect(44.25, 40, 1.5, 32); // from Biuro 16 north wall to main horizontal road
  drawSidewalkRect(28, 25, 31, 1.5); // connecting Biuro / Orchard A / Parking A
  // Strefa B sidewalks
  drawSidewalkRect(83, 54.5, 54.5, 1.5); // from main vertical road through Parking B to Factory 15
  drawSidewalkRect(137.5, 59, 55, 1.5); // along Factory 15 front gates
  drawSidewalkRect(164.25, 60.5, 1.5, 11.5); // Factory entrance connector to horizontal spine road
  // Strefa C sidewalks
  drawSidewalkRect(89.25, 78, 1.5, 8); // spine road to Strefa C lower row
  drawSidewalkRect(89.25, 84.5, 78, 1.5); // connecting objects 3, 4, 5, 6, 7
  drawSidewalkRect(119.25, 86, 1.5, 25.5); // cross-walkway west
  drawSidewalkRect(141.25, 86, 1.5, 25.5); // cross-walkway east
  drawSidewalkRect(83, 111.5, 92, 1.5); // connecting main road to objects 13, 11, 12, 14
  // Strefa D sidewalks
  drawSidewalkRect(43.25, 87.25, 33.75, 1.5); // main vertical road to objects 8 & 9
  drawSidewalkRect(43.25, 88.75, 1.5, 20); // object 9 up to 10. Dystrybutor HRS
  // Strefa E sidewalks
  drawSidewalkRect(55, 130.5, 150, 1.5); // connecting PV (2) <-> main road <-> Turbina (1)

  // Road Labels
  ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
  ctx.font = '600 13px "IBM Plex Mono", monospace';
  ctx.fillText('BRAMA GŁÓWNA (WJAZD / WYJAZD)', sx(84), sz(3.2));
  ctx.fillText('DROGA GŁÓWNA / SERWISOWA', sx(10), sz(75.5));
  ctx.fillText('DOJAZD BIURO', sx(60), sz(33.2));
  ctx.fillText('DOJAZD BRAMY FABRYKI', sx(146), sz(66.5));
  ctx.fillText('PAS PRZEJAZDOWY HRS (BEZ COFANIA)', sx(28), sz(124.8));

  return siteCanvas;
}

export function createProceduralTextures(
  project: ProjectModel,
  maxAnisotropy: number
): ProceduralTextureSet {
  const sitePlan = new THREE.CanvasTexture(paintSitePlanCanvas(project, false));
  sitePlan.colorSpace = THREE.SRGBColorSpace;
  sitePlan.anisotropy = maxAnisotropy;

  const sitePlanGreen = new THREE.CanvasTexture(paintSitePlanCanvas(project, true));
  sitePlanGreen.colorSpace = THREE.SRGBColorSpace;
  sitePlanGreen.anisotropy = maxAnisotropy;

  // 2. PV Panel Grid Texture
  const pvCanvas = document.createElement('canvas');
  pvCanvas.width = 512;
  pvCanvas.height = 512;
  const pvCtx = pvCanvas.getContext('2d')!;
  pvCtx.fillStyle = '#0f2342';
  pvCtx.fillRect(0, 0, 512, 512);
  pvCtx.strokeStyle = '#38bdf8';
  pvCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    pvCtx.beginPath();
    pvCtx.moveTo(i, 0);
    pvCtx.lineTo(i, 512);
    pvCtx.stroke();
    pvCtx.beginPath();
    pvCtx.moveTo(0, i);
    pvCtx.lineTo(512, i);
    pvCtx.stroke();
  }
  pvCtx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  pvCtx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 16) {
    pvCtx.beginPath();
    pvCtx.moveTo(i, 0);
    pvCtx.lineTo(i, 512);
    pvCtx.stroke();
  }
  const pvGrid = new THREE.CanvasTexture(pvCanvas);
  pvGrid.colorSpace = THREE.SRGBColorSpace;
  pvGrid.wrapS = THREE.RepeatWrapping;
  pvGrid.wrapT = THREE.RepeatWrapping;
  pvGrid.repeat.set(6, 2);
  pvGrid.anisotropy = maxAnisotropy;

  // 3. Industrial Cladding Texture
  const cladCanvas = document.createElement('canvas');
  cladCanvas.width = 256;
  cladCanvas.height = 256;
  const cladCtx = cladCanvas.getContext('2d')!;
  cladCtx.fillStyle = '#9a3412';
  cladCtx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    cladCtx.fillStyle = x % 32 === 0 ? '#b45309' : '#7c2d12';
    cladCtx.fillRect(x, 0, 8, 256);
  }
  cladCtx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
  cladCtx.lineWidth = 2;
  cladCtx.beginPath();
  cladCtx.moveTo(0, 128);
  cladCtx.lineTo(256, 128);
  cladCtx.stroke();
  const industrialCladding = new THREE.CanvasTexture(cladCanvas);
  industrialCladding.colorSpace = THREE.SRGBColorSpace;
  industrialCladding.wrapS = THREE.RepeatWrapping;
  industrialCladding.wrapT = THREE.RepeatWrapping;
  industrialCladding.repeat.set(5, 2);
  industrialCladding.anisotropy = maxAnisotropy;

  // 4. Office Curtain Wall Texture
  const offCanvas = document.createElement('canvas');
  offCanvas.width = 512;
  offCanvas.height = 512;
  const offCtx = offCanvas.getContext('2d')!;
  offCtx.fillStyle = '#1e3a8a';
  offCtx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 3; row++) {
    const y = 26 + row * 166;
    for (let col = 0; col < 8; col++) {
      const x = 14 + col * 62;
      const grad = offCtx.createLinearGradient(x, y, x, y + 112);
      grad.addColorStop(0, '#60a5fa');
      grad.addColorStop(0.5, '#1d4ed8');
      grad.addColorStop(1, '#0f172a');
      offCtx.fillStyle = grad;
      offCtx.fillRect(x, y, 50, 112);
      offCtx.strokeStyle = '#93c5fd';
      offCtx.lineWidth = 2;
      offCtx.strokeRect(x, y, 50, 112);
    }
  }
  const officeCurtainWall = new THREE.CanvasTexture(offCanvas);
  officeCurtainWall.colorSpace = THREE.SRGBColorSpace;
  officeCurtainWall.wrapS = THREE.RepeatWrapping;
  officeCurtainWall.wrapT = THREE.ClampToEdgeWrapping;
  officeCurtainWall.anisotropy = maxAnisotropy;

  // 5. Soft radial contact shadow
  const shadCanvas = document.createElement('canvas');
  shadCanvas.width = 128;
  shadCanvas.height = 128;
  const sCtx = shadCanvas.getContext('2d')!;
  const rad = sCtx.createRadialGradient(64, 64, 8, 64, 64, 62);
  rad.addColorStop(0, 'rgba(0, 0, 0, 0.52)');
  rad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  rad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  sCtx.fillStyle = rad;
  sCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shadCanvas);

  return {
    sitePlan,
    sitePlanGreen,
    pvGrid,
    industrialCladding,
    officeCurtainWall,
    contactShadow,
    dispose: () => {
      sitePlan.dispose();
      sitePlanGreen.dispose();
      pvGrid.dispose();
      industrialCladding.dispose();
      officeCurtainWall.dispose();
      contactShadow.dispose();
    },
  };
}
