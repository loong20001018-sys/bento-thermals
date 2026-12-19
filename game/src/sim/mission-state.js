/**
 * Mission progression, glowing delivery ring capture, scoring & grading,
 * fold unlock progression, and localStorage save persistence.
 */

import { PHYSICS, STORAGE_KEY, WORLD } from '../constants.js';
import { clamp } from '../math3d.js';
import {
  DELIVERY_CONTRACTS,
  DELIVERY_FEATS,
  DELIVERY_ROUTES,
  getFoldAdjustedParTime,
} from '../data/routes.js';

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultProgress();
    const parsed = JSON.parse(raw);
    return {
      completedRoutes: Array.isArray(parsed.completedRoutes) ? parsed.completedRoutes : [],
      bestScores: parsed.bestScores && typeof parsed.bestScores === 'object' ? parsed.bestScores : {},
      unlockedFeats: Array.isArray(parsed.unlockedFeats) ? parsed.unlockedFeats : [],
      usedFolds: Array.isArray(parsed.usedFolds) ? parsed.usedFolds : [],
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
    unlockedFeats: [],
    usedFolds: [],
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
 * Computes live HUD status for the active route's delivery contract condition
 * so pilots can track freshness, soup, thermal climb, or par pace in real time.
 */
export function getLiveContractStatus(mission, plane, fold) {
  const contract =
    mission.route.contract ||
    DELIVERY_CONTRACTS[mission.route.contractId] ||
    DELIVERY_CONTRACTS['keep-soup-hot'];
  const parTime = getFoldAdjustedParTime(mission.route, fold);

  switch (contract.id) {
    case 'keep-soup-hot': {
      const f = Math.round(plane.freshness);
      return {
        id: contract.id,
        name: contract.name,
        text: `HOT ${f}%/80%`,
        status: f >= 84 ? 'ok' : f >= 80 ? 'warn' : 'fail',
      };
    }
    case 'zero-spill': {
      const s = Math.round(plane.soup);
      return {
        id: contract.id,
        name: contract.name,
        text: `SOUP ${s}%/90%`,
        status: s >= 93 ? 'ok' : s >= 90 ? 'warn' : 'fail',
      };
    }
    case 'thermal-soarer': {
      const sec = Math.floor(mission.thermalSeconds);
      return {
        id: contract.id,
        name: contract.name,
        text: `STEAM ${sec}/8s`,
        status: sec >= 8 ? 'ok' : 'warn',
      };
    }
    case 'express-sprint': {
      const targetSec = Math.max(20, parTime - 10);
      const rem = Math.round(targetSec - mission.elapsed);
      return {
        id: contract.id,
        name: contract.name,
        text: rem >= 0 ? `EXPRESS ${rem}s LEFT` : `EXPRESS +${Math.abs(rem)}s`,
        status: rem >= 8 ? 'ok' : rem >= 0 ? 'warn' : 'fail',
      };
    }
    case 'clean-wings': {
      const hits = mission.hazardHits || 0;
      return {
        id: contract.id,
        name: contract.name,
        text: hits === 0 ? 'CLEAN 0 HITS' : `CLEAN ${hits} HIT`,
        status: hits === 0 ? 'ok' : 'fail',
      };
    }
    case 'gentle-landing':
    default: {
      const level = Math.abs(plane.roll) <= 0.34;
      return {
        id: contract.id,
        name: contract.name,
        text: mission.awaitingRunwayLanding
          ? level
            ? 'SILK LAND READY'
            : 'LEVEL WINGS'
          : 'SILK RUNWAY LAND',
        status: level ? 'ok' : 'warn',
      };
    }
  }
}

/**
 * Updates mission timer, checks ring capture, thermal time, and completion/failure.
 */
export function updateMissionState(mission, plane, events, dt, fold = null) {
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
    mission.breakdown = buildScoreBreakdown(mission, plane, false, fold);
    result.missionFailed = true;
    return result;
  }

  // Check soup depletion
  if (plane.soup <= 0.1) {
    mission.failed = true;
    mission.failReason = 'All the miso soup spilled — bank more gently!';
    mission.breakdown = buildScoreBreakdown(mission, plane, false, fold);
    result.missionFailed = true;
    return result;
  }

  // Check crash
  if (plane.crashed) {
    mission.failed = true;
    mission.failReason = plane.crashReason || 'Crashed during bento delivery!';
    mission.breakdown = buildScoreBreakdown(mission, plane, false, fold);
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
          mission.breakdown = buildScoreBreakdown(mission, plane, true, fold);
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
      mission.breakdown = buildScoreBreakdown(mission, plane, true, fold);
      result.missionCompleted = true;
    } else {
      // Landed early before delivering all rings
      mission.failed = true;
      mission.failReason = `Returned to runway with ${mission.totalRings - mission.ringsCleared} bento deliveries remaining!`;
      mission.breakdown = buildScoreBreakdown(mission, plane, false, fold);
      result.missionFailed = true;
    }
  }

  return result;
}

