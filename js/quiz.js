import {
  clearWeakTopic,
  getWeakTopicsList,
  recordQuizAttempt,
  resolveWeakQuestion
} from './storage.js';
import { findChapterMeta, loadChapter } from './data-loader.js';

const LETTERS = ['A', 'B', 'C', 'D'];
const TYPE_NAMES = {
  'mcq': 'MCQ',
  'assertion-reason': 'Assertion–Reason',
  'differentiate': 'Differentiate',
  'case-based': 'Case-Based',
  'diagram-based': 'Diagram-Based',
  'map-based': 'Map-Based'
};

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function renderQuizView(container, subject, chapterMeta, chapterData, navigate, onStatsChanged) {
  const questions = chapterData.quiz || [];
  if (questions.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h2>No quiz questions yet</h2>
        <button class="btn btn-primary" type="button" id="quiz-back-btn">Back</button>
      </div>
    `;
    container.querySelector('#quiz-back-btn').addEventListener('click', () => navigate(`#/chapter/${chapterMeta.id}`));
    return () => {};
  }

  let currentIdx = 0;
  let selectedIdx = null;
  let secondsLeft = questions.length * 60; // 1 min per MCQ (10 mins for 10 MCQs)
  let timerPaused = false;
  let finished = false;
  const answers = [];

  const intervalId = window.setInterval(() => {
    if (finished || timerPaused) return;
    secondsLeft -= 1;
    const timerEl = container.querySelector('#quiz-timer');
    if (timerEl) {
      timerEl.textContent = `⏱ ${formatClock(secondsLeft)}`;
      timerEl.classList.toggle('low', secondsLeft <= 60);
    }
    if (secondsLeft <= 0) {
      finishQuiz(true);
    }
  }, 1000);

  function finishQuiz(timedOut = false) {
    if (finished) return;
    finished = true;
    window.clearInterval(intervalId);

    const score = answers.filter((a) => a.isCorrect).length;
    recordQuizAttempt({
      subjectId: subject.id,
      chapterId: chapterMeta.id,
      chapterTitle: chapterMeta.title,
      score,
      total: questions.length,
      answers
    });
    if (onStatsChanged) onStatsChanged();

    const missed = answers.filter((a) => !a.isCorrect);
    const missedTopics = Array.from(new Set(missed.map((m) => m.topic)));

    const accuracy = Math.round((score / questions.length) * 100);
    const timeUsed = questions.length * 60 - Math.max(0, secondsLeft);

    container.innerHTML = `
      <div class="summary-card">
        <div style="font-size: 2.2rem;" aria-hidden="true">${score >= Math.ceil(questions.length * 0.8) ? '🌟' : '📝'}</div>
        <h1 class="page-title">${timedOut ? "Time's up!" : 'Quiz Complete'}</h1>
        <div class="score-big">${score} / ${questions.length}</div>
        <p class="page-subtitle">${accuracy}% accuracy · Time: ${formatClock(timeUsed)}</p>

        ${missedTopics.length > 0 ? `
          <div style="margin-top: 16px; text-align: left;">
            <p class="unit-title">Topics to review (${missed.length} missed):</p>
            <div class="topic-pills">
              ${missedTopics.map((t) => `<span class="topic-pill is-weak">🎯 ${escapeHtml(t)}</span>`).join('')}
            </div>
          </div>
        ` : `
          <p style="margin-top: 14px; color: var(--success-text); font-weight: 700;">
            Zero mistakes! Every topic in this run looks solid.
          </p>
        `}

        <div class="summary-actions">
          <button class="btn btn-secondary" type="button" id="retake-quiz-btn">Retake Quiz</button>
          ${missedTopics.length > 0 ? `<button class="btn btn-danger" type="button" id="goto-weak-btn">Open Weak Topics</button>` : ''}
          <button class="btn btn-primary" type="button" id="back-chapter-btn">Back to Chapter</button>
        </div>
      </div>
    `;

    container.querySelector('#retake-quiz-btn').addEventListener('click', () => {
      renderQuizView(container, subject, chapterMeta, chapterData, navigate, onStatsChanged);
    });
    const weakBtn = container.querySelector('#goto-weak-btn');
    if (weakBtn) {
      weakBtn.addEventListener('click', () => navigate('#/weak-topics'));
    }
    container.querySelector('#back-chapter-btn').addEventListener('click', () => {
      navigate(`#/chapter/${chapterMeta.id}`);
    });
  }

  function renderQuestion() {
    const q = questions[currentIdx];
    const answered = selectedIdx !== null;
    const isCorrect = answered && selectedIdx === q.correctIndex;
    const typeLabel = TYPE_NAMES[q.questionType] || 'Board Style';

    const optionsHtml = q.options
      .map((opt, idx) => {
        let cls = 'option-btn';
        if (answered) {
          if (idx === q.correctIndex) cls += ' correct';
          else if (idx === selectedIdx) cls += ' wrong';
        }
        return `
          <button class="${cls}" type="button" data-opt="${idx}" ${answered ? 'disabled' : ''}>
            <span class="option-key">${LETTERS[idx] || idx + 1}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="quiz-header">
        <span>Question ${currentIdx + 1} of ${questions.length}</span>
        <span id="quiz-timer" class="timer-pill ${secondsLeft <= 60 ? 'low' : ''}">⏱ ${formatClock(secondsLeft)}</span>
      </div>

      <div class="progress-track" style="margin-bottom: 14px;" aria-hidden="true">
        <div class="progress-fill" style="width: ${Math.round(((currentIdx + (answered ? 1 : 0)) / questions.length) * 100)}%"></div>
      </div>

      <section class="quiz-card">
        <div class="flashcard-badges">
          <span class="type-badge">${escapeHtml(typeLabel)}</span>
          <span class="topic-badge">${escapeHtml(q.topic)}</span>
        </div>

        <p class="quiz-question">${escapeHtml(q.question)}</p>

        <div class="options-list">
          ${optionsHtml}
        </div>

        ${answered ? `
          <div class="explanation-box ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <p class="explanation-title">${isCorrect ? '✓ Correct!' : '✕ Not quite — here is why:'}</p>
            <p class="explanation-text">${escapeHtml(q.explanation)}</p>
            ${q.verify ? '<span class="verify-note">Flagged for NCERT check</span>' : ''}
          </div>
          <div style="margin-top: 14px;">
            <button class="btn btn-primary btn-block" type="button" id="next-q-btn">
              ${currentIdx + 1 < questions.length ? 'Next Question →' : 'See Results →'}
            </button>
          </div>
        ` : ''}
      </section>
    `;

    if (!answered) {
      container.querySelectorAll('[data-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedIdx = Number(btn.dataset.opt);
          timerPaused = true;
          answers.push({
            questionId: q.id,
            topic: q.topic,
            isCorrect: selectedIdx === q.correctIndex
          });
          renderQuestion();
        });
      });
    } else {
      container.querySelector('#next-q-btn').addEventListener('click', () => {
        if (currentIdx + 1 < questions.length) {
          currentIdx += 1;
          selectedIdx = null;
          timerPaused = false;
          renderQuestion();
        } else {
          finishQuiz(false);
        }
      });
    }
  }

  renderQuestion();
  return () => window.clearInterval(intervalId);
}

