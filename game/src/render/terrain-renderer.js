/**
 * 3D shaded heightfield terrain mesh, sparkling morning river, arched bridges,
 * Bento Kitchen rooftop runway strip, and 3D indigo-tiled city buildings.
 */

import { PALETTE, WORLD } from '../constants.js';
import {
  applyHazeRgb,
  clamp,
  dot3,
  normalize3,
  projectPoint,
} from '../math3d.js';
import {
  getRiverDistance,
  getRiverHalfWidth,
  getTerrainColorRgb,
  getTerrainHeight,
  getTerrainNormal,
  WATER_LEVEL,
} from '../world/terrain.js';

const SUN_DIR = normalize3(WORLD.sunDirection);

function drawPoly(ctx, pts, fill, stroke = null, lineWidth = 0.7) {
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i].x, pts[i].y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

/**
 * Renders the 3D shaded heightfield terrain mesh around the camera.
 */
export function renderTerrainMesh(ctx, cam, weather, timeSec) {
  const hazeRgb = weather.hazeRgb || PALETTE.hazeColor;
  const quads = [];

  // Two snapped grids: outer distant terrain + inner detailed city valley
  const layers = [
    { step: 112, halfCells: 11, innerSkip: 460 },
    { step: 46, halfCells: 12, innerSkip: 0 },
  ];

  for (let l = 0; l < layers.length; l++) {
    const { step, halfCells, innerSkip } = layers[l];
    // Anchor grid ahead of the camera so view frustum gets maximum coverage
    const anchorX = Math.floor((cam.pos.x + cam.forward.x * 260) / step) * step;
    const anchorZ = Math.floor((cam.pos.z + cam.forward.z * 260) / step) * step;

    const cols = halfCells * 2 + 1;
    const verts = new Array(cols * cols);

    for (let iz = 0; iz < cols; iz++) {
      const wz = anchorZ + (iz - halfCells) * step;
      for (let ix = 0; ix < cols; ix++) {
        const wx = anchorX + (ix - halfCells) * step;
        const h = Math.max(WATER_LEVEL, getTerrainHeight(wx, wz));
        const proj = projectPoint(cam, { x: wx, y: h, z: wz });
        verts[iz * cols + ix] = { wx, wz, h, proj };
      }
    }

    for (let iz = 0; iz < cols - 1; iz++) {
      for (let ix = 0; ix < cols - 1; ix++) {
        const v00 = verts[iz * cols + ix];
        const v10 = verts[iz * cols + ix + 1];
        const v11 = verts[(iz + 1) * cols + ix + 1];
        const v01 = verts[(iz + 1) * cols + ix];

        if (!v00.proj || !v10.proj || !v11.proj || !v01.proj) continue;

        const cx = (v00.wx + v11.wx) * 0.5;
        const czWorld = (v00.wz + v11.wz) * 0.5;

        // Skip outer cells covered by inner high-res grid
        if (
          innerSkip > 0 &&
          Math.abs(cx - (cam.pos.x + cam.forward.x * 260)) < innerSkip &&
          Math.abs(czWorld - (cam.pos.z + cam.forward.z * 260)) < innerSkip
        ) {
          continue;
        }

        // Frustum X culling
        const minSx = Math.min(v00.proj.x, v10.proj.x, v11.proj.x, v01.proj.x);
        const maxSx = Math.max(v00.proj.x, v10.proj.x, v11.proj.x, v01.proj.x);
        if (maxSx < -40 || minSx > cam.width + 40) continue;

        const minSy = Math.min(v00.proj.y, v10.proj.y, v11.proj.y, v01.proj.y);
        const maxSy = Math.max(v00.proj.y, v10.proj.y, v11.proj.y, v01.proj.y);
        if (maxSy < -40 || minSy > cam.height + 40) continue;

        const avgDepth = (v00.proj.z + v10.proj.z + v11.proj.z + v01.proj.z) * 0.25;
        const avgH = (v00.h + v10.h + v11.h + v01.h) * 0.25;
        const normal = getTerrainNormal(cx, czWorld);
        const sunDot = clamp(dot3(normal, SUN_DIR), 0, 1);

        // Soft drifting morning cloud shadow patches across the hills
        const cloudShadow =
          Math.sin(cx * 0.0045 + timeSec * 0.08) * Math.cos(czWorld * 0.0042 - timeSec * 0.05) > 0.55
            ? 0.86
            : 1.0;

        let shade = (0.56 + sunDot * 0.58) * cloudShadow;
        const baseRgb = getTerrainColorRgb(cx, czWorld, avgH, normal.y);

        // Sparkling morning sunlight glint on river surface
        const isRiver = getRiverDistance(cx, czWorld) < getRiverHalfWidth(czWorld);
        if (isRiver) {
          const shimmer = 0.5 + 0.5 * Math.sin(cx * 0.08 + czWorld * 0.05 + timeSec * 2.2);
          shade = 0.92 + shimmer * 0.34;
        }

        const color = applyHazeRgb(baseRgb, hazeRgb, avgDepth, 1280, shade);
        quads.push({
          depth: avgDepth,
          pts: [v00.proj, v10.proj, v11.proj, v01.proj],
          color,
          isRiver,
        });
      }
    }
  }

  quads.sort((a, b) => b.depth - a.depth);

  for (let i = 0; i < quads.length; i++) {
    const q = quads[i];
    drawPoly(ctx, q.pts, q.color, q.color, 0.8);
  }
}

