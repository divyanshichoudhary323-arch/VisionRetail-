import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const frontendRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRoot = join(frontendRoot, 'node_modules', 'piper-wasm');
const assetRoot = join(frontendRoot, 'public', 'piper');
const runtimeRoot = join(packageRoot, 'build', 'worker', 'dist', 'piper-dist');
const runtimeAssetRoot = join(assetRoot, 'onnx');

await rm(join(frontendRoot, 'public', 'onnx'), { recursive: true, force: true });
await rm(join(frontendRoot, 'public', 'worker'), { recursive: true, force: true });
await rm(assetRoot, { recursive: true, force: true });
await mkdir(runtimeAssetRoot, { recursive: true });

for (const file of [
  'piper_phonemize.js',
  'piper_phonemize.wasm',
  'piper_phonemize.data',
]) {
  await copyFile(join(packageRoot, 'build', file), join(assetRoot, file));
}

const workerSource = await readFile(
  join(packageRoot, 'build', 'worker', 'piper_worker.js'),
  'utf8'
);
const defaultThreadSetting = 'ort.env.wasm.numThreads = navigator.hardwareConcurrency;';
if (!workerSource.includes(defaultThreadSetting)) {
  throw new Error('Piper worker thread configuration was not found');
}
// This app does not enable cross-origin isolation, required for threaded WASM.
await writeFile(
  join(assetRoot, 'piper_worker.js'),
  workerSource.replace(defaultThreadSetting, 'ort.env.wasm.numThreads = 1;')
);

for (const file of [
  'ort.min.js',
  'ort-wasm-simd.wasm',
  'ort-wasm-simd-threaded.wasm',
]) {
  await copyFile(join(runtimeRoot, file), join(runtimeAssetRoot, file));
}
