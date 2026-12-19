/**
 * Deterministic rooftop city generator:
 * - Indigo-tiled pitched-roof buildings across all 4 districts
 * - Arched river bridges with vermilion railings
 * - Water towers, bathhouse chimneys, ramen stalls, and rooftop wind flags
 * - Hazards: strung laundry lines, tethered morning kites
 * - Living flocks of scattering pigeons
 */

import { WORLD } from '../constants.js';
import { createRng } from '../math3d.js';
import {
  BRIDGE_Z_POSITIONS,
  WATER_LEVEL,
  getRiverCenterX,
  getRiverDistance,
  getRiverHalfWidth,
  getTerrainHeight,
  isOverRunway,
} from './terrain.js';

/**
 * Generates the static + dynamic city props deterministically from a fixed seed.
 */
export function generateCityWorld(seed = 20261219) {
  const rng = createRng(seed);

  const buildings = [];
  const waterTowers = [];
  const bridges = [];
  const baseThermals = [];
  const laundryLines = [];
  const kites = [];
  const pigeons = [];
  const windFlags = [];

  // 1. Arched bridges across the winding river
  for (const bz of BRIDGE_Z_POSITIONS) {
    const cx = getRiverCenterX(bz);
    const halfW = getRiverHalfWidth(bz);
    bridges.push({
      x: cx,
      z: bz,
      span: halfW * 2 + 28,
      width: 18,
      deckY: WATER_LEVEL + 13,
      archHeight: 7.5,
    });
  }

  // 2. Rooftop buildings on a jittered grid across the four districts
  const cell = 64;
  for (let gx = -900; gx <= 900; gx += cell) {
    for (let gz = -420; gz <= 1120; gz += cell) {
      // Keep distant outer rim open for mountain silhouettes
      if (Math.hypot(gx, gz - 300) > 1020) continue;

      const x = gx + (rng() - 0.5) * 26;
      const z = gz + (rng() - 0.5) * 26;

      // Clear river channel + embankments
      const rDist = getRiverDistance(x, z);
      const rHalf = getRiverHalfWidth(z);
      if (rDist < rHalf + 26) continue;

      // Clear Bento Kitchen runway footprint
      if (isOverRunway(x, z, 28)) continue;

      // Density varies naturally
      if (rng() < 0.22) continue;

      const baseY = getTerrainHeight(x, z);
      const isBathHill = x < -140 && z > 220;
      const isLantern = x > 60 && z > 520;
      const isMarket = rDist < rHalf + 115 && z > -260 && z < 560;

      const w = 18 + rng() * 18;
      const d = 18 + rng() * 18;
      const h = isBathHill
        ? 14 + rng() * 16
        : isLantern
          ? 15 + rng() * 15
          : 11 + rng() * 14;

      // Slight palette shift by district while keeping signature indigo rooftops
      let roofTone = 'indigo';
      if (isBathHill && rng() < 0.35) roofTone = 'plum';
      else if (isMarket && rng() < 0.3) roofTone = 'teal';
      else if (isLantern && rng() < 0.32) roofTone = 'vermilion-trim';

      const hasChimney = isBathHill && rng() < 0.26;
      const hasRamenAwning = !hasChimney && rng() < 0.16;
      const hasLanternEaves = isLantern || rng() < 0.18;

      const building = {
        id: buildings.length,
        x,
        y: baseY,
        z,
        w,
        d,
        h,
        roofHeight: 5 + rng() * 4.5,
        roofTone,
        hasChimney,
        hasRamenAwning,
        hasLanternEaves,
        windowsSeed: Math.floor(rng() * 1000),
      };
      buildings.push(building);

      // Add landmark steam thermals from bathhouse chimneys and busy ramen/laundry roofs
      if (hasChimney && baseThermals.length < 32 && rng() < 0.55) {
        baseThermals.push({
          x,
          z,
          baseY: baseY + h + building.roofHeight + 8,
          radius: 34 + rng() * 12,
          strength: 14.5 + rng() * 3.5,
          height: 155 + rng() * 45,
          kind: 'bathhouse',
        });
      } else if (hasRamenAwning && baseThermals.length < 36 && rng() < 0.24) {
        baseThermals.push({
          x,
          z,
          baseY: baseY + h + 3,
          radius: 28 + rng() * 8,
          strength: 11.5 + rng() * 2.5,
          height: 110 + rng() * 30,
          kind: 'ramen',
        });
      }

      // Rooftop water towers in Old Town and River Market
      if (!hasChimney && rng() < 0.055 && waterTowers.length < 18) {
        waterTowers.push({
          x: x + w * 0.2,
          y: baseY + h,
          z: z - d * 0.15,
          radius: 5.5 + rng() * 2,
          height: 14 + rng() * 5,
        });
      }

      // Wind flags on select prominent rooftops
      if (rng() < 0.09 && windFlags.length < 34) {
        windFlags.push({
          x,
          y: baseY + h + building.roofHeight,
          z,
          poleHeight: 10 + rng() * 4,
          color: rng() < 0.55 ? '#e8452c' : '#ffd26a',
          phase: rng() * Math.PI * 2,
        });
      }
    }
  }

  // Always place iconic steam columns & wind flags framing the Bento Kitchen runway view
  const rw = WORLD.runway;
  windFlags.push(
    { x: rw.x - rw.width * 0.5 - 3, y: rw.elevation, z: rw.z + rw.length * 0.45, poleHeight: 11, color: '#e8452c', phase: 0.4 },
    { x: rw.x + rw.width * 0.5 + 3, y: rw.elevation, z: rw.z + rw.length * 0.45, poleHeight: 11, color: '#ffd26a', phase: 1.7 },
    { x: rw.x - rw.width * 0.5 - 3, y: rw.elevation, z: rw.z - rw.length * 0.42, poleHeight: 11, color: '#e8452c', phase: 2.9 },
    { x: rw.x + rw.width * 0.5 + 3, y: rw.elevation, z: rw.z - rw.length * 0.42, poleHeight: 11, color: '#ffd26a', phase: 4.1 },
  );

  // Iconic flanking steam thermals visible right off launch from Old Town ramen stalls & bathhouses
  baseThermals.push(
    { x: -62, z: 120, baseY: getTerrainHeight(-62, 120) + 18, radius: 32, strength: 13.0, height: 125, kind: 'ramen' },
    { x: 96, z: 165, baseY: getTerrainHeight(96, 165) + 18, radius: 34, strength: 13.5, height: 130, kind: 'laundry' },
    { x: -165, z: 260, baseY: getTerrainHeight(-165, 260) + 22, radius: 38, strength: 15.0, height: 155, kind: 'bathhouse' },
    { x: 185, z: 330, baseY: getTerrainHeight(185, 330) + 18, radius: 34, strength: 13.5, height: 135, kind: 'ramen' },
  );

  // 3. Laundry lines strung between nearby buildings (rooftop hazards + character)
  for (let i = 0; i < buildings.length && laundryLines.length < 36; i += 4) {
    const a = buildings[i];
    let best = null;
    let bestD = 95;
    for (let j = i + 1; j < Math.min(i + 28, buildings.length); j++) {
      const b = buildings[j];
      const dist = Math.hypot(a.x - b.x, a.z - b.z);
      if (dist > 34 && dist < bestD) {
        bestD = dist;
        best = b;
      }
    }
    if (best) {
      const yA = a.y + a.h + 4;
      const yB = best.y + best.h + 4;
      laundryLines.push({
        ax: a.x,
        ay: yA,
        az: a.z,
        bx: best.x,
        by: yB,
        bz: best.z,
        midX: (a.x + best.x) * 0.5,
        midY: (yA + yB) * 0.5 - 2.5,
        midZ: (a.z + best.z) * 0.5,
        colors: ['#fff6e4', '#e86852', '#5b82b8', '#f5c767', '#ffffff'],
      });
    }
  }

  // 4. Morning kites floating above Lantern Quarter, Old Town, and River Market
  const kiteColors = [
    ['#e8452c', '#ffd26a'],
    ['#2f6ea8', '#fff5dc'],
    ['#d95838', '#f7b267'],
    ['#4f9174', '#fff0c2'],
  ];
  for (let k = 0; k < 28; k++) {
    const kx = -580 + rng() * 1280;
    const kz = 40 + rng() * 980;
    if (isOverRunway(kx, kz, 65)) continue;
    const groundY = getTerrainHeight(kx, kz);
    const colors = kiteColors[k % kiteColors.length];
    kites.push({
      x: kx,
      y: groundY + 46 + rng() * 38,
      z: kz,
      anchorY: groundY + 14,
      primary: colors[0],
      secondary: colors[1],
      phase: rng() * Math.PI * 2,
      swayAmp: 6 + rng() * 5,
    });
  }

  // 5. Pigeon flocks perched across rooftops (scatter dramatically when plane approaches)
  for (let f = 0; f < 22; f++) {
    const b = buildings[(f * 13) % Math.max(1, buildings.length)];
    if (!b) continue;
    const flockCenter = {
      x: b.x + (rng() - 0.5) * 14,
      y: b.y + b.h + b.roofHeight + 4,
      z: b.z + (rng() - 0.5) * 14,
    };
    const count = 6 + (f % 4);
    for (let p = 0; p < count; p++) {
      pigeons.push({
        homeX: flockCenter.x + (rng() - 0.5) * 10,
        homeY: flockCenter.y + rng() * 4,
        homeZ: flockCenter.z + (rng() - 0.5) * 10,
        x: flockCenter.x + (rng() - 0.5) * 10,
        y: flockCenter.y + rng() * 4,
        z: flockCenter.z + (rng() - 0.5) * 10,
        vx: 0,
        vy: 0,
        vz: 0,
        scattered: false,
        scatterTimer: 0,
        flapPhase: rng() * Math.PI * 2,
      });
    }
  }

  // Place one lively pigeon flock right off the first rooftop ring so players see them scatter early!
  const iconicFlockX = -26;
  const iconicFlockZ = 75;
  const iconicFlockY = getTerrainHeight(iconicFlockX, iconicFlockZ) + 28;
  for (let p = 0; p < 8; p++) {
    const ang = (p / 8) * Math.PI * 2;
    pigeons.push({
      homeX: iconicFlockX + Math.cos(ang) * 7,
      homeY: iconicFlockY + (p % 3) * 2.2,
      homeZ: iconicFlockZ + Math.sin(ang) * 7,
      x: iconicFlockX + Math.cos(ang) * 7,
      y: iconicFlockY + (p % 3) * 2.2,
      z: iconicFlockZ + Math.sin(ang) * 7,
      vx: 0,
      vy: 0,
      vz: 0,
      scattered: false,
      scatterTimer: 0,
      flapPhase: p * 0.9,
    });
  }

  return {
    buildings,
    waterTowers,
    bridges,
    baseThermals,
    laundryLines,
    kites,
    pigeons,
    windFlags,
  };
}
