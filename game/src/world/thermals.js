/**
 * Wind gust simulation, wind-leaned steam thermal updraft physics,
 * and dynamic pigeon-flock scatter simulation.
 */

import { PHYSICS } from '../constants.js';
import { cardinalFromHeading, clamp, headingDegrees } from '../math3d.js';
import { getTerrainHeight } from './terrain.js';

/**
 * Computes current horizontal wind vector (m/s) with real scheduled golden-morning
 * wind gusts. Exposes incoming-gust forecast (ETA, direction, peak speed) and active
 * gust surge so flags, steam lean, flight physics, and HUD warnings stay in sync.
 */
export function getWindAtTime(weather, timeSec) {
  const wave1 = Math.sin((timeSec * Math.PI * 2) / weather.gustPeriod);
  const wave2 = Math.cos((timeSec * Math.PI * 2) / (weather.gustPeriod * 1.63) + 0.8);
  const ambientWave = 0.5 * (wave1 + 0.5 * wave2);

  // Real periodic gust cell cycle (longer cadence than ambient ripple)
  const cyclePeriod = Math.max(9.0, weather.gustPeriod * 1.75);
  const cycleIndex = Math.floor(timeSec / cyclePeriod);
  const cyclePhase = ((timeSec % cyclePeriod) + cyclePeriod) % cyclePeriod / cyclePeriod;

  // Deterministic gust direction slightly offset from prevailing breeze per cycle
  const baseAngle = Math.atan2(weather.windX, weather.windZ);
  const gustAngle = baseAngle + Math.sin(cycleIndex * 2.1 + 0.6) * 0.42;
  const gustPeakAdd = Math.max(1.8, weather.gustAmp * 1.65);

  const warnStart = 0.56;
  const surgeStart = 0.78;
  const surgeEnd = 0.98;

  const gustIncoming = cyclePhase >= warnStart && cyclePhase < surgeStart && weather.gustAmp >= 0.8;
  const gustActive = cyclePhase >= surgeStart && cyclePhase <= surgeEnd && weather.gustAmp >= 0.8;
  const gustEtaSec = gustIncoming ? (surgeStart - cyclePhase) * cyclePeriod : 0;

  // Smooth bell-curve surge during active gust window
  const surgeFactor = gustActive
    ? Math.sin(((cyclePhase - surgeStart) / (surgeEnd - surgeStart)) * Math.PI)
    : 0;
  const gustSurgeX = Math.sin(gustAngle) * gustPeakAdd * surgeFactor;
  const gustSurgeZ = Math.cos(gustAngle) * gustPeakAdd * surgeFactor;

  const wx = weather.windX + ambientWave * weather.gustAmp * 0.45 + gustSurgeX;
  const wz = weather.windZ + ambientWave * weather.gustAmp * 0.35 + gustSurgeZ;
  const speed = Math.hypot(wx, wz);
  const angle = Math.atan2(wx, wz);

  const peakWindX = weather.windX + Math.sin(gustAngle) * gustPeakAdd;
  const peakWindZ = weather.windZ + Math.cos(gustAngle) * gustPeakAdd;
  const gustPeakKmh = Math.round(Math.hypot(peakWindX, peakWindZ) * 3.6);
  const gustCardinal = cardinalFromHeading(headingDegrees(gustAngle));

  return {
    x: wx,
    z: wz,
    speed,
    angle,
    cardinal: cardinalFromHeading(headingDegrees(angle)),
    gustStrength: clamp((ambientWave + 0.75) / 1.5 + surgeFactor * 0.7, 0, 1.4),
    gustSurgeFactor: surgeFactor,
    gustSurgeX,
    gustSurgeZ,
    gustIncoming,
    gustActive,
    gustEtaSec,
    gustPeakKmh,
    gustAngle,
    gustCardinal,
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
 * Classifies a steam column's effective lift strength into a visual forecast tier.
 */
export function getThermalTier(effectiveStrength) {
  if (effectiveStrength >= 16.5) {
    return {
      tier: 'booming',
      label: 'BOOMING',
      arrowColor: '#ffd166',
      coreRgba: [255, 224, 132],
      badgeBg: 'rgba(92, 46, 12, 0.84)',
      badgeBorder: '#ffcf66',
      badgeInk: '#fff4cf',
    };
  }
  if (effectiveStrength >= 13.2) {
    return {
      tier: 'strong',
      label: 'STRONG',
      arrowColor: '#8ef5be',
      coreRgba: [242, 255, 240],
      badgeBg: 'rgba(20, 62, 44, 0.82)',
      badgeBorder: '#7df0b0',
      badgeInk: '#eafff3',
    };
  }
  return {
    tier: 'light',
    label: 'LIGHT',
    arrowColor: '#cfefff',
    coreRgba: [244, 250, 255],
    badgeBg: 'rgba(24, 44, 62, 0.78)',
    badgeBorder: '#9cd8f5',
    badgeInk: '#eef9ff',
  };
}

/**
 * Finds the nearest reachable thermal ahead/nearby for HUD planning forecast.
 */
export function findNearestThermalForecast(thermals, pos, wind, weather) {
  let best = null;
  let bestDist = 420;
  for (let i = 0; i < thermals.length; i++) {
    const t = thermals[i];
    const sampleY = clamp(pos.y, t.baseY, t.baseY + t.height);
    const c = getThermalCenterAtY(t, sampleY, wind);
    const dist = Math.hypot(c.x - pos.x, c.z - pos.z);
    if (dist < bestDist) {
      bestDist = dist;
      const eff = t.strength * weather.thermalMult;
      best = {
        dist: Math.round(dist),
        strength: eff,
        tier: getThermalTier(eff),
        kind: t.kind,
      };
    }
  }
  return best;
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
