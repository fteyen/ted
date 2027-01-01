/* Schüler aus einer Excel-Datei einlesen, z. B. aus einem eigenen Export von SchILD.
   Gelesen wird nur auf dem Gerät. Ted übernimmt ID, Nachname, Vorname, Geschlecht, Geburtsdatum und Klasse, alle anderen Spalten bleiben außen vor.
   Die ID steht danach als s.nr beim Schüler, daran erkennt Ted ihn beim nächsten Einlesen wieder. */
"use strict";
async function xlsxLesen(puffer){
  const u=new Uint8Array(puffer), v=new DataView(puffer);
  if(u[0]===0xD0&&u[1]===0xCF) throw new Error("Das ist eine alte Excel-Datei oder sie hat ein Passwort. Speichere sie in Excel ohne Passwort als .xlsx.");
  let e=u.length-22; while(e>=0&&v.getUint32(e,true)!==0x06054b50) e--;
  if(e<0) throw new Error("Das ist keine Excel-Datei (.xlsx).");
  const teile={}, tx=new TextDecoder(); let p=v.getUint32(e+16,true);
  for(let i=v.getUint16(e+10,true);i>0;i--){
    const n=v.getUint16(p+28,true); teile[tx.decode(u.subarray(p+46,p+46+n))]={art:v.getUint16(p+10,true),lang:v.getUint32(p+20,true),ort:v.getUint32(p+42,true)};
    p+=46+n+v.getUint16(p+30,true)+v.getUint16(p+32,true);
  }
  const hol=async name=>{
    const t=teile[name]; if(!t) return null;
    const a=t.ort+30+v.getUint16(t.ort+26,true)+v.getUint16(t.ort+28,true), d=u.slice(a,a+t.lang);
    return new DOMParser().parseFromString(tx.decode(t.art?await strom(d,new DecompressionStream("deflate-raw")):d),"application/xml");
  };
  const alle=(x,n)=>x?[...x.getElementsByTagNameNS("*",n)]:[], text=x=>alle(x,"t").filter(t=>t.parentNode.localName!=="rPh").map(t=>t.textContent).join("");
  const worte=alle(await hol("xl/sharedStrings.xml"),"si").map(text), ziel={};
  for(const x of alle(await hol("xl/_rels/workbook.xml.rels"),"Relationship")){const t=x.getAttribute("Target");ziel[x.getAttribute("Id")]=t.startsWith("/")?t.slice(1):"xl/"+t}
  const blaetter=[];
  for(const b of alle(await hol("xl/workbook.xml"),"sheet")){
    const id=[...b.attributes].find(a=>a.localName==="id"&&a.name!=="id")?.value, x=await hol(ziel[id]), Z=[];
    for(const z of alle(x,"row")){
      const o=[]; let i=0;
      for(const c of alle(z,"c")){
        const r=/^[A-Z]+/.exec(c.getAttribute("r")||""); if(r) i=[...r[0]].reduce((n,q)=>n*26+q.charCodeAt(0)-64,0)-1;
        const t=c.getAttribute("t"), w=alle(c,"v")[0]?.textContent??"";
        o[i++]=(t==="s"?worte[+w]??"":t==="inlineStr"?text(c):t==="e"?"":w).replace(/\s+/g," ").trim();
      }
      if(o.some(Boolean)) Z.push(Array.from(o,q=>q||""));
    }
    if(Z.length) blaetter.push({name:b.getAttribute("name"),zeilen:Z});
  }
  if(!blaetter.length) throw new Error("In der Datei steht nichts.");
  return blaetter;
}
/* welche Spalte ist was? Überschriften ohne Leerzeichen und Sonderzeichen verglichen, das Treffendste zuerst */
const EINSPALTEN={id:["id","schuelerid","internenummer","interneid","interneidnummer","idnummer","schildid","guid","schuelernummer","schuelernr"],
  nach:["nachname","familienname","zuname","schuelernachname","schuelername","name"],vor:["vorname","rufname","schuelervorname","vornamen","allevornamen"],gs:["geschlecht","gender","geschl","sex"],geb:["geburtsdatum","geburtstag","gebdatum","gebdat","geboren","geborenam"],kl:["klasse","klassenbezeichnung","aktuelleklasse","schuelerklasse","klassenname","klassekurz"]};
