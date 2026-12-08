export const EDITED_HTML_PREVIEW_URL = '/Road_to_NIP_v6_Pastel_Balanced.html?v=42';
export const DOWNLOAD_FILENAME = 'Road_to_NIP_v6_Pastel_Balanced.html';

export async function fetchVerifiedEditedHtml(
  fallbackIframe?: HTMLIFrameElement | null
): Promise<string> {
  try {
    const res = await fetch(EDITED_HTML_PREVIEW_URL, {
      credentials: 'same-origin',
      cache: 'no-store',
    });
    if (res.ok) {
      const text = await res.text();
      if (
        text.includes('Road to NIP') &&
        text.includes('VIBE_THEMES') &&
        text.trim().endsWith('</html>')
      ) {
        return text;
      }
    }
  } catch {
    // Fall through to live iframe DOM fallback
  }

  const doc = fallbackIframe?.contentDocument;
  if (doc && doc.documentElement) {
    const html = `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
    if (html.includes('Road to NIP')) {
      return html;
    }
  }

  throw new Error('Gagal mengambil isi file HTML yang lengkap.');
}

export async function downloadEditedHtml(
  fallbackIframe?: HTMLIFrameElement | null
): Promise<{ sizeKb: number }> {
  const htmlText = await fetchVerifiedEditedHtml(fallbackIframe);
  const blob = new Blob([htmlText], { type: 'text/html;charset=utf-8' });
  const blobUrl = URL.createObjectURL(blob);

  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = DOWNLOAD_FILENAME;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Keep blob URL alive long enough for browser download manager to finish writing
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);

  return { sizeKb: Math.round(blob.size / 1024) };
}

export async function copyEditedHtml(
  fallbackIframe?: HTMLIFrameElement | null
): Promise<{ sizeKb: number }> {
  const htmlText = await fetchVerifiedEditedHtml(fallbackIframe);
  await navigator.clipboard.writeText(htmlText);
  return { sizeKb: Math.round(new Blob([htmlText]).size / 1024) };
}
