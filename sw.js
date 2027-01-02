// Offline support: app shell (one cache per version, never changed afterwards: old and new files must not mix), vendored notation library,
// and the Android share target (files shared into the app).
const VERSION = 'webpiano-v254';
const SHELL = [
  './', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/schlagzeug.webp', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/app.js', 'js/news.js', 'js/installieren.js', 'js/jingle.js', 'js/spende.js', 'js/miniklavier.js', 'js/datenschutz.js', 'js/legal.js', 'js/leicht.js', 'js/toro.js', 'js/coach.js', 'js/stimmanalyse.js', 'js/haltung.js', 'js/vorfuehrung.js', 'js/coachcam.js', 'js/legal-config.js', 'js/audio.js', 'js/sounds.js', 'js/sf2.js', 'js/harmony.js', 'js/osmdfast.js', 'js/satzzeile.js', 'js/handbuch.js', 'js/handbuchtext.js', 'js/pagescan.js', 'js/echo.js', 'js/echoworker.js', 'js/micworklet.js', 'js/mitsing.js', 'js/mehrstimmig.js', 'js/mithoeren.js', 'js/ausschnitt.js', 'js/tempo.js', 'js/xmldoc.js', 'js/nachzeichnen.js', 'js/blattlager.js', 'js/mikro.js', 'js/omrvor.js', 'js/mittext.js', 'js/mitsingui.js', 'js/eigenton.js', 'js/ueben.js', 'js/heft.js', 'js/herkunft.js', 'js/sprung.js', 'js/hints.js', 'js/data.js', 'js/appdir.js', 'js/schema.js', 'js/navorder.js', 'js/rhythm.js', 'js/singcap.js', 'js/syncore.js', 'js/cloudsync.js', 'js/tour.js', 'js/docview.js', 'js/keyboard.js', 'js/theory.js', 'js/score.js', 'js/musicxml.js', 'js/pitch.js', 'js/transpose.js',
  'js/omrpartitur.js', 'js/omrkreuz.js', 'js/omrsprung.js', 'js/omrstimmen.js', 'js/trommel.js', 'js/padpult.js', 'js/ganzki.js', 'js/omrblatt.js', 'js/edreiter.js', 'js/notenform.js', 'js/wachton.js', 'js/omrsilben.js', 'js/direkt.js', 'js/auswahlleiste.js', 'js/assistent.js', 'js/rhythmus.js', 'js/notenzeichen.js', 'js/ganzkiui.js', 'js/umstellen.js', 'js/omrtrommel.js', 'js/fusszeile.js', 'js/faulenzer.js', 'js/gleichtext.js', 'js/aufteilen.js', 'js/orchester.js', 'js/spielart.js', 'js/dirigieren.js', 'js/schlagohr.js', 'js/handnotiz.js', 'js/handnotizui.js', 'js/raum.js', 'js/omrklavier.js', 'js/leerzeilen.js', 'js/omrart.js', 'js/metrofenster.js', 'js/rand.js', 'js/ki.js', 'js/lesbar.js', 'js/mischer.js', 'js/kiui.js', 'js/tonstudio.js', 'js/tonkern.js', 'js/tonfx.js', 'js/tonmix.js', 'js/tonworker.js', 'js/tonrec.js', 'js/tonmehr.js', 'js/tonstimme.js', 'js/tonnoten.js', 'js/choral.js', 'js/capella.js', 'js/mscz.js', 'js/ziehen.js', 'js/sammlung.js', 'js/mappe.js', 'js/teilen.js', 'js/ueplan.js', 'js/ebenen.js', 'js/probenplan.js', 'js/klavnoten.js', 'js/zip.js', 'js/msb.js', 'js/msann.js', 'js/einlesen.js', 'js/neustueck.js', 'js/neu.js', 'js/libwisch.js', 'js/stuecktabs.js', 'js/seiten.js', 'js/senden.js', 'js/werkzeug.js', 'js/stiftknopf.js', 'js/fortschritt.js', 'js/scanbild.js', 'js/verlauf.js', 'js/listname.js', 'js/paar.js', 'js/demos.js', 'js/trainer.js', 'js/tools.js', 'js/smart.js', 'js/editor.js', 'js/meta.js', 'js/metaui.js', 'js/extra.js', 'js/extraui.js', 'js/stage.js', 'js/stagemore.js', 'js/songtext.js', 'js/sing.js', 'js/setlist.js', 'js/register.js', 'js/paper.js', 'js/takt.js', 'js/verses.js', 'js/lern.js', 'js/nachtrag.js', 'js/compose.js', 'js/choir.js', 'js/altgeraet.js', 'js/apfel.js', 'js/analysis.js', 'js/drums.js', 'js/drumgrid.js', 'js/export.js', 'js/pagelay.js', 'js/express.js', 'js/versions.js', 'js/audiofile.js', 'js/omr.js', 'js/omrblock.js', 'js/strophen.js', 'js/omrnet.js', 'js/omrbild.js', 'js/omrclef.js', 'js/omrbalken.js', 'js/omrquer.js', 'js/omrkopf.js', 'js/umtakt.js', 'js/arrange.js', 'js/arrangeui.js', 'js/arrmap.js', 'js/omrcore.js', 'js/omrworker.js', 'js/omrnach.js', 'js/omrnachnet.js', 'js/device.js', 'js/gleich.js', 'js/lesart.js', 'js/scanstore.js', 'js/scanwork.js', 'js/scancmp.js', 'js/scanlive.js', 'js/kontext.js', 'js/satz.js', 'js/filetree.js', 'js/boegen.js', 'js/omrscore.js', 'js/omrtext.js', 'js/omrteile.js', 'js/plausible.js', 'js/plausnote.js', 'js/plausauto.js', 'js/barview.js', 'js/spell.js', 'js/imslp.js', 'js/transcribe.js', 'js/midifile.js', 'js/beat.js', 'js/fretpad.js', 'js/songs.js', 'js/teacher.js', 'js/tuner.js', 'js/guitar.js',
];
// big parts that rarely change (libraries, recognition models) have a cache of their own, so that a new
// version does not load them again. Count up when a file in vendor/ changes!
const VCACHE = 'webpiano-vendor-4';
const VENDOR = [
  'vendor/qr/qrcode.js', 'vendor/qr/jsqr.js',
  'vendor/lamejs/lame.min.js', 'vendor/pdflib/pdf-lib.esm.min.js', 'vendor/omr/model.json', 'vendor/omr/model.bin', 'vendor/omr/nach.json', 'vendor/omr/nach.bin', 'vendor/omrhand/hand-3.json', 'vendor/omrhand/hand-3.bin', 'vendor/basicpitch/tf.fesm.min.js', 'vendor/basicpitch/inference.js', 'vendor/basicpitch/toMidi.js', 'vendor/basicpitch/model.json', 'vendor/basicpitch/group1-shard1of1.bin', 'vendor/tfwasm/tf-backend-wasm.min.js', 'vendor/tfwasm/tfjs-backend-wasm-simd.wasm', 'vendor/osmd-schritte.min.js', 'vendor/pdfjs/pdf-15.min.js', 'vendor/pdfjs/pdf-worker-15.min.js', 'vendor/tesseract/tesseract.esm.min.js', 'vendor/tesseract/worker.min.js', 'vendor/tesseract/core.wasm.js', 'vendor/tesseract/deu.traineddata.gz',
  ...['de', 'la', 'en', 'it', 'fr', 'es', 'nl'].map((l) => `vendor/words/${l}.txt.gz`),
];
// ask the server, not the browser's own short-time cache (else old and new files get mixed)
const fresh = (u) => new Request(u, { cache: 'no-cache' });
const get = async (u) => { const r = await fetch(fresh(u)); if (!r.ok) throw new Error(`${u}: ${r.status}`); return r; };
self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([
    caches.open(VERSION).then((c) => c.addAll(SHELL.map(fresh))),
    caches.open(VCACHE).then(async (c) => { for (const u of VENDOR) if (!(await c.match(u))) await c.put(u, await get(u)); }),
  ]).then(async () => {
    // half of a new version may be on the server while it is being published: then not yet, the next look gets it
    const n = await (await (await caches.open(VERSION)).match('js/news.js')).text(); if (!n.includes(`v: ${VERSION.replace(/\D/g, '')},`)) { await caches.delete(VERSION); throw new Error('Version noch nicht vollständig'); }
    // the new version waits until the open page says so (js/app.js), its files stay complete until then. Pages before v165 cannot say it
    const old = (await caches.keys()).some((k) => /^webpiano-v\d+$/.test(k) && +k.slice(10) < 165); if (old || !self.registration.active) await self.skipWaiting();
  }));
});
self.addEventListener('message', (e) => { if (e.data === 'jetzt') self.skipWaiting(); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION && k !== VCACHE && k !== 'webpiano-sounds-1' && k !== 'webpiano-share').map((k) => caches.delete(k)))).then(() => self.clients.claim())
    .then(() => caches.open(VCACHE)).then(async (c) => { for (const r of await c.keys()) if (/\/vendor\/(pdfjs|omrhand)\//.test(r.url) && !VENDOR.some((v) => r.url.endsWith(v.replace('./', '/')))) await c.delete(r); })); // the reader and the network of an older version
});

async function handleShare(req) {
  try {
    const form = await req.formData();
    const cache = await caches.open('webpiano-share');
    let i = 0;
    for (const f of form.getAll('files')) {
      if (!(f instanceof File)) continue;
      await cache.put(`shared-${Date.now()}-${i++}`, new Response(f, { headers: { 'x-filename': encodeURIComponent(f.name || 'Geteilt.musicxml') } }));
    }
  } catch (e) { /* ignore */ }
  return Response.redirect('./?shared=1', 303);
}

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method === 'POST' && url.origin === location.origin && url.pathname.endsWith('/share-target')) {
    e.respondWith(handleShare(e.request));
    return;
  }
  if (e.request.method !== 'GET') return;
  // NAS / WebDAV on the same server (sync): never from the cache
  if (e.request.cache === 'no-store' || e.request.headers.has('Authorization') || url.pathname.includes('/webapi/')) return;
  // sounds: js/sounds.js keeps them in a cache of their own
  if (url.pathname.includes('/sounds/')) return;
  if (url.pathname.endsWith('/js/news.js') && url.searchParams.has('u')) return; // what is new in the version that waits
  if (url.origin !== location.origin) return; // everything the app needs comes from its own server
  const vendor = url.pathname.includes('/vendor/');
  const cacheName = vendor ? VCACHE : VERSION;
  e.respondWith(caches.open(cacheName).then(async (cache) => {
    const hit = await cache.match(e.request, { ignoreSearch: true });
    const dev = location.hostname === 'localhost' && /^8\d{3}$/.test(location.port); // working on the app: always the file from the disk
    if (hit && !dev) return hit; // never looked up again: a new version brings all its files at once
    const ask = () => fetch(e.request.mode === 'navigate' ? e.request : new Request(e.request, { cache: 'no-cache' }));
    // a second try after a moment: Safari never asks again for a module that failed once
    const net = ask().catch(() => new Promise((ok) => setTimeout(ok, 600)).then(ask)).then((res) => {
      if (res.ok) cache.put(e.request, res.clone());
      return res;
    }).catch(() => hit || (e.request.mode === 'navigate' ? cache.match('./') : Response.error()));
    if (hit && !dev) return hit;
    return net;
  }));
});