export async function renderWeakTopicsView(container, manifest, navigate, onStatsChanged, options = {}) {
  const weakList = getWeakTopicsList();

  if (options.drillKey && weakList.length > 0) {
    if (options.drillKey === 'all') {
      await startWeakDrill(container, manifest, weakList, navigate, onStatsChanged);
      return;
    }
    const targetItem = weakList.find((w) => w.key === options.drillKey);
    if (targetItem) {
      await startWeakDrill(container, manifest, [targetItem], navigate, onStatsChanged);
      return;
    }
  }

  if (weakList.length === 0) {
    container.innerHTML = `
      <div class="page-header">
        <h1 class="page-title">🎯 Weak Topics</h1>
        <p class="page-subtitle">Wrong quiz answers appear here so you can turn weak spots into strengths.</p>
      </div>
      <div class="empty-state">
        <div style="font-size: 2.2rem;" aria-hidden="true">🏆</div>
        <h2>No weak topics right now!</h2>
        <p class="page-subtitle">Take a chapter quiz to test yourself. Any missed questions will collect here automatically.</p>
        <div style="margin-top: 16px;">
          <button class="btn btn-primary" type="button" id="weak-home-btn">Back to Subjects</button>
        </div>
      </div>
    `;
    container.querySelector('#weak-home-btn').addEventListener('click', () => navigate('#/'));
    return;
  }

  const cardsHtml = weakList
    .map((item) => `
      <article class="weak-card">
        <div class="weak-card-top">
          <div>
            <span class="chapter-num">${escapeHtml(item.chapterTitle)}</span>
            <h2 class="chapter-title" style="margin-top: 4px;">${escapeHtml(item.topic)}</h2>
          </div>
          <span class="chapter-status-pill" style="background: var(--danger-soft); color: var(--danger-text);">
            ${item.wrongQuestionIds.length} missed question${item.wrongQuestionIds.length === 1 ? '' : 's'}
          </span>
        </div>
        <div class="weak-card-actions">
          <button class="btn btn-primary" type="button" data-drill-key="${escapeHtml(item.key)}">
            Practice Missed (${item.wrongQuestionIds.length})
          </button>
          <button class="btn btn-secondary" type="button" data-fc-chapter="${escapeHtml(item.chapterId)}" data-fc-topic="${escapeHtml(item.topic)}">
            Flashcards
          </button>
          <button class="btn btn-secondary" type="button" data-clear-key="${escapeHtml(item.key)}" title="Mark topic as cleared">
            Clear
          </button>
        </div>
      </article>
    `)
    .join('');

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">🎯 Weak Topics (${weakList.length})</h1>
      <p class="page-subtitle">Built from your wrong quiz answers. Get a missed question right to clear it.</p>
    </div>

    <div style="margin-bottom: 14px;">
      <button class="btn btn-danger btn-block" type="button" id="drill-all-weak-btn">
        ⚡ Practice All Missed Questions
      </button>
    </div>

    <div class="weak-list">
      ${cardsHtml}
    </div>
  `;

  container.querySelector('#drill-all-weak-btn').addEventListener('click', () => {
    navigate('#/weak-topics?drill=all');
  });

  container.querySelectorAll('[data-drill-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(`#/weak-topics?drill=${encodeURIComponent(btn.dataset.drillKey)}`);
    });
  });

  container.querySelectorAll('[data-fc-chapter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const chId = btn.dataset.fcChapter;
      const topic = encodeURIComponent(btn.dataset.fcTopic);
      navigate(`#/chapter/${chId}/flashcards?topic=${topic}`);
    });
  });

  container.querySelectorAll('[data-clear-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearWeakTopic(btn.dataset.clearKey);
      if (onStatsChanged) onStatsChanged();
      renderWeakTopicsView(container, manifest, navigate, onStatsChanged);
    });
  });
}

