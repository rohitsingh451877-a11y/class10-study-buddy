// All localStorage reads and writes are wrapped in try/catch.
const STORAGE_KEY = 'cbse10_study_buddy_v1';
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

// Leitner-style spaced repetition intervals in days for boxes 0..4
const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14];

function defaultState() {
  return {
    theme: 'dark',
    themeExplicit: false,
    cards: {},      // { [cardId]: { box, dueAt, reps, lastRating, updatedAt } }
    quizzes: {},    // { [chapterId]: { bestScore, total, attempts, lastAttemptAt } }
    weakTopics: {}  // { [topicKey]: { subjectId, chapterId, chapterTitle, topic, wrongCount, wrongQuestionIds, lastWrongAt } }
  };
}

function readRaw() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    const base = defaultState();
    const themeExplicit = parsed.themeExplicit === true;
    const theme = themeExplicit
      ? (parsed.theme === 'light' ? 'light' : 'dark')
      : 'dark';
    return {
      theme,
      themeExplicit,
      cards: parsed.cards && typeof parsed.cards === 'object' ? parsed.cards : base.cards,
      quizzes: parsed.quizzes && typeof parsed.quizzes === 'object' ? parsed.quizzes : base.quizzes,
      weakTopics: parsed.weakTopics && typeof parsed.weakTopics === 'object' ? parsed.weakTopics : base.weakTopics
    };
  } catch (err) {
    console.warn('Could not read from localStorage:', err);
    return defaultState();
  }
}

function writeRaw(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch (err) {
    console.warn('Could not write to localStorage:', err);
    return false;
  }
}

export function getTheme() {
  return readRaw().theme;
}

export function setTheme(theme) {
  const state = readRaw();
  state.theme = theme === 'light' ? 'light' : 'dark';
  state.themeExplicit = true;
  writeRaw(state);
  return state.theme;
}

export function getCardState(cardId) {
  const state = readRaw();
  return state.cards[cardId] || null;
}

export function isCardDue(cardId, now = Date.now()) {
  const card = getCardState(cardId);
  if (!card) return true; // unseen cards are due immediately
  return (card.dueAt || 0) <= now;
}

export function isCardMastered(cardId) {
  const card = getCardState(cardId);
  return Boolean(card && card.box >= 2);
}

/**
 * Updates spaced repetition schedule for a flashcard.
 * - missed: resets to box 0, due in 2 minutes (and re-queued in current session)
 * - almost: keeps box <= 1, due in 12 hours
 * - got: advances box (1d -> 3d -> 7d -> 14d)
 */
export function recordCardRating(cardId, rating) {
  const state = readRaw();
  const now = Date.now();
  const prev = state.cards[cardId] || { box: 0, reps: 0 };
  let nextBox = prev.box || 0;
  let dueAt = now;

  if (rating === 'missed') {
    nextBox = 0;
    dueAt = now + 2 * MINUTE_MS;
  } else if (rating === 'almost') {
    nextBox = Math.max(1, Math.min(prev.box || 1, 1));
    dueAt = now + 12 * HOUR_MS;
  } else {
    nextBox = Math.min(BOX_INTERVAL_DAYS.length - 1, (prev.box || 0) + 1);
    dueAt = now + BOX_INTERVAL_DAYS[nextBox] * DAY_MS;
  }

  state.cards[cardId] = {
    box: nextBox,
    dueAt,
    reps: (prev.reps || 0) + 1,
    lastRating: rating,
    updatedAt: now
  };

  writeRaw(state);
  return state.cards[cardId];
}

export function getQuizRecord(chapterId) {
  const state = readRaw();
  return state.quizzes[chapterId] || null;
}

