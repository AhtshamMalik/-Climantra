import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const srcDir = path.join(ROOT, 'server', 'uploads', 'original');
const optDir = path.join(ROOT, 'server', 'uploads', 'optimized');
const manifestPath = path.join(ROOT, 'client', 'src', 'utils', 'imageManifest.json');

fs.mkdirSync(optDir, { recursive: true });
fs.mkdirSync(path.dirname(manifestPath), { recursive: true });

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

// Custom sizing rules by filename pattern for optimal compression vs sharpness
function getSizingRule(filename) {
  const lower = filename.toLowerCase();
  if (lower === 'group-5784@2x.png' || lower === 'group-5784402x.png') {
    return { fullWidth: 720, smWidth: 420, quality: 42, smQuality: 40 };
  }
  if (lower.includes('climantra-removebg-preview')) {
    return { fullWidth: 160, smWidth: 128, quality: 82, smQuality: 80 };
  }
  if (lower.includes('logo') || lower.includes('placeholder') || lower.includes('signature') || lower.includes('bg-shape')) {
    return { fullWidth: 320, smWidth: 160, quality: 80, smQuality: 78 };
  }
  // Hero / large background images (rendered behind dark 65-70% overlays)
  if (
    lower.includes('dandelion') ||
    lower.includes('adult-man') ||
    lower.includes('beautiful-green-algae') ||
    lower.includes('group-of-volunteer') ||
    lower.includes('top-view-of-hands') ||
    lower.includes('asian-little-girl') ||
    lower.includes('teamwork-cleaning') ||
    lower.includes('construction-crew') ||
    lower.includes('cheerful-family') ||
    lower.includes('mom-and-son') ||
    lower.includes('young-woman')
  ) {
    return { fullWidth: 1024, smWidth: 560, quality: 62, smQuality: 60 };
  }
  // Portraits & gallery photos
  return { fullWidth: 640, smWidth: 384, quality: 74, smQuality: 72 };
}

async function run() {
  const files = fs.readdirSync(srcDir).sort();
  const manifest = {};
  let totalOrigBytes = 0;
  let totalOptBytes = 0;

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!IMAGE_EXTS.has(ext)) continue;

    const srcPath = path.join(srcDir, file);
    if (!fs.statSync(srcPath).isFile()) continue;

    const baseName = path.parse(file).name;
    // Sanitize @ or spaces cleanly for URL safety while preserving uniqueness
    const safeBase = baseName.replace(/[^a-zA-Z0-9_-]/g, '_');
    const rule = getSizingRule(file);

    const origStat = fs.statSync(srcPath);
    totalOrigBytes += origStat.size;

    try {
      const meta = await sharp(srcPath).metadata();
      const origW = meta.width || 800;
      const origH = meta.height || 600;

      const fullFile = `${safeBase}.webp`;
      const smFile = `${safeBase}-sm.webp`;

      const targetFullW = Math.min(origW, rule.fullWidth);
      const targetSmW = Math.min(origW, rule.smWidth);

      const fullInfo = await sharp(srcPath)
        .rotate()
        .resize({ width: targetFullW, withoutEnlargement: true })
        .webp({ quality: rule.quality, effort: 6 })
        .toFile(path.join(optDir, fullFile));

      let smInfo = fullInfo;
      let smUrl = `/uploads/optimized/${fullFile}`;
      if (targetSmW < targetFullW - 40) {
        smInfo = await sharp(srcPath)
          .rotate()
          .resize({ width: targetSmW, withoutEnlargement: true })
          .webp({ quality: rule.smQuality, effort: 6 })
          .toFile(path.join(optDir, smFile));
        smUrl = `/uploads/optimized/${smFile}`;
      }

      totalOptBytes += fullInfo.size;

      manifest[`/uploads/original/${file}`] = {
        webp: `/uploads/optimized/${fullFile}`,
        w: fullInfo.width,
        h: fullInfo.height,
        sm: smUrl,
        smW: smInfo.width,
        smH: smInfo.height,
      };
    } catch (err) {
      console.warn(`Skipped ${file}: ${err.message}`);
    }
  }

  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  console.log(
    `Optimized ${Object.keys(manifest).length} images: ${(totalOrigBytes / 1024).toFixed(1)} KiB -> ${(totalOptBytes / 1024).toFixed(1)} KiB (${Math.round((1 - totalOptBytes / totalOrigBytes) * 100)}% reduction)`
  );
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
