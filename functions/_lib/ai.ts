import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

export interface CfPagesContext {
  request: Request;
  env: {
    GEMINI_API_KEY?: string;
  };
}

export interface TelemetryItem {
  no: number;
  cat: 'TWK' | 'TIU' | 'TKP';
  sub: string;
  sec: number;
  earned: number;
  isBest: boolean;
  changes: number;
  flippedRightToWrong: boolean;
  unanswered: boolean;
  tkpFastSharp: boolean;
}

export interface RoastPayload {
  label: string;
  roastLevel: 'santai' | 'julid' | 'kalem';
  scores: {
    total: number;
    maxTotal: number;
    twk: number;
    tiu: number;
    tkp: number;
    passed: boolean | null;
  };
  avgSec: {
    TWK: number;
    TIU: number;
    TKP: number;
  };
  counts: {
    totalQ: number;
    answered: number;
    unanswered: number;
    timeDrainCount: number;
    ngasalCount: number;
    overthinkCount: number;
    tkpFastSharpCount: number;
    tkpSamePatternStreak: number;
  };
  timeDrains: TelemetryItem[];
  ngasalItems: TelemetryItem[];
  overthinkItems: TelemetryItem[];
  tkpFastItems: TelemetryItem[];
}

export interface WeakSubStat {
  sub: string;
  acc: number;
  total: number;
}

export interface SampleMistake {
  cat: 'TWK' | 'TIU' | 'TKP';
  sub: string;
  question: string;
  correctOpt: string;
}

export interface YippieBuddyPayload {
  mode: 'pep_talk' | 'weakness_tricks' | 'clone_quiz' | 'chat';
  userMessage: string;
  focusSubtopic: string;
  sampleMistakes: SampleMistake[];
  progress: {
    doneMatCount: number;
    totalMatCount: number;
    mistakeCount: number;
    streak: number;
    todayCount: number;
    dailyGoal: number;
    latestTO: {
      label: string;
      total: number;
      twk: number;
      tiu: number;
      tkp: number;
      passed: boolean | null;
    } | null;
    weakSubtopics: WeakSubStat[];
    recentBehavior: {
      timeDrainCount: number;
      ngasalCount: number;
      overthinkCount: number;
      tkpFastSharpCount: number;
    } | null;
  };
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

export function clampNum(v: unknown, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : 0;
  return Math.max(min, Math.min(max, n));
}

export function cleanStr(v: unknown, maxLen: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

export function getGeminiClient(env: { GEMINI_API_KEY?: string }): GoogleGenAI | null {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeItems(raw: unknown, maxItems: number): TelemetryItem[] {
  if (!Array.isArray(raw)) return [];
  const validCats = new Set(['TWK', 'TIU', 'TKP']);
  const out: TelemetryItem[] = [];
  for (const item of raw.slice(0, maxItems)) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const catRaw = cleanStr(obj.cat, 5).toUpperCase();
    const cat = (validCats.has(catRaw) ? catRaw : 'TIU') as 'TWK' | 'TIU' | 'TKP';
    out.push({
      no: Math.round(clampNum(obj.no, 1, 200)),
      cat,
      sub: cleanStr(obj.sub, 80) || cat,
      sec: Math.round(clampNum(obj.sec, 0, 7200) * 10) / 10,
      earned: Math.round(clampNum(obj.earned, 0, 5)),
      isBest: Boolean(obj.isBest),
      changes: Math.round(clampNum(obj.changes, 0, 50)),
      flippedRightToWrong: Boolean(obj.flippedRightToWrong),
      unanswered: Boolean(obj.unanswered),
      tkpFastSharp: Boolean(obj.tkpFastSharp),
    });
  }
  return out;
}

export function validateRoastPayload(body: unknown): RoastPayload | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const scoresRaw = (b.scores && typeof b.scores === 'object' ? b.scores : {}) as Record<string, unknown>;
  const avgRaw = (b.avgSec && typeof b.avgSec === 'object' ? b.avgSec : {}) as Record<string, unknown>;
  const countsRaw = (b.counts && typeof b.counts === 'object' ? b.counts : {}) as Record<string, unknown>;

  const levelRaw = cleanStr(b.roastLevel, 16).toLowerCase();
  const roastLevel: 'santai' | 'julid' | 'kalem' =
    levelRaw === 'julid' || levelRaw === 'kalem' ? levelRaw : 'santai';

  const totalQ = Math.round(clampNum(countsRaw.totalQ, 0, 200));
  if (totalQ <= 0) return null;

  return {
    label: cleanStr(b.label, 120) || 'Sesi Latihan SKD CPNS',
    roastLevel,
    scores: {
      total: Math.round(clampNum(scoresRaw.total, 0, 600)),
      maxTotal: Math.round(clampNum(scoresRaw.maxTotal, 1, 600)),
      twk: Math.round(clampNum(scoresRaw.twk, 0, 200)),
      tiu: Math.round(clampNum(scoresRaw.tiu, 0, 250)),
      tkp: Math.round(clampNum(scoresRaw.tkp, 0, 300)),
      passed: typeof scoresRaw.passed === 'boolean' ? scoresRaw.passed : null,
    },
    avgSec: {
      TWK: Math.round(clampNum(avgRaw.TWK, 0, 3600)),
      TIU: Math.round(clampNum(avgRaw.TIU, 0, 3600)),
      TKP: Math.round(clampNum(avgRaw.TKP, 0, 3600)),
    },
    counts: {
      totalQ,
      answered: Math.round(clampNum(countsRaw.answered, 0, 200)),
      unanswered: Math.round(clampNum(countsRaw.unanswered, 0, 200)),
      timeDrainCount: Math.round(clampNum(countsRaw.timeDrainCount, 0, 200)),
      ngasalCount: Math.round(clampNum(countsRaw.ngasalCount, 0, 200)),
      overthinkCount: Math.round(clampNum(countsRaw.overthinkCount, 0, 200)),
      tkpFastSharpCount: Math.round(clampNum(countsRaw.tkpFastSharpCount, 0, 200)),
      tkpSamePatternStreak: Math.round(clampNum(countsRaw.tkpSamePatternStreak, 0, 100)),
    },
    timeDrains: sanitizeItems(b.timeDrains, 8),
    ngasalItems: sanitizeItems(b.ngasalItems, 8),
    overthinkItems: sanitizeItems(b.overthinkItems, 6),
    tkpFastItems: sanitizeItems(b.tkpFastItems, 6),
  };
}

export function validateYippiePayload(body: unknown): YippieBuddyPayload | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const modeRaw = cleanStr(b.mode, 24).toLowerCase();
  const mode: YippieBuddyPayload['mode'] =
    modeRaw === 'pep_talk' || modeRaw === 'weakness_tricks' || modeRaw === 'clone_quiz'
      ? modeRaw
      : 'chat';

