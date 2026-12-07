// Reusable Interactive Daniell Cell Simulator (<SelDaniellSim />)
// Supports Zn-Cu (KNO3) and Mg-Cu (NaNO3), Pointer Events drag & drop, keyboard buttons, and reduced motion.

window.SelDaniellSim = function renderSelDaniellSim(container, opts) {
  const {
    electrodes = ['Zn', 'Cu'],
    bridgeElectrolyte = 'KNO3',
    simState,
    lockedProbes = false,
    onChange,
    onReset
  } = opts;

  const [anode, cathode] = electrodes;
  const cationLabel = bridgeElectrolyte === 'NaNO3' ? 'Na⁺' : 'K⁺';
  const anionLabel = 'NO₃⁻';
  const anodeColor = anode === 'Mg' ? '#64748b' : '#64748b';
  const cathodeColor = '#ea580c';

  const isClosed =
    simState.bridgeAttached &&
    simState.anodeDipped &&
    simState.cathodeDipped &&
    simState.probeMode !== 'none';

  let voltText = '—';
  let needleAngle = 0;
  if (simState.probeMode !== 'none') {
    if (!isClosed) {
      voltText = '0,00 V';
      needleAngle = 0;
    } else if (simState.probeMode === 'normal') {
      voltText = '+1,10 V';
      needleAngle = 32;
    } else {
      voltText = '−1,10 V';
      needleAngle = -32;
    }
  }

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anodeY = simState.anodeDipped ? 78 : 34;
  const cathodeY = simState.cathodeDipped ? 78 : 34;

  container.innerHTML = `
    <div class="sim-wrapper">
      <div class="sim-layout">
        <div class="visual-stage" style="min-height:280px; padding:8px;">
          <svg viewBox="0 0 560 275" id="sim-svg" style="touch-action:none; user-select:none;" role="img" aria-label="Simulator Sel Volta ${anode}-${cathode}">
            <!-- Beakers -->
            <rect x="45" y="115" width="145" height="125" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
            <text x="117" y="256" text-anchor="middle" font-size="12" font-weight="bold" fill="#334155">Larutan ${anode}SO₄</text>

            <rect x="370" y="115" width="145" height="125" rx="8" fill="#ffedd5" stroke="#ea580c" stroke-width="2"/>
            <text x="442" y="256" text-anchor="middle" font-size="12" font-weight="bold" fill="#9a3412">Larutan ${cathode}SO₄</text>

            <!-- Snap zone highlight for salt bridge -->
            <rect id="sim-bridge-zone" x="165" y="80" width="230" height="65" rx="10" fill="${simState.bridgeAttached ? 'none' : 'rgba(148,163,184,0.12)'}" stroke="${simState.bridgeAttached ? 'transparent' : '#64748b'}" stroke-dasharray="5" stroke-width="2" style="cursor:${simState.bridgeAttached ? 'default' : 'pointer'};"/>

            <!-- Electrodes (Draggable up/down) -->
            <g id="sim-anode-group" style="cursor:ns-resize;">
              <rect x="88" y="${anodeY}" width="26" height="115" rx="4" fill="${anodeColor}" stroke="#334155" stroke-width="1.5"/>
              <rect x="76" y="${anodeY - 22}" width="50" height="18" rx="4" fill="#ffffff" stroke="#64748b" stroke-width="1"/>
              <text x="101" y="${anodeY - 9}" text-anchor="middle" font-size="12" font-weight="bold" fill="#1e293b">${anode} (−)</text>
            </g>

            <g id="sim-cathode-group" style="cursor:ns-resize;">
              <rect x="446" y="${cathodeY}" width="26" height="115" rx="4" fill="${cathodeColor}" stroke="#9a3412" stroke-width="1.5"/>
              <rect x="434" y="${cathodeY - 22}" width="50" height="18" rx="4" fill="#ffffff" stroke="#ea580c" stroke-width="1"/>
              <text x="459" y="${cathodeY - 9}" text-anchor="middle" font-size="12" font-weight="bold" fill="#9a3412">${cathode} (+)</text>
            </g>

            <!-- Outer Wire -->
            <path d="M 101 ${anodeY} L 101 26 L 459 26 L 459 ${cathodeY}" fill="none" stroke="#334155" stroke-width="3.5"/>

            <!-- Voltmeter Box (Positioned cleanly above wire, no overlap) -->
            <rect x="215" y="4" width="130" height="46" rx="8" fill="#ffffff" stroke="#1677b3" stroke-width="2.5"/>
            <text x="280" y="23" text-anchor="middle" font-size="14" font-weight="bold" fill="${isClosed ? (simState.probeMode === 'swapped' ? '#b91c1c' : '#15803d') : '#475569'}">${voltText}</text>
            ${simState.probeMode === 'none'
              ? `<text x="280" y="40" text-anchor="middle" font-size="10" fill="#64748b">Probe belum terhubung</text>`
              : `<g transform="translate(280, 44)"><line x1="0" y1="0" x2="${Math.sin(needleAngle * Math.PI / 180) * 16}" y2="${-Math.cos(needleAngle * Math.PI / 180) * 16}" stroke="#dc2626" stroke-width="2.5" stroke-linecap="round"/><circle cx="0" cy="0" r="3" fill="#1e293b"/></g>`
            }

            <!-- Probe indicators -->
            ${simState.probeMode !== 'none' ? `
              <circle cx="101" cy="26" r="6" fill="${simState.probeMode === 'normal' ? '#0f172a' : '#dc2626'}" stroke="#fff" stroke-width="1.5"/>
              <circle cx="459" cy="26" r="6" fill="${simState.probeMode === 'normal' ? '#dc2626' : '#0f172a'}" stroke="#fff" stroke-width="1.5"/>
            ` : ''}

            <!-- Salt Bridge (when attached) -->
            ${simState.bridgeAttached ? `
              <g id="sim-bridge-attached" style="cursor:grab;">
                <path d="M 170 150 L 170 92 L 390 92 L 390 150" fill="none" stroke="#cbd5e1" stroke-width="18" stroke-linecap="round"/>
                <text x="280" y="77" text-anchor="middle" font-size="11" font-weight="bold" fill="#334155">Jembatan Garam (${bridgeElectrolyte})</text>
              </g>
            ` : `
              <!-- Polarization charge buildup when detached -->
              <text x="117" y="145" text-anchor="middle" font-size="12" font-weight="bold" fill="#b91c1c">Kelebihan (+)</text>
              <text x="442" y="145" text-anchor="middle" font-size="12" font-weight="bold" fill="#b91c1c">Kelebihan (−)</text>
            `}

            <!-- Particle Layer (Electrons on wire ONLY, Ions in solution/bridge) -->
            <g id="sim-particles"></g>
          </svg>
        </div>

        <!-- Live Status Panel -->
        <div class="sim-status-panel" aria-live="polite">
          <strong style="color:var(--primary);">Status Sirkuit</strong>
          <div class="sim-status-row"><span>Sirkuit:</span><strong>${isClosed ? 'Tertutup ✓' : 'Terbuka ✕'}</strong></div>
          <div class="sim-status-row"><span>Jembatan:</span><strong>${simState.bridgeAttached ? 'Terpasang' : 'Dicabut'}</strong></div>
          <div class="sim-status-row"><span>${anode}:</span><strong>${simState.anodeDipped ? 'Tercelup' : 'Terangkat'}</strong></div>
          <div class="sim-status-row"><span>${cathode}:</span><strong>${simState.cathodeDipped ? 'Tercelup' : 'Terangkat'}</strong></div>
          <div class="sim-status-row"><span>Voltmeter:</span><strong>${voltText}</strong></div>
          ${isClosed && simState.probeMode === 'swapped' ? `
            <div class="feedback-box feedback-warning" style="font-size:12px; padding:6px;">
              Jarum terbalik karena probe ditukar, polaritas ${anode} tetap negatif.
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Tool Rack & Accessible Controls -->
      <div class="sim-rack">
        <div style="display:flex; flex-wrap:wrap; gap:6px;">
          <button class="sim-btn-sm" id="sim-btn-bridge">
            ${simState.bridgeAttached ? '🔌 Cabut Jembatan' : '🔌 Pasang Jembatan'}
          </button>
          <button class="sim-btn-sm" id="sim-btn-anode">
            ${simState.anodeDipped ? `⬆ Angkat ${anode}` : `⬇ Celup ${anode}`}
          </button>
          <button class="sim-btn-sm" id="sim-btn-cathode">
            ${simState.cathodeDipped ? `⬆ Angkat ${cathode}` : `⬇ Celup ${cathode}`}
          </button>
          <button class="sim-btn-sm" id="sim-btn-probe" ${lockedProbes ? 'disabled' : ''}>
            ${simState.probeMode === 'none' ? '⚡ Hubungkan Probe' : (simState.probeMode === 'normal' ? '🔄 Tukar Probe' : '🔄 Probe Normal')}
          </button>
        </div>
        <button class="sim-btn-sm" id="sim-btn-reset" style="background:#fee2e2; color:#b91c1c; border-color:#fecaca;">
          ↺ Reset Alat
        </button>
      </div>
    </div>
  `;

  // Wire up accessible buttons
  document.getElementById('sim-btn-bridge').addEventListener('click', () => {
    onChange({ ...simState, bridgeAttached: !simState.bridgeAttached }, 'toggle_bridge');
  });
  document.getElementById('sim-btn-anode').addEventListener('click', () => {
    onChange({ ...simState, anodeDipped: !simState.anodeDipped }, 'toggle_anode');
  });
  document.getElementById('sim-btn-cathode').addEventListener('click', () => {
    onChange({ ...simState, cathodeDipped: !simState.cathodeDipped }, 'toggle_cathode');
  });
  document.getElementById('sim-btn-probe').addEventListener('click', () => {
    if (lockedProbes) return;
    const nextProbe = simState.probeMode === 'none' ? 'normal' : (simState.probeMode === 'normal' ? 'swapped' : 'normal');
    onChange({ ...simState, probeMode: nextProbe }, 'toggle_probe');
  });
  document.getElementById('sim-btn-reset').addEventListener('click', () => {
    if (onReset) onReset();
  });

  // Pointer Events for dragging electrodes & salt bridge
  const anodeGroup = document.getElementById('sim-anode-group');
  const cathodeGroup = document.getElementById('sim-cathode-group');
  const bridgeGroup = document.getElementById('sim-bridge-attached');

  anodeGroup.addEventListener('pointerdown', () => {
    onChange({ ...simState, anodeDipped: !simState.anodeDipped }, 'drag_anode');
  });
  cathodeGroup.addEventListener('pointerdown', () => {
    onChange({ ...simState, cathodeDipped: !simState.cathodeDipped }, 'drag_cathode');
  });
  if (bridgeGroup) {
    bridgeGroup.addEventListener('pointerdown', () => {
      onChange({ ...simState, bridgeAttached: false }, 'drag_bridge_out');
    });
  } else {
    const bridgeZone = document.getElementById('sim-bridge-zone');
    if (bridgeZone) {
      bridgeZone.addEventListener('pointerdown', () => {
        onChange({ ...simState, bridgeAttached: true }, 'drag_bridge_in');
      });
    }
  }

  // Particle Animation (Electrons ONLY on wire, Ions in bridge/solution)
  const pLayer = document.getElementById('sim-particles');
  if (!isClosed) {
    // Static stopped state
    pLayer.innerHTML = '';
    return;
  }

  if (reducedMotion) {
    pLayer.innerHTML = `
      <text x="280" y="18" text-anchor="middle" font-size="11" font-weight="bold" fill="#854d0e">e⁻ → (${anode} ke ${cathode})</text>
      <text x="220" y="96" text-anchor="middle" font-size="10" font-weight="bold" fill="#16a34a">← ${anionLabel}</text>
      <text x="340" y="96" text-anchor="middle" font-size="10" font-weight="bold" fill="#9333ea">${cationLabel} →</text>
    `;
    return;
  }

  let t = 0;
  function animateParticles() {
    t = (t + 0.006) % 1;
    // Electrons on outer wire ONLY (from anode to cathode)
    const eDots = [0, 0.33, 0.66].map(offset => {
      const p = (t + offset) % 1;
      let x, y;
      if (p < 0.15) { x = 101; y = anodeY - (p / 0.15) * (anodeY - 26); }
      else if (p < 0.85) { x = 101 + ((p - 0.15) / 0.7) * 358; y = 26; }
      else { x = 459; y = 26 + ((p - 0.85) / 0.15) * (cathodeY - 26); }
      return `<circle cx="${x}" cy="${y}" r="6" fill="#eab308" stroke="#854d0e" stroke-width="1"/><text x="${x}" y="${y + 3}" text-anchor="middle" font-size="7" font-weight="bold" fill="#422006">e⁻</text>`;
    }).join('');

    // Ions in salt bridge
    const no3X = 280 - t * 105;
    const kX = 280 + t * 105;
    const ions = `
      <circle cx="${no3X}" cy="92" r="9" fill="#16a34a"/><text x="${no3X}" y="95" text-anchor="middle" font-size="7" font-weight="bold" fill="#fff">${anionLabel}</text>
      <circle cx="${kX}" cy="92" r="9" fill="#9333ea"/><text x="${kX}" y="95" text-anchor="middle" font-size="7" font-weight="bold" fill="#fff">${cationLabel}</text>
      <!-- Cu2+ capture at cathode surface -->
      <circle cx="432" cy="${150 + Math.sin(t * Math.PI * 2) * 8}" r="9" fill="#ea580c"/><text x="432" y="${153 + Math.sin(t * Math.PI * 2) * 8}" text-anchor="middle" font-size="7" font-weight="bold" fill="#fff">${cathode}²⁺</text>
      <circle cx="128" cy="${150 - Math.sin(t * Math.PI * 2) * 8}" r="9" fill="#64748b"/><text x="128" y="${153 - Math.sin(t * Math.PI * 2) * 8}" text-anchor="middle" font-size="7" font-weight="bold" fill="#fff">${anode}²⁺</text>
    `;

    pLayer.innerHTML = eDots + ions;
    window.simAnimId = requestAnimationFrame(animateParticles);
  }
  cancelAnimationFrame(window.simAnimId);
  window.simAnimId = requestAnimationFrame(animateParticles);
};
