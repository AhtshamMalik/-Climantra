import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

function copyDirFiles(srcDir, destDir, label) {
  fs.mkdirSync(destDir, { recursive: true });
  if (!fs.existsSync(srcDir)) return 0;
  const files = fs.readdirSync(srcDir);
  let copied = 0;
  for (const file of files) {
    const src = path.join(srcDir, file);
    const dest = path.join(destDir, file);
    if (fs.statSync(src).isFile()) {
      fs.copyFileSync(src, dest);
      copied++;
    }
  }
  console.log(`Prepared ${copied} ${label} assets in ${path.relative(ROOT, destDir)}/`);
  return copied;
}

copyDirFiles(
  path.join(ROOT, 'server', 'uploads', 'original'),
  path.join(ROOT, 'client', 'public', 'uploads', 'original'),
  'original Climantra'
);
copyDirFiles(
  path.join(ROOT, 'server', 'uploads', 'optimized'),
  path.join(ROOT, 'client', 'public', 'uploads', 'optimized'),
  'optimized WebP'
);
