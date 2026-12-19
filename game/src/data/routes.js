/**
 * Thirty-six bento delivery routes across 4 districts (16 neighbourhoods),
 * 6 delivery contract conditions, and 16 pilot feats/achievements.
 * Core 12 handcrafted routes are paired with 24 data-driven district variants
 * (high-thermal ridge climbs, express sprints, and crosswind runway returns).
 */

export const DELIVERY_CONTRACTS = {
  'keep-soup-hot': {
    id: 'keep-soup-hot',
    name: 'Steaming Hot',
    shortLabel: 'Hot >=80%',
    requirement: 'Deliver with >=80% Freshness',
    bonus: 650,
    check: (mission, plane) => plane.freshness >= 80,
  },
  'zero-spill': {
    id: 'zero-spill',
    name: 'Zero-Spill Broth',
    shortLabel: 'Soup >=90%',
    requirement: 'Keep Miso Soup >=90%',
    bonus: 700,
    check: (mission, plane) => plane.soup >= 90,
  },
  'gentle-landing': {
    id: 'gentle-landing',
    name: 'Silk Touchdown',
    shortLabel: 'Smooth Land',
    requirement: 'Smooth rooftop runway landing',
    bonus: 750,
    check: (mission, plane) => !mission.route.finishOnRunway || plane.smoothLanding,
  },
  'express-sprint': {
    id: 'express-sprint',
    name: 'Express Rush',
    shortLabel: 'Beat Par -10s',
    requirement: 'Finish 10s faster than Par Time',
    bonus: 800,
    check: (mission, _plane, parTime) => mission.elapsed <= (parTime || mission.route.parTime) - 10,
  },
  'thermal-soarer': {
    id: 'thermal-soarer',
    name: 'Steam Rider',
    shortLabel: 'Thermal >=8s',
    requirement: 'Ride steam thermals for >=8s',
    bonus: 600,
    check: (mission) => mission.thermalSeconds >= 8,
  },
  'clean-wings': {
    id: 'clean-wings',
    name: 'Clean Paper',
    shortLabel: '0 Hazards',
    requirement: 'Zero kite or laundry snags',
    bonus: 550,
    check: (mission) => mission.hazardHits === 0,
  },
};

export const DELIVERY_CONTRACT_LIST = Object.values(DELIVERY_CONTRACTS);

export const DELIVERY_FEATS = [
  { id: 'first-delivery', name: 'First Morning Bento', desc: 'Complete your first rooftop delivery route.' },
  { id: 's-rank-chef', name: 'Michelin Origami', desc: 'Earn an S Grade on any delivery route.' },
  { id: 'contract-ace', name: 'Promise Kept', desc: 'Fulfill a route delivery contract bonus.' },
  { id: 'zero-spill-master', name: 'Mirror-Calm Miso', desc: 'Finish a route with 95%+ Soup Integrity.' },
  { id: 'piping-hot', name: 'Piping Hot Lid', desc: 'Finish a route with 85%+ Bento Freshness.' },
  { id: 'thermal-hawk', name: 'Bathhouse Hawk', desc: 'Ride rising steam thermals for 15s in one flight.' },
  { id: 'pigeon-whisperer', name: 'Rooftop Scatter', desc: 'Scatter 3+ pigeon flocks during a delivery.' },
  { id: 'silk-runway', name: 'Feather Touchdown', desc: 'Make a smooth landing on Bento Kitchen Runway.' },
  { id: 'express-courier', name: 'Morning Bullet', desc: 'Beat a route Par Time by 15 seconds or more.' },
  { id: 'crosswind-tamer', name: 'Crosswind Tamer', desc: 'Complete a delivery in Golden Crosswind weather.' },
  { id: 'old-town-local', name: 'Old Town Regular', desc: 'Complete 3 Old Town Rooftops routes.' },
  { id: 'river-runner', name: 'Canal Skimmer', desc: 'Complete 3 River Market routes.' },
  { id: 'onsen-soarer', name: 'Chimney Climber', desc: 'Complete 3 Bathhouse Hill routes.' },
  { id: 'lantern-ace', name: 'Lantern Festival Ace', desc: 'Complete 3 Lantern Quarter routes.' },
  { id: 'fold-collector', name: 'Master Folder', desc: 'Complete routes using 3 different paper-plane folds.' },
  { id: 'grand-courier', name: 'Golden Dawn Legend', desc: 'Complete 12+ delivery routes across the city.' },
];

