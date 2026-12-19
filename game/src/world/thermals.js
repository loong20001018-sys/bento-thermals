/**
 * Wind gust simulation, wind-leaned steam thermal updraft physics,
 * and dynamic pigeon-flock scatter simulation.
 */

import { PHYSICS } from '../constants.js';
import { clamp } from '../math3d.js';
import { getTerrainHeight } from './terrain.js';

/**
 * Computes current horizontal wind vector (m/s) with periodic golden-morning gusts.
 */
export function getWindAtTime(weather, timeSec) {
  const wave1 = Math.sin((timeSec * Math.PI * 2) / weather.gustPeriod);
  const wave2 = Math.cos((timeSec * Math.PI * 2) / (weather.gustPeriod * 1.63) + 0.8);
  const gustScale = 0.5 * (wave1 + 0.5 * wave2);
  const wx = weather.windX + gustScale * weather.gustAmp;
  const wz = weather.windZ + gustScale * weather.gustAmp * 0.65;
  const speed = Math.hypot(wx, wz);
  return {
    x: wx,
    z: wz,
    speed,
    angle: Math.atan2(wx, wz),
    gustStrength: clamp((gustScale + 0.75) / 1.5, 0, 1),
  };
}

/**
 * Builds the active list of steam thermal columns for a route by combining
 * static city landmarks with route-specific ramen/bathhouse/laundry vents.
 */
export function buildActiveThermals(city, route) {
  const combined = [];

  for (const t of city.baseThermals) {
    combined.push({ ...t, isRouteThermal: false });
  }

  if (route && route.routeThermals) {
    for (const rt of route.routeThermals) {
      combined.push({
        x: rt.x,
        z: rt.z,
        baseY: getTerrainHeight(rt.x, rt.z) + 12,
        radius: rt.radius,
        strength: rt.strength,
        height: rt.height,
        kind: rt.kind || 'ramen',
        isRouteThermal: true,
      });
    }
  }

  return combined;
}

/**
 * Returns the wind-leaned center (x, z) of a steam column at altitude y.
 */
export function getThermalCenterAtY(thermal, y, wind) {
  const dy = Math.max(0, y - thermal.baseY);
  const leanFactor = dy * 0.045;
  return {
    x: thermal.x + wind.x * leanFactor,
    z: thermal.z + wind.z * leanFactor,
  };
}

/**
 * Queries the total upward thermal lift (m/s) and intensity [0..1] at world position.
 */
export function sampleThermalLift(thermals, pos, wind, weather) {
  let totalLift = 0;
  let maxIntensity = 0;
  let activeKind = null;

  for (let i = 0; i < thermals.length; i++) {
    const t = thermals[i];
    if (pos.y < t.baseY - 8 || pos.y > t.baseY + t.height + 14) continue;

    const center = getThermalCenterAtY(t, pos.y, wind);
    const dx = pos.x - center.x;
    const dz = pos.z - center.z;
    const dist = Math.hypot(dx, dz);

    // Thermal widens slightly as steam rises
    const heightRatio = clamp((pos.y - t.baseY) / t.height, 0, 1);
    const effectiveRadius = t.radius * (1 + heightRatio * 0.42);
    if (dist > effectiveRadius) continue;

    const radialFactor = Math.cos((dist / effectiveRadius) * Math.PI * 0.5);
    const verticalFade =
      heightRatio < 0.08
        ? heightRatio / 0.08
        : heightRatio > 0.82
          ? (1 - heightRatio) / 0.18
          : 1;

    const intensity = clamp(radialFactor * verticalFade, 0, 1);
    const lift = t.strength * weather.thermalMult * intensity;
    totalLift += lift;
    if (intensity > maxIntensity) {
      maxIntensity = intensity;
      activeKind = t.kind;
    }
  }

  return {
    lift: totalLift,
    intensity: maxIntensity,
    kind: activeKind,
  };
}

/**
 * Updates pigeon flocks so birds burst and scatter radially when the glider passes close.
 * Returns true on the frame a new flock scatters (for audio cues).
 */
export function updatePigeons(pigeons, planePos, dt) {
  let triggeredScatter = false;
  const rSq = PHYSICS.pigeonScatterRadius * PHYSICS.pigeonScatterRadius;

  for (let i = 0; i < pigeons.length; i++) {
    const p = pigeons[i];
    const dx = p.x - planePos.x;
    const dy = p.y - planePos.y;
    const dz = p.z - planePos.z;
    const distSq = dx * dx + dy * dy + dz * dz;

    if (!p.scattered && distSq < rSq) {
      p.scattered = true;
      p.scatterTimer = 6.5;
      const d = Math.max(1, Math.sqrt(distSq));
      const angleOffset = Math.sin(p.flapPhase * 3.7) * 0.6;
      const nx = dx / d;
      const nz = dz / d;
      const speed = 18 + (i % 5) * 2.5;
      p.vx = (nx * Math.cos(angleOffset) - nz * Math.sin(angleOffset)) * speed;
      p.vz = (nx * Math.sin(angleOffset) + nz * Math.cos(angleOffset)) * speed;
      p.vy = 7 + (i % 4) * 1.8;
      triggeredScatter = true;
    }

    if (p.scattered) {
      p.flapPhase += dt * 16;
      p.scatterTimer -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vy *= Math.max(0, 1 - dt * 0.55);

      if (p.scatterTimer <= 0) {
        p.scattered = false;
        p.x = p.homeX;
        p.y = p.homeY;
        p.z = p.homeZ;
        p.vx = 0;
        p.vy = 0;
        p.vz = 0;
      }
    } else {
      p.flapPhase += dt * 2.5;
    }
  }

  return triggeredScatter;
}
