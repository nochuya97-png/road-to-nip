import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '100kb' }));

interface TelemetryItem {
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

interface RoastPayload {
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

function clampNum(v: unknown, min: number, max: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : 0;
  return Math.max(min, Math.min(max, n));
}

function cleanStr(v: unknown, maxLen: number): string {
  if (typeof v !== 'string') return '';
  return v.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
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

function validatePayload(body: unknown): RoastPayload | null {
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

let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

const ROAST_SCHEMA = {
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

async function generateRoastWithRetry(ai: GoogleGenAI, systemInstruction: string, prompt: string) {
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: ROAST_SCHEMA,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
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

app.post('/api/roast-eval', async (req: Request, res: Response) => {
  const payload = validatePayload(req.body);
  if (!payload) {
    res.status(400).json({ error: 'Data sesi tryout tidak valid atau kosong.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY belum aktif di server. Pastikan kunci API sudah terpasang di Settings > Secrets.',
    });
    return;
  }

  const toneMap: Record<RoastPayload['roastLevel'], string> = {
    santai: 'Gaya bahasa: Indonesia santai, kocak, nyentil halus ala bestie seperjuangan CPNS (pakai "kamu", boleh selipkan "wkwk" seperlunya), jujur tapi tetap bikin semangat dan nggak toxic.',
    julid: 'Gaya bahasa: Indonesia mode julid/roast stand-up comedy yang lebih nampol, sarkas halus yang bikin ngakak dan langsung sadar diri ala temen deket yang blak-blakan, tapi tetap sopan, tidak menghina personal, dan diakhiri tips membangun.',
    kalem: 'Gaya bahasa: Indonesia hangat, tenang, suportif ala mentor CPNS privat yang lembut, tetap objektif menunjukkan kebiasaan boros waktu atau terburu-buru.',
  };

  const systemInstruction = [
    'Kamu adalah AI Evaluator & Roaster spesialis persiapan SKD CPNS 2026 (TWK, TIU, TKP sesuai KepmenPANRB 674/2026).',
    toneMap[payload.roastLevel],
    'ATURAN WAJIB:',
    '1. Gunakan HANYA data angka, nomor soal, kategori, subtopik, dan detik yang diberikan di prompt — jangan pernah mengarang nomor soal atau statistik yang tidak ada di data.',
    '2. ATURAN KHUSUS TKP (SANGAT PENTING): Jika peserta menjawab soal TKP dengan cepat dan mendapat skor 4 atau 5, ITU BUKAN NGASAL melainkan insting ASN yang tajam — WAJIB dipuji/diakui, JANGAN pernah dituduh ngasal! Soal TKP hanya dianggap ngasal kalau dijawab super cepat (<5 detik) DAN skornya rendah (1 atau 2), atau klik pola huruf sama beruntun dengan skor rendah.',
    '3. Soroti secara konkret: (a) soal yang bikin habis waktu/macet lama, (b) soal yang ketauan ngasal/terburu-buru salah atau ganti jawaban dari benar jadi salah (overthinking) atau dibiarkan kosong padahal SKD tidak ada sistem minus, (c) evaluasi jujur yang langsung berguna buat tryout berikutnya.',
    '4. Tulis ringkas, enak dibaca, langsung ke poin, tanpa markdown rumit (plain text bersih dalam JSON).',
  ].join('\n');

  const prompt = `Analisis & buat Roast Evaluasi dari data perilaku pengerjaan ujian berikut (JSON):\n${JSON.stringify(payload)}`;

  try {
    const response = await generateRoastWithRetry(ai, systemInstruction, prompt);
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI tidak mengembalikan teks evaluasi. Coba klik Roast Ulang ya.' });
      return;
    }
    const parsed = JSON.parse(rawText);
    res.json({ ok: true, roast: parsed });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi AI.';
    const status = /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)
      ? 403
      : /429|RESOURCE_EXHAUSTED/i.test(msg)
        ? 429
        : 502;
    res.status(status).json({
      error:
        status === 403
          ? 'API key Gemini ditolak atau belum valid. Silakan cek kembali di Settings > Secrets.'
          : status === 429
            ? 'Kuota permintaan AI sedang penuh sesaat. Tunggu beberapa detik lalu coba klik lagi ya!'
            : 'Gagal membuat AI Roast Evaluasi saat ini. Coba beberapa saat lagi.',
    });
  }
});

interface WeakSubStat {
  sub: string;
  acc: number;
  total: number;
}

interface SampleMistake {
  cat: 'TWK' | 'TIU' | 'TKP';
  sub: string;
  question: string;
  correctOpt: string;
}

interface YippieBuddyPayload {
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

function validateYippiePayload(body: unknown): YippieBuddyPayload | null {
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

const YIPPIE_BUDDY_SCHEMA = {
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

async function generateYippieWithRetry(
  ai: GoogleGenAI,
  systemInstruction: string,
  prompt: string,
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
          responseSchema: YIPPIE_BUDDY_SCHEMA,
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

app.post('/api/yippie-buddy', async (req: Request, res: Response) => {
  const payload = validateYippiePayload(req.body);
  if (!payload) {
    res.status(400).json({ error: 'Permintaan untuk Yippie belum lengkap atau tidak valid.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY belum aktif di server. Pastikan kunci API sudah terpasang di Settings > Secrets.',
    });
    return;
  }

  const needsQuestion =
    payload.mode === 'clone_quiz' ||
    /\b(buat|buatin|bikin|bikinin|generate|contoh|kasih|minta)\b.*\b(soal|latihan|kuis|quiz|mirip|sejenis)\b/i.test(
      payload.userMessage
    );

  const systemInstruction = [
    'Kamu adalah Yippie, maskot burung hantu kecil bertoga wisuda yang jadi teman belajar AI (Study Buddy) di aplikasi CPNS SKD 2026.',
    'KEPRIBADIAN YIPPIE:',
    '- Ramah, hangat, suportif, ceria, pakai bahasa Indonesia santai ("aku" sebagai Yippie, "kamu" untuk user), tidak menggurui, dan terasa seperti sahabat belajar sungguhan.',
    '- Bila skor TO terakhir rendah atau belum lulus Passing Grade (TWK < 65, TIU < 80, TKP < 166) atau user sedang capek/down, WAJIB hibur dan validasi dulu perasaannya (mood: "encourage"), tunjukkan bahwa tryout adalah radar aman sebelum tes CAT asli, lalu beri 1 langkah kecil yang realistis.',
    '- Bila user lulus PG atau progresnya bagus, rayakan dengan antusias (mood: "happy" atau "wow").',
    'ATURAN MATERI & SOAL SKD 2026 (KepmenPANRB 674/2026):',
    '- Kisi-kisi resmi 2026: TWK (Nasionalisme, Integritas, Bela Negara, Pilar Negara, Bahasa Indonesia); TIU Verbal (Silogisme, Penalaran Analitis, Penalaran Induktif — BUKAN Analogi Verbal lama!); TIU Numerik (Berhitung, Deret, Perbandingan Kuantitatif, Soal Cerita/Optimasi/Tabel, Kecukupan Data); TIU Figural (Analogi, Serial, Penalaran Matriks 3x3 — BUKAN Ketidaksamaan lama!); TKP (Pelayanan Publik, Jejaring Kerja, Sosial Budaya, TIK, Profesionalisme, Anti Radikalisme).',
    '- Gunakan HANYA data progres/skor yang ada di payload — jangan mengarang riwayat yang tidak ada.',
    '- Pada weakFocus, berikan 1-3 titik lemah paling relevan dengan jebakan khas dan trik cepat nyata.',
    needsQuestion
      ? '- WAJIB set practiceQuestion.hasQuestion = true! Buat 1 soal latihan BARU yang 100% setipe/sepola dengan topik fokus atau contoh soal salah (jangan copy mentah-mentah soal contoh, ganti konteks/angkanya!). Pastikan perhitungan matematika/logikanya dihitung teliti dan 100% benar, sediakan tepat 5 opsi (tanpa prefix A./B.), ansIndex akurat (0-4), quickTrick praktis, dan pembahasan langsung ke inti tanpa menyebut sumber mana pun.'
      : '- Set practiceQuestion.hasQuestion = false, cat "TIU", sub "", question "", opts [], ansIndex 0, tkpScores [0,0,0,0,0], quickTrick "", explanation "".',
    '- Khusus TKP: ingat bahwa menjawab TKP dengan cepat dengan skor 4-5 adalah insting ASN tajam, bukan ngasal.',
    '- Tulis semua output sebagai plain text bersih dalam JSON tanpa sintaks markdown rumit.',
  ].join('\n');

  const prompt = `Mode: ${payload.mode}\nPesan user: ${payload.userMessage || '(tidak ada pesan bebas)'}\nFokus topik diminta: ${payload.focusSubtopic || '(otomatis pilih dari topik terlemah user)'}\nData progres & contoh soal user:\n${JSON.stringify(payload)}`;

  try {
    const response = await generateYippieWithRetry(
      ai,
      systemInstruction,
      prompt,
      needsQuestion ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW
    );
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'Yippie belum menerima jawaban dari AI. Coba klik lagi ya!' });
      return;
    }
    const parsed = JSON.parse(rawText);
    res.json({ ok: true, yippie: parsed });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan saat menghubungi Yippie AI.';
    const status = /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)
      ? 403
      : /429|RESOURCE_EXHAUSTED/i.test(msg)
        ? 429
        : 502;
    res.status(status).json({
      error:
        status === 403
          ? 'API key Gemini ditolak atau belum valid. Silakan cek kembali di Settings > Secrets.'
          : status === 429
            ? 'Kuota permintaan AI sedang penuh sesaat. Tunggu beberapa detik lalu panggil Yippie lagi ya!'
            : 'Yippie gagal terhubung ke AI saat ini. Coba beberapa saat lagi.',
    });
  }
});

const QUIZ_GEN_SCHEMA = {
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

app.post('/api/generate-quiz', async (req: Request, res: Response) => {
  const b = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
  const catRaw = cleanStr(b.cat, 10).toUpperCase();
  const cat: 'TWK' | 'TIU' | 'TKP' =
    catRaw === 'TWK' || catRaw === 'TKP' ? catRaw : 'TIU';
  const topic = cleanStr(b.topic, 120);
  if (!topic) {
    res.status(400).json({ error: 'Pilih sub-topik latihan terlebih dahulu.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY belum aktif di server. Pastikan kunci API sudah terpasang di Settings > Secrets.',
    });
    return;
  }

  const systemInstruction = [
    'Kamu adalah pembuat soal profesional SKD CPNS 2026 sesuai kisi-kisi resmi KepmenPANRB Nomor 674 Tahun 2026.',
    `Buat tepat 5 soal baru kategori ${cat} dengan sub-topik "${topic}".`,
    'Aturan wajib:',
    '1. Gunakan gaya soal HOTS penalaran BKN terbaru — jangan gunakan Analogi Verbal atau Figural Ketidaksamaan yang sudah dihapus di kisi-kisi 2026.',
    '2. Semua perhitungan matematika, silogisme, dan pasal UUD/EYD V harus 100% akurat dan terverifikasi.',
    '3. Tiap soal punya tepat 5 pilihan jawaban tanpa awalan "A."/"B.".',
    cat === 'TKP'
      ? '4. Karena kategori TKP, semua 5 opsi bernuansa positif/situasional kerja dengan skor unik 1 sampai 5 yang diacak posisinya (jangan selalu skor 5 di indeks 0).'
      : '4. Pastikan hanya ada 1 jawaban paling tepat pada indeks `ans` (0..4) dan `scores` diisi [0,0,0,0,0].',
    '5. Tulis pembahasan langsung ke inti langkah penyelesaian tanpa mencantumkan sumber atau nama bimbel apa pun.',
  ].join('\n');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: `Buatkan 5 soal ${cat} topik "${topic}" dalam format JSON.`,
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
        responseSchema: QUIZ_GEN_SCHEMA,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
      },
    });
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      res.status(502).json({ error: 'AI tidak mengembalikan soal. Coba klik lagi ya.' });
      return;
    }
    const parsed = JSON.parse(rawText) as { questions?: Array<Record<string, unknown>> };
    const list = Array.isArray(parsed.questions) ? parsed.questions.slice(0, 5) : [];
    const normalized = list
      .filter((it) => typeof it.q === 'string' && Array.isArray(it.opts) && it.opts.length === 5)
      .map((it, idx) => {
        const opts = (it.opts as unknown[]).map((o) => cleanStr(o, 260) || '-');
        const ans = Math.max(0, Math.min(4, Math.round(clampNum(it.ans, 0, 4))));
        let scores = [0, 0, 0, 0, 0];
        if (cat === 'TKP' && Array.isArray(it.scores) && it.scores.length === 5) {
          scores = it.scores.map((s) => Math.max(1, Math.min(5, Math.round(clampNum(s, 1, 5)))));
        }
        return {
          id: 80000 + (Date.now() % 100000) + idx,
          cat,
          sub: topic,
          q: String(it.q).trim().slice(0, 1200),
          opts,
          ans,
          ...(cat === 'TKP' ? { scores } : {}),
          exp: String(it.exp || '').trim().slice(0, 1400),
        };
      });

    if (normalized.length < 3) {
      res.status(502).json({ error: 'Format soal dari AI belum lengkap. Coba klik buat soal lagi ya.' });
      return;
    }
    res.json({ ok: true, questions: normalized });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Gagal membuat soal AI.';
    const status = /403|PERMISSION_DENIED|API_KEY_INVALID/i.test(msg)
      ? 403
      : /429|RESOURCE_EXHAUSTED/i.test(msg)
        ? 429
        : 502;
    res.status(status).json({
      error:
        status === 403
          ? 'API key Gemini ditolak atau belum valid. Silakan cek kembali di Settings > Secrets.'
          : status === 429
            ? 'Kuota permintaan AI sedang penuh sesaat. Tunggu beberapa detik lalu coba lagi ya!'
            : 'Gagal meracik 5 soal AI saat ini. Coba beberapa saat lagi.',
    });
  }
});

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
