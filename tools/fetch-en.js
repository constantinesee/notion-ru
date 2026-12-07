'use strict';
// Downloads Notion's current English string catalog into work/en.json.
// The catalog belongs to Notion and is NOT part of this repository; translators fetch their own copy.
// It is read as data only (nothing downloaded is executed).
// Usage: node tools/fetch-en.js
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const W = path.join(__dirname, '..', 'work');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

(async () => {
  fs.mkdirSync(W, { recursive: true });
  // British English is served as a separate locale file with the same ids as the built-in US English.
  const html = await (await fetch('https://app.notion.com/login', {
    headers: { Cookie: 'notion_locale=en-GB/user_choice', 'User-Agent': UA },
  })).text();
  const m = /\/_assets\/localeSetup-en-GB-[0-9a-f]+\.js/.exec(html);
  if (!m) throw new Error('locale file link not found on the Notion login page');
  const res = await fetch('https://app.notion.com' + m[0], { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error('download failed: HTTP ' + res.status);
  const raw = path.join(W, 'localeSetup-en-GB.txt');
  fs.writeFileSync(raw, await res.text());
  execFileSync(process.execPath, [path.join(__dirname, 'parse.js'), raw, path.join(W, 'en.json')], { stdio: 'inherit' });
  fs.unlinkSync(raw);
  console.log('saved work/en.json');
})().catch(e => { console.error('Ошибка:', e.message); process.exit(1); });
