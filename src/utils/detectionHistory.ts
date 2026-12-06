// История распознаваний хранится в localStorage, чтобы главная показывала реальную статистику
const HISTORY_KEY = 'detectionHistory';
const MAX_ITEMS = 200;

export interface DetectionRecord {
  id: string;
  createdAt: string; // ISO
  source: 'image' | 'camera';
  fileName?: string;
  counts: Record<string, number>; // { person: 2, car: 1 }
  avgScore: number; // 0..1
  inferenceMs: number;
}

export function loadHistory(): DetectionRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const list = raw ? (JSON.parse(raw) as DetectionRecord[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function addToHistory(record: Omit<DetectionRecord, 'id' | 'createdAt'>): void {
  const item: DetectionRecord = {
    ...record,
    id: Math.random().toString(36).slice(2),
    createdAt: new Date().toISOString(),
  };
  const list = [item, ...loadHistory()].slice(0, MAX_ITEMS);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list));
}

export function clearHistory(): void {
  localStorage.removeItem(HISTORY_KEY);
}

// Пример истории, пока пользователь ничего не распознал (чтобы главная не была пустой)
export function sampleHistory(): DetectionRecord[] {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const rows: Array<[number, number, string, Record<string, number>, number, number]> = [
    [0, 2, 'street.jpg', { person: 4, car: 2, bicycle: 1 }, 0.84, 96],
    [0, 5, 'office.png', { person: 3, laptop: 3, chair: 4 }, 0.78, 102],
    [1, 3, 'park.jpg', { dog: 1, person: 2 }, 0.9, 88],
    [1, 7, 'camera', { person: 1, 'cell phone': 1 }, 0.81, 71],
    [2, 4, 'kitchen.jpg', { cup: 3, bottle: 2, person: 1 }, 0.74, 110],
    [3, 1, 'parking.jpg', { car: 7, truck: 1 }, 0.86, 93],
    [3, 6, 'cat.jpg', { cat: 1, couch: 1 }, 0.92, 80],
    [4, 2, 'crossing.jpg', { person: 6, car: 3, 'traffic light': 2 }, 0.8, 115],
    [5, 3, 'desk.jpg', { laptop: 1, keyboard: 1, mouse: 1, cup: 1 }, 0.77, 90],
    [6, 5, 'bus-stop.jpg', { bus: 1, person: 5 }, 0.85, 99],
  ];
  return rows.map(([d, h, fileName, counts, avgScore, inferenceMs], i) => ({
    id: `sample-${i}`,
    createdAt: new Date(now - d * day - h * 60 * 60 * 1000).toISOString(),
    source: fileName === 'camera' ? 'camera' : 'image',
    fileName: fileName === 'camera' ? undefined : fileName,
    counts,
    avgScore,
    inferenceMs,
  }));
}

export interface HistoryStats {
  images: number;
  objects: number;
  avgScore: number;
  avgMs: number;
  byClass: Array<[string, number]>;
  // последние 7 дней: [{ label, total, parts: {class: count} }]
  byDay: Array<{ date: Date; total: number; parts: Record<string, number> }>;
  imagesToday: number;
  objectsToday: number;
}

export function computeStats(list: DetectionRecord[]): HistoryStats {
  const classTotals: Record<string, number> = {};
  let objects = 0;
  let scoreSum = 0;
  let msSum = 0;
  for (const r of list) {
    for (const [cls, n] of Object.entries(r.counts)) {
      classTotals[cls] = (classTotals[cls] || 0) + n;
      objects += n;
    }
    scoreSum += r.avgScore;
    msSum += r.inferenceMs;
  }

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const today = startOfDay(new Date());
  const byDay = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today);
    date.setDate(today.getDate() - (6 - i));
    return { date, total: 0, parts: {} as Record<string, number> };
  });
  let imagesToday = 0;
  let objectsToday = 0;
  for (const r of list) {
    const d = startOfDay(new Date(r.createdAt));
    const idx = Math.round((d.getTime() - byDay[0].date.getTime()) / 86400000);
    const n = Object.values(r.counts).reduce((a, b) => a + b, 0);
    if (idx === 6) {
      imagesToday += 1;
      objectsToday += n;
    }
    if (idx < 0 || idx > 6) continue;
    byDay[idx].total += n;
    for (const [cls, c] of Object.entries(r.counts)) {
      byDay[idx].parts[cls] = (byDay[idx].parts[cls] || 0) + c;
    }
  }

  return {
    images: list.length,
    objects,
    avgScore: list.length ? scoreSum / list.length : 0,
    avgMs: list.length ? msSum / list.length : 0,
    byClass: Object.entries(classTotals).sort((a, b) => b[1] - a[1]),
    byDay,
    imagesToday,
    objectsToday,
  };
}
