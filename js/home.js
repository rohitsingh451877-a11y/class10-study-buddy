import { getChapterProgress, getOverallStats, getWeakTopicsList } from './storage.js';

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getSubjectProgress(subject) {
  const readyChapters = subject.chapters.filter((ch) => ch.ready && ch.mode !== 'map-only');
  if (readyChapters.length === 0) {
    return {
      percent: 0,
      readyCount: subject.chapters.filter((ch) => ch.ready).length,
      totalCount: subject.chapters.length
    };
  }
  let sum = 0;
  for (const ch of readyChapters) {
    sum += getChapterProgress(ch).percent;
  }
  return {
    percent: Math.round(sum / readyChapters.length),
    readyCount: subject.chapters.filter((ch) => ch.ready).length,
    totalCount: subject.chapters.length
  };
}

export function renderHomeView(container, manifest, navigate) {
  const stats = getOverallStats(manifest);
  const weakList = getWeakTopicsList();

  const subjectTilesHtml = manifest.subjects
    .map((subj) => {
      const sp = getSubjectProgress(subj);
      return `
        <button class="subject-tile" type="button" data-subject="${escapeHtml(subj.id)}" data-open-subject="${escapeHtml(subj.id)}">
          <div class="subject-top">
            <span class="subject-icon" aria-hidden="true">${escapeHtml(subj.icon)}</span>
            <span class="subject-due-pill">${sp.readyCount}/${sp.totalCount} active</span>
          </div>
          <div>
            <h2 class="subject-name">${escapeHtml(subj.name)}</h2>
            <p class="subject-meta">${escapeHtml(subj.tagline)}</p>
          </div>
          <div>
            <div class="progress-track" aria-hidden="true">
              <div class="progress-fill" style="width: ${sp.percent}%"></div>
            </div>
            <div class="progress-caption">
              <span>Progress</span>
              <span>${sp.percent}%</span>
            </div>
          </div>
        </button>
      `;
    })
    .join('');

  const weakBannerHtml = weakList.length > 0
    ? `
      <button class="weak-banner" type="button" id="home-weak-btn">
        <div>
          <strong>🎯 ${weakList.length} Weak Topic${weakList.length === 1 ? '' : 's'} to Fix</strong>
          <span>Practice the exact questions you missed</span>
        </div>
        <span aria-hidden="true">→</span>
      </button>
    `
    : '';

  container.innerHTML = `
    <section class="hero-banner">
      <span class="hero-kicker">🎯 CBSE Board Prep · Feb 2027</span>
      <h1 class="hero-greeting">Ready for a quick recall session?</h1>
      <p class="hero-sub">Short bursts beat long rereading. Pick a subject below to flip cards, test diagrams/maps, or take a timed CBSE quiz.</p>
      <div class="stats-strip">
        <div class="stat-chip" data-stat="due">
          <span class="stat-value">${stats.dueCards}</span>
          <span class="stat-label">Cards Due</span>
        </div>
        <div class="stat-chip" data-stat="mastered">
          <span class="stat-value">${stats.masteredCards}/${stats.totalCards}</span>
          <span class="stat-label">Mastered</span>
        </div>
        <div class="stat-chip" data-stat="weak">
          <span class="stat-value">${stats.weakCount}</span>
          <span class="stat-label">Weak Topics</span>
        </div>
      </div>
      ${weakBannerHtml}
    </section>

    <h2 class="section-heading">Choose a Subject</h2>
    <div class="subject-grid">
      ${subjectTilesHtml}
    </div>

    <h2 class="section-heading">Quick Study Tools</h2>
    <div class="quick-tools-row">
      <button class="tool-banner" data-tool="chem" type="button" id="home-chem-helper-btn">
        <div class="tool-top">
          <span class="tool-icon" aria-hidden="true">⚗️</span>
          <span class="tool-arrow" aria-hidden="true">→</span>
        </div>
        <div class="tool-copy">
          <strong>Chemistry Helper</strong>
          <span>Reaction sorter, reactivity series &amp; pH guide</span>
        </div>
      </button>
      <button class="tool-banner" data-tool="drills" type="button" id="home-drills-btn">
        <div class="tool-top">
          <span class="tool-icon" aria-hidden="true">🎮</span>
          <span class="tool-arrow" aria-hidden="true">→</span>
        </div>
        <div class="tool-copy">
          <strong>Interactive Recall Lab</strong>
          <span>Timeline sorter, match-up pairs &amp; Genetics lab</span>
        </div>
      </button>
      <button class="tool-banner" data-tool="mnemonics" type="button" id="home-mnemonics-btn">
        <div class="tool-top">
          <span class="tool-icon" aria-hidden="true">💡</span>
          <span class="tool-arrow" aria-hidden="true">→</span>
        </div>
        <div class="tool-copy">
          <strong>Ways to Remember</strong>
          <span>Mnemonics, comparisons &amp; board exam traps</span>
        </div>
      </button>
    </div>
  `;

  container.querySelectorAll('[data-open-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(`#/subject/${btn.dataset.openSubject}`);
    });
  });

  const weakBtn = container.querySelector('#home-weak-btn');
  if (weakBtn) {
    weakBtn.addEventListener('click', () => navigate('#/weak-topics'));
  }

  container.querySelector('#home-chem-helper-btn').addEventListener('click', () => {
    navigate('#/chem-helper');
  });
  container.querySelector('#home-drills-btn').addEventListener('click', () => {
    navigate('#/drills');
  });
  container.querySelector('#home-mnemonics-btn').addEventListener('click', () => {
    navigate('#/mnemonics');
  });
}

