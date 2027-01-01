/* Abgleich mehrerer Geräte über einen gewöhnlichen Ordner. Übertragen wird er von einem anderen Programm
   (iCloud Drive, Resilio Sync, FreeFileSync ...), Ted selbst schickt nichts ins Netz.
   Jedes Gerät schreibt nur seine eigene, verschlüsselte Datei. So überschreiben sich zwei Geräte nie.
   T.stand zählt je Gerät die Änderungen. Kennt ein Stand alle Änderungen des anderen, ist er neuer; sonst fragt Ted. */
"use strict";
const ABGL_NAME=/^Ted Abgleich .*\.ted$/i, ABGL_VERSION=leererStand().version;
let abgl={id:"",name:"",ordner:null,datei:"",geschrieben:"",zeit:0}, abglLauf=null, abglFrage=null, abglFehler="", abglAndere=[], abglWartet=false;
let abglGesehen={}, abglKeys={}, abglSpaeter="", abglZuletzt=0;
const abglMerken=()=>ablage("schreib",abgl,"abgleich");
async function abglLaden(){
  try{abgl={...abgl,...await ablage("lies",null,"abgleich")}}catch(e){}
  if(!abgl.id){
    const g=navigator.userAgent; abgl.id=[...zufall(4)].map(b=>b.toString(16).padStart(2,"0")).join("");
    abgl.name=/iPad/.test(g)||/Macintosh/.test(g)&&navigator.maxTouchPoints>1?"iPad":/Android/.test(g)?"Tablet":/Mac/.test(g)?"Mac":"PC";
    await abglMerken().catch(()=>{});
  }
}
/* Sicht von a auf b: "neuer" = b kennt alles aus a und mehr */
function vergleiche(a,b){
  let mehr=false, weniger=false;
  for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const x=a[k]||0,y=b[k]||0;if(x>y)mehr=true;if(y>x)weniger=true}
  return mehr&&weniger?"konflikt":weniger?"neuer":mehr?"aelter":"gleich";
}
const vereint=(a,b)=>{const o={...a};for(const k in b)o[k]=Math.max(o[k]||0,b[k]);return o};
const gleicherStand=(a,b)=>vergleiche(a,b)==="gleich";
function pruefeAbgleich(x){
  const a=x?.abgleich; if(x?.ted!==2||!x.salt||!x.iv||!x.daten||typeof a?.id!=="string"||!a.stand||typeof a.stand!=="object"||!Object.values(a.stand).every(n=>Number.isSafeInteger(n)&&n>=0)) throw new Error("Datei");
  return x;
}
async function abglPaket(){
  const stand={...T.stand}, zeit=T.zeit||Date.now(), x=await verschluesseln(T);
  return {...x,abgleich:{id:abgl.id,name:abgl.name,stand,zeit}};
}
async function schreibDatei(ordner,name,x){
  const blob=new Blob([JSON.stringify(x)],{type:"application/octet-stream"}), h=await ordner.getFileHandle(name,{create:true}), w=await h.createWritable();
  await w.write(blob); await w.close(); if((await h.getFile()).size!==blob.size) throw new Error("unvollständig");
  return blob;
}
/* gerade in Ruhe? Sonst würde ein neuer Stand mitten in eine Eingabe platzen */
const abglRuhe=()=>!kal&&!ui.entwurf&&!ui.pop&&!ui.nz&&!ui.box&&!ui.imp&&!ui.schnell&&!ui.menue&&!ui.wahl&&!abglFrage&&Date.now()-regung>4000&&!["INPUT","TEXTAREA","SELECT"].includes(document.activeElement?.tagName);
function abglFragen(art,box,text=""){abglFrage={art,box,text};zeichne()}

