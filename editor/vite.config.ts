// vite.config.ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tsconfigPaths from 'vite-tsconfig-paths';
import eslint from 'vite-plugin-eslint';

export default defineConfig({
    plugins: [react(), tsconfigPaths(), eslint({overrideConfigFile: './eslint.config.cjs'})],
    optimizeDeps: {
        esbuildOptions: {
            loader: {
                '.ts': 'ts',
                '.tsx': 'tsx',
            },
        },
    }

});