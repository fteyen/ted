/* Verschlüsselter Speicher: AES-256-GCM, Schlüssel aus dem Passwort (PBKDF2). Nichts davon verlässt das Gerät. */
"use strict";
let T=null;                       /* alle Schuljahre: {version, aktiv, jahre, sperre} */
const tresor={key:null,salt:null,it:600000,offen:false,laeuft:false};
const b64=u=>{let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const vonB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const strom=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());

async function ableiten(pw,salt,it){
  const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw.normalize("NFC")),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:it},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function neuesPasswort(pw){tresor.it=600000;tresor.salt=crypto.getRandomValues(new Uint8Array(16));tresor.key=await ableiten(pw,tresor.salt,tresor.it)}
async function verschluesseln(obj){
  const text=new TextEncoder().encode(JSON.stringify(obj)), iv=crypto.getRandomValues(new Uint8Array(12));
  const d=await crypto.subtle.encrypt({name:"AES-GCM",iv},tresor.key,await strom(text,new CompressionStream("gzip")));
  return {ted:2,it:tresor.it,salt:b64(tresor.salt),iv:b64(iv),daten:b64(new Uint8Array(d))};
}
/* falsches Passwort oder beschädigte Datei: wirft einen Fehler */
async function aufschliessen(box,pw){
  const it=+box.it, salt=vonB64(box.salt); if(!(it>=100000&&it<=5000000)) throw new Error("Datei");
  const key=await ableiten(pw,salt,it);
  const d=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:vonB64(box.iv)},key,vonB64(box.daten)));
  const t=JSON.parse(new TextDecoder().decode(await strom(d,new DecompressionStream("gzip"))));
  return {t,key,salt,it};
}

/* ---------- Ablage im Gerät (IndexedDB) ---------- */
const datenbank=()=>new Promise((ja,nein)=>{const r=indexedDB.open("ted",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error)});
async function ablage(art,wert,fach="tresor"){
  const db=await datenbank();
  return new Promise((ja,nein)=>{const t=db.transaction("s",art==="lies"?"readonly":"readwrite"),s=t.objectStore("s"),r=art==="lies"?s.get(fach):art==="weg"?s.delete(fach):s.put(wert,fach);
    t.oncomplete=()=>{db.close();ja(r.result)};t.onerror=t.onabort=()=>{db.close();nein(t.error)}});
}
/* Änderungen werden nacheinander geschrieben, der neueste Stand gewinnt */
function speichern(){neuRechnen();T.jahre[T.aktiv]=S;tresor.offen=true;autoNeu=true;return schreiben()}
async function schreiben(){
  if(tresor.laeuft) return; tresor.laeuft=true;
  try{while(tresor.offen){tresor.offen=false;await ablage("schreib",await verschluesseln(T))}}
  catch(e){tresor.offen=true;melde("Achtung, nicht gespeichert: "+(e?.message||e)+". Bitte eine Sicherung speichern.",1)}
  finally{tresor.laeuft=false}
}
addEventListener("beforeunload",ev=>{if(tresor.offen||tresor.laeuft)ev.preventDefault()});
async function sperren(){
  while(tresor.laeuft) await new Promise(r=>setTimeout(r,30));
  if(tresor.offen) return melde("Sperren geht erst, wenn alles gespeichert ist.",1);
  await Promise.race([autoSichern(),new Promise(r=>setTimeout(r,4000))]);
  location.reload();
}
let regung=Date.now(); for(const e of ["pointerdown","keydown"]) addEventListener(e,()=>regung=Date.now(),true);
setInterval(()=>{if(T&&T.sperre&&Date.now()-regung>T.sperre*60000)sperren()},5000);

/* ---------- Tägliche Sicherung ----------
   art "ordner": je Tag eine Datei im gewählten Ordner, Änderungen des Tages werden nachgetragen.
   art "dl": einmal am Tag in den Ordner Downloads. Gilt nur für dieses Gerät, deshalb nicht in T. */
