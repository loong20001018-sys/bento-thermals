/**
 * Renders interactive & living 3D world objects:
 * - Translucent wind-leaned steam thermal columns with rising swirling particles
 * - 3D glowing vermilion delivery hoops with hanging paper lanterns & tassels
 * - Strung rooftop laundry lines, tethered morning kites, wind flags, and scattering pigeons
 */

import { PALETTE } from '../constants.js';
import { clamp, projectPoint } from '../math3d.js';
import { getThermalCenterAtY, getThermalTier } from '../world/thermals.js';

/**
 * Renders translucent wind-leaned steam thermal columns with strength-coded
 * color/height preview, rising updraft arrows, and lift forecast tags.
 */
export function renderSteamThermals(ctx, cam, thermals, wind, weather, timeSec) {
  const visible = [];
  const thermalMult = weather?.thermalMult || 1.0;

  for (let i = 0; i < thermals.length; i++) {
    const t = thermals[i];
    const midY = t.baseY + t.height * 0.4;
    const midC = getThermalCenterAtY(t, midY, wind);
    const p = projectPoint(cam, { x: midC.x, y: midY, z: midC.z });
    if (!p || p.z > 900 || p.x < -220 || p.x > cam.width + 220) continue;
    visible.push({ t, depth: p.z });
  }

  visible.sort((a, b) => b.depth - a.depth);

  for (let i = 0; i < visible.length; i++) {
    drawSingleThermal(ctx, cam, visible[i].t, visible[i].depth, wind, thermalMult, timeSec);
  }
}

function drawSingleThermal(ctx, cam, t, depth, wind, thermalMult, timeSec) {
  const effStrength = t.strength * thermalMult;
  const tier = getThermalTier(effStrength);
  const [cr, cg, cb] = tier.coreRgba;
  const slices = 7;
  const points = [];

  for (let s = 0; s <= slices; s++) {
    const frac = s / slices;
    const y = t.baseY + frac * t.height;
    const c = getThermalCenterAtY(t, y, wind);
    const p = projectPoint(cam, { x: c.x, y, z: c.z });
    if (!p) continue;
    const radWorld = t.radius * (0.46 + frac * 0.44);
    const radPx = clamp(p.scale * radWorld, 6, 154);
    points.push({ p, radPx, frac, y, c });
  }

  if (points.length < 2) return;

  // 1. Translucent billowing steam column ribbon tinted by lift strength tier
  ctx.save();
  const baseAlpha = tier.tier === 'booming' ? 0.28 : tier.tier === 'strong' ? 0.23 : 0.17;
  for (let s = 0; s < points.length - 1; s++) {
    const a = points[s];
    const b = points[s + 1];
    const alpha = (1 - Math.abs(a.frac - 0.45) * 1.12) * (t.isRouteThermal ? baseAlpha + 0.04 : baseAlpha);
    if (alpha <= 0.02) continue;

    ctx.fillStyle = `rgba(${cr}, ${cg}, ${cb}, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(a.p.x - a.radPx * 0.72, a.p.y);
    ctx.lineTo(b.p.x - b.radPx * 0.72, b.p.y);
    ctx.lineTo(b.p.x + b.radPx * 0.72, b.p.y);
    ctx.lineTo(a.p.x + a.radPx * 0.72, a.p.y);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Rising translucent steam puffs & swirling updraft rings
  const puffCount = tier.tier === 'booming' ? 11 : 9;
  for (let k = 0; k < puffCount; k++) {
    const cycle = (timeSec * (0.24 + effStrength * 0.008) + k / puffCount) % 1;
    const y = t.baseY + cycle * t.height;
    const c = getThermalCenterAtY(t, y, wind);
    const swirlAng = cycle * Math.PI * 4.5 + k * 1.7;
    const swirlR = t.radius * (0.18 + cycle * 0.28);
    const px = c.x + Math.cos(swirlAng) * swirlR;
    const pz = c.z + Math.sin(swirlAng) * swirlR;
    const proj = projectPoint(cam, { x: px, y, z: pz });
    if (!proj) continue;

    const fade = Math.sin(cycle * Math.PI);
    const puffR = clamp(proj.scale * (5.5 + cycle * 9.5), 3, 62);
    const grad = ctx.createRadialGradient(proj.x, proj.y, puffR * 0.1, proj.x, proj.y, puffR);
    grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(0.52 * fade).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(255, 246, 232, ${(0.24 * fade).toFixed(3)})`);
    grad.addColorStop(1, 'rgba(255, 246, 232, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, puffR, 0, Math.PI * 2);
    ctx.fill();
  }

  // 3. Upward chevron lift arrows inside the column (count & color indicate lift strength)
  const arrowCount = tier.tier === 'booming' ? 4 : tier.tier === 'strong' ? 3 : 2;
  ctx.strokeStyle = tier.arrowColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let a = 0; a < arrowCount; a++) {
    const cycle = (timeSec * (0.34 + effStrength * 0.012) + a / arrowCount) % 1;
    const y = t.baseY + (0.14 + cycle * 0.72) * t.height;
    const c = getThermalCenterAtY(t, y, wind);
    const ap = projectPoint(cam, { x: c.x, y, z: c.z });
    if (!ap) continue;
    const fade = Math.sin(cycle * Math.PI);
    const sz = clamp(ap.scale * (tier.tier === 'booming' ? 8.2 : 6.4), 4, 24);
    ctx.globalAlpha = clamp(fade * 0.85, 0, 0.85);
    ctx.lineWidth = clamp(ap.scale * 0.9, 1.5, 3.6);
    ctx.beginPath();
    ctx.moveTo(ap.x - sz, ap.y + sz * 0.55);
    ctx.lineTo(ap.x, ap.y - sz * 0.45);
    ctx.lineTo(ap.x + sz, ap.y + sz * 0.55);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // 4. Compact thermal strength forecast badge on nearby/route columns for route planning
  if (depth < 500 && (t.isRouteThermal || tier.tier !== 'light')) {
    const topY = t.baseY + t.height * 0.76;
    const tc = getThermalCenterAtY(t, topY, wind);
    const tp = projectPoint(cam, { x: tc.x, y: topY, z: tc.z });
    if (tp && tp.x > 64 && tp.x < cam.width - 64 && tp.y > 106 && tp.y < cam.height - 175) {
      const tag = `▲ +${Math.round(effStrength)} m/s`;
      ctx.font = '800 11px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(tag).width + 14;
      ctx.fillStyle = tier.badgeBg;
      ctx.strokeStyle = tier.badgeBorder;
      ctx.lineWidth = 1.2;
      roundRectPath(ctx, tp.x - tw * 0.5, tp.y - 10, tw, 19, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = tier.badgeInk;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, tp.x, tp.y);
    }
  }

  ctx.restore();
}

