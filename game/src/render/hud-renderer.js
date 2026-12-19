/**
 * High-contrast thumbnail-legible flight HUD:
 * - Large ALT / SPD / HDG primary flight readouts
 * - FRESHNESS & SOUP bar gauges
 * - Next-ring directional arrow, route score/timer, and top-right tactical minimap
 * - Tasteful BENTO THERMALS banner in cover screenshot mode
 */

import { GAME_TITLE, PALETTE, WORLD } from '../constants.js';
import {
  cardinalFromHeading,
  clamp,
  headingDegrees,
  projectPoint,
  wrapAngle,
} from '../math3d.js';
import { getRiverCenterX } from '../world/terrain.js';

export function renderHud(ctx, cam, state) {
  const { width, height } = cam;
  const { plane, mission, fold, thermals, target, shotName, timeSec } = state;

  ctx.save();

  // 1. Top-Left Primary Telemetry Panel: ALT / SPD / HDG + FRESHNESS + SOUP
  drawTelemetryPanel(ctx, plane);

  // 2. Top-Right Minimap + Route/Fold badge
  drawMinimap(ctx, width - 168, 16, 150, 150, plane, mission, thermals, target);

  // 3. Top-Center Banner (Cover title plaque OR active route & next-ring guidance bar)
  if (shotName === 'cover') {
    drawCoverTitleBanner(ctx, width);
    drawCompactCourseStrip(ctx, width * 0.5, 92, mission, target, plane);
  } else {
    drawCourseHeader(ctx, width * 0.5, 16, mission, fold, target, plane);
  }

  // 4. Off-screen or edge-guided Next-Ring Arrow if target is outside central frame
  if (target && shotName !== 'menu' && shotName !== 'results') {
    drawNextRingArrow(ctx, cam, plane, target);
  }

  // 5. Thermal climb pill or Warning banners (stall / soup / hazard / delivery toast)
  drawStatusAlerts(ctx, width, plane, mission, shotName, timeSec);

  ctx.restore();
}

function drawTelemetryPanel(ctx, plane) {
  const x = 16;
  const y = 16;
  const w = 292;
  const h = 152;

  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Three big columns: ALT | SPD | HDG
  const altM = Math.max(0, Math.round(plane.y));
  const spdKmh = Math.round(plane.speed * 3.6);
  const hdgDeg = Math.round(headingDegrees(plane.yaw));
  const card = cardinalFromHeading(hdgDeg);

  const cols = [
    { label: 'ALT', val: `${altM}`, unit: 'm', col: '#fff7e6' },
    { label: 'SPD', val: `${spdKmh}`, unit: 'km/h', col: plane.stalling ? '#ff6452' : '#fff7e6' },
    { label: 'HDG', val: `${String(hdgDeg).padStart(3, '0')}°`, unit: card, col: '#ffd77a' },
  ];

  const colW = (w - 20) / 3;
  for (let i = 0; i < 3; i++) {
    const cx = x + 10 + colW * (i + 0.5);
    const c = cols[i];

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#f2c77c';
    ctx.fillText(c.label, cx, y + 10);

    ctx.font = '900 26px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = c.col;
    ctx.fillText(c.val, cx, y + 26);

    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = '#cbbba2';
    ctx.fillText(c.unit, cx, y + 54);

    if (i < 2) {
      ctx.strokeStyle = 'rgba(255, 214, 136, 0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 10 + colW * (i + 1), y + 12);
      ctx.lineTo(x + 10 + colW * (i + 1), y + 66);
      ctx.stroke();
    }
  }

  // Divider line
  ctx.strokeStyle = 'rgba(255, 214, 136, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 74);
  ctx.lineTo(x + w - 14, y + 74);
  ctx.stroke();

  // FRESHNESS meter bar
  drawMeterBar(
    ctx,
    x + 14,
    y + 84,
    w - 28,
    24,
    'FRESHNESS',
    plane.freshness,
    plane.freshness > 40 ? '#f7b248' : '#ff5a3c',
    plane.thermalIntensity > 0.2 ? 'STEAMING' : '',
  );

  // SOUP meter bar
  drawMeterBar(
    ctx,
    x + 14,
    y + 116,
    w - 28,
    24,
    'SOUP',
    plane.soup,
    plane.soupSpilling || plane.soup < 35 ? '#ff5238' : '#5ee39a',
    plane.soupSpilling ? 'SPILL!' : '',
  );
}

