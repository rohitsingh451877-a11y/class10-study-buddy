// Google <model-viewer> wrapper with lazy script loading and graceful offline/error fallback

const MODEL_VIEWER_CDN = 'https://ajax.googleapis.com/ajax/libs/model-viewer/3.5.0/model-viewer.min.js';
let scriptPromise = null;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function ensureModelViewerScript() {
  if (window.customElements && window.customElements.get('model-viewer')) {
    return Promise.resolve(true);
  }
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const script = document.createElement('script');
    script.type = 'module';
    script.src = MODEL_VIEWER_CDN;
    const timeout = window.setTimeout(() => resolve(false), 7000);
    script.onload = () => {
      window.clearTimeout(timeout);
      resolve(true);
    };
    script.onerror = () => {
      window.clearTimeout(timeout);
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptPromise;
}

export async function render3dViewer(container, chapterMeta, chapterData) {
  const models = chapterData.models3d || [];
  if (models.length === 0) {
    container.innerHTML = `<div class="empty-state"><h2>No 3D models for this chapter</h2></div>`;
    return;
  }

  let activeIdx = 0;

  async function renderActive() {
    const model = models[activeIdx];
    const tabsHtml = models.length > 1
      ? `
        <div class="filter-row" role="tablist" aria-label="Select 3D model">
          ${models.map((m, i) => `
            <button class="filter-chip ${i === activeIdx ? 'active' : ''}" type="button" data-model-idx="${i}">
              ${escapeHtml(m.title)}
            </button>
          `).join('')}
        </div>
      `
      : '';

    container.innerHTML = `
      <div class="page-header">
        <span class="chapter-num">${escapeHtml(chapterMeta.title)} · 3D Shape Explorer</span>
        <h1 class="page-title">${escapeHtml(model.title)}</h1>
        <p class="page-subtitle">${escapeHtml(model.caption || '')}</p>
      </div>

      ${tabsHtml}

      <div class="viewer-card">
        <div id="viewer-stage" class="viewer-stage">
          <div class="loading-state" style="border:none; box-shadow:none;">
            <div class="spinner" aria-hidden="true"></div>
            <p>Loading 3D viewer…</p>
          </div>
        </div>
        ${model.legend ? `<div class="viewer-legend">${escapeHtml(model.legend)}</div>` : ''}
        ${model.credits ? `<div class="viewer-credit">Source: ${escapeHtml(model.credits)}</div>` : ''}
      </div>
    `;

    container.querySelectorAll('[data-model-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeIdx = Number(btn.dataset.modelIdx);
        renderActive();
      });
    });

    const stage = container.querySelector('#viewer-stage');
    const loaded = await ensureModelViewerScript();

    if (!loaded || !window.customElements.get('model-viewer')) {
      showFallback(stage, model, '3D viewer requires an internet connection for the Google <model-viewer> component.');
      return;
    }

    stage.innerHTML = `
      <model-viewer
        id="active-mv"
        src="./${escapeHtml(model.src)}"
        alt="${escapeHtml(model.title)}"
        camera-controls
        auto-rotate
        touch-action="pan-y"
        shadow-intensity="0.8"
        interaction-prompt="auto"
        style="width: 100%; height: 340px; background: var(--bg-subtle); border-radius: 14px;"
      ></model-viewer>
    `;

    const mv = stage.querySelector('#active-mv');
    mv.addEventListener('error', () => {
      showFallback(stage, model, 'Could not load the 3D model file in this browser.');
    });
  }

  function showFallback(stage, model, reason) {
    const fallbackImg = model.fallbackSvg
      ? `<img src="./${escapeHtml(model.fallbackSvg)}" alt="${escapeHtml(model.title)} 2D reference" class="viewer-fallback-img">`
      : '';
    const fallbackFormula = model.fallbackFormula
      ? `<pre class="viewer-formula">${escapeHtml(model.fallbackFormula)}</pre>`
      : '';

    stage.innerHTML = `
      <div class="viewer-fallback">
        <p class="page-subtitle" style="margin-bottom: 10px;">⚠️ ${escapeHtml(reason)} Showing 2D reference instead:</p>
        ${fallbackImg}
        ${fallbackFormula}
      </div>
    `;
  }

  await renderActive();
}