/* fremden Stand ganz übernehmen; false = nicht möglich oder inzwischen hier geändert */
async function uebernimm(box,plus){
  const vor=T, st=JSON.stringify(T.stand);
  const key=box.salt===b64(tresor.salt)?tresor.key:abglKeys[box.salt];
  if(!key){abglFragen("passwort",box);return false}
  let t; try{t=await mitSchluessel(box,key)}catch(e){throw new Error("Datei")}
  if(Object.values(t.jahre||{}).some(s=>s.version>ABGL_VERSION)) throw new Error("Version");
  t=pruefeTresor(t); if(!gleicherStand(t.stand,box.abgleich.stand)) throw new Error("Datei");
  while(tresor.laeuft) await new Promise(r=>setTimeout(r,20));
  if(tresor.offen||T!==vor||JSON.stringify(T.stand)!==st) return false;
  const neuesPw=box.salt!==b64(tresor.salt);
  if(plus){t.stand=vereint(T.stand,t.stand);t.stand[abgl.id]=(t.stand[abgl.id]||0)+1;t.zeit=Date.now()}
  const jahr=T.aktiv;
  T=t; S=T.jahre[T.aktiv]; if(neuesPw) Object.assign(tresor,{key,salt:vonB64(box.salt),it:+box.it});
  rueck=[]; neuRechnen(); tresor.offen=true; autoNeu=true; await schreiben();
  if(neuesPw) await schnellWeg();
  const leer=()=>{ui.key=ui.g=ui.ber=ui.lst=ui.lz=ui.pinsel=ui.w=ui.pop=ui.detail=null;zeichne(1)};
  if(jahr!==T.aktiv) leer(); else try{zeichne()}catch(e){leer()}
  melde("Neuer Stand von "+box.abgleich.name+" übernommen."+(neuesPw?" Ab jetzt gilt das Passwort von dort.":""),1);
  return true;
}
function abgleichen(gleich){return abglLauf??=abglArbeit(gleich).finally(()=>{abglLauf=null;abglZuletzt=Date.now();abglZeigen()})}
async function abglArbeit(gleich){
  if(!T||!abgl.ordner||abglWartet) return;
  const o=abgl.ordner, t0=T;
  try{
    if(await o.queryPermission({mode:"readwrite"})!=="granted") throw new DOMException("","NotAllowedError");
    const A=[]; let kaputt=0;
    for await(const [name,h] of o.entries()){
      if(h.kind!=="file"||!ABGL_NAME.test(name)||name===abgl.datei) continue;
      try{
        const f=await h.getFile(), k=f.lastModified+"|"+f.size;
        if(abglGesehen[name]?.k!==k) abglGesehen[name]={k,x:pruefeAbgleich(JSON.parse(await f.text()))};
        A.push(abglGesehen[name].x);
      }catch(e){kaputt++}
    }
    if(T!==t0) return;
    abglAndere=A.filter(x=>x.abgleich.id!==abgl.id).map(x=>({name:x.abgleich.name,zeit:x.abgleich.zeit}));
    abglFehler=kaputt?"Eine Datei ist noch nicht vollständig übertragen. Ted versucht es gleich noch einmal.":"";
    for(const x of A.sort((a,b)=>b.abgleich.zeit-a.abgleich.zeit)){
      const v=vergleiche(T.stand,x.abgleich.stand), q=abglFrage?.box;
      if(v!=="neuer"&&v!=="konflikt") continue;
      /* während der Rückfrage hat das andere Gerät weitergearbeitet: dann gilt dessen neuester Stand */
      if(q&&q.abgleich.id===x.abgleich.id&&vergleiche(q.abgleich.stand,x.abgleich.stand)==="neuer"){abglFrage.box=x;if(abglFrage.art==="konflikt")zeichne()}
      if(abglFrage||!gleich&&!abglRuhe()) continue;
      if(gleich!==2&&abglSpaeter===JSON.stringify(x.abgleich.stand)) continue; /* „Später“ gewählt */
      if(v==="neuer"){if(!await uebernimm(x))break}else abglFragen("konflikt",x);
    }
    const st=JSON.stringify(T.stand);
    if(st!==abgl.geschrieben){
      if(tresor.offen||tresor.laeuft) return;
      await schreibDatei(o,abgl.datei,await abglPaket()); abgl.geschrieben=st;
    }
    abgl.zeit=Date.now(); await abglMerken().catch(()=>{});
  }catch(e){
    abglFehler={NotAllowedError:"Ted darf nicht mehr in den Ordner schreiben.",NotFoundError:"Der Ordner ist nicht mehr da.",QuotaExceededError:"Der Speicher ist voll."}[e.name]||{Version:"Auf dem anderen Gerät läuft ein neueres Ted. Lade diese Seite einmal mit Internet neu.",Datei:"Die Datei eines anderen Geräts ist beschädigt."}[e.message]||"Der Abgleich hat nicht geklappt.";
  }
}
setInterval(()=>{if(!T||!abgl.ordner||document.hidden||abglLauf)return;
  const neu=JSON.stringify(T.stand)!==abgl.geschrieben&&Date.now()-(T.zeit||0)>3000, pause=Date.now()-abglZuletzt;
  if(neu&&pause>4000||pause>15000) abgleichen()},2000);
