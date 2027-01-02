/* Verschlüsselter Speicher: AES-256-GCM, Schlüssel aus dem Passwort (PBKDF2). Nichts davon verlässt das Gerät. */
"use strict";
let T=null;                       /* alle Schuljahre: {version, aktiv, jahre, sperre} */
const tresor={key:null,salt:null,it:600000,offen:false,laeuft:false};
const b64=u=>{let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)};
const vonB64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const strom=async(u,s)=>new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());

async function ableiten(pw,salt,it,lesbar=false){
  const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw.normalize("NFC")),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations:it},k,{name:"AES-GCM",length:256},lesbar,["encrypt","decrypt"]);
}
async function neuesPasswort(pw){tresor.it=600000;tresor.salt=crypto.getRandomValues(new Uint8Array(16));tresor.key=await ableiten(pw,tresor.salt,tresor.it)}
async function verschluesseln(obj){
  const text=new TextEncoder().encode(JSON.stringify(obj)), iv=crypto.getRandomValues(new Uint8Array(12));
  const {key,salt,it}=tresor;
  const d=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,await strom(text,new CompressionStream("gzip")));
  return {ted:2,it,salt:b64(salt),iv:b64(iv),daten:b64(new Uint8Array(d))};
}
/* falsches Passwort oder beschädigte Datei: wirft einen Fehler */
async function aufschliessen(box,pw){
  const it=+box.it, salt=vonB64(box.salt); if(!(it>=100000&&it<=5000000)) throw new Error("Datei");
  const key=await ableiten(pw,salt,it);
  return {t:await mitSchluessel(box,key),key,salt,it};
}
async function mitSchluessel(box,key){
  const d=new Uint8Array(await crypto.subtle.decrypt({name:"AES-GCM",iv:vonB64(box.iv)},key,vonB64(box.daten)));
  return JSON.parse(new TextDecoder().decode(await strom(d,new DecompressionStream("gzip"))));
}

/* ---------- Ablage im Gerät (IndexedDB) ---------- */
const datenbank=()=>new Promise((ja,nein)=>{const r=indexedDB.open("ted",1);r.onupgradeneeded=()=>r.result.createObjectStore("s");r.onsuccess=()=>ja(r.result);r.onerror=()=>nein(r.error)});
async function ablage(art,wert,fach="tresor"){
  const db=await datenbank();
  return new Promise((ja,nein)=>{const t=db.transaction("s",art==="lies"?"readonly":"readwrite"),s=t.objectStore("s"),r=art==="lies"?s.get(fach):art==="weg"?s.delete(fach):s.put(wert,fach);
    t.oncomplete=()=>{db.close();ja(r.result)};t.onerror=t.onabort=()=>{db.close();nein(t.error)}});
}
/* Änderungen werden nacheinander geschrieben, der neueste Stand gewinnt */
function speichern(){neuRechnen();T.stand??={};T.stand[abgl.id]=(T.stand[abgl.id]||0)+1;T.zeit=Date.now();T.jahre[T.aktiv]=S;tresor.offen=true;autoNeu=true;return schreiben()}
async function schreiben(){
  if(tresor.laeuft) return; tresor.laeuft=true;
  try{while(tresor.offen){tresor.offen=false;await ablage("schreib",await verschluesseln(T))}}
  catch(e){tresor.offen=true;melde("Achtung, nicht gespeichert: "+(e?.message||e)+". Bitte eine Sicherung speichern.",1)}
  finally{tresor.laeuft=false}
}
addEventListener("beforeunload",ev=>{if(tresor.offen||tresor.laeuft)ev.preventDefault()});
async function sperren(gleich){
  while(tresor.laeuft) await new Promise(r=>setTimeout(r,30));
  if(tresor.offen) return melde("Sperren geht erst, wenn alles gespeichert ist.",1);
  await Promise.race([Promise.all([autoSichern(),abgleichen()]),new Promise(r=>setTimeout(r,4000))]);
  /* nach dem Sperren nicht ungefragt nach dem Fingerabdruck fragen, erst beim nächsten Tippen */
  if(gleich!==true) try{sessionStorage.setItem("ted-ruhe","1")}catch(e){}
  location.reload();
}
let regung=Date.now(); for(const e of ["pointerdown","keydown"]) addEventListener(e,()=>regung=Date.now(),true);
const abgelaufen=()=>T&&T.sperre&&Date.now()-regung>T.sperre*60000;
setInterval(()=>{if(abgelaufen())sperren()},5000);
/* zurück am Tablet und die Zeit ist um: sofort sperren, der Fingerabdruck wird dann gleich abgefragt */
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&abgelaufen())sperren(true)});

