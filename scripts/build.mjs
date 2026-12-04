import { spawnSync } from 'node:child_process';
import { copyFile, mkdtemp, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';

const stage = await mkdtemp('.build-');
try {
  const build = spawnSync(process.execPath, ['node_modules/typescript/bin/tsc', '--outDir', stage], {
    stdio: 'inherit',
    timeout: 30_000,
  });
  if (build.error) throw build.error;
  if (build.status !== 0) throw new Error('TypeScript build failed.');
  await Promise.all(['index.html', 'styles.css'].map(file => copyFile(file, join(stage, file))));
  await rm('dist', { recursive: true, force: true });
  await rename(stage, 'dist');
} finally {
  await rm(stage, { recursive: true, force: true });
}
