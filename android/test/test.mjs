// Die App auf einem virtuellen Android: startet in Chrome, wählt den Ordner einmal, startet neu und darf nicht mehr fragen.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('bilder', { recursive: true });
// never longer than this: the log and the pictures say how far it came
setTimeout(() => { console.log('FAIL Zeit abgelaufen'); pic('zeit'); process.exit(1); }, 420000).unref();
const adb = (...a) => { try { return execFileSync('adb', a, { encoding: 'utf8', maxBuffer: 5e7, timeout: 60000 }); } catch (e) { return String(e.stdout || '') + String(e.stderr || e.message); } };
const sh = (c) => adb('shell', c), wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
let bad = 0, nr = 0;
const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, x); };
const pic = (n) => { try { writeFileSync(`bilder/${String(++nr).padStart(2, '0')}_${n}.png`, execFileSync('adb', ['exec-out', 'screencap', '-p'], { maxBuffer: 5e7 })); } catch (e) { console.log('kein Bild', e.message); } };
// what stands on the screen: [text, x, y, enabled]
const screen = () => { sh('uiautomator dump /sdcard/ui.xml'); return [...sh('cat /sdcard/ui.xml').matchAll(/<node [^>]*?text="([^"]*)"[^>]*?content-desc="([^"]*)"[^>]*?enabled="(\w+)"[^>]*?bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"/g)].map((m) => [m[1] || m[2], (+m[4] + +m[6]) / 2, (+m[5] + +m[7]) / 2, m[3] === 'true']).filter((x) => x[0]); };
async function tap(re, tries = 8) { for (let i = 0; i < tries; i++) { const s = screen(), w = s.find((x) => /isn.t responding/.test(x[0])) && s.find((x) => x[0] === 'Wait'); if (w) { sh(`input tap ${w[1]} ${w[2]}`); await wait(2); continue; } const t = s.find((x) => re.test(x[0]) && x[3]); if (t) { console.log('   tippe:', t[0]); sh(`input tap ${t[1]} ${t[2]}`); await wait(1.5); return true; } await wait(1); } console.log('   nicht gefunden:', String(re), JSON.stringify(screen().map((x) => x[0]).slice(0, 30))); return false; }
// a call into the page over the developer connection of Chrome
async function page(code, gesture = false) {
  adb('forward', 'tcp:9222', 'localabstract:chrome_devtools_remote');
  let t; for (let i = 0; i < 20 && !t; i++) { try { t = (await (await fetch('http://127.0.0.1:9222/json', { signal: AbortSignal.timeout(5000) })).json()).find((x) => x.type === 'page' && x.url.includes('cantoro.de')); } catch (e) { /* not there yet */ } if (!t) await wait(2); }
  if (!t) throw new Error('Seite nicht gefunden');
  const w = new WebSocket(t.webSocketDebuggerUrl); await new Promise((r, n) => { w.onopen = r; w.onerror = () => n(new Error('keine Verbindung')); setTimeout(() => n(new Error('keine Verbindung (Zeit)')), 10000); });
  const r = await new Promise((done, no) => { const z = setTimeout(() => no(new Error('Zeit abgelaufen: ' + code.slice(0, 80))), 40000); w.onmessage = (m) => { clearTimeout(z); done(JSON.parse(m.data)); }; w.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: code, awaitPromise: true, returnByValue: true, userGesture: gesture } })); });
  w.close(); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value;
}
const state = () => page("(async()=>{const d=await import('/js/data.js'),a=await import('/js/appdir.js');return {f:d.folderState(),app:a.appInfo(),in:a.inApp(),ref:document.referrer}})()");
const until = async (f, s = 45) => { let x; for (let i = 0; i < s / 2; i++) { x = await state().catch((e) => ({ e: e.message })); if (f(x)) return x; await wait(2); } return x; };
const start = async () => { sh('am start -W -n de.cantoro.app/.StartActivity'); await wait(8); };
const files = () => sh('find /sdcard/Documents/Noten -type f').trim().split('\n').filter((x) => x.startsWith('/'));

