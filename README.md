# BENTO THERMALS

**Golden Morning Rooftop Paper-Plane Bento Delivery**

Pilot an origami delivery glider carrying a steaming lacquered bento box across sunlit indigo rooftops. With **no engine**, you stay aloft by riding rising white steam thermals from ramen stalls, laundry vents, bathhouse chimneys, and river markets—while keeping your bank angle gentle so the miso soup doesn't spill and delivering before your bento cools!

## Content

- **4 Districts & 16 Sub-Neighbourhoods:** Old Town Rooftops (Bento Kitchen Roof, Ramen Alley, Clocktower Eaves, Indigo Gable Row), River Market (South Stone Wharf, Fishmonger Arch, Willow Bridge Docks, Spice Arcade), Bathhouse Hill (Lower Steam Steps, Cedar Chimney Crown, Grand Onsen Ridge, Pine Shrine Cliff), and Lantern Quarter (Vermilion Eaves, Tea House Pagoda, Festival Kite Crest, Paper Craft Terrace)
- **36 Delivery Routes:** 9 routes per district (12 handcrafted core routes + 24 district variants) with distinct bento menus, 5–8 vermilion rings scaled by district difficulty, physics-balanced & fold-adjusted par times, and rooftop runway finishes
- **6 Delivery Contract Kinds:** Steaming Hot (Freshness >=80%), Zero-Spill Broth (Soup >=90%), Silk Touchdown (smooth runway landing), Express Rush (beat par by 10s), Steam Rider (>=8s thermal climb), and Clean Paper (zero kite/laundry snags), tracked live in the flight HUD
- **16 Pilot Feats:** Unlockable delivery achievements tracked in local storage and awarded on the results screen
- **5 Paper-Plane Folds:** Origami Dart, Crane Glider, Swallow Fold, Bento Barge, and Imperial Phoenix — each with genuinely distinct glide ratio (`13.5:1` to `26.0:1`), wind resistance (`68%` to `145%`), thermal climb (`-6%` to `+48%`), turn agility, and soup-spill shield
- **4 Morning Wind Presets & Live Gust Forecast:** Calm Dawn, Morning Breeze, Steamy Gusts, and Golden Crosswind — scheduled directional wind gusts warn in the HUD before arrival, visibly lean rooftop flags and steam columns, and apply real crosswind roll shear and airspeed pulses
- **Thermal Strength Forecast & Next-Ring Guidance:** Steam columns are color-coded (`Light`, `Strong`, `Booming`) with rising updraft chevron arrows and lift-rate badges (`▲ +14 m/s`), paired with a live HUD `LIFT` gauge, rotating next-ring bearing arrow + distance, and live contract status
- **Zero External Assets:** Pure HTML5 Canvas 2D 3D-projected world, wooden hinoki delivery-tray cockpit dashboard with lit paper lantern lamps, and procedural WebAudio soundscape (starts only after user gesture)

## Controls

| Action | Keys / Input |
|---|---|
| **Pitch Up / Down** | `Up` / `Down` Arrows or `S` / `W` |
| **Bank Left / Right** | `Left` / `Right` Arrows or `A` / `D` |
| **Fine Rudder Yaw** | `Q` / `E` |
| **Aero Trim (No Engine)** | `Shift` = Nose-Tuck Speed Boost • `Ctrl` / `B` / `Space` = Airbrake Flare |
| **Mouse Steering** | Click & drag on the sky (or press `G` to toggle cursor steer) |
| **Camera View** | `C` — Toggle Chase / Cockpit view |
| **Pause / Resume** | `P` or `Esc` |
| **Controls & Pilot Guide** | `H` |
| **Restart Route** | `R` |
| **Mute / Unmute Audio** | `M` |

## Running Locally

Serve `game/` with any static HTTP server (or open `game/index.html` via a local dev server for ES modules):

```bash
npx serve game
```

Deterministic screenshot scenes are available via URL query parameters:
- `index.html?shot=cover`
- `index.html?shot=course`
- `index.html?shot=menu`
- `index.html?shot=results`

## License

MIT — see [LICENSE](./LICENSE).

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/loong20001018-sys/bento-thermals/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/loong20001018-sys/bento-thermals/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
