/**
 * Engineless paper-plane thermal gliding flight model:
 * - Pitch-energy gliding, coordinated banking turns, aero-tuck / flare trim
 * - Steam thermal buoyancy, wind drift, stall behavior & automatic nose-drop recovery
 * - Freshness & miso-soup stability meters, hazard collisions, rooftop runway landing
 */

import { PHYSICS, WORLD } from '../constants.js';
import { clamp, lerp, wrapAngle } from '../math3d.js';
import { getSurfaceHeight, isOverRunway, WATER_LEVEL } from '../world/terrain.js';
import { getWindAtTime, sampleThermalLift } from '../world/thermals.js';

export function createAircraftState(route, fold) {
  const launch = route.launch;
  return {
    x: launch.x,
    y: launch.y,
    z: launch.z,
    yaw: launch.yaw,
    pitch: -0.04,
    roll: 0,
    speed: launch.speed || fold.cruiseSpeed,
    vsi: -1.1, // vertical speed m/s
    trim: 0,   // -1 = flare/brake, 0 = neutral glide, +1 = nose-tuck speed trim

    freshness: 100,
    soup: 100,
    soupSlosh: 0, // visual slosh oscillation

    thermalIntensity: 0,
    thermalLift: 0,
    thermalKind: null,
    windX: 0,
    windZ: 0,
    windSpeed: 0,
    gustIncoming: false,
    gustActive: false,
    gustEtaSec: 0,
    gustPeakKmh: 0,
    gustCardinal: 'NE',

    stalling: false,
    soupSpilling: false,
    hazardCooldown: 0,
    warningText: '',
    warningTimer: 0,

    landed: false,
    crashed: false,
    crashReason: '',
    smoothLanding: false,

    // Wingtip trail history for crisp paper-plane wake ribbons
    trailLeft: [],
    trailRight: [],
    bentoSteamPhase: 0,
  };
}

/**
 * Steps the paper-plane flight simulation forward by dt seconds.
 * Returns events fired this step for sound & UI feedback.
 */
