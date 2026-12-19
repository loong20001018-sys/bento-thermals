/**
 * Mission progression, glowing delivery ring capture, scoring & grading,
 * fold unlock progression, and localStorage save persistence.
 */

import { PHYSICS, STORAGE_KEY, WORLD } from '../constants.js';
import { clamp } from '../math3d.js';

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw);
    return {
      completedRoutes: Array.isArray(parsed.completedRoutes) ? parsed.completedRoutes : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      selectedRouteId: parsed.selectedRouteId || 'old-town-1',
      selectedFoldId: parsed.selectedFoldId || 'origami-dart',
      selectedWeatherId: parsed.selectedWeatherId || 'calm-dawn',
    };
  } catch {
    return createDefaultProgress();
  }
}

export function createDefaultProgress() {
  return {
    completedRoutes: [],
    bestScores: {},
    selectedRouteId: 'old-town-1',
    selectedFoldId: 'origami-dart',
    selectedWeatherId: 'calm-dawn',
  };
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or sandbox errors
  }
}

export function isFoldUnlocked(fold, progress) {
  return (progress?.completedRoutes?.length || 0) >= fold.unlockRoutes;
}

export function createMissionState(route) {
  return {
    route,
    nextRingIndex: 0,
    ringsCleared: 0,
    totalRings: route.rings.length,
    awaitingRunwayLanding: false,
    elapsed: 0,
    ringScore: 0,
    thermalSeconds: 0,
    pigeonsScattered: 0,
    hazardHits: 0,
    completed: false,
    failed: false,
    failReason: '',
    bannerText: `ORDER UP: ${route.bentoItem.toUpperCase()}`,
    bannerTimer: 3.0,
    breakdown: null,
  };
}

/**
 * Returns the active 3D target point (next vermilion ring, or home runway threshold).
 */
export function getActiveTarget(mission) {
  if (!mission.awaitingRunwayLanding && mission.nextRingIndex < mission.totalRings) {
    const ring = mission.route.rings[mission.nextRingIndex];
    return {
      type: 'ring',
      x: ring.x,
      y: ring.y,
      z: ring.z,
      label: ring.label,
      index: mission.nextRingIndex,
    };
  }
  return {
    type: 'runway',
    x: WORLD.runway.x,
    y: WORLD.runway.elevation + 10,
    z: WORLD.runway.z,
    label: 'Bento Kitchen Runway',
    index: mission.totalRings,
  };
}

/**
 * Updates mission timer, checks ring capture, thermal time, and completion/failure.
 */
export function updateMissionState(mission, plane, events, dt) {
  const result = {
    ringCaptured: false,
    missionCompleted: false,
    missionFailed: false,
  };

  if (mission.completed || mission.failed) return result;

  mission.elapsed += dt;
  if (mission.bannerTimer > 0) {
    mission.bannerTimer = Math.max(0, mission.bannerTimer - dt);
  }
  if (events.inThermal) mission.thermalSeconds += dt;
  if (events.hazardHit) mission.hazardHits += 1;

  // Check freshness depletion
  if (plane.freshness <= 0.1) {
    mission.failed = true;
    mission.failReason = 'The bento went cold before final delivery!';
    mission.breakdown = buildScoreBreakdown(mission, plane, false);
    result.missionFailed = true;
    return result;
  }

  // Check soup depletion
  if (plane.soup <= 0.1) {
    mission.failed = true;
    mission.failReason = 'All the miso soup spilled — bank more gently!';
    mission.breakdown = buildScoreBreakdown(mission, plane, false);
    result.missionFailed = true;
    return result;
  }

  // Check crash
  if (plane.crashed) {
    mission.failed = true;
    mission.failReason = plane.crashReason || 'Crashed during bento delivery!';
    mission.breakdown = buildScoreBreakdown(mission, plane, false);
    result.missionFailed = true;
    return result;
  }

  // Check next delivery ring capture
  if (!mission.awaitingRunwayLanding && mission.nextRingIndex < mission.totalRings) {
    const ring = mission.route.rings[mission.nextRingIndex];
    const dist = Math.hypot(plane.x - ring.x, plane.y - ring.y, plane.z - ring.z);
    if (dist <= PHYSICS.ringCaptureRadius) {
      mission.ringsCleared += 1;
      mission.nextRingIndex += 1;
      const soupMult = 0.6 + (plane.soup / 100) * 0.4;
      const gained = Math.round(500 * soupMult);
      mission.ringScore += gained;
      // Passing a steaming customer balcony ring gives a modest freshness boost
      plane.freshness = clamp(plane.freshness + 4, 0, 100);
      result.ringCaptured = true;

      if (mission.nextRingIndex >= mission.totalRings) {
        if (mission.route.finishOnRunway) {
          mission.awaitingRunwayLanding = true;
          mission.bannerText = 'ALL RINGS DELIVERED — LAND ON BENTO KITCHEN RUNWAY!';
          mission.bannerTimer = 4.5;
        } else {
          mission.completed = true;
          mission.breakdown = buildScoreBreakdown(mission, plane, true);
          result.missionCompleted = true;
          return result;
        }
      } else {
        mission.bannerText = `DELIVERED! +${gained}  •  NEXT: ${mission.route.rings[mission.nextRingIndex].label.toUpperCase()}`;
        mission.bannerTimer = 2.6;
      }
    }
  }

  // Check rooftop runway touchdown completion
  if (plane.landed) {
    if (mission.awaitingRunwayLanding || mission.ringsCleared >= mission.totalRings) {
      mission.completed = true;
      mission.breakdown = buildScoreBreakdown(mission, plane, true);
      result.missionCompleted = true;
    } else {
      // Landed early before delivering all rings
      mission.failed = true;
      mission.failReason = `Returned to runway with ${mission.totalRings - mission.ringsCleared} bento deliveries remaining!`;
      mission.breakdown = buildScoreBreakdown(mission, plane, false);
      result.missionFailed = true;
    }
  }

  return result;
}

export function buildScoreBreakdown(mission, plane, success) {
  const ringBonus = mission.ringScore;
  const freshnessBonus = success ? Math.round(plane.freshness * 18) : 0;
  const soupBonus = success ? Math.round(plane.soup * 22) : 0;
  const timeDelta = Math.max(0, mission.route.parTime - mission.elapsed);
  const speedBonus = success ? Math.round(timeDelta * 25) : 0;
  const landingBonus =
    success && mission.route.finishOnRunway
      ? plane.smoothLanding
        ? 800
        : 450
      : success
        ? 400
        : 0;
  const total = ringBonus + freshnessBonus + soupBonus + speedBonus + landingBonus;

  let grade = 'C';
  if (!success) grade = 'D';
  else if (total >= 6600 && plane.soup >= 80 && plane.freshness >= 65) grade = 'S';
  else if (total >= 5400) grade = 'A';
  else if (total >= 4200) grade = 'B';

  return {
    success,
    routeName: mission.route.name,
    bentoItem: mission.route.bentoItem,
    ringsCleared: mission.ringsCleared,
    totalRings: mission.totalRings,
    elapsed: mission.elapsed,
    parTime: mission.route.parTime,
    freshness: Math.round(plane.freshness),
    soup: Math.round(plane.soup),
    thermalSeconds: Math.round(mission.thermalSeconds),
    ringBonus,
    freshnessBonus,
    soupBonus,
    speedBonus,
    landingBonus,
    total,
    grade,
    failReason: mission.failReason,
  };
}
