/**
 * Golden morning sky gradient, low glowing sun with rays, rolling morning clouds,
 * and distant mountain horizon silhouettes aligned to the 3D camera pitch & roll.
 */

import { WORLD } from '../constants.js';
import { clamp, normalize3, projectPoint } from '../math3d.js';

const CLOUDS = [
  { angle: -0.95, elev: 0.24, scale: 1.35, speed: 0.0022 },
  { angle: -0.45, elev: 0.19, scale: 1.05, speed: 0.0018 },
  { angle: 0.12, elev: 0.26, scale: 1.5, speed: 0.0015 },
  { angle: 0.68, elev: 0.21, scale: 1.15, speed: 0.0021 },
  { angle: 1.25, elev: 0.28, scale: 1.4, speed: 0.0016 },
  { angle: 2.1, elev: 0.22, scale: 1.25, speed: 0.0019 },
  { angle: 2.85, elev: 0.25, scale: 1.1, speed: 0.0023 },
  { angle: -2.25, elev: 0.2, scale: 1.3, speed: 0.0017 },
  { angle: -1.55, elev: 0.27, scale: 0.95, speed: 0.002 },
];

export function renderSky(ctx, cam, weather, timeSec) {
  const { width, height } = cam;

  // Compute screen horizon Y from camera pitch
  const horizonY = cam.cy + Math.tan(cam.pitch) * cam.focal;

  ctx.save();
  // Rotate sky subtly with camera roll around screen center
  ctx.translate(cam.cx, cam.cy);
  ctx.rotate(cam.roll);
  ctx.translate(-cam.cx, -cam.cy);

  // Oversized gradient rectangle to cover rotated corners
  const pad = Math.max(width, height) * 0.65;
  const gradTop = Math.min(-pad, horizonY - height * 0.72);
  const gradBot = Math.max(height + pad, horizonY + height * 0.45);
  const skyGrad = ctx.createLinearGradient(0, gradTop, 0, horizonY + height * 0.14);
  skyGrad.addColorStop(0.0, weather.skyTop);
  skyGrad.addColorStop(0.54, weather.skyMid);
  skyGrad.addColorStop(0.84, weather.skyHorizon);
  skyGrad.addColorStop(1.0, '#ffe3a8');

  ctx.fillStyle = skyGrad;
  ctx.fillRect(-pad, -pad, width + pad * 2, gradBot + pad * 2);

  // Lower ground-haze backdrop beneath horizon (prevents gaps under distant terrain)
  const groundGrad = ctx.createLinearGradient(0, horizonY - 10, 0, height + pad);
  groundGrad.addColorStop(0, '#f2bb78');
  groundGrad.addColorStop(0.28, '#95806c');
  groundGrad.addColorStop(1, '#3b4a56');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(-pad, horizonY - 4, width + pad * 2, height + pad * 2);

  // Distant golden-mist mountain range silhouette right along the horizon
  drawHorizonMountains(ctx, cam, horizonY, width, pad);

  ctx.restore();

  // Project the morning sun in true 3D skybox direction
  const sunDir = normalize3({
    x: WORLD.sunDirection.x,
    y: weather.sunElevation || WORLD.sunDirection.y,
    z: WORLD.sunDirection.z,
  });
  const sunWorld = {
    x: cam.pos.x + sunDir.x * 5000,
    y: cam.pos.y + sunDir.y * 5000,
    z: cam.pos.z + sunDir.z * 5000,
  };
  const sunProj = projectPoint(cam, sunWorld);
  if (sunProj && sunProj.x > -240 && sunProj.x < width + 240 && sunProj.y > -240 && sunProj.y < height + 240) {
    // Wide warm golden morning bloom
    const outerHalo = ctx.createRadialGradient(
      sunProj.x, sunProj.y, 12,
      sunProj.x, sunProj.y, 260,
    );
    outerHalo.addColorStop(0.0, 'rgba(255, 250, 224, 0.95)');
    outerHalo.addColorStop(0.16, 'rgba(255, 222, 140, 0.65)');
    outerHalo.addColorStop(0.48, 'rgba(252, 178, 92, 0.24)');
    outerHalo.addColorStop(1.0, 'rgba(252, 178, 92, 0.0)');
    ctx.fillStyle = outerHalo;
    ctx.beginPath();
    ctx.arc(sunProj.x, sunProj.y, 260, 0, Math.PI * 2);
    ctx.fill();

    // Crisp luminous sun core
    ctx.fillStyle = '#fff9e6';
    ctx.beginPath();
    ctx.arc(sunProj.x, sunProj.y, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  // Soft sunlit morning clouds floating at skybox distance
  for (let i = 0; i < CLOUDS.length; i++) {
    const c = CLOUDS[i];
    const ang = c.angle + timeSec * c.speed;
    const dist = 3600;
    const cloudPos = {
      x: cam.pos.x + Math.sin(ang) * Math.cos(c.elev) * dist,
      y: cam.pos.y + Math.sin(c.elev) * dist,
      z: cam.pos.z + Math.cos(ang) * Math.cos(c.elev) * dist,
    };
    const p = projectPoint(cam, cloudPos);
    if (!p || p.x < -260 || p.x > width + 260 || p.y < -120 || p.y > height * 0.72) continue;

    const r = 68 * c.scale;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(cam.roll);

    // Warm undersides + creamy sunlit puffs
    ctx.fillStyle = 'rgba(244, 176, 118, 0.34)';
    ctx.beginPath();
    ctx.ellipse(0, r * 0.18, r * 1.45, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 245, 226, 0.76)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.65, 0, r * 0.68, r * 0.34, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -r * 0.14, r * 0.85, r * 0.44, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.68, 0.04 * r, r * 0.62, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawHorizonMountains(ctx, cam, horizonY, width, pad) {
  const yawOffset = cam.yaw * 260;

  // Back ridge (pale golden lavender)
  ctx.fillStyle = 'rgba(138, 112, 114, 0.45)';
  ctx.beginPath();
  ctx.moveTo(-pad, horizonY + 8);
  for (let sx = -pad; sx <= width + pad; sx += 36) {
    const a = (sx + yawOffset) * 0.0042;
    const h =
      Math.max(0, Math.sin(a) * 34 + Math.sin(a * 2.3 + 1.1) * 18 + Math.cos(a * 4.1) * 8) + 12;
    ctx.lineTo(sx, horizonY - h);
  }
  ctx.lineTo(width + pad, horizonY + 24);
  ctx.closePath();
  ctx.fill();

  // Nearer ridge (warm indigo-amber haze)
  ctx.fillStyle = 'rgba(98, 92, 108, 0.52)';
  ctx.beginPath();
  ctx.moveTo(-pad, horizonY + 12);
  for (let sx = -pad; sx <= width + pad; sx += 28) {
    const a = (sx + yawOffset * 1.12) * 0.0064 + 1.8;
    const h =
      clamp(Math.sin(a) * 20 + Math.cos(a * 2.7) * 12 + Math.sin(a * 5.2) * 5, 2, 42);
    ctx.lineTo(sx, horizonY - h + 4);
  }
  ctx.lineTo(width + pad, horizonY + 28);
  ctx.closePath();
  ctx.fill();
}