const CORE_ROUTES = [
  // ==================== DISTRICT I: OLD TOWN ROOFTOPS ====================
  {
    id: 'old-town-1',
    districtId: 'old-town',
    neighbourhood: 'Ramen Alley',
    name: 'Morning Miso Express',
    bentoItem: 'Salmon & Hot Miso Bento',
    difficulty: 'Easy',
    weatherId: 'calm-dawn',
    contractId: 'keep-soup-hot',
    parTime: 65,
    description: 'Glide off Bento Kitchen Roof through Old Town ramen alleys and glide back over the river terrace.',
    launch: { x: 0, y: 66, z: -90, yaw: 0.08, speed: 30 },
    finishOnRunway: true,
    rings: [
      { x: 18, y: 58, z: 120, label: 'Ramen Alley Gate' },
      { x: 75, y: 64, z: 310, label: 'Clocktower Eaves' },
      { x: -35, y: 74, z: 450, label: 'Water Tower Arch' },
      { x: -165, y: 68, z: 270, label: 'Indigo Gable Run' },
      { x: -75, y: 56, z: 80, label: 'Kitchen Approach' },
    ],
    routeThermals: [
      { x: 48, z: 225, radius: 34, strength: 13.0, height: 128, kind: 'ramen' },
      { x: -115, z: 365, radius: 36, strength: 14.0, height: 138, kind: 'laundry' },
      { x: -110, z: 150, radius: 32, strength: 11.5, height: 115, kind: 'ramen' },
    ],
  },
  {
    id: 'old-town-2',
    districtId: 'old-town',
    neighbourhood: 'Clocktower Eaves',
    name: 'Noodle Steam Loop',
    bentoItem: 'Pork Tonkotsu & Tamago',
    difficulty: 'Easy',
    weatherId: 'morning-breeze',
    contractId: 'thermal-soarer',
    parTime: 78,
    description: 'Ride two bustling ramen-stall thermals to clear the tall water tower before diving home.',
    launch: { x: 0, y: 64, z: -95, yaw: -0.14, speed: 29 },
    finishOnRunway: true,
    rings: [
      { x: -70, y: 56, z: 95, label: 'West Alley Vent' },
      { x: -185, y: 76, z: 245, label: 'Cedar Water Tower' },
      { x: -95, y: 92, z: 435, label: 'High Gable Crest' },
      { x: 95, y: 78, z: 390, label: 'East Tiled Ridge' },
      { x: 130, y: 62, z: 195, label: 'Baker Courtyard' },
      { x: 20, y: 52, z: 35, label: 'Runway Threshold' },
    ],
    routeThermals: [
      { x: -145, z: 175, radius: 36, strength: 14.5, height: 142, kind: 'ramen' },
      { x: -140, z: 345, radius: 38, strength: 16.0, height: 152, kind: 'bathhouse' },
      { x: 120, z: 295, radius: 34, strength: 12.0, height: 125, kind: 'laundry' },
    ],
  },
  {
    id: 'old-town-3',
    districtId: 'old-town',
    neighbourhood: 'Indigo Gable Row',
    name: 'Rooftop Bell Sprint',
    bentoItem: 'Matcha Soba & Tempura',
    difficulty: 'Medium',
    weatherId: 'steamy-gusts',
    contractId: 'zero-spill',
    parTime: 82,
    description: 'Weave tightly through Old Town laundry lines while keeping your soba broth unspilled.',
    launch: { x: 0, y: 70, z: -90, yaw: 0.25, speed: 31 },
    finishOnRunway: true,
    rings: [
      { x: 95, y: 58, z: 90, label: 'Bell Pavilion' },
      { x: 205, y: 54, z: 270, label: 'Riverbank Overlook' },
      { x: 65, y: 74, z: 470, label: 'North Gate Lantern' },
      { x: -120, y: 84, z: 410, label: 'Soba Chimney' },
      { x: -235, y: 68, z: 170, label: 'West Laundry Gap' },
      { x: -85, y: 55, z: 10, label: 'Home Roof Turn' },
    ],
    routeThermals: [
      { x: 155, z: 190, radius: 34, strength: 13.5, height: 130, kind: 'ramen' },
      { x: -20, z: 445, radius: 38, strength: 16.5, height: 155, kind: 'bathhouse' },
      { x: -195, z: 280, radius: 35, strength: 13.0, height: 135, kind: 'laundry' },
    ],
  },

  // ==================== DISTRICT II: RIVER MARKET ====================
  {
    id: 'river-market-1',
    districtId: 'river-market',
    neighbourhood: 'Fishmonger Arch',
    name: 'Three Bridges Run',
    bentoItem: 'Grilled Unagi & Rice',
    difficulty: 'Easy',
    weatherId: 'calm-dawn',
    contractId: 'clean-wings',
    parTime: 84,
    description: 'Cross the sunlit river channel, skimming three arched stone bridges and dockside kettle plumes.',
    launch: { x: 140, y: 64, z: -180, yaw: 0.42, speed: 30 },
    finishOnRunway: false,
    rings: [
      { x: 270, y: 46, z: -40, label: 'South Stone Bridge' },
      { x: 350, y: 42, z: 160, label: 'Fish Market Arch' },
      { x: 470, y: 58, z: 320, label: 'East Dock Warehouses' },
      { x: 355, y: 48, z: 455, label: 'Middle Willow Bridge' },
      { x: 235, y: 62, z: 285, label: 'Canal Tea Roof' },
      { x: 315, y: 50, z: 75, label: 'Harbor Pier Finish' },
    ],
    routeThermals: [
      { x: 405, z: 245, radius: 36, strength: 14.0, height: 138, kind: 'ramen' },
      { x: 290, z: 375, radius: 36, strength: 13.0, height: 130, kind: 'laundry' },
      { x: 370, z: 50, radius: 34, strength: 12.5, height: 120, kind: 'ramen' },
    ],
  },
  {
    id: 'river-market-2',
    districtId: 'river-market',
    neighbourhood: 'Spice Arcade',
    name: 'Fishmonger Thermal Glide',
    bentoItem: 'Chirashi & Clam Broth',
    difficulty: 'Medium',
    weatherId: 'morning-breeze',
    contractId: 'keep-soup-hot',
    parTime: 90,
    description: 'Bank smoothly along the glittering eastern docks and climb back over the market awnings.',
    launch: { x: 260, y: 68, z: -220, yaw: 0.35, speed: 31 },
    finishOnRunway: false,
    rings: [
      { x: 380, y: 50, z: -50, label: 'South Wharf Crane' },
      { x: 545, y: 58, z: 120, label: 'Spice Arcade' },
      { x: 640, y: 74, z: 330, label: 'East Hill Pagoda' },
      { x: 485, y: 66, z: 495, label: 'Canal Lock Gate' },
      { x: 335, y: 45, z: 345, label: 'River Skim Hoop' },
      { x: 420, y: 54, z: 145, label: 'Market Bell Finish' },
    ],
    routeThermals: [
      { x: 470, z: 45, radius: 36, strength: 14.0, height: 140, kind: 'ramen' },
      { x: 590, z: 225, radius: 40, strength: 16.5, height: 155, kind: 'bathhouse' },
      { x: 400, z: 420, radius: 35, strength: 13.0, height: 130, kind: 'laundry' },
    ],
  },
  {
    id: 'river-market-3',
    districtId: 'river-market',
    neighbourhood: 'Willow Bridge Docks',
    name: 'Bridge-to-Roof Express',
    bentoItem: 'Teriyaki Chicken Deluxe',
    difficulty: 'Hard',
    weatherId: 'golden-crosswind',
    contractId: 'gentle-landing',
    parTime: 96,
    description: 'Fight the valley crosswind down the river gorge, then climb a roaring kettle thermal back to Bento Roof.',
    launch: { x: 340, y: 66, z: 520, yaw: 3.1, speed: 30 },
    finishOnRunway: true,
    rings: [
      { x: 355, y: 46, z: 340, label: 'North Bridge Span' },
      { x: 430, y: 54, z: 150, label: 'Crosswind Wharf' },
      { x: 315, y: 44, z: -40, label: 'Lower Rapids Ring' },
      { x: 185, y: 62, z: -155, label: 'South Terraces' },
      { x: 55, y: 58, z: -195, label: 'Runway Final Turn' },
    ],
    routeThermals: [
      { x: 395, z: 240, radius: 36, strength: 14.5, height: 142, kind: 'ramen' },
      { x: 255, z: -105, radius: 40, strength: 17.0, height: 155, kind: 'bathhouse' },
    ],
  },

  // ==================== DISTRICT III: BATHHOUSE HILL ====================
  {
    id: 'bathhouse-hill-1',
    districtId: 'bathhouse-hill',
    neighbourhood: 'Cedar Chimney Crown',
    name: 'Cedar Chimney Climb',
    bentoItem: 'Ginger Pork & Onsen Egg',
    difficulty: 'Medium',
    weatherId: 'calm-dawn',
    contractId: 'thermal-soarer',
    parTime: 92,
    description: 'Spiral upward in towering bathhouse steam columns to reach the highest hilltop pavilions.',
    launch: { x: -160, y: 74, z: 180, yaw: -0.65, speed: 29 },
    finishOnRunway: false,
    rings: [
      { x: -310, y: 84, z: 320, label: 'Lower Steam Terrace' },
      { x: -455, y: 106, z: 465, label: 'Cedar Chimney Crown' },
      { x: -585, y: 124, z: 620, label: 'Summit Bathhouse' },
      { x: -420, y: 112, z: 750, label: 'Pine Ridge View' },
      { x: -255, y: 94, z: 615, label: 'Hot Spring Eaves' },
      { x: -290, y: 82, z: 410, label: 'Hilltop Tea Landing' },
    ],
    routeThermals: [
      { x: -375, z: 390, radius: 44, strength: 17.5, height: 185, kind: 'bathhouse' },
      { x: -525, z: 540, radius: 46, strength: 19.0, height: 205, kind: 'bathhouse' },
      { x: -335, z: 690, radius: 40, strength: 15.0, height: 175, kind: 'bathhouse' },
    ],
  },
  {
    id: 'bathhouse-hill-2',
    districtId: 'bathhouse-hill',
    neighbourhood: 'Grand Onsen Ridge',
    name: 'Onsen Ridge Soar',
    bentoItem: 'Katsu Curry & Pickles',
    difficulty: 'Hard',
    weatherId: 'steamy-gusts',
    contractId: 'zero-spill',
    parTime: 98,
    description: 'Harness gusty hillside updrafts along the terraced cliffs and thread the twin bathhouse stacks.',
    launch: { x: -240, y: 95, z: 220, yaw: -0.78, speed: 30 },
    finishOnRunway: false,
    rings: [
      { x: -420, y: 102, z: 350, label: 'West Terrace Gate' },
      { x: -640, y: 124, z: 480, label: 'Cliffside Laundry' },
      { x: -720, y: 138, z: 695, label: 'Grand Onsen Roof' },
      { x: -510, y: 130, z: 855, label: 'North Ridge Shrine' },
      { x: -300, y: 104, z: 730, label: 'Cloud Steps Ring' },
      { x: -380, y: 96, z: 515, label: 'Steam Plaza Finish' },
    ],
    routeThermals: [
      { x: -535, z: 415, radius: 45, strength: 18.0, height: 195, kind: 'bathhouse' },
      { x: -685, z: 590, radius: 48, strength: 19.5, height: 215, kind: 'bathhouse' },
      { x: -410, z: 795, radius: 42, strength: 16.0, height: 190, kind: 'bathhouse' },
    ],
  },
  {
    id: 'bathhouse-hill-3',
    districtId: 'bathhouse-hill',
    neighbourhood: 'Pine Shrine Cliff',
    name: 'Hilltop to Kitchen Dive',
    bentoItem: 'Steaming Ramen & Gyoza',
    difficulty: 'Hard',
    weatherId: 'morning-breeze',
    contractId: 'gentle-landing',
    parTime: 94,
    description: 'Launch high from Bathhouse Summit and descend through canyon roofs all the way onto home runway.',
    launch: { x: -560, y: 145, z: 640, yaw: 2.35, speed: 30 },
    finishOnRunway: true,
    rings: [
      { x: -425, y: 122, z: 505, label: 'Upper Chimney Drop' },
      { x: -285, y: 98, z: 365, label: 'Terrace Cascade' },
      { x: -165, y: 78, z: 205, label: 'Old Town Overpass' },
      { x: -95, y: 64, z: 35, label: 'South Spire Bend' },
      { x: -25, y: 54, z: -165, label: 'Final Alignment' },
    ],
    routeThermals: [
      { x: -350, z: 430, radius: 40, strength: 15.5, height: 175, kind: 'bathhouse' },
      { x: -135, z: 120, radius: 36, strength: 13.5, height: 135, kind: 'ramen' },
    ],
  },

  // ==================== DISTRICT IV: LANTERN QUARTER ====================
  {
    id: 'lantern-quarter-1',
    districtId: 'lantern-quarter',
    neighbourhood: 'Vermilion Eaves',
    name: 'Vermilion Eaves Circuit',
    bentoItem: 'Festival Sushi & Dashi',
    difficulty: 'Medium',
    weatherId: 'morning-breeze',
    contractId: 'clean-wings',
    parTime: 88,
    description: 'Glide beneath glowing festival lantern garlands and dodge morning kites above the tea houses.',
    launch: { x: 110, y: 84, z: 470, yaw: 0.45, speed: 30 },
    finishOnRunway: false,
    rings: [
      { x: 245, y: 82, z: 615, label: 'Lantern Archway' },
      { x: 435, y: 88, z: 725, label: 'Tea House Pagoda' },
      { x: 560, y: 96, z: 895, label: 'Festival Kite Crest' },
      { x: 350, y: 92, z: 980, label: 'Vermilion Ridge' },
      { x: 165, y: 84, z: 830, label: 'Paper Craft Roof' },
      { x: 255, y: 76, z: 660, label: 'Lantern Plaza Finish' },
    ],
    routeThermals: [
      { x: 340, z: 675, radius: 38, strength: 15.0, height: 165, kind: 'laundry' },
      { x: 495, z: 815, radius: 40, strength: 16.5, height: 178, kind: 'ramen' },
      { x: 255, z: 910, radius: 38, strength: 15.5, height: 170, kind: 'laundry' },
    ],
  },
  {
    id: 'lantern-quarter-2',
    districtId: 'lantern-quarter',
    neighbourhood: 'Festival Kite Crest',
    name: 'Kite-Wind Slalom',
    bentoItem: 'Braised Duck & Lotus Bento',
    difficulty: 'Hard',
    weatherId: 'golden-crosswind',
    contractId: 'express-sprint',
    parTime: 96,
    description: 'High-altitude wind-shear weaving between dragon kites, fluttering banners, and narrow lantern hoops.',
    launch: { x: 190, y: 96, z: 520, yaw: 0.62, speed: 32 },
    finishOnRunway: false,
    rings: [
      { x: 380, y: 88, z: 635, label: 'Wind Sock Gate' },
      { x: 610, y: 96, z: 740, label: 'East Kite Tower' },
      { x: 685, y: 112, z: 945, label: 'Temple Bell Spire' },
      { x: 455, y: 108, z: 1045, label: 'North Lantern Span' },
      { x: 215, y: 92, z: 930, label: 'Laundry Canyon' },
      { x: 310, y: 82, z: 740, label: 'Shrine Courtyard Finish' },
    ],
    routeThermals: [
      { x: 495, z: 690, radius: 38, strength: 16.0, height: 175, kind: 'laundry' },
      { x: 650, z: 845, radius: 42, strength: 17.5, height: 188, kind: 'bathhouse' },
      { x: 330, z: 990, radius: 40, strength: 16.0, height: 180, kind: 'ramen' },
    ],
  },
  {
    id: 'lantern-quarter-3',
    districtId: 'lantern-quarter',
    neighbourhood: 'Tea House Pagoda',
    name: 'Grand Golden Morning Tour',
    bentoItem: 'Imperial Eight-Treasure Bento',
    difficulty: 'Master',
    weatherId: 'steamy-gusts',
    contractId: 'gentle-landing',
    parTime: 128,
    description: 'The ultimate four-district delivery: Lantern Quarter to Bathhouse Hill, across River Market, and home to Bento Roof!',
    launch: { x: 290, y: 104, z: 760, yaw: -1.1, speed: 32 },
    finishOnRunway: true,
    rings: [
      { x: 60, y: 98, z: 830, label: 'Lantern West Arch' },
      { x: -245, y: 116, z: 740, label: 'Bathhouse East Chimney' },
      { x: -395, y: 104, z: 470, label: 'Cedar Hill Overlook' },
      { x: -120, y: 78, z: 280, label: 'Old Town Crossing' },
      { x: 245, y: 58, z: 210, label: 'River Market Bridge' },
      { x: 145, y: 56, z: -85, label: 'Kitchen Approach Turn' },
      { x: 8, y: 50, z: -185, label: 'Grand Runway Final' },
    ],
    routeThermals: [
      { x: -95, z: 785, radius: 44, strength: 17.5, height: 195, kind: 'bathhouse' },
      { x: -330, z: 605, radius: 46, strength: 18.5, height: 205, kind: 'bathhouse' },
      { x: 75, z: 245, radius: 38, strength: 14.5, height: 145, kind: 'ramen' },
      { x: 195, z: 50, radius: 38, strength: 14.5, height: 145, kind: 'ramen' },
    ],
  },
];