export function renderSubjectView(container, subject, navigate) {
  const groups = [];
  const groupMap = new Map();

  for (const ch of subject.chapters) {
    if (!groupMap.has(ch.unit)) {
      const grp = { unit: ch.unit, chapters: [] };
      groupMap.set(ch.unit, grp);
      groups.push(grp);
    }
    groupMap.get(ch.unit).chapters.push(ch);
  }

  const chemBannerHtml = subject.id === 'chemistry'
    ? `
      <div style="margin-bottom: 16px;">
        <button class="tool-banner" type="button" id="subj-chem-helper-btn">
          <div>
            <strong>⚗️ Open Chemistry Helper</strong>
            <span>Reaction-type sorter, reactivity series &amp; pH scale</span>
          </div>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    `
    : '';

  const groupsHtml = groups
    .map((grp) => {
      const chaptersHtml = grp.chapters
        .map((ch) => {
          const prog = getChapterProgress(ch);
          const isReady = Boolean(ch.ready);
          const statusLabel = isReady ? 'Ready' : 'Coming soon';
          const statusClass = isReady ? 'ready' : '';
          const isMapOnly = ch.mode === 'map-only';

          const metaText = isMapOnly
            ? 'India Map Pointing Only'
            : `${ch.flashcardCount || 0} cards · ${ch.quizCount || 0} MCQs`;

          const scoreText = isMapOnly
            ? (isReady ? 'Interactive map drill ready' : 'Coming soon')
            : (isReady && prog.quizAttempts > 0
              ? `Best quiz: ${prog.quizBest}/${prog.quizTotal}`
              : (isReady ? 'Not quizzed yet' : 'Coming soon'));

          return `
            <button class="chapter-card" type="button" ${isReady ? `data-open-chapter="${escapeHtml(ch.id)}"` : 'disabled'}>
              <div class="chapter-row-top">
                <div>
                  <span class="chapter-num">Ch. ${escapeHtml(ch.number)}</span>
                  <h3 class="chapter-title">${escapeHtml(ch.title)}</h3>
                </div>
                <span class="chapter-status-pill ${statusClass}">${statusLabel}</span>
              </div>
              <div class="chapter-meta-row">
                <span>${escapeHtml(metaText)}</span>
                <span>•</span>
                <span>${escapeHtml(scoreText)}</span>
              </div>
              ${isReady && !isMapOnly ? `
                <div>
                  <div class="progress-track" aria-hidden="true">
                    <div class="progress-fill" style="width: ${prog.percent}%"></div>
                  </div>
                  <div class="progress-caption">
                    <span>Mastered: ${prog.fcMastered}/${prog.fcTotal} cards</span>
                    <span>${prog.percent}%</span>
                  </div>
                </div>
              ` : ''}
            </button>
          `;
        })
        .join('');

      return `
        <section class="unit-group">
          <h2 class="unit-title">${escapeHtml(grp.unit)}</h2>
          <div class="chapter-list">
            ${chaptersHtml}
          </div>
        </section>
      `;
    })
    .join('');

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">${escapeHtml(subject.icon)} ${escapeHtml(subject.name)}</h1>
      <p class="page-subtitle">${escapeHtml(subject.tagline)}</p>
    </div>
    ${chemBannerHtml}
    ${groupsHtml}
  `;

  const chemBtn = container.querySelector('#subj-chem-helper-btn');
  if (chemBtn) {
    chemBtn.addEventListener('click', () => navigate('#/chem-helper'));
  }

  container.querySelectorAll('[data-open-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(`#/chapter/${btn.dataset.openChapter}`);
    });
  });
}

