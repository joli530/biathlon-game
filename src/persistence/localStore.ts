export interface GameSettings {
  sensitivity: number;
  invertedY: boolean;
  reducedMotion: boolean;
  difficulty: 'easy' | 'normal' | 'hard';
  graphics: 'low' | 'high';
}

export interface BestTime { courseId: string; formatId: string; difficulty: string; seconds: number }

const SETTINGS_KEY = 'biathlon.settings.v1';
const BESTS_KEY = 'biathlon.bests.v1';

export function loadSettings(): GameSettings {
  const fallback: GameSettings = { sensitivity: 0.0018, invertedY: false, reducedMotion: false, difficulty: 'normal', graphics: 'high' };
  try { const value = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? 'null'); return value ? { ...fallback, ...value } : fallback; } catch { return fallback; }
}

export function saveSettings(settings: GameSettings): void {
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* storage is optional */ }
}

export function loadBests(): BestTime[] {
  try { const value = JSON.parse(localStorage.getItem(BESTS_KEY) ?? '[]'); return Array.isArray(value) ? value : []; } catch { return []; }
}

export function saveBest(best: BestTime): void {
  const value = loadBests();
  const key = (item: BestTime) => `${item.courseId}/${item.formatId}/${item.difficulty}`;
  const existing = value.find((item) => key(item) === key(best));
  if (!existing || best.seconds < existing.seconds) {
    const next = existing ? value.map((item) => key(item) === key(best) ? best : item) : [...value, best];
    try { localStorage.setItem(BESTS_KEY, JSON.stringify(next)); } catch { /* storage is optional */ }
  }
}
