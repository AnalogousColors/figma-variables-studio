import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import JSZip from 'jszip';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

await esbuild.build({
  entryPoints: [path.join(__dirname, 'src', 'code.ts')],
  bundle: true,
  outfile: path.join(__dirname, 'code.js'),
  target: 'es2020',
  format: 'iife',
  minify: false,
  sourcemap: false,
});

fs.copyFileSync(path.join(__dirname, 'src', 'ui.html'), path.join(__dirname, 'ui.html'));

const zip = new JSZip();
for (const f of ['manifest.json', 'code.js', 'ui.html', 'package.json', 'README.md', 'src/code.ts', 'src/ui.html']) {
  const full = path.join(__dirname, f);
  if (fs.existsSync(full)) zip.file(f, fs.readFileSync(full));
}
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
const out = path.join(__dirname, 'dist', 'figma-variables-studio.zip');
fs.writeFileSync(out, await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE', compressionOptions: { level: 9 } }));
console.log('Built standalone plugin zip at', out);
