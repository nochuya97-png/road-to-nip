import { ThinkingLevel } from '@google/genai';
import {
  YIPPIE_BUDDY_SCHEMA,
  callGeminiStructured,
  getGeminiClient,
  jsonResponse,
  mapGeminiError,
  parseJsonBody,
  validateYippiePayload,
  type CfPagesContext,
} from '../_lib/ai';

export async function onRequestPost(context: CfPagesContext): Promise<Response> {
  const body = await parseJsonBody(context.request);
  const payload = validateYippiePayload(body);
  if (!payload) {
    return jsonResponse({ error: 'Permintaan untuk Yippie belum lengkap atau tidak valid.' }, 400);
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
    const response = await callGeminiStructured(
      ai,
      systemInstruction,
      prompt,
      YIPPIE_BUDDY_SCHEMA,
      needsQuestion ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW
    );
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return jsonResponse({ error: 'Yippie belum menerima jawaban dari AI. Coba klik lagi ya!' }, 502);
    }
    const parsed = JSON.parse(rawText);
    return jsonResponse({ ok: true, yippie: parsed });
  } catch (err) {
    return mapGeminiError(err, 'Yippie gagal terhubung ke AI saat ini. Coba beberapa saat lagi.');
  }
}
