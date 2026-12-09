import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type FieldValue,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';

export type ThemeMode = 'light' | 'dark';

export interface HabitData {
  targetDate: string;
  dailyGoal: number;
  streak: number;
  lastActiveDay: string;
  todayKey: string;
  todayCount: number;
}

export interface StudySyncState {
  theme: ThemeMode;
  vibe: string;
  doneMaterials: string[];
  toHistory: Record<string, unknown>[];
  mistakeIds: number[];
  subStats: Record<string, { total: number; best: number }>;
  habitData: HabitData;
  fcMastered: string[];
  bookmarks: Record<string, unknown>;
  speedBest: number;
  activeExam: Record<string, unknown> | null;
}

const VALID_VIBES = new Set([
  'periwinkle',
  'skypink',
  'sunset',
  'matcha',
  'peach',
  'cotton',
  'berry',
  'limeberry',
  'aura',
]);

function stripUndefinedDeep<T>(val: T): T {
  if (Array.isArray(val)) {
    return val.map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) {
        out[k] = stripUndefinedDeep(v);
      }
    }
    return out as T;
  }
  return val;
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  const n = typeof val === 'number' && Number.isFinite(val) ? Math.round(val) : fallback;
  return Math.max(min, Math.min(max, n));
}

export function cleanTheme(val: unknown, fallback: ThemeMode = 'light'): ThemeMode {
  return val === 'dark' || val === 'light' ? val : fallback;
}

export function cleanVibe(val: unknown, fallback = 'periwinkle'): string {
  if (typeof val === 'string') {
    const lower = val.toLowerCase().trim();
    if (VALID_VIBES.has(lower)) return lower;
  }
  return fallback;
}

export function detectDefaultTheme(): ThemeMode {
  try {
    const raw =
      localStorage.getItem('cpns_theme_v6') ?? localStorage.getItem('cpns_theme');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed === 'dark' || parsed === 'light') return parsed;
      } catch {
        if (raw === 'dark' || raw === 'light') return raw;
      }
    }
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage access errors
  }
  return 'light';
}

export function sanitizeHabitData(raw: unknown): HabitData {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    targetDate: typeof r.targetDate === 'string' ? r.targetDate.slice(0, 32) : '',
    dailyGoal: clampInt(r.dailyGoal, 1, 500, 15),
    streak: clampInt(r.streak, 0, 5000, 0),
    lastActiveDay: typeof r.lastActiveDay === 'string' ? r.lastActiveDay.slice(0, 32) : '',
    todayKey: typeof r.todayKey === 'string' ? r.todayKey.slice(0, 32) : '',
    todayCount: clampInt(r.todayCount, 0, 5000, 0),
  };
}

export function sanitizeStudyState(raw: Partial<StudySyncState> | null | undefined): StudySyncState {
  const r = (raw || {}) as Partial<StudySyncState>;

  const doneMaterials = Array.isArray(r.doneMaterials)
    ? Array.from(
        new Set(
          r.doneMaterials
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 64))
        )
      ).slice(0, 300)
    : [];

  const fcMastered = Array.isArray(r.fcMastered)
    ? Array.from(
        new Set(
          r.fcMastered
            .filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
            .map((x) => x.trim().slice(0, 64))
        )
      ).slice(0, 500)
    : [];

  const mistakeIds = Array.isArray(r.mistakeIds)
    ? Array.from(
        new Set(
          r.mistakeIds
            .filter((x): x is number => typeof x === 'number' && Number.isFinite(x))
            .map((x) => Math.round(x))
        )
      ).slice(0, 3000)
    : [];

  const toHistory = Array.isArray(r.toHistory)
    ? r.toHistory
        .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
        .slice(0, 15)
        .map((x) => stripUndefinedDeep(x))
    : [];

  const subStats: Record<string, { total: number; best: number }> = {};
  if (r.subStats && typeof r.subStats === 'object') {
    for (const [k, v] of Object.entries(r.subStats).slice(0, 150)) {
      if (v && typeof v === 'object') {
        const entry = v as { total?: unknown; best?: unknown };
        subStats[k.slice(0, 80)] = {
          total: clampInt(entry.total, 0, 100000, 0),
          best: clampInt(entry.best, 0, 100000, 0),
        };
      }
    }
  }

  const bookmarks: Record<string, unknown> = {};
  if (r.bookmarks && typeof r.bookmarks === 'object') {
    for (const [k, v] of Object.entries(r.bookmarks).slice(0, 1000)) {
      if (v !== undefined) {
        bookmarks[k.slice(0, 32)] = stripUndefinedDeep(v);
      }
    }
  }

  let activeExam: Record<string, unknown> | null = null;
  if (r.activeExam && typeof r.activeExam === 'object') {
    const cleaned = stripUndefinedDeep(r.activeExam);
    const limited: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(cleaned).slice(0, 20)) {
      limited[k] = v;
    }
    activeExam = limited;
  }

  return {
    theme: cleanTheme(r.theme, detectDefaultTheme()),
    vibe: cleanVibe(r.vibe, 'periwinkle'),
    doneMaterials,
    toHistory,
    mistakeIds,
    subStats,
    habitData: sanitizeHabitData(r.habitData),
    fcMastered,
    bookmarks,
    speedBest: clampInt(r.speedBest, 0, 10000, 0),
    activeExam,
  };
}

function lsGet<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function lsSet(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore quota or storage restriction
  }
}

