/**
 * Bento Thermals — Entry point, state machine, animation loop,
 * and deterministic URL ?shot= scene bootstrap.
 */

import { getFoldById } from './data/folds.js';
import { DELIVERY_ROUTES, getRouteById } from './data/routes.js';
import { getWeatherById } from './data/weather.js';
import { generateCityWorld } from './world/city-gen.js';
import { buildActiveThermals, updatePigeons } from './world/thermals.js';
import { createAircraftState, stepFlightPhysics } from './sim/flight-physics.js';
import {
  createMissionState,
  evaluateDeliveryFeats,
  loadProgress,
  saveProgress,
  updateMissionState,
} from './sim/mission-state.js';
import { buildShotScene, getShotParam } from './sim/shot-presets.js';
import { renderFrame } from './render/renderer.js';
import { createInputController } from './input/controls.js';
import { createSoundEngine } from './audio/sound-engine.js';
import { createOverlayManager } from './ui/overlays.js';

function bootGame() {
  const canvas = document.getElementById('flight-canvas');
  const overlayRoot = document.getElementById('overlay-root');
  if (!canvas || !overlayRoot) return;
  const ctx = canvas.getContext('2d');

  const city = generateCityWorld(20261219);
  const progress = loadProgress();
  const sound = createSoundEngine();
  const shotName = getShotParam();

  // Initialize state either from a frozen ?shot= scene or saved menu defaults
  let state;
  if (shotName) {
    const preset = buildShotScene(shotName, city);
    state = {
      ...preset,
      city,
      progress,
      helpOpen: false,
      muted: false,
      frozenShot: true,
    };
  } else {
    const route = getRouteById(progress.selectedRouteId);
    const fold = getFoldById(progress.selectedFoldId);
    const weather = getWeatherById(progress.selectedWeatherId || route.weatherId);
    const thermals = buildActiveThermals(city, route);
    const plane = createAircraftState(route, fold);
    const mission = createMissionState(route);

    state = {
      mode: 'menu',
      shotName: null,
      route,
      fold,
      weather,
      city,
      thermals,
      plane,
      mission,
      progress,
      timeSec: 0,
      cameraMode: 'chase',
      helpOpen: false,
      muted: false,
      frozenShot: false,
    };
  }

  let cssWidth = window.innerWidth;
  let cssHeight = window.innerHeight;

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssWidth = Math.max(320, window.innerWidth);
    cssHeight = Math.max(240, window.innerHeight);
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (state.frozenShot) {
      renderFrame(ctx, cssWidth, cssHeight, state);
    }
  }

  const overlays = createOverlayManager(overlayRoot, {
    onSelectRoute(routeId) {
      const route = getRouteById(routeId);
      state.route = route;
      state.weather = getWeatherById(route.weatherId);
      state.thermals = buildActiveThermals(city, route);
      state.progress.selectedRouteId = route.id;
      state.progress.selectedWeatherId = state.weather.id;
      saveProgress(state.progress);
      syncUI();
    },
    onSelectFold(foldId) {
      state.fold = getFoldById(foldId);
      state.progress.selectedFoldId = state.fold.id;
      saveProgress(state.progress);
      syncUI();
    },
    onSelectWeather(weatherId) {
      state.weather = getWeatherById(weatherId);
      state.progress.selectedWeatherId = state.weather.id;
      saveProgress(state.progress);
      syncUI();
    },
    onLaunch(routeId, foldId, weatherId) {
      sound.unlock();
      startRoute(routeId, foldId, weatherId);
    },
    onRestart() {
      sound.unlock();
      startRoute(state.route.id, state.fold.id, state.weather.id);
    },
    onNextRoute() {
      sound.unlock();
      const idx = DELIVERY_ROUTES.findIndex((r) => r.id === state.route.id);
      const next = DELIVERY_ROUTES[(idx + 1) % DELIVERY_ROUTES.length];
      startRoute(next.id, state.fold.id, next.weatherId);
    },
    onGoMenu() {
      state.mode = 'menu';
      state.helpOpen = false;
      state.frozenShot = false;
      sound.updateContinuous(state.plane, false);
      syncUI();
    },
    onTogglePause() {
      if (state.mode === 'playing') {
        state.mode = 'paused';
        sound.updateContinuous(state.plane, false);
        syncUI();
      } else if (state.mode === 'paused') {
        state.mode = 'playing';
        syncUI();
      }
    },
    onToggleHelp() {
      state.helpOpen = !state.helpOpen;
      syncUI();
    },
    onToggleMute() {
      state.muted = sound.toggleMute();
      syncUI();
    },
  });

  function syncUI() {
    overlays.render(state);
  }

  function startRoute(routeId, foldId, weatherId) {
    state.frozenShot = false;
    state.shotName = null;
    state.route = getRouteById(routeId);
    state.fold = getFoldById(foldId);
    state.weather = getWeatherById(weatherId || state.route.weatherId);
    state.thermals = buildActiveThermals(city, state.route);
    state.plane = createAircraftState(state.route, state.fold);
    state.mission = createMissionState(state.route);
    state.mode = 'playing';
    state.helpOpen = false;
    state.progress.selectedRouteId = state.route.id;
    state.progress.selectedFoldId = state.fold.id;
    state.progress.selectedWeatherId = state.weather.id;
    saveProgress(state.progress);
    syncUI();
  }

  const input = createInputController(canvas, {
    onUserGesture: () => sound.unlock(),
    onToggleCamera: () => {
      if (state.mode === 'playing') {
        state.cameraMode = state.cameraMode === 'chase' ? 'cockpit' : 'chase';
      }
    },
    onTogglePause: () => {
      if (state.helpOpen) {
        state.helpOpen = false;
        syncUI();
        return;
      }
      if (state.mode === 'playing') {
        state.mode = 'paused';
        sound.updateContinuous(state.plane, false);
        syncUI();
      } else if (state.mode === 'paused') {
        state.mode = 'playing';
        syncUI();
      }
    },
    onToggleHelp: () => {
      state.helpOpen = !state.helpOpen;
      syncUI();
    },
    onRestart: () => {
      if (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'results') {
        sound.unlock();
        startRoute(state.route.id, state.fold.id, state.weather.id);
      }
    },
    onToggleMute: () => {
      state.muted = sound.toggleMute();
      if (state.mode === 'paused' || state.helpOpen) syncUI();
    },
  });

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  syncUI();

  // In deterministic ?shot= mode, render once cleanly and remain completely frozen
  if (state.frozenShot) {
    renderFrame(ctx, cssWidth, cssHeight, state);
    window.__BENTO_THERMALS_READY__ = true;
    return;
  }

  let lastTs = performance.now();

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;

    if (state.mode === 'playing' && !state.helpOpen) {
      state.timeSec += dt;
      const ctrl = input.getControlVector();
      const events = stepFlightPhysics(
        state.plane,
        ctrl,
        state.fold,
        state.weather,
        state.thermals,
        state.city,
        state.timeSec,
        dt,
      );

      if (updatePigeons(state.city.pigeons, state.plane, dt)) {
        state.mission.pigeonsScattered += 1;
        sound.playPigeonScatter();
      }

      if (events.hazardHit) sound.playHazardBump();

      const mRes = updateMissionState(state.mission, state.plane, events, dt, state.fold);
      if (mRes.ringCaptured) {
        sound.playRingChime(state.mission.ringsCleared - 1);
      }

      if (mRes.missionCompleted || mRes.missionFailed) {
        if (mRes.missionCompleted) {
          sound.playVictoryFanfare();
          if (!state.progress.completedRoutes.includes(state.route.id)) {
            state.progress.completedRoutes.push(state.route.id);
          }
          evaluateDeliveryFeats(state.mission, state.plane, state.fold, state.weather, state.progress);
          const score = state.mission.breakdown.total;
          const prevBest = state.progress.bestScores[state.route.id] || 0;
          if (score > prevBest) state.progress.bestScores[state.route.id] = score;
          saveProgress(state.progress);
        } else {
          sound.playHazardBump();
        }
        state.mode = 'results';
        sound.updateContinuous(state.plane, false);
        syncUI();
      } else {
        sound.updateContinuous(state.plane, true);
      }
    } else if (state.mode === 'menu') {
      // Gentle scenic morning orbit behind the menu overlay
      state.timeSec += dt;
      const orbit = state.timeSec * 0.14;
      state.plane.x = -20 + Math.sin(orbit) * 145;
      state.plane.z = 85 + Math.cos(orbit) * 175;
      state.plane.y = 78 + Math.sin(orbit * 2) * 8;
      state.plane.yaw = Math.atan2(Math.cos(orbit) * 145, -Math.sin(orbit) * 175);
      state.plane.roll = 0.18;
      state.plane.pitch = -0.04;
      state.plane.bentoSteamPhase += dt * 3.2;
      sound.updateContinuous(state.plane, false);
    }

    renderFrame(ctx, cssWidth, cssHeight, state);
    requestAnimationFrame(tick);
  }

  window.__BENTO_THERMALS_READY__ = true;
  requestAnimationFrame(tick);
}

bootGame();
