/**
 * Interactive UI overlays for Bento Thermals:
 * - Title & Mission/Fold/Weather Select menu (with explicit content counts)
 * - Delivery Results breakdown over the live flying scene
 * - Pause menu & Controls/Thermal Help guide
 */

import { GAME_SUBTITLE, GAME_TITLE } from '../constants.js';
import { DISTRICTS, TOTAL_NEIGHBOURHOODS, getDistrictById } from '../data/districts.js';
import { PAPER_FOLDS } from '../data/folds.js';
import {
  DELIVERY_CONTRACT_LIST,
  DELIVERY_FEATS,
  DELIVERY_ROUTES,
} from '../data/routes.js';
import { WEATHER_PRESETS } from '../data/weather.js';
import { isFoldUnlocked } from '../sim/mission-state.js';

export function createOverlayManager(rootEl, actions) {
  let activeDistrictId = 'old-town';

  function render(state) {
    const { mode, route, fold, weather, progress, mission, helpOpen, muted } = state;

    if (helpOpen) {
      rootEl.innerHTML = buildHelpMarkup(muted);
      bindHelpEvents();
      return;
    }

    if (mode === 'menu') {
      activeDistrictId = route.districtId || activeDistrictId;
      rootEl.innerHTML = buildMenuMarkup(route, fold, weather, progress);
      bindMenuEvents(state);
      return;
    }

    if (mode === 'paused') {
      rootEl.innerHTML = buildPauseMarkup(route, fold, muted);
      bindPauseEvents();
      return;
    }

    if (mode === 'results' && mission.breakdown) {
      rootEl.innerHTML = buildResultsMarkup(mission.breakdown, route, fold, progress);
      bindResultsEvents();
      return;
    }

    rootEl.innerHTML = '';
  }

  function buildMenuMarkup(selectedRoute, selectedFold, selectedWeather, progress) {
    const districtRoutes = DELIVERY_ROUTES.filter((r) => r.districtId === activeDistrictId);
    const completedCount = progress.completedRoutes.length;
    const featsCount = (progress.unlockedFeats || []).length;
    const activeDistrict = getDistrictById(activeDistrictId);

    const districtTabs = DISTRICTS.map((d) => {
      const distTotal = DELIVERY_ROUTES.filter((r) => r.districtId === d.id).length;
      const doneInDist = DELIVERY_ROUTES.filter(
        (r) => r.districtId === d.id && progress.completedRoutes.includes(r.id),
      ).length;
      const activeClass = d.id === activeDistrictId ? 'is-active' : '';
      return `
        <button class="tab-btn ${activeClass}" data-district="${d.id}">
          <span class="tab-badge">${d.badge}</span>
          <span class="tab-title">${d.shortName}</span>
          <span class="tab-count">${doneInDist}/${distTotal} • ${d.neighbourhoods.length} Areas</span>
        </button>`;
    }).join('');

    const routeCards = districtRoutes
      .map((r) => {
        const best = progress.bestScores[r.id];
        const activeClass = r.id === selectedRoute.id ? 'is-selected' : '';
        const contractLabel = r.contract ? r.contract.shortLabel : '';
        return `
          <button class="route-card ${activeClass}" data-route="${r.id}">
            <div class="route-top">
              <span class="route-num">#${String(r.index).padStart(2, '0')}</span>
              <span class="route-name">${r.name}</span>
              ${contractLabel ? `<span class="pill pill-contract">${contractLabel}</span>` : ''}
              <span class="pill pill-${r.difficulty.toLowerCase()}">${r.difficulty}</span>
            </div>
            <div class="route-meta">
              <span>${r.neighbourhood} • ${r.bentoItem}</span>
              <span>${r.rings.length} Rings • ${r.finishOnRunway ? 'Runway' : 'Ring'} • Par ${r.parTime}s</span>
            </div>
            ${best ? `<div class="route-best">Best: ${best} pts</div>` : ''}
          </button>`;
      })
      .join('');

    const foldCards = PAPER_FOLDS.map((f) => {
      const unlocked = isFoldUnlocked(f, progress);
      const activeClass = f.id === selectedFold.id ? 'is-selected' : '';
      const lockClass = unlocked ? '' : 'is-locked';
      const climbPct = Math.round((f.thermalGain - 1) * 100);
      const climbLabel = climbPct >= 0 ? `+${climbPct}%` : `${climbPct}%`;
      const windLabel = `${Math.round(f.windResistance * 100)}%`;
      return `
        <button class="fold-card ${activeClass} ${lockClass}" data-fold="${f.id}">
          <div class="fold-head">
            <span class="hanko-mini">${f.kanji}</span>
            <div class="fold-title-wrap">
              <div class="fold-name-row">
                <span class="fold-name">${f.name}</span>
                <span class="fold-spec">${f.specialty}</span>
              </div>
              <div class="fold-sub">${unlocked ? f.tagline : `Unlock at ${f.unlockRoutes} routes (click to test-fly)`}</div>
            </div>
          </div>
          <div class="fold-meters">
            <div class="f-meter">
              <span>GLIDE ${f.glideRatio.toFixed(1)}:1</span>
              <div class="f-bar"><i style="width:${f.stats.glide}%"></i></div>
            </div>
            <div class="f-meter">
              <span>WIND ${windLabel}</span>
              <div class="f-bar"><i style="width:${f.stats.windRes}%"></i></div>
            </div>
            <div class="f-meter">
              <span>CLIMB ${climbLabel}</span>
              <div class="f-bar"><i style="width:${f.stats.climb}%"></i></div>
            </div>
            <div class="f-meter">
              <span>SOUP ${f.stats.soup}</span>
              <div class="f-bar"><i style="width:${f.stats.soup}%"></i></div>
            </div>
          </div>
        </button>`;
    }).join('');

    const weatherChips = WEATHER_PRESETS.map((w) => {
      const activeClass = w.id === selectedWeather.id ? 'is-selected' : '';
      return `
        <button class="weather-btn ${activeClass}" data-weather="${w.id}">
          ${w.name}
        </button>`;
    }).join('');

    return `
      <div class="overlay-backdrop menu-backdrop">
        <div class="menu-panel">
          <header class="menu-header">
            <div class="brand-block">
              <div class="hanko-seal">弁</div>
              <div>
                <h1 class="game-title">${GAME_TITLE}</h1>
                <p class="game-subtitle">${GAME_SUBTITLE}</p>
              </div>
            </div>
            <div class="content-summary">
              <span class="stat-pill"><strong>${DISTRICTS.length}</strong> Districts (${TOTAL_NEIGHBOURHOODS} Areas)</span>
              <span class="stat-pill"><strong>${DELIVERY_ROUTES.length}</strong> Routes</span>
              <span class="stat-pill"><strong>${DELIVERY_CONTRACT_LIST.length}</strong> Contracts</span>
              <span class="stat-pill"><strong>${PAPER_FOLDS.length}</strong> Folds</span>
              <span class="stat-pill"><strong>${WEATHER_PRESETS.length}</strong> Winds</span>
              <span class="stat-pill stat-done"><strong>${completedCount}/${DELIVERY_ROUTES.length}</strong> Cleared • <strong>${featsCount}/${DELIVERY_FEATS.length}</strong> Feats</span>
            </div>
          </header>

          <div class="menu-grid">
            <section class="menu-col">
              <div class="section-label">SELECT DISTRICT &amp; DELIVERY ROUTE (${DELIVERY_ROUTES.length} ROUTES • ${TOTAL_NEIGHBOURHOODS} NEIGHBOURHOODS)</div>
              <div class="district-tabs">${districtTabs}</div>
              <div class="district-desc">${activeDistrict.description} — <em>Thermals: ${activeDistrict.thermalSource}</em></div>
              <div class="route-list">${routeCards}</div>
            </section>

            <section class="menu-col">
              <div class="section-label">SELECT PAPER-PLANE FOLD (${PAPER_FOLDS.length} ORIGAMI FOLDS — DISTINCT GLIDE / WIND / CLIMB)</div>
              <div class="fold-list">${foldCards}</div>
              <div class="section-label weather-label">MORNING WIND &amp; THERMAL FORECAST</div>
              <div class="weather-row">${weatherChips}</div>
            </section>
          </div>

          <footer class="menu-footer">
            <div class="controls-preview">
              <strong>No Engine:</strong> Read color-coded steam columns (Light / Strong / Booming) • Arrows/WASD or Mouse • Shift/Ctrl Trim/Flare
            </div>
            <div class="footer-actions">
              <button class="btn-secondary" data-action="help">Controls &amp; Guide (H)</button>
              <button class="btn-launch" data-action="launch">LAUNCH DELIVERY ▶</button>
            </div>
          </footer>
        </div>
      </div>`;
  }

  function buildResultsMarkup(b, route, fold, progress) {
    const statusTitle = b.success ? 'DELIVERY COMPLETE!' : 'DELIVERY INTERRUPTED';
    const gradeClass = b.success ? `grade-${b.grade.toLowerCase()}` : 'grade-d';
    const totalFeatsUnlocked = Math.max(
      (progress?.unlockedFeats || []).length,
      (b.newlyUnlockedFeats || []).length,
    );
    const featBadges =
      b.newlyUnlockedFeats && b.newlyUnlockedFeats.length > 0
        ? `<div class="feats-strip">
             <span class="feats-label">FEATS EARNED (${totalFeatsUnlocked}/${DELIVERY_FEATS.length}):</span>
             ${b.newlyUnlockedFeats.map((f) => `<span class="feat-chip">★ ${f.name}</span>`).join('')}
           </div>`
        : `<div class="feats-strip">
             <span class="feats-label">PILOT FEATS UNLOCKED: ${totalFeatsUnlocked}/${DELIVERY_FEATS.length}</span>
           </div>`;

    return `
      <div class="results-layer">
        <div class="results-card">
          <div class="results-head">
            <div>
              <div class="results-kicker">${route.name.toUpperCase()} • ${route.neighbourhood ? route.neighbourhood.toUpperCase() + ' • ' : ''}${fold.name.toUpperCase()}</div>
              <h2 class="results-title">${statusTitle}</h2>
              <div class="results-item">${b.success ? b.bentoItem : b.failReason}</div>
            </div>
            <div class="grade-seal ${gradeClass}">
              <span class="grade-label">GRADE</span>
              <span class="grade-letter">${b.grade}</span>
            </div>
          </div>

          <div class="results-grid">
            <div class="res-row"><span>Vermilion Delivery Rings (${b.ringsCleared}/${b.totalRings})</span><strong>+${b.ringBonus}</strong></div>
            <div class="res-row"><span>Bento Freshness (${b.freshness}%) • Miso Soup (${b.soup}%)</span><strong>+${b.freshnessBonus + b.soupBonus}</strong></div>
            <div class="res-row"><span>Speed Bonus (${b.elapsed.toFixed(1)}s / Par ${b.parTime}s) • Landing</span><strong>+${b.speedBonus + b.landingBonus}</strong></div>
            <div class="res-row ${b.contractMet ? 'res-contract-met' : ''}">
              <span>Contract: ${b.contractName} (${b.contractRequirement})</span>
              <strong>${b.contractMet ? `MET +${b.contractBonus}` : 'MISSED'}</strong>
            </div>
            <div class="res-row res-total"><span>TOTAL DELIVERY SCORE</span><strong>${b.total} pts</strong></div>
          </div>

          ${featBadges}

          <div class="results-actions">
            <button class="btn-secondary" data-action="menu">Route Menu (36)</button>
            <button class="btn-secondary" data-action="retry">Fly Again (R)</button>
            ${b.success ? '<button class="btn-launch" data-action="next">Next Route ▶</button>' : ''}
          </div>
        </div>
      </div>`;
  }

  function buildPauseMarkup(route, fold, muted) {
    return `
      <div class="overlay-backdrop">
        <div class="modal-card">
          <div class="results-kicker">${route.name.toUpperCase()} • ${fold.name.toUpperCase()}</div>
          <h2 class="modal-title">FLIGHT PAUSED</h2>
          <p class="modal-copy">Keep your bento steaming hot by gliding through rising white steam columns from ramen stalls, laundry vents, and bathhouse chimneys.</p>
          <div class="modal-actions">
            <button class="btn-launch" data-action="resume">Resume Glide (P)</button>
            <button class="btn-secondary" data-action="retry">Restart Route (R)</button>
            <button class="btn-secondary" data-action="help">Controls &amp; Help (H)</button>
            <button class="btn-secondary" data-action="mute">${muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}</button>
            <button class="btn-secondary" data-action="menu">Return to Menu</button>
          </div>
        </div>
      </div>`;
  }

  function buildHelpMarkup(muted) {
    return `
      <div class="overlay-backdrop">
        <div class="modal-card help-card">
          <div class="results-kicker">PILOT HANDBOOK — NO-ENGINE THERMAL SOARING</div>
          <h2 class="modal-title">HOW TO FLY BENTO THERMALS</h2>
          <div class="help-cols">
            <div>
              <h3>Flight Controls</h3>
              <ul>
                <li><strong>Pitch Up / Down:</strong> Up / Down Arrows or S / W</li>
                <li><strong>Bank Left / Right:</strong> Left / Right Arrows or A / D</li>
                <li><strong>Fine Rudder Yaw:</strong> Q / E</li>
                <li><strong>Aero Trim (No Engine):</strong> Shift = Nose-Tuck Speed Boost • Ctrl / Space = Airbrake Flare</li>
                <li><strong>Mouse Steering:</strong> Click &amp; drag on sky (or press G to toggle cursor steer)</li>
                <li><strong>View &amp; System:</strong> C = Chase/Cockpit • P/Esc = Pause • R = Restart • M = ${muted ? 'Unmute' : 'Mute'}</li>
              </ul>
            </div>
            <div>
              <h3>Delivery Craft</h3>
              <ul>
                <li><strong>Ride Steam Thermals:</strong> Fly into rising white columns from ramen stalls, bathhouse chimneys &amp; laundry vents to gain altitude and warm your bento!</li>
                <li><strong>Protect Your Soup:</strong> Keep banking gentle inside the green horizon arc. Steep banks, stalls, kites, and laundry lines spill miso soup.</li>
                <li><strong>Beat Cooling:</strong> Deliver through glowing vermilion rings before Freshness hits 0%.</li>
                <li><strong>Rooftop Runway:</strong> Flare gently with Ctrl/Space and level your wings to land on Bento Kitchen Roof.</li>
              </ul>
            </div>
          </div>
          <div class="modal-actions">
            <button class="btn-launch" data-action="close-help">Got It — Back to Flight (H)</button>
          </div>
        </div>
      </div>`;
  }

  function bindMenuEvents(state) {
    rootEl.querySelectorAll('[data-district]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDistrictId = btn.dataset.district;
        const firstInDist = DELIVERY_ROUTES.find((r) => r.districtId === activeDistrictId);
        if (firstInDist) actions.onSelectRoute(firstInDist.id);
      });
    });

    rootEl.querySelectorAll('[data-route]').forEach((btn) => {
      btn.addEventListener('click', () => {
        actions.onSelectRoute(btn.dataset.route);
      });
    });

    rootEl.querySelectorAll('[data-fold]').forEach((btn) => {
      btn.addEventListener('click', () => {
        actions.onSelectFold(btn.dataset.fold);
      });
    });

    rootEl.querySelectorAll('[data-weather]').forEach((btn) => {
      btn.addEventListener('click', () => {
        actions.onSelectWeather(btn.dataset.weather);
      });
    });

    rootEl.querySelector('[data-action="launch"]')?.addEventListener('click', () => {
      actions.onLaunch(state.route.id, state.fold.id, state.weather.id);
    });
    rootEl.querySelector('[data-action="help"]')?.addEventListener('click', () => {
      actions.onToggleHelp();
    });
  }

  function bindResultsEvents() {
    rootEl.querySelector('[data-action="menu"]')?.addEventListener('click', () => actions.onGoMenu());
    rootEl.querySelector('[data-action="retry"]')?.addEventListener('click', () => actions.onRestart());
    rootEl.querySelector('[data-action="next"]')?.addEventListener('click', () => actions.onNextRoute());
  }

  function bindPauseEvents() {
    rootEl.querySelector('[data-action="resume"]')?.addEventListener('click', () => actions.onTogglePause());
    rootEl.querySelector('[data-action="retry"]')?.addEventListener('click', () => actions.onRestart());
    rootEl.querySelector('[data-action="help"]')?.addEventListener('click', () => actions.onToggleHelp());
    rootEl.querySelector('[data-action="mute"]')?.addEventListener('click', () => actions.onToggleMute());
    rootEl.querySelector('[data-action="menu"]')?.addEventListener('click', () => actions.onGoMenu());
  }

  function bindHelpEvents() {
    rootEl.querySelector('[data-action="close-help"]')?.addEventListener('click', () => actions.onToggleHelp());
  }

  return { render };
}
