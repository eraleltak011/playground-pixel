import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readCatalog } from './catalog.mjs';

const escapeHtml=value=>value.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);

export function renderHub(apps){
  const links=apps.map(app=>`      <a href="apps/${app.id}/"><strong>${escapeHtml(app.name)}</strong><small>${escapeHtml(app.description)}</small></a>`).join('\n');
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#151a20">
  <title>playground-pixel</title>
  <style>
    :root { color-scheme: dark; font-family: system-ui, sans-serif; background: #151a20; color: #f4eee3; }
    * { box-sizing: border-box; }
    body { min-height: 100svh; margin: 0; display: grid; place-items: center; padding: 24px; }
    main { width: min(100%, 720px); }
    h1 { margin: 0; font-size: clamp(28px, 8vw, 48px); letter-spacing: .04em; }
    p { color: #c7c3bc; line-height: 1.7; }
    nav { display: grid; gap: 14px; margin-top: 28px; }
    a { display: block; padding: 20px; border: 1px solid #56616b; border-radius: 12px; color: inherit; text-decoration: none; background: #202832; }
    a:active { background: #303d49; }
    strong, small { display: block; }
    strong { font-size: 19px; }
    small { margin-top: 6px; color: #c7c3bc; line-height: 1.5; }
  </style>
</head>
<body>
  <main>
    <h1>playground-pixel</h1>
    <p>ピクセルアートのマップやゲームを試す場所です。遊びたいアプリを選んでください。</p>
    <nav aria-label="ゲーム">
${links}
    </nav>
  </main>
</body>
</html>
`;

}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const out=process.argv[2]??fileURLToPath(new URL('../index.html',import.meta.url));
  const apps=readCatalog();
  mkdirSync(dirname(out),{recursive:true});
  writeFileSync(out,renderHub(apps));
  console.log(`hub generated: ${apps.length} apps -> ${out}`);
}