  const userMessage = cleanStr(b.userMessage, 400);
  const focusSubtopic = cleanStr(b.focusSubtopic, 100);
  if (mode === 'chat' && !userMessage) return null;

  const validCats = new Set(['TWK', 'TIU', 'TKP']);
  const sampleMistakes: SampleMistake[] = [];
  if (Array.isArray(b.sampleMistakes)) {
    for (const m of b.sampleMistakes.slice(0, 3)) {
      if (!m || typeof m !== 'object') continue;
      const obj = m as Record<string, unknown>;
      const cRaw = cleanStr(obj.cat, 5).toUpperCase();
      sampleMistakes.push({
        cat: (validCats.has(cRaw) ? cRaw : 'TIU') as 'TWK' | 'TIU' | 'TKP',
        sub: cleanStr(obj.sub, 80) || 'Umum',
        question: cleanStr(obj.question, 320),
        correctOpt: cleanStr(obj.correctOpt, 180),
      });
    }
  }

  const pRaw = (b.progress && typeof b.progress === 'object' ? b.progress : {}) as Record<string, unknown>;
  const toRaw =
    pRaw.latestTO && typeof pRaw.latestTO === 'object'
      ? (pRaw.latestTO as Record<string, unknown>)
      : null;
  const behRaw =
    pRaw.recentBehavior && typeof pRaw.recentBehavior === 'object'
      ? (pRaw.recentBehavior as Record<string, unknown>)
      : null;

  const weakSubtopics: WeakSubStat[] = [];
  if (Array.isArray(pRaw.weakSubtopics)) {
    for (const w of pRaw.weakSubtopics.slice(0, 5)) {
      if (!w || typeof w !== 'object') continue;
      const wObj = w as Record<string, unknown>;
      const sub = cleanStr(wObj.sub, 80);
      if (!sub) continue;
      weakSubtopics.push({
        sub,
        acc: Math.round(clampNum(wObj.acc, 0, 100)),
        total: Math.round(clampNum(wObj.total, 0, 2000)),
      });
    }
  }