export function stepFlightPhysics(plane, controls, fold, weather, thermals, city, timeSec, dt) {
  const events = {
    hazardHit: null,
    landedNow: false,
    crashedNow: false,
    stalling: false,
    soupSpilling: false,
    inThermal: false,
  };

  if (plane.crashed) return events;

  // Cooldowns
  if (plane.hazardCooldown > 0) plane.hazardCooldown = Math.max(0, plane.hazardCooldown - dt);
  if (plane.warningTimer > 0) {
    plane.warningTimer = Math.max(0, plane.warningTimer - dt);
    if (plane.warningTimer === 0) plane.warningText = '';
  }

  // Wind vector at current timestamp (including real scheduled gust surge)
  const wind = getWindAtTime(weather, timeSec);
  plane.windX = wind.x;
  plane.windZ = wind.z;
  plane.windSpeed = wind.speed;
  plane.gustIncoming = wind.gustIncoming;
  plane.gustActive = wind.gustActive;
  plane.gustEtaSec = wind.gustEtaSec;
  plane.gustPeakKmh = wind.gustPeakKmh;
  plane.gustCardinal = wind.gustCardinal;

  // If already rolled out on runway, gently slow to a stop
  if (plane.landed) {
    plane.speed = Math.max(0, plane.speed - 14 * dt);
    plane.pitch = lerp(plane.pitch, 0.02, Math.min(1, dt * 6));
    plane.roll = lerp(plane.roll, 0, Math.min(1, dt * 8));
    plane.vsi = 0;
    plane.x += Math.sin(plane.yaw) * plane.speed * dt;
    plane.z += Math.cos(plane.yaw) * plane.speed * dt;
    plane.y = WORLD.runway.elevation + 1.6;
    return events;
  }

  // Aero trim (Shift = tuck nose/speed +1, Ctrl = flare/brake -1)
  const targetTrim = clamp(controls.trim, -1, 1);
  plane.trim = lerp(plane.trim, targetTrim, Math.min(1, dt * 4.5));

  // Roll & Pitch attitude response
  const targetRollRate = controls.roll * 2.15 * fold.turnRate;
  if (Math.abs(controls.roll) > 0.03) {
    plane.roll += targetRollRate * dt;
  } else {
    // Paper plane dihedral gently self-levels when stick centered
    plane.roll = lerp(plane.roll, 0, Math.min(1, dt * (1.25 * fold.stability)));
  }
  plane.roll = clamp(plane.roll, -PHYSICS.rollLimit, PHYSICS.rollLimit);

  const targetPitchRate = controls.pitch * 1.45 * fold.turnRate;
  if (Math.abs(controls.pitch) > 0.03) {
    plane.pitch += targetPitchRate * dt;
  } else {
    // Neutral gentle glide pitch (-0.045 rad)
    const neutralPitch = -0.045 - plane.trim * 0.06;
    plane.pitch = lerp(plane.pitch, neutralPitch, Math.min(1, dt * (1.05 * fold.stability)));
  }
  plane.pitch = clamp(plane.pitch, -PHYSICS.pitchLimit, PHYSICS.pitchLimit);

  // Coordinated bank turn + direct rudder yaw (Q/E)
  const bankTurnRate = Math.sin(plane.roll) * 1.18 * fold.turnRate;
  const rudderRate = controls.yaw * 0.72 * fold.turnRate;
  plane.yaw = wrapAngle(plane.yaw + (bankTurnRate + rudderRate) * dt);

  // Sample steam thermal updraft at current position
  const thermal = sampleThermalLift(thermals, plane, wind, weather);
  plane.thermalIntensity = lerp(plane.thermalIntensity, thermal.intensity, Math.min(1, dt * 6));
  plane.thermalLift = thermal.lift * fold.thermalGain;
  plane.thermalKind = thermal.kind;
  events.inThermal = thermal.intensity > 0.12;

  // Airspeed energy exchange (gravity dive/climb + aerodynamic drag + aero tuck/flare)
  const gravityAccel = -Math.sin(plane.pitch) * PHYSICS.gravity * 0.78;
  const trimTargetSpeed = fold.cruiseSpeed * (1 + plane.trim * 0.28);
  const dragAccel = (trimTargetSpeed - plane.speed) * (0.44 + Math.abs(plane.roll) * 0.12);
  // Subtle thermal surge keeps gliding lively when cresting steam columns
  const thermalForwardBoost = thermal.intensity * 1.8;

  plane.speed += (gravityAccel + dragAccel + thermalForwardBoost) * dt;
  plane.speed = clamp(plane.speed, PHYSICS.minSpeed, PHYSICS.maxSpeed);

  // Stall detection & natural nose-drop recovery
  plane.stalling = plane.speed < fold.stallSpeed;
  if (plane.stalling) {
    events.stalling = true;
    plane.pitch = lerp(plane.pitch, -0.24, Math.min(1, dt * 2.4));
    plane.roll += Math.sin(timeSec * 14) * 0.35 * dt;
  }

  // Forward flight vector + vertical thermal/sink balance
  const cosPitch = Math.cos(plane.pitch);
  const sinPitch = Math.sin(plane.pitch);
  const baseGlideSink = (plane.speed / fold.glideRatio) * (1 + Math.abs(plane.roll) * 0.42);
  const flareLift = plane.trim < 0 ? -plane.trim * (0.65 * fold.thermalGain) : 0;
  const stallSink = plane.stalling ? 4.8 : 0;

  // Wind drift, gust crosswind roll shear, and headwind/tailwind speed pulse
  const windRes = fold.windResistance || 1.0;
  const windDriftFactor = (0.48 + wind.gustSurgeFactor * 0.24) / windRes;
  const fwdX = Math.sin(plane.yaw);
  const fwdZ = Math.cos(plane.yaw);
  const rightX = Math.cos(plane.yaw);
  const rightZ = -Math.sin(plane.yaw);

  // Crosswind gust component pushes wings into a real bank shear; headwind/tailwind nudges airspeed
  const gustCross = wind.gustSurgeX * rightX + wind.gustSurgeZ * rightZ;
  const gustHead = wind.gustSurgeX * fwdX + wind.gustSurgeZ * fwdZ;
  const gustRollNudge =
    ((wind.gustStrength - 0.5) * (wind.speed * 0.014) * Math.sin(timeSec * 2.3) +
      gustCross * 0.048) /
    windRes;
  plane.roll = clamp(plane.roll + gustRollNudge * dt, -PHYSICS.rollLimit, PHYSICS.rollLimit);
  if (wind.gustSurgeFactor > 0.05) {
    plane.speed = clamp(plane.speed + (gustHead * 0.22 / windRes) * dt, PHYSICS.minSpeed, PHYSICS.maxSpeed);
  }

  const vx = fwdX * cosPitch * plane.speed + wind.x * windDriftFactor;
  const vz = fwdZ * cosPitch * plane.speed + wind.z * windDriftFactor;
  const vy = sinPitch * plane.speed - baseGlideSink + flareLift + plane.thermalLift - stallSink;

  plane.x += vx * dt;
  plane.y += vy * dt;
  plane.z += vz * dt;
  plane.vsi = lerp(plane.vsi, vy, Math.min(1, dt * 8));

  // Soft world boundary gentle turn-back
  const limit = WORLD.halfSize - 90;
  if (Math.abs(plane.x) > limit || Math.abs(plane.z) > limit) {
    const toCenterYaw = Math.atan2(-plane.x, -plane.z);
    const diff = wrapAngle(toCenterYaw - plane.yaw);
    plane.yaw = wrapAngle(plane.yaw + clamp(diff, -1.2, 1.2) * dt * 1.6);
    plane.warningText = 'CITY BOUNDARY — TURNING BACK';
    plane.warningTimer = 0.8;
  }

  // Altitude ceiling cap
  if (plane.y > 260) {
    plane.y = 260;
    plane.pitch = Math.min(plane.pitch, -0.05);
  }

  // Freshness meter: cools gradually, stays warmer inside rising steam columns!
  const steamWarmthFactor = plane.thermalIntensity > 0.2 ? 0.35 : 1.0;
  plane.freshness = clamp(
    plane.freshness - PHYSICS.freshnessDrainBase * steamWarmthFactor * dt,
    0,
    100,
  );

  // Soup stability meter: spills on aggressive banking or stall flutter
  const safeRoll = PHYSICS.soupSafeRoll * fold.soupShield;
  const excessRoll = Math.max(0, Math.abs(plane.roll) - safeRoll);
  const spillFactor = excessRoll * 2.2 + (plane.stalling ? 0.65 : 0);
  plane.soupSpilling = spillFactor > 0.08;
  if (plane.soupSpilling) {
    events.soupSpilling = true;
    plane.soup = clamp(plane.soup - PHYSICS.soupSpillRate * spillFactor * dt, 0, 100);
    plane.soupSlosh = Math.sin(timeSec * 18) * Math.min(1, spillFactor);
  } else {
    plane.soupSlosh = lerp(plane.soupSlosh, plane.roll * 0.45, Math.min(1, dt * 5));
  }

  // Hazard checks: morning kites & laundry lines
  if (plane.hazardCooldown <= 0 && city) {
    // Kites
    for (let i = 0; i < city.kites.length; i++) {
      const k = city.kites[i];
      const kx = k.x + Math.sin(timeSec * 1.3 + k.phase) * k.swayAmp;
      const ky = k.y + Math.cos(timeSec * 1.7 + k.phase) * 2.5;
      const dist = Math.hypot(plane.x - kx, plane.y - ky, plane.z - k.z);
      if (dist < PHYSICS.hazardHitRadius) {
        plane.hazardCooldown = 1.8;
        plane.soup = clamp(plane.soup - 10, 0, 100);
        plane.speed = Math.max(PHYSICS.stallSpeed + 2, plane.speed - 5);
        plane.roll = clamp(plane.roll + (i % 2 === 0 ? 0.42 : -0.42), -PHYSICS.rollLimit, PHYSICS.rollLimit);
        plane.warningText = 'KITE TANGLE! -10% SOUP';
        plane.warningTimer = 2.0;
        events.hazardHit = 'kite';
        break;
      }
    }

    // Laundry lines
    if (!events.hazardHit) {
      for (let i = 0; i < city.laundryLines.length; i++) {
        const line = city.laundryLines[i];
        if (Math.abs(plane.y - line.midY) > 6.5) continue;
        const distXZ = Math.hypot(plane.x - line.midX, plane.z - line.midZ);
        if (distXZ < 15) {
          plane.hazardCooldown = 1.8;
          plane.soup = clamp(plane.soup - 9, 0, 100);
          plane.speed = Math.max(PHYSICS.stallSpeed + 2, plane.speed - 4.5);
          plane.warningText = 'LAUNDRY LINE SNAG! -9% SOUP';
          plane.warningTimer = 2.0;
          events.hazardHit = 'laundry';
          break;
        }
      }
    }
  }

  // Surface / Rooftop Runway interaction
  const overRunway = isOverRunway(plane.x, plane.z, 5);
  const surfaceY = getSurfaceHeight(plane.x, plane.z);

  if (overRunway && plane.y <= WORLD.runway.elevation + 2.4) {
    const gentleEnough =
      plane.speed <= PHYSICS.runwayLandingSpeedMax + 6 &&
      Math.abs(plane.roll) <= PHYSICS.runwayLandingRollMax + 0.18 &&
      plane.pitch >= -0.32;

    if (gentleEnough) {
      plane.y = WORLD.runway.elevation + 1.6;
      plane.landed = true;
      plane.smoothLanding =
        Math.abs(plane.roll) <= PHYSICS.runwayLandingRollMax &&
        plane.speed <= PHYSICS.runwayLandingSpeedMax;
      events.landedNow = true;
    } else {
      plane.y = WORLD.runway.elevation + 1.6;
      plane.crashed = true;
      plane.crashReason = 'Hard rooftop touchdown — flare gently & level wings!';
      events.crashedNow = true;
    }
  } else if (!overRunway && plane.y <= surfaceY + 2.2) {
    plane.y = surfaceY + 2.0;
    plane.crashed = true;
    plane.crashReason =
      surfaceY <= WATER_LEVEL + 0.5
        ? 'Splashed into the River Market canal!'
        : 'Clipped the indigo rooftops — ride steam thermals for altitude!';
    events.crashedNow = true;
  }

  // Record wingtip ribbon trails
  plane.bentoSteamPhase += dt * 3.8;
  const wingHalf = fold.wingspan * 0.46;
  const cosY = Math.cos(plane.yaw);
  const sinY = Math.sin(plane.yaw);
  const cosR = Math.cos(plane.roll);
  const sinR = Math.sin(plane.roll);

  const rx = cosY * cosR;
  const ry = -sinR;
  const rz = -sinY * cosR;

  plane.trailLeft.push({
    x: plane.x - rx * wingHalf,
    y: plane.y - ry * wingHalf,
    z: plane.z - rz * wingHalf,
  });
  plane.trailRight.push({
    x: plane.x + rx * wingHalf,
    y: plane.y + ry * wingHalf,
    z: plane.z + rz * wingHalf,
  });
  if (plane.trailLeft.length > 26) plane.trailLeft.shift();
  if (plane.trailRight.length > 26) plane.trailRight.shift();

  return events;
}