/* ---------- Schnell entsperren ----------
   Der Schlüssel der Daten liegt zusätzlich verschlossen bereit: einmal mit dem Zahlencode, einmal mit dem Passkey
   (Fingerabdruck, WebAuthn mit PRF). Gilt nur für dieses Gerät, steht deshalb weder in T noch in einer Sicherung.
   Das Passwort selbst wird nie gespeichert. Nach einer Passwortänderung passt salt nicht mehr und alles wird verworfen. */
const VERSUCHE=5, CODE_IT=1000000, WEG_N={code:"Zahlencode",finger:"Gerätesperre"};
let schnell={}, abbruch=null;
const zufall=n=>crypto.getRandomValues(new Uint8Array(n));
const schnellSichern=()=>ablage("schreib",schnell,"schnell");
async function schnellWeg(){passkeyWeg();schnell={};await ablage("weg",null,"schnell")}
async function verschliessen(roh,mit){const iv=zufall(12);return {iv,d:new Uint8Array(await crypto.subtle.encrypt({name:"AES-GCM",iv},mit,roh))}}
const entnehmen=async(w,mit)=>crypto.subtle.importKey("raw",await crypto.subtle.decrypt({name:"AES-GCM",iv:w.iv},mit,w.d),"AES-GCM",false,["encrypt","decrypt"]);
const einfach=c=>/^(\d)\1+$/.test(c)||"01234567890".includes(c)||"09876543210".includes(c);
const fingerGeht=async()=>{try{return location.protocol!=="file:"&&await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()}catch(e){return false}};
async function prfSchluessel(prf){
  const k=await crypto.subtle.importKey("raw",prf,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:new Uint8Array(0),info:new TextEncoder().encode("ted-finger-1")},k,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
async function fingerAbfrage(id,salt){
  abbruch?.abort(); const a=abbruch=new AbortController();
  try{
    const c=await navigator.credentials.get({signal:a.signal,publicKey:{challenge:zufall(32),timeout:60000,userVerification:"required",allowCredentials:[{type:"public-key",id,transports:["internal"]}],extensions:{prf:{eval:{first:salt}}}}});
    const p=c.getClientExtensionResults().prf?.results?.first; if(!p) throw new Error("PRF"); return p;
  }finally{if(abbruch===a)abbruch=null}
}
/* der Passwortmanager darf den nutzlos gewordenen Passkey vergessen, wenn er das schon kann */
function passkeyWeg(id=schnell.finger?.id){
  if(id) try{PublicKeyCredential.signalUnknownCredential?.({rpId:location.hostname,credentialId:b64(id).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"")})?.catch(()=>{})}catch(e){}
}
/* einschalten: das Passwort wird geprüft, erst dann wird etwas angelegt */
async function schnellAn(art,pw,code){
  const k=await ableiten(pw,tresor.salt,tresor.it,true), iv=zufall(12), probe=zufall(16);
  try{await crypto.subtle.decrypt({name:"AES-GCM",iv},tresor.key,await crypto.subtle.encrypt({name:"AES-GCM",iv},k,probe))}catch(e){throw new Error("Das Passwort stimmt nicht.")}
  const roh=await crypto.subtle.exportKey("raw",k), salt=zufall(32); let neu;
  if(art==="code") neu={salt,it:CODE_IT,rest:VERSUCHE,...await verschliessen(roh,await ableiten(code,salt,CODE_IT))};
  else{
    const c=await navigator.credentials.create({publicKey:{challenge:zufall(32),timeout:60000,rp:{name:"Ted"},user:{id:zufall(16),name:"Ted",displayName:"Ted"},pubKeyCredParams:[{type:"public-key",alg:-7},{type:"public-key",alg:-257}],
      authenticatorSelection:{authenticatorAttachment:"platform",residentKey:"required",requireResidentKey:true,userVerification:"required"},extensions:{prf:{eval:{first:salt}}}}});
    const id=new Uint8Array(c.rawId), x=c.getClientExtensionResults().prf;
    try{
      if(x?.enabled===false) throw new Error("PRF");
      neu={id,salt,...await verschliessen(roh,await prfSchluessel(x?.results?.first||await fingerAbfrage(id,salt)))};
    }catch(e){passkeyWeg(id);throw e}
    passkeyWeg();
  }
  schnell={...schnell,box:b64(tresor.salt),[art]:neu}; await schnellSichern();
}
async function schnellAus(art){if(art==="finger")passkeyWeg();delete schnell[art];await schnellSichern()}
const schnellFehler=e=>e.message==="PRF"?"Dieses Gerät oder dieser Passwortmanager kann das nicht. Ted bleibt beim Passwort.":e.name==="NotAllowedError"||e.name==="AbortError"?"Abgebrochen. Es wurde nichts eingeschaltet.":e.name==="Error"?e.message:"Das hat nicht geklappt. Es wurde nichts eingeschaltet.";

