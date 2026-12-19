/**
 * Core visual palette, physics constants, and layout parameters for Bento Thermals.
 */

export const GAME_TITLE = 'BENTO THERMALS';
export const GAME_SUBTITLE = 'Golden Morning Rooftop Delivery Glider';

export const PALETTE = {
  // Morning gold sky
  skyZenith: '#386284',
  skyMid: '#c87e5a',
  skyHorizon: '#f8be72',
  sunCore: '#fff8dc',
  sunGlow: '#ffd27d',
  hazeColor: [244, 186, 118],

  // Paper plane
  paperTop: '#fbf4e2',
  paperMid: '#efe3c6',
  paperShadow: '#d4c3a0',
  paperCrease: '#b6a17c',
  hankoRed: '#d63227',
  bentoLacquer: '#1e191a',
  bentoRim: '#c93326',
  bentoRice: '#fffaf0',

  // Rooftop city
  roofIndigo: '#26345c',
  roofIndigoLight: '#3b4e82',
  roofIndigoDark: '#17203b',
  roofTerracotta: '#563c48',
  wallWarm: '#e6d8be',
  wallShade: '#b5a389',
  windowGlow: '#ffcf70',

  // Rings & steam
  vermilion: '#e8452c',
  vermilionGlow: '#ff7b54',
  vermilionDark: '#9e2315',
  steamWhite: 'rgba(255, 252, 245, 0.72)',

  // Water & terrain
  riverDeep: '#2b5d73',
  riverLight: '#5a94a8',
  riverGlint: '#ffe4a8',
  hillSun: '#6b7e58',
  hillShade: '#3d5149',
  stoneTerrace: '#6b6a75',

  // Wooden delivery tray dashboard
  woodLight: '#b9834c',
  woodMid: '#8c5a2f',
  woodDark: '#4f3017',
  woodGrain: '#6b421f',
  lanternOff: '#54453a',
  lanternAmber: '#ffbf47',
  lanternRed: '#ff4a33',
  lanternGreen: '#59d98e',
  lanternSteam: '#dff6ff',
  hudInk: '#fff7e6',
  hudGold: '#ffd36e',
  hudPanel: 'rgba(24, 18, 16, 0.76)',
  hudBorder: 'rgba(255, 212, 130, 0.45)',
};

export const PHYSICS = {
  gravity: 9.81,
  minSpeed: 13.5,         // m/s (~48 km/h)
  stallSpeed: 16.5,       // m/s (~59 km/h)
  cruiseSpeed: 28.0,      // m/s (~100 km/h)
  maxSpeed: 54.0,         // m/s (~194 km/h)
  baseSinkRate: 1.55,     // m/s gentle glide sink
  pitchLimit: 0.62,       // radians (~35 deg)
  rollLimit: 1.08,        // radians (~62 deg)
  soupSafeRoll: 0.52,     // gentle banking threshold (~30 deg)
  soupSpillRate: 14.0,    // %/sec when banking hard or stalling
  freshnessDrainBase: 0.62, // %/sec base cooling rate
  ringCaptureRadius: 22.0,
  hazardHitRadius: 12.0,
  pigeonScatterRadius: 68.0,
  runwayLandingSpeedMax: 35.0,
  runwayLandingPitchMax: 0.35,
  runwayLandingRollMax: 0.32,
};

export const WORLD = {
  halfSize: 1500,
  runway: {
    x: 0,
    z: -40,
    elevation: 28,
    length: 190,
    width: 30,
    heading: 0, // North (+Z)
  },
  sunDirection: { x: 0.56, y: 0.34, z: 0.75 },
};

export const STORAGE_KEY = 'bento_thermals_save_v1';