const AUTO0={art:"",ordner:null,datei:"",tag:"",zeit:0,fehler:""}, ordnerGeht="showDirectoryPicker" in window;
let auto={...AUTO0}, autoNeu=false, autoLauf=null;
const autoSichern=()=>autoLauf??=autoSchreiben().finally(()=>autoLauf=null);
async function autoSchreiben(){
  if(!T||!auto.art) return;
  const tag=heute(), a=auto;
  if(a.tag===tag&&(!autoNeu||a.art==="dl")) return;
  const vorher=autoNeu, fehler=a.fehler; autoNeu=false;
  try{
    const blob=new Blob([JSON.stringify(await verschluesseln(T))],{type:"application/octet-stream"});
    let name=`Ted Sicherung ${tag}.ted`;
    if(a.art==="dl") datei(name,blob);
    else{
      if(await a.ordner.queryPermission({mode:"readwrite"})!=="granted") throw new DOMException("","NotAllowedError");
      /* nur die eigene Datei von heute überschreiben, eine fremde oder ältere bleibt stehen */
      if(a.tag===tag&&a.datei) name=a.datei;
      else if(await a.ordner.getFileHandle(name).then(()=>true,e=>{if(e.name==="NotFoundError")return false;throw e})) name=`Ted Sicherung ${tag} ${new Date().toTimeString().slice(0,8).replaceAll(":","-")}.ted`;
      const h=await a.ordner.getFileHandle(name,{create:true}), w=await h.createWritable();
      await w.write(blob); await w.close();
      if((await h.getFile()).size!==blob.size) throw new Error("Die Datei ist unvollständig.");
    }
    Object.assign(a,{datei:name,tag,zeit:Date.now(),fehler:""});
  }catch(e){
    autoNeu=vorher||autoNeu;
    a.fehler={NotAllowedError:"Ted darf nicht mehr in den Ordner schreiben.",NotFoundError:"Der Ordner ist nicht mehr da.",QuotaExceededError:"Der Speicher ist voll."}[e.name]||"Die Datei wurde nicht geschrieben.";
    if(a.fehler!==fehler) melde("Keine tägliche Sicherung: "+a.fehler+" Siehe Einrichten, Sicherung.",1);
  }
  if(auto===a) await ablage("schreib",a,"auto").catch(()=>{});
}
async function autoStart(){
  try{auto={...AUTO0,...await ablage("lies",null,"auto"),fehler:""}}catch(e){}
  if(auto.art==="ordner") await autoErlauben();
  await autoSichern(); if(ui.v==="einst"&&ui.kap==="sicher") zeichne();
}
/* fragt nur nach, wenn Android oder der Browser die Erlaubnis vergessen hat; braucht ein Antippen kurz vorher */
const autoErlauben=async()=>{try{if(await auto.ordner.queryPermission({mode:"readwrite"})!=="granted")await auto.ordner.requestPermission({mode:"readwrite"})}catch(e){}};
async function autoWahl(art){
  let ordner=null;
  if(art==="ordner") try{ordner=await showDirectoryPicker({id:"ted",mode:"readwrite",startIn:"documents"})}catch(e){if(e.name!=="AbortError")melde("Dieser Ordner geht nicht. Lege einen eigenen Ordner an, z. B. Dokumente/Ted.",1);return}
  if(autoLauf) await autoLauf;
  auto={...AUTO0,art,ordner}; await ablage("schreib",auto,"auto");
  await autoSichern(); zeichne();
  if(art&&!auto.fehler) melde("Gesichert. Ab jetzt täglich.",1);
}
setInterval(()=>{if(auto.tag!==heute()||autoNeu&&Date.now()-auto.zeit>300000)autoSichern()},30000);
document.addEventListener("visibilitychange",()=>{if(document.hidden&&auto.art==="ordner")autoSichern()});

