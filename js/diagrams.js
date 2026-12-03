// Interactive SVG Label-the-Diagram engine (tap-to-match & drag-and-drop)

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function renderDiagramsView(container, chapterMeta, chapterData, navigate) {
  const diagrams = chapterData.diagrams || [];
  if (diagrams.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No diagrams in this chapter</h2>
        <button class="btn btn-primary" type="button" id="diag-back-btn">Back</button>
      </div>
    `;
    container.querySelector('#diag-back-btn').addEventListener('click', () => navigate(`#/chapter/${chapterMeta.id}`));
    return;
  }

  let activeDiagIdx = 0;
  let shuffledLabels = [];
  let matchedIds = new Set();
  let selectedLabelId = null;
  let selectedPinId = null;
  let attempts = 0;
  let lastFeedback = null; // { ok: boolean, message: string, detail?: string }

  function initDiagramState() {
    const diag = diagrams[activeDiagIdx];
    shuffledLabels = shuffleArray(diag.labels || []);
    matchedIds = new Set();
    selectedLabelId = null;
    selectedPinId = null;
    attempts = 0;
    lastFeedback = null;
  }

  function tryMatch(pinId, labelId) {
    const diag = diagrams[activeDiagIdx];
    const target = diag.labels.find((l) => l.id === pinId);
    const chosen = diag.labels.find((l) => l.id === labelId);
    if (!target || !chosen || matchedIds.has(pinId)) return;

    attempts += 1;
    if (pinId === labelId) {
      matchedIds.add(pinId);
      selectedLabelId = null;
      selectedPinId = null;
      lastFeedback = {
        ok: true,
        message: `✓ Correct: ${target.text}`,
        detail: target.description || ''
      };
    } else {
      selectedLabelId = null;
      selectedPinId = null;
      lastFeedback = {
        ok: false,
        message: `✕ Not "${chosen.text}" — check the shape/position and try again.`
      };
    }
    render();
  }

  function render() {
    const diag = diagrams[activeDiagIdx];
    const labels = diag.labels || [];
    const total = labels.length;
    const doneCount = matchedIds.size;
    const allDone = doneCount === total && total > 0;

    const tabsHtml = diagrams.length > 1
      ? `
        <div class="filter-row" role="tablist" aria-label="Choose diagram">
          ${diagrams.map((d, i) => `
            <button class="filter-chip ${i === activeDiagIdx ? 'active' : ''}" type="button" data-diag-idx="${i}">
              ${escapeHtml(d.shortTitle || d.title)}
            </button>
          `).join('')}
        </div>
      `
      : '';

    const [, , vbW, vbH] = (diag.viewBox || '0 0 500 500').split(/\s+/).map(Number);
    const pinRadius = Math.max(10, Math.min(vbW, vbH) * 0.036);
    const fontSize = Math.max(9, pinRadius * 0.95);

    const pinsSvg = labels
      .map((lbl, idx) => {
        const isMatched = matchedIds.has(lbl.id);
        const isSelected = selectedPinId === lbl.id;
        const fill = isMatched ? '#16a34a' : (isSelected ? '#d97706' : '#2563eb');
        const stroke = '#ffffff';
        const lineHtml = (lbl.anchorX !== undefined && lbl.anchorY !== undefined)
          ? `<line x1="${lbl.anchorX}" y1="${lbl.anchorY}" x2="${lbl.x}" y2="${lbl.y}" stroke="${fill}" stroke-width="${Math.max(1.5, pinRadius * 0.16)}" stroke-dasharray="${isMatched ? '' : '4 3'}" />
             <circle cx="${lbl.anchorX}" cy="${lbl.anchorY}" r="${Math.max(2.5, pinRadius * 0.25)}" fill="${fill}" />`
          : '';

        return `
          <g class="diag-pin ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''}"
             data-pin-id="${escapeHtml(lbl.id)}"
             role="button"
             tabindex="0"
             aria-label="Pin ${idx + 1}${isMatched ? ': ' + escapeHtml(lbl.text) : ''}">
            ${lineHtml}
            <circle cx="${lbl.x}" cy="${lbl.y}" r="${pinRadius}" fill="${fill}" stroke="${stroke}" stroke-width="${Math.max(1.8, pinRadius * 0.18)}" />
            <text x="${lbl.x}" y="${lbl.y}" dy="0.35em" text-anchor="middle" fill="#ffffff" font-size="${fontSize}" font-weight="700" font-family="system-ui, sans-serif">
              ${isMatched ? '✓' : idx + 1}
            </text>
          </g>
        `;
      })
      .join('');

    const chipsHtml = shuffledLabels
      .map((lbl) => {
        const isMatched = matchedIds.has(lbl.id);
        const isSelected = selectedLabelId === lbl.id;
        return `
          <button
            class="label-chip ${isMatched ? 'matched' : ''} ${isSelected ? 'selected' : ''}"
            type="button"
            draggable="${isMatched ? 'false' : 'true'}"
            data-label-id="${escapeHtml(lbl.id)}"
            ${isMatched ? 'disabled' : ''}>
            ${escapeHtml(lbl.text)}
          </button>
        `;
      })
      .join('');

    const matchedKeyHtml = labels
      .map((lbl, idx) => {
        if (!matchedIds.has(lbl.id)) return '';
        return `
          <div class="matched-key-item">
            <span class="matched-num">${idx + 1}</span>
            <div>
              <strong>${escapeHtml(lbl.text)}</strong>
              ${lbl.description ? `<p class="page-subtitle" style="margin:2px 0 0;">${escapeHtml(lbl.description)}</p>` : ''}
            </div>
          </div>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="page-header">
        <span class="chapter-num">${escapeHtml(chapterMeta.title)} · Diagram Recall</span>
        <h1 class="page-title">🔬 ${escapeHtml(diag.title)}</h1>
        <p class="page-subtitle">Tap a numbered pin and tap its matching label (or drag a label onto a pin).</p>
      </div>

      ${tabsHtml}

      <div class="study-topbar">
        <span>Matched: ${doneCount} / ${total}</span>
        <span>Attempts: ${attempts}</span>
      </div>

      <div class="diagram-stage">
        <div class="svg-layer-wrap">
          <img src="./${escapeHtml(diag.svgPath)}" alt="${escapeHtml(diag.title)}" class="base-diagram-img" draggable="false">
          <svg class="overlay-svg" viewBox="${escapeHtml(diag.viewBox)}" preserveAspectRatio="xMidYMid meet">
            ${pinsSvg}
          </svg>
        </div>
      </div>

      ${lastFeedback ? `
        <div class="explanation-box ${lastFeedback.ok ? 'is-correct' : 'is-wrong'}" style="margin-top:12px;">
          <p class="explanation-title">${escapeHtml(lastFeedback.message)}</p>
          ${lastFeedback.detail ? `<p class="explanation-text">${escapeHtml(lastFeedback.detail)}</p>` : ''}
        </div>
      ` : ''}

      ${allDone ? `
        <div class="summary-card" style="margin-top:14px;">
          <div style="font-size:2rem;" aria-hidden="true">🎉</div>
          <h2 style="margin:6px 0 4px;">Diagram Mastered!</h2>
          <p class="page-subtitle">Completed all ${total} labels in ${attempts} attempts.</p>
          <div class="summary-actions">
            <button class="btn btn-secondary" type="button" id="reset-diag-btn">Practice Again</button>
          </div>
        </div>
      ` : `
        <div class="label-bank-card">
          <div class="label-bank-header">
            <strong>Labels</strong>
            <span class="page-subtitle">
              ${selectedPinId
                ? 'Now tap the matching label'
                : (selectedLabelId ? 'Now tap a numbered pin on the diagram' : 'Tap or drag a label')}
            </span>
          </div>
          <div class="label-bank">${chipsHtml}</div>
        </div>
      `}

      ${doneCount > 0 ? `
        <div class="matched-key-list">
          <h2 class="section-heading">Revealed Parts</h2>
          ${matchedKeyHtml}
        </div>
      ` : ''}
    `;

    // Bind diagram tab switches
    container.querySelectorAll('[data-diag-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeDiagIdx = Number(btn.dataset.diagIdx);
        initDiagramState();
        render();
      });
    });

    // Bind pin clicks & drag-drop targets
    container.querySelectorAll('[data-pin-id]').forEach((pinEl) => {
      const pinId = pinEl.dataset.pinId;
      pinEl.addEventListener('click', () => {
        if (matchedIds.has(pinId)) return;
        if (selectedLabelId) {
          tryMatch(pinId, selectedLabelId);
        } else {
          selectedPinId = selectedPinId === pinId ? null : pinId;
          render();
        }
      });
      pinEl.addEventListener('dragover', (e) => {
        if (!matchedIds.has(pinId)) e.preventDefault();
      });
      pinEl.addEventListener('drop', (e) => {
        e.preventDefault();
        const droppedLabelId = e.dataTransfer.getData('text/plain');
        if (droppedLabelId) tryMatch(pinId, droppedLabelId);
      });
    });

    // Bind label chip clicks & dragstart
    container.querySelectorAll('[data-label-id]').forEach((chip) => {
      const labelId = chip.dataset.labelId;
      chip.addEventListener('click', () => {
        if (matchedIds.has(labelId)) return;
        if (selectedPinId) {
          tryMatch(selectedPinId, labelId);
        } else {
          selectedLabelId = selectedLabelId === labelId ? null : labelId;
          render();
        }
      });
      chip.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', labelId);
      });
    });

    const resetBtn = container.querySelector('#reset-diag-btn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        initDiagramState();
        render();
      });
    }
  }

  initDiagramState();
  render();
}