/**
 * Data-driven route variant specifications (2 variants per core route = +24 routes, 36 total).
 */
const VARIANT_SPECS = {
  'old-town-1': [
    {
      suffix: 4,
      name: 'Bento Kitchen Dawn Dash',
      neighbourhood: 'Bento Kitchen Roof',
      bentoItem: 'Sesame Onigiri & Dashi',
      difficulty: 'Easy',
      weatherId: 'morning-breeze',
      contractId: 'express-sprint',
      parDelta: -6,
      altOffset: -4,
      shiftX: 18,
      shiftZ: 12,
      extraRing: { x: -20, y: 66, z: 265, label: 'Alley Lantern Midgate' },
      thermalBoost: 1.08,
    },
    {
      suffix: 5,
      name: 'High Gable Steam Spiral',
      neighbourhood: 'Indigo Gable Row',
      bentoItem: 'Yuzu Ramen & Chashu',
      difficulty: 'Medium',
      weatherId: 'steamy-gusts',
      contractId: 'thermal-soarer',
      parDelta: 10,
      altOffset: 16,
      shiftX: -24,
      shiftZ: 25,
      extraRing: { x: 25, y: 88, z: 385, label: 'Upper Chimney Crest' },
      thermalBoost: 1.25,
    },
  ],
  'old-town-2': [
    {
      suffix: 6,
      name: 'Clocktower Zero-Spill Run',
      neighbourhood: 'Clocktower Eaves',
      bentoItem: 'Tofu Miso & Pickled Plum',
      difficulty: 'Medium',
      weatherId: 'calm-dawn',
      contractId: 'zero-spill',
      parDelta: 4,
      altOffset: 8,
      shiftX: 20,
      shiftZ: -15,
      extraRing: { x: 15, y: 84, z: 310, label: 'Belfry Overpass' },
      thermalBoost: 1.12,
    },
    {
      suffix: 7,
      name: 'Crosswind Baker Relay',
      neighbourhood: 'Ramen Alley',
      bentoItem: 'Melonpan & Corn Potage',
      difficulty: 'Hard',
      weatherId: 'golden-crosswind',
      contractId: 'gentle-landing',
      parDelta: 8,
      altOffset: 4,
      shiftX: -18,
      shiftZ: 18,
      extraRing: { x: 110, y: 70, z: 110, label: 'East Courtyard Drop' },
      thermalBoost: 1.18,
    },
  ],
  'old-town-3': [
    {
      suffix: 8,
      name: 'Laundry Canyon Thread',
      neighbourhood: 'Indigo Gable Row',
      bentoItem: 'Cold Buckwheat & Dipping Broth',
      difficulty: 'Hard',
      weatherId: 'morning-breeze',
      contractId: 'clean-wings',
      parDelta: 2,
      altOffset: -6,
      shiftX: -16,
      shiftZ: -12,
      extraRing: { x: -165, y: 74, z: 290, label: 'Clothesline Arch' },
      thermalBoost: 1.1,
    },
    {
      suffix: 9,
      name: 'Old Town Grand Thermal Loop',
      neighbourhood: 'Bento Kitchen Roof',
      bentoItem: 'Wagyu Sukiyaki Bento',
      difficulty: 'Master',
      weatherId: 'steamy-gusts',
      contractId: 'keep-soup-hot',
      parDelta: 12,
      altOffset: 18,
      shiftX: 26,
      shiftZ: 28,
      extraRing: { x: -60, y: 96, z: 510, label: 'Old Town High Beacon' },
      thermalBoost: 1.28,
    },
  ],
  'river-market-1': [
    {
      suffix: 4,
      name: 'South Wharf Broth Run',
      neighbourhood: 'South Stone Wharf',
      bentoItem: 'Mackerel & Ginger Soup',
      difficulty: 'Easy',
      weatherId: 'morning-breeze',
      contractId: 'keep-soup-hot',
      parDelta: -4,
      altOffset: 6,
      shiftX: 24,
      shiftZ: -18,
      extraRing: { x: 390, y: 54, z: 240, label: 'Kettle Pier Hoop' },
      thermalBoost: 1.15,
    },
    {
      suffix: 5,
      name: 'Canal Express Skim',
      neighbourhood: 'Fishmonger Arch',
      bentoItem: 'Sashimi & Clear Dashi',
      difficulty: 'Medium',
      weatherId: 'steamy-gusts',
      contractId: 'express-sprint',
      parDelta: -8,
      altOffset: -4,
      shiftX: -14,
      shiftZ: 22,
      extraRing: { x: 295, y: 44, z: 375, label: 'Low Arch Skim' },
      thermalBoost: 1.12,
    },
  ],
  'river-market-2': [
    {
      suffix: 6,
      name: 'Spice Arcade Cloud Climb',
      neighbourhood: 'Spice Arcade',
      bentoItem: 'Spiced Curry Udon Bento',
      difficulty: 'Medium',
      weatherId: 'calm-dawn',
      contractId: 'thermal-soarer',
      parDelta: 8,
      altOffset: 16,
      shiftX: 30,
      shiftZ: 20,
      extraRing: { x: 585, y: 86, z: 230, label: 'East Terrace Plume' },
      thermalBoost: 1.26,
    },
    {
      suffix: 7,
      name: 'Dockside Gale Balance',
      neighbourhood: 'Willow Bridge Docks',
      bentoItem: 'Clam Chowder & Rice Ball',
      difficulty: 'Hard',
      weatherId: 'golden-crosswind',
      contractId: 'zero-spill',
      parDelta: 6,
      altOffset: 8,
      shiftX: -22,
      shiftZ: -16,
      extraRing: { x: 460, y: 60, z: 245, label: 'Windward Crane' },
      thermalBoost: 1.2,
    },
  ],
  'river-market-3': [
    {
      suffix: 8,
      name: 'River Gorge Silk Return',
      neighbourhood: 'South Stone Wharf',
      bentoItem: 'Glazed Eel & Tamago',
      difficulty: 'Hard',
      weatherId: 'morning-breeze',
      contractId: 'gentle-landing',
      parDelta: 4,
      altOffset: 10,
      shiftX: 16,
      shiftZ: -20,
      extraRing: { x: 240, y: 58, z: -115, label: 'South Arch Approach' },
      thermalBoost: 1.18,
    },
    {
      suffix: 9,
      name: 'Harbor Master Storm Relay',
      neighbourhood: 'Fishmonger Arch',
      bentoItem: 'King Crab & Miso Feast',
      difficulty: 'Master',
      weatherId: 'golden-crosswind',
      contractId: 'clean-wings',
      parDelta: 10,
      altOffset: 14,
      shiftX: 28,
      shiftZ: 18,
      extraRing: { x: 375, y: 66, z: 45, label: 'Crosswind Bell Tower' },
      thermalBoost: 1.28,
    },
  ],
  'bathhouse-hill-1': [
    {
      suffix: 4,
      name: 'Lower Steam Steps Ascent',
      neighbourhood: 'Lower Steam Steps',
      bentoItem: 'Onsen Egg & Pork Rice',
      difficulty: 'Medium',
      weatherId: 'steamy-gusts',
      contractId: 'thermal-soarer',
      parDelta: 6,
      altOffset: 12,
      shiftX: -24,
      shiftZ: 20,
      extraRing: { x: -495, y: 126, z: 545, label: 'Twin Stack Updraft' },
      thermalBoost: 1.24,
    },
    {
      suffix: 5,
      name: 'Cedar Stack Broth Delivery',
      neighbourhood: 'Cedar Chimney Crown',
      bentoItem: 'Steamed Dumplings & Broth',
      difficulty: 'Hard',
      weatherId: 'morning-breeze',
      contractId: 'zero-spill',
      parDelta: 4,
      altOffset: 6,
      shiftX: 18,
      shiftZ: -18,
      extraRing: { x: -340, y: 100, z: 525, label: 'Cedar Balcony Ring' },
      thermalBoost: 1.15,
    },
  ],
  'bathhouse-hill-2': [
    {
      suffix: 6,
      name: 'Summit Shrine Thermal Crest',
      neighbourhood: 'Grand Onsen Ridge',
      bentoItem: 'Roasted Chestnut & Soba',
      difficulty: 'Hard',
      weatherId: 'calm-dawn',
      contractId: 'keep-soup-hot',
      parDelta: 10,
      altOffset: 16,
      shiftX: -30,
      shiftZ: 24,
      extraRing: { x: -620, y: 146, z: 785, label: 'High Pine Shrine' },
      thermalBoost: 1.3,
    },
    {
      suffix: 7,
      name: 'Cliffside Crosswind Express',
      neighbourhood: 'Pine Shrine Cliff',
      bentoItem: 'Spicy Miso Ramen Box',
      difficulty: 'Master',
      weatherId: 'golden-crosswind',
      contractId: 'express-sprint',
      parDelta: -8,
      altOffset: 4,
      shiftX: 20,
      shiftZ: 14,
      extraRing: { x: -440, y: 118, z: 620, label: 'Gust Ridge Gate' },
      thermalBoost: 1.22,
    },
  ],
  'bathhouse-hill-3': [
    {
      suffix: 8,
      name: 'Cascade Canyon Dive',
      neighbourhood: 'Lower Steam Steps',
      bentoItem: 'Tempura Udon Express',
      difficulty: 'Medium',
      weatherId: 'calm-dawn',
      contractId: 'express-sprint',
      parDelta: -6,
      altOffset: -6,
      shiftX: 22,
      shiftZ: -15,
      extraRing: { x: -215, y: 84, z: 280, label: 'Terrace Drop Ring' },
      thermalBoost: 1.1,
    },
    {
      suffix: 9,
      name: 'Onsen Peak Runway Challenge',
      neighbourhood: 'Grand Onsen Ridge',
      bentoItem: 'Imperial Onsen Kaiseki',
      difficulty: 'Master',
      weatherId: 'golden-crosswind',
      contractId: 'gentle-landing',
      parDelta: 8,
      altOffset: 10,
      shiftX: -18,
      shiftZ: 20,
      extraRing: { x: -60, y: 60, z: -75, label: 'Runway Crosswind Gate' },
      thermalBoost: 1.24,
    },
  ],
  'lantern-quarter-1': [
    {
      suffix: 4,
      name: 'Paper Craft Terrace Glide',
      neighbourhood: 'Paper Craft Terrace',
      bentoItem: 'Matcha Sweets & Osuimono',
      difficulty: 'Medium',
      weatherId: 'calm-dawn',
      contractId: 'zero-spill',
      parDelta: 4,
      altOffset: 8,
      shiftX: -20,
      shiftZ: 16,
      extraRing: { x: 350, y: 94, z: 810, label: 'Origami Guild Roof' },
      thermalBoost: 1.16,
    },
    {
      suffix: 5,
      name: 'Tea House Morning Rush',
      neighbourhood: 'Tea House Pagoda',
      bentoItem: 'Roasted Green Tea & Bento',
      difficulty: 'Hard',
      weatherId: 'steamy-gusts',
      contractId: 'express-sprint',
      parDelta: -8,
      altOffset: -4,
      shiftX: 24,
      shiftZ: -14,
      extraRing: { x: 465, y: 90, z: 805, label: 'Pagoda Eaves Dash' },
      thermalBoost: 1.2,
    },
  ],
  'lantern-quarter-2': [
    {
      suffix: 6,
      name: 'Dragon Kite Dodge',
      neighbourhood: 'Festival Kite Crest',
      bentoItem: 'Braised Pork Belly Bento',
      difficulty: 'Hard',
      weatherId: 'morning-breeze',
      contractId: 'clean-wings',
      parDelta: 6,
      altOffset: 12,
      shiftX: 26,
      shiftZ: 22,
      extraRing: { x: 540, y: 112, z: 845, label: 'High Kite Corridor' },
      thermalBoost: 1.22,
    },
    {
      suffix: 7,
      name: 'Vermilion Sky Lantern Climb',
      neighbourhood: 'Vermilion Eaves',
      bentoItem: 'Festival Red-Snapper Box',
      difficulty: 'Master',
      weatherId: 'steamy-gusts',
      contractId: 'thermal-soarer',
      parDelta: 12,
      altOffset: 18,
      shiftX: -24,
      shiftZ: 26,
      extraRing: { x: 345, y: 118, z: 925, label: 'Sky Lantern Spire' },
      thermalBoost: 1.32,
    },
  ],
  'lantern-quarter-3': [
    {
      suffix: 8,
      name: 'Four-District Hot Broth Tour',
      neighbourhood: 'Paper Craft Terrace',
      bentoItem: 'Shogun Hotpot Bento',
      difficulty: 'Master',
      weatherId: 'morning-breeze',
      contractId: 'keep-soup-hot',
      parDelta: 8,
      altOffset: 10,
      shiftX: 22,
      shiftZ: 14,
      extraRing: { x: 75, y: 74, z: 120, label: 'Central Bridge Overpass' },
      thermalBoost: 1.24,
    },
    {
      suffix: 9,
      name: 'Golden Dawn Legend Circuit',
      neighbourhood: 'Festival Kite Crest',
      bentoItem: 'Grand Emperor Bento Box',
      difficulty: 'Master',
      weatherId: 'golden-crosswind',
      contractId: 'zero-spill',
      parDelta: 14,
      altOffset: 14,
      shiftX: -20,
      shiftZ: -16,
      extraRing: { x: -160, y: 92, z: 540, label: 'Bathhouse Valley Gate' },
      thermalBoost: 1.3,
    },
  ],
};

