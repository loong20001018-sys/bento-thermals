/**
 * Detailed 3D folded cream paper plane carrying a steaming lacquered bento box:
 * - Multi-facet origami wings, dihedral tips, central keel, and crease lines
 * - Vermilion red hanko stamp seal on the wing
 * - Strapped bento box cargo with rising rice-steam puffs & wingtip trails
 */

import { PALETTE } from '../constants.js';
import {
  add3,
  basisFromEuler,
  clamp,
  projectPoint,
  scale3,
} from '../math3d.js';

function toWorld(origin, basis, lx, ly, lz) {
  return add3(
    origin,
    add3(
      add3(scale3(basis.right, lx), scale3(basis.up, ly)),
      scale3(basis.forward, lz),
    ),
  );
}

function drawFacet(ctx, cam, origin, basis, localPts, fill, stroke = null, lineWidth = 1.2) {
  const proj = [];
  for (let i = 0; i < localPts.length; i++) {
    const lp = localPts[i];
    const wp = toWorld(origin, basis, lp[0], lp[1], lp[2]);
    const pp = projectPoint(cam, wp);
    if (!pp) return null;
    proj.push(pp);
  }
  ctx.beginPath();
  ctx.moveTo(proj[0].x, proj[0].y);
  for (let i = 1; i < proj.length; i++) ctx.lineTo(proj[i].x, proj[i].y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  return proj;
}

/**
 * Renders the 3D paper plane in chase view (or subtle nose crease in cockpit view).
 */
export function renderPaperPlane(ctx, cam, plane, fold, cameraMode, timeSec) {
  if (cameraMode === 'cockpit') {
    renderCockpitNose(ctx, cam, plane, fold);
    return;
  }

  // 1. Wingtip slipstream ribbons behind the aircraft
  drawTrail(ctx, cam, plane.trailLeft, plane.thermalIntensity);
  drawTrail(ctx, cam, plane.trailRight, plane.thermalIntensity);

  const origin = { x: plane.x, y: plane.y, z: plane.z };
  const basis = basisFromEuler(plane.yaw, plane.pitch, plane.roll);

  // Geometry parameters driven by the chosen paper-plane fold
  const halfSpan = fold.wingspan * 0.62;
  const halfLen = fold.length * 0.56;
  const noseZ = halfLen * 1.18;
  const tailZ = -halfLen * 0.96;
  const innerX = halfSpan * 0.22;
  const midX = halfSpan * 0.78;
  const tipZ = tailZ + (noseZ - tailZ) * (1 - fold.wingSweep) * 0.42;
  const keelDepth = -1.25;
  const dihedralY = 0.42;
  const tipFoldY = 0.42 + fold.tipFold * 0.75;

  const paperTop = fold.paperTint || PALETTE.paperTop;
  const paperRight = '#f4e7c9';
  const paperLeft = '#fbf5e4';
  const paperWingtipL = '#efe0be';
  const paperWingtipR = '#e2cfa8';
  const paperKeelL = '#cab48d';
  const paperKeelR = '#b49c76';
  const creaseCol = '#9b8460';

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // 2. Central folded paper keel (underside spine)
  drawFacet(
    ctx, cam, origin, basis,
    [
      [0, 0.06, noseZ],
      [-innerX * 0.55, 0.08, tailZ],
      [0, keelDepth, tailZ + 0.35],
    ],
    paperKeelL,
    creaseCol,
    1.1,
  );
  drawFacet(
    ctx, cam, origin, basis,
    [
      [0, 0.06, noseZ],
      [innerX * 0.55, 0.08, tailZ],
      [0, keelDepth, tailZ + 0.35],
    ],
    paperKeelR,
    creaseCol,
    1.1,
  );

  // 3. Inner trough & main swept paper wings (drawn in order based on roll bank)
  const leftWing = () => {
    drawFacet(
      ctx, cam, origin, basis,
      [
        [0, 0.14, noseZ],
        [-innerX, 0.12, tailZ + 0.15],
        [-midX, dihedralY, tipZ],
      ],
      paperLeft,
      creaseCol,
      1.25,
    );
    // Upturned origami winglet / fold tip
    drawFacet(
      ctx, cam, origin, basis,
      [
        [-midX * 0.36, dihedralY * 0.4, noseZ * 0.32],
        [-midX, dihedralY, tipZ],
        [-halfSpan, tipFoldY, tailZ - 0.15],
      ],
      paperWingtipL,
      creaseCol,
      1.15,
    );
  };

  const rightWing = () => {
    drawFacet(
      ctx, cam, origin, basis,
      [
        [0, 0.14, noseZ],
        [innerX, 0.12, tailZ + 0.15],
        [midX, dihedralY, tipZ],
      ],
      paperRight,
      creaseCol,
      1.25,
    );
    drawFacet(
      ctx, cam, origin, basis,
      [
        [midX * 0.36, dihedralY * 0.4, noseZ * 0.32],
        [midX, dihedralY, tipZ],
        [halfSpan, tipFoldY, tailZ - 0.15],
      ],
      paperWingtipR,
      creaseCol,
      1.15,
    );
  };

  if (plane.roll >= 0) {
    rightWing();
    leftWing();
  } else {
    leftWing();
    rightWing();
  }

  // Center fold deck crease highlight
  drawFacet(
    ctx, cam, origin, basis,
    [
      [0, 0.18, noseZ],
      [-innerX, 0.14, tailZ + 0.15],
      [0, -0.05, tailZ + 0.25],
      [innerX, 0.14, tailZ + 0.15],
    ],
    paperTop,
    creaseCol,
    1.0,
  );

  // 4. Vermilion Red Hanko Stamp Seal on the right wing (signature visual identity!)
  const stampPts = drawFacet(
    ctx, cam, origin, basis,
    [
      [midX * 0.34, dihedralY * 0.42 + 0.08, tailZ * 0.15],
      [midX * 0.64, dihedralY * 0.72 + 0.08, tailZ * 0.18],
      [midX * 0.61, dihedralY * 0.69 + 0.08, tailZ * 0.64],
      [midX * 0.31, dihedralY * 0.39 + 0.08, tailZ * 0.6],
    ],
    fold.accentTint || PALETTE.hankoRed,
    '#8f1c14',
    1.1,
  );
  if (stampPts) {
    const cx = (stampPts[0].x + stampPts[1].x + stampPts[2].x + stampPts[3].x) * 0.25;
    const cy = (stampPts[0].y + stampPts[1].y + stampPts[2].y + stampPts[3].y) * 0.25;
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.78)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, clamp(stampPts[0].scale * 0.32, 2.5, 8), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle red decorative pinstripe near left wing trailing edge
  drawFacet(
    ctx, cam, origin, basis,
    [
      [-midX * 0.34, dihedralY * 0.42 + 0.06, tailZ * 0.52],
      [-midX * 0.76, dihedralY * 0.85 + 0.06, tailZ * 0.62],
      [-midX * 0.74, dihedralY * 0.83 + 0.06, tailZ * 0.74],
      [-midX * 0.32, dihedralY * 0.40 + 0.06, tailZ * 0.64],
    ],
    fold.accentTint || PALETTE.hankoRed,
  );

  // 5. Strapped Steaming Bento Box nestled in the center fold!
  const bx = 0.78;
  const bzF = 0.55;
  const bzB = -1.25;
  const by0 = 0.08;
  const by1 = 0.86;

  // Lacquered black box walls
  drawFacet(
    ctx, cam, origin, basis,
    [
      [-bx, by0, bzB],
      [bx, by0, bzB],
      [bx, by1, bzB],
      [-bx, by1, bzB],
    ],
    PALETTE.bentoLacquer,
    PALETTE.bentoRim,
    1.5,
  );
  drawFacet(
    ctx, cam, origin, basis,
    [
      [-bx, by0, bzF],
      [-bx, by0, bzB],
      [-bx, by1, bzB],
      [-bx, by1, bzF],
    ],
    '#292224',
    PALETTE.bentoRim,
    1.1,
  );
  drawFacet(
    ctx, cam, origin, basis,
    [
      [bx, by0, bzF],
      [bx, by0, bzB],
      [bx, by1, bzB],
      [bx, by1, bzF],
    ],
    '#161214',
    PALETTE.bentoRim,
    1.1,
  );

  // Open steaming top tray showing vermilion dividers, white rice, golden tamago & miso bowl
  drawFacet(
    ctx, cam, origin, basis,
    [
      [-bx, by1, bzF],
      [bx, by1, bzF],
      [bx, by1, bzB],
      [-bx, by1, bzB],
    ],
    PALETTE.bentoRim,
    '#5e1610',
    1.2,
  );
  // Rice compartment (left half)
  drawFacet(
    ctx, cam, origin, basis,
    [
      [-bx * 0.84, by1 + 0.04, bzF * 0.78],
      [-0.06, by1 + 0.04, bzF * 0.78],
      [-0.06, by1 + 0.04, bzB * 0.82],
      [-bx * 0.84, by1 + 0.04, bzB * 0.82],
    ],
    PALETTE.bentoRice,
  );
  // Golden tamago & salmon compartment (right half)
  drawFacet(
    ctx, cam, origin, basis,
    [
      [0.08, by1 + 0.04, bzF * 0.78],
      [bx * 0.84, by1 + 0.04, bzF * 0.78],
      [bx * 0.84, by1 + 0.04, bzB * 0.05],
      [0.08, by1 + 0.04, bzB * 0.05],
    ],
    '#f6b84c',
  );
  // Miso soup cup (rear right)
  drawFacet(
    ctx, cam, origin, basis,
    [
      [0.08, by1 + 0.04, bzB * 0.14],
      [bx * 0.82, by1 + 0.04, bzB * 0.14],
      [bx * 0.82, by1 + 0.04, bzB * 0.82],
      [0.08, by1 + 0.04, bzB * 0.82],
    ],
    plane.soup > 35 ? '#d98838' : '#704422',
  );

  // 6. Rising translucent steam puffs streaming off the hot bento box!
  const steamStrength = clamp(plane.freshness / 100, 0.2, 1);
  for (let s = 0; s < 5; s++) {
    const phase = (plane.bentoSteamPhase * 0.45 + s * 0.2) % 1;
    const sw = toWorld(
      origin,
      basis,
      Math.sin(timeSec * 4 + s * 1.9) * 0.35 + plane.soupSlosh * 0.3,
      by1 + 0.45 + phase * 1.85,
      -0.35 - phase * 2.6,
    );
    const sp = projectPoint(cam, sw);
    if (!sp) continue;
    const rad = clamp(sp.scale * (0.45 + phase * 0.75), 4, 24);
    const alpha = Math.sin(phase * Math.PI) * 0.48 * steamStrength;
    const g = ctx.createRadialGradient(sp.x, sp.y, 1, sp.x, sp.y, rad);
    g.addColorStop(0, `rgba(255, 253, 247, ${alpha.toFixed(3)})`);
    g.addColorStop(1, 'rgba(255, 253, 247, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, rad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle thermal shimmer aura around wings when catching a steam updraft
  if (plane.thermalIntensity > 0.25) {
    const centerP = projectPoint(cam, origin);
    if (centerP) {
      const auraR = clamp(centerP.scale * 4.2, 26, 96);
      const aura = ctx.createRadialGradient(centerP.x, centerP.y, auraR * 0.15, centerP.x, centerP.y, auraR);
      aura.addColorStop(0, `rgba(255, 250, 232, ${(0.22 * plane.thermalIntensity).toFixed(3)})`);
      aura.addColorStop(1, 'rgba(255, 250, 232, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(centerP.x, centerP.y, auraR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawTrail(ctx, cam, pts, thermalIntensity) {
  if (!pts || pts.length < 3) return;
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 1; i < pts.length; i++) {
    const a = projectPoint(cam, pts[i - 1]);
    const b = projectPoint(cam, pts[i]);
    if (!a || !b) continue;
    const frac = i / pts.length;
    const alpha = frac * (0.28 + thermalIntensity * 0.24);
    ctx.strokeStyle = `rgba(255, 251, 238, ${alpha.toFixed(3)})`;
    ctx.lineWidth = Math.max(1, frac * 3.4);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * First-person Bento-Tray Cockpit nose view (toggle with C key).
 */
function renderCockpitNose(ctx, cam, plane, fold) {
  const { width, height } = cam;
  const baseY = height - 135;
  ctx.save();
  // Folded cream paper nose cone peeking above the wooden dashboard tray
  ctx.fillStyle = fold.paperTint || PALETTE.paperTop;
  ctx.strokeStyle = '#9b8460';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width * 0.28, baseY + 12);
  ctx.lineTo(width * 0.5, baseY - 58 - plane.pitch * 40);
  ctx.lineTo(width * 0.72, baseY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Center origami crease
  ctx.beginPath();
  ctx.moveTo(width * 0.5, baseY - 58 - plane.pitch * 40);
  ctx.lineTo(width * 0.5, baseY + 12);
  ctx.stroke();
  ctx.restore();
}