/**
 * Renders the elevated Bento Kitchen Rooftop Runway Strip with markings & lantern lights.
 */
export function renderRooftopRunway(ctx, cam, weather, timeSec) {
  const rw = WORLD.runway;
  const centerProj = projectPoint(cam, { x: rw.x, y: rw.elevation, z: rw.z });
  if (!centerProj && Math.hypot(cam.pos.x - rw.x, cam.pos.z - rw.z) > 360) return;

  const hazeRgb = weather.hazeRgb || PALETTE.hazeColor;
  const dist = Math.hypot(cam.pos.x - rw.x, cam.pos.z - rw.z);
  if (dist > 1100) return;

  const hw = rw.width * 0.5;
  const hl = rw.length * 0.5;
  const topY = rw.elevation;
  const baseY = 14;

  // Pedestal building walls supporting the rooftop runway
  const cornersTop = [
    { x: rw.x - hw - 5, y: topY, z: rw.z - hl - 6 },
    { x: rw.x + hw + 5, y: topY, z: rw.z - hl - 6 },
    { x: rw.x + hw + 5, y: topY, z: rw.z + hl + 6 },
    { x: rw.x - hw - 5, y: topY, z: rw.z + hl + 6 },
  ];
  const cornersBot = cornersTop.map((c) => ({ x: c.x, y: baseY, z: c.z }));

  // Draw visible vertical pedestal sides
  const sideColorLight = applyHazeRgb([220, 204, 178], hazeRgb, dist, 1150, 0.98);
  const sideColorDark = applyHazeRgb([168, 154, 134], hazeRgb, dist, 1150, 0.9);
  const faces = [
    [0, 1, sideColorDark],
    [1, 2, sideColorLight],
    [2, 3, sideColorLight],
    [3, 0, sideColorDark],
  ];
  for (const [a, b, col] of faces) {
    const p1 = projectPoint(cam, cornersBot[a]);
    const p2 = projectPoint(cam, cornersBot[b]);
    const p3 = projectPoint(cam, cornersTop[b]);
    const p4 = projectPoint(cam, cornersTop[a]);
    if (p1 && p2 && p3 && p4) {
      drawPoly(ctx, [p1, p2, p3, p4], col, 'rgba(40,30,24,0.35)', 0.8);
    }
  }

  // Indigo-slate outer rooftop deck border
  const roofPts = cornersTop.map((c) => projectPoint(cam, c));
  if (roofPts.every(Boolean)) {
    drawPoly(ctx, roofPts, applyHazeRgb([44, 58, 92], hazeRgb, dist, 1150, 1.0));
  }

  // Main runway asphalt/cedar landing strip subdivided along length for clean near-plane projection
  const segs = 10;
  const stripFill = applyHazeRgb([58, 64, 78], hazeRgb, dist, 1150, 1.0);
  const borderCol = applyHazeRgb([238, 224, 194], hazeRgb, dist, 1150, 1.0);
  const vermilionCol = applyHazeRgb([228, 70, 48], hazeRgb, dist, 1150, 1.0);

  for (let s = 0; s < segs; s++) {
    const z0 = rw.z - hl + (s / segs) * rw.length;
    const z1 = rw.z - hl + ((s + 1) / segs) * rw.length;
    const q = [
      projectPoint(cam, { x: rw.x - hw, y: topY + 0.15, z: z0 }),
      projectPoint(cam, { x: rw.x + hw, y: topY + 0.15, z: z0 }),
      projectPoint(cam, { x: rw.x + hw, y: topY + 0.15, z: z1 }),
      projectPoint(cam, { x: rw.x - hw, y: topY + 0.15, z: z1 }),
    ];
    if (!q.every(Boolean)) continue;
    drawPoly(ctx, q, stripFill, stripFill, 0.5);

    // Side edge lines
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = Math.max(1, Math.min(3, q[0].scale * 0.55));
    ctx.beginPath();
    ctx.moveTo(q[0].x, q[0].y);
    ctx.lineTo(q[3].x, q[3].y);
    ctx.moveTo(q[1].x, q[1].y);
    ctx.lineTo(q[2].x, q[2].y);
    ctx.stroke();

    // Dashed centerline & threshold stripes
    if (s === 0 || s === segs - 1) {
      for (let k = -2; k <= 2; k++) {
        const tx = rw.x + k * 4.5;
        const a = projectPoint(cam, { x: tx, y: topY + 0.25, z: z0 + 3 });
        const b = projectPoint(cam, { x: tx, y: topY + 0.25, z: z1 - 3 });
        if (a && b) {
          ctx.strokeStyle = k === 0 ? vermilionCol : borderCol;
          ctx.lineWidth = Math.max(1.5, Math.min(5, a.scale * 1.1));
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    } else if (s % 2 === 1) {
      const a = projectPoint(cam, { x: rw.x, y: topY + 0.25, z: z0 + 2 });
      const b = projectPoint(cam, { x: rw.x, y: topY + 0.25, z: z1 - 2 });
      if (a && b) {
        ctx.strokeStyle = '#fff5dc';
        ctx.lineWidth = Math.max(1.5, Math.min(4.5, a.scale * 0.9));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
  }

  // Glowing paper lantern edge lights along both sides of the rooftop runway
  const pulse = 0.85 + 0.15 * Math.sin(timeSec * 3.5);
  for (let i = 0; i <= 8; i++) {
    const lz = rw.z - hl + (i / 8) * rw.length;
    const isEnd = i === 0 || i === 8;
    for (const side of [-1, 1]) {
      const lp = projectPoint(cam, {
        x: rw.x + side * (hw + 2.2),
        y: topY + 2.2,
        z: lz,
      });
      if (!lp || lp.z > 760) continue;
      const r = clamp(lp.scale * 1.4, 2, 7.5);
      ctx.fillStyle = isEnd ? 'rgba(255, 92, 64, 0.35)' : 'rgba(255, 206, 102, 0.34)';
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r * 2.1 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isEnd ? '#ff5f43' : '#ffd875';
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/**
 * Renders 3D indigo-tiled rooftop buildings, arched river bridges, and water towers
 * sorted back-to-front by camera depth.
 */
export function renderCityStructures(ctx, cam, city, weather) {
  const hazeRgb = weather.hazeRgb || PALETTE.hazeColor;
  const drawList = [];

  // 1. Collect visible buildings
  for (let i = 0; i < city.buildings.length; i++) {
    const b = city.buildings[i];
    const dx = b.x - cam.pos.x;
    const dz = b.z - cam.pos.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > 760 * 760) continue;

    const p = projectPoint(cam, { x: b.x, y: b.y + b.h * 0.5, z: b.z });
    if (!p || p.x < -120 || p.x > cam.width + 120) continue;
    drawList.push({ type: 'building', depth: p.z, obj: b });
  }

  // 2. Collect visible bridges
  for (let i = 0; i < city.bridges.length; i++) {
    const br = city.bridges[i];
    const p = projectPoint(cam, { x: br.x, y: br.deckY, z: br.z });
    if (!p || p.z > 980 || p.x < -220 || p.x > cam.width + 220) continue;
    drawList.push({ type: 'bridge', depth: p.z, obj: br });
  }

  // 3. Collect visible water towers
  for (let i = 0; i < city.waterTowers.length; i++) {
    const wt = city.waterTowers[i];
    const p = projectPoint(cam, { x: wt.x, y: wt.y + wt.height * 0.5, z: wt.z });
    if (!p || p.z > 680 || p.x < -80 || p.x > cam.width + 80) continue;
    drawList.push({ type: 'waterTower', depth: p.z, obj: wt });
  }

  drawList.sort((a, b) => b.depth - a.depth);

  for (let i = 0; i < drawList.length; i++) {
    const item = drawList[i];
    if (item.type === 'building') {
      drawBuilding(ctx, cam, item.obj, item.depth, hazeRgb);
    } else if (item.type === 'bridge') {
      drawBridge(ctx, cam, item.obj, item.depth, hazeRgb);
    } else if (item.type === 'waterTower') {
      drawWaterTower(ctx, cam, item.obj, item.depth, hazeRgb);
    }
  }
}

function drawBuilding(ctx, cam, b, dist, hazeRgb) {
  const hw = b.w * 0.5;
  const hd = b.d * 0.5;
  const y0 = b.y - 2; // embed into hillside slope
  const y1 = b.y + b.h;
  const yPeak = y1 + b.roofHeight;

  const b0 = projectPoint(cam, { x: b.x - hw, y: y0, z: b.z - hd });
  const b1 = projectPoint(cam, { x: b.x + hw, y: y0, z: b.z - hd });
  const b2 = projectPoint(cam, { x: b.x + hw, y: y0, z: b.z + hd });
  const b3 = projectPoint(cam, { x: b.x - hw, y: y0, z: b.z + hd });

  const t0 = projectPoint(cam, { x: b.x - hw, y: y1, z: b.z - hd });
  const t1 = projectPoint(cam, { x: b.x + hw, y: y1, z: b.z - hd });
  const t2 = projectPoint(cam, { x: b.x + hw, y: y1, z: b.z + hd });
  const t3 = projectPoint(cam, { x: b.x - hw, y: y1, z: b.z + hd });

  if (!b0 || !b1 || !b2 || !b3 || !t0 || !t1 || !t2 || !t3) return;

  const wallSun = applyHazeRgb([236, 220, 194], hazeRgb, dist, 960, 1.0);
  const wallMid = applyHazeRgb([204, 186, 160], hazeRgb, dist, 960, 0.94);
  const wallShade = applyHazeRgb([158, 146, 136], hazeRgb, dist, 960, 0.88);

  // Backface-culled walls based on camera position
  const visibleFaces = [];
  if (cam.pos.z < b.z - hd) visibleFaces.push([b0, b1, t1, t0, wallMid]);
  if (cam.pos.z > b.z + hd) visibleFaces.push([b2, b3, t3, t2, wallSun]);
  if (cam.pos.x > b.x + hw) visibleFaces.push([b1, b2, t2, t1, wallSun]);
  if (cam.pos.x < b.x - hw) visibleFaces.push([b3, b0, t0, t3, wallShade]);

  for (let i = 0; i < visibleFaces.length; i++) {
    const [p0, p1, p2, p3, col] = visibleFaces[i];
    drawPoly(ctx, [p0, p1, p2, p3], col, 'rgba(30,24,22,0.18)', 0.6);

    // Warm morning lit windows on closer buildings
    if (dist < 420 && i < 2) {
      const winCol = applyHazeRgb([255, 210, 118], hazeRgb, dist, 600, 1.0);
      ctx.fillStyle = winCol;
      for (let row = 0; row < 2; row++) {
        const fy = 0.32 + row * 0.36;
        const wx = p0.x + (p1.x - p0.x) * 0.5 + (p3.x - p0.x) * fy;
        const wy = p0.y + (p1.y - p0.y) * 0.5 + (p3.y - p0.y) * fy;
        const ws = clamp(p0.scale * 1.4, 1.5, 4.5);
        ctx.fillRect(wx - ws * 1.6, wy - ws * 0.6, ws, ws * 1.2);
        ctx.fillRect(wx + ws * 0.6, wy - ws * 0.6, ws, ws * 1.2);
      }
    }
  }

  // Signature indigo tiled pitched gable roof (ridge along Z)
  const rS = projectPoint(cam, { x: b.x, y: yPeak, z: b.z - hd - 1.5 });
  const rN = projectPoint(cam, { x: b.x, y: yPeak, z: b.z + hd + 1.5 });
  if (!rS || !rN) return;

  let roofRgbLight = [62, 82, 134];
  let roofRgbDark = [34, 48, 86];
  if (b.roofTone === 'plum') {
    roofRgbLight = [84, 66, 114];
    roofRgbDark = [48, 38, 74];
  } else if (b.roofTone === 'teal') {
    roofRgbLight = [54, 92, 122];
    roofRgbDark = [30, 56, 82];
  } else if (b.roofTone === 'vermilion-trim') {
    roofRgbLight = [76, 62, 108];
    roofRgbDark = [42, 36, 72];
  }

  const roofSun = applyHazeRgb(roofRgbLight, hazeRgb, dist, 960, 1.06);
  const roofShade = applyHazeRgb(roofRgbDark, hazeRgb, dist, 960, 0.92);
  const eaveLine = b.roofTone === 'vermilion-trim'
    ? applyHazeRgb([228, 78, 52], hazeRgb, dist, 850, 1.0)
    : applyHazeRgb([224, 214, 198], hazeRgb, dist, 920, 0.85);

  // Draw back roof slope first, then front roof slope
  if (cam.pos.x >= b.x) {
    drawPoly(ctx, [t0, t3, rN, rS], roofShade);
    drawPoly(ctx, [t1, t2, rN, rS], roofSun, eaveLine, 0.85);
  } else {
    drawPoly(ctx, [t1, t2, rN, rS], roofSun);
    drawPoly(ctx, [t0, t3, rN, rS], roofShade, eaveLine, 0.85);
  }

  // Gable triangle facing camera
  if (cam.pos.z < b.z - hd) {
    drawPoly(ctx, [t0, t1, rS], wallMid);
  } else if (cam.pos.z > b.z + hd) {
    drawPoly(ctx, [t2, t3, rN], wallSun);
  }

  // Warm vermilion noren awning on ramen stalls
  if (b.hasRamenAwning && dist < 480) {
    const a1 = projectPoint(cam, { x: b.x - hw * 0.7, y: y0 + 5.5, z: b.z - hd - 1.2 });
    const a2 = projectPoint(cam, { x: b.x + hw * 0.7, y: y0 + 5.5, z: b.z - hd - 1.2 });
    if (a1 && a2) {
      ctx.strokeStyle = applyHazeRgb([226, 66, 44], hazeRgb, dist, 680, 1.0);
      ctx.lineWidth = clamp(a1.scale * 1.8, 2, 6);
      ctx.beginPath();
      ctx.moveTo(a1.x, a1.y);
      ctx.lineTo(a2.x, a2.y);
      ctx.stroke();
    }
  }

  // Tall cedar bathhouse chimney stack
  if (b.hasChimney) {
    const cBot = projectPoint(cam, { x: b.x, y: yPeak - 1, z: b.z });
    const cTop = projectPoint(cam, { x: b.x, y: yPeak + 14, z: b.z });
    if (cBot && cTop) {
      ctx.strokeStyle = applyHazeRgb([106, 74, 62], hazeRgb, dist, 920, 1.0);
      ctx.lineWidth = clamp(cTop.scale * 3.8, 2.5, 11);
      ctx.beginPath();
      ctx.moveTo(cBot.x, cBot.y);
      ctx.lineTo(cTop.x, cTop.y);
      ctx.stroke();
    }
  }

  // Hanging lantern accents along Lantern Quarter eaves
  if (b.hasLanternEaves && dist < 440) {
    const l1 = projectPoint(cam, { x: b.x - hw * 0.5, y: y1 - 1, z: b.z - hd - 0.6 });
    const l2 = projectPoint(cam, { x: b.x + hw * 0.5, y: y1 - 1, z: b.z - hd - 0.6 });
    for (const lp of [l1, l2]) {
      if (!lp) continue;
      const r = clamp(lp.scale * 1.25, 1.8, 5);
      ctx.fillStyle = '#ff6b44';
      ctx.beginPath();
      ctx.arc(lp.x, lp.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawBridge(ctx, cam, br, dist, hazeRgb) {
  const halfSpan = br.span * 0.5;
  const hw = br.width * 0.5;
  const segs = 6;
  const deckCol = applyHazeRgb([166, 134, 102], hazeRgb, dist, 1050, 1.0);
  const railCol = applyHazeRgb([224, 68, 46], hazeRgb, dist, 1050, 1.0);
  const pierCol = applyHazeRgb([112, 110, 114], hazeRgb, dist, 1050, 0.9);

  // Stone bridge piers rising out of the river
  for (const frac of [-0.35, 0.35]) {
    const px = br.x + frac * br.span;
    const pBot = projectPoint(cam, { x: px, y: WATER_LEVEL - 1, z: br.z });
    const pTop = projectPoint(cam, { x: px, y: br.deckY + 2, z: br.z });
    if (pBot && pTop) {
      ctx.strokeStyle = pierCol;
      ctx.lineWidth = clamp(pTop.scale * 5.2, 2.5, 13);
      ctx.beginPath();
      ctx.moveTo(pBot.x, pBot.y);
      ctx.lineTo(pTop.x, pTop.y);
      ctx.stroke();
    }
  }

  // Arched wooden & stone bridge deck + vermilion railings
  for (let s = 0; s < segs; s++) {
    const t0 = s / segs;
    const t1 = (s + 1) / segs;
    const x0 = br.x - halfSpan + t0 * br.span;
    const x1 = br.x - halfSpan + t1 * br.span;
    const y0 = br.deckY + Math.sin(t0 * Math.PI) * br.archHeight;
    const y1 = br.deckY + Math.sin(t1 * Math.PI) * br.archHeight;

    const p0 = projectPoint(cam, { x: x0, y: y0, z: br.z - hw });
    const p1 = projectPoint(cam, { x: x1, y: y1, z: br.z - hw });
    const p2 = projectPoint(cam, { x: x1, y: y1, z: br.z + hw });
    const p3 = projectPoint(cam, { x: x0, y: y0, z: br.z + hw });
    if (!p0 || !p1 || !p2 || !p3) continue;

    drawPoly(ctx, [p0, p1, p2, p3], deckCol, 'rgba(60,40,30,0.28)', 0.7);

    // Vermilion side railings
    const r0 = projectPoint(cam, { x: x0, y: y0 + 2.8, z: br.z - hw });
    const r1 = projectPoint(cam, { x: x1, y: y1 + 2.8, z: br.z - hw });
    const r2 = projectPoint(cam, { x: x1, y: y1 + 2.8, z: br.z + hw });
    const r3 = projectPoint(cam, { x: x0, y: y0 + 2.8, z: br.z + hw });
    ctx.strokeStyle = railCol;
    ctx.lineWidth = clamp(p0.scale * 1.1, 1.5, 4);
    if (r0 && r1) {
      ctx.beginPath();
      ctx.moveTo(r0.x, r0.y);
      ctx.lineTo(r1.x, r1.y);
      ctx.stroke();
    }
    if (r3 && r2) {
      ctx.beginPath();
      ctx.moveTo(r3.x, r3.y);
      ctx.lineTo(r2.x, r2.y);
      ctx.stroke();
    }
  }
}

function drawWaterTower(ctx, cam, wt, dist, hazeRgb) {
  const legColor = applyHazeRgb([92, 68, 52], hazeRgb, dist, 850, 0.95);
  const tankColor = applyHazeRgb([184, 146, 104], hazeRgb, dist, 850, 1.0);
  const roofColor = applyHazeRgb([46, 62, 102], hazeRgb, dist, 850, 1.0);

  const bot = projectPoint(cam, { x: wt.x, y: wt.y, z: wt.z });
  const mid = projectPoint(cam, { x: wt.x, y: wt.y + wt.height * 0.55, z: wt.z });
  const top = projectPoint(cam, { x: wt.x, y: wt.y + wt.height, z: wt.z });
  const peak = projectPoint(cam, { x: wt.x, y: wt.y + wt.height + 4.5, z: wt.z });
  if (!bot || !mid || !top || !peak) return;

  const rPx = clamp(top.scale * wt.radius, 3, 24);
  // Legs
  ctx.strokeStyle = legColor;
  ctx.lineWidth = clamp(top.scale * 0.9, 1.2, 3.2);
  ctx.beginPath();
  ctx.moveTo(bot.x - rPx * 0.75, bot.y);
  ctx.lineTo(mid.x - rPx * 0.55, mid.y);
  ctx.moveTo(bot.x + rPx * 0.75, bot.y);
  ctx.lineTo(mid.x + rPx * 0.55, mid.y);
  ctx.stroke();

  // Wooden cylindrical barrel
  ctx.fillStyle = tankColor;
  ctx.fillRect(top.x - rPx, top.y, rPx * 2, Math.max(4, mid.y - top.y));

  // Conical indigo cap
  drawPoly(
    ctx,
    [
      { x: top.x - rPx * 1.15, y: top.y + 1 },
      { x: top.x + rPx * 1.15, y: top.y + 1 },
      { x: peak.x, y: peak.y },
    ],
    roofColor,
  );
}
