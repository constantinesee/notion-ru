'use strict';
// Notion RU launcher.
// Starts the installed Notion with a private debugging pipe (no network port) and, for every
// Notion page, registers a tiny script that hands Notion a Russian message catalog (ru.json)
// through its own localisation hook (window.LOCALE_SETUP). Nothing in the Notion install is modified.

const { spawn, execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const DICT = path.join(DIR, 'ru.json');
const CACHE = path.join(DIR, '.cache.json');
const PIDFILE = path.join(DIR, '.launcher.pid');
const LOG = path.join(DIR, 'launcher.log');
const LOCALE = 'ru-RU';

function log(...a) {
  try {
    if (fs.existsSync(LOG) && fs.statSync(LOG).size > 512 * 1024) fs.truncateSync(LOG, 0);
    fs.appendFileSync(LOG, new Date().toISOString() + ' ' + a.join(' ') + '\n');
  } catch {}
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

function findNotion() {
  try {
    const c = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
    if (c.exe && fs.existsSync(c.exe)) return c.exe;
  } catch {}
  const cands = [];
  try {
    const ps = "(Get-AppxPackage -Name '*notion*' | Where-Object { Test-Path (Join-Path $_.InstallLocation 'Notion\\Notion.exe') } | Select-Object -First 1).InstallLocation";
    const out = execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps],
      { encoding: 'utf8', windowsHide: true }).trim();
    if (out) cands.push(path.join(out, 'Notion', 'Notion.exe'));
  } catch (e) { log('appx lookup failed:', e.message); }
  cands.push(path.join(process.env.LOCALAPPDATA || '', 'Programs', 'Notion', 'Notion.exe'));
  const exe = cands.find(p => fs.existsSync(p));
  if (exe) {
    try { fs.writeFileSync(CACHE, JSON.stringify({ exe })); } catch {}
    // Notion was installed or updated to a new folder: refresh the shortcut icon if shortcuts exist.
    try { shortcuts('refresh', exe); } catch {}
  }
  return exe;
}

// Creates / refreshes / removes the "Notion RU" shortcuts (Desktop and Start menu).
function shortcuts(mode, exe) {
  const ps = [
    "$ErrorActionPreference='Stop'",
    "$targets=@((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Notion RU.lnk'),(Join-Path ([Environment]::GetFolderPath('Programs')) 'Notion RU.lnk'))",
    "foreach($t in $targets){",
    " if($env:NRU_MODE -eq 'remove'){ if(Test-Path -LiteralPath $t){Remove-Item -LiteralPath $t -Force}; continue }",
    " if($env:NRU_MODE -eq 'refresh' -and -not (Test-Path -LiteralPath $t)){ continue }",
    " $l=(New-Object -ComObject WScript.Shell).CreateShortcut($t)",
    " $l.TargetPath=$env:NRU_NODE; $l.Arguments=[char]34+$env:NRU_SCRIPT+[char]34; $l.WorkingDirectory=$env:NRU_DIR",
    " $l.IconLocation=$env:NRU_ICON+',0'; $l.WindowStyle=7; $l.Description='Notion на русском языке'; $l.Save()",
    "}",
  ].join('\n');
  execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', ps], {
    windowsHide: true, stdio: 'ignore',
    env: { ...process.env, NRU_MODE: mode, NRU_NODE: process.execPath, NRU_SCRIPT: __filename, NRU_DIR: DIR, NRU_ICON: exe || '' },
  });
}

function notionRunning() {
  try {
    const out = execFileSync('tasklist', ['/FI', 'IMAGENAME eq Notion.exe', '/FO', 'CSV', '/NH'],
      { encoding: 'utf8', windowsHide: true });
    return /Notion\.exe/i.test(out);
  } catch { return false; }
}

function otherLauncherAlive() {
  try {
    const pid = parseInt(fs.readFileSync(PIDFILE, 'utf8'), 10);
    if (!pid || pid === process.pid) return false;
    process.kill(pid, 0);
    return true;
  } catch { return false; }
}

async function stopNotion() {
  try { execFileSync('taskkill', ['/IM', 'Notion.exe'], { windowsHide: true, stdio: 'ignore' }); } catch {}
  for (let i = 0; i < 16 && notionRunning(); i++) await sleep(250);
  if (notionRunning()) {
    try { execFileSync('taskkill', ['/IM', 'Notion.exe', '/F', '/T'], { windowsHide: true, stdio: 'ignore' }); } catch {}
    for (let i = 0; i < 20 && notionRunning(); i++) await sleep(250);
  }
}