/**
 * Renders 3D glowing vermilion delivery hoops along the active route.
 */
export function renderDeliveryRings(ctx, cam, mission, timeSec) {
  const rings = mission.route.rings;
  const visible = [];

  for (let i = mission.nextRingIndex; i < rings.length; i++) {
    const r = rings[i];
    const p = projectPoint(cam, r);
    if (!p || p.z > 1250 || p.x < -280 || p.x > cam.width + 280) continue;

    // Orient ring tangent toward the previous point (or launch)
    const prev = i === 0 ? mission.route.launch : rings[i - 1];
    const yaw = Math.atan2(r.x - prev.x, r.z - prev.z);
    visible.push({
      ring: r,
      index: i,
      isNext: i === mission.nextRingIndex && !mission.awaitingRunwayLanding,
      depth: p.z,
      yaw,
    });
  }

  visible.sort((a, b) => b.depth - a.depth);

  for (let i = 0; i < visible.length; i++) {
    drawDeliveryRing(ctx, cam, visible[i], timeSec);
  }
}

function drawDeliveryRing(ctx, cam, item, timeSec) {
  const { ring, isNext, yaw, index } = item;
  const radius = isNext ? 19.5 : 15.5;
  const segments = 28;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const pts = [];
  for (let s = 0; s < segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    const ca = Math.cos(a) * radius;
    const sa = Math.sin(a) * radius;
    const wp = {
      x: ring.x + rightX * ca,
      y: ring.y + sa,
      z: ring.z + rightZ * ca,
    };
    const pp = projectPoint(cam, wp);
    if (!pp) return;
    pts.push(pp);
  }

  const centerP = projectPoint(cam, ring);
  if (!centerP) return;
  const pulse = 0.88 + 0.12 * Math.sin(timeSec * 5.2 + index);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Outer warm vermilion-gold glow aura
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();

  const baseThick = clamp(centerP.scale * (isNext ? 2.8 : 1.7), 2.5, 16);
  ctx.strokeStyle = isNext
    ? `rgba(255, 128, 72, ${(0.34 * pulse).toFixed(3)})`
    : 'rgba(232, 86, 52, 0.18)';
  ctx.lineWidth = baseThick * 2.4;
  ctx.stroke();

  // Main vermilion lacquer ring hoop
  ctx.strokeStyle = isNext ? PALETTE.vermilion : 'rgba(232, 69, 44, 0.62)';
  ctx.lineWidth = baseThick;
  ctx.stroke();

  // Bright golden inner highlight
  ctx.strokeStyle = isNext ? '#ffe194' : 'rgba(255, 214, 138, 0.55)';
  ctx.lineWidth = Math.max(1.2, baseThick * 0.34);
  ctx.stroke();

  // Hanging paper lanterns & tassels at top and sides of the active delivery hoop
  if (isNext) {
    const lanternAngles = [Math.PI * 0.5, 0, Math.PI, Math.PI * 1.5];
    for (let k = 0; k < lanternAngles.length; k++) {
      const a = lanternAngles[k];
      const lp = projectPoint(cam, {
        x: ring.x + rightX * Math.cos(a) * (radius + 2.2),
        y: ring.y + Math.sin(a) * (radius + 2.2),
        z: ring.z + rightZ * Math.cos(a) * (radius + 2.2),
      });
      if (!lp) continue;
      const lr = clamp(lp.scale * 2.2, 3, 12);
      ctx.fillStyle = 'rgba(255, 206, 98, 0.38)';
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, lr * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = k === 0 ? '#ffd76b' : '#ff6944';
      ctx.beginPath();
      ctx.ellipse(lp.x, lp.y, lr * 0.78, lr, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp diamond target brackets & distance tag above next ring
    const topP = projectPoint(cam, { x: ring.x, y: ring.y + radius + 9, z: ring.z });
    if (topP && topP.y > 46 && topP.y < cam.height - 150) {
      const distM = Math.round(item.depth);
      const label = `RING ${index + 1} • ${distM}m`;
      ctx.font = '700 13px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(28, 16, 14, 0.78)';
      ctx.strokeStyle = 'rgba(255, 198, 108, 0.85)';
      ctx.lineWidth = 1.4;
      roundRectPath(ctx, topP.x - tw * 0.5 - 10, topP.y - 13, tw + 20, 22, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffe59c';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, topP.x, topP.y - 2);
    }
  }

  ctx.restore();
}

/**
 * Renders hazards & atmospheric city life: laundry lines, kites, wind flags, and pigeons.
 */
export function renderCityLifeAndHazards(ctx, cam, city, wind, timeSec) {
  // 1. Rooftop Wind Flags (visualizing live wind direction & gust speed)
  const windLen = clamp(4.5 + wind.speed * 1.15, 5, 13);
  const wxDir = Math.sin(wind.angle);
  const wzDir = Math.cos(wind.angle);

  for (let i = 0; i < city.windFlags.length; i++) {
    const f = city.windFlags[i];
    const pBase = projectPoint(cam, { x: f.x, y: f.y, z: f.z });
    if (!pBase || pBase.z > 520 || pBase.x < -60 || pBase.x > cam.width + 60) continue;

    const topY = f.y + f.poleHeight;
    const pTop = projectPoint(cam, { x: f.x, y: topY, z: f.z });
    const flutter = Math.sin(timeSec * (5 + wind.speed * 0.9) + f.phase) * 1.4;
    const pTip = projectPoint(cam, {
      x: f.x + wxDir * windLen + wzDir * flutter,
      y: topY - 1.2 + Math.cos(timeSec * 6 + f.phase) * 0.6,
      z: f.z + wzDir * windLen - wxDir * flutter,
    });
    const pMid = projectPoint(cam, { x: f.x, y: topY - 2.6, z: f.z });
    if (!pTop || !pTip || !pMid) continue;

    ctx.strokeStyle = '#473225';
    ctx.lineWidth = clamp(pTop.scale * 0.5, 1.2, 2.8);
    ctx.beginPath();
    ctx.moveTo(pBase.x, pBase.y);
    ctx.lineTo(pTop.x, pTop.y);
    ctx.stroke();

    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.moveTo(pTop.x, pTop.y);
    ctx.lineTo(pTip.x, pTip.y);
    ctx.lineTo(pMid.x, pMid.y);
    ctx.closePath();
    ctx.fill();
  }

  // 2. Strung Rooftop Laundry Lines (hazards)
  for (let i = 0; i < city.laundryLines.length; i++) {
    const l = city.laundryLines[i];
    const pm = projectPoint(cam, { x: l.midX, y: l.midY, z: l.midZ });
    if (!pm || pm.z > 420 || pm.x < -120 || pm.x > cam.width + 120) continue;
    const pa = projectPoint(cam, { x: l.ax, y: l.ay, z: l.az });
    const pb = projectPoint(cam, { x: l.bx, y: l.by, z: l.bz });
    if (!pa || !pb) continue;

    ctx.strokeStyle = 'rgba(62, 48, 42, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.quadraticCurveTo(pm.x, pm.y + 4, pb.x, pb.y);
    ctx.stroke();

    // Hanging laundry pieces fluttering in the breeze
    for (let k = 0; k < 5; k++) {
      const t = (k + 1) / 6;
      const sx = (1 - t) * (1 - t) * pa.x + 2 * (1 - t) * t * pm.x + t * t * pb.x;
      const sy = (1 - t) * (1 - t) * pa.y + 2 * (1 - t) * t * (pm.y + 4) + t * t * pb.y;
      const sway = Math.sin(timeSec * 5.2 + i + k * 1.3) * 2.6;
      const sz = clamp(pm.scale * 2.1, 3, 12);
      ctx.fillStyle = l.colors[k % l.colors.length];
      ctx.beginPath();
      ctx.moveTo(sx - sz * 0.45, sy);
      ctx.lineTo(sx + sz * 0.45, sy);
      ctx.lineTo(sx + sz * 0.55 + sway, sy + sz * 1.2);
      ctx.lineTo(sx - sz * 0.35 + sway, sy + sz * 1.15);
      ctx.closePath();
      ctx.fill();
    }
  }

  // 3. Morning Kites (hazards)
  for (let i = 0; i < city.kites.length; i++) {
    const k = city.kites[i];
    const kx = k.x + Math.sin(timeSec * 1.3 + k.phase) * k.swayAmp;
    const ky = k.y + Math.cos(timeSec * 1.7 + k.phase) * 2.5;
    const kp = projectPoint(cam, { x: kx, y: ky, z: k.z });
    if (!kp || kp.z > 540 || kp.x < -80 || kp.x > cam.width + 80) continue;

    const anchor = projectPoint(cam, { x: k.x - 8, y: k.anchorY, z: k.z - 8 });
    if (anchor) {
      ctx.strokeStyle = 'rgba(255, 245, 224, 0.35)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(anchor.x, anchor.y);
      ctx.lineTo(kp.x, kp.y);
      ctx.stroke();
    }

    const s = clamp(kp.scale * 4.4, 4, 24);
    ctx.save();
    ctx.translate(kp.x, kp.y);
    ctx.rotate(Math.sin(timeSec * 2.4 + k.phase) * 0.28);

    // Kite diamond
    ctx.fillStyle = k.primary;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.72, 0);
    ctx.lineTo(0, s * 1.15);
    ctx.lineTo(-s * 0.72, 0);
    ctx.closePath();
    ctx.fill();

    // Inner cross accent
    ctx.fillStyle = k.secondary;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.52);
    ctx.lineTo(s * 0.35, 0);
    ctx.lineTo(0, s * 0.52);
    ctx.lineTo(-s * 0.35, 0);
    ctx.closePath();
    ctx.fill();

    // Fluttering kite tail
    ctx.strokeStyle = k.secondary;
    ctx.lineWidth = Math.max(1.2, s * 0.14);
    ctx.beginPath();
    ctx.moveTo(0, s * 1.15);
    ctx.quadraticCurveTo(
      Math.sin(timeSec * 7 + k.phase) * s * 0.9,
      s * 2.1,
      Math.cos(timeSec * 6 + k.phase) * s * 0.7,
      s * 3.1,
    );
    ctx.stroke();
    ctx.restore();
  }

  // 4. Scattering Pigeons
  for (let i = 0; i < city.pigeons.length; i++) {
    const bird = city.pigeons[i];
    const bp = projectPoint(cam, bird);
    if (!bp || bp.z > 320 || bp.x < -40 || bp.x > cam.width + 40) continue;

    const wing = clamp(bp.scale * 1.9, 2.5, 12);
    const flap = Math.sin(bird.flapPhase) * wing * (bird.scattered ? 0.85 : 0.25);

    ctx.strokeStyle = bird.scattered ? '#f7f4ec' : '#535e70';
    ctx.lineWidth = clamp(bp.scale * 0.48, 1.3, 3.0);
    ctx.beginPath();
    ctx.moveTo(bp.x - wing, bp.y - flap);
    ctx.quadraticCurveTo(bp.x - wing * 0.35, bp.y - flap * 0.4 - 1.5, bp.x, bp.y);
    ctx.quadraticCurveTo(bp.x + wing * 0.35, bp.y - flap * 0.4 - 1.5, bp.x + wing, bp.y - flap);
    ctx.stroke();
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
