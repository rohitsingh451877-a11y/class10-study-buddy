import { renderChemHelperView } from './chem-helper.js';
import { findChapterMeta, loadChapter, loadManifest } from './data-loader.js';
import { renderDiagramsView } from './diagrams.js';
import { renderFlashcardsView } from './flashcards.js';
import { renderChapterHub, renderHomeView, renderSubjectView } from './home.js';
import { renderInteractiveLabView } from './interactive.js';
import { renderMapQuizView } from './map-quiz.js';
import { renderMnemonicsView } from './mnemonics.js';
import { renderQuizView, renderWeakTopicsView } from './quiz.js';
import { getTheme, getWeakTopicsList, setTheme } from './storage.js';
import { render3dViewer } from './viewer3d.js';

const appEl = document.getElementById('app');
const backBtn = document.getElementById('nav-back-btn');
const brandLink = document.getElementById('brand-link');
const weakNavBtn = document.getElementById('weak-topics-nav-btn');
const weakCountBadge = document.getElementById('weak-count-badge');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const themeIcon = document.getElementById('theme-icon');
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

let manifest = null;
let activeCleanup = null;
let navTrail = [];

function normalizeHash(hash) {
  if (!hash || hash === '#') return '#/';
  return hash.startsWith('#') ? hash : `#${hash}`;
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  const isDark = theme === 'dark';
  themeIcon.textContent = isDark ? '☀️' : '🌙';
  themeToggleBtn.setAttribute('aria-label', isDark ? 'Switch to softer slate mode' : 'Switch to dark mode');
  if (themeColorMeta) {
    themeColorMeta.setAttribute('content', isDark ? '#080d1a' : '#cfd8e4');
  }
}

function updateWeakBadge() {
  const count = getWeakTopicsList().length;
  weakCountBadge.textContent = String(count);
  weakNavBtn.classList.toggle('hidden', count === 0);
}

function navigate(targetHash, options = {}) {
  const hash = normalizeHash(targetHash);
  const current = normalizeHash(window.location.hash);

  if (options.replace) {
    window.history.replaceState({ appHash: hash }, '', hash);
    if (navTrail.length === 0) navTrail.push(hash);
    else navTrail[navTrail.length - 1] = hash;
    handleRoute();
    return;
  }

  if (current === hash) {
    handleRoute();
    return;
  }

  const nextDepth = ((window.history.state && window.history.state.appDepth) || 0) + 1;
  window.history.pushState({ appDepth: nextDepth, appHash: hash }, '', hash);
  navTrail.push(hash);
  handleRoute();
}

