/* Ted ohne Internet: zuerst die neueste Fassung holen, sonst die gespeicherte nehmen. Hier liegen nur Programmdateien, nie Schülerdaten. */
/* Buildnummer gilt ab ted-78 */
const FACH="ted-80",DATEIEN=["./","index.html","datenschutz.html","stil.css","schrift/archivo.woff2","schrift/archivo-erweitert.woff2","daten.js","kern.js","tresor.js","abgleich.js","xlsx.js","ansichten.js","einlesen.js","schueler.js","kalender.js","bedienung.js","reihen.js","abweichen.js","CHANGELOG.md","manifest.webmanifest","bild.svg","bild-192.png","bild-512.png"];
addEventListener("install",e=>e.waitUntil(caches.open(FACH).then(c=>c.addAll(DATEIEN)).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith("ted-")&&x!==FACH).map(x=>caches.delete(x)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{if(e.request.method!=="GET"||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();e.waitUntil(caches.open(FACH).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})))});