/* ---------- Tägliche Sicherung ----------
   art "ordner": je Tag eine Datei im gewählten Ordner, Änderungen des Tages werden nachgetragen.
   art "dl": einmal am Tag in den Ordner Downloads. Gilt nur für dieses Gerät, deshalb nicht in T. */
const AUTO0={art:"",ordner:null,datei:"",tag:"",zeit:0,fehler:""}, ordnerGeht="showDirectoryPicker" in window;
let auto={...AUTO0}, autoNeu=false, autoLauf=null, autoWartet=false;
const autoSichern=()=>autoLauf??=autoSchreiben().finally(()=>autoLauf=null);
async function autoSchreiben(){
  if(!T||!auto.art||autoWartet) return;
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
  const O=[abgl.ordner,auto.art==="ordner"&&auto.ordner].filter(Boolean);
  if(O.length){
    /* ohne Antippen geöffnet (Fingerabdruck): die Erlaubnis erst beim ersten Tippen erfragen */
    let da=true; for(const o of O) try{if(await o.queryPermission({mode:"readwrite"})!=="granted")da=false}catch(e){da=false}
    if(!da&&navigator.userActivation&&!navigator.userActivation.isActive){autoWartet=abglWartet=true;addEventListener("click",async()=>{for(const o of O)await autoErlauben(o);autoWartet=abglWartet=false;await abgleichen(1);autoSichern()},{once:true,capture:true});return}
    for(const o of O) await autoErlauben(o);
  }
  await abgleichen(1); await autoSichern(); if(ui.v==="einst"&&ui.kap==="sicher") zeichne();
}
/* fragt nur nach, wenn Android oder der Browser die Erlaubnis vergessen hat; braucht ein Antippen kurz vorher */
const autoErlauben=async(o=auto.ordner)=>{try{if(await o.queryPermission({mode:"readwrite"})!=="granted")await o.requestPermission({mode:"readwrite"})}catch(e){}};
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
let altbestand=null, neuDatei=null, tuer="pw", code="", tuerZu=false;
const FINGER=`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5a11 11 0 0 1 12 0M3.5 16v-3a8.5 8.5 0 0 1 17 0v3M7 19v-6a5 5 0 0 1 10 0v5M10 21v-8a2 2 0 0 1 4 0v8"/></svg>`;
/* jede Seite vor dem Öffnen: Logo und Name oben in der Karte, darunter der Satz zu den Daten.
   Beim Öffnen steht der Kopf bei Passwort, Zahlencode und Fingerabdruck an derselben Stelle (.oben1), der erste Start ist mittig. */