  return {
    mode,
    userMessage,
    focusSubtopic,
    sampleMistakes,
    progress: {
      doneMatCount: Math.round(clampNum(pRaw.doneMatCount, 0, 500)),
      totalMatCount: Math.round(clampNum(pRaw.totalMatCount, 1, 500)),
      mistakeCount: Math.round(clampNum(pRaw.mistakeCount, 0, 3000)),
      streak: Math.round(clampNum(pRaw.streak, 0, 3650)),
      todayCount: Math.round(clampNum(pRaw.todayCount, 0, 1000)),
      dailyGoal: Math.round(clampNum(pRaw.dailyGoal, 1, 500)),
      latestTO: toRaw
        ? {
            label: cleanStr(toRaw.label, 100) || 'Try Out SKD',
            total: Math.round(clampNum(toRaw.total, 0, 600)),
            twk: Math.round(clampNum(toRaw.twk, 0, 200)),
            tiu: Math.round(clampNum(toRaw.tiu, 0, 250)),
            tkp: Math.round(clampNum(toRaw.tkp, 0, 300)),
            passed: typeof toRaw.passed === 'boolean' ? toRaw.passed : null,
          }
        : null,
      weakSubtopics,
      recentBehavior: behRaw
        ? {
            timeDrainCount: Math.round(clampNum(behRaw.timeDrainCount, 0, 200)),
            ngasalCount: Math.round(clampNum(behRaw.ngasalCount, 0, 200)),
            overthinkCount: Math.round(clampNum(behRaw.overthinkCount, 0, 200)),
            tkpFastSharpCount: Math.round(clampNum(behRaw.tkpFastSharpCount, 0, 200)),
          }
        : null,
    },
  };
}

export const ROAST_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    personaBadge: {
      type: Type.STRING,
      description: 'Julukan kocak & akurat 2-5 kata untuk gaya pengerjaan peserta (contoh: "Raja Overthinking TIU" atau "Sniper TKP Insting ASN").',
    },
    headlineRoast: {
      type: Type.STRING,
      description: '1-2 kalimat pembuka roast yang lucu, tajam, dan langsung nyentil hasil sesi ini.',
    },
    timeDrainRoast: {
      type: Type.STRING,
      description: 'Roast & evaluasi 2-3 kalimat khusus soal-soal yang bikin habis waktu (sebutkan nomor soal, subtopik, dan detiknya dari data). Jika tidak ada yang kelamaan, puji manajemen waktunya dengan gaya kocak.',
    },
    ngasalRoast: {
      type: Type.STRING,
      description: 'Roast & evaluasi 2-3 kalimat khusus soal yang terindikasi ngasal, ganti benar jadi salah, atau dikosongin. Jika bersih tidak ada ngasal, beri apresiasi lucu.',
    },
    tkpVerdict: {
      type: Type.STRING,
      description: 'Komentar khusus 1-2 kalimat untuk pola TKP: WAJIB tegaskan bahwa TKP cepat dengan skor 4-5 BUKAN ngasal melainkan insting ASN yang tajam; hanya sentil TKP kalau cepat tapi skor 1-2 atau klik pola huruf sama beruntun.',
    },
    actionTips: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'Tepat 3 langkah perbaikan konkret, singkat, dan langsung bisa dipraktikkan di tryout berikutnya.',
    },
  },
  required: [
    'personaBadge',
    'headlineRoast',
    'timeDrainRoast',
    'ngasalRoast',
    'tkpVerdict',
    'actionTips',
  ],
};