export function readLocalStudyState(): StudySyncState {
  return sanitizeStudyState({
    theme: cleanTheme(lsGet('cpns_theme_v6', null), detectDefaultTheme()),
    vibe: cleanVibe(lsGet('cpns_v6_vibe', 'periwinkle'), 'periwinkle'),
    doneMaterials: lsGet<string[] | null>('cpns_v6_done_mats', null) ?? lsGet<string[]>('cpns_v5_done_mats', []),
    toHistory: lsGet<Record<string, unknown>[] | null>('cpns_v6_to_history', null) ?? lsGet<Record<string, unknown>[]>('cpns_v5_to_history', []),
    mistakeIds: lsGet<number[]>('cpns_v6_mistakes', []),
    subStats: lsGet<Record<string, { total: number; best: number }>>('cpns_v6_sub_stats', {}),
    habitData: sanitizeHabitData(lsGet('cpns_v6_habits', {})),
    fcMastered: lsGet<string[]>('cpns_v6_fc_mastered', []),
    bookmarks: lsGet<Record<string, unknown>>('cpns_v6_bookmarks', {}),
    speedBest: lsGet<number>('cpns_v6_speed_best', 0),
    activeExam: lsGet<Record<string, unknown> | null>('cpns_v6_active_exam', null),
  });
}

export function writeLocalStudyState(state: StudySyncState): void {
  const clean = sanitizeStudyState(state);
  lsSet('cpns_theme_v6', clean.theme);
  lsSet('cpns_v6_vibe', clean.vibe);
  lsSet('cpns_v6_done_mats', clean.doneMaterials);
  lsSet('cpns_v6_to_history', clean.toHistory);
  lsSet('cpns_v6_mistakes', clean.mistakeIds);
  lsSet('cpns_v6_sub_stats', clean.subStats);
  lsSet('cpns_v6_habits', clean.habitData);
  lsSet('cpns_v6_fc_mastered', clean.fcMastered);
  lsSet('cpns_v6_bookmarks', clean.bookmarks);
  lsSet('cpns_v6_speed_best', clean.speedBest);
  if (clean.activeExam) {
    lsSet('cpns_v6_active_exam', clean.activeExam);
  } else {
    try {
      localStorage.removeItem('cpns_v6_active_exam');
    } catch {
      // Ignore
    }
  }
}

export function mergeLocalAndCloudState(
  local: StudySyncState,
  cloud: StudySyncState
): StudySyncState {
  const seenHistory = new Set<string>();
  const mergedHistory: Record<string, unknown>[] = [];
  for (const item of [...cloud.toHistory, ...local.toHistory]) {
    const key = `${String(item.mode || '')}|${String(item.date || '')}|${String(item.total || '')}|${String(item.label || '')}`;
    if (!seenHistory.has(key)) {
      seenHistory.add(key);
      mergedHistory.push(item);
    }
  }

  const mergedSubStats: Record<string, { total: number; best: number }> = {
    ...local.subStats,
  };
  for (const [k, v] of Object.entries(cloud.subStats)) {
    const prev = mergedSubStats[k];
    if (!prev || v.total >= prev.total) {
      mergedSubStats[k] = v;
    }
  }

  const habitNewer =
    cloud.habitData.lastActiveDay >= local.habitData.lastActiveDay
      ? cloud.habitData
      : local.habitData;

  return sanitizeStudyState({
    theme: cloud.theme,
    vibe: cloud.vibe,
    doneMaterials: [...cloud.doneMaterials, ...local.doneMaterials],
    fcMastered: [...cloud.fcMastered, ...local.fcMastered],
    mistakeIds:
      cloud.mistakeIds.length > 0 || cloud.toHistory.length > 0
        ? Array.from(new Set([...cloud.mistakeIds, ...local.mistakeIds]))
        : local.mistakeIds,
    toHistory: mergedHistory.slice(0, 15),
    subStats: mergedSubStats,
    habitData: {
      targetDate: cloud.habitData.targetDate || local.habitData.targetDate,
      dailyGoal: cloud.habitData.dailyGoal || local.habitData.dailyGoal,
      streak: Math.max(cloud.habitData.streak, local.habitData.streak),
      lastActiveDay: habitNewer.lastActiveDay,
      todayKey: habitNewer.todayKey,
      todayCount:
        cloud.habitData.todayKey === local.habitData.todayKey
          ? Math.max(cloud.habitData.todayCount, local.habitData.todayCount)
          : habitNewer.todayCount,
    },
    bookmarks: { ...local.bookmarks, ...cloud.bookmarks },
    speedBest: Math.max(cloud.speedBest, local.speedBest),
    activeExam: cloud.activeExam ?? local.activeExam,
  });
}

export async function fetchCloudStudyState(
  uid: string
): Promise<{ exists: boolean; state: StudySyncState | null }> {
  const path = `studyStates/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'studyStates', uid));
    if (!snap.exists()) {
      return { exists: false, state: null };
    }
    return {
      exists: true,
      state: sanitizeStudyState(snap.data() as Partial<StudySyncState>),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudStudyState(
  uid: string,
  state: StudySyncState,
  docExists: boolean
): Promise<void> {
  const clean = sanitizeStudyState(state);
  const path = `studyStates/${uid}`;
  const docRef = doc(db, 'studyStates', uid);

  const updatablePayload: Record<string, unknown | FieldValue> = {
    theme: clean.theme,
    vibe: clean.vibe,
    doneMaterials: clean.doneMaterials,
    toHistory: clean.toHistory,
    mistakeIds: clean.mistakeIds,
    subStats: clean.subStats,
    habitData: clean.habitData,
    fcMastered: clean.fcMastered,
    bookmarks: clean.bookmarks,
    speedBest: clean.speedBest,
    activeExam: clean.activeExam,
    updatedAt: serverTimestamp(),
  };

  if (docExists) {
    try {
      await updateDoc(docRef, updatablePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  } else {
    try {
      await setDoc(docRef, {
        ...updatablePayload,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  }
}
