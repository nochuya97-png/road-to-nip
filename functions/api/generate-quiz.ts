import { ThinkingLevel } from '@google/genai';
import {
  QUIZ_GEN_SCHEMA,
  callGeminiStructured,
  clampNum,
  cleanStr,
  getGeminiClient,
  jsonResponse,
  mapGeminiError,
  parseJsonBody,
  type CfPagesContext,
} from '../_lib/ai';

export async function onRequestPost(context: CfPagesContext): Promise<Response> {
  const rawBody = await parseJsonBody(context.request);
  const b = (rawBody && typeof rawBody === 'object' ? rawBody : {}) as Record<string, unknown>;
  const catRaw = cleanStr(b.cat, 10).toUpperCase();
  const cat: 'TWK' | 'TIU' | 'TKP' = catRaw === 'TWK' || catRaw === 'TKP' ? catRaw : 'TIU';
  const topic = cleanStr(b.topic, 120);
  if (!topic) {
    return jsonResponse({ error: 'Pilih sub-topik latihan terlebih dahulu.' }, 400);
  }

  const ai = getGeminiClient(context.env);
  if (!ai) {
    return jsonResponse(
      {
        error:
          'GEMINI_API_KEY belum dipasang di Cloudflare Pages. Tambahkan di Settings > Environment variables lalu redeploy ya.',
      },
      503
    );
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
    const response = await callGeminiStructured(
      ai,
      systemInstruction,
      `Buatkan 5 soal ${cat} topik "${topic}" dalam format JSON.`,
      QUIZ_GEN_SCHEMA,
      ThinkingLevel.MEDIUM
    );
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return jsonResponse({ error: 'AI tidak mengembalikan soal. Coba klik lagi ya.' }, 502);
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
      return jsonResponse({ error: 'Format soal dari AI belum lengkap. Coba klik buat soal lagi ya.' }, 502);
    }
    return jsonResponse({ ok: true, questions: normalized });
  } catch (err) {
    return mapGeminiError(err, 'Gagal meracik 5 soal AI saat ini. Coba beberapa saat lagi.');
  }
}