async function startWeakDrill(container, manifest, items, navigate, onStatsChanged) {
  container.innerHTML = `
    <div class="loading-state">
      <div class="spinner" aria-hidden="true"></div>
      <p>Gathering your missed questions…</p>
    </div>
  `;

  const drillQuestions = [];
  for (const item of items) {
    const found = findChapterMeta(manifest, item.chapterId);
    if (!found || !found.chapter.ready) continue;
    try {
      const chData = await loadChapter(found.chapter);
      const idSet = new Set(item.wrongQuestionIds);
      for (const q of chData.quiz || []) {
        if (idSet.has(q.id)) {
          drillQuestions.push({
            ...q,
            chapterId: item.chapterId,
            chapterTitle: item.chapterTitle
          });
        }
      }
    } catch (err) {
      console.warn('Could not load chapter for weak drill:', err);
    }
  }

  if (drillQuestions.length === 0) {
    renderWeakTopicsView(container, manifest, navigate, onStatsChanged);
    return;
  }

  let idx = 0;
  let selected = null;
  let fixedCount = 0;

  function renderDrillQuestion() {
    if (idx >= drillQuestions.length) {
      container.innerHTML = `
        <div class="summary-card">
          <div style="font-size: 2.2rem;" aria-hidden="true">💪</div>
          <h1 class="page-title">Weak Topic Practice Done</h1>
          <div class="score-big">${fixedCount} / ${drillQuestions.length}</div>
          <p class="page-subtitle">Resolved ${fixedCount} previously missed question${fixedCount === 1 ? '' : 's'}.</p>
          <div class="summary-actions">
            <button class="btn btn-primary" type="button" id="back-weak-list-btn">Back to Weak Topics</button>
          </div>
        </div>
      `;
      container.querySelector('#back-weak-list-btn').addEventListener('click', () => {
        navigate('#/weak-topics');
      });
      return;
    }

    const q = drillQuestions[idx];
    const answered = selected !== null;
    const isCorrect = answered && selected === q.correctIndex;

    const optionsHtml = q.options
      .map((opt, optIdx) => {
        let cls = 'option-btn';
        if (answered) {
          if (optIdx === q.correctIndex) cls += ' correct';
          else if (optIdx === selected) cls += ' wrong';
        }
        return `
          <button class="${cls}" type="button" data-opt="${optIdx}" ${answered ? 'disabled' : ''}>
            <span class="option-key">${LETTERS[optIdx] || optIdx + 1}</span>
            <span>${escapeHtml(opt)}</span>
          </button>
        `;
      })
      .join('');

    container.innerHTML = `
      <div class="quiz-header">
        <span>Fix Weak Spot · ${idx + 1} of ${drillQuestions.length}</span>
        <span class="topic-badge">${escapeHtml(q.chapterTitle)}</span>
      </div>

      <section class="quiz-card">
        <div class="flashcard-badges">
          <span class="type-badge">${escapeHtml(TYPE_NAMES[q.questionType] || 'Board Style')}</span>
          <span class="topic-badge">${escapeHtml(q.topic)}</span>
        </div>

        <p class="quiz-question">${escapeHtml(q.question)}</p>
        <div class="options-list">${optionsHtml}</div>

        ${answered ? `
          <div class="explanation-box ${isCorrect ? 'is-correct' : 'is-wrong'}">
            <p class="explanation-title">${isCorrect ? '✓ Fixed! Removed from Weak Topics.' : '✕ Still tricky — review this carefully:'}</p>
            <p class="explanation-text">${escapeHtml(q.explanation)}</p>
          </div>
          <div style="margin-top: 14px;">
            <button class="btn btn-primary btn-block" type="button" id="next-drill-btn">
              ${idx + 1 < drillQuestions.length ? 'Next Missed Question →' : 'Finish Practice →'}
            </button>
          </div>
        ` : ''}
      </section>
    `;

    if (!answered) {
      container.querySelectorAll('[data-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selected = Number(btn.dataset.opt);
          if (selected === q.correctIndex) {
            fixedCount += 1;
            resolveWeakQuestion(q.chapterId, q.topic, q.id);
            if (onStatsChanged) onStatsChanged();
          }
          renderDrillQuestion();
        });
      });
    } else {
      container.querySelector('#next-drill-btn').addEventListener('click', () => {
        idx += 1;
        selected = null;
        renderDrillQuestion();
      });
    }
  }

  renderDrillQuestion();
}
