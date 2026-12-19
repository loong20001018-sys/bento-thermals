/**
 * Four distinct rooftop city districts for Bento Thermals.
 * Each district has unique elevation character, roof palette tint, and thermal sources.
 */

export const DISTRICTS = [
  {
    id: 'old-town',
    name: 'Old Town Rooftops',
    badge: 'DISTRICT I',
    shortName: 'Old Town',
    neighbourhoods: ['Bento Kitchen Roof', 'Ramen Alley', 'Clocktower Eaves', 'Indigo Gable Row'],
    description: 'Terraced indigo gables around the Bento Kitchen rooftop strip and early-morning ramen alleys.',
    center: { x: -40, z: 240 },
    bounds: { minX: -520, maxX: 460, minZ: -260, maxZ: 560 },
    accentColor: '#3b4e82',
    roofRgb: [40, 56, 98],
    thermalSource: 'Ramen Stall Vents',
    difficulty: 1,
  },
  {
    id: 'river-market',
    name: 'River Market',
    badge: 'DISTRICT II',
    shortName: 'River Market',
    neighbourhoods: ['South Stone Wharf', 'Fishmonger Arch', 'Willow Bridge Docks', 'Spice Arcade'],
    description: 'Low-altitude canal runs skimming arched stone bridges, fish-broth stalls, and breezy docks.',
    center: { x: 460, z: 120 },
    bounds: { minX: 160, maxX: 980, minZ: -520, maxZ: 620 },
    accentColor: '#3d7a8c',
    roofRgb: [42, 72, 102],
    thermalSource: 'Dockside Broth Kettles',
    difficulty: 2,
  },
  {
    id: 'bathhouse-hill',
    name: 'Bathhouse Hill',
    badge: 'DISTRICT III',
    shortName: 'Bathhouse Hill',
    neighbourhoods: ['Lower Steam Steps', 'Cedar Chimney Crown', 'Grand Onsen Ridge', 'Pine Shrine Cliff'],
    description: 'Steep terraced hillside crowned by towering cedar bathhouse chimneys pouring billowing steam.',
    center: { x: -460, z: 540 },
    bounds: { minX: -1020, maxX: -80, minZ: 120, maxZ: 1080 },
    accentColor: '#6f4e6d',
    roofRgb: [56, 48, 88],
    thermalSource: 'Bathhouse Chimneys',
    difficulty: 3,
  },
  {
    id: 'lantern-quarter',
    name: 'Lantern Quarter',
    badge: 'DISTRICT IV',
    shortName: 'Lantern Quarter',
    neighbourhoods: ['Vermilion Eaves', 'Tea House Pagoda', 'Festival Kite Crest', 'Paper Craft Terrace'],
    description: 'High festival eaves laced with vermilion paper lanterns, fluttering laundry lines, and morning kites.',
    center: { x: 340, z: 760 },
    bounds: { minX: -120, maxX: 980, minZ: 420, maxZ: 1120 },
    accentColor: '#c94932',
    roofRgb: [58, 42, 74],
    thermalSource: 'Laundry & Tea-House Vents',
    difficulty: 4,
  },
];

export const TOTAL_NEIGHBOURHOODS = DISTRICTS.reduce((sum, d) => sum + d.neighbourhoods.length, 0);

export function getDistrictById(id) {
  return DISTRICTS.find((d) => d.id === id) || DISTRICTS[0];
}
