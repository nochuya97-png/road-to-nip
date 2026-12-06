import { onRequestGet as healthGet } from './functions/api/health';
import { onRequestPost as roastPost } from './functions/api/roast-eval';
import { onRequestPost as yippiePost } from './functions/api/yippie-buddy';
import { onRequestPost as quizPost } from './functions/api/generate-quiz';
import { jsonResponse } from './functions/_lib/ai';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  GEMINI_API_KEY?: string;
  ASSETS: AssetsFetcher;
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    const pathname = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();

    if (pathname === '/api/health' && method === 'GET') {
      return healthGet();
    }
    if (pathname === '/api/roast-eval' && method === 'POST') {
      return roastPost({ request, env });
    }
    if (pathname === '/api/yippie-buddy' && method === 'POST') {
      return yippiePost({ request, env });
    }
    if (pathname === '/api/generate-quiz' && method === 'POST') {
      return quizPost({ request, env });
    }
    if (pathname.startsWith('/api/')) {
      return jsonResponse({ error: 'Endpoint API tidak ditemukan atau metode tidak didukung.' }, 404);
    }

    return env.ASSETS.fetch(request);
  },
};
