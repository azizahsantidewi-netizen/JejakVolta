// Komponen UI: <PanelPetunjuk fase=... />
// Membaca teks dari window.PETUNJUK_FASE (src/data/petunjuk.js)

window.renderPanelPetunjuk = function renderPanelPetunjuk(container, {
  fase,
  state,
  secondsLeft,
  onToggleOpen,
  onToggleManualStep
}) {
  const data = window.PETUNJUK_FASE?.[fase];
  if (!data) {
    container.innerHTML = '';
    return;
  }

  const isOpen = state.petunjukOpen?.[fase] !== false;
  const remMin = Math.ceil((secondsLeft || 0) / 60);

  function isStepDone(step, idx) {
    const key = step.selesaiKetika;
    if (key === 'manual') return !!state.manualSteps?.[`${fase}_${idx}`];
    if (key === 'predFilled') return !!(state.engage.positivePole && state.engage.reason.trim() && state.engage.eWire && state.engage.eSolution);
    if (key === 'predLocked') return !!state.engage.locked;
    if (key === 'voltRevealed') return !!state.engage.revealed;
    if (key === 'engageReflFilled') return state.engage.reflection.trim() !== '';
    if (key === 'model1Filled') return state.model1.answer.trim() !== '';
    if (key === 'model2Done') return state.model2.dragCount >= 3 && state.model2.q1.trim() !== '' && state.model2.q2.trim() !== '';
    if (key === 'model3Done') return state.model3.no3Target === 'anode' && state.model3.kTarget === 'katode' && state.model3.q1.trim() !== '';
    if (key === 'explainGuideFilled') return state.explain.guidingAns.trim() !== '';
    if (key === 'explainBlankDone') return state.explain.blank4 !== '';
    if (key === 'elabAnodeFilled') return state.elaborate.anode !== '';
    if (key === 'elabEdirFilled') return state.elaborate.eDirection !== '';
    if (key === 'elabNotFilled') return state.elaborate.notation.trim() !== '';
    if (key === 'evalTableFilled') return state.evaluate.tableAnodeProc.trim() !== '' && state.evaluate.tableKatodeProc.trim() !== '';
    if (key === 'evalTicketDone') return state.evaluate.q1Tier1 !== '' && state.evaluate.q3Tier1 !== '';
    if (key === 'evalReflFilled') return state.evaluate.reflection.trim() !== '';
    return false;
  }

  const doneCount = data.langkah.filter((s, i) => isStepDone(s, i)).length;

  container.innerHTML = `
    <section class="petunjuk-card ${isOpen ? 'open' : 'collapsed'}" aria-labelledby="petunjuk-heading-${fase}">
      <div class="petunjuk-header">
        <div class="petunjuk-title-wrap">
          <span class="kktp-badge">${data.judul} · ${data.durasiMenit} mnt</span>
          <span class="petunjuk-timer-hint">Sisa disarankan: ~${remMin} mnt</span>
          <span class="petunjuk-progress" aria-live="polite">(${doneCount}/${data.langkah.length} langkah)</span>
        </div>
        <div class="petunjuk-actions">
          <button type="button" class="sim-btn-sm" id="btn-toggle-petunjuk" aria-expanded="${isOpen}" style="min-height:36px; padding:4px 10px;">
            ${isOpen ? '▲ Ciutkan' : '▼ Buka Petunjuk'}
          </button>
        </div>
      </div>

      ${isOpen ? `
        <div class="petunjuk-body">
          <h2 id="petunjuk-heading-${fase}" style="font-size:15px; color:var(--primary); margin-bottom:4px;">
            Tujuan: <span style="font-weight:600; color:var(--text);">${data.tujuan}</span>
          </h2>

          <div class="petunjuk-grid">
            <div>
              <strong style="font-size:13px;">Langkah Kerja:</strong>
              <ol class="petunjuk-checklist">
                ${data.langkah.map((step, idx) => {
                  const done = isStepDone(step, idx);
                  const isManual = step.selesaiKetika === 'manual';
                  return `
                    <li class="${done ? 'step-done' : ''}">
                      <label style="display:flex; gap:8px; align-items:flex-start; cursor:${isManual ? 'pointer' : 'default'};">
                        <input type="checkbox" data-step-idx="${idx}" ${done ? 'checked' : ''} ${isManual ? '' : 'disabled'} style="margin-top:4px; width:18px; height:18px;"/>
                        <span>${step.teks}</span>
                      </label>
                    </li>
                  `;
                }).join('')}
              </ol>
            </div>

            <div style="display:flex; flex-direction:column; gap:8px;">
              <div class="petunjuk-subbox" style="background:#fffbeb; border-color:#fde68a;">
                <strong style="font-size:13px; color:#b45309;">Jangan Lupa:</strong>
                <ul style="padding-left:16px; margin-top:2px; font-size:13px;">
                  ${data.ingat.map(t => `<li>${t}</li>`).join('')}
                </ul>
              </div>

              <div style="font-size:12px; color:var(--text-muted);">
                <strong>Syarat lanjut:</strong> ${data.syaratLanjut.join(' ')}
              </div>
            </div>
          </div>
        </div>
      ` : ''}
    </section>
  `;

  document.getElementById('btn-toggle-petunjuk').addEventListener('click', () => onToggleOpen(fase));
  container.querySelectorAll('input[data-step-idx]').forEach((cb) => {
    cb.addEventListener('change', (ev) => {
      onToggleManualStep(fase, Number(ev.target.dataset.stepIdx), ev.target.checked);
    });
  });
};
