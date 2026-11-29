import type { AppData } from '../types';
import { BUILT_IN_PRESETS } from '../domain/presets';
import { generateNextRound } from '../domain/scheduler';

const STORAGE_KEY = 'tablo_app_data_v1';
const IDB_NAME = 'tablo_offline_db';
const IDB_STORE = 'state';
const IDB_KEY = 'app_data';

export function makeUid(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function createSeedData(): AppData {
  const now = new Date();
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString();
  const tenDaysAgo = new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000).toISOString();

  const players = [
    { id: 'pl-1', name: 'Олександр Коваль', note: 'Розігруючий', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-2', name: 'Максим Савченко', note: 'Снайпер', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-3', name: 'Дмитро Бондар', note: 'Форвард', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-4', name: 'Артем Ткаченко', note: 'Центровий', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-5', name: 'Владислав Мельник', note: 'Універсал', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-6', name: 'Ігор Литвин', note: 'Захист', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-7', name: 'Назар Шевчук', note: 'Напад', isActive: true, createdAt: tenDaysAgo },
    { id: 'pl-8', name: 'Богдан Кравчук', note: 'Воротар / Захист', isActive: true, createdAt: tenDaysAgo },
  ];

  const permanentTeams = [
    { id: 'pt-1', name: 'Сокіл', createdAt: tenDaysAgo },
    { id: 'pt-2', name: 'Дніпро', createdAt: tenDaysAgo },
    { id: 'pt-3', name: 'Леви', createdAt: tenDaysAgo },
    { id: 'pt-4', name: 'Атлант', createdAt: tenDaysAgo },
  ];

  const bballTeams = [
    {
      id: 'tt-1',
      name: 'Сокіл',
      permanentTeamId: 'pt-1',
      members: [
        { playerId: 'pl-1', playerName: 'Олександр Коваль', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-2', playerName: 'Максим Савченко', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
    {
      id: 'tt-2',
      name: 'Дніпро',
      permanentTeamId: 'pt-2',
      members: [
        { playerId: 'pl-3', playerName: 'Дмитро Бондар', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-4', playerName: 'Артем Ткаченко', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
    {
      id: 'tt-3',
      name: 'Леви',
      permanentTeamId: 'pt-3',
      members: [
        { playerId: 'pl-5', playerName: 'Владислав Мельник', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-6', playerName: 'Ігор Литвин', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
    {
      id: 'tt-4',
      name: 'Атлант',
      permanentTeamId: 'pt-4',
      members: [
        { playerId: 'pl-7', playerName: 'Назар Шевчук', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-8', playerName: 'Богдан Кравчук', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
  ];

  // Deterministic initial round for active basketball tournament
  let seed = 42;
  const rng = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  let mCounter = 1;
  const round1 = generateNextRound(bballTeams, [], () => `seed-m-${mCounter++}`, rng);
  // Fill scores for first 3 matches so live table is immediately informative, leave 3 open to play
  const sampleScores: Array<[number, number]> = [
    [21, 18],
    [16, 19],
    [22, 14],
  ];
  round1.matches.forEach((m, i) => {
    if (sampleScores[i]) {
      m.homeScore = sampleScores[i][0];
      m.awayScore = sampleScores[i][1];
    }
  });

  const activeTournament = {
    id: 'tour-active-1',
    title: 'Четвер • 28.11 • Баскетбол',
    createdAt: now.toISOString(),
    sportPresetId: 'preset-basketball',
    sportName: 'Баскетбол',
    winPoints: 2,
    drawPoints: 0,
    lossPoints: 0,
    tiebreaker: 'diff_first' as const,
    teams: bballTeams,
    rounds: [round1],
    status: 'active' as const,
  };

  const fballTeams = [
    {
      id: 'ft-1',
      name: 'Сокіл',
      permanentTeamId: 'pt-1',
      members: [
        { playerId: 'pl-1', playerName: 'Олександр Коваль', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-7', playerName: 'Назар Шевчук', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
    {
      id: 'ft-2',
      name: 'Дніпро',
      permanentTeamId: 'pt-2',
      members: [
        { playerId: 'pl-3', playerName: 'Дмитро Бондар', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-8', playerName: 'Богдан Кравчук', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
    {
      id: 'ft-3',
      name: 'Леви',
      permanentTeamId: 'pt-3',
      members: [
        { playerId: 'pl-5', playerName: 'Владислав Мельник', fromMatchNumber: 1, toMatchNumber: null },
        { playerId: 'pl-6', playerName: 'Ігор Литвин', fromMatchNumber: 1, toMatchNumber: null },
      ],
    },
  ];

  const completedFootball = {
    id: 'tour-hist-1',
    title: 'Неділя • 24.11 • Футбол',
    createdAt: threeDaysAgo,
    sportPresetId: 'preset-football',
    sportName: 'Футбол',
    winPoints: 3,
    drawPoints: 1,
    lossPoints: 0,
    tiebreaker: 'h2h_first' as const,
    teams: fballTeams,
    rounds: [
      {
        roundNumber: 1,
        matches: [
          { id: 'fm-1', matchNumber: 1, roundNumber: 1, homeTeamId: 'ft-1', awayTeamId: 'ft-2', homeScore: 3, awayScore: 2 },
          { id: 'fm-2', matchNumber: 2, roundNumber: 1, homeTeamId: 'ft-2', awayTeamId: 'ft-3', homeScore: 1, awayScore: 1 },
          { id: 'fm-3', matchNumber: 3, roundNumber: 1, homeTeamId: 'ft-3', awayTeamId: 'ft-1', homeScore: 2, awayScore: 4 },
        ],
      },
    ],
    status: 'completed' as const,
  };

  return {
    version: 1,
    presets: BUILT_IN_PRESETS,
    players,
    permanentTeams,
    tournaments: [activeTournament, completedFootball],
    activeTournamentId: activeTournament.id,
    settings: {
      theme: 'light',
      googleClientId: '',
    },
  };
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function loadLocalSync(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValidAppData(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted localStorage
  }
  const seed = createSeedData();
  saveLocalSync(seed);
  return seed;
}

export function saveLocalSync(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage quota errors
  }
}

export async function loadFromIndexedDB(): Promise<AppData | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        if (isValidAppData(req.result)) {
          resolve(req.result);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveToIndexedDB(data: AppData): Promise<void> {
  saveLocalSync(data);
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(data, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export function isValidAppData(obj: unknown): obj is AppData {
  if (!obj || typeof obj !== 'object') return false;
  const candidate = obj as Partial<AppData>;
  return (
    Array.isArray(candidate.presets) &&
    Array.isArray(candidate.players) &&
    Array.isArray(candidate.permanentTeams) &&
    Array.isArray(candidate.tournaments) &&
    typeof candidate.settings === 'object' &&
    candidate.settings !== null
  );
}
