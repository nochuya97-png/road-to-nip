import { jsonResponse } from '../_lib/ai';

export function onRequestGet(): Response {
  return jsonResponse({ ok: true, platform: 'cloudflare-pages' });
}