export const YIPPIE_BUDDY_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    mood: {
      type: Type.STRING,
      description: 'Pilih tepat satu ekspresi Yippie: happy, wow, encourage, atau idle.',
    },
    greetingBadge: {
      type: Type.STRING,
      description: 'Label singkat 2-6 kata untuk header Yippie (misal: "Peluk Semangat dari Yippie" atau "Misi Kejar TIU +15 Poin").',
    },
    buddyMessage: {
      type: Type.STRING,
      description: 'Sapaan & obrolan hangat 2-4 kalimat sebagai Yippie si teman belajar AI. Beri semangat tulus bila skor rendah/down, rayakan bila lulus PG, atau jawab pertanyaan user secara jelas.',
    },
    weakFocus: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING, description: 'Nama sub-topik atau area yang perlu dibenahi.' },
          trapNote: { type: Type.STRING, description: 'Kenapa peserta sering kepeleset di topik ini (1 kalimat padat).' },
          quickTrick: { type: Type.STRING, description: 'Trik cepat atau patokan anti-salah lagi (1-2 kalimat praktis).' },
        },
        required: ['topic', 'trapNote', 'quickTrick'],
      },
      description: 'Daftar 1 sampai 3 fokus kelemahan beserta jebakan dan trik cepatnya (boleh kosong jika sekadar ngobrol ringan).',
    },
    practiceQuestion: {
      type: Type.OBJECT,
      properties: {
        hasQuestion: { type: Type.BOOLEAN, description: 'true jika menyertakan soal latihan sejenis baru, false jika tidak.' },
        cat: { type: Type.STRING, description: 'TWK, TIU, atau TKP' },
        sub: { type: Type.STRING, description: 'Subtopik soal sesuai kisi-kisi SKD CPNS 2026' },
        question: { type: Type.STRING, description: 'Teks soal latihan baru bergaya HOTS SKD 2026 (kosong jika hasQuestion false).' },
        opts: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'Tepat 5 pilihan jawaban (A sampai E) tanpa awalan huruf "A." (array kosong jika hasQuestion false).',
        },
        ansIndex: { type: Type.INTEGER, description: 'Indeks 0..4 untuk jawaban benar (TWK/TIU) atau opsi skor 5 (TKP).' },
        tkpScores: {
          type: Type.ARRAY,
          items: { type: Type.INTEGER },
          description: 'Untuk TKP, array 5 skor unik (1..5) sesuai urutan opts. Untuk TWK/TIU isi [0,0,0,0,0].',
        },
        quickTrick: { type: Type.STRING, description: 'Trik 10-30 detik agar langsung ketemu jawaban & tidak terjebak di soal tipe ini.' },
        explanation: { type: Type.STRING, description: 'Pembahasan ringkas langkah demi langkah langsung ke inti tanpa mencantumkan sumber.' },
      },
      required: ['hasQuestion', 'cat', 'sub', 'question', 'opts', 'ansIndex', 'tkpScores', 'quickTrick', 'explanation'],
    },
  },
  required: ['mood', 'greetingBadge', 'buddyMessage', 'weakFocus', 'practiceQuestion'],
};

export const QUIZ_GEN_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          q: { type: Type.STRING, description: 'Teks soal SKD 2026 lengkap berbahasa Indonesia.' },
          opts: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Tepat 5 pilihan jawaban tanpa awalan huruf A./B.',
          },
          ans: { type: Type.INTEGER, description: 'Indeks 0..4 untuk jawaban benar TWK/TIU, atau indeks opsi skor 5 untuk TKP.' },
          scores: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description: 'Untuk TKP: permutasi 5 skor unik 1..5 sesuai opts. Untuk TWK/TIU: [0,0,0,0,0].',
          },
          exp: { type: Type.STRING, description: 'Pembahasan singkat, jelas, langsung ke inti tanpa menyebut sumber.' },
        },
        required: ['q', 'opts', 'ans', 'scores', 'exp'],
      },
    },
  },
  required: ['questions'],
};

export async function callGeminiStructured(
  ai: GoogleGenAI,
  systemInstruction: string,
  prompt: string,
  responseSchema: unknown,
  thinkingLevel: ThinkingLevel
) {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema,
          thinkingConfig: { thinkingLevel },
        },
      });
    } catch (err) {
      lastErr = err;
      const msg = err instanceof Error ? err.message : String(err);
      const retryable = /429|503|500|RESOURCE_EXHAUSTED|UNAVAILABLE/i.test(msg);
      if (!retryable || attempt === 1) break;
      await new Promise((r) => setTimeout(r, 900 * (attempt + 1)));
    }
  }
  throw lastErr;
}

export function mapGeminiError(err: unknown, fallbackMessage: string): Response {
  const msg = err instanceof Error ? err.message : fallbackMessage;
  const status = /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)
    ? 403
    : /429|RESOURCE_EXHAUSTED/i.test(msg)
      ? 429
      : 502;
  return jsonResponse(
    {
      error:
        status === 403
          ? 'API key Gemini ditolak atau belum valid. Silakan cek GEMINI_API_KEY di pengaturan Environment Variables.'
          : status === 429
            ? 'Kuota permintaan AI sedang penuh sesaat. Tunggu beberapa detik lalu coba lagi ya!'
            : fallbackMessage,
    },
    status
  );
}
