import { ThinkingLevel } from '@google/genai';
import {
  ROAST_SCHEMA,
  callGeminiStructured,
  getGeminiClient,
  jsonResponse,
  mapGeminiError,
  parseJsonBody,
  validateRoastPayload,
  type CfPagesContext,
  type RoastPayload,
} from '../_lib/ai';

export async function onRequestPost(context: CfPagesContext): Promise<Response> {
  const body = await parseJsonBody(context.request);
  const payload = validateRoastPayload(body);
  if (!payload) {
    return jsonResponse({ error: 'Data sesi tryout tidak valid atau kosong.' }, 400);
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

  const toneMap: Record<RoastPayload['roastLevel'], string> = {
    santai:
      'Gaya bahasa: Indonesia santai, kocak, nyentil halus ala bestie seperjuangan CPNS (pakai "kamu", boleh selipkan "wkwk" seperlunya), jujur tapi tetap bikin semangat dan nggak toxic.',
    julid:
      'Gaya bahasa: Indonesia mode julid/roast stand-up comedy yang lebih nampol, sarkas halus yang bikin ngakak dan langsung sadar diri ala temen deket yang blak-blakan, tapi tetap sopan, tidak menghina personal, dan diakhiri tips membangun.',
    kalem:
      'Gaya bahasa: Indonesia hangat, tenang, suportif ala mentor CPNS privat yang lembut, tetap objektif menunjukkan kebiasaan boros waktu atau terburu-buru.',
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
    const response = await callGeminiStructured(
      ai,
      systemInstruction,
      prompt,
      ROAST_SCHEMA,
      ThinkingLevel.LOW
    );
    const rawText = (response.text ?? '').trim();
    if (!rawText) {
      return jsonResponse({ error: 'AI tidak mengembalikan teks evaluasi. Coba klik Roast Ulang ya.' }, 502);
    }
    const parsed = JSON.parse(rawText);
    return jsonResponse({ ok: true, roast: parsed });
  } catch (err) {
    return mapGeminiError(err, 'Gagal membuat AI Roast Evaluasi saat ini. Coba beberapa saat lagi.');
  }
}
