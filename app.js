// JejakVolta — Aplikasi Media Ajar Interaktif Sel Volta (POGIL + 5E + Discrepant Event)
// State & Persistence

const STORAGE_KEY = 'jejakvolta_state_v1';
const CLASS_RECORDS_KEY = 'jejakvolta_class_records_v1';

const STAGE_DURATIONS = {
  0: 60,   // < 1'
  1: 420,  // 7' Engage
  2: 180,  // 3' Explore Model 1
  3: 360,  // 6' Explore Model 2
  4: 540,  // 9' Explore Model 3
  5: 720,  // 12' Explain
  6: 480,  // 8' Elaborate
  7: 300,  // 5' Evaluate
  8: 0     // Tugas Lanjutan
};

const defaultState = {
  screen: 0,
  group: {
    studentName: '',
    groupName: '',
    role: 'Manager',
    code: ''
  },
  // Layar 1: Engage
  engage: {
    positivePole: '', // 'Zn' | 'Cu'
    reason: '',
    eWire: '',       // 'Zn->Cu' | 'Cu->Zn' | 'none'
    eSolution: '',   // 'ya' | 'tidak'
    eBridge: '',     // 'ya' | 'tidak'
    locked: false,
    revealed: false,
    pairShareActive: false,
    obsTable: '',
    reflection: ''
  },
  // Layar 2: Explore Model 1
  model1: {
    answer: '',
    hintsUsed: 0
  },
  // Layar 3: Explore Model 2
  model2: {
    dragCount: 0,
    q1: '',
    q2: ''
  },
  // Layar 4: Explore Model 3
  model3: {
    bridgeAttached: true,
    toggleCount: 0,
    no3Target: '', // 'anode' | 'katode'
    kTarget: '',   // 'anode' | 'katode'
    q1: '',
    q2: ''
  },
  // Layar 5: Explain
  explain: {
    guidingAns: '',
    revisedParts: '',
    blank1: '', // Zn -> Zn2+ + 2e-
    blank2: '', // Cu2+ + 2e- -> Cu
    blank3: '', // Zn + Cu2+ -> Zn2+ + Cu
    blank4: ''  // Zn(s) | Zn2+(aq) || Cu2+(aq) | Cu(s)
  },
  // Layar 6: Elaborate (Mg-Cu)
  elaborate: {
    anode: '',
    cathode: '',
    eDirection: '',
    notation: '',
    ionChallenge: ''
  },
  // Layar 7: Evaluate
  evaluate: {
    tableAnodeProc: '',
    tableKatodeProc: '',
    q1Tier1: '',
    q1Tier2: '',
    q3Tier1: '',
    q3Tier2: '',
    reflection: ''
  },
  // Layar 8: Tugas Lanjutan
  tugas: {
    model5Map: '',
    uraian: ''
  },
  // Simulator states (single source of truth)
  simEngage: { bridgeAttached: true, anodeDipped: true, cathodeDipped: true, probeMode: 'none' },
  simExplore: { bridgeAttached: true, anodeDipped: true, cathodeDipped: true, probeMode: 'normal' },
  simElaborate: { bridgeAttached: true, anodeDipped: true, cathodeDipped: true, probeMode: 'normal' },
  missions: {
    m1Pred: '', m1Locked: false, m1Explain: '',
    m2Pred: '', m2Locked: false, m2Explain: '',
    m3Pred: '', m3Locked: false, m3Explain: ''
  },
  actionLog: [],
  petunjukOpen: {},
  manualSteps: {},
  viewMode: 'siswa',
  isGuruLoggedIn: false
};

function logSimAction(screenName, action, detail = '') {
  const time = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  state.actionLog.unshift({ time, screen: screenName, action, detail });
  if (state.actionLog.length > 30) state.actionLog.pop();
  saveState();
}

let state = loadState();
let timerInterval = null;
let secondsLeft = STAGE_DURATIONS[state.screen] || 0;
let animFrameId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const parsed = JSON.parse(raw);
    return deepMerge(structuredClone(defaultState), parsed);
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  const st = window.DataService?.getStudentSession();
  if (st) {
    window.DataService.saveStudentProgress(st.studentId, {
      studentId: st.studentId,
      nama: st.nama,
      kelas: st.kelas,
      kelompok: st.kelompok,
      kodeSesi: st.kodeSesi,
      screen: state.screen,
      engage: state.engage,
      model1: state.model1,
      model2: state.model2,
      model3: state.model3,
      explain: state.explain,
      elaborate: state.elaborate,
      evaluate: state.evaluate
    });
  }
}

function getClassRecords() {
  try {
    return JSON.parse(localStorage.getItem(CLASS_RECORDS_KEY) || '{}');
  } catch {
    return {};
  }
}

function syncGroupToClassRecords() {
  const gName = state.group.groupName.trim();
  if (!gName) return;
  const records = getClassRecords();
  records[gName] = {
    groupName: gName,
    studentName: state.group.studentName,
    role: state.group.role,
    screen: state.screen,
    positivePole: state.engage.positivePole,
    eSolution: state.engage.eSolution,
    m2DragCount: state.model2.dragCount,
    notationMgCu: state.elaborate.notation,
    q1Tier1: state.evaluate.q1Tier1,
    q1Tier2: state.evaluate.q1Tier2,
    q3Tier1: state.evaluate.q3Tier1,
    q3Tier2: state.evaluate.q3Tier2,
    updatedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  };
  localStorage.setItem(CLASS_RECORDS_KEY, JSON.stringify(records));
}

