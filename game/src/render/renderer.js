/**
 * Master Canvas 2D 3D-projected scene compositor for Bento Thermals.
 * Builds chase/cockpit camera and renders sky, terrain, city, thermals,
 * hazards, rings, paper plane, wooden dashboard tray, and flight HUD.
 */

import { createCamera } from '../math3d.js';
import { getWindAtTime } from '../world/thermals.js';
import { getActiveTarget } from '../sim/mission-state.js';
import { renderSky } from './sky-renderer.js';
import {
  renderCityStructures,
  renderRooftopRunway,
  renderTerrainMesh,
} from './terrain-renderer.js';
import {
  renderCityLifeAndHazards,
  renderDeliveryRings,
  renderSteamThermals,
} from './world-objects-renderer.js';
import { renderPaperPlane } from './aircraft-renderer.js';
import { renderDashboard } from './dashboard-renderer.js';
import { renderHud } from './hud-renderer.js';

export function buildFlightCamera(plane, cameraMode, width, height) {
  const sinY = Math.sin(plane.yaw);
  const cosY = Math.cos(plane.yaw);

  if (cameraMode === 'cockpit') {
    const camPos = {
      x: plane.x + sinY * 1.6,
      y: plane.y + 1.5,
      z: plane.z + cosY * 1.6,
    };
    return createCamera(camPos, plane.yaw, plane.pitch - 0.04, plane.roll * 0.65, width, height, 0.8);
  }

  // Chase view: elevated slightly behind the paper plane for sweeping rooftop panorama
  const distBack = 19.5;
  const heightAbove = 6.2;
  const camPos = {
    x: plane.x - sinY * distBack,
    y: plane.y + heightAbove - Math.sin(plane.pitch) * 4.5,
    z: plane.z - cosY * distBack,
  };
  const camPitch = plane.pitch - 0.135;
  const camRoll = plane.roll * 0.24;

  const cam = createCamera(camPos, plane.yaw, camPitch, camRoll, width, height, 0.78);
  cam.cy = height * 0.43;
  return cam;
}

export function renderFrame(ctx, width, height, state) {
  const { plane, fold, weather, city, thermals, mission, timeSec, cameraMode, mode, shotName } = state;
  const wind = getWindAtTime(weather, timeSec);
  const target = getActiveTarget(mission);
  const cam = buildFlightCamera(plane, cameraMode, width, height);

  // 1. Golden morning sky, sun bloom, drifting clouds, distant mountain ridge
  renderSky(ctx, cam, weather, timeSec);

  // 2. Real 3D shaded heightfield terrain mesh & sunlit winding river
  renderTerrainMesh(ctx, cam, weather, timeSec);

  // 3. Home Bento Kitchen Rooftop Runway Strip
  renderRooftopRunway(ctx, cam, weather, timeSec);

  // 4. Indigo rooftop buildings, arched bridges, and water towers
  renderCityStructures(ctx, cam, city, weather);

  // 5. Wind-leaned translucent steam thermal columns & rising lift-forecast particles
  renderSteamThermals(ctx, cam, thermals, wind, weather, timeSec);

  // 6. Wind flags, rooftop laundry lines, morning kites, and scattering pigeons
  renderCityLifeAndHazards(ctx, cam, city, wind, timeSec);

  // 7. 3D glowing vermilion delivery hoops along the route
  renderDeliveryRings(ctx, cam, mission, timeSec);

  // 8. Detailed 3D folded cream paper plane + steaming bento box cargo
  renderPaperPlane(ctx, cam, plane, fold, cameraMode, timeSec);

  // 9. Wooden delivery tray dashboard & big flight HUD (shown in gameplay, cover, course, results)
  if (mode !== 'menu') {
    renderDashboard(ctx, width, height, plane, mission, target, timeSec);
    renderHud(ctx, cam, {
      plane,
      mission,
      fold,
      weather,
      wind,
      thermals,
      target,
      shotName,
      timeSec,
    });
  }
}