export function renderChapterHub(container, subject, chapterMeta, chapterData, navigate) {
  const prog = getChapterProgress(chapterMeta);
  const weakKeys = new Set(
    getWeakTopicsList()
      .filter((w) => w.chapterId === chapterMeta.id)
      .map((w) => w.topic)
  );

  const topicsHtml = (chapterMeta.topics || [])
    .map((topic) => {
      const isWeak = weakKeys.has(topic);
      return `<span class="topic-pill ${isWeak ? 'is-weak' : ''}">${isWeak ? '🎯 ' : ''}${escapeHtml(topic)}</span>`;
    })
    .join('');

  const fcCount = (chapterData.flashcards || []).length;
  const quizCount = (chapterData.quiz || []).length;
  const diagCount = (chapterData.diagrams || []).length;
  const mapCount = (chapterData.mapPoints || []).length;
  const modelCount = (chapterData.models3d || []).length;
  const isMapOnly = chapterMeta.mode === 'map-only';

  const modeCards = [];
  if (!isMapOnly && fcCount > 0) {
    modeCards.push(`
      <button class="mode-card" type="button" id="start-flashcards-btn">
        <span class="mode-icon" aria-hidden="true">🃏</span>
        <h2 class="mode-title">Flashcards</h2>
        <p class="mode-desc">${fcCount} active-recall cards with spaced repetition (${prog.fcMastered} mastered).</p>
      </button>
    `);
  }
  if (!isMapOnly && quizCount > 0) {
    modeCards.push(`
      <button class="mode-card" type="button" id="start-quiz-btn">
        <span class="mode-icon" aria-hidden="true">⏱️</span>
        <h2 class="mode-title">Timed CBSE Quiz</h2>
        <p class="mode-desc">${quizCount} board-style MCQs with instant explanations${prog.quizAttempts ? ` · Best: ${prog.quizBest}/${prog.quizTotal}` : ''}.</p>
      </button>
    `);
  }
  if (diagCount > 0) {
    modeCards.push(`
      <button class="mode-card" type="button" id="start-diagrams-btn">
        <span class="mode-icon" aria-hidden="true">🔬</span>
        <h2 class="mode-title">Label the Diagram</h2>
        <p class="mode-desc">${diagCount} interactive SVG diagram${diagCount === 1 ? '' : 's'} — tap or drag to match parts.</p>
      </button>
    `);
  }
  if (mapCount > 0) {
    modeCards.push(`
      <button class="mode-card" type="button" id="start-map-btn">
        <span class="mode-icon" aria-hidden="true">🗺️</span>
        <h2 class="mode-title">India Map Quiz</h2>
        <p class="mode-desc">${mapCount} CBSE map location${mapCount === 1 ? '' : 's'} on the official Survey of India outline map.</p>
      </button>
    `);
  }
  if (modelCount > 0) {
    modeCards.push(`
      <button class="mode-card" type="button" id="start-3d-btn">
        <span class="mode-icon" aria-hidden="true">🧊</span>
        <h2 class="mode-title">3D Shape Viewer</h2>
        <p class="mode-desc">Rotate &amp; inspect ${modelCount} interactive 3D model${modelCount === 1 ? '' : 's'}.</p>
      </button>
    `);
  }
  if (subject.id === 'chemistry') {
    modeCards.push(`
      <button class="mode-card" type="button" id="hub-chem-helper-btn">
        <span class="mode-icon" aria-hidden="true">⚗️</span>
        <h2 class="mode-title">Chemistry Helper</h2>
        <p class="mode-desc">Reaction sorter, reactivity series &amp; pH/indicators reference.</p>
      </button>
    `);
  }

  if (chapterMeta.id === 'bio-08' || chapterMeta.id === 'bio-09') {
    modeCards.push(`
      <button class="mode-card" type="button" id="hub-bio-sim-btn">
        <span class="mode-icon" aria-hidden="true">🧬</span>
        <h2 class="mode-title">Genetics &amp; 10% Lab</h2>
        <p class="mode-desc">Interactive Punnett square builder &amp; 10% energy pyramid drill.</p>
      </button>
    `);
  }

  if (chapterMeta.id.startsWith('hist-')) {
    modeCards.push(`
      <button class="mode-card" type="button" id="hub-timeline-btn">
        <span class="mode-icon" aria-hidden="true">⏳</span>
        <h2 class="mode-title">Timeline Sorter</h2>
        <p class="mode-desc">Tap key events in chronological order to lock in dates.</p>
      </button>
    `);
  }

  modeCards.push(`
    <button class="mode-card" type="button" id="hub-mnemonics-btn">
      <span class="mode-icon" aria-hidden="true">💡</span>
      <h2 class="mode-title">Ways to Remember</h2>
      <p class="mode-desc">Mnemonics, memory hooks &amp; common NCERT traps.</p>
    </button>
  `);

  container.innerHTML = `
    <div class="page-header">
      <span class="chapter-num">${escapeHtml(subject.name)} · Ch. ${escapeHtml(chapterMeta.number)}</span>
      <h1 class="page-title">${escapeHtml(chapterMeta.title)}</h1>
      <p class="page-subtitle">${escapeHtml(chapterMeta.unit)}</p>
    </div>

    <div class="mode-grid">
      ${modeCards.join('')}
    </div>

    <h2 class="section-heading">Topics Covered</h2>
    <div class="topic-pills">
      ${topicsHtml}
    </div>
  `;

  const bindNav = (selector, hash) => {
    const el = container.querySelector(selector);
    if (el) el.addEventListener('click', () => navigate(hash));
  };
  bindNav('#start-flashcards-btn', `#/chapter/${chapterMeta.id}/flashcards`);
  bindNav('#start-quiz-btn', `#/chapter/${chapterMeta.id}/quiz`);
  bindNav('#start-diagrams-btn', `#/chapter/${chapterMeta.id}/diagrams`);
  bindNav('#start-map-btn', `#/chapter/${chapterMeta.id}/map`);
  bindNav('#start-3d-btn', `#/chapter/${chapterMeta.id}/3d`);
  bindNav('#hub-chem-helper-btn', '#/chem-helper');
  bindNav('#hub-bio-sim-btn', '#/drills?tab=bio-sim');
  bindNav('#hub-timeline-btn', '#/drills?tab=timeline');
  const mnemHash = subject.id === 'social-science'
    ? `#/mnemonics?subject=${subject.id}`
    : `#/mnemonics?subject=${subject.id}&chapterId=${chapterMeta.id}`;
  bindNav('#hub-mnemonics-btn', mnemHash);
}