function deepMerge(target, source) {
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      target[key] = deepMerge(target[key] || {}, source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

// TIMER
function startStageTimer(screenIdx) {
  clearInterval(timerInterval);
  secondsLeft = STAGE_DURATIONS[screenIdx] || 0;
  updateTimerDisplay();
  if (secondsLeft <= 0) return;
  timerInterval = setInterval(() => {
    if (secondsLeft > 0) {
      secondsLeft--;
      updateTimerDisplay();
    } else {
      clearInterval(timerInterval);
    }
  }, 1000);
}

function updateTimerDisplay() {
  const el = document.getElementById('timer-display');
  if (!el) return;
  const m = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const s = String(secondsLeft % 60).padStart(2, '0');
  el.textContent = `${m}:${s}`;
}

// NAVIGATION & HEADER
function goToScreen(idx) {
  if (idx < 0 || idx > 8) return;
  cancelAnimationFrame(animFrameId);
  state.screen = idx;
  saveState();
  startStageTimer(idx);
  renderApp();
}

function updateHeader() {
  const st = window.DataService?.getStudentSession();
  document.getElementById('header-group-name').textContent = st ? `${st.kelompok} · ${st.nama}` : 'Kelompok —';
  document.getElementById('screen-indicator').textContent = `Layar ${state.screen} dari 8`;

  const stageMap = { 0: 0, 1: 1, 2: 2, 3: 2, 4: 2, 5: 3, 6: 4, 7: 5, 8: 5 };
  const activeStage = stageMap[state.screen];
  document.querySelectorAll('.stage-pill').forEach((pill) => {
    const s = Number(pill.dataset.stage);
    pill.classList.remove('active', 'done');
    if (s === activeStage) pill.classList.add('active');
    else if (s < activeStage) pill.classList.add('done');
  });
}

function canProceed() {
  const s = state.screen;
  if (s === 0) return state.group.studentName.trim() !== '' && state.group.groupName.trim() !== '';
  if (s === 1) return state.engage.locked && state.engage.revealed && state.engage.reflection.trim() !== '';
  if (s === 2) return state.model1.answer.trim() !== '';
  if (s === 3) return state.model2.dragCount >= 3 && state.model2.q1.trim() !== '' && state.model2.q2.trim() !== '';
  if (s === 4) return state.model3.no3Target === 'anode' && state.model3.kTarget === 'katode' && state.model3.q1.trim() !== '';
  if (s === 5) return state.explain.guidingAns.trim() !== '' && state.explain.blank4 !== '';
  if (s === 6) return state.elaborate.anode !== '' && state.elaborate.notation.trim() !== '';
  if (s === 7) return state.evaluate.q1Tier1 !== '' && state.evaluate.q3Tier1 !== '' && state.evaluate.reflection.trim() !== '';
  return true;
}

function updateFooter() {
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const hint = document.getElementById('next-hint');

  btnPrev.disabled = state.screen === 0;
  const ok = canProceed();
  btnNext.disabled = !ok || state.screen === 8;
  btnNext.textContent = state.screen === 8 ? 'Selesai' : 'Lanjut →';

  if (!ok) {
    const hints = {
      0: 'Isi nama peserta & nama kelompok untuk memulai.',
      1: 'Kunci prediksi, lakukan reveal voltmeter, dan isi refleksi.',
      2: 'Isi jawaban Model 1 terlebih dahulu.',
      3: 'Lakukan uji seret elektron minimal 3 kali & jawab kedua pertanyaan.',
      4: 'Lacak arah ion NO₃⁻ & K⁺ dengan benar dan isi jawaban.',
      5: 'Isi pertanyaan penuntun & lengkapi notasi sel Model 4.',
      6: 'Tentukan anode & tulis notasi sel Mg–Cu.',
      7: 'Selesaikan Exit Ticket Two-Tier & refleksi.'
    };
    hint.textContent = hints[state.screen] || '';
  } else {
    hint.textContent = '';
  }
}

function legendHTML() {
  return `
    <div class="legend-bar">
      <div class="legend-item"><span class="dot dot-e"></span> Elektron (e⁻)</div>
      <div class="legend-item"><span class="dot dot-zn"></span> Zn / Zn²⁺</div>
      <div class="legend-item"><span class="dot dot-cu"></span> Cu / Cu²⁺</div>
      <div class="legend-item"><span class="dot dot-cat"></span> K⁺ / Na⁺</div>
      <div class="legend-item"><span class="dot dot-an"></span> NO₃⁻</div>
    </div>
  `;
}

// RENDER ROUTER
function renderApp() {
  updateHeader();
  const stageMap = { 0: 0, 1: 1, 2: 2, 3: 2, 4: 2, 5: 3, 6: 4, 7: 5, 8: 5 };
  const activeFase = stageMap[state.screen];
  const petunjukMount = document.getElementById('petunjuk-mount');
  if (petunjukMount && window.renderPanelPetunjuk) {
    window.renderPanelPetunjuk(petunjukMount, {
      fase: activeFase,
      state,
      secondsLeft,
      onToggleOpen: (f) => {
        state.petunjukOpen[f] = state.petunjukOpen[f] === false ? true : false;
        saveState();
        renderApp();
      },
      onToggleManualStep: (f, idx, checked) => {
        state.manualSteps[`${f}_${idx}`] = checked;
        saveState();
        renderApp();
      },
      onToggleRoleMode: () => {
        state.viewMode = state.viewMode === 'guru' ? 'siswa' : 'guru';
        saveState();
        renderApp();
      }
    });
  }

  const mainGrid = document.getElementById('main-grid');
  const visual = document.getElementById('panel-visual');
  const lkpd = document.getElementById('panel-lkpd');

  mainGrid.classList.remove('single-col');
  visual.style.display = 'flex';

  const renderers = [
    renderScreen0,
    renderScreen1,
    renderScreen2,
    renderScreen3,
    renderScreen4,
    renderScreen5,
    renderScreen6,
    renderScreen7,
    renderScreen8
  ];
  renderers[state.screen](visual, lkpd, mainGrid);
  updateFooter();
}

// ==========================================
// LAYAR 0: BERANDA & MASUK KELOMPOK
// ==========================================
function renderScreen0(visual, lkpd) {
  visual.innerHTML = `
    <div class="panel-title">
      <span>⚡ Selamat Datang di JejakVolta</span>
      <span class="kktp-badge">Kimia Fase F · TP 2</span>
    </div>
    <p style="font-size:16px; color:var(--primary); font-weight:600;">"Ke mana elektron pergi?"</p>
    <div class="info-box">
      <strong>Tujuan Pembelajaran:</strong> Hari ini kamu akan menelusuri ke mana elektron dan ion bergerak dalam sel Volta (Zn–Cu), serta menemukan mengapa seng menjadi kutub negatif.
    </div>
    <div class="visual-stage" style="min-height:200px;">
      <svg viewBox="0 0 520 200" aria-label="Ilustrasi Sel Volta Zn-Cu">
        <rect x="60" y="70" width="120" height="100" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
        <rect x="340" y="70" width="120" height="100" rx="8" fill="#ffedd5" stroke="#ea580c" stroke-width="2"/>
        <rect x="95" y="45" width="22" height="105" rx="3" fill="#64748b"/>
        <text x="106" y="38" text-anchor="middle" font-size="13" font-weight="bold" fill="#334155">Zn</text>
        <rect x="403" y="45" width="22" height="105" rx="3" fill="#ea580c"/>
        <text x="414" y="38" text-anchor="middle" font-size="13" font-weight="bold" fill="#9a3412">Cu</text>
        <path d="M 106 45 L 106 20 L 414 20 L 414 45" fill="none" stroke="#334155" stroke-width="3"/>
        <path d="M 160 110 L 160 55 L 360 55 L 360 110" fill="none" stroke="#94a3b8" stroke-width="14" stroke-linecap="round"/>
        <text x="260" y="59" text-anchor="middle" font-size="11" font-weight="bold" fill="#1e293b">Jembatan Garam</text>
      </svg>
    </div>
    <div>
      <strong>Petunjuk Singkat:</strong>
      <ol style="padding-left:20px; margin-top:6px; color:var(--text-muted);">
        <li>Isi identitas kelompok dan pilih peran POGIL yang bertugas.</li>
        <li>Pada tahap <em>Engage</em>, kunci prediksimu sebelum bukti voltmeter ditampilkan.</li>
        <li>Diskusikan setiap pertanyaan Model bersama kelompok sebelum menekan <em>Lanjut</em>.</li>
      </ol>
    </div>
  `;

  lkpd.innerHTML = `
    <div class="panel-title"><span>Identitas Kelompok</span></div>
    <div class="info-box">
      Selamat datang, <strong>${escapeHtml(window.DataService?.getStudentSession()?.nama || 'Murid')}</strong>
      (${escapeHtml(window.DataService?.getStudentSession()?.kelompok || 'Kelompok')})!
    </div>
    <button class="btn btn-primary" id="btn-start-0" style="margin-top:8px;">Mulai Pembelajaran →</button>
  `;

  document.getElementById('btn-start-0').addEventListener('click', () => {
    goToScreen(1);
  });
}

// ==========================================
// LAYAR 1: ENGAGE (7') — LEMBAR PREDIKSI & DISCREPANT EVENT
// ==========================================
function renderScreen1(visual, lkpd) {
  const e = state.engage;
  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 1: Engage — Rangkaian Sel Zn–Cu</span>
      <span class="kktp-badge">KKTP 1.1 & 2.1 (Diagnostik)</span>
    </div>
    ${legendHTML()}
    <div id="sim-engage-mount"></div>
    <div class="visual-controls">
      <button class="btn btn-warning" id="btn-reveal-volt" ${!e.locked || e.revealed ? 'disabled' : ''}>
        ⚡ Hubungkan Voltmeter (Reveal)
      </button>
    </div>
    ${e.revealed ? `<div class="feedback-box feedback-info"><strong>Pengamatan:</strong> Terminal hitam terhubung ke Zn, terminal merah ke Cu, jarum menyimpang ke kanan (+1,10 V). Mengapa seng menjadi kutub negatif?</div>` : ''}
  `;

  window.SelDaniellSim(document.getElementById('sim-engage-mount'), {
    electrodes: ['Zn', 'Cu'],
    bridgeElectrolyte: 'KNO3',
    simState: state.simEngage,
    lockedProbes: !e.locked,
    onChange: (next, action) => {
      state.simEngage = next;
      logSimAction('Engage', action, `Probe: ${next.probeMode}`);
      renderApp();
    },
    onReset: () => {
      state.simEngage = { bridgeAttached: true, anodeDipped: true, cathodeDipped: true, probeMode: e.revealed ? 'normal' : 'none' };
      logSimAction('Engage', 'reset_sim');
      renderApp();
    }
  });

  lkpd.innerHTML = `
    <div class="panel-title"><span>Lembar Prediksi & Refleksi</span></div>
    <div class="form-group">
      <label>1. Prediksi Kutub Positif (+):</label>
      <div class="radio-row">
        <label class="radio-card ${e.positivePole === 'Zn' ? 'selected' : ''}">
          <input type="radio" name="pole" value="Zn" ${e.positivePole === 'Zn' ? 'checked' : ''} ${e.locked ? 'disabled' : ''}/> Seng (Zn)
        </label>
        <label class="radio-card ${e.positivePole === 'Cu' ? 'selected' : ''}">
          <input type="radio" name="pole" value="Cu" ${e.positivePole === 'Cu' ? 'checked' : ''} ${e.locked ? 'disabled' : ''}/> Tembaga (Cu)
        </label>
      </div>
    </div>
    <div class="form-group">
      <label>2. Alasan prediksimu:</label>
      <textarea id="eng-reason" ${e.locked ? 'disabled' : ''} placeholder="Tuliskan alasan kelompok...">${escapeHtml(e.reason)}</textarea>
    </div>
    <div class="form-group">
      <label>3. Prediksi lintasan elektron (e⁻):</label>
      <select id="eng-ewire" ${e.locked ? 'disabled' : ''}>
        <option value="">-- Arah e⁻ di kawat luar --</option>
        <option value="Zn->Cu" ${e.eWire === 'Zn->Cu' ? 'selected' : ''}>Dari Zn ke Cu</option>
        <option value="Cu->Zn" ${e.eWire === 'Cu->Zn' ? 'selected' : ''}>Dari Cu ke Zn</option>
      </select>
      <select id="eng-esol" ${e.locked ? 'disabled' : ''} style="margin-top:6px;">
        <option value="">-- Apakah e⁻ mengalir di larutan & jembatan garam? --</option>
        <option value="ya" ${e.eSolution === 'ya' ? 'selected' : ''}>Ya, elektron ikut mengalir di larutan/jembatan garam</option>
        <option value="tidak" ${e.eSolution === 'tidak' ? 'selected' : ''}>Tidak, hanya ion yang bergerak di larutan/jembatan garam</option>
      </select>
    </div>

    ${!e.locked ? `
      <button class="btn btn-primary" id="btn-lock-pred" ${!(e.positivePole && e.reason.trim() && e.eWire && e.eSolution) ? 'disabled' : ''}>
        🔒 Kunci Prediksi
      </button>
    ` : `
      <div class="feedback-box feedback-success">Prediksimu tersimpan. Kita buktikan bersama.</div>
    `}

    ${e.revealed ? `
      <div class="form-group" style="margin-top:6px;">
        <label>4. Refleksi Konflik Kognitif:</label>
        <textarea id="eng-refl" placeholder="Hasil pengamatanku berbeda dari prediksiku pada bagian ...">${escapeHtml(e.reflection)}</textarea>
      </div>
    ` : ''}
  `;

  if (!e.locked) {
    document.querySelectorAll('input[name="pole"]').forEach(el => {
      el.addEventListener('change', (ev) => { e.positivePole = ev.target.value; saveState(); renderApp(); });
    });
    document.getElementById('eng-reason').addEventListener('input', (ev) => { e.reason = ev.target.value; saveState(); });
    document.getElementById('eng-ewire').addEventListener('change', (ev) => { e.eWire = ev.target.value; saveState(); renderApp(); });
    document.getElementById('eng-esol').addEventListener('change', (ev) => { e.eSolution = ev.target.value; saveState(); renderApp(); });
    const lockBtn = document.getElementById('btn-lock-pred');
    if (lockBtn) lockBtn.addEventListener('click', () => { e.locked = true; saveState(); renderApp(); });
  }

  document.getElementById('btn-reveal-volt').addEventListener('click', () => {
    e.revealed = true;
    state.simEngage.probeMode = 'normal';
    logSimAction('Engage', 'reveal_voltmeter', 'Prediksi: ' + e.positivePole);
    saveState(); renderApp();
  });

  if (e.revealed) {
    document.getElementById('eng-refl').addEventListener('input', (ev) => {
      e.reflection = ev.target.value; saveState(); updateFooter();
    });
  }
}

// ==========================================
// LAYAR 2: EXPLORE MODEL 1 (3') — KAWAT LUAR
// ==========================================
function renderScreen2(visual, lkpd) {
  let playing = true;
  let speed = 1;
  let progress = 0;

  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 2: Explore (Model 1) — Kawat Luar</span>
      <span class="kktp-badge">KKTP 2.1</span>
    </div>
    ${legendHTML()}
    <div class="visual-stage">
      <svg viewBox="0 0 560 230" id="svg-model1">
        <rect x="60" y="95" width="130" height="115" rx="8" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
        <rect x="370" y="95" width="130" height="115" rx="8" fill="#ffedd5" stroke="#ea580c" stroke-width="2"/>
        <rect x="100" y="65" width="22" height="115" rx="3" fill="#64748b"/>
        <text x="111" y="56" text-anchor="middle" font-size="13" font-weight="bold" fill="#334155">Zn (Anode)</text>
        <rect x="438" y="65" width="22" height="115" rx="3" fill="#ea580c"/>
        <text x="449" y="56" text-anchor="middle" font-size="13" font-weight="bold" fill="#9a3412">Cu (Katode)</text>
        <path d="M 111 65 L 111 25 L 449 25 L 449 65" fill="none" stroke="#334155" stroke-width="4"/>
        <text x="25" y="145" font-size="12" font-weight="bold" fill="#1e293b">Zn → Zn²⁺ + 2e⁻</text>
        <g id="m1-electrons"></g>
      </svg>
    </div>
    <div class="visual-controls">
      <button class="btn btn-secondary" id="m1-toggle">⏸ Jeda</button>
      <button class="btn btn-secondary" id="m1-replay">↺ Ulangi</button>
      <button class="btn btn-secondary" id="m1-speed">Kecepatan: 1x</button>
    </div>
  `;

  const gEl = document.getElementById('m1-electrons');
  function step() {
    if (playing) progress = (progress + 0.005 * speed) % 1;
    const dots = [0, 0.25, 0.5, 0.75].map(offset => {
      const t = (progress + offset) % 1;
      let x, y;
      if (t < 0.15) { x = 111; y = 65 - (t / 0.15) * 40; }
      else if (t < 0.85) { x = 111 + ((t - 0.15) / 0.7) * 338; y = 25; }
      else { x = 449; y = 25 + ((t - 0.85) / 0.15) * 40; }
      return `<circle cx="${x}" cy="${y}" r="6" fill="#eab308" stroke="#854d0e" stroke-width="1"/>`;
    }).join('');
    gEl.innerHTML = dots;
    animFrameId = requestAnimationFrame(step);
  }
  animFrameId = requestAnimationFrame(step);

  document.getElementById('m1-toggle').addEventListener('click', (ev) => {
    playing = !playing;
    ev.target.textContent = playing ? '⏸ Jeda' : '▶ Putar';
  });
  document.getElementById('m1-replay').addEventListener('click', () => { progress = 0; });
  document.getElementById('m1-speed').addEventListener('click', (ev) => {
    speed = speed === 1 ? 0.5 : 1;
    ev.target.textContent = `Kecepatan: ${speed}x`;
  });

  lkpd.innerHTML = `
    <div class="panel-title"><span>LKPD 2 — Model 1</span></div>
    <div class="form-group">
      <label>Partikel apa yang bergerak di kawat luar, dari mana ke mana?</label>
      <textarea id="m1-ans" placeholder="Tuliskan hasil pengamatan kelompok...">${escapeHtml(state.model1.answer)}</textarea>
    </div>
    <button class="btn btn-secondary" id="m1-hint-btn">💡 Minta Petunjuk (${state.model1.hintsUsed})</button>
    ${state.model1.hintsUsed > 0 ? `<div class="feedback-box feedback-info">Petunjuk: Perhatikan lempeng yang berkurang massanya dan arah partikel kuning di kawat atas.</div>` : ''}
  `;

  document.getElementById('m1-ans').addEventListener('input', (ev) => {
    state.model1.answer = ev.target.value; saveState(); updateFooter();
  });
  document.getElementById('m1-hint-btn').addEventListener('click', () => {
    state.model1.hintsUsed++; saveState(); renderApp();
  });
}

// ==========================================
// LAYAR 3: EXPLORE MODEL 2 (6') — UJI "ELEKTRON BERENANG" (DRAG & DROP)
// ==========================================
function renderScreen3(visual, lkpd) {
  const m2 = state.model2;
  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 3: Explore (Model 2) — Zoom Permukaan Katode</span>
      <span class="kktp-badge">KKTP 2.1 · Bongkar M1</span>
    </div>
    ${legendHTML()}
    <div class="visual-stage">
      <svg viewBox="0 0 540 240" id="svg-model2" style="touch-action:none; user-select:none;">
        <!-- Cu Plate -->
        <rect x="20" y="20" width="130" height="200" fill="#ea580c" rx="4"/>
        <text x="85" y="125" text-anchor="middle" font-size="16" font-weight="bold" fill="#fff">Lempeng Cu</text>
        <!-- Solution -->
        <rect x="150" y="20" width="370" height="200" fill="#ffedd5" rx="4"/>
        <text x="340" y="45" text-anchor="middle" font-size="13" font-weight="bold" fill="#9a3412">Larutan CuSO₄ (seret e⁻ ke sini)</text>
        <!-- Cu2+ ions -->
        <g id="m2-ions">
          <circle cx="220" cy="85" r="15" fill="#ea580c" opacity="0.9"/><text x="220" y="89" text-anchor="middle" font-size="10" font-weight="bold" fill="#fff">Cu²⁺</text>
          <circle cx="250" cy="155" r="15" fill="#ea580c" opacity="0.9"/><text x="250" y="159" text-anchor="middle" font-size="10" font-weight="bold" fill="#fff">Cu²⁺</text>
          <circle cx="310" cy="115" r="15" fill="#ea580c" opacity="0.9"/><text x="310" y="119" text-anchor="middle" font-size="10" font-weight="bold" fill="#fff">Cu²⁺</text>
        </g>
        <!-- Deposited Cu atoms -->
        <g id="m2-deposits"></g>
        <!-- Draggable Electron -->
        <g id="drag-e-group" style="cursor:grab;">
          <circle id="drag-e" cx="130" cy="120" r="13" fill="#eab308" stroke="#854d0e" stroke-width="2.5"/>
          <text id="drag-e-txt" x="130" y="124" text-anchor="middle" font-size="11" font-weight="bold" fill="#422006">e⁻</text>
        </g>
      </svg>
    </div>
    <div class="visual-controls">
      <span style="font-size:13px; color:var(--text-muted);">Seret partikel kuning <strong>e⁻</strong> dari lempeng Cu ke arah larutan (${m2.dragCount}/3 uji)</span>
    </div>
    <div id="m2-visual-msg" class="feedback-box feedback-info">
      ${m2.dragCount === 0 ? 'Seret elektron (e⁻) ke larutan CuSO₄ untuk menguji apakah elektron bisa berenang bebas.' : `Uji ke-${m2.dragCount}: Elektron langsung ditangkap oleh Cu²⁺ di permukaan katode membentuk endapan Cu(s)!`}
    </div>
  `;

  const svg = document.getElementById('svg-model2');
  const eCircle = document.getElementById('drag-e');
  const eText = document.getElementById('drag-e-txt');
  const deposits = document.getElementById('m2-deposits');
  let dragging = false;

  // Render existing deposited Cu(s) atoms
  for (let i = 0; i < Math.min(m2.dragCount, 5); i++) {
    const cy = 60 + i * 32;
    deposits.innerHTML += `<circle cx="152" cy="${cy}" r="10" fill="#c2410c" stroke="#7c2d12" stroke-width="1.5"/><text x="152" y="${cy + 3}" text-anchor="middle" font-size="8" fill="#fff">Cu</text>`;
  }

  function getSvgCoords(ev) {
    const rect = svg.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * 540,
      y: ((ev.clientY - rect.top) / rect.height) * 240
    };
  }

  eCircle.addEventListener('pointerdown', (ev) => {
    dragging = true;
    eCircle.setPointerCapture(ev.pointerId);
  });

  eCircle.addEventListener('pointermove', (ev) => {
    if (!dragging) return;
    const pt = getSvgCoords(ev);
    const cx = Math.max(30, Math.min(510, pt.x));
    const cy = Math.max(30, Math.min(210, pt.y));
    eCircle.setAttribute('cx', cx);
    eCircle.setAttribute('cy', cy);
    eText.setAttribute('x', cx);
    eText.setAttribute('y', cy + 4);

    if (cx > 175) {
      dragging = false;
      m2.dragCount++;
      saveState();
      renderApp();
    }
  });

  eCircle.addEventListener('pointerup', () => {
    if (!dragging) return;
    dragging = false;
    eCircle.setAttribute('cx', 130);
    eCircle.setAttribute('cy', 120);
    eText.setAttribute('x', 130);
    eText.setAttribute('y', 124);
  });

  lkpd.innerHTML = `
    <div class="panel-title"><span>LKPD 2 — Model 2</span></div>
    <div class="form-group">
      <label>1. Apakah elektron bisa berenang stabil di larutan?</label>
      <textarea id="m2-q1" placeholder="Tuliskan jawaban berdasarkan bukti uji...">${escapeHtml(m2.q1)}</textarea>
    </div>
    <div class="form-group">
      <label>2. Partikel apa yang menyambutnya di permukaan Cu?</label>
      <textarea id="m2-q2" placeholder="Tuliskan partikel penyambutnya...">${escapeHtml(m2.q2)}</textarea>
    </div>
  `;

  document.getElementById('m2-q1').addEventListener('input', (ev) => { m2.q1 = ev.target.value; saveState(); updateFooter(); });
  document.getElementById('m2-q2').addEventListener('input', (ev) => { m2.q2 = ev.target.value; saveState(); updateFooter(); });
}

// ==========================================
// LAYAR 4: EXPLORE MODEL 3 (9') — PERAN JEMBATAN GARAM
// ==========================================
function renderScreen4(visual, lkpd) {
  const m3 = state.model3;
  const mis = state.missions;
  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 4: Explore (Model 3) — Misi Eksplorasi & Jembatan Garam</span>
      <span class="kktp-badge">KKTP 2.2</span>
    </div>
    ${legendHTML()}
    <div id="sim-explore-mount"></div>
  `;

  window.SelDaniellSim(document.getElementById('sim-explore-mount'), {
    electrodes: ['Zn', 'Cu'],
    bridgeElectrolyte: 'KNO3',
    simState: state.simExplore,
    lockedProbes: false,
    onChange: (next, action) => {
      state.simExplore = next;
      m3.bridgeAttached = next.bridgeAttached;
      if (action === 'toggle_bridge' || action === 'drag_bridge_out') m3.toggleCount++;
      logSimAction('Explore', action, `Bridge:${next.bridgeAttached} Zn:${next.anodeDipped} Probe:${next.probeMode}`);
      renderApp();
    },
    onReset: () => {
      state.simExplore = { bridgeAttached: true, anodeDipped: true, cathodeDipped: true, probeMode: 'normal' };
      logSimAction('Explore', 'reset_sim');
      renderApp();
    }
  });

  const ionFeedback = (m3.no3Target && m3.kTarget)
    ? (m3.no3Target === 'anode' && m3.kTarget === 'katode'
      ? '<div class="feedback-box feedback-success">✓ Tepat! NO₃⁻ menuju anode (menyeimbangkan Zn²⁺) dan K⁺ menuju katode.</div>'
      : '<div class="feedback-box feedback-danger">✗ Coba lagi dengan melihat animasi: muatan positif berlebih di anode harus dinetralkan anion.</div>')
    : '';

  lkpd.innerHTML = `
    <div class="panel-title"><span>LKPD 2 — Model 3</span></div>
    <div class="form-group">
      <label>Lacak arah migrasi ion jembatan garam:</label>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
        <select id="m3-no3">
          <option value="">NO₃⁻ menuju...</option>
          <option value="anode" ${m3.no3Target === 'anode' ? 'selected' : ''}>Bejana Anode (Zn)</option>
          <option value="katode" ${m3.no3Target === 'katode' ? 'selected' : ''}>Bejana Katode (Cu)</option>
        </select>
        <select id="m3-k">
          <option value="">K⁺ menuju...</option>
          <option value="anode" ${m3.kTarget === 'anode' ? 'selected' : ''}>Bejana Anode (Zn)</option>
          <option value="katode" ${m3.kTarget === 'katode' ? 'selected' : ''}>Bejana Katode (Cu)</option>
        </select>
      </div>
    </div>
    ${ionFeedback}
    <div class="form-group">
      <label>1. Mengapa NO₃⁻ dan K⁺ bergerak ke bejana tersebut?</label>
      <textarea id="m3-q1" placeholder="Jelaskan alasan kenetralan muatan...">${escapeHtml(m3.q1)}</textarea>
    </div>
    <div class="form-group">
      <label>2. Apa yang terjadi pada muatan tiap bejana jika jembatan garam dicabut?</label>
      <textarea id="m3-q2" placeholder="Tuliskan pengamatanmu...">${escapeHtml(m3.q2)}</textarea>
    </div>
  `;

  document.getElementById('m3-no3').addEventListener('change', (ev) => { m3.no3Target = ev.target.value; saveState(); renderApp(); });
  document.getElementById('m3-k').addEventListener('change', (ev) => { m3.kTarget = ev.target.value; saveState(); renderApp(); });
  document.getElementById('m3-q1').addEventListener('input', (ev) => { m3.q1 = ev.target.value; saveState(); updateFooter(); });
  document.getElementById('m3-q2').addEventListener('input', (ev) => { m3.q2 = ev.target.value; saveState(); updateFooter(); });
}

// ==========================================
// LAYAR 5: EXPLAIN (12') — RESOLUSI & SIMBOLIK
// ==========================================
function renderScreen5(visual, lkpd) {
  const ex = state.explain;
  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 5: Explain — Resolusi & Representasi Simbolik</span>
      <span class="kktp-badge">KKTP 1.2 & 2.3</span>
    </div>
    <div class="info-box">
      <strong>Peneguhan Konsep:</strong> Anode = oksidasi = sumber e⁻ = kutub (−) pada sel Volta; Katode = reduksi = kutub (+).
    </div>
    <div style="background:#f8fafc; border:1px solid var(--border); border-radius:8px; padding:12px;">
      <strong>Persamaan Reaksi Bertahap:</strong>
      <ul style="padding-left:18px; margin-top:6px; font-family:monospace; font-size:14px;">
        <li>(1) Anode (−, oksidasi): <strong>Zn(s) → Zn²⁺(aq) + 2e⁻</strong></li>
        <li>(2) Katode (+, reduksi): <strong>Cu²⁺(aq) + 2e⁻ → Cu(s)</strong></li>
        <li>(3) Reaksi total: <strong>Zn(s) + Cu²⁺(aq) → Zn²⁺(aq) + Cu(s)</strong></li>
        <li>(4) Notasi sel IUPAC: <strong>Zn(s) | Zn²⁺(aq) || Cu²⁺(aq) | Cu(s)</strong></li>
      </ul>
    </div>
    <div style="background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:10px; font-size:13px;">
      <strong>Bandingkan Prediksimu (Layar 1):</strong><br/>
      Prediksi kutub (+): <strong>${state.engage.positivePole || '—'}</strong> (Bukti: <strong>Cu</strong>) ·
      Prediksi e⁻ di larutan: <strong>${state.engage.eSolution || '—'}</strong> (Bukti: <strong>Tidak, hanya ion</strong>)
    </div>
  `;

  lkpd.innerHTML = `
    <div class="panel-title"><span>LKPD 1 & Model 4 (Lembar Rumpang)</span></div>
    <div class="form-group">
      <label>Mengapa Zn menjadi kutub negatif (−) pada sel Volta?</label>
      <textarea id="ex-guide" placeholder="Kesimpulan Akhir Kelompok...">${escapeHtml(ex.guidingAns)}</textarea>
    </div>
    <div class="form-group">
      <label>Lengkapi Notasi Sel IUPAC (Model 4):</label>
      <select id="ex-blank4">
        <option value="">-- Pilih notasi sel yang benar --</option>
        <option value="correct" ${ex.blank4 === 'correct' ? 'selected' : ''}>Zn(s) | Zn²⁺(aq) || Cu²⁺(aq) | Cu(s)</option>
        <option value="wrong1" ${ex.blank4 === 'wrong1' ? 'selected' : ''}>Cu(s) | Cu²⁺(aq) || Zn²⁺(aq) | Zn(s)</option>
      </select>
    </div>
    ${ex.blank4 === 'correct' ? '<div class="feedback-box feedback-success">✓ Benar! Anode ditulis di sebelah kiri jembatan garam (||), katode di sebelah kanan.</div>' : ''}
    ${ex.blank4 === 'wrong1' ? '<div class="feedback-box feedback-danger">✗ Belum tepat. Ingat: Anode (oksidasi) selalu di kiri || Katode (reduksi) di kanan.</div>' : ''}
  `;

  document.getElementById('ex-guide').addEventListener('input', (ev) => { ex.guidingAns = ev.target.value; saveState(); updateFooter(); });
  document.getElementById('ex-blank4').addEventListener('change', (ev) => { ex.blank4 = ev.target.value; saveState(); renderApp(); });
}

// ==========================================
// LAYAR 6: ELABORATE (8') — TRANSFER KE SEL Mg–Cu
// ==========================================
function renderScreen6(visual, lkpd) {
  const el = state.elaborate;
  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 6: Elaborate — Transfer ke Sel Mg–Cu</span>
      <span class="kktp-badge">KKTP 1.1, 1.2, 2.3</span>
    </div>
    <div class="info-box">
      <strong>Data:</strong> Mg lebih mudah teroksidasi daripada Cu. Jembatan garam berisi NaNO₃.
    </div>
    <div id="sim-elaborate-mount"></div>
  `;

  window.SelDaniellSim(document.getElementById('sim-elaborate-mount'), {
    electrodes: ['Mg', 'Cu'],
    bridgeElectrolyte: 'NaNO3',
    simState: state.simElaborate,
    lockedProbes: false,
    onChange: (next, action) => {
      state.simElaborate = next;
      logSimAction('Elaborate', action, `Mg-Cu Probe:${next.probeMode}`);
      renderApp();
    },
    onReset: () => {
      state.simElaborate = { bridgeAttached: true, anodeDipped: true, cathodeDipped: true, probeMode: 'normal' };
      logSimAction('Elaborate', 'reset_sim');
      renderApp();
    }
  });

  lkpd.innerHTML = `
    <div class="panel-title"><span>Analisis Sel Mg–Cu</span></div>
    <div class="form-group">
      <label>1. Elektroda manakah yang menjadi Anode (−)?</label>
      <select id="el-anode">
        <option value="">-- Pilih Anode (−) --</option>
        <option value="Mg" ${el.anode === 'Mg' ? 'selected' : ''}>Magnesium (Mg)</option>
        <option value="Cu" ${el.anode === 'Cu' ? 'selected' : ''}>Tembaga (Cu)</option>
      </select>
    </div>
    <div class="form-group">
      <label>2. Arah aliran elektron di kawat luar:</label>
      <select id="el-edir">
        <option value="">-- Pilih arah e⁻ --</option>
        <option value="Mg->Cu" ${el.eDirection === 'Mg->Cu' ? 'selected' : ''}>Dari Mg ke Cu</option>
        <option value="Cu->Mg" ${el.eDirection === 'Cu->Mg' ? 'selected' : ''}>Dari Cu ke Mg</option>
      </select>
    </div>
    <div class="form-group">
      <label>3. Tuliskan Notasi Sel Mg–Cu:</label>
      <input type="text" id="el-not" placeholder="Contoh: Mg(s) | Mg²⁺(aq) || Cu²⁺(aq) | Cu(s)" value="${escapeHtml(el.notation)}" />
    </div>
    <div class="form-group">
      <label>4. Tantangan Tambahan: Arah migrasi NO₃⁻ dan Na⁺:</label>
      <input type="text" id="el-ion" placeholder="NO₃⁻ ke ..., Na⁺ ke ..." value="${escapeHtml(el.ionChallenge)}" />
    </div>
  `;

  document.getElementById('el-anode').addEventListener('change', (ev) => { el.anode = ev.target.value; saveState(); updateFooter(); });
  document.getElementById('el-edir').addEventListener('change', (ev) => { el.eDirection = ev.target.value; saveState(); updateFooter(); });
  document.getElementById('el-not').addEventListener('input', (ev) => { el.notation = ev.target.value; saveState(); updateFooter(); });
  document.getElementById('el-ion').addEventListener('input', (ev) => { el.ionChallenge = ev.target.value; saveState(); });
}

// ==========================================
// LAYAR 7: EVALUATE (5') — TWO-TIER EXIT TICKET
// ==========================================
function renderScreen7(visual, lkpd) {
  const ev = state.evaluate;
  const cat1 = categorizeTwoTier(ev.q1Tier1 === 'B', ev.q1Tier2 === 'B');
  const cat3 = categorizeTwoTier(ev.q3Tier1 === 'A', ev.q3Tier2 === 'A');

  visual.innerHTML = `
    <div class="panel-title">
      <span>Layar 7: Evaluate — Tabel Perbandingan & Exit Ticket</span>
      <span class="kktp-badge">KKTP 1.1 & 2.1</span>
    </div>
    <table class="data-table">
      <thead><tr><th>Aspek</th><th>Anode</th><th>Katode</th></tr></thead>
      <tbody>
        <tr><td>Proses</td><td><input type="text" id="ev-ap" placeholder="Oksidasi/Reduksi?" value="${escapeHtml(ev.tableAnodeProc)}"/></td><td><input type="text" id="ev-kp" placeholder="Oksidasi/Reduksi?" value="${escapeHtml(ev.tableKatodeProc)}"/></td></tr>
        <tr><td>Polaritas Sel Volta</td><td>Kutub Negatif (−)</td><td>Kutub Positif (+)</td></tr>
      </tbody>
    </table>
    <div class="form-group">
      <label>Refleksi Individu:</label>
      <textarea id="ev-refl" placeholder="Pemahamanku berubah dari ... menjadi ...">${escapeHtml(ev.reflection)}</textarea>
    </div>
  `;

  lkpd.innerHTML = `
    <div class="panel-title"><span>Exit Ticket Two-Tier (Individu)</span></div>
    <div class="form-group">
      <label><strong>Soal 1 (KKTP 1.1):</strong> Pada sel Zn–Cu, Zn bertindak sebagai kutub...</label>
      <select id="ev-q1t1">
        <option value="">-- Tingkat 1: Jawaban --</option>
        <option value="A" ${ev.q1Tier1 === 'A' ? 'selected' : ''}>Positif (+)</option>
        <option value="B" ${ev.q1Tier1 === 'B' ? 'selected' : ''}>Negatif (−)</option>
      </select>
      <select id="ev-q1t2" style="margin-top:4px;">
        <option value="">-- Tingkat 2: Alasan --</option>
        <option value="A" ${ev.q1Tier2 === 'A' ? 'selected' : ''}>Karena menerima elektron dari Cu</option>
        <option value="B" ${ev.q1Tier2 === 'B' ? 'selected' : ''}>Karena mengalami oksidasi dan melepas elektron</option>
      </select>
      ${ev.q1Tier1 && ev.q1Tier2 ? `<small style="color:var(--primary); font-weight:600;">Status: ${cat1}</small>` : ''}
    </div>

    <div class="form-group">
      <label><strong>Soal 3 (KKTP 2.1):</strong> Di dalam larutan dan jembatan garam, arus listrik dihantarkan oleh...</label>
      <select id="ev-q3t1">
        <option value="">-- Tingkat 1: Jawaban --</option>
        <option value="A" ${ev.q3Tier1 === 'A' ? 'selected' : ''}>Pergerakan ion-ion (kation & anion)</option>
        <option value="B" ${ev.q3Tier1 === 'B' ? 'selected' : ''}>Elektron yang berenang bebas</option>
      </select>
      <select id="ev-q3t2" style="margin-top:4px;">
        <option value="">-- Tingkat 2: Alasan --</option>
        <option value="A" ${ev.q3Tier2 === 'A' ? 'selected' : ''}>Elektron langsung ditangkap kation di permukaan katode</option>
        <option value="B" ${ev.q3Tier2 === 'B' ? 'selected' : ''}>Elektron dapat melewati jembatan garam menuju anode</option>
      </select>
      ${ev.q3Tier1 && ev.q3Tier2 ? `<small style="color:var(--primary); font-weight:600;">Status: ${cat3}</small>` : ''}
    </div>
  `;

  document.getElementById('ev-ap').addEventListener('input', (e) => { ev.tableAnodeProc = e.target.value; saveState(); });
  document.getElementById('ev-kp').addEventListener('input', (e) => { ev.tableKatodeProc = e.target.value; saveState(); });
  document.getElementById('ev-refl').addEventListener('input', (e) => { ev.reflection = e.target.value; saveState(); updateFooter(); });
  document.getElementById('ev-q1t1').addEventListener('change', (e) => { ev.q1Tier1 = e.target.value; saveState(); renderApp(); });
  document.getElementById('ev-q1t2').addEventListener('change', (e) => { ev.q1Tier2 = e.target.value; saveState(); renderApp(); });
  document.getElementById('ev-q3t1').addEventListener('change', (e) => { ev.q3Tier1 = e.target.value; saveState(); renderApp(); });
  document.getElementById('ev-q3t2').addEventListener('change', (e) => { ev.q3Tier2 = e.target.value; saveState(); renderApp(); });
}

function categorizeTwoTier(t1Ok, t2Ok) {
  if (t1Ok && t2Ok) return 'Konsep Dipahami (Benar–Benar)';
  if (t1Ok || t2Ok) return 'Dipahami Sebagian / Tebakan';
  return 'Miskonsepsi Masih Ada (Salah–Salah)';
}

// ==========================================
// LAYAR 8: TUGAS LANJUTAN (DI LUAR JAM TATAP MUKA)
// ==========================================
function renderScreen8(visual, lkpd, mainGrid) {
  mainGrid.classList.add('single-col');
  visual.style.display = 'none';
  lkpd.innerHTML = `
    <div class="panel-title">
      <span>Layar 8: Tugas Lanjutan (Model 5 & Uraian)</span>
      <span class="kktp-badge">Di Luar Jam Tatap Muka</span>
    </div>
    <div class="info-box">
      Tugas ini dapat dikerjakan di luar jam pelajaran. Data tersimpan otomatis di perangkat kelompok.
    </div>
    <div class="form-group">
      <label>Model 5 LKPD 2 — Tugas Pemetaan Partikel (e⁻ dan ion pada diagram sel):</label>
      <textarea id="t-m5" placeholder="Jelaskan pemetaan elektron di kawat luar dan ion di larutan/jembatan garam...">${escapeHtml(state.tugas.model5Map)}</textarea>
    </div>
    <div class="form-group">
      <label>Soal Uraian (Nomor 2, 4, dan 5):</label>
      <textarea id="t-ur" placeholder="Tuliskan jawaban uraian nomor 2, 4, dan 5...">${escapeHtml(state.tugas.uraian)}</textarea>
    </div>
    <button class="btn btn-success" id="btn-export-csv-student">⬇ Unduh Rekap Jawaban (CSV)</button>
  `;

  document.getElementById('t-m5').addEventListener('input', (e) => { state.tugas.model5Map = e.target.value; saveState(); });
  document.getElementById('t-ur').addEventListener('input', (e) => { state.tugas.uraian = e.target.value; saveState(); });
  document.getElementById('btn-export-csv-student').addEventListener('click', exportCSV);
}

// ==========================================
// HALAMAN GURU (MODAL)
// ==========================================
function openTeacherModal() {
  if (!state.isGuruLoggedIn) {
    const pin = prompt('Halaman Guru terkunci. Masukkan PIN Guru (default: 1234):');
    if (pin !== '1234') {
      if (pin !== null) alert('PIN Guru salah.');
      return;
    }
    state.isGuruLoggedIn = true;
    state.viewMode = 'guru';
    saveState();
    renderApp();
  }

  const body = document.getElementById('teacher-body');
  const records = Object.values(getClassRecords());
  const m1Flag = state.engage.eSolution === 'ya' ? 'Terdeteksi M1 (e⁻ di larutan)' : 'Tidak terdeteksi M1';
  const m2Flag = state.engage.positivePole === 'Zn' ? 'Terdeteksi M2 (Anode dianggap +)' : 'Tidak terdeteksi M2';
  const cat1 = categorizeTwoTier(state.evaluate.q1Tier1 === 'B', state.evaluate.q1Tier2 === 'B');
  const cat3 = categorizeTwoTier(state.evaluate.q3Tier1 === 'A', state.evaluate.q3Tier2 === 'A');

  body.innerHTML = `
    <div class="info-box">
      <strong>Mode Guru Aktif</strong> · Total kelompok terekam: <strong>${records.length}</strong>
    </div>
    <div style="font-size:13px;">
      <strong>Rekap Progress Siswa / Kelompok:</strong>
      <div style="overflow-x:auto; margin-top:4px;">
        <table class="data-table">
          <thead><tr><th>Kelompok</th><th>Peserta</th><th>Layar</th><th>Prediksi (+)</th><th>Notasi Mg–Cu</th><th>Update</th></tr></thead>
          <tbody>
            ${records.length === 0
              ? '<tr><td colspan="6"><em>Belum ada kelompok yang masuk.</em></td></tr>'
              : records.map(r => `<tr><td>${escapeHtml(r.groupName)}</td><td>${escapeHtml(r.studentName)}</td><td>Layar ${r.screen}</td><td>${r.positivePole || '—'}</td><td>${escapeHtml(r.notationMgCu || '—')}</td><td>${r.updatedAt}</td></tr>`).join('')
            }
          </tbody>
        </table>
      </div>
    </div>
    <table class="data-table">
      <thead><tr><th>Pemantauan Kelompok Aktif (${escapeHtml(state.group.groupName || '—')})</th><th>Status</th></tr></thead>
      <tbody>
        <tr><td>Peta Miskonsepsi Layar 1 (M1 & M2)</td><td>${m1Flag} | ${m2Flag}</td></tr>
        <tr><td>Rekap Evaluate KKTP 1.1 & 2.1</td><td>S1: ${state.evaluate.q1Tier1 ? cat1 : '—'} | S3: ${state.evaluate.q3Tier1 ? cat3 : '—'}</td></tr>
      </tbody>
    </table>
    <div style="font-size:13px;">
      <strong>Log Aktivitas Simulator Terbaru:</strong>
      <div style="max-height:100px; overflow-y:auto; border:1px solid var(--border); border-radius:8px; padding:8px; margin-top:4px; background:var(--surface-alt);">
        ${state.actionLog.length === 0 ? '<em>Belum ada aktivitas simulator.</em>' : state.actionLog.slice(0, 8).map(l => `<div><code>${l.time}</code> [${l.screen}] <strong>${l.action}</strong> ${l.detail}</div>`).join('')}
      </div>
    </div>
    <div style="display:flex; gap:10px; flex-wrap:wrap;">
      <button class="btn btn-primary" id="t-export-csv">⬇ Unduh Rekap Excel (.csv)</button>
      <button class="btn btn-secondary" id="t-logout-guru">🔒 Keluar Mode Guru</button>
      <button class="btn btn-warning" id="t-reset-data">🗑 Reset Data</button>
    </div>
  `;

  document.getElementById('t-export-csv').addEventListener('click', exportCSV);
  document.getElementById('t-logout-guru').addEventListener('click', () => {
    state.isGuruLoggedIn = false;
    state.viewMode = 'siswa';
    saveState();
    document.getElementById('modal-teacher').classList.add('hidden');
    renderApp();
  });
  document.getElementById('t-reset-data').addEventListener('click', () => {
    if (confirm('Reset seluruh data kelompok di perangkat ini?')) {
      localStorage.removeItem(STORAGE_KEY);
      state = structuredClone(defaultState);
      document.getElementById('modal-teacher').classList.add('hidden');
      goToScreen(0);
    }
  });
  document.getElementById('modal-teacher').classList.remove('hidden');
}

function exportCSV() {
  const records = Object.values(getClassRecords());
  const header = ['Kelompok', 'Peserta', 'Peran', 'Layar_Aktif', 'Prediksi_Kutub_Positif', 'Prediksi_e_Larutan', 'M2_Uji_Count', 'Notasi_MgCu', 'Eval_Q1_T1', 'Eval_Q1_T2', 'Eval_Q3_T1', 'Eval_Q3_T2', 'Waktu_Update'];
  const dataRows = records.length > 0
    ? records.map(r => [r.groupName, r.studentName, r.role, r.screen, r.positivePole, r.eSolution, r.m2DragCount, r.notationMgCu, r.q1Tier1, r.q1Tier2, r.q3Tier1, r.q3Tier2, r.updatedAt])
    : [[state.group.groupName, state.group.studentName, state.group.role, state.screen, state.engage.positivePole, state.engage.eSolution, state.model2.dragCount, state.elaborate.notation, state.evaluate.q1Tier1, state.evaluate.q1Tier2, state.evaluate.q3Tier1, state.evaluate.q3Tier2, '']];
  const rows = [header, ...dataRows];
  const csv = rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Rekap_JejakVolta_Kelas.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// INIT EVENT LISTENERS
function initLoginGate() {
  const loginScreen = document.getElementById('login-screen');
  const appShell = document.getElementById('app');
  const form = document.getElementById('login-form');
  const regExtra = document.getElementById('register-extra');
  const toggleBtn = document.getElementById('btn-toggle-register');
  const toggleText = document.getElementById('login-toggle-text');
  const submitBtn = document.getElementById('btn-login-submit');
  const errBox = document.getElementById('login-error');
  let isRegister = false;

  toggleBtn.addEventListener('click', () => {
    isRegister = !isRegister;
    regExtra.classList.toggle('hidden', !isRegister);
    submitBtn.textContent = isRegister ? '📝 Daftar & Masuk' : '↪ Masuk';
    toggleText.textContent = isRegister ? 'Sudah punya akun?' : 'Belum punya akun siswa?';
    toggleBtn.textContent = isRegister ? 'Masuk di sini' : 'Daftar dengan Kode Kelas';
    errBox.classList.add('hidden');
  });

  function enterApp(email, name, groupCode, role, isGuru) {
    state.isGuruLoggedIn = isGuru;
    state.viewMode = isGuru ? 'guru' : 'siswa';
    if (!state.group.studentName) state.group.studentName = name || email.split('@')[0];
    if (!state.group.groupName) state.group.groupName = groupCode || (isGuru ? 'Guru' : 'Kelompok 1');
    if (role) state.group.role = role;
    saveState();
    loginScreen.classList.add('hidden');
    appShell.classList.remove('hidden');
    startStageTimer(state.screen);
    renderApp();
    if (isGuru) openTeacherModal();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errBox.classList.add('hidden');
    const email = document.getElementById('login-email').value.trim();
    const pass = document.getElementById('login-password').value;
    const regName = document.getElementById('reg-name').value.trim();
    const regCode = document.getElementById('reg-class-code').value.trim();
    const regRole = document.getElementById('reg-role').value;

    const isGuruEmail = (window.GURU_EMAILS || []).map(x => x.toLowerCase()).includes(email.toLowerCase());

    if (isRegister && isGuruEmail) {
      errBox.textContent = 'Email guru tidak dapat didaftarkan melalui form siswa.';
      errBox.classList.remove('hidden');
      return;
    }

    if (window.isFirebaseConfigured && window.fbAuth) {
      try {
        let cred;
        if (isRegister) {
          cred = await window.fbAuth.createUserWithEmailAndPassword(email, pass);
          await window.fbDb.collection('users').doc(cred.user.uid).set({
            email, name: regName, groupCode: regCode, role: regRole, userType: 'siswa'
          });
          enterApp(email, regName, regCode, regRole, false);
        } else {
          cred = await window.fbAuth.signInWithEmailAndPassword(email, pass);
          let data = {};
          try {
            const doc = await window.fbDb.collection('users').doc(cred.user.uid).get();
            if (doc.exists) data = doc.data();
          } catch (dbErr) {
            console.warn('Firestore read skipped:', dbErr.message);
          }
          const isGuru = data.userType === 'guru' || isGuruEmail;
          enterApp(email, data.name, data.groupCode, data.role, isGuru);
        }
      } catch (err) {
        errBox.textContent = err.message || 'Gagal masuk ke Firebase.';
        errBox.classList.remove('hidden');
      }
    } else {
      errBox.textContent = 'Firebase belum terkonfigurasi. Pastikan firebase-config.js sudah diisi dan disimpan.';
      errBox.classList.remove('hidden');
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const st = window.DataService?.getStudentSession();
  if (st) {
    const saved = window.DataService.getStudentProgress(st.studentId);
    if (saved) {
      state = deepMerge(state, saved);
    }
  }

  document.getElementById('btn-prev').addEventListener('click', () => goToScreen(state.screen - 1));
  document.getElementById('btn-next').addEventListener('click', () => goToScreen(state.screen + 1));
  document.getElementById('btn-home').addEventListener('click', () => goToScreen(0));
  document.getElementById('btn-help').addEventListener('click', () => document.getElementById('modal-help').classList.remove('hidden'));
  document.getElementById('close-help').addEventListener('click', () => document.getElementById('modal-help').classList.add('hidden'));
  const logoutBtn = document.getElementById('btn-student-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      window.DataService.logoutStudent();
      window.location.href = '/index.html';
    });
  }

  startStageTimer(state.screen);
  renderApp();
});
