// The production bundle without a copy of public/. usage: node build_fast.mjs <out dir> [mode]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
process.chdir('/home/user/Seventy_Steps');
const require = createRequire('/home/user/Seventy_Steps/package.json');
const vite = await import(pathToFileURL(require.resolve('vite')).href);
const [outDir, mode = 'production'] = process.argv.slice(2).filter((x) => !x.startsWith('--'));
const { config } = await vite.loadConfigFromFile({ command: 'build', mode }, 'vite.config.ts');
const from = Date.now();
await vite.build(vite.mergeConfig(config, { configFile: false, mode, logLevel: 'warn', build: { outDir, emptyOutDir: true, copyPublicDir: false, ...(process.argv.includes('--plain') && { minify: false }) } }));
console.log('built in', ((Date.now() - from) / 1000).toFixed(1), 's');