const torBild=karte=>`<div class="tor${tresor.box?schnell.finger||schnell.code?" oben1 mitcode":" oben1":""}">${karte.replace(/^(<div class="karte tuer[^>]*>)(<h1>Ted<\/h1>)?/,(m,d,h)=>`${d}<div class="torkopf"><img src="bild.svg" alt="" width="72" height="72"><div>${h||"<b>Ted</b>"}<span>Noten, Sitzplan und Stundenplan</span></div></div>`)}<p class="tinfo">Alle Daten auf deinem Gerät, geschützt mit deinem Passwort.<br><a href="datenschutz.html">Info und Datenschutz</a></p></div>`;
function schloss(fehler,hinweis){
  const h=s=>`<p class="hinw ${fehler?"rot":"leise"}" role="status">${esc(fehler||hinweis||s)}</p>`, pw=`<button data-t="pw">Passwort</button>`;
  $("#inhalt").innerHTML=torBild(`<div class="karte tuer schloss"><h1>Ted</h1>`+(tuer==="finger"
    ?h("Gesperrt")+`<button class="haupt finger" data-t="finger">${FINGER}Mit Gerätesperre öffnen</button><div class="unten">${schnell.code?`<button data-t="code">Zahlencode</button>`:""}${pw}</div>`
    :`<div class="punkte" role="img" aria-label="${code.length} von 6 Ziffern">${[0,1,2,3,4,5].map(i=>`<i${i<code.length?' class="an"':""}></i>`).join("")}</div>${h("Zahlencode eingeben")}<div class="tasten">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-z="${n}">${n}</button>`).join("")}<button class="klein" data-z="weg">Löschen</button><button data-z="0">0</button>${schnell.finger?`<button data-t="finger" aria-label="Gerätesperre">${FINGER}</button>`:"<span></span>"}</div><div class="unten">${pw}</div>`)+"</div>");
}
async function oeffnen(key){
  T=pruefeTresor(await mitSchluessel(tresor.box,key));
  Object.assign(tresor,{key,salt:vonB64(tresor.box.salt),it:+tresor.box.it}); S=T.jahre[T.aktiv]; await aufgeschlossen();
}
async function aufgeschlossen(){
  if(schnell.code&&schnell.code.rest<VERSUCHE){schnell.code.rest=VERSUCHE;await schnellSichern().catch(()=>{})}
  tresor.box=neuDatei=altbestand=null; code=""; regung=Date.now(); navigator.storage?.persist?.().catch(()=>{});
  document.body.classList.remove("zu"); losgehts();
}
async function mitFinger(selbst){
  if(tuerZu||!tresor.box||!schnell.finger) return;
  tuerZu=true; tuer="finger"; schloss("","Finger auflegen");
  try{const p=await fingerAbfrage(schnell.finger.id,schnell.finger.salt);schloss("","Wird geöffnet …");await oeffnen(await entnehmen(schnell.finger,await prfSchluessel(p)))}
  catch(e){if(tuer==="finger"&&tresor.box)selbst?schloss("","Gesperrt"):schloss(e.name==="NotAllowedError"?"Nicht erkannt. Nochmal oder anders öffnen.":"Das geht gerade nicht. Nimm das Passwort.")}
  finally{tuerZu=false}
}
async function mitCode(){
  tuerZu=true; schloss("","Wird geprüft …"); const c=schnell.code;
  try{
    /* der Versuch zählt schon vor dem Prüfen, Neuladen bringt also keinen zusätzlichen */
    c.rest--; await schnellSichern();
    let key; try{key=await entnehmen(c,await ableiten(code,c.salt,c.it))}catch(e){}
    code="";
    if(key) return await oeffnen(key);
    if(c.rest>0) return schloss(`Falscher Code. Noch ${c.rest} ${c.rest===1?"Versuch":"Versuche"}.`);
    await schnellAus("code"); tuer="pw"; anmeldung("Zu viele Fehlversuche. Der Zahlencode ist aus, nimm das Passwort.");
  }catch(e){code="";schloss("Das geht gerade nicht. Nimm das Passwort.")}
  finally{tuerZu=false}
}
function ziffer(z){
  if(tuerZu||tuer!=="code"||!tresor.box) return;
  code=z==="weg"?code.slice(0,-1):(code+z).slice(0,6); schloss(); $(`[data-z="${z}"]`)?.focus({preventScroll:true});
  if(code.length===6) mitCode();
}
document.addEventListener("keydown",ev=>{if(tresor.box&&tuer==="code"&&!ev.ctrlKey&&!ev.altKey&&!ev.metaKey){if(/^\d$/.test(ev.key))ziffer(ev.key);else if(ev.key==="Backspace")ziffer("weg")}});
/* beim Öffnen gleich nach dem Fingerabdruck fragen; nach dem Sperren erst beim nächsten Tippen */
function fingerStart(){
  let ruhe=false; try{ruhe=!!sessionStorage.getItem("ted-ruhe");sessionStorage.removeItem("ted-ruhe")}catch(e){}
  if(ruhe){
    schloss("","Gesperrt. Zum Öffnen tippen.");
    const f=ev=>{document.removeEventListener("click",f);if(tuer==="finger"&&!ev.target.closest("button"))mitFinger()};
    document.addEventListener("click",f);
  }else if(!document.hidden) mitFinger(true);
  else document.addEventListener("visibilitychange",()=>{if(!document.hidden&&tuer==="finger")mitFinger(true)},{once:true});
}
function anmeldung(fehler=""){
  document.body.classList.add("zu");
  if(tresor.box&&tuer!=="pw") return schloss(fehler);
  const f=`<p class="rot" role="alert">${esc(fehler)}</p>`;
  let x;
  if(tresor.box) x=`<h1>Ted</h1><form data-f="auf"><label>Passwort<input type="password" id="pw" autocomplete="current-password" required></label>${f}<button class="haupt">Öffnen</button>${schnell.finger||schnell.code?`<button type="button" data-t="schnell">Zurück</button>`:""}</form>
    <details><summary>Passwort vergessen</summary><p>Ohne Passwort kann niemand die Daten lesen, auch kein Support. Du kannst Ted leeren und danach eine Sicherung laden, deren Passwort du noch kennst.</p><button data-t="leer">Ted auf diesem Gerät leeren</button></details>`;
  else if(neuDatei) x=`<h1>Sicherung laden</h1><form data-f="datei"><label>Passwort der Sicherung<input type="password" id="pw" autocomplete="current-password" required></label>${f}<button class="haupt">Laden</button></form><button data-t="zurueck">Zurück</button>`;
  else x=`<h1>Willkommen bei Ted</h1><p>${altbestand?"Deine bisherigen Daten werden übernommen und verschlüsselt. ":""}Wähle ein Passwort. Damit werden alle Daten auf diesem Gerät verschlüsselt.</p><form data-f="neu"><label>Passwort, mindestens 8 Zeichen<input type="password" id="pw" autocomplete="new-password" minlength="8" required></label><label>Passwort wiederholen<input type="password" id="pw2" autocomplete="new-password" required></label>${f}
    <p><b>Schreibe es auf.</b> Wird es vergessen, sind die Daten verloren.</p>
    ${altbestand?`<button class="haupt" value="alt">Weiter</button>`:`<button class="haupt" value="beispiel">Mit Beispieldaten starten</button><button value="leer">Leer starten</button>`}</form>${altbestand?"":`<label class="kn">Sicherung laden<input type="file" id="tdatei" hidden></label>`}`;
  $("#inhalt").innerHTML=torBild(`<div class="karte tuer">${x}</div>`); $("#pw").focus();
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
    await neuesPasswort(pw); T={version:2,aktiv:altbestand?"2026/27":jahrName(jahrStart()),jahre:{},sperre:30};
    const art=ev.submitter?.value;
    if(altbestand) S=erneuern(altbestand); else if(art==="leer") S=jahrStart(); else beispielStand();
    await speichern();
    /* alten, unverschlüsselten Stand erst löschen, wenn der neue wirklich lesbar ist */
    if(altbestand&&!tresor.offen) try{await aufschliessen(await ablage("lies"),pw);localStorage.removeItem("ted-stand-1")}catch(e){melde("Der alte Stand blieb zur Sicherheit erhalten.",1)}
  }
  await aufgeschlossen();
});
document.addEventListener("click",async ev=>{
  const t=ev.target.closest("[data-t]")?.dataset.t, z=ev.target.closest("[data-z]")?.dataset.z;
  if(z) return ziffer(z);
  if(t==="finger") return mitFinger();
  if(t==="code"||t==="pw"||t==="schnell"){if(tuerZu&&tuer!=="finger")return;tuer=t==="schnell"?schnell.finger?"finger":"code":t;code="";abbruch?.abort();return anmeldung()}
  if(t==="zurueck"){neuDatei=null;anmeldung()}
  if(t==="leer"&&confirm("Wirklich alle Daten von Ted auf diesem Gerät löschen? Das lässt sich nicht rückgängig machen.")){await ablage("weg");await ablage("weg",null,"auto");await schnellWeg();await ablage("weg",null,"abgleich");location.reload()}
});
document.addEventListener("change",async ev=>{if(ev.target.id==="tdatei")try{neuDatei=await liesDatei(ev.target.files[0]);anmeldung()}catch(e){neuDatei=null;anmeldung("Das ist keine Sicherung von Ted.")}});
async function liesDatei(f){const x=JSON.parse(await f.text());if(x.ted!==2||!x.salt||!x.iv||!x.daten)throw new Error("Datei");return x}
function pruefeTresor(t){if(t?.version!==2||!t.jahre?.[t.aktiv]?.klassen)throw new Error("Datei");t.stand??={};for(const j in t.jahre)t.jahre[j]=erneuern(t.jahre[j]);return t}

async function start(){
  /* zwei offene Fenster würden sich gegenseitig überschreiben */
  if(navigator.locks){
    const frei=await new Promise(ja=>{const a=new AbortController(),z=setTimeout(()=>a.abort(),1500);
      navigator.locks.request("ted",{signal:a.signal},()=>{clearTimeout(z);ja(true);return new Promise(()=>{})}).catch(e=>ja(e.name!=="AbortError"))});
    if(!frei){document.body.classList.add("zu");$("#inhalt").innerHTML=torBild(`<div class="karte tuer"><h1>Ted ist schon offen</h1><p>Schließe das andere Fenster und lade diese Seite neu.</p></div>`);return}
  }
  try{tresor.box=await ablage("lies")}catch(e){document.body.classList.add("zu");$("#inhalt").innerHTML=torBild(`<div class="karte tuer"><h1>Kein Speicher</h1><p>Dieser Browser erlaubt Ted nicht, Daten zu speichern. Ist ein privates Fenster offen?</p></div>`);return}
  if(!tresor.box) try{const x=JSON.parse(localStorage.getItem("ted-stand-1"));if(x?.klassen)altbestand=x}catch(e){}
  await abglLaden();
  if(tresor.box){
    try{schnell=await ablage("lies",null,"schnell")||{}}catch(e){}
    if(schnell.box&&schnell.box!==tresor.box.salt) await schnellWeg().catch(()=>{});
    if(schnell.code&&!(schnell.code.rest>0)) await schnellAus("code").catch(()=>{});
    if(schnell.finger&&location.protocol!=="file:"&&"credentials" in navigator) tuer="finger"; else if(schnell.code) tuer="code";
  }
  anmeldung(); if(tuer==="finger") fingerStart();
}
/* Hell, Dunkel und Farbe gelten auch am Sperrbildschirm */
try{const b=JSON.parse(localStorage.getItem("ted-bild"));if(b)document.documentElement.dataset.thema=b.t}catch(e){}
if(location.protocol.startsWith("http")&&"serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
/* Vergrößerung 0 bis 3 (je 10 %), gilt nur auf diesem Gerät. Auch die Grenzen für schmale Bildschirme wachsen mit. */
let stufe=0; const grenzen=new Map(), zoom=()=>1+stufe/10;
function vergroessern(n){
  stufe=Math.max(0,Math.min(3,n|0)); try{localStorage.setItem("ted-gross",stufe)}catch(e){}
  const d=document.documentElement.style; d.zoom=stufe?zoom():""; d.setProperty("--z",zoom());
  try{for(const r of document.styleSheets[0].cssRules)if(r instanceof CSSMediaRule){if(!grenzen.has(r))grenzen.set(r,r.media.mediaText);const t=grenzen.get(r).replace(/([\d.]+)px/g,(_,p)=>p*zoom()+"px");if(t!==r.media.mediaText)r.media.mediaText=t}}catch(e){}
}
/* Animationen an oder aus, ebenfalls je Gerät; anfangs an */
let bewegt=true;
function bewegung(an){bewegt=an;try{localStorage.setItem("ted-bewegt",an?1:0)}catch(e){}document.documentElement.toggleAttribute("data-ruhe",!an)}
try{bewegung(localStorage.getItem("ted-bewegt")!=="0")}catch(e){}
/* jede zweite Zeile der Listen in der Farbe der Seite, auch nur auf diesem Gerät. Gemerkt wird nur, was von Hand eingeschaltet ist */
let streifen=false;
function zeilenfarbe(an){streifen=an;try{if(an)localStorage.setItem("ted-streifen",1);else localStorage.removeItem("ted-streifen");localStorage.removeItem("ted-zeilen")}catch(e){}document.documentElement.toggleAttribute("data-zeilen",an)}
try{zeilenfarbe(localStorage.getItem("ted-streifen")==="1")}catch(e){}
let kopfbunt=true;
function kopffarbe(an){kopfbunt=an;try{if(an)localStorage.removeItem("ted-kopf");else localStorage.setItem("ted-kopf",0)}catch(e){}document.documentElement.toggleAttribute("data-kopf",an)}
{let an=true;try{an=localStorage.getItem("ted-kopf")!=="0"}catch(e){}kopffarbe(an)}
try{vergroessern(+localStorage.getItem("ted-gross")||0)}catch(e){}
