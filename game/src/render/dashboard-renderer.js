/**
 * Wooden delivery tray cockpit dashboard with lit paper lanterns as status lamps,
 * four backlit round analog flight gauges, and crisp digital readouts.
 */

import { PALETTE } from '../constants.js';
import { clamp, headingDegrees, wrapAngle } from '../math3d.js';

export function renderDashboard(ctx, width, height, plane, mission, target, timeSec) {
  const trayH = Math.min(144, Math.max(118, Math.round(height * 0.175)));
  const trayW = Math.min(width - 28, Math.max(760, Math.round(width * 0.84)));
  const trayX = Math.round((width - trayW) * 0.5);
  const trayY = height - trayH - 8;

  ctx.save();

  // 1. Hinoki Wooden Delivery Tray body with beveled frame
  drawWoodTray(ctx, trayX, trayY, trayW, trayH);

  // 2. Four lit round analog gauges centered in the wooden tray
  const gaugeR = Math.min(48, Math.round(trayH * 0.355));
  const gaugeY = trayY + Math.round(trayH * 0.54);
  const centerX = trayX + trayW * 0.5;
  const gaugeGap = Math.min(134, Math.round(trayW * 0.145));

  const spdKmh = Math.round(plane.speed * 3.6);
  const altM = Math.max(0, Math.round(plane.y));
  const hdgDeg = Math.round(headingDegrees(plane.yaw));
  const targetBearing = target
    ? Math.atan2(target.x - plane.x, target.z - plane.z)
    : plane.yaw;
  const relBearing = wrapAngle(targetBearing - plane.yaw);

  drawAirspeedGauge(ctx, centerX - gaugeGap * 1.5, gaugeY, gaugeR, spdKmh, plane.stalling);
  drawAttitudeGauge(ctx, centerX - gaugeGap * 0.5, gaugeY, gaugeR, plane.roll, plane.pitch, plane.soupSpilling);
  drawAltimeterGauge(ctx, centerX + gaugeGap * 0.5, gaugeY, gaugeR, altM, plane.vsi, plane.thermalIntensity);
  drawCompassGauge(ctx, centerX + gaugeGap * 1.5, gaugeY, gaugeR, hdgDeg, relBearing);

  // 3. Lit Paper Lantern Instruments on Left & Right Tray Wings
  const leftEdge = trayX + 22;
  const leftZoneW = (centerX - gaugeGap * 1.5 - gaugeR) - leftEdge - 14;
  const rightStart = centerX + gaugeGap * 1.5 + gaugeR + 14;
  const rightZoneW = (trayX + trayW - 22) - rightStart;

  // Left lantern bank: THERMAL, WIND, RUNWAY
  const leftLanterns = [
    {
      label: 'THERMAL',
      lit: plane.thermalIntensity > 0.15,
      color: '#ffe28a',
      glow: 'rgba(255, 232, 148, 0.72)',
      sub: plane.thermalLift > 0.5 ? `+${plane.thermalLift.toFixed(1)}` : 'IDLE',
    },
    {
      label: 'WIND',
      lit: plane.windSpeed > 1.8,
      color: '#ffba52',
      glow: 'rgba(255, 186, 82, 0.6)',
      sub: `${Math.round(plane.windSpeed * 3.6)}k`,
    },
    {
      label: 'RUNWAY',
      lit: mission.awaitingRunwayLanding || plane.landed,
      color: '#5ee39a',
      glow: 'rgba(94, 227, 154, 0.65)',
      sub: mission.awaitingRunwayLanding ? 'LAND' : 'HOME',
    },
  ];
  drawLanternBank(ctx, leftEdge, trayY + 22, leftZoneW, trayH - 36, leftLanterns, timeSec);

  // Right lantern bank: STALL, SOUP, FRESH
  const stallBlink = plane.stalling && Math.sin(timeSec * 14) > -0.2;
  const soupWarn = plane.soupSpilling || plane.soup < 40;
  const rightLanterns = [
    {
      label: 'STALL',
      lit: stallBlink,
      color: '#ff4933',
      glow: 'rgba(255, 73, 51, 0.8)',
      sub: plane.stalling ? 'WARN' : 'OK',
    },
    {
      label: 'SOUP',
      lit: true,
      color: soupWarn ? '#ff5238' : '#ffb84d',
      glow: soupWarn ? 'rgba(255, 82, 56, 0.78)' : 'rgba(255, 184, 77, 0.58)',
      sub: `${Math.round(plane.soup)}%`,
    },
    {
      label: 'FRESH',
      lit: plane.freshness > 25,
      color: plane.freshness > 45 ? '#ffd466' : '#ff6b44',
      glow: 'rgba(255, 206, 98, 0.62)',
      sub: `${Math.round(plane.freshness)}%`,
    },
  ];
  drawLanternBank(ctx, rightStart, trayY + 22, rightZoneW, trayH - 36, rightLanterns, timeSec);

  // Subtle tray title plaque along top center rim
  const trimText =
    plane.trim > 0.2 ? 'TRIM: TUCK' : plane.trim < -0.2 ? 'TRIM: FLARE' : 'NO-ENGINE GLIDE';
  ctx.fillStyle = '#331d0e';
  roundRect(ctx, centerX - 78, trayY - 8, 156, 20, 6);
  ctx.fill();
  ctx.strokeStyle = '#d9a362';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  ctx.font = '700 11px system-ui, -apple-system, sans-serif';
  ctx.fillStyle = '#ffdf9e';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(trimText, centerX, trayY + 2);

  ctx.restore();
}

