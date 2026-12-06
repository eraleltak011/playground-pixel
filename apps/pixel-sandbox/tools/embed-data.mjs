// data/*.json から埋め込みフォールバックを生成する。
// file:// で開いたときに fetch が使えない場合、asset-loader がこれを使う。
// 生成物なので直接編集しないこと。元データは data/maps, data/styles。
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
async function loadDir(sub) {
  const dir = join(root, 'data', sub);
  const out = {};
  for (const f of await readdir(dir)) {
    if (!f.endsWith('.json')) continue;
    const data = JSON.parse(await readFile(join(dir, f), 'utf8'));
    out[data.id] = data;
  }
  return out;
}
const maps = await loadDir('maps');
const styles = await loadDir('styles');
const content =
  `// 自動生成。直接編集しないこと。生成元: data/maps, data/styles\n` +
  `// 生成コマンド: node tools/embed-data.mjs\n` +
  `export const EMBEDDED_MAPS = ${JSON.stringify(maps)};\n` +
  `export const EMBEDDED_STYLES = ${JSON.stringify(styles)};\n`;
await writeFile(join(root, 'src', 'embedded-data.js'), content, 'utf8');
console.log(`embedded ${Object.keys(maps).length} maps, ${Object.keys(styles).length} styles`);
