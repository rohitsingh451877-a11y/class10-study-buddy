// Memory Tricks, Mnemonics & Exam Traps viewer

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function renderMnemonicsView(container, options = {}) {
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner" aria-hidden="true"></div>
      <p>Loading memory tricks…</p>
    </div>
  `;

  const resp = await fetch('./data/memory-tricks.json');
  if (!resp.ok) {
    throw new Error(`Failed to load memory tricks (${resp.status})`);
  }
  const data = await resp.json();

  let subjectFilter = options.subject || 'all';
  let chapterFilter = options.chapterId || 'all';

  function render() {
    const sections = data.sections || [];
    const filterChips = sections
      .map((s) => `
        <button class="filter-chip ${subjectFilter === s.subjectId && chapterFilter === 'all' ? 'active' : ''}" type="button" data-subj="${escapeHtml(s.subjectId)}">
          ${escapeHtml(s.icon)} ${escapeHtml(s.subjectName)}
        </button>
      `)
      .join('');

    const cards = [];
    for (const sec of sections) {
      if (subjectFilter !== 'all' && sec.subjectId !== subjectFilter) continue;
      for (const item of sec.tricks) {
        if (chapterFilter !== 'all' && item.chapterId !== chapterFilter) continue;
        cards.push(`
          <article class="mnemonic-card">
            <div class="flashcard-badges">
              <span class="type-badge">${escapeHtml(sec.icon)} ${escapeHtml(item.chapterTitle)}</span>
            </div>
            <h2 class="chapter-title" style="margin: 8px 0 6px;">${escapeHtml(item.title)}</h2>
            <div class="mnemonic-box">
              <strong>🧠 Memory Hook</strong>
              <p>${escapeHtml(item.mnemonic)}</p>
            </div>
            <div class="trick-tip">
              <strong>⚡ Quick Recall Tip:</strong> ${escapeHtml(item.trick)}
            </div>
            <div class="exam-trap">
              <strong>⚠️ Board Exam Trap:</strong> ${escapeHtml(item.examTrap)}
            </div>
          </article>
        `);
      }
    }

    container.innerHTML = `
      <div class="page-header">
        <span class="chapter-num">Study Buddy Memory Bank</span>
        <h1 class="page-title">💡 Ways to Remember</h1>
        <p class="page-subtitle">Mnemonics, quick comparisons, and common NCERT traps to avoid.</p>
      </div>

      <div class="filter-row" role="group" aria-label="Filter memory tricks">
        <button class="filter-chip ${subjectFilter === 'all' && chapterFilter === 'all' ? 'active' : ''}" type="button" data-subj="all">
          All Subjects
        </button>
        ${filterChips}
        ${chapterFilter !== 'all' ? `<button class="filter-chip active" type="button" id="clear-ch-trick">Chapter Filter ✕</button>` : ''}
      </div>

      ${cards.length > 0 ? `<div class="weak-list">${cards.join('')}</div>` : `
        <div class="empty-state">
          <p class="page-subtitle">No specific mnemonic filter matched—showing all tips instead.</p>
          <button class="btn btn-primary" type="button" id="show-all-tricks-btn">Show All Tips</button>
        </div>
      `}
    `;

    container.querySelectorAll('[data-subj]').forEach((btn) => {
      btn.addEventListener('click', () => {
        subjectFilter = btn.dataset.subj;
        chapterFilter = 'all';
        render();
      });
    });

    const clearCh = container.querySelector('#clear-ch-trick');
    if (clearCh) {
      clearCh.addEventListener('click', () => {
        chapterFilter = 'all';
        render();
      });
    }

    const showAll = container.querySelector('#show-all-tricks-btn');
    if (showAll) {
      showAll.addEventListener('click', () => {
        subjectFilter = 'all';
        chapterFilter = 'all';
        render();
      });
    }
  }

  render();
}
