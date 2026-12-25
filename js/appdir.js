// The folder of the Android app (android/): the app holds the lasting permission and does the reading and writing,
// this page sends it short orders through a message port. The objects here behave like the browser's
// FileSystemDirectoryHandle / FileSystemFileHandle as far as js/data.js uses them.
const FROM = 'android-app://' + location.host + '/eu.daeubler.cantoro', SEEN = 'cantoro-appdir', PART = 72 * 1024;
let port = null, nr = 0, info = null;
const wait = new Map(), ready = [];
// opened by the app (also after a reload: the referrer stays)
export const inApp = () => { try { if (document.referrer.startsWith('android-app://eu.daeubler.cantoro')) sessionStorage[SEEN] = '1'; return sessionStorage[SEEN] === '1'; } catch (e) { return false; } };
// this app is new enough to have a folder of its own
export const appKnown = () => !!port || (inApp() && localStorage[SEEN] === '1');
export const appInfo = () => info;

function ask(op, o = {}, ms = 20000) {
  return new Promise((ok, no) => {
    if (!port) { no(new Error('Die App antwortet nicht. Bitte Cantoro neu öffnen.')); return; }
    const i = ++nr, t = ms && setTimeout(() => { wait.delete(i); no(new Error('Die App antwortet nicht. Bitte Cantoro neu öffnen.')); }, ms);
    wait.set(i, { ok, no, t }); port.postMessage(JSON.stringify({ i, op, ...o }));
  });
}
function take(p) {
  if (port) port.onmessage = null;
  port = p;
  p.onmessage = (e) => {
    let d; try { d = JSON.parse(e.data); } catch (x) { return; }
    const w = wait.get(d.i); if (!w) return;
    wait.delete(d.i); clearTimeout(w.t);
    if (d.e) w.no(d.e === 'Error' ? new Error(d.m) : new DOMException(d.m || '', d.e)); else w.ok(d.r);
  };
  ask('info').then((r) => { info = r; localStorage[SEEN] = '1'; ready.splice(0).forEach((f) => f(true)); dispatchEvent(new CustomEvent('cantoro-appdir')); }).catch((e) => console.warn('App-Ordner', e));
}
// only messages Chrome itself marks as coming from our app; the first one may arrive before this file is loaded (index.html keeps it)
const check = (e) => { if (e.origin === FROM && e.ports && e.ports[0]) take(e.ports[0]); };
addEventListener('message', check);
if (window.__appMsg) { check(window.__appMsg); window.__appMsg = null; }
// true as soon as the app has answered, false after ms
export const appReady = (ms) => info ? Promise.resolve(true) : new Promise((ok) => { ready.push(ok); setTimeout(() => ok(!!info), ms); });
export async function appPick() { const r = await ask('pick', {}, 0); if (!r) throw new DOMException('abgebrochen', 'AbortError'); info = r; return r; }
export async function appForget() { await ask('forget'); info = { ...info, ok: false, name: '' }; }

const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 8192) s += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(s); };
const raw = (s) => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };
const join = (a, b) => (a ? a + '/' : '') + b;
// orders that belong together (the pieces of one file) must not mix
let line = Promise.resolve();
const alone = (f) => { const p = line.then(f, f); line = p.catch(() => {}); return p; };

class AppFile {
  constructor(path, row) { this.kind = 'file'; this.path = path; this.name = path.split('/').pop(); this.row = row; }
  // time and size at once, the contents only when somebody wants them
  async getFile() {
    const [, , lastModified, size] = this.row || await ask('stat', { p: this.path }), path = this.path;
    const all = () => alone(async () => { const L = []; for (let at = 0; ;) { const r = await ask('read', { p: path, at }), u = raw(r.d); L.push(u); at += u.length; if (r.end) return new Blob(L); } });
    return { name: this.name, lastModified, size, arrayBuffer: async () => (await all()).arrayBuffer(), text: async () => (await all()).text(), blob: all };
  }
  async createWritable() {
    const L = [], path = this.path;
    return {
      write: async (d) => { L.push(d); },
      close: () => alone(async () => {
        const b = new Blob(L); this.row = null;
        for (let at = 0, first = true; first || at < b.size; at += PART, first = false) await ask('part', { p: path, new: first, d: b64(new Uint8Array(await b.slice(at, at + PART).arrayBuffer())) });
        await ask('save', { p: path }, 60000);
      }),
    };
  }
}
class AppDir {
  constructor(path, name) { this.kind = 'directory'; this.path = path; this.name = name; }
  async queryPermission() { return info && info.ok ? 'granted' : 'prompt'; }
  async getDirectoryHandle(name, o = {}) {
    const p = join(this.path, name);
    if (o.create) await ask('mkdir', { p }); else if (!(await ask('stat', { p }))[1]) throw new DOMException(name, 'TypeMismatchError');
    return new AppDir(p, name);
  }
  // a new file appears when it is written
  async getFileHandle(name, o = {}) { const p = join(this.path, name); return new AppFile(p, o.create ? null : await ask('stat', { p })); }
  async removeEntry(name) { await ask('rm', { p: join(this.path, name) }); }
  async* entries() { for (const r of await ask('list', { p: this.path }, 60000)) yield [r[0], r[1] ? new AppDir(join(this.path, r[0]), r[0]) : new AppFile(join(this.path, r[0]), r)]; }
}
// everything lives in "Cantoro" inside the chosen folder, unless that is the folder itself
export function appDir() { return !info || !info.ok ? null : new AppDir('', info.name); }