/**
 * Balance tables scaling par times and grading across the 4 districts and 5 paper-plane folds:
 * - Reference aircraft: Origami Dart (cruise 29.5 m/s, glide 17.0:1).
 * - Par time = (3D path length / reference speed) * districtPace * difficultyPace
 *              + vertical climb thermal allowance + runway approach allowance.
 * - Fold-adjusted par time fairly accounts for each fold's cruiseSpeed and glideRatio.
 */
export const DISTRICT_BALANCE = {
  'old-town': { tier: 1, paceMult: 1.32, ringBand: [5, 7], climbSecPerM: 0.24 },
  'river-market': { tier: 2, paceMult: 1.28, ringBand: [6, 7], climbSecPerM: 0.25 },
  'bathhouse-hill': { tier: 3, paceMult: 1.30, ringBand: [6, 7], climbSecPerM: 0.30 },
  'lantern-quarter': { tier: 4, paceMult: 1.24, ringBand: [6, 8], climbSecPerM: 0.26 },
};

const DIFFICULTY_PACE = {
  Easy: 1.08,
  Medium: 1.02,
  Hard: 0.96,
  Master: 0.92,
};

const REFERENCE_CRUISE_SPEED = 29.5;
const REFERENCE_GLIDE_RATIO = 17.0;

