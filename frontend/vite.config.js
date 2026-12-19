import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'local-face-runtime',
      apply: 'build',
      buildStart() {
        const dir = dirname(createRequire(import.meta.url).resolve('@mediapipe/tasks-vision'));
        for (const suffix of ['internal', 'nosimd_internal']) {
          for (const ext of ['js', 'wasm']) {
            const file = 'vision_wasm_' + suffix + '.' + ext;
            this.emitFile({
              type: 'asset',
              fileName: 'vision/' + file,
              source: readFileSync(join(dir, 'wasm', file)),
            });
          }
        }
      },
    },
  ],
});
