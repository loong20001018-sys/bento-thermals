/**
 * Deterministic frozen scene configurations for contest screenshot capture:
 *   ?shot=cover   -> Hero gameplay view with tasteful title banner
 *   ?shot=course  -> Mid-route soaring over river bridge & steam thermals
 *   ?shot=menu    -> Title & route/fold selection screen showing content counts
 *   ?shot=results -> Delivery results breakdown over the live golden-morning scene
 */

import { getFoldById } from '../data/folds.js';
import { getRouteById } from '../data/routes.js';
import { getWeatherById } from '../data/weather.js';
import { buildActiveThermals } from '../world/thermals.js';
import { createAircraftState } from './flight-physics.js';
import { buildScoreBreakdown, createMissionState } from './mission-state.js';

export const VALID_SHOTS = ['cover', 'course', 'menu', 'results'];

export function getShotParam() {
  try {
    const params = new URLSearchParams(window.location.search);
    const shot = (params.get('shot') || '').trim().toLowerCase();
    return VALID_SHOTS.includes(shot) ? shot : null;
  } catch {
    return null;
  }
}

function populateDeterministicTrails(plane, fold) {
  const half = fold.wingspan * 0.46;
  const sinY = Math.sin(plane.yaw);
  const cosY = Math.cos(plane.yaw);
  const cosR = Math.cos(plane.roll);
  const sinR = Math.sin(plane.roll);
  const rx = cosY * cosR;
  const ry = -sinR;
  const rz = -sinY * cosR;

  plane.trailLeft = [];
  plane.trailRight = [];
  for (let i = 20; i >= 0; i--) {
    const back = i * 2.1;
    const drop = i * 0.14;
    const bx = plane.x - sinY * back;
    const by = plane.y - Math.sin(plane.pitch) * back - drop;
    const bz = plane.z - cosY * back;
    plane.trailLeft.push({ x: bx - rx * half, y: by - ry * half, z: bz - rz * half });
    plane.trailRight.push({ x: bx + rx * half, y: by + ry * half, z: bz + rz * half });
  }
}

/**
 * Applies a frozen, completely deterministic world/plane/mission state for the given shot name.
 */