/**
 * Computes true 3D route length, total climb meters, and balanced baseline parTime.
 */
export function computeRouteMetrics(route) {
  let pathLengthM = 0;
  let totalClimbM = 0;
  let prev = { x: route.launch.x, y: route.launch.y, z: route.launch.z };

  for (const ring of route.rings) {
    const dx = ring.x - prev.x;
    const dy = ring.y - prev.y;
    const dz = ring.z - prev.z;
    pathLengthM += Math.hypot(dx, dy, dz);
    if (dy > 0) totalClimbM += dy;
    prev = ring;
  }

  // Add return leg to Bento Kitchen Runway (0, 28, -40) when runway landing is required
  if (route.finishOnRunway) {
    pathLengthM += Math.hypot(0 - prev.x, 28 - prev.y, -40 - prev.z);
  }

  const distBal = DISTRICT_BALANCE[route.districtId] || DISTRICT_BALANCE['old-town'];
  const diffMult = DIFFICULTY_PACE[route.difficulty] || 1.0;
  const baseFlightSec = pathLengthM / REFERENCE_CRUISE_SPEED;
  const climbAllowance = totalClimbM * distBal.climbSecPerM;
  const runwayAllowance = route.finishOnRunway ? 8 : 3;
  const ringTurnAllowance = route.rings.length * 1.4;

  const balancedPar = Math.round(
    (baseFlightSec + climbAllowance + ringTurnAllowance) * distBal.paceMult * diffMult + runwayAllowance,
  );

  return {
    pathLengthM: Math.round(pathLengthM),
    totalClimbM: Math.round(totalClimbM),
    parTime: Math.max(46, balancedPar),
  };
}