const EINNAME={id:"ID",nach:"Nachname",vor:"Vorname",gs:"Geschlecht",geb:"Geburtsdatum",kl:"Klasse"};
/* Excel speichert ein Datum als Zahl der Tage seit 1899, sonst steht es als Text da */
function einGeb(t=""){
  if(/^\d{4,5}(\.\d+)?$/.test(t)) return plus("1899-12-30",Math.floor(+t));
  let m=/^(\d{4})-(\d\d)-(\d\d)/.exec(t); if(!m){m=/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4}|\d\d)\b/.exec(t);if(m)m=[0,m[3].length===2?"20"+m[3]:m[3],m[2].padStart(2,"0"),m[1].padStart(2,"0")]}
  if(!m) return ""; const d=m.slice(1).join("-"), x=new Date(d+"T12:00"); return isNaN(x)||x.getDate()!==+m[3]?"":d;
}
/* m, männlich oder Schlüssel 3 der amtlichen Schuldaten; w, weiblich oder 4; d, divers oder 5 */
const einGs=t=>({m:"m",j:"m",3:"m",w:"w",f:"w",4:"w",d:"d",5:"d"})[glatt(t||"")[0]]||"";
const glatt=t=>String(t).toLowerCase().replace(/ä/g,"ae").replace(/ö/g,"oe").replace(/ü/g,"ue").replace(/ß/g,"ss").replace(/[^a-z0-9]/g,"");
function einSpalten(z){const k=z.map(glatt),o={};for(const f in EINSPALTEN){const w=EINSPALTEN[f].find(w=>k.includes(w));o[f]=w?k.indexOf(w):-1}return o}
function einKopf(blaetter){
  for(const b of blaetter) for(let i=0;i<Math.min(20,b.zeilen.length);i++){const sp=einSpalten(b.zeilen[i]);if(sp.nach>=0&&(sp.vor>=0||sp.kl>=0)) return {kopf:b.zeilen[i],zeilen:b.zeilen.slice(i+1),sp}}
  /* nichts erkannt: das Blatt mit den meisten Zeilen, der Nutzer wählt die Spalten */
  const b=blaetter.reduce((a,x)=>x.zeilen.length>a.zeilen.length?x:a); return {kopf:b.zeilen[0],zeilen:b.zeilen.slice(1),sp:{id:-1,nach:-1,vor:-1,gs:-1,geb:-1,kl:-1}};
}
/* 05A, 5 a und 5a sind dieselbe Klasse */
const klName=k=>k.replace(/\s+/g,"").replace(/^0+(?=\d)/,"").replace(/^(\d+)([A-Z])$/,(x,a,b)=>a+b.toLowerCase());
const glattName=s=>glatt(s.nach)+"|"+glatt(s.vor);
function einPlan(){
  const E=ui.ein,{sp}=E,K=new Map(),doppelt=new Set(); let ohne=0;
  if(sp.nach<0) return {K,ohne};
  const inTed=S.klassen.flatMap(k=>k.schueler.map(s=>({k,s}))), perNr=new Map(inTed.filter(x=>x.s.nr).map(x=>[x.s.nr,x]));
  for(const z of E.zeilen){
    const roh=z[sp.nach]||"", n=sp.vor<0?(roh?nameAus(roh):{nach:"",vor:""}):{nach:roh,vor:z[sp.vor]||"–"}, nr=sp.id<0?"":z[sp.id]||"", kl=klName(sp.kl<0?E.ohneKl||"":z[sp.kl]||"");
    if(!n.nach) continue; if(!kl){ohne++;continue}
    const q=nr||kl+"|"+glattName(n); if(doppelt.has(q)) continue; doppelt.add(q);
    const g=kl.toLowerCase(); if(!K.has(g)){const ziel=S.klassen.find(k=>klName(k.name).toLowerCase()===g);K.set(g,{g,name:ziel?.name||kl,ziel,neu:[],da:[],kommt:[],gesehen:new Set()})}
    const x=K.get(g), alt=(nr&&perNr.get(nr))||inTed.find(a=>a.k===x.ziel&&!x.gesehen.has(a.s.id)&&(!nr||!a.s.nr)&&glattName(a.s)===glattName(n)), e={...n,nr,gs:sp.gs<0?"":einGs(z[sp.gs]),geb:sp.geb<0?"":einGeb(z[sp.geb]),alt:alt?.s,aus:alt?.k};
    if(alt) x.gesehen.add(alt.s.id);
    (alt?alt.k===x.ziel?x.da:x.kommt:x.neu).push(e);
  }
  for(const x of K.values()) x.fehlt=x.ziel?x.ziel.schueler.filter(s=>!x.gesehen.has(s.id)):[];
  return {K:new Map([...K].sort((a,b)=>a[1].name.localeCompare(b[1].name,"de",{numeric:true}))),ohne};
}
async function einDatei(f){
  try{
    const b=await xlsxLesen(await f.arrayBuffer()), faech=Object.fromEntries([...new Set(S.gruppen.map(g=>g.fach))].map(n=>[n,1]));
    ui.ein={datei:f.name,...einKopf(b),wahl:{},fach:faech,ohneKl:""}; einVorwahl();
  }catch(e){ui.ein=null;melde(/Excel|Datei/.test(e.message)?e.message:"Die Datei konnte nicht gelesen werden.",1)}
  zeichne(1);
}
/* angehakt sind Klassen, die es in Ted schon gibt, bei wenigen Klassen alle */
function einVorwahl(){const {K}=einPlan(),L=[...K.values()],da=L.some(x=>x.ziel);ui.ein.wahl=Object.fromEntries(L.map(x=>[x.g,da?!!x.ziel:L.length<=6]))}
function einUebernehmen(){
  const E=ui.ein,L=[...einPlan().K.values()].filter(x=>E.wahl[x.g]), fach=Object.keys(E.fach).filter(f=>E.fach[f]);
  if(!L.length) return melde("Wähle zuerst mindestens eine Klasse aus.",1);
  if(L.some(x=>!x.ziel)&&!fach.length) return melde("Wähle für die neuen Klassen mindestens ein Fach aus.",1);
  let neu=0,kommt=0,anders=0;
  aendern(()=>{
    for(const x of L){
      let k=x.ziel; if(!k){k={id:"k"+S.nr++,name:x.name,schueler:[]};S.klassen.push(k);for(const f of fach){S.gewicht[f]??=50;S.gruppen.push({id:"g"+S.nr++,kl:k.id,fach:f,raum:""})}}
      const setz=(s,e)=>{if(s.nach!==e.nach||s.vor!==e.vor)anders++;s.nach=e.nach;s.vor=e.vor;if(e.nr)s.nr=e.nr;if(e.gs)s.gs=e.gs;if(e.geb)s.geb=e.geb};
      for(const e of x.da) setz(e.alt,e);
      for(const e of x.kommt){e.aus.schueler=e.aus.schueler.filter(s=>s!==e.alt);setz(e.alt,e);k.schueler.push(e.alt);kommt++}
      for(const e of x.neu){const s={id:"s"+S.nr++,nach:e.nach,vor:e.vor};if(e.nr)s.nr=e.nr;if(e.gs)s.gs=e.gs;if(e.geb)s.geb=e.geb;k.schueler.push(s);neu++}
      k.schueler.sort(nachName);
    }
    S.klassen.sort((a,b)=>a.name.localeCompare(b.name,"de",{numeric:true}));
  },[neu+" Schüler neu",kommt&&kommt+" in andere Klasse gewechselt",anders&&anders+" Namen geändert"].filter(Boolean).join(", ")+".");
  ui.ein=null; zeichne(1); return [neu,kommt,anders];
}
function einKarte(){
  const E=ui.ein, knopf=t=>`<label class="kn${E?"":" haupt"}">${t}<input type="file" accept=".xlsx" data-c="einDatei" hidden></label>`;
  if(!E) return `<div class="karte"><div class="zeile"><h2>Schüler aus Excel einlesen</h2><span class="lueck"></span>${knopf("Datei wählen")}</div><p class="leise" style="margin:0">Zum Beispiel ein eigener Export aus SchILD als .xlsx. Ted übernimmt nur ID, Name, Geschlecht, Geburtsdatum und Klasse. Du siehst vor dem Übernehmen, was sich ändert.</p></div>`;
  const {K,ohne}=einPlan(), L=[...K.values()], neue=L.some(x=>!x.ziel&&E.wahl[x.g]), an=L.filter(x=>E.wahl[x.g]), namen=(t,A,f)=>A.length?`<br><span class="leise">${t}: ${A.map(f||(s=>esc(s.nach+", "+s.vor))).join("; ")}</span>`:"";
  return `<div class="karte"><div class="zeile"><h2>Schüler aus Excel einlesen</h2><span class="leise">${esc(E.datei)} · ${E.zeilen.length} Zeilen</span><span class="lueck"></span>${knopf("Andere Datei")}</div>
  <div class="zeile">${Object.keys(EINNAME).map(f=>`<label>${EINNAME[f]} <select data-c="einSp" data-f="${f}" aria-label="Spalte für ${EINNAME[f]}">${opt("-1",f==="nach"?"Bitte wählen":f==="vor"?"steht beim Nachnamen":"keine Spalte",String(E.sp[f]))}${E.kopf.map((k,i)=>opt(String(i),k||"Spalte "+spalte(i),String(E.sp[f]))).join("")}</select></label>`).join("")}</div>
  ${E.sp.kl<0&&E.sp.nach>=0?`<div class="zeile"><label>Alle gehören zur Klasse <input data-c="einName" data-k="ekl" value="${esc(E.ohneKl)}" placeholder="z. B. 8a" style="width:110px"></label></div>`:""}
  ${E.sp.id<0&&E.sp.nach>=0?'<p class="leise">Ohne ID erkennt Ted die Schüler nur am Namen wieder.</p>':""}
  ${L.length?`<table class="ein"><thead><tr><th>Klasse</th><th>In der Datei</th><th class="l">Änderungen</th></tr></thead><tbody>${L.map(x=>{const um=x.da.filter(e=>e.alt.nach!==e.nach||e.alt.vor!==e.vor);return `<tr><td><label><input type="checkbox" data-c="einKl" data-kl="${esc(x.g)}"${E.wahl[x.g]?" checked":""}> <b>${esc(x.name)}</b></label></td><td>${x.da.length+x.kommt.length+x.neu.length}</td><td class="l text">${[!x.ziel&&"Klasse ist neu",x.neu.length&&x.neu.length+" Schüler neu",x.da.length&&x.da.length+" schon in Ted"].filter(Boolean).join(" · ")}${x.ziel?namen("Neu",x.neu):""}${namen("Wechselt hierher",x.kommt,e=>esc(e.nach+", "+e.vor+" aus "+e.aus.name))}${namen("Name geändert",um,e=>esc(e.alt.nach+", "+e.alt.vor+" → "+e.nach+", "+e.vor))}${namen("Nicht in der Datei, bleibt in Ted",x.fehlt)}</td></tr>`}).join("")}</tbody></table>`:E.sp.nach<0?'<p class="rot">Ted erkennt die Spalten nicht. Wähle oben aus, wo Nachname, Vorname und Klasse stehen.</p>':""}
  ${ohne&&E.sp.kl>=0?`<p class="leise">${ohne===1?"1 Zeile ohne Klasse wird":ohne+" Zeilen ohne Klasse werden"} übersprungen.</p>`:""}
  ${neue?`<div class="zeile"><span class="lab">Fächer der neuen Klassen</span>${faecher().map(f=>`<label><input type="checkbox" data-c="einFach" data-f="${esc(f)}"${E.fach[f]?" checked":""}> ${esc(f)}</label>`).join("")}</div>`:""}
  <div class="zeile" style="margin:10px 0 0"><button data-a="einUeb" class="haupt"${an.length?"":" disabled"}>${an.length===1?"1 Klasse":an.length+" Klassen"} übernehmen</button>${kn("einZu","Abbrechen")}</div></div>`;
}
