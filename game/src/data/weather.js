/**
 * Four golden-morning wind & thermal weather presets.
 * Controls base wind velocity, gust modulation, steam column lean, and haze warmth.
 */

export const WEATHER_PRESETS = [
  {
    id: 'calm-dawn',
    name: 'Calm Dawn',
    description: 'Still golden air; tall upright steam pillars ideal for learning thermal climbs.',
    windX: 1.6,
    windZ: 0.9,
    gustAmp: 0.9,
    gustPeriod: 11.0,
    thermalMult: 1.12,
    hazeRgb: [246, 192, 124],
    skyTop: '#356085',
    skyMid: '#ca835c',
    skyHorizon: '#f9c478',
    sunElevation: 0.34,
  },
  {
    id: 'morning-breeze',
    name: 'Morning Breeze',
    description: 'Steady harbor breeze leaning bathhouse steam eastward across the gables.',
    windX: 4.2,
    windZ: 1.4,
    gustAmp: 2.1,
    gustPeriod: 8.5,
    thermalMult: 1.04,
    hazeRgb: [243, 184, 114],
    skyTop: '#30577b',
    skyMid: '#c67852',
    skyHorizon: '#f6b868',
    sunElevation: 0.31,
  },
  {
    id: 'steamy-gusts',
    name: 'Steamy Gusts',
    description: 'Booming updrafts from busy breakfast kitchens paired with lively rooftop gusts.',
    windX: -3.8,
    windZ: 2.9,
    gustAmp: 3.6,
    gustPeriod: 6.4,
    thermalMult: 1.32,
    hazeRgb: [248, 200, 142],
    skyTop: '#3e6889',
    skyMid: '#d5936a',
    skyHorizon: '#fce0a2',
    sunElevation: 0.37,
  },
  {
    id: 'golden-crosswind',
    name: 'Golden Crosswind',
    description: 'Crisp valley crosswind whipping flags and river mist — master-class soup control.',
    windX: 6.0,
    windZ: -2.4,
    gustAmp: 4.2,
    gustPeriod: 5.5,
    thermalMult: 1.15,
    hazeRgb: [238, 174, 108],
    skyTop: '#2c4c6e',
    skyMid: '#be6c4c',
    skyHorizon: '#f3aa5d',
    sunElevation: 0.27,
  },
];

export function getWeatherById(id) {
  return WEATHER_PRESETS.find((w) => w.id === id) || WEATHER_PRESETS[0];
}
