const STORAGE_KEY = 'codesaga_offline_chapters_v1';

function readStore() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export function getOfflineDownloads() {
  return readStore();
}

export function saveOfflineWorld(world, name, chapters) {
  const current = readStore();
  current[world] = {
    world,
    name,
    downloadedAt: new Date().toISOString(),
    chapters
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  return current;
}

export function removeOfflineWorld(world) {
  const current = readStore();
  delete current[world];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  return current;
}

export function isOfflineWorldDownloaded(world) {
  return Boolean(readStore()[world]);
}