document.addEventListener("visibilitychange",()=>{if(T)abgleichen()});

/* Einstellungen */
const abglSauber=s=>s.replace(/[^\p{L}\p{N} _-]/gu,"").trim().slice(0,20);
async function abglOrdner(){
  const name=abglSauber($("#agn")?.value||abgl.name); if(!name) return melde("Gib dem Gerät einen Namen.",1);
  let o; try{o=await showDirectoryPicker({id:"tedabgleich",mode:"readwrite",startIn:"documents"})}catch(e){if(e.name!=="AbortError")melde("Dieser Ordner geht nicht. Lege einen eigenen Ordner an, z. B. Ted.",1);return}
  if(abglLauf) await abglLauf; await abglVerbinden(o,name);
}
async function abglVerbinden(o,name){
  /* Daten von vor dem Abgleich bekommen eine Nummer, sonst gälten sie als leer und würden still ersetzt */
  if(!Object.keys(T.stand).length) await speichern();
  Object.assign(abgl,{ordner:o,name,datei:`Ted Abgleich ${name} ${abgl.id}.ted`,geschrieben:"",zeit:0}); abglGesehen={}; abglSpaeter=""; await abglMerken();
  await abgleichen(2); zeichne(); if(!abglFehler&&!abglFrage) melde("Abgleich ist eingeschaltet.",1);
}
async function abglAus(){if(abglLauf)await abglLauf;Object.assign(abgl,{ordner:null,datei:"",geschrieben:"",zeit:0});abglFehler="";abglAndere=[];await abglMerken();zeichne()}
async function abglHolen(f){
  let x; try{x=pruefeAbgleich(JSON.parse(await f.text()))}catch(e){return melde("Das ist keine Abgleich-Datei von Ted.",1)}
  if(!Object.keys(T.stand).length) await speichern();
  const v=vergleiche(T.stand,x.abgleich.stand);
  if(v==="gleich") return melde("Beide Geräte haben denselben Stand.",1);
  if(v==="aelter") return melde("Dieses Gerät ist schon neuer. Es wurde nichts geändert.",1);
  if(v==="konflikt") return abglFragen("konflikt",x);
  try{if(!await uebernimm(x)&&!abglFrage)melde("Das hat nicht geklappt. Versuche es noch einmal.",1)}catch(e){melde(e.message==="Version"?"Auf dem anderen Gerät läuft ein neueres Ted.":"Die Datei ist beschädigt.",1)}
}
/* Rückfrage beantworten. Der verworfene Stand bleibt als Sicherungsdatei erhalten. */
async function abglWaehle(wer){
  if(!abglFrage) return;
  if(abglLauf) await abglLauf; await abgleichen(1);
  const x=abglFrage?.box; if(!x) return;
  const dort=wer==="dort";
  if(dort&&x.salt!==b64(tresor.salt)&&!abglKeys[x.salt]) return abglFragen("passwort",x);
  try{
    const weg=dort?await abglPaket():x, n=`Ted Sicherung ${abglSauber(weg.abgleich.name)} ${heute()} ${new Date().toTimeString().slice(0,8).replaceAll(":","-")}.ted`;
    if(abgl.ordner) await schreibDatei(abgl.ordner,n,weg); else datei(n,new Blob([JSON.stringify(weg)],{type:"application/octet-stream"}));
    abglFrage=null;
    if(dort){if(!await uebernimm(x,1)&&!abglFrage)melde("Hier wurde gerade noch etwas geändert. Bitte noch einmal wählen.",1)}
    else{T.stand=vereint(T.stand,x.abgleich.stand);await speichern();zeichne();melde("Der Stand von diesem Gerät gilt.",1)}
  }catch(e){abglFrage=null;zeichne();melde("Das hat nicht geklappt, es wurde nichts ersetzt.",1)}
  abgleichen();
}
async function abglPasswort(){
  const x=abglFrage?.box, pw=$("#agp")?.value; if(!x||!pw) return;
  try{abglKeys[x.salt]=(await aufschliessen(x,pw)).key}catch(e){return abglFragen("passwort",x,"Das Passwort stimmt nicht.")}
  abglFrage=null;
  const v=vergleiche(T.stand,x.abgleich.stand);
  if(v==="konflikt") return abglFragen("konflikt",x);
  zeichne(); try{if(v==="neuer")await uebernimm(x)}catch(e){melde("Die Datei ist beschädigt.",1)}
  abgleichen();
}
const abglZeit=z=>{const d=new Date(z);return `${d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})}, ${d.toTimeString().slice(0,5)} Uhr`};
function abglFenster(){
  const {art,box,text}=abglFrage, a=box.abgleich;
  return `<div class="decke dunkler ganz"></div><div class="fenster ganz" role="dialog" aria-label="Abgleich"><h2>${art==="passwort"?"Passwort von "+esc(a.name):"Welcher Stand soll gelten?"}</h2>`+(art==="passwort"
    ?`<p>Der Stand von <b>${esc(a.name)}</b> hat ein anderes Ted-Passwort. Gib es einmal ein.</p><div class="zeile"><input type="password" id="agp" aria-label="Passwort von ${esc(a.name)}" autocomplete="off">${kn("abglPw","Weiter",{},"haupt")}${kn("abglSpaeter","Später")}</div><p class="rot" role="alert">${esc(text)}</p>`
    :`<p>Auf beiden Geräten wurde etwas geändert.</p><div class="stand2">${kn("abglWahl",`<b>Dieses Gerät</b><span>${esc(abgl.name)}<br>${T.zeit?abglZeit(T.zeit):""}</span>`,{w:"hier"})}${kn("abglWahl",`<b>Anderes Gerät</b><span>${esc(a.name)}<br>${abglZeit(a.zeit)}</span>`,{w:"dort"})}</div><p class="leise">Der andere Stand wird als Sicherungsdatei aufgehoben.</p><div class="zeile" style="margin:0"><span class="lueck"></span>${kn("abglSpaeter","Später")}</div>`)+"</div>";
}
const abglStatus=()=>abglFehler?`<span class="rot">${esc(abglFehler)}</span> ${kn("abglJetzt","Noch einmal versuchen",{},"vs")}`:`Zuletzt abgeglichen: <b>${abgl.zeit?abglZeit(abgl.zeit):"noch nie"}</b><br>${abglAndere.length?"Andere Geräte: "+abglAndere.map(a=>`<b>${esc(a.name)}</b> (${abglZeit(a.zeit)})`).join(", "):"Noch kein anderes Gerät in diesem Ordner."}`;
function abglZeigen(){const e=$("#agst");if(e&&T)e.innerHTML=abglStatus()}
const abglKarte=()=>`<div class="karte"><h2>Mehrere Geräte</h2>`+(abgl.ordner
  ?`<p>Dieses Gerät: <b>${esc(abgl.name)}</b><br>Ordner: <b>${esc(abgl.ordner.name)}</b></p><p id="agst">${abglStatus()}</p><div class="zeile" style="margin:0">${kn("abglJetzt","Jetzt abgleichen",{},"haupt")}${kn("abglAus","Ausschalten")}</div>`
  :`<p>Ted gleicht sich über einen Ordner ab, den iCloud Drive, Resilio Sync oder FreeFileSync auf deine Geräte überträgt. Alles darin ist verschlüsselt.</p>${ordnerGeht?`<div class="zeile"><label>Name dieses Geräts <input id="agn" maxlength="20" value="${esc(abgl.name)}" style="width:160px"></label>${kn("abglOrdner","Ordner wählen",{},"haupt")}</div>`:'<p>Dieser Browser kann keinen Ordner auswählen. Hier geht es mit einzelnen Dateien.</p>'}
  <div class="zeile"><span class="lab">Von Hand</span>${kn("abglDatei","Stand speichern")}<label class="kn">Stand holen<input type="file" data-c="abglDatei" hidden></label></div><p class="leise" style="margin:0">Arbeite auf einem Gerät nach dem anderen. Wurde auf beiden etwas geändert, fragt Ted, welcher Stand gilt.</p>`)+"</div>";