function drawWoodTray(ctx, x, y, w, h) {
  // Drop shadow
  ctx.fillStyle = 'rgba(12, 8, 6, 0.45)';
  roundRect(ctx, x - 3, y + 4, w + 6, h + 4, 16);
  ctx.fill();

  // Outer carved hinoki wood rim
  const rimGrad = ctx.createLinearGradient(x, y, x, y + h);
  rimGrad.addColorStop(0, '#c89156');
  rimGrad.addColorStop(0.2, '#9c6634');
  rimGrad.addColorStop(0.85, '#6b401e');
  rimGrad.addColorStop(1, '#4c2c12');
  ctx.fillStyle = rimGrad;
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();

  ctx.strokeStyle = '#e8ba7c';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Recessed dark cedar tray bed
  const inset = 9;
  const bedGrad = ctx.createLinearGradient(x, y + inset, x, y + h - inset);
  bedGrad.addColorStop(0, '#5a361a');
  bedGrad.addColorStop(0.4, '#472913');
  bedGrad.addColorStop(1, '#311b0c');
  ctx.fillStyle = bedGrad;
  roundRect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, 9);
  ctx.fill();

  // Subtle horizontal wood grain streaks
  ctx.save();
  roundRect(ctx, x + inset, y + inset, w - inset * 2, h - inset * 2, 9);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255, 206, 140, 0.065)';
  ctx.lineWidth = 1.5;
  for (let gy = y + inset + 6; gy < y + h - inset; gy += 9) {
    ctx.beginPath();
    ctx.moveTo(x + inset, gy);
    ctx.bezierCurveTo(
      x + w * 0.33, gy + ((gy % 18) - 9) * 0.35,
      x + w * 0.66, gy - ((gy % 18) - 9) * 0.35,
      x + w - inset, gy,
    );
    ctx.stroke();
  }
  ctx.restore();

  // Lacquered vermilion tray corner accents
  const corners = [
    [x + 14, y + 14],
    [x + w - 14, y + 14],
    [x + 14, y + h - 14],
    [x + w - 14, y + h - 14],
  ];
  for (const [cx, cy] of corners) {
    ctx.fillStyle = '#c93c28';
    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd98e';
    ctx.beginPath();
    ctx.arc(cx - 1, cy - 1, 1.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLanternBank(ctx, x, y, w, h, lanterns, timeSec) {
  if (w < 96) return;
  const count = lanterns.length;
  const slotW = w / count;

  for (let i = 0; i < count; i++) {
    const l = lanterns[i];
    const cx = x + slotW * (i + 0.5);
    const cy = y + h * 0.44;
    const lrX = Math.min(18, slotW * 0.32);
    const lrY = Math.min(24, h * 0.28);

    // Warm paper lantern glow halo when lit
    if (l.lit) {
      const shimmer = 0.88 + 0.12 * Math.sin(timeSec * 6 + i * 2.1);
      const glow = ctx.createRadialGradient(cx, cy, lrX * 0.2, cx, cy, lrY * 1.9 * shimmer);
      glow.addColorStop(0, l.glow);
      glow.addColorStop(1, 'rgba(255, 190, 80, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, lrY * 1.9 * shimmer, 0, Math.PI * 2);
      ctx.fill();
    }

    // Wooden top & bottom lantern caps
    ctx.fillStyle = '#24140b';
    ctx.fillRect(cx - lrX * 0.55, cy - lrY - 3, lrX * 1.1, 4);
    ctx.fillRect(cx - lrX * 0.5, cy + lrY - 1, lrX, 4);

    // Paper lantern body
    const bodyGrad = ctx.createRadialGradient(cx, cy - lrY * 0.15, 2, cx, cy, lrY * 1.15);
    if (l.lit) {
      bodyGrad.addColorStop(0, '#fff9e6');
      bodyGrad.addColorStop(0.55, l.color);
      bodyGrad.addColorStop(1, '#9c3e1b');
    } else {
      bodyGrad.addColorStop(0, '#6e5c4d');
      bodyGrad.addColorStop(1, '#3d3026');
    }
    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, lrX, lrY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Horizontal bamboo lantern ribs
    ctx.strokeStyle = 'rgba(42, 24, 14, 0.45)';
    ctx.lineWidth = 1;
    for (const frac of [-0.45, 0, 0.45]) {
      const ry = cy + frac * lrY;
      const rw = Math.sqrt(Math.max(0, 1 - frac * frac)) * lrX;
      ctx.beginPath();
      ctx.moveTo(cx - rw, ry);
      ctx.lineTo(cx + rw, ry);
      ctx.stroke();
    }

    // Value inside lantern
    ctx.font = '800 10px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = l.lit ? '#2a1208' : '#d2c2ae';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(l.sub, cx, cy);

    // Lantern label printed on wooden tray below
    ctx.font = '700 11px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = l.lit ? '#ffe4a8' : '#b89a78';
    ctx.fillText(l.label, cx, y + h - 4);
  }
}

function drawGaugeBezel(ctx, cx, cy, r) {
  // Brass/lacquer outer ring
  ctx.fillStyle = '#24150c';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fill();

  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, '#f0c47a');
  rim.addColorStop(0.5, '#9d6b34');
  rim.addColorStop(1, '#4c2c12');
  ctx.strokeStyle = rim;
  ctx.lineWidth = 3;
  ctx.stroke();

  // Warm backlit parchment face
  const face = ctx.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#2a221c');
  face.addColorStop(0.78, '#1b1613');
  face.addColorStop(1, '#110d0b');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawAirspeedGauge(ctx, cx, cy, r, spdKmh, stalling) {
  drawGaugeBezel(ctx, cx, cy, r);

  // Colored speed arcs (red stall arc, green cruise arc, gold fast arc)
  const startA = Math.PI * 0.78;
  const sweep = Math.PI * 1.44;
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = stalling ? '#ff4433' : '#c93c28';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, startA, startA + sweep * 0.25);
  ctx.stroke();

  ctx.strokeStyle = '#5ee39a';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, startA + sweep * 0.25, startA + sweep * 0.74);
  ctx.stroke();

  ctx.strokeStyle = '#ffd062';
  ctx.beginPath();
  ctx.arc(cx, cy, r - 7, startA + sweep * 0.74, startA + sweep);
  ctx.stroke();

  // Ticks
  ctx.strokeStyle = '#f5e6cc';
  ctx.lineWidth = 1.4;
  for (let i = 0; i <= 8; i++) {
    const a = startA + (i / 8) * sweep;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    ctx.stroke();
  }

  // Needle
  const frac = clamp((spdKmh - 30) / 170, 0, 1);
  const needleA = startA + frac * sweep;
  ctx.strokeStyle = '#ff6944';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needleA) * (r - 12), cy + Math.sin(needleA) * (r - 12));
  ctx.stroke();

  ctx.fillStyle = '#ffe0a3';
  ctx.beginPath();
  ctx.arc(cx, cy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Label & digital value
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#d4ba96';
  ctx.fillText('SPD', cx, cy - r * 0.42);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = stalling ? '#ff6452' : '#fff5df';
  ctx.fillText(`${spdKmh}`, cx, cy + r * 0.48);
}