/**
 * Adjusts a route's par time for the selected paper-plane fold's cruise speed and glide ratio
 * so slower high-glide soarers and swift speedster folds are graded fairly.
 */
export function getFoldAdjustedParTime(route, fold) {
  const basePar = route.parTime || 75;
  if (!fold) return basePar;
  const speedRatio = REFERENCE_CRUISE_SPEED / Math.max(20, fold.cruiseSpeed || REFERENCE_CRUISE_SPEED);
  const glideEdge = (REFERENCE_GLIDE_RATIO - (fold.glideRatio || REFERENCE_GLIDE_RATIO)) * 0.008;
  const factor = Math.max(0.86, Math.min(1.18, speedRatio * 0.65 + 0.35 + glideEdge));
  return Math.max(42, Math.round(basePar * factor));
}

function buildAllRoutes() {
  const byDistrict = {
    'old-town': [],
    'river-market': [],
    'bathhouse-hill': [],
    'lantern-quarter': [],
  };

  for (const core of CORE_ROUTES) {
    byDistrict[core.districtId].push(core);
    const variants = VARIANT_SPECS[core.id] || [];
    for (const v of variants) {
      const rings = core.rings.map((r, idx) => ({
        x: Math.round(r.x + v.shiftX * (idx % 2 === 0 ? 1 : -0.65)),
        y: Math.max(40, Math.round(r.y + v.altOffset)),
        z: Math.round(r.z + v.shiftZ * (idx % 2 === 0 ? 0.8 : -0.5)),
        label: r.label,
      }));
      if (v.extraRing) {
        const insertAt = Math.min(2, rings.length);
        rings.splice(insertAt, 0, { ...v.extraRing });
      }
      const routeThermals = core.routeThermals.map((t) => ({
        ...t,
        x: Math.round(t.x + v.shiftX * 0.45),
        z: Math.round(t.z + v.shiftZ * 0.45),
        strength: Number((t.strength * v.thermalBoost).toFixed(1)),
        height: Math.round(t.height + Math.max(0, v.altOffset)),
      }));
      byDistrict[core.districtId].push({
        id: `${core.districtId}-${v.suffix}`,
        districtId: core.districtId,
        neighbourhood: v.neighbourhood,
        name: v.name,
        bentoItem: v.bentoItem,
        difficulty: v.difficulty,
        weatherId: v.weatherId,
        contractId: v.contractId,
        parTime: Math.max(48, core.parTime + v.parDelta),
        description: `${core.description} Contract: ${DELIVERY_CONTRACTS[v.contractId].requirement}.`,
        launch: {
          ...core.launch,
          y: core.launch.y + Math.max(0, Math.round(v.altOffset * 0.6)),
        },
        finishOnRunway: core.finishOnRunway,
        rings,
        routeThermals,
      });
    }
  }

  const ordered = [
    ...byDistrict['old-town'],
    ...byDistrict['river-market'],
    ...byDistrict['bathhouse-hill'],
    ...byDistrict['lantern-quarter'],
  ];

  return ordered.map((route, i) => {
    const metrics = computeRouteMetrics(route);
    return {
      ...route,
      index: i + 1,
      pathLengthM: metrics.pathLengthM,
      totalClimbM: metrics.totalClimbM,
      parTime: metrics.parTime,
      contract: DELIVERY_CONTRACTS[route.contractId] || DELIVERY_CONTRACTS['keep-soup-hot'],
    };
  });
}

export const DELIVERY_ROUTES = buildAllRoutes();

export function getRouteById(id) {
  return DELIVERY_ROUTES.find((r) => r.id === id) || DELIVERY_ROUTES[0];
}
