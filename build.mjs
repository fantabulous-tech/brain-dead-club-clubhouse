import { build } from 'esbuild';
import { statSync } from 'node:fs';
const outfile = 'public/clubhouse.js';
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: ['es2022', 'safari16'], outfile, legalComments: 'inline', charset: 'utf8' });
console.log(outfile, (statSync(outfile).size / 1e6).toFixed(2) + ' MB');