function drawAttitudeGauge(ctx, cx, cy, r, roll, pitch, soupSpilling) {
  drawGaugeBezel(ctx, cx, cy, r);

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r - 3, 0, Math.PI * 2);
  ctx.clip();

  ctx.translate(cx, cy);
  ctx.rotate(-roll);
  const pitchPx = clamp(pitch * 52, -r * 0.65, r * 0.65);

  // Morning gold sky half
  ctx.fillStyle = '#d98a4e';
  ctx.fillRect(-r * 1.5, -r * 1.5, r * 3, r * 1.5 + pitchPx);
  // Indigo rooftop city earth half
  ctx.fillStyle = '#25355c';
  ctx.fillRect(-r * 1.5, pitchPx, r * 3, r * 1.5);

  // Crisp horizon line
  ctx.strokeStyle = '#fff3d4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r, pitchPx);
  ctx.lineTo(r, pitchPx);
  ctx.stroke();

  // Pitch ladder ticks
  ctx.strokeStyle = 'rgba(255, 245, 224, 0.72)';
  ctx.lineWidth = 1.2;
  for (const d of [-16, 16]) {
    ctx.beginPath();
    ctx.moveTo(-12, pitchPx + d);
    ctx.lineTo(12, pitchPx + d);
    ctx.stroke();
  }
  ctx.restore();

  // Soup-safe bank zone arc along top of attitude indicator
  ctx.strokeStyle = soupSpilling ? '#ff4a33' : '#5ee39a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, r - 5, -Math.PI * 0.5 - 0.52, -Math.PI * 0.5 + 0.52);
  ctx.stroke();

  // Fixed center cream paper-plane wing silhouette
  ctx.strokeStyle = '#fff5d6';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy);
  ctx.lineTo(cx - 7, cy);
  ctx.lineTo(cx, cy + 5);
  ctx.lineTo(cx + 7, cy);
  ctx.lineTo(cx + 22, cy);
  ctx.stroke();

  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#fff0cc';
  ctx.textAlign = 'center';
  ctx.fillText('BANK', cx, cy + r * 0.64);
}

