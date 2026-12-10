import { SQL_CURRICULUM } from '../data/sqlCurriculum.js';
import { PYTHON_CURRICULUM } from '../data/pythonCurriculum.js';
import { JAVA_CURRICULUM } from '../data/javaCurriculum.js';
import { FRONTEND_CURRICULUM } from '../data/frontendCurriculum.js';
import { CPP_CURRICULUM } from '../data/cppCurriculum.js';
import { BACKEND_CURRICULUM } from '../data/backendCurriculum.js';

const curricula = {
  sql: SQL_CURRICULUM, python: PYTHON_CURRICULUM, java: JAVA_CURRICULUM,
  frontend: FRONTEND_CURRICULUM, cpp: CPP_CURRICULUM, backend: BACKEND_CURRICULUM
};

export function finishedChapters(state, world) {
  const saved = new Set(state[world + 'Progress']?.completedChapters);
  const missions = new Set(state.completedMissions);
  return (curricula[world] || []).filter(chapter =>
    saved.has(chapter.id) || missions.has(chapter.missions.at(-1)?.id)
  ).map(chapter => chapter.id);
}

export function finalUnlocked(state, world) {
  const chapters = curricula[world];
  return Boolean(chapters?.length && state.user && !state.isGuest &&
    finishedChapters(state, world).length === chapters.length);
}
