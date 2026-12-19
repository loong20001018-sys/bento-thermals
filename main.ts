import {
  chmodSync,
  copyFileSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const SCREENSHOT_EXTS = new Set(['.png', '.jpg', '.jpeg']);

function copyTreeWritable(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  chmodSync(destDir, 0o755);

  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    const st = lstatSync(srcPath);

    if (st.isDirectory()) {
      copyTreeWritable(srcPath, destPath);
    } else if (st.isFile()) {
      copyFileSync(srcPath, destPath);
      chmodSync(destPath, 0o644);
    }
  }
}

function copyScreenshotsWritable(srcDir: string, destDir: string): void {
  mkdirSync(destDir, { recursive: true });
  chmodSync(destDir, 0o755);

  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    const ext = extname(entry.name).toLowerCase();
    if (!SCREENSHOT_EXTS.has(ext)) continue;

    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    copyFileSync(srcPath, destPath);
    chmodSync(destPath, 0o644);
  }
}

const selfDir = dirname(fileURLToPath(import.meta.url));
const botDir = process.env.MAKEFUN_BOT_DIR || selfDir;
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(outDir, { recursive: true });
copyTreeWritable(join(botDir, 'game'), join(outDir, 'game'));
copyScreenshotsWritable(join(botDir, 'screenshots'), join(outDir, 'screenshots'));

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});

const dossierPath = join(outDir, 'dossier.json');
writeFileSync(dossierPath, dossier);
chmodSync(dossierPath, 0o644);