/* ---------- Anmeldung ---------- */
let altbestand=null, neuDatei=null;
function anmeldung(fehler=""){
  document.body.classList.add("zu");
  const f=`<p class="rot" role="alert">${esc(fehler)}</p>`;
  let x;
  if(tresor.box) x=`<h1>Ted</h1><form data-f="auf"><label>Passwort<input type="password" id="pw" autocomplete="current-password" required></label>${f}<button class="haupt">Öffnen</button></form>
    <details><summary>Passwort vergessen</summary><p>Ohne Passwort kann niemand die Daten lesen, auch kein Support. Du kannst Ted leeren und danach eine Sicherung laden, deren Passwort du noch kennst.</p><button data-t="leer">Ted auf diesem Gerät leeren</button></details>`;
  else if(neuDatei) x=`<h1>Sicherung laden</h1><form data-f="datei"><label>Passwort der Sicherung<input type="password" id="pw" autocomplete="current-password" required></label>${f}<button class="haupt">Laden</button></form><button data-t="zurueck">Zurück</button>`;
  else x=`<h1>Willkommen bei Ted</h1><p>${altbestand?"Deine bisherigen Daten werden übernommen und verschlüsselt. ":""}Wähle ein Passwort. Damit werden alle Daten auf diesem Gerät verschlüsselt.</p><form data-f="neu"><label>Passwort, mindestens 8 Zeichen<input type="password" id="pw" autocomplete="new-password" minlength="8" required></label><label>Passwort wiederholen<input type="password" id="pw2" autocomplete="new-password" required></label>${f}
    <p><b>Schreibe es auf.</b> Wird es vergessen, sind die Daten verloren.</p>
    ${altbestand?`<button class="haupt" value="alt">Weiter</button>`:`<button class="haupt" value="beispiel">Mit Beispieldaten starten</button><button value="leer">Leer starten</button>`}</form>${altbestand?"":`<label class="kn">Sicherung laden<input type="file" id="tdatei" hidden></label>`}`;
  $("#inhalt").innerHTML=`<div class="karte tuer">${x}</div>`; $("#pw").focus();
}
const beschaeftigt=an=>{for(const b of $$(".tuer button"))b.disabled=an};
document.addEventListener("submit",async ev=>{
  ev.preventDefault(); const f=ev.target.dataset.f, pw=$("#pw")?.value; if(!f) return;
  if(f==="neu"&&pw.length<8) return anmeldung("Das Passwort braucht mindestens 8 Zeichen.");
  if(f==="neu"&&pw!==$("#pw2").value) return anmeldung("Die Passwörter sind verschieden.");
  beschaeftigt(true);
  if(f==="auf"||f==="datei"){
    try{const r=await aufschliessen(f==="auf"?tresor.box:neuDatei,pw);Object.assign(tresor,{key:r.key,salt:r.salt,it:r.it});T=pruefeTresor(r.t)}
    catch(e){return anmeldung(e.message==="Datei"?"Die Datei ist beschädigt.":"Das Passwort stimmt nicht.")}
    S=T.jahre[T.aktiv]; if(f==="datei") await speichern();
  } else {
    await neuesPasswort(pw); T={version:2,aktiv:"2026/27",jahre:{},sperre:30};
    const art=ev.submitter?.value;
    if(altbestand) S=erneuern(altbestand); else if(art==="leer") S=leererStand(); else beispielStand();
    await speichern();
    /* alten, unverschlüsselten Stand erst löschen, wenn der neue wirklich lesbar ist */
    if(altbestand&&!tresor.offen) try{await aufschliessen(await ablage("lies"),pw);localStorage.removeItem("ted-stand-1")}catch(e){melde("Der alte Stand blieb zur Sicherheit erhalten.",1)}
  }
  tresor.box=neuDatei=altbestand=null; navigator.storage?.persist?.().catch(()=>{});
  document.body.classList.remove("zu"); losgehts();
});
document.addEventListener("click",async ev=>{
  const t=ev.target.closest("[data-t]")?.dataset.t;
  if(t==="zurueck"){neuDatei=null;anmeldung()}
  if(t==="leer"&&confirm("Wirklich alle Daten von Ted auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.")){await ablage("weg");await ablage("weg",null,"auto");location.reload()}
});
document.addEventListener("change",async ev=>{if(ev.target.id==="tdatei")try{neuDatei=await liesDatei(ev.target.files[0]);anmeldung()}catch(e){neuDatei=null;anmeldung("Das ist keine Sicherung von Ted.")}});
async function liesDatei(f){const x=JSON.parse(await f.text());if(x.ted!==2||!x.salt||!x.iv||!x.daten)throw new Error("Datei");return x}
function pruefeTresor(t){if(t?.version!==2||!t.jahre?.[t.aktiv]?.klassen)throw new Error("Datei");for(const j in t.jahre)t.jahre[j]=erneuern(t.jahre[j]);return t}

async function start(){
  /* zwei offene Fenster würden sich gegenseitig überschreiben */
  if(navigator.locks){
    const frei=await new Promise(ja=>{const a=new AbortController(),z=setTimeout(()=>a.abort(),1500);
      navigator.locks.request("ted",{signal:a.signal},()=>{clearTimeout(z);ja(true);return new Promise(()=>{})}).catch(e=>ja(e.name!=="AbortError"))});
    if(!frei){document.body.classList.add("zu");$("#inhalt").innerHTML=`<div class="karte tuer"><h1>Ted ist schon offen</h1><p>Schließe das andere Fenster und lade diese Seite neu.</p></div>`;return}
  }
  try{tresor.box=await ablage("lies")}catch(e){document.body.classList.add("zu");$("#inhalt").innerHTML=`<div class="karte tuer"><h1>Kein Speicher</h1><p>Dieser Browser erlaubt Ted nicht, Daten zu speichern. Ist ein privates Fenster offen?</p></div>`;return}
  if(!tresor.box) try{const x=JSON.parse(localStorage.getItem("ted-stand-1"));if(x?.klassen)altbestand=x}catch(e){}
  anmeldung();
}
if(location.protocol.startsWith("http")&&"serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