function getBackTarget(hash) {
  const clean = normalizeHash(hash).split('?')[0];
  const query = normalizeHash(hash).split('?')[1] || '';
  const params = new URLSearchParams(query);

  if (!clean || clean === '#/') return null;
  if (clean === '#/weak-topics') {
    return params.get('drill') ? '#/weak-topics' : '#/';
  }
  if (clean === '#/chem-helper') return '#/';
  if (clean === '#/drills') return '#/';
  if (clean === '#/mnemonics') {
    const ch = params.get('chapterId');
    if (ch && ch !== 'all') return `#/chapter/${ch}`;
    return '#/';
  }
  if (clean.startsWith('#/subject/')) return '#/';
  if (clean.startsWith('#/chapter/')) {
    const parts = clean.replace('#/chapter/', '').split('/');
    if (parts.length > 1) return `#/chapter/${parts[0]}`;
    if (manifest) {
      const found = findChapterMeta(manifest, parts[0]);
      if (found) return `#/subject/${found.subject.id}`;
    }
    return '#/';
  }
  return '#/';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function showError(title, message) {
  appEl.innerHTML = `
    <div class="error-card">
      <div style="font-size: 2rem;" aria-hidden="true">⚠️</div>
      <h2>${escapeHtml(title)}</h2>
      <p class="page-subtitle">${escapeHtml(message)}</p>
      <div style="margin-top: 16px;">
        <button class="btn btn-primary" type="button" id="err-home-btn">Go Home</button>
      </div>
    </div>
  `;
  appEl.querySelector('#err-home-btn').addEventListener('click', () => navigate('#/'));
}

async function handleRoute() {
  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  window.scrollTo({ top: 0, behavior: 'auto' });

  const rawHash = normalizeHash(window.location.hash);
  const [pathPart, queryPart] = rawHash.split('?');
  const params = new URLSearchParams(queryPart || '');

  const backTarget = getBackTarget(rawHash);
  backBtn.classList.toggle('hidden', !backTarget);
  backBtn.onclick = () => {
    if (!backTarget) return;
    const prevHash = navTrail.length >= 2 ? navTrail[navTrail.length - 2] : null;
    if (prevHash === backTarget) {
      navTrail.pop();
      window.history.back();
    } else {
      navigate(backTarget);
    }
  };

  updateWeakBadge();

  if (!manifest) {
    try {
      manifest = await loadManifest();
    } catch (err) {
      const isFileProto = window.location.protocol === 'file:';
      showError(
        'Could not load study data',
        isFileProto
          ? 'Your browser blocks fetch() over file://. Please run "python -m http.server" in this folder or open the site on GitHub Pages.'
          : err.message
      );
      return;
    }
  }

  if (pathPart === '#/' || pathPart === '#' || pathPart === '') {
    renderHomeView(appEl, manifest, navigate);
    return;
  }

  if (pathPart === '#/weak-topics') {
    await renderWeakTopicsView(appEl, manifest, navigate, updateWeakBadge, {
      drillKey: params.get('drill') || null
    });
    return;
  }

  if (pathPart === '#/chem-helper') {
    try {
      await renderChemHelperView(appEl, params.get('tab') || 'sorter', navigate);
    } catch (err) {
      showError('Could not load Chemistry Helper', err.message);
    }
    return;
  }

  if (pathPart === '#/drills') {
    try {
      await renderInteractiveLabView(appEl, params.get('tab') || 'timeline', navigate);
    } catch (err) {
      showError('Could not load Interactive Recall Lab', err.message);
    }
    return;
  }

  if (pathPart === '#/mnemonics') {
    try {
      await renderMnemonicsView(appEl, {
        subject: params.get('subject') || 'all',
        chapterId: params.get('chapterId') || 'all'
      });
    } catch (err) {
      showError('Could not load Ways to Remember', err.message);
    }
    return;
  }

  if (pathPart.startsWith('#/subject/')) {
    const subjId = pathPart.replace('#/subject/', '');
    const subject = manifest.subjects.find((s) => s.id === subjId);
    if (!subject) {
      showError('Subject not found', 'Please pick a subject from the home screen.');
      return;
    }
    renderSubjectView(appEl, subject, navigate);
    return;
  }

  if (pathPart.startsWith('#/chapter/')) {
    const segments = pathPart.replace('#/chapter/', '').split('/');
    const chapterId = segments[0];
    const mode = segments[1] || 'hub';
    const found = findChapterMeta(manifest, chapterId);

    if (!found || !found.chapter.ready) {
      showError('Chapter not ready yet', 'This chapter will be unlocked soon.');
      return;
    }

    appEl.innerHTML = `
      <div class="loading-state">
        <div class="spinner" aria-hidden="true"></div>
        <p>Loading ${escapeHtml(found.chapter.title)}…</p>
      </div>
    `;

    try {
      const chapterData = await loadChapter(found.chapter);
      if (mode === 'flashcards') {
        renderFlashcardsView(appEl, found.chapter, chapterData, navigate, {
          initialTopic: params.get('topic') || undefined
        });
      } else if (mode === 'quiz') {
        activeCleanup = renderQuizView(appEl, found.subject, found.chapter, chapterData, navigate, updateWeakBadge);
      } else if (mode === 'diagrams') {
        renderDiagramsView(appEl, found.chapter, chapterData, navigate);
      } else if (mode === 'map') {
        renderMapQuizView(appEl, found.chapter, chapterData, navigate);
      } else if (mode === '3d') {
        await render3dViewer(appEl, found.chapter, chapterData);
      } else {
        renderChapterHub(appEl, found.subject, found.chapter, chapterData, navigate);
      }
    } catch (err) {
      showError('Could not open chapter', err.message);
    }
    return;
  }

  navigate('#/', { replace: true });
}

function init() {
  applyTheme(getTheme());

  const initialHash = normalizeHash(window.location.hash);
  if (!window.location.hash || window.location.hash === '#') {
    window.history.replaceState({ appDepth: 0, appHash: '#/' }, '', '#/');
  } else if (!window.history.state || typeof window.history.state.appDepth !== 'number') {
    window.history.replaceState({ appDepth: 0, appHash: initialHash }, '', initialHash);
  }
  navTrail = [initialHash];

  themeToggleBtn.addEventListener('click', () => {
    const next = getTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(setTheme(next));
  });

  if (brandLink) {
    brandLink.addEventListener('click', (e) => {
      e.preventDefault();
      navigate('#/');
    });
  }

  weakNavBtn.addEventListener('click', () => navigate('#/weak-topics'));

  window.addEventListener('popstate', () => {
    const h = normalizeHash(window.location.hash);
    if (navTrail.length >= 2 && navTrail[navTrail.length - 2] === h) {
      navTrail.pop();
    } else if (navTrail[navTrail.length - 1] !== h) {
      navTrail.push(h);
    }
    handleRoute();
  });

  window.addEventListener('hashchange', () => {
    const h = normalizeHash(window.location.hash);
    if (navTrail[navTrail.length - 1] !== h) {
      navTrail.push(h);
      handleRoute();
    }
  });

  handleRoute();
}

init();
