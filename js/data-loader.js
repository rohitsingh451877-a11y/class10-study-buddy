// Plain fetch() data loader with in-memory cache and topic validation against manifest.json

let manifestCache = null;
const chapterCache = new Map();

export async function loadManifest() {
  if (manifestCache) return manifestCache;

  const response = await fetch('./data/manifest.json');
  if (!response.ok) {
    throw new Error(`Failed to load manifest.json (${response.status})`);
  }
  manifestCache = await response.json();
  return manifestCache;
}

export function findChapterMeta(manifest, chapterId) {
  for (const subject of manifest.subjects) {
    const found = subject.chapters.find((ch) => ch.id === chapterId);
    if (found) {
      return { subject, chapter: found };
    }
  }
  return null;
}

export async function loadChapter(chapterMeta) {
  if (!chapterMeta || !chapterMeta.file) {
    throw new Error('Chapter data file is not available yet.');
  }

  if (chapterCache.has(chapterMeta.id)) {
    return chapterCache.get(chapterMeta.id);
  }

  const response = await fetch(`./${chapterMeta.file}`);
  if (!response.ok) {
    throw new Error(`Failed to load ${chapterMeta.file} (${response.status})`);
  }

  const data = await response.json();
  validateChapterTopics(chapterMeta, data);
  chapterCache.set(chapterMeta.id, data);
  return data;
}

function validateChapterTopics(chapterMeta, data) {
  const allowed = new Set(chapterMeta.topics || []);
  if (allowed.size === 0) return;

  for (const fc of data.flashcards || []) {
    if (!allowed.has(fc.topic)) {
      console.warn(`[Topic mismatch] Flashcard ${fc.id} topic "${fc.topic}" not in manifest topics for ${chapterMeta.id}`);
    }
  }
  for (const q of data.quiz || []) {
    if (!allowed.has(q.topic)) {
      console.warn(`[Topic mismatch] Quiz ${q.id} topic "${q.topic}" not in manifest topics for ${chapterMeta.id}`);
    }
  }
}