function drawAltimeterGauge(ctx, cx, cy, r, altM, vsi, thermalIntensity) {
  drawGaugeBezel(ctx, cx, cy, r);

  // Thermal / Vertical speed outer glow arc
  const vsiFrac = clamp(vsi / 12, -1, 1);
  ctx.lineWidth = 5;
  ctx.strokeStyle = vsi >= 0 ? '#5ee39a' : '#ff9d4d';
  ctx.beginPath();
  const baseA = -Math.PI * 0.5;
  ctx.arc(cx, cy, r - 7, Math.min(baseA, baseA + vsiFrac * 1.4), Math.max(baseA, baseA + vsiFrac * 1.4));
  ctx.stroke();

  // Ticks
  ctx.strokeStyle = '#f5e6cc';
  ctx.lineWidth = 1.3;
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * 0.5 + (i / 10) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 12), cy + Math.sin(a) * (r - 12));
    ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    ctx.stroke();
  }

  // Altitude hand (wraps per 100m)
  const handA = -Math.PI * 0.5 + ((altM % 100) / 100) * Math.PI * 2;
  ctx.strokeStyle = thermalIntensity > 0.2 ? '#ffe28a' : '#fff2d2';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(handA) * (r - 13), cy + Math.sin(handA) * (r - 13));
  ctx.stroke();

  ctx.fillStyle = '#ff6944';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#d4ba96';
  ctx.fillText('ALT m', cx, cy - r * 0.42);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#fff5df';
  ctx.fillText(`${altM}`, cx, cy + r * 0.48);
}

function drawCompassGauge(ctx, cx, cy, r, hdgDeg, relBearingRad) {
  drawGaugeBezel(ctx, cx, cy, r);

  // Rotating cardinal compass card
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-hdgDeg * Math.PI) / 180);
  const dirs = [
    { label: 'N', a: -Math.PI * 0.5, col: '#ff6944' },
    { label: 'E', a: 0, col: '#f5e6cc' },
    { label: 'S', a: Math.PI * 0.5, col: '#f5e6cc' },
    { label: 'W', a: Math.PI, col: '#f5e6cc' },
  ];
  ctx.font = '800 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const d of dirs) {
    ctx.fillStyle = d.col;
    ctx.fillText(d.label, Math.cos(d.a) * (r - 13), Math.sin(d.a) * (r - 13));
  }
  ctx.restore();

  // Vermilion target-ring bearing bug around the bezel
  const bugA = -Math.PI * 0.5 + relBearingRad;
  const bx = cx + Math.cos(bugA) * (r - 4);
  const by = cy + Math.sin(bugA) * (r - 4);
  ctx.fillStyle = PALETTE.vermilionGlow;
  ctx.beginPath();
  ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Digital heading readout in center
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.fillStyle = '#d4ba96';
  ctx.fillText('HDG', cx, cy - 10);
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.fillStyle = '#fff5df';
  ctx.fillText(`${String(hdgDeg).padStart(3, '0')}°`, cx, cy + 7);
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
