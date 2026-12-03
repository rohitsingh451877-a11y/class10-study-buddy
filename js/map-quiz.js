// Interactive India SVG Outline Map Quiz (official Survey of India boundary SVG)

const INDIA_SVG_PATH = 'assets/maps/india-survey-of-india.svg';
const INDIA_VIEWBOX = '0 0 793.76 1122.5601';
const INDIA_VB_W = 793.76;
const INDIA_VB_H = 1122.5601;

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

export function renderMapQuizView(container, chapterMeta, chapterData, navigate) {
  const allPoints = chapterData.mapPoints || [];
  if (allPoints.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No map points in this chapter</h2>
        <button class="btn btn-primary" type="button" id="map-back-btn">Back</button>
      </div>
    `;
    container.querySelector('#map-back-btn').addEventListener('click', () => navigate(`#/chapter/${chapterMeta.id}`));
    return;
  }

  const categories = Array.from(new Set(allPoints.map((p) => p.categoryLabel || p.category)));
  let activeCat = 'all';
  let showHints = false; // Toggle to display candidate dots on the map
  let queue = [];
  let idx = 0;
  let score = 0;
  let lastAttempt = null; // { tapX, tapY, target, isCorrect }

  function rebuildQueue() {
    const filtered = activeCat === 'all'
      ? allPoints
      : allPoints.filter((p) => (p.categoryLabel || p.category) === activeCat);
    queue = shuffleArray(filtered);
    idx = 0;
    score = 0;
    lastAttempt = null;
  }

  function render() {
    const catChips = categories.length > 1
      ? `
        <div class="filter-row" role="group" aria-label="Filter map category">
          <button class="filter-chip ${activeCat === 'all' ? 'active' : ''}" type="button" data-cat="all">
            All (${allPoints.length})
          </button>
          ${categories.map((cat) => `
            <button class="filter-chip ${activeCat === cat ? 'active' : ''}" type="button" data-cat="${escapeHtml(cat)}">
              ${escapeHtml(cat)}
            </button>
          `).join('')}
        </div>
      `
      : '';

    if (idx >= queue.length) {
      container.innerHTML = `
        <div class="page-header">
          <span class="chapter-num">${escapeHtml(chapterMeta.title)} · India Map Work</span>
          <h1 class="page-title">🗺️ Map Quiz Complete</h1>
        </div>
        ${catChips}
        <div class="summary-card">
          <div style="font-size: 2.2rem;" aria-hidden="true">${score >= Math.ceil(queue.length * 0.7) ? '🗺️' : '📍'}</div>
          <h2>Score: ${score} / ${queue.length}</h2>
          <p class="page-subtitle">Tap accuracy: ${Math.round((score / queue.length) * 100)}%</p>
          <div class="summary-actions">
            <button class="btn btn-primary" type="button" id="restart-map-btn">Practice Map Again</button>
            <button class="btn btn-secondary" type="button" id="back-ch-map-btn">Back to Chapter</button>
          </div>
        </div>
      `;
      bindCategoryEvents();
      container.querySelector('#restart-map-btn').addEventListener('click', () => {
        rebuildQueue();
        render();
      });
      container.querySelector('#back-ch-map-btn').addEventListener('click', () => {
        navigate(`#/chapter/${chapterMeta.id}`);
      });
      return;
    }

    const pt = queue[idx];
    const answered = lastAttempt !== null;

    // Candidate dots if showHints is enabled (before answering)
    const hintDotsSvg = (!answered && showHints)
      ? queue.map((qPt) => `
          <circle cx="${qPt.x}" cy="${qPt.y}" r="8" fill="#2563eb" fill-opacity="0.45" stroke="#ffffff" stroke-width="2" />
        `).join('')
      : '';

    let feedbackSvg = '';
    if (answered) {
      const target = lastAttempt.target;
      const r = target.radius || 30;
      feedbackSvg = `
        <circle cx="${target.x}" cy="${target.y}" r="${r}" fill="#16a34a" fill-opacity="0.2" stroke="#16a34a" stroke-width="2.5" stroke-dasharray="5 3" />
        <circle cx="${target.x}" cy="${target.y}" r="9" fill="#16a34a" stroke="#ffffff" stroke-width="2.5" />
        ${!lastAttempt.isCorrect ? `
          <line x1="${lastAttempt.tapX}" y1="${lastAttempt.tapY}" x2="${target.x}" y2="${target.y}" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="4 3" />
          <circle cx="${lastAttempt.tapX}" cy="${lastAttempt.tapY}" r="8" fill="#dc2626" stroke="#ffffff" stroke-width="2.5" />
        ` : ''}
      `;
    }

    container.innerHTML = `
      <div class="page-header">
        <span class="chapter-num">${escapeHtml(chapterMeta.title)} · India Map Work</span>
        <h1 class="page-title">🗺️ Tap on the Map</h1>
      </div>

      ${catChips}

      <div class="study-topbar">
        <span>Location ${idx + 1} of ${queue.length} · Score: ${score}</span>
        <button class="filter-chip ${showHints ? 'active' : ''}" type="button" id="toggle-pins-btn" style="min-height: 34px; padding: 4px 10px;">
          ${showHints ? 'Hide Hint Pins' : 'Show Hint Pins'}
        </button>
      </div>

      <section class="quiz-card" style="padding: 14px;">
        <div class="flashcard-badges">
          <span class="type-badge">${escapeHtml(pt.categoryLabel || pt.category)}</span>
          <span class="topic-badge">${escapeHtml(pt.state || '')}</span>
        </div>
        <p class="quiz-question" style="margin: 8px 0 12px;">${escapeHtml(pt.prompt || `Locate: ${pt.name}`)}</p>

        <div class="map-stage" id="india-map-stage">
          <div class="svg-layer-wrap map-aspect">
            <img src="./${INDIA_SVG_PATH}" alt="Official Outline Map of India" class="base-diagram-img" draggable="false">
            <svg class="overlay-svg" id="india-overlay-svg" viewBox="${INDIA_VIEWBOX}" preserveAspectRatio="xMidYMid meet">
              ${hintDotsSvg}
              ${feedbackSvg}
            </svg>
          </div>
        </div>

        ${answered ? `
          <div class="explanation-box ${lastAttempt.isCorrect ? 'is-correct' : 'is-wrong'}" style="margin-top: 12px;">
            <p class="explanation-title">${lastAttempt.isCorrect ? `✓ Correct! ${escapeHtml(pt.name)}` : `✕ That was ${escapeHtml(pt.name)} (${escapeHtml(pt.state || '')})`}</p>
            <p class="explanation-text">${escapeHtml(pt.explanation || '')}</p>
            ${pt.verify ? '<span class="verify-note">Flagged for visual coordinate / syllabus check</span>' : ''}
          </div>
          <div style="margin-top: 12px;">
            <button class="btn btn-primary btn-block" type="button" id="next-map-btn">
              ${idx + 1 < queue.length ? 'Next Location →' : 'See Map Score →'}
            </button>
          </div>
        ` : `
          <p class="flashcard-footer-hint" style="margin-top: 8px;">Tap directly on the India map where you think this place lies.</p>
        `}
      </section>
    `;

    bindCategoryEvents();

    const togglePinsBtn = container.querySelector('#toggle-pins-btn');
    if (togglePinsBtn) {
      togglePinsBtn.addEventListener('click', () => {
        showHints = !showHints;
        render();
      });
    }

    if (!answered) {
      const overlaySvg = container.querySelector('#india-overlay-svg');
      overlaySvg.addEventListener('click', (e) => {
        const rect = overlaySvg.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const tapX = ((e.clientX - rect.left) / rect.width) * INDIA_VB_W;
        const tapY = ((e.clientY - rect.top) / rect.height) * INDIA_VB_H;
        const dist = Math.hypot(tapX - pt.x, tapY - pt.y);
        const tolerance = pt.radius || 32;
        const isCorrect = dist <= tolerance;
        if (isCorrect) score += 1;
        lastAttempt = { tapX, tapY, target: pt, isCorrect };
        render();
      });
    } else {
      container.querySelector('#next-map-btn').addEventListener('click', () => {
        idx += 1;
        lastAttempt = null;
        render();
      });
    }
  }

  function bindCategoryEvents() {
    container.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeCat = btn.dataset.cat;
        rebuildQueue();
        render();
      });
    });
  }

  rebuildQueue();
  render();
}