function buildScript() {
  const messages = JSON.parse(fs.readFileSync(DICT, 'utf8'));
  const payload = JSON.stringify({ locale: LOCALE, messages, routes: {} });
  log('dictionary loaded:', Object.keys(messages).length, 'strings');
  // Runs before any page script. Only acts on Notion's own origins.
  return `(()=>{try{
if(!/(^|\\.)notion\\.(com|so)$/.test(location.hostname)||window.__notionRu)return;
window.__notionRu=true;
const setup=${payload};
Object.defineProperty(window,'LOCALE_SETUP',{get(){return setup},set(){},configurable:true});
const langs=Object.freeze(['${LOCALE}','ru','en-US','en']);
Object.defineProperty(Navigator.prototype,'languages',{get(){return langs},configurable:true});
Object.defineProperty(Navigator.prototype,'language',{get(){return '${LOCALE}'},configurable:true});
}catch(e){console.warn('Notion RU:',e)}})();`;
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--uninstall')) { shortcuts('remove'); console.log('Ярлыки «Notion RU» удалены.'); return; }
  if (argv.includes('--install')) {
    try { fs.unlinkSync(CACHE); } catch {}
    const exe = findNotion();
    if (!exe) { console.log('Notion не найден. Установите Notion и повторите.'); process.exit(2); }
    shortcuts('create', exe);
    console.log('Ярлыки «Notion RU» созданы на рабочем столе и в меню «Пуск».');
    return;
  }
  if (!argv.includes('--bg')) {
    // Re-launch detached and without a console window, then let the shortcut's console close.
    spawn(process.execPath, [__filename, '--bg', ...argv], { detached: true, windowsHide: true, stdio: 'ignore' }).unref();
    return;
  }
  const passthrough = argv.filter(a => a !== '--bg');
  const exe = findNotion();
  if (!exe) { log('Notion.exe not found'); process.exit(2); }

  if (otherLauncherAlive() && notionRunning()) {
    // Already running in Russian: just bring the existing window forward.
    spawn(exe, passthrough, { detached: true, stdio: 'ignore' }).unref();
    return;
  }
  if (notionRunning()) { log('restarting Notion that was started without the translation'); await stopNotion(); }

  let source;
  try { source = buildScript(); } catch (e) {
    log('cannot load ru.json, starting Notion untranslated:', e.message);
    spawn(exe, passthrough, { detached: true, stdio: 'ignore' }).unref();
    return;
  }

  fs.writeFileSync(PIDFILE, String(process.pid));
  const child = spawn(exe, ['--remote-debugging-pipe', ...passthrough],
    { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const toBrowser = child.stdio[3], fromBrowser = child.stdio[4];
  log('started', exe, 'pid', child.pid);

  let nextId = 0;
  const send = (method, params = {}, sessionId) => {
    const msg = { id: ++nextId, method, params };
    if (sessionId) msg.sessionId = sessionId;
    try { toBrowser.write(JSON.stringify(msg) + '\0'); } catch (e) { log('write failed:', e.message); }
  };

  let injected = 0, checkId = 0;
  const pageSessions = [];
  const onMessage = m => {
    if (m.error) { log('cdp error:', JSON.stringify(m.error)); return; }
    if (checkId && m.id === checkId) { log('self-check:', JSON.stringify(m.result && m.result.result && m.result.result.value)); return; }
    if (process.env.NOTION_RU_CHECK && m.id) log('reply', m.id, JSON.stringify(m.result).slice(0, 120));
    if (m.method !== 'Target.attachedToTarget') return;
    const { sessionId, targetInfo, waitingForDebugger } = m.params;
    if (process.env.NOTION_RU_CHECK) log('target', targetInfo.type, targetInfo.url, 'waiting', waitingForDebugger);
    if (targetInfo.type === 'page') {
      send('Page.enable', {}, sessionId);
      send('Page.addScriptToEvaluateOnNewDocument', { source }, sessionId);
      pageSessions.push(sessionId);
      if (++injected <= 20) log('translation attached to page', targetInfo.url || '(new)');
    }
    if (waitingForDebugger) send('Runtime.runIfWaitingForDebugger', {}, sessionId);
  };

  // Troubleshooting: set NOTION_RU_CHECK=1 to log what each Notion page shows 20 s after start.
  if (process.env.NOTION_RU_CHECK) setTimeout(() => {
    const expression = `(()=>{if(!window.__notionRu)return {url:location.href.slice(0,60),ru:false,setup:typeof window.LOCALE_SETUP};const l=document.body.innerText.split('\\n').map(s=>s.trim()).filter(Boolean);
      return {url:location.pathname.slice(0,20),lang:document.documentElement.lang,lines:l.length,cyr:l.filter(s=>/[а-яё]/i.test(s)).length,sample:l.slice(0,14)}})()`;
    for (const s of pageSessions) { send('Runtime.evaluate', { expression, returnByValue: true }, s); checkId = nextId; }
  }, 20000);

  let chunks = [];
  fromBrowser.on('data', d => {
    let start = 0, end;
    while ((end = d.indexOf(0, start)) !== -1) {
      chunks.push(d.subarray(start, end));
      const text = Buffer.concat(chunks).toString('utf8');
      chunks = []; start = end + 1;
      try { onMessage(JSON.parse(text)); } catch (e) { log('bad message:', e.message); }
    }
    if (start < d.length) chunks.push(d.subarray(start));
  });
  toBrowser.on('error', e => log('pipe error:', e.message));
  fromBrowser.on('error', e => log('pipe error:', e.message));

  send('Target.setAutoAttach', { autoAttach: true, waitForDebuggerOnStart: true, flatten: true });

  child.on('exit', code => {
    log('Notion exited', code);
    try { fs.unlinkSync(PIDFILE); } catch {}
    process.exit(0);
  });
}

main().catch(e => { log('fatal:', e.stack || e.message); process.exit(1); });