try {
  adb('root'); await wait(3); adb('wait-for-device');
  sh('echo "chrome --disable-fre --no-first-run --no-default-browser-check --remote-allow-origins=*" > /data/local/tmp/chrome-command-line; chmod 644 /data/local/tmp/chrome-command-line; am set-debug-app --persistent com.android.chrome');
  console.log(sh('dumpsys package com.android.chrome | grep versionName | head -1').trim());
  sh('settings put global hide_error_dialogs 1; mkdir -p /sdcard/Documents/Noten');
  console.log(adb('install', '-r', 'Cantoro.apk').trim());
  await start(); pic('start');
  let s = await until((x) => x.app); ok('Leitung zur App steht', !!s.app, JSON.stringify(s));
  ok('noch kein Ordner', s.app && !s.app.ok);
  const up = async () => { for (let i = 0; i < 20; i++) { if (await page('!!window.__showTab').catch(() => false)) return true; await wait(2); } return false; };
  ok('Seite ganz geladen', await up(), String(await page("performance.getEntriesByType('resource').length").catch(() => '')));
  await page("localStorage['cantoro-tour']='1';void document.getElementById('dataFolderPick').onclick()", true); await wait(4); pic('auswahl');
  await tap(/^Documents$/, 4); await tap(/^Noten$/, 4); pic('ordner');
  ok('Ordner gewählt', await tap(/use this folder/i)); ok('erlaubt', await tap(/^allow$/i)); await wait(5); pic('zurueck');
  s = await until((x) => x.f && x.f.status === 'ok' && x.f.last); ok('verbunden', s.f && s.f.status === 'ok' && !s.f.error, JSON.stringify(s)); console.log(files().join('\n')); ok('Dateien im Ordner', files().some((x) => /Cantoro\/manifest\.json$/.test(x)));
  // reload: a new document needs a new line to the app
  await page('void setTimeout(()=>location.reload(),50)'); await wait(4);
  if (screen().some((x) => /^(reload|leave)$/i.test(x[0]))) await tap(/^(reload|leave)$/i); // with notes open Cantoro asks first
  await wait(8); s = await until((x) => x.f && x.f.status === 'ok'); ok('nach dem Neuladen verbunden', s.f && s.f.status === 'ok', JSON.stringify(s));
  // everything closed, then started anew
  sh('am force-stop de.cantoro.app; am force-stop com.android.chrome'); await wait(3); await start(); s = await until((x) => x.f && x.f.status === 'ok'); ok('nach dem Neustart verbunden', s.f && s.f.status === 'ok', JSON.stringify(s)); pic('neustart');
  const put = await page("(async()=>{const {store}=await import('/js/tools.js'),d=await import('/js/data.js');const u=new Uint8Array(2000000);for(let i=0;i<u.length;i++)u[i]=(i*7+(i>>8))&255;await store.put('scores',{id:'gross',name:'Größe Übung',file:'g.pdf',data:u.buffer,folder:'',added:1,opened:1});const t=performance.now(),r=await d.syncNow();return {r,ms:Math.round(performance.now()-t),f:d.folderState(),h:[...new Uint8Array(await crypto.subtle.digest('SHA-256',u))].map(x=>x.toString(16).padStart(2,'0')).join('')}})()");
  console.log(JSON.stringify(put)); await wait(3); const sums = sh('find /sdcard/Documents/Noten -name "*.pdf" -exec sha256sum {} \\;'); console.log(sums); ok('2-MB-Datei unverändert im Ordner', sums.includes(put.h));
  const back = await page("(async()=>{const a=await import('/js/appdir.js');const r=a.appDir(),c=await r.getDirectoryHandle('Cantoro'),b=await c.getDirectoryHandle('Bibliothek');for await(const [n,h] of b.entries())if(/pdf$/.test(n)){const u=await (await h.getFile()).arrayBuffer();return [...new Uint8Array(await crypto.subtle.digest('SHA-256',u))].map(x=>x.toString(16).padStart(2,'0')).join('')}})()"); ok('und richtig zurückgelesen', back === put.h);
  await page("(async()=>{const {store}=await import('/js/tools.js'),d=await import('/js/data.js');await store.del('scores','gross');await d.syncNow()})()"); await wait(2); ok('gelöscht auch im Ordner', !files().some((x) => /\.pdf$/.test(x)));
  await page("window.__showTab('edit')"); await wait(2); sh('input tap 500 1200'); await wait(2); pic('bearbeiten'); const t = screen().map((x) => x[0]).join(' | '); ok('keine Nachfrage beim Bearbeiten', !/zulassen|allow|einmal auswählen/i.test(t), t.slice(0, 200));
} catch (e) { ok(e.message, false); pic('fehler'); console.log(screen().map((x) => x[0]).join(' | ').slice(0, 800)); }
console.log(adb('logcat', '-d', '-s', 'Cantoro:*', 'cr_CustomTabs:*', 'cr_OriginVerifier:*', 'cr_PostMessageHandler:*', 'AndroidRuntime:E').slice(-5000));
console.log('FEHLER', bad); process.exit(bad ? 1 : 0);