export function buildShotScene(shotName, city) {
  if (shotName === 'cover') {
    const route = getRouteById('old-town-1');
    const fold = getFoldById('origami-dart');
    const weather = getWeatherById('calm-dawn');
    const thermals = buildActiveThermals(city, route);
    const plane = createAircraftState(route, fold);
    const mission = createMissionState(route);

    // Positioned just south of the rooftop runway looking right over it toward Ring 1 & river!
    plane.x = -12;
    plane.y = 66;
    plane.z = -56;
    plane.yaw = 0.17;
    plane.pitch = -0.04;
    plane.roll = 0.21;
    plane.speed = 31.4; // ~113 km/h
    plane.vsi = 2.4;
    plane.trim = 0.25;
    plane.freshness = 92;
    plane.soup = 96;
    plane.thermalIntensity = 0.72;
    plane.thermalLift = 5.4;
    plane.thermalKind = 'ramen';
    plane.windX = 2.2;
    plane.windZ = 1.1;
    plane.windSpeed = 2.5;
    plane.bentoSteamPhase = 1.8;
    populateDeterministicTrails(plane, fold);

    mission.nextRingIndex = 0;
    mission.ringsCleared = 0;
    mission.elapsed = 14.2;
    mission.ringScore = 1500;
    mission.bannerTimer = 0;

    // Position the iconic pigeon flock mid-scatter off the left wing
    for (let i = Math.max(0, city.pigeons.length - 8); i < city.pigeons.length; i++) {
      const idx = i - (city.pigeons.length - 8);
      const p = city.pigeons[i];
      p.scattered = true;
      p.x = -38 - idx * 3.5;
      p.y = 64 + (idx % 3) * 3.2;
      p.z = 26 + idx * 5.2;
      p.flapPhase = idx * 1.1;
    }

    return {
      mode: 'playing',
      shotName,
      route,
      fold,
      weather,
      thermals,
      plane,
      mission,
      timeSec: 18.4,
      cameraMode: 'chase',
    };
  }

  if (shotName === 'course') {
    const route = getRouteById('river-market-1');
    const fold = getFoldById('crane-glider');
    const weather = getWeatherById('morning-breeze');
    const thermals = buildActiveThermals(city, route);
    const plane = createAircraftState(route, fold);
    const mission = createMissionState(route);

    // Mid-course over the sparkling river aiming straight at Ring 2 ("Fish Market Arch") over the stone bridge!
    plane.x = 298;
    plane.y = 58;
    plane.z = 12;
    plane.yaw = 0.34;
    plane.pitch = -0.08;
    plane.roll = -0.24;
    plane.speed = 29.2; // ~105 km/h
    plane.vsi = 3.6;
    plane.trim = 0.1;
    plane.freshness = 81;
    plane.soup = 89;
    plane.thermalIntensity = 0.84;
    plane.thermalLift = 6.8;
    plane.thermalKind = 'bathhouse';
    plane.windX = 4.6;
    plane.windZ = 1.6;
    plane.windSpeed = 4.9;
    plane.bentoSteamPhase = 2.9;
    populateDeterministicTrails(plane, fold);

    mission.nextRingIndex = 1;
    mission.ringsCleared = 1;
    mission.elapsed = 28.6;
    mission.ringScore = 1480;
    mission.thermalSeconds = 9.4;
    mission.bannerTimer = 0;

    return {
      mode: 'playing',
      shotName,
      route,
      fold,
      weather,
      thermals,
      plane,
      mission,
      timeSec: 25.0,
      cameraMode: 'chase',
    };
  }

  if (shotName === 'results') {
    const route = getRouteById('old-town-1');
    const fold = getFoldById('imperial-phoenix');
    const weather = getWeatherById('calm-dawn');
    const thermals = buildActiveThermals(city, route);
    const plane = createAircraftState(route, fold);
    const mission = createMissionState(route);

    // Scenic gliding victory view over Old Town approaching the sunlit rooftop runway
    plane.x = -18;
    plane.y = 62;
    plane.z = -188;
    plane.yaw = 0.11;
    plane.pitch = -0.06;
    plane.roll = 0.12;
    plane.speed = 27.5;
    plane.vsi = -1.2;
    plane.freshness = 84;
    plane.soup = 94;
    plane.smoothLanding = true;
    plane.thermalIntensity = 0.25;
    plane.windX = 1.8;
    plane.windZ = 0.9;
    plane.windSpeed = 2.0;
    populateDeterministicTrails(plane, fold);

    mission.ringsCleared = route.rings.length;
    mission.nextRingIndex = route.rings.length;
    mission.awaitingRunwayLanding = true;
    mission.elapsed = 54.4;
    mission.ringScore = 2460;
    mission.thermalSeconds = 16;
    mission.completed = true;
    mission.breakdown = buildScoreBreakdown(mission, plane, true, fold);
    mission.breakdown.newlyUnlockedFeats = [
      { id: 's-rank-chef', name: 'Michelin Origami' },
      { id: 'silk-runway', name: 'Feather Touchdown' },
    ];

    return {
      mode: 'results',
      shotName,
      route,
      fold,
      weather,
      thermals,
      plane,
      mission,
      timeSec: 54.4,
      cameraMode: 'chase',
    };
  }

  // Default: 'menu'
  const route = getRouteById('old-town-1');
  const fold = getFoldById('origami-dart');
  const weather = getWeatherById('calm-dawn');
  const thermals = buildActiveThermals(city, route);
  const plane = createAircraftState(route, fold);
  const mission = createMissionState(route);

  plane.x = -24;
  plane.y = 74;
  plane.z = -68;
  plane.yaw = 0.22;
  plane.pitch = -0.05;
  plane.roll = 0.16;
  plane.speed = 29.8;
  plane.vsi = 1.6;
  plane.freshness = 95;
  plane.soup = 98;
  plane.thermalIntensity = 0.55;
  plane.windX = 2.0;
  plane.windZ = 1.0;
  plane.windSpeed = 2.2;
  populateDeterministicTrails(plane, fold);

  return {
    mode: 'menu',
    shotName: 'menu',
    route,
    fold,
    weather,
    thermals,
    plane,
    mission,
    timeSec: 12.0,
    cameraMode: 'chase',
  };
}