function drawMeterBar(ctx, x, y, w, h, label, valuePct, barColor, badge) {
  const pct = clamp(valuePct, 0, 100);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '800 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#f5e4c6';
  ctx.fillText(label, x, y + h * 0.5);

  const barX = x + 88;
  const barW = w - 134;
  const barY = y + 5;
  const barH = h - 10;

  // Bar trough
  ctx.fillStyle = 'rgba(255, 248, 232, 0.14)';
  roundRect(ctx, barX, barY, barW, barH, 5);
  ctx.fill();

  // Filled gauge bar
  const fillW = Math.max(0, (barW * pct) / 100);
  if (fillW > 2) {
    ctx.fillStyle = barColor;
    roundRect(ctx, barX, barY, fillW, barH, 5);
    ctx.fill();
  }

  // Numeric percentage
  ctx.textAlign = 'right';
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#fff8ea';
  ctx.fillText(`${Math.round(pct)}%`, x + w, y + h * 0.5);

  if (badge) {
    ctx.textAlign = 'center';
    ctx.font = '800 9px system-ui, sans-serif';
    ctx.fillStyle = '#1e120c';
    ctx.fillText(badge, barX + barW * 0.5, y + h * 0.5 + 0.5);
  }
}

function drawCoverTitleBanner(ctx, width) {
  const w = 420;
  const h = 68;
  const x = Math.round((width - w) * 0.5);
  const y = 14;

  // Cream washi & vermilion stamp banner that sits cleanly above horizon/ring
  ctx.fillStyle = 'rgba(28, 18, 15, 0.84)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();

  ctx.strokeStyle = '#e8452c';
  ctx.lineWidth = 2.6;
  ctx.stroke();

  // Inner gold hairline
  ctx.strokeStyle = 'rgba(255, 214, 130, 0.55)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 5, y + 5, w - 10, h - 10, 10);
  ctx.stroke();

  // Red Hanko seal square on left of title
  ctx.fillStyle = '#d63227';
  roundRect(ctx, x + 16, y + 14, 40, 40, 6);
  ctx.fill();
  ctx.font = '900 22px serif';
  ctx.fillStyle = '#fff5e0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('弁', x + 36, y + 35);

  // Title text
  ctx.textAlign = 'left';
  ctx.font = '900 28px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#fff7e2';
  ctx.fillText(GAME_TITLE, x + 68, y + 29);

  ctx.font = '700 12px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffd078';
  ctx.fillText('STEAM THERMAL PAPER-PLANE DELIVERY • 12 ROUTES • 5 FOLDS', x + 68, y + 50);
}

function drawCompactCourseStrip(ctx, cx, y, mission, target, plane) {
  const dist = target ? Math.round(Math.hypot(target.x - plane.x, target.z - plane.z)) : 0;
  const text = `${mission.route.name.toUpperCase()}  •  RING ${mission.ringsCleared + 1}/${mission.totalRings}  •  ${dist}m AHEAD  •  SCORE ${mission.ringScore}`;
  ctx.font = '700 12px system-ui, -apple-system, sans-serif';
  const tw = ctx.measureText(text).width + 26;
  ctx.fillStyle = 'rgba(24, 18, 16, 0.74)';
  roundRect(ctx, cx - tw * 0.5, y, tw, 24, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 212, 130, 0.42)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.fillStyle = '#fff3d6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 12);
}

function drawCourseHeader(ctx, cx, y, mission, fold, target, plane) {
  const w = 390;
  const h = 62;
  const x = Math.round(cx - w * 0.5);

  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const objective = mission.awaitingRunwayLanding
    ? 'LAND ON BENTO KITCHEN RUNWAY'
    : `RING ${Math.min(mission.ringsCleared + 1, mission.totalRings)} / ${mission.totalRings}  •  ${target ? target.label.toUpperCase() : ''}`;

  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = mission.awaitingRunwayLanding ? '#65e8a0' : '#ff9868';
  ctx.fillText(objective, cx, y + 9);

  const mins = Math.floor(mission.elapsed / 60);
  const secs = (mission.elapsed % 60).toFixed(1).padStart(4, '0');
  const dist = target ? Math.round(Math.hypot(target.x - plane.x, target.z - plane.z)) : 0;

  ctx.font = '800 16px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#fff7e6';
  ctx.fillText(
    `SCORE ${mission.ringScore}   •   ${mins}:${secs}   •   ${dist}m   •   ${fold.stampLabel}`,
    cx,
    y + 32,
  );
}