export function buildScoreBreakdown(mission, plane, success, fold = null) {
  const effectivePar = getFoldAdjustedParTime(mission.route, fold);
  const ringBonus = mission.ringScore;
  const freshnessBonus = success ? Math.round(plane.freshness * 18) : 0;
  const soupBonus = success ? Math.round(plane.soup * 22) : 0;
  const timeDelta = Math.max(0, effectivePar - mission.elapsed);
  const speedBonus = success ? Math.round(timeDelta * 25) : 0;
  const landingBonus =
    success && mission.route.finishOnRunway
      ? plane.smoothLanding
        ? 800
        : 450
      : success
        ? 400
        : 0;

  const contract =
    mission.route.contract ||
    DELIVERY_CONTRACTS[mission.route.contractId] ||
    DELIVERY_CONTRACTS['keep-soup-hot'];
  const contractMet = Boolean(success && contract && contract.check(mission, plane, effectivePar));
  const contractBonus = contractMet ? contract.bonus : 0;

  const total = ringBonus + freshnessBonus + soupBonus + speedBonus + landingBonus + contractBonus;

  // Grade thresholds scale cleanly with route ring count so 5-ring and 8-ring routes grade fairly
  const ringScale = Math.max(0, mission.totalRings - 5) * 420;
  let grade = 'C';
  if (!success) grade = 'D';
  else if (total >= 6500 + ringScale && plane.soup >= 80 && plane.freshness >= 65) grade = 'S';
  else if (total >= 5300 + ringScale * 0.8) grade = 'A';
  else if (total >= 4100 + ringScale * 0.6) grade = 'B';

  return {
    success,
    routeName: mission.route.name,
    neighbourhood: mission.route.neighbourhood || '',
    bentoItem: mission.route.bentoItem,
    ringsCleared: mission.ringsCleared,
    totalRings: mission.totalRings,
    elapsed: mission.elapsed,
    parTime: effectivePar,
    baseParTime: mission.route.parTime,
    freshness: Math.round(plane.freshness),
    soup: Math.round(plane.soup),
    thermalSeconds: Math.round(mission.thermalSeconds),
    ringBonus,
    freshnessBonus,
    soupBonus,
    speedBonus,
    landingBonus,
    contractName: contract ? contract.name : 'Standard Delivery',
    contractRequirement: contract ? contract.requirement : '',
    contractMet,
    contractBonus,
    newlyUnlockedFeats: [],
    total,
    grade,
    failReason: mission.failReason,
  };
}

/**
 * Evaluates all 16 pilot feats upon a successful delivery, updates progress.unlockedFeats,
 * and returns the list of newly earned feat objects for display on the Results screen.
 */
export function evaluateDeliveryFeats(mission, plane, fold, weather, progress) {
  if (!mission.breakdown || !mission.breakdown.success) return [];

  if (!Array.isArray(progress.unlockedFeats)) progress.unlockedFeats = [];
  if (!Array.isArray(progress.usedFolds)) progress.usedFolds = [];
  if (fold && !progress.usedFolds.includes(fold.id)) {
    progress.usedFolds.push(fold.id);
  }

  const completedInDistrict = (distId) =>
    DELIVERY_ROUTES.filter(
      (r) => r.districtId === distId && progress.completedRoutes.includes(r.id),
    ).length;

  const checks = {
    'first-delivery': progress.completedRoutes.length >= 1,
    's-rank-chef': mission.breakdown.grade === 'S',
    'contract-ace': mission.breakdown.contractMet,
    'zero-spill-master': plane.soup >= 95,
    'piping-hot': plane.freshness >= 85,
    'thermal-hawk': mission.thermalSeconds >= 15,
    'pigeon-whisperer': mission.pigeonsScattered >= 3,
    'silk-runway': Boolean(mission.route.finishOnRunway && plane.smoothLanding),
    'express-courier': mission.elapsed <= mission.route.parTime - 15,
    'crosswind-tamer': weather && weather.id === 'golden-crosswind',
    'old-town-local': completedInDistrict('old-town') >= 3,
    'river-runner': completedInDistrict('river-market') >= 3,
    'onsen-soarer': completedInDistrict('bathhouse-hill') >= 3,
    'lantern-ace': completedInDistrict('lantern-quarter') >= 3,
    'fold-collector': progress.usedFolds.length >= 3,
    'grand-courier': progress.completedRoutes.length >= 12,
  };

  const newlyUnlocked = [];
  for (const feat of DELIVERY_FEATS) {
    if (checks[feat.id] && !progress.unlockedFeats.includes(feat.id)) {
      progress.unlockedFeats.push(feat.id);
      newlyUnlocked.push(feat);
    }
  }

  mission.breakdown.newlyUnlockedFeats = newlyUnlocked;
  return newlyUnlocked;
}