export function recordQuizAttempt({ subjectId, chapterId, chapterTitle, score, total, answers }) {
  const state = readRaw();
  const now = Date.now();
  const prev = state.quizzes[chapterId] || { bestScore: 0, total, attempts: 0 };

  state.quizzes[chapterId] = {
    bestScore: Math.max(prev.bestScore || 0, score),
    total,
    attempts: (prev.attempts || 0) + 1,
    lastScore: score,
    lastAttemptAt: now
  };

  if (Array.isArray(answers)) {
    for (const item of answers) {
      const topic = item.topic || 'General';
      const key = `${chapterId}::${topic}`;
      const existing = state.weakTopics[key];

      if (!item.isCorrect) {
        const wrongIds = new Set(existing ? existing.wrongQuestionIds : []);
        wrongIds.add(item.questionId);
        state.weakTopics[key] = {
          key,
          subjectId,
          chapterId,
          chapterTitle,
          topic,
          wrongCount: (existing ? existing.wrongCount : 0) + 1,
          wrongQuestionIds: Array.from(wrongIds),
          lastWrongAt: now
        };
      } else if (existing && existing.wrongQuestionIds.includes(item.questionId)) {
        // Answered a previously missed question correctly: remove that question from active weak list
        const remainingIds = existing.wrongQuestionIds.filter((id) => id !== item.questionId);
        if (remainingIds.length === 0) {
          delete state.weakTopics[key];
        } else {
          state.weakTopics[key] = {
            ...existing,
            wrongQuestionIds: remainingIds
          };
        }
      }
    }
  }

  writeRaw(state);
}

export function resolveWeakQuestion(chapterId, topic, questionId) {
  const state = readRaw();
  const key = `${chapterId}::${topic}`;
  const existing = state.weakTopics[key];
  if (!existing) return;

  const remainingIds = existing.wrongQuestionIds.filter((id) => id !== questionId);
  if (remainingIds.length === 0) {
    delete state.weakTopics[key];
  } else {
    state.weakTopics[key] = {
      ...existing,
      wrongQuestionIds: remainingIds
    };
  }
  writeRaw(state);
}

export function clearWeakTopic(key) {
  const state = readRaw();
  if (state.weakTopics[key]) {
    delete state.weakTopics[key];
    writeRaw(state);
  }
}

export function getWeakTopicsList() {
  const state = readRaw();
  return Object.values(state.weakTopics).sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);
}

export function getChapterProgress(chapterMeta) {
  const state = readRaw();
  const fcTotal = chapterMeta.flashcardCount || 0;
  const quizTotal = chapterMeta.quizCount || 0;
  const cardPrefix = `${chapterMeta.id}-fc-`;

  let fcSeen = 0;
  let fcMastered = 0;
  for (const [cardId, card] of Object.entries(state.cards)) {
    if (cardId.startsWith(cardPrefix)) {
      fcSeen += 1;
      if (card.box >= 2) fcMastered += 1;
    }
  }

  const quizRec = state.quizzes[chapterMeta.id] || null;
  const quizBest = quizRec ? quizRec.bestScore : 0;

  // Combined chapter progress: 60% flashcard mastery + 40% best quiz score
  const fcRatio = fcTotal > 0 ? Math.min(1, fcMastered / fcTotal) : 0;
  const quizRatio = quizTotal > 0 ? Math.min(1, quizBest / quizTotal) : 0;
  const percent = (fcTotal > 0 || quizTotal > 0)
    ? Math.round((fcRatio * 0.6 + quizRatio * 0.4) * 100)
    : 0;

  return {
    fcSeen,
    fcMastered,
    fcTotal,
    quizBest,
    quizTotal,
    quizAttempts: quizRec ? quizRec.attempts : 0,
    percent
  };
}

export function getOverallStats(manifest) {
  const state = readRaw();
  const now = Date.now();
  let readyChapters = 0;
  let totalChapters = 0;
  let totalCards = 0;
  let masteredCards = 0;
  let dueCards = 0;

  for (const subject of manifest.subjects) {
    for (const ch of subject.chapters) {
      totalChapters += 1;
      if (ch.ready) {
        readyChapters += 1;
        const chTotal = ch.flashcardCount || 0;
        totalCards += chTotal;
        const prefix = `${ch.id}-fc-`;
        let seenInCh = 0;
        let dueInCh = 0;
        for (const [cardId, card] of Object.entries(state.cards)) {
          if (cardId.startsWith(prefix)) {
            seenInCh += 1;
            if (card.box >= 2) masteredCards += 1;
            if ((card.dueAt || 0) <= now) dueInCh += 1;
          }
        }
        dueCards += Math.max(0, chTotal - seenInCh) + dueInCh;
      }
    }
  }

  return {
    readyChapters,
    totalChapters,
    totalCards,
    masteredCards,
    dueCards,
    weakCount: Object.keys(state.weakTopics).length
  };
}
