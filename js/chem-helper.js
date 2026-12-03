// Interactive Chemistry Helper: Reaction-Type Sorter, Reactivity Series, and Acid/Base/pH Reference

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

export async function renderChemHelperView(container, initialTab = 'sorter', navigate = null) {
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner" aria-hidden="true"></div>
      <p>Loading Chemistry Helper…</p>
    </div>
  `;

  const resp = await fetch('./data/chemistry/helper.json');
  if (!resp.ok) {
    throw new Error(`Failed to load Chemistry Helper data (${resp.status})`);
  }
  const helperData = await resp.json();

  let activeTab = initialTab; // 'sorter' | 'reactivity' | 'ph'

  // Sorter state
  let sorterQueue = shuffleArray(helperData.reactionSorter.items);
  let sorterIdx = 0;
  let sorterSelected = null;
  let sorterScore = 0;

  // Reactivity recall state
  let reactivityRecallMode = false;
  let shuffledMetals = [];
  let pickedMetals = [];
  let reactivityDone = false;

  function renderTabs() {
    return `
      <div class="page-header">
        <span class="chapter-num">Chemistry Active Recall</span>
        <h1 class="page-title">⚗️ Chemistry Helper</h1>
        <p class="page-subtitle">Practice reaction types, recall the reactivity series, and check pH/indicators.</p>
      </div>
      <div class="filter-row" role="tablist">
        <button class="filter-chip ${activeTab === 'sorter' ? 'active' : ''}" type="button" data-tab="sorter">Reaction Sorter</button>
        <button class="filter-chip ${activeTab === 'reactivity' ? 'active' : ''}" type="button" data-tab="reactivity">Reactivity Series</button>
        <button class="filter-chip ${activeTab === 'ph' ? 'active' : ''}" type="button" data-tab="ph">Acids, Bases & pH</button>
      </div>
    `;
  }

  function renderSorter() {
    const types = helperData.reactionSorter.types;
    if (sorterIdx >= sorterQueue.length) {
      return `
        <div class="summary-card">
          <div style="font-size: 2.2rem;" aria-hidden="true">⚗️</div>
          <h2>Reaction Sorter Complete!</h2>
          <div class="score-big">${sorterScore} / ${sorterQueue.length}</div>
          <p class="page-subtitle">Sorted all ${sorterQueue.length} NCERT equations across 5 reaction types.</p>
          <div class="summary-actions">
            <button class="btn btn-primary" type="button" id="restart-sorter-btn">Shuffle & Sort Again</button>
          </div>
        </div>
      `;
    }

    const item = sorterQueue[sorterIdx];
    const answered = sorterSelected !== null;
    const isCorrect = answered && sorterSelected === item.type;

    return `
      <div class="study-topbar">
        <span>Equation ${sorterIdx + 1} of ${sorterQueue.length}</span>
        <span>Score: ${sorterScore}</span>
      </div>

      <section class="quiz-card">
        <span class="type-badge">Identify Reaction Type</span>
        <p class="quiz-question" style="font-family: var(--font-mono); font-size: 1.02rem;">${escapeHtml(item.equation)}</p>

        <div class="sorter-buttons">
          ${types.map((t) => {
            let cls = 'option-btn';
            if (answered) {
              if (t.id === item.type) cls += ' correct';
              else if (t.id === sorterSelected) cls += ' wrong';
            }
            return `
              <button class="${cls}" type="button" data-sort-type="${escapeHtml(t.id)}" ${answered ? 'disabled' : ''}>
                <span>${escapeHtml(t.label)}</span>
              </button>
            `;
          }).join('')}
        </div>

        ${answered ? `
          <div class="explanation-box ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <p class="explanation-title">${isCorrect ? '✓ Spot on!' : '✕ Check the pattern:'}</p>
            <p class="explanation-text">${escapeHtml(item.explanation)}</p>
          </div>
          <div style="margin-top: 14px;">
            <button class="btn btn-primary btn-block" type="button" id="next-sort-btn">
              ${sorterIdx + 1 < sorterQueue.length ? 'Next Equation →' : 'Finish →'}
            </button>
          </div>
        ` : ''}
      </section>
    `;
  }

  function renderReactivity() {
    const series = helperData.reactivitySeries;

    if (!reactivityRecallMode) {
      return `
        <div class="helper-card">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
            <div>
              <h2 class="chapter-title">Most → Least Reactive</h2>
              <p class="page-subtitle">Tap "Test Order" to recall from memory.</p>
            </div>
            <button class="btn btn-primary" type="button" id="start-reactivity-recall">Test Order</button>
          </div>

          <div class="reactivity-list">
            ${series.map((m, idx) => `
              <div class="reactivity-row ${m.symbol === 'H' ? 'is-ref' : ''}">
                <span class="reactivity-rank">${idx + 1}</span>
                <span class="reactivity-sym">${escapeHtml(m.symbol)}</span>
                <div class="reactivity-info">
                  <strong>${escapeHtml(m.name)}</strong>
                  <span>${escapeHtml(m.group)}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }

    const nextExpected = series[pickedMetals.length];
    return `
      <div class="helper-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
          <div>
            <h2 class="chapter-title">Tap Most → Least Reactive</h2>
            <p class="page-subtitle">${reactivityDone ? 'All 13 placed!' : `Next (#${pickedMetals.length + 1}): pick the most reactive remaining`}</p>
          </div>
          <button class="btn btn-secondary" type="button" id="exit-reactivity-recall">Reference</button>
        </div>

        <div class="picked-strip">
          ${pickedMetals.length === 0
            ? '<span class="page-subtitle">Your ordered list will appear here…</span>'
            : pickedMetals.map((sym) => `<span class="topic-pill">${escapeHtml(sym)}</span>`).join('')}
        </div>

        <div class="metal-pool">
          ${shuffledMetals.map((m) => {
            const already = pickedMetals.includes(m.symbol);
            return `
              <button class="filter-chip ${already ? 'active' : ''}" type="button" data-pick-metal="${escapeHtml(m.symbol)}" ${already ? 'disabled' : ''}>
                ${escapeHtml(m.symbol)} (${escapeHtml(m.name.split(' ')[0])})
              </button>
            `;
          }).join('')}
        </div>

        <div id="reactivity-feedback" class="page-subtitle" style="margin-top: 10px;">
          ${reactivityDone ? '🎉 Complete! You recalled the entire reactivity series.' : (nextExpected ? '' : '')}
        </div>
      </div>
    `;
  }

  function renderPhReference() {
    const { substances, indicators, naturalAcids } = helperData.phReference;
    return `
      <div class="helper-card">
        <h2 class="chapter-title" style="margin-bottom: 8px;">pH Scale (0 = Acidic · 7 = Neutral · 14 = Basic)</h2>
        <div class="ph-bar" aria-hidden="true"></div>
        <div class="ph-list">
          ${substances.map((s) => `
            <div class="ph-row">
              <span class="ph-dot" style="background: ${escapeHtml(s.color)};"></span>
              <div style="flex:1;">
                <strong>${escapeHtml(s.name)}</strong>
                <div class="page-subtitle">${escapeHtml(s.nature)}</div>
              </div>
              <span class="topic-pill">pH ${escapeHtml(s.ph)}</span>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="helper-card" style="margin-top: 14px;">
        <h2 class="chapter-title" style="margin-bottom: 10px;">Indicators Quick Check</h2>
        <div class="ref-table-wrap">
          <table class="ref-table">
            <thead>
              <tr><th>Indicator</th><th>In Acid</th><th>In Base</th></tr>
            </thead>
            <tbody>
              ${indicators.map((ind) => `
                <tr>
                  <td><strong>${escapeHtml(ind.name)}</strong></td>
                  <td>${escapeHtml(ind.acid)}</td>
                  <td>${escapeHtml(ind.base)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="helper-card" style="margin-top: 14px;">
        <h2 class="chapter-title" style="margin-bottom: 10px;">Natural Acids (NCERT Table 2.3)</h2>
        <div class="ref-table-wrap">
          <table class="ref-table">
            <thead>
              <tr><th>Natural Source</th><th>Acid Present</th></tr>
            </thead>
            <tbody>
              ${naturalAcids.map((na) => `
                <tr>
                  <td><strong>${escapeHtml(na.source)}</strong></td>
                  <td>${escapeHtml(na.acid)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function render() {
    let bodyHtml = '';
    if (activeTab === 'sorter') bodyHtml = renderSorter();
    else if (activeTab === 'reactivity') bodyHtml = renderReactivity();
    else bodyHtml = renderPhReference();

    container.innerHTML = `${renderTabs()}${bodyHtml}`;

    container.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.tab;
        if (nextTab === activeTab) return;
        if (navigate) {
          navigate(`#/chem-helper?tab=${encodeURIComponent(nextTab)}`);
        } else {
          activeTab = nextTab;
          render();
        }
      });
    });

    if (activeTab === 'sorter') {
      container.querySelectorAll('[data-sort-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sorterSelected = btn.dataset.sortType;
          if (sorterSelected === sorterQueue[sorterIdx].type) {
            sorterScore += 1;
          }
          render();
        });
      });

      const nextBtn = container.querySelector('#next-sort-btn');
      if (nextBtn) {
        nextBtn.addEventListener('click', () => {
          sorterIdx += 1;
          sorterSelected = null;
          render();
        });
      }

      const restartBtn = container.querySelector('#restart-sorter-btn');
      if (restartBtn) {
        restartBtn.addEventListener('click', () => {
          sorterQueue = shuffleArray(helperData.reactionSorter.items);
          sorterIdx = 0;
          sorterSelected = null;
          sorterScore = 0;
          render();
        });
      }
    } else if (activeTab === 'reactivity') {
      const startBtn = container.querySelector('#start-reactivity-recall');
      if (startBtn) {
        startBtn.addEventListener('click', () => {
          reactivityRecallMode = true;
          shuffledMetals = shuffleArray(helperData.reactivitySeries);
          pickedMetals = [];
          reactivityDone = false;
          render();
        });
      }

      const exitBtn = container.querySelector('#exit-reactivity-recall');
      if (exitBtn) {
        exitBtn.addEventListener('click', () => {
          reactivityRecallMode = false;
          render();
        });
      }

      container.querySelectorAll('[data-pick-metal]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sym = btn.dataset.pickMetal;
          const expected = helperData.reactivitySeries[pickedMetals.length];
          if (expected && sym === expected.symbol) {
            pickedMetals.push(sym);
            if (pickedMetals.length === helperData.reactivitySeries.length) {
              reactivityDone = true;
            }
            render();
          } else {
            const fb = container.querySelector('#reactivity-feedback');
            if (fb) {
              fb.textContent = `Not ${sym} yet — think which remaining element is most reactive!`;
              fb.style.color = 'var(--danger-text)';
            }
          }
        });
      });
    }
  }

  render();
}
