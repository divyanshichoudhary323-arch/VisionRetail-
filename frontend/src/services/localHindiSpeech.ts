const piperAssets = `${import.meta.env.BASE_URL}piper/`;
const modelRoot =
  'https://huggingface.co/rhasspy/piper-voices/resolve/0e65c26a78e9a841beb05f417d0240aca74d38cb/hi/hi_IN/rohan/medium';
const modelUrl = `${modelRoot}/hi_IN-rohan-medium.onnx`;
const modelConfigUrl = `${modelUrl}.json`;
const runtimeUrl = `${piperAssets}onnx/`;
const audioUrls = new Map<string, string>();
const pendingAudio = new Map<string, Promise<string>>();
const MAX_CACHED_AUDIO = 3;
let generationQueue: Promise<void> = Promise.resolve();

export function getPreparedHindiAudio(text: string): string | undefined {
  return audioUrls.get(text);
}

export function prepareHindiAudio(text: string): Promise<string> {
  const cachedUrl = audioUrls.get(text);
  if (cachedUrl) return Promise.resolve(cachedUrl);

  const pending = pendingAudio.get(text);
  if (pending) return pending;

  const generate = async () => {
    const { piperGenerate } = await import('piper-wasm');
    const result = await piperGenerate(
      `${piperAssets}piper_phonemize.js`,
      `${piperAssets}piper_phonemize.wasm`,
      `${piperAssets}piper_phonemize.data`,
      `${piperAssets}piper_worker.js`,
      modelUrl,
      modelConfigUrl,
      0,
      text,
      () => undefined,
      null,
      false,
      runtimeUrl
    );

    if (audioUrls.size >= MAX_CACHED_AUDIO) {
      const oldestText = audioUrls.keys().next().value;
      if (oldestText !== undefined) {
        const oldestUrl = audioUrls.get(oldestText);
        if (oldestUrl) URL.revokeObjectURL(oldestUrl);
        audioUrls.delete(oldestText);
      }
    }

    audioUrls.set(text, result.file);
    return result.file;
  };

  const preparation = generationQueue.then(generate, generate);
  generationQueue = preparation.then(
    () => undefined,
    () => undefined
  );
  pendingAudio.set(text, preparation);
  void preparation.then(
    () => pendingAudio.delete(text),
    () => pendingAudio.delete(text)
  );
  return preparation;
}