function drawNextRingArrow(ctx, cam, plane, target) {
  const proj = projectPoint(cam, target);
  const margin = 76;
  const inFrontAndInside =
    proj &&
    proj.x > margin &&
    proj.x < cam.width - margin &&
    proj.y > 96 &&
    proj.y < cam.height - 170;

  if (inFrontAndInside) return;

  const targetYaw = Math.atan2(target.x - plane.x, target.z - plane.z);
  const relYaw = wrapAngle(targetYaw - plane.yaw);
  const dy = target.y - plane.y;
  const dist = Math.round(Math.hypot(target.x - plane.x, target.z - plane.z));

  const cx = cam.width * 0.5;
  const cy = 112;
  const arrowX = clamp(cx + Math.sin(relYaw) * 190, 330, cam.width - 210);

  ctx.save();
  ctx.translate(arrowX, cy);
  ctx.fillStyle = 'rgba(26, 16, 14, 0.82)';
  ctx.strokeStyle = PALETTE.vermilionGlow;
  ctx.lineWidth = 2;
  roundRect(ctx, -64, -20, 128, 40, 10);
  ctx.fill();
  ctx.stroke();

  // Chevron pointing toward target direction
  ctx.save();
  ctx.translate(-42, 0);
  ctx.rotate(clamp(relYaw, -1.45, 1.45));
  ctx.fillStyle = '#ff724c';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(8, 8);
  ctx.lineTo(0, 4);
  ctx.lineTo(-8, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffe59e';
  const altHint = dy > 14 ? '▲ CLIMB' : dy < -14 ? '▼ DESC' : 'LEVEL';
  ctx.fillText(`${dist}m`, -24, -6);
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#ffb596';
  ctx.fillText(altHint, -24, 9);
  ctx.restore();
}

function drawMinimap(ctx, x, y, w, h, plane, mission, thermals, target) {
  ctx.save();
  ctx.fillStyle = PALETTE.hudPanel;
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudBorder;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Clip inside minimap frame
  roundRect(ctx, x + 4, y + 4, w - 8, h - 8, 9);
  ctx.clip();

  const cx = x + w * 0.5;
  const cy = y + h * 0.5;
  const mapScale = 0.085; // meters -> pixels (tracks ~850m radius around aircraft)

  // Subtle radar rings
  ctx.strokeStyle = 'rgba(255, 224, 158, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.arc(cx, cy, 62, 0, Math.PI * 2);
  ctx.stroke();

  // Convert world (wx, wz) to aircraft-centered north-up minimap coordinates
  const toMap = (wx, wz) => ({
    mx: cx + (wx - plane.x) * mapScale,
    my: cy - (wz - plane.z) * mapScale,
  });

  // Winding river ribbon
  ctx.strokeStyle = 'rgba(72, 146, 174, 0.72)';
  ctx.lineWidth = 9;
  ctx.beginPath();
  let first = true;
  for (let wz = plane.z - 950; wz <= plane.z + 950; wz += 60) {
    const pt = toMap(getRiverCenterX(wz), wz);
    if (first) {
      ctx.moveTo(pt.mx, pt.my);
      first = false;
    } else {
      ctx.lineTo(pt.mx, pt.my);
    }
  }
  ctx.stroke();

  // Bento Kitchen Rooftop Runway Strip
  const rwStart = toMap(WORLD.runway.x, WORLD.runway.z - WORLD.runway.length * 0.5);
  const rwEnd = toMap(WORLD.runway.x, WORLD.runway.z + WORLD.runway.length * 0.5);
  ctx.strokeStyle = '#ffe59c';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(rwStart.mx, rwStart.my);
  ctx.lineTo(rwEnd.mx, rwEnd.my);
  ctx.stroke();

  // Steam thermal columns as glowing translucent white circles
  for (let i = 0; i < thermals.length; i++) {
    const t = thermals[i];
    const tp = toMap(t.x, t.z);
    if (tp.mx < x || tp.mx > x + w || tp.my < y || tp.my > y + h) continue;
    ctx.fillStyle = 'rgba(255, 252, 240, 0.32)';
    ctx.beginPath();
    ctx.arc(tp.mx, tp.my, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 252, 240, 0.72)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Remaining delivery rings
  const rings = mission.route.rings;
  for (let i = mission.nextRingIndex; i < rings.length; i++) {
    const rp = toMap(rings[i].x, rings[i].z);
    const isNext = i === mission.nextRingIndex && !mission.awaitingRunwayLanding;
    ctx.strokeStyle = isNext ? '#ff5f43' : 'rgba(255, 134, 96, 0.65)';
    ctx.lineWidth = isNext ? 2.6 : 1.5;
    ctx.beginPath();
    ctx.arc(rp.mx, rp.my, isNext ? 5.8 : 3.6, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Target beacon line
  if (target) {
    const tp = toMap(target.x, target.z);
    ctx.strokeStyle = 'rgba(255, 128, 72, 0.45)';
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tp.mx, tp.my);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Player paper plane chevron at center rotated to heading
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.yaw);
  ctx.fillStyle = '#fbf4e2';
  ctx.strokeStyle = '#d63227';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, 7);
  ctx.lineTo(0, 4);
  ctx.lineTo(-6, 7);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // North label
  ctx.font = '800 10px system-ui, sans-serif';
  ctx.fillStyle = '#ffd47d';
  ctx.textAlign = 'center';
  ctx.fillText('N', cx, y + 14);
  ctx.restore();

  // Compact control hint pill underneath minimap
  ctx.fillStyle = 'rgba(24, 18, 16, 0.68)';
  roundRect(ctx, x, y + h + 6, w, 24, 7);
  ctx.fill();
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#e6d5b8';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('[C] Cam • [H] Help • [P] Pause', x + w * 0.5, y + h + 18);
}

function drawStatusAlerts(ctx, width, plane, mission, shotName, timeSec) {
  if (shotName === 'menu' || shotName === 'results') return;

  let text = '';
  let bg = 'rgba(26, 18, 14, 0.8)';
  let border = '#ffd27d';
  let ink = '#fff5dc';

  if (plane.stalling) {
    text = 'STALL WARNING — PITCH DOWN OR CATCH STEAM THERMAL!';
    bg = 'rgba(138, 22, 16, 0.86)';
    border = '#ff7d66';
  } else if (plane.warningTimer > 0 && plane.warningText) {
    text = plane.warningText;
    bg = 'rgba(132, 36, 18, 0.85)';
    border = '#ff9866';
  } else if (plane.soupSpilling) {
    text = 'SOUP SPILLING — BANK MORE GENTLY!';
    bg = 'rgba(128, 42, 16, 0.84)';
    border = '#ffaa5c';
  } else if (mission.bannerTimer > 0 && mission.bannerText && shotName !== 'cover') {
    text = mission.bannerText;
    bg = 'rgba(34, 24, 16, 0.84)';
    border = '#ffd36e';
  } else if (plane.thermalIntensity > 0.35 && shotName !== 'cover') {
    const pulse = 0.85 + 0.15 * Math.sin(timeSec * 8);
    text = `RISING STEAM THERMAL  +${plane.thermalLift.toFixed(1)} m/s`;
    bg = `rgba(38, 66, 56, ${(0.78 * pulse).toFixed(2)})`;
    border = '#8ff0ba';
    ink = '#eafff2';
  }

  if (!text) return;

  ctx.font = '800 13px system-ui, -apple-system, sans-serif';
  const tw = ctx.measureText(text).width + 32;
  const cx = width * 0.5;
  const y = shotName === 'cover' ? 124 : 92;

  ctx.fillStyle = bg;
  roundRect(ctx, cx - tw * 0.5, y, tw, 30, 8);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, y + 15);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
