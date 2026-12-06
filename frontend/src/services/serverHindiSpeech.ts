const API_BASE_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV ? 'http://localhost:8000' : window.location.origin);

const audioCache = new Map<string, string>();
const MAX_CACHED = 5;

export async function fetchServerHindiAudio(text: string): Promise<string> {
  const cached = audioCache.get(text);
  if (cached) return cached;

  const res = await fetch(`${API_BASE_URL}/api/v1/voice/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language: 'hi-IN' }),
  });
  if (!res.ok) throw new Error(`Hindi speech service failed with status ${res.status}`);

  const blob = await res.blob();
  if (!blob.type.startsWith('audio')) throw new Error('Unexpected response from Hindi speech service');

  if (audioCache.size >= MAX_CACHED) {
    const oldest = audioCache.keys().next().value;
    if (oldest !== undefined) {
      const oldUrl = audioCache.get(oldest);
      if (oldUrl) URL.revokeObjectURL(oldUrl);
      audioCache.delete(oldest);
    }
  }
  const url = URL.createObjectURL(blob);
  audioCache.set(text, url);
  return url;
}