// Interactive Recall Lab: Timeline Sorter, Match-Up Pairs, Punnett Square & 10% Energy Lab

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

export async function renderInteractiveLabView(container, initialTab = 'timeline', navigate = null) {
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner" aria-hidden="true"></div>
      <p>Loading Interactive Recall Lab…</p>
    </div>
  `;

  const resp = await fetch('./data/interactive-drills.json');
  if (!resp.ok) {
    throw new Error(`Failed to load interactive drills (${resp.status})`);
  }
  const drills = await resp.json();

  let activeTab = initialTab; // 'timeline' | 'match' | 'bio-sim'

  // Timeline state
  let tlIdx = 0;
  let tlPool = [];
  let tlPlaced = [];
  let tlMsg = '';

  function resetTimeline(index) {
    tlIdx = index;
    tlPool = shuffleArray(drills.timelines[tlIdx].events);
    tlPlaced = [];
    tlMsg = '';
  }

  // Match-Up state
  let matchIdx = 0;
  let matchLeft = [];
  let matchRight = [];
  let selectedLeft = null;
  let selectedRight = null;
  let matchedPairIds = new Set();
  let matchAttempts = 0;
  let matchMsg = '';

  function resetMatch(index) {
    matchIdx = index;
    const pairs = drills.matchSets[matchIdx].pairs;
    matchLeft = shuffleArray(pairs);
    matchRight = shuffleArray(pairs);
    selectedLeft = null;
    selectedRight = null;
    matchedPairIds = new Set();
    matchAttempts = 0;
    matchMsg = '';
  }

  // Bio Sim state (Punnett Square + 10% Energy Pyramid)
  let parent1 = 'Tt';
  let parent2 = 'Tt';
  let punnettRevealed = false;
  let sunEnergy = 50000;
  let energyRevealedStep = 0; // 0..4

  resetTimeline(0);
  resetMatch(0);

  function renderTabs() {
    return `
      <div class="page-header">
        <span class="chapter-num">Active Recall Games</span>
        <h1 class="page-title">🎮 Interactive Recall Lab</h1>
        <p class="page-subtitle">Order timelines, match key concepts, and test Mendel crosses &amp; 10% energy flow.</p>
      </div>
      <div class="filter-row" role="tablist">
        <button class="filter-chip ${activeTab === 'timeline' ? 'active' : ''}" type="button" data-lab-tab="timeline">⏳ Timeline Sorter</button>
        <button class="filter-chip ${activeTab === 'match' ? 'active' : ''}" type="button" data-lab-tab="match">🔗 Match-Up Pairs</button>
        <button class="filter-chip ${activeTab === 'bio-sim' ? 'active' : ''}" type="button" data-lab-tab="bio-sim">🧬 Genetics &amp; 10% Lab</button>
      </div>
    `;
  }

  function renderTimeline() {
    const tl = drills.timelines[tlIdx];
    const done = tlPlaced.length === tl.events.length;

    return `
      <div class="filter-row">
        ${drills.timelines.map((t, i) => `
          <button class="filter-chip ${i === tlIdx ? 'active' : ''}" type="button" data-tl-idx="${i}">
            ${escapeHtml(t.subject)}
          </button>
        `).join('')}
      </div>

      <div class="helper-card">
        <h2 class="chapter-title">${escapeHtml(tl.title)}</h2>
        <p class="page-subtitle" style="margin-bottom: 12px;">
          ${done ? '🎉 All events sorted chronologically!' : `Tap event #${tlPlaced.length + 1} in chronological order (earliest → latest):`}
        </p>

        <div class="timeline-placed">
          ${tlPlaced.map((ev) => `
            <div class="timeline-row">
              <span class="timeline-year">${escapeHtml(ev.year)}</span>
              <span>${escapeHtml(ev.label)}</span>
            </div>
          `).join('')}
        </div>

        ${tlMsg ? `<p class="page-subtitle" style="color: var(--danger-text); font-weight: 600; margin: 8px 0;">${escapeHtml(tlMsg)}</p>` : ''}

        ${done ? `
          <button class="btn btn-primary btn-block" type="button" id="tl-reset-btn" style="margin-top: 10px;">Shuffle &amp; Play Again</button>
        ` : `
          <div class="options-list" style="margin-top: 10px;">
            ${tlPool.map((ev) => {
              const isUsed = tlPlaced.some((p) => p.label === ev.label);
              if (isUsed) return '';
              return `
                <button class="option-btn" type="button" data-tl-pick="${escapeHtml(ev.label)}">
                  <span>${escapeHtml(ev.label)}</span>
                </button>
              `;
            }).join('')}
          </div>
        `}
      </div>
    `;
  }

  function renderMatch() {
    const set = drills.matchSets[matchIdx];
    const done = matchedPairIds.size === set.pairs.length;

    return `
      <div class="filter-row">
        ${drills.matchSets.map((s, i) => `
          <button class="filter-chip ${i === matchIdx ? 'active' : ''}" type="button" data-match-idx="${i}">
            ${escapeHtml(s.subject)}
          </button>
        `).join('')}
      </div>

      <div class="helper-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
          <div>
            <h2 class="chapter-title">${escapeHtml(set.title)}</h2>
            <p class="page-subtitle">Matched ${matchedPairIds.size}/${set.pairs.length} · Attempts: ${matchAttempts}</p>
          </div>
          <button class="btn btn-secondary" type="button" id="match-reset-btn">Reset</button>
        </div>

        ${matchMsg ? `<p class="page-subtitle" style="font-weight:700; margin-bottom:10px;">${escapeHtml(matchMsg)}</p>` : ''}

        ${done ? `
          <div class="summary-card">
            <div style="font-size:2rem;" aria-hidden="true">🎯</div>
            <h3>All ${set.pairs.length} Pairs Matched!</h3>
            <p class="page-subtitle">Completed in ${matchAttempts} attempts.</p>
          </div>
        ` : `
          <div class="match-columns">
            <div class="match-col">
              ${matchLeft.map((p) => {
                const ok = matchedPairIds.has(p.id);
                const sel = selectedLeft === p.id;
                return `
                  <button class="match-tile ${ok ? 'matched' : ''} ${sel ? 'selected' : ''}" type="button" data-m-left="${escapeHtml(p.id)}" ${ok ? 'disabled' : ''}>
                    ${escapeHtml(p.left)}
                  </button>
                `;
              }).join('')}
            </div>
            <div class="match-col">
              ${matchRight.map((p) => {
                const ok = matchedPairIds.has(p.id);
                const sel = selectedRight === p.id;
                return `
                  <button class="match-tile ${ok ? 'matched' : ''} ${sel ? 'selected' : ''}" type="button" data-m-right="${escapeHtml(p.id)}" ${ok ? 'disabled' : ''}>
                    ${escapeHtml(p.right)}
                  </button>
                `;
              }).join('')}
            </div>
          </div>
        `}
      </div>
    `;
  }

  function normalizeGenotype(g1, g2) {
    return [g1, g2].sort().join(''); // 'T' comes before 't' in ASCII
  }

  function renderBioSim() {
    const g1 = [parent1[0], parent1[1]];
    const g2 = [parent2[0], parent2[1]];
    const cells = [
      normalizeGenotype(g1[0], g2[0]),
      normalizeGenotype(g1[0], g2[1]),
      normalizeGenotype(g1[1], g2[0]),
      normalizeGenotype(g1[1], g2[1])
    ];
    const tallCount = cells.filter((c) => c.includes('T')).length;
    const dwarfCount = 4 - tallCount;

    const ePlant = Math.round(sunEnergy * 0.01);
    const eHerb = Math.round(ePlant * 0.1);
    const eCarn1 = Math.round(eHerb * 0.1);
    const eCarn2 = eCarn1 * 0.1;

    return `
      <div class="helper-card">
        <h2 class="chapter-title">🧬 Mendel's Monohybrid Cross Builder (Ch. 8)</h2>
        <p class="page-subtitle" style="margin-bottom: 12px;">Pick two parent pea plants (T = Tall, t = Dwarf), predict the F₂ ratio in your head, then tap Reveal!</p>

        <div class="sim-controls">
          <div>
            <span class="stat-label">Parent 1</span>
            <div class="filter-row" style="margin:4px 0 0;">
              ${['TT', 'Tt', 'tt'].map((g) => `<button class="filter-chip ${parent1 === g ? 'active' : ''}" type="button" data-p1="${g}">${g}</button>`).join('')}
            </div>
          </div>
          <div>
            <span class="stat-label">Parent 2</span>
            <div class="filter-row" style="margin:4px 0 0;">
              ${['TT', 'Tt', 'tt'].map((g) => `<button class="filter-chip ${parent2 === g ? 'active' : ''}" type="button" data-p2="${g}">${g}</button>`).join('')}
            </div>
          </div>
        </div>

        <button class="btn btn-primary btn-block" type="button" id="toggle-punnett-btn" style="margin-top:10px;">
          ${punnettRevealed ? 'Hide Cross Result' : `Reveal Cross (${parent1} × ${parent2})`}
        </button>

        ${punnettRevealed ? `
          <div class="punnett-wrap">
            <table class="punnett-table">
              <thead>
                <tr><th>Gametes</th><th>${escapeHtml(g2[0])}</th><th>${escapeHtml(g2[1])}</th></tr>
              </thead>
              <tbody>
                <tr><th>${escapeHtml(g1[0])}</th><td>${escapeHtml(cells[0])}</td><td>${escapeHtml(cells[1])}</td></tr>
                <tr><th>${escapeHtml(g1[1])}</th><td>${escapeHtml(cells[2])}</td><td>${escapeHtml(cells[3])}</td></tr>
              </tbody>
            </table>
            <p class="page-subtitle" style="margin-top:10px;">
              <strong>Phenotype:</strong> ${tallCount * 25}% Tall (${tallCount}/4) · ${dwarfCount * 25}% Dwarf (${dwarfCount}/4)<br>
              <strong>Genotypes:</strong> ${escapeHtml(cells.join(', '))}
            </p>
          </div>
        ` : ''}
      </div>

      <div class="helper-card" style="margin-top: 14px;">
        <h2 class="chapter-title">🌿 10% Energy Pyramid Challenge (Ch. 9)</h2>
        <p class="page-subtitle" style="margin-bottom: 10px;">Remember: Plants trap <strong>1%</strong> of sunlight, then each next level gets <strong>10%</strong>! Calculate mentally and tap Reveal Next Step.</p>

        <div class="filter-row">
          ${[10000, 50000, 100000].map((val) => `
            <button class="filter-chip ${sunEnergy === val ? 'active' : ''}" type="button" data-sun="${val}">
              Sunlight: ${val.toLocaleString('en-IN')} J
            </button>
          `).join('')}
        </div>

        <div class="reactivity-list" style="margin-top:8px;">
          <div class="reactivity-row"><span class="reactivity-rank">☀️</span><div class="reactivity-info"><strong>Solar Energy on Leaves</strong><span>${sunEnergy.toLocaleString('en-IN')} J</span></div></div>
          <div class="reactivity-row"><span class="reactivity-rank">1</span><div class="reactivity-info"><strong>Producers (1% of Sunlight)</strong><span>${energyRevealedStep >= 1 ? `${ePlant.toLocaleString('en-IN')} J` : 'Tap Reveal below…'}</span></div></div>
          <div class="reactivity-row"><span class="reactivity-rank">2</span><div class="reactivity-info"><strong>Herbivores (10% of Producers)</strong><span>${energyRevealedStep >= 2 ? `${eHerb.toLocaleString('en-IN')} J` : '???'}</span></div></div>
          <div class="reactivity-row"><span class="reactivity-rank">3</span><div class="reactivity-info"><strong>Small Carnivores (10%)</strong><span>${energyRevealedStep >= 3 ? `${eCarn1.toLocaleString('en-IN')} J` : '???'}</span></div></div>
          <div class="reactivity-row"><span class="reactivity-rank">4</span><div class="reactivity-info"><strong>Top Carnivores (10%)</strong><span>${energyRevealedStep >= 4 ? `${eCarn2} J` : '???'}</span></div></div>
        </div>

        <div class="card-controls-row">
          <button class="btn btn-secondary" type="button" id="reset-energy-btn">Reset</button>
          <button class="btn btn-primary btn-block" type="button" id="next-energy-btn" ${energyRevealedStep >= 4 ? 'disabled' : ''}>
            ${energyRevealedStep >= 4 ? 'All Levels Revealed!' : 'Reveal Next Level →'}
          </button>
        </div>
      </div>
    `;
  }

  function render() {
    let body = '';
    if (activeTab === 'timeline') body = renderTimeline();
    else if (activeTab === 'match') body = renderMatch();
    else body = renderBioSim();

    container.innerHTML = `${renderTabs()}${body}`;

    container.querySelectorAll('[data-lab-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.dataset.labTab;
        if (nextTab === activeTab) return;
        if (navigate) {
          navigate(`#/drills?tab=${encodeURIComponent(nextTab)}`);
        } else {
          activeTab = nextTab;
          render();
        }
      });
    });

    if (activeTab === 'timeline') {
      container.querySelectorAll('[data-tl-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          resetTimeline(Number(btn.dataset.tlIdx));
          render();
        });
      });

      container.querySelectorAll('[data-tl-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const pickedLabel = btn.dataset.tlPick;
          const expected = drills.timelines[tlIdx].events[tlPlaced.length];
          if (expected && pickedLabel === expected.label) {
            tlPlaced.push(expected);
            tlMsg = '';
          } else {
            tlMsg = 'Not the earliest remaining event — try an earlier milestone!';
          }
          render();
        });
      });

      const tlReset = container.querySelector('#tl-reset-btn');
      if (tlReset) {
        tlReset.addEventListener('click', () => {
          resetTimeline(tlIdx);
          render();
        });
      }
    } else if (activeTab === 'match') {
      container.querySelectorAll('[data-match-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          resetMatch(Number(btn.dataset.matchIdx));
          render();
        });
      });

      const checkPair = () => {
        if (!selectedLeft || !selectedRight) return;
        matchAttempts += 1;
        if (selectedLeft === selectedRight) {
          matchedPairIds.add(selectedLeft);
          matchMsg = '✓ Matched!';
        } else {
          matchMsg = '✕ Not a match — try another pair.';
        }
        selectedLeft = null;
        selectedRight = null;
      };

      container.querySelectorAll('[data-m-left]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedLeft = selectedLeft === btn.dataset.mLeft ? null : btn.dataset.mLeft;
          checkPair();
          render();
        });
      });

      container.querySelectorAll('[data-m-right]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedRight = selectedRight === btn.dataset.mRight ? null : btn.dataset.mRight;
          checkPair();
          render();
        });
      });

      const mrBtn = container.querySelector('#match-reset-btn');
      if (mrBtn) {
        mrBtn.addEventListener('click', () => {
          resetMatch(matchIdx);
          render();
        });
      }
    } else {
      container.querySelectorAll('[data-p1]').forEach((btn) => {
        btn.addEventListener('click', () => {
          parent1 = btn.dataset.p1;
          punnettRevealed = false;
          render();
        });
      });
      container.querySelectorAll('[data-p2]').forEach((btn) => {
        btn.addEventListener('click', () => {
          parent2 = btn.dataset.p2;
          punnettRevealed = false;
          render();
        });
      });
      const tpBtn = container.querySelector('#toggle-punnett-btn');
      if (tpBtn) {
        tpBtn.addEventListener('click', () => {
          punnettRevealed = !punnettRevealed;
          render();
        });
      }
      container.querySelectorAll('[data-sun]').forEach((btn) => {
        btn.addEventListener('click', () => {
          sunEnergy = Number(btn.dataset.sun);
          energyRevealedStep = 0;
          render();
        });
      });
      const nextE = container.querySelector('#next-energy-btn');
      if (nextE) {
        nextE.addEventListener('click', () => {
          energyRevealedStep = Math.min(4, energyRevealedStep + 1);
          render();
        });
      }
      const resetE = container.querySelector('#reset-energy-btn');
      if (resetE) {
        resetE.addEventListener('click', () => {
          energyRevealedStep = 0;
          render();
        });
      }
    }
  }

  render();
}
