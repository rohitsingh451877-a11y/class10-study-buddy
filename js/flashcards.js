import { getCardState, isCardDue, recordCardRating } from './storage.js';

const TYPE_LABELS = {
  'term-definition': 'Term / Definition',
  'date-event': 'Date / Event',
  'reaction-equation': 'Reaction / Equation',
  'cause-effect': 'Cause / Effect'
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getNextIntervalHint(cardId, rating) {
  if (rating === 'missed') return 'Again soon';
  if (rating === 'almost') return '12 hours';
  const prev = getCardState(cardId);
  const nextBox = Math.min(4, ((prev && prev.box) || 0) + 1);
  const days = [0, 1, 3, 7, 14][nextBox];
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function renderFlashcardsView(container, chapterMeta, chapterData, navigate, options = {}) {
  const allCards = chapterData.flashcards || [];
  let studyMode = options.initialTopic ? 'all' : 'due'; // 'due' | 'all'
  let typeFilter = 'all';
  let topicFilter = options.initialTopic || 'all';

  let queue = [];
  let reinsertCounts = new Map();
  let revealed = false;
  let hintShown = false;
  let stats = { got: 0, almost: 0, missed: 0, reviewed: 0 };

  const availableTypes = Array.from(new Set(allCards.map((c) => c.type)));

  function buildQueue() {
    const now = Date.now();
    let filtered = allCards.filter((card) => {
      if (typeFilter !== 'all' && card.type !== typeFilter) return false;
      if (topicFilter !== 'all' && card.topic !== topicFilter) return false;
      return true;
    });

    if (studyMode === 'due') {
      const due = filtered.filter((c) => isCardDue(c.id, now));
      // Sort missed / lower box cards first
      due.sort((a, b) => {
        const sa = getCardState(a.id);
        const sb = getCardState(b.id);
        const boxA = sa ? sa.box : -1;
        const boxB = sb ? sb.box : -1;
        return boxA - boxB;
      });
      queue = due;
    } else {
      queue = [...filtered];
    }

    reinsertCounts = new Map();
    revealed = false;
    hintShown = false;
    stats = { got: 0, almost: 0, missed: 0, reviewed: 0 };
  }

  function renderControls() {
    const typeChips = availableTypes
      .map((t) => `
        <button class="filter-chip ${typeFilter === t ? 'active' : ''}" type="button" data-type="${escapeHtml(t)}">
          ${escapeHtml(TYPE_LABELS[t] || t)}
        </button>
      `)
      .join('');

    const topicPill = topicFilter !== 'all'
      ? `<button class="filter-chip active" type="button" id="clear-topic-filter">Topic: ${escapeHtml(topicFilter)} ✕</button>`
      : '';

    return `
      <div class="study-topbar">
        <span>${escapeHtml(chapterMeta.title)}</span>
        <span>${queue.length} left</span>
      </div>

      <div class="filter-row" role="group" aria-label="Deck filters">
        <button class="filter-chip ${studyMode === 'due' ? 'active' : ''}" type="button" data-mode="due">Due Now</button>
        <button class="filter-chip ${studyMode === 'all' ? 'active' : ''}" type="button" data-mode="all">All (${allCards.length})</button>
        <button class="filter-chip ${typeFilter === 'all' ? 'active' : ''}" type="button" data-type="all">All Types</button>
        ${typeChips}
        ${topicPill}
      </div>
    `;
  }

  function render() {
    const controlsHtml = renderControls();

    if (allCards.length === 0) {
      container.innerHTML = `
        ${controlsHtml}
        <div class="empty-state">
          <h2>No flashcards in this chapter</h2>
          <p>Check back later or try another mode.</p>
          <button class="btn btn-primary" type="button" id="back-ch-btn">Back to Chapter</button>
        </div>
      `;
      container.querySelector('#back-ch-btn').addEventListener('click', () => navigate(`#/chapter/${chapterMeta.id}`));
      bindControlEvents();
      return;
    }

    if (queue.length === 0) {
      const finishedSession = stats.reviewed > 0;
      container.innerHTML = `
        ${controlsHtml}
        <div class="summary-card">
          <div style="font-size: 2.2rem;" aria-hidden="true">${finishedSession ? '🎉' : '✅'}</div>
          <h2 style="margin: 8px 0 4px;">${finishedSession ? 'Session complete!' : 'All caught up!'}</h2>
          <p class="page-subtitle">
            ${finishedSession
              ? `Reviewed ${stats.reviewed} card${stats.reviewed === 1 ? '' : 's'}: ${stats.got} Got it · ${stats.almost} Almost · ${stats.missed} Missed it.`
              : 'No cards are due right now under this filter. Switch to "All" to review anytime.'}
          </p>
          <div class="summary-actions">
            <button class="btn btn-secondary" type="button" id="review-all-btn">Review All Cards</button>
            <button class="btn btn-primary" type="button" id="go-quiz-btn">Take Timed Quiz →</button>
          </div>
        </div>
      `;
      bindControlEvents();
      container.querySelector('#review-all-btn').addEventListener('click', () => {
        studyMode = 'all';
        buildQueue();
        render();
      });
      container.querySelector('#go-quiz-btn').addEventListener('click', () => {
        navigate(`#/chapter/${chapterMeta.id}/quiz`);
      });
      return;
    }

    const card = queue[0];
    const typeLabel = TYPE_LABELS[card.type] || card.type;

    container.innerHTML = `
      ${controlsHtml}

      <article class="flashcard" id="flashcard-surface" tabindex="0" role="button" aria-label="${revealed ? 'Flashcard answer shown' : 'Tap to reveal answer'}">
        <div class="flashcard-badges">
          <span class="type-badge">${escapeHtml(typeLabel)}</span>
          <span class="topic-badge">${escapeHtml(card.topic)}</span>
        </div>

        <div class="flashcard-body">
          <p class="flashcard-prompt">${escapeHtml(card.front)}</p>
          ${hintShown && card.hint ? `<div class="flashcard-hint">💡 Hint: ${escapeHtml(card.hint)}</div>` : ''}
          ${revealed ? `
            <div class="flashcard-answer">
              <span class="flashcard-answer-label">Answer</span>
              <div>${escapeHtml(card.back)}</div>
              ${card.verify ? '<span class="verify-note">Flagged for NCERT check</span>' : ''}
            </div>
          ` : ''}
        </div>

        <div class="flashcard-footer-hint">
          ${revealed ? 'Rate how well you remembered it below' : 'Tap card or button to reveal answer'}
        </div>
      </article>

      ${revealed ? `
        <div class="rating-bar" role="group" aria-label="Self-rating">
          <button class="rating-btn missed" type="button" data-rate="missed">
            <span>Missed it</span>
            <span class="rating-sub">${getNextIntervalHint(card.id, 'missed')}</span>
          </button>
          <button class="rating-btn almost" type="button" data-rate="almost">
            <span>Almost</span>
            <span class="rating-sub">${getNextIntervalHint(card.id, 'almost')}</span>
          </button>
          <button class="rating-btn got" type="button" data-rate="got">
            <span>Got it</span>
            <span class="rating-sub">${getNextIntervalHint(card.id, 'got')}</span>
          </button>
        </div>
      ` : `
        <div class="card-controls-row">
          ${card.hint && !hintShown ? `<button class="btn btn-secondary" type="button" id="hint-btn">💡 Hint</button>` : ''}
          <button class="btn btn-primary btn-block" type="button" id="reveal-btn">Reveal Answer</button>
        </div>
      `}
    `;

    bindControlEvents();

    const surface = container.querySelector('#flashcard-surface');
    const revealCard = () => {
      if (!revealed) {
        revealed = true;
        render();
      }
    };

    surface.addEventListener('click', revealCard);
    surface.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        revealCard();
      }
    });

    const revealBtn = container.querySelector('#reveal-btn');
    if (revealBtn) revealBtn.addEventListener('click', revealCard);

    const hintBtn = container.querySelector('#hint-btn');
    if (hintBtn) {
      hintBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        hintShown = true;
        render();
      });
    }

    container.querySelectorAll('[data-rate]').forEach((btn) => {
      btn.addEventListener('click', () => handleRate(btn.dataset.rate));
    });
  }

  function handleRate(rating) {
    const current = queue.shift();
    if (!current) return;

    recordCardRating(current.id, rating);
    stats.reviewed += 1;
    stats[rating] += 1;

    const timesReinserted = reinsertCounts.get(current.id) || 0;
    if (rating === 'missed' && timesReinserted < 2) {
      reinsertCounts.set(current.id, timesReinserted + 1);
      const insertAt = Math.min(queue.length, 2);
      queue.splice(insertAt, 0, current);
    } else if (rating === 'almost' && timesReinserted < 1) {
      reinsertCounts.set(current.id, timesReinserted + 1);
      const insertAt = Math.min(queue.length, 5);
      queue.splice(insertAt, 0, current);
    }

    revealed = false;
    hintShown = false;
    render();
  }

  function bindControlEvents() {
    container.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        studyMode = btn.dataset.mode;
        buildQueue();
        render();
      });
    });

    container.querySelectorAll('[data-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        typeFilter = btn.dataset.type;
        buildQueue();
        render();
      });
    });

    const clearTopicBtn = container.querySelector('#clear-topic-filter');
    if (clearTopicBtn) {
      clearTopicBtn.addEventListener('click', () => {
        topicFilter = 'all';
        buildQueue();
        render();
      });
    }
  }

  buildQueue();
  render();
}
