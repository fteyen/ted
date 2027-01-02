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
  nach:["nachname","familienname","zuname","schuelernachname","schuelername","name"],vor:["vorname","rufname","schuelervorname","vornamen","allevornamen"],gs:["geschlecht","gender","geschl","sex"],geb:["geburtsdatum","geburtstag","gebdatum","gebdat","geboren","geborenam"],kl:["klasse","klassenbezeichnung","aktuelleklasse","schuelerklasse","klassenname","klassekurz"],
  kurs:["kurs","kursbezeichnung","kursname","kurskurz","kurskuerzel","lerngruppe"]};
const EINNAME={id:"ID",nach:"Nachname",vor:"Vorname",gs:"Geschlecht",geb:"Geburtsdatum",kl:"Klasse",kurs:"Kurs"};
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
  const b=blaetter.reduce((a,x)=>x.zeilen.length>a.zeilen.length?x:a); return {kopf:b.zeilen[0],zeilen:b.zeilen.slice(1),sp:{id:-1,nach:-1,vor:-1,gs:-1,geb:-1,kl:-1,kurs:-1}};
}
/* 05A, 5 a und 5a sind dieselbe Klasse */
const klName=k=>k.replace(/\s+/g,"").replace(/^0+(?=\d)/,"").replace(/^(\d+)([A-Z])$/,(x,a,b)=>a+b.toLowerCase());
const glattName=s=>glatt(s.nach)+"|"+glatt(s.vor);
/* ---------- Kurse ---------- */
const klFolge=(a,b)=>a.name.localeCompare(b.name,"de",{numeric:true}), jahrgang=t=>parseInt(t)||0;
/* das Fach aus dem Kürzel, z. B. 09TC: Technik */
const KURSFACH={TC:"Technik",TE:"Technik",IF:"Informatik",IN:"Informatik",BI:"Biologie",CH:"Chemie",PH:"Physik",KU:"Kunst",MU:"Musik",SP:"Sport",FS:"Französisch",FR:"Französisch",F:"Französisch",EK:"Erdkunde",GE:"Geschichte",PK:"Politik",PO:"Politik",SW:"Politik",HW:"Hauswirtschaft",WI:"Wirtschaft",D:"Deutsch",M:"Mathematik",E:"Englisch"};
const kursFach=n=>{const k=/^\d{1,2}\s*-?\s*([a-z]+)/i.exec(n.trim())?.[1].toUpperCase();return k?KURSFACH[k]||KURSFACH[k.slice(0,2)]||"":""};
const kursFaecher=()=>[...new Set([...faecher(),...FACHFARBEN.map(x=>x[2])])].sort((a,b)=>a.localeCompare(b,"de"));
function kursAnlegen(name,fach){
  const k={id:"k"+S.nr++,name,kurs:true,mit:[],schueler:[]}; S.klassen.push(k); S.gewicht[fach]??=FACHFARBEN.find(x=>x[2]===fach)?.[3]??50;
  S.gruppen.push({id:"g"+S.nr++,kl:k.id,fach,raum:""}); return k;
}
/* „Muster, Mia, 9a“ */
function kursZeile(z){const t=z.split(/[,;\t]/).map(x=>x.trim()),kl=t.length>1&&/^0?\d{1,2}\s?[a-z]$/i.test(t.at(-1))?klName(t.pop()):"";return {...nameAus(t.length>1?t.join(", "):t[0]),kl}}
/* dieselbe Person in Ted: an der ID, sonst am Namen in derselben Klasse oder, ohne Klasse, eindeutig im Jahrgang */
function schonInTed(e,name){
  const A=S.klassen.flatMap(k=>k.schueler.map(s=>({k,s}))), nr=e.nr&&A.find(a=>a.s.nr===e.nr); if(nr) return nr.s;
  const N=A.filter(a=>glattName(a.s)===glattName(e)&&!(e.nr&&a.s.nr)&&(e.kl?klName(a.k.kurs?a.s.kl||"":a.k.name).toLowerCase()===e.kl.toLowerCase():jahrgang(a.k.name)===jahrgang(name)));
  return N.length===1?N[0].s:null;
}
function kursDazu(k,e){
  const s=e.alt||schonInTed(e,k.name);
  if(s){if(!leute(k).includes(s))(k.mit??=[]).push(s.id);return s}
  const n={id:"s"+S.nr++,nach:e.nach,vor:e.vor};for(const f of ["kl","nr","gs","geb"])if(e[f])n[f]=e[f];k.schueler.push(n);return n;
}
/* unter der Schülerliste eines Kurses: Schüler aus deinen Klassen desselben Jahrgangs antippen */
function kursWahl(k){
  const Q=S.klassen.filter(q=>!q.kurs&&jahrgang(q.name)===jahrgang(k.name)), da=new Set(leute(k).map(s=>s.id));
  return Q.length?Q.map(q=>{const L=q.schueler.filter(s=>!da.has(s.id));return `<div class="kwahl"><div class="zeile"><b>Aus ${esc(q.name)} dazunehmen</b>${L.length?kn("kursAlle","Alle "+L.length,{kl:k.id,aus:q.id}):'<span class="leise">alle sind im Kurs</span>'}</div>${L.map(s=>kn("kursMit","+ "+esc(s.nach+", "+s.vor),{kl:k.id,sid:s.id},"kl")).join("")}</div>`}).join(""):'<p class="leise">Aus diesem Jahrgang hast du keine Klasse in Ted. Trage die Schüler unten ein oder lies sie aus Excel ein.</p>';
}
const fachWahl=(c,wert,leer)=>`<select ${c} aria-label="Fach des Kurses">${opt("",leer,wert)}${kursFaecher().map(f=>opt(f,f,wert)).join("")}</select>`;
const kursKarte=()=>`<div class="karte"><h2>Neuer Kurs</h2><p class="leise">Ein Kurs hat Schüler aus mehreren Klassen eines Jahrgangs. Wer schon in einer deiner Klassen ist, wird nicht doppelt angelegt.</p><div class="zeile"><input id="nu-name" placeholder="Kurs, z. B. 09TC" aria-label="Kurs">${fachWahl('id="nu-fach"',"","Fach nach Kürzel")}</div><textarea id="nu-liste" rows="5" placeholder="Ein Schüler je Zeile: Nachname, Vorname, Klasse" aria-label="Schülerliste des Kurses"></textarea><div class="zeile" style="margin:10px 0 0">${kn("kursNeu","Kurs anlegen",{},"haupt")}</div></div>`;
/* Kurse aus der Datei: niemand verlässt dabei seine Klasse */
function kursPlan(){
  const E=ui.ein,{sp}=E,K=new Map(),doppelt=new Set(); let ohne=0;
  if(sp.nach<0) return {K,ohne};
  for(const z of E.zeilen){
    const roh=z[sp.nach]||"", n=sp.vor<0?(roh?nameAus(roh):{nach:"",vor:""}):{nach:roh,vor:z[sp.vor]||"–"}, name=(sp.kurs<0?E.ohneKl||"":z[sp.kurs]||"").trim();
    if(!n.nach) continue; if(!name){ohne++;continue}
    const e={...n,nr:sp.id<0?"":z[sp.id]||"",kl:klName(sp.kl<0?"":z[sp.kl]||""),gs:sp.gs<0?"":einGs(z[sp.gs]),geb:sp.geb<0?"":einGeb(z[sp.geb])}, g=klName(name).toLowerCase(), q=g+"|"+(e.nr||e.kl+"|"+glattName(n));
    if(doppelt.has(q)) continue; doppelt.add(q);
    if(!K.has(g)){const ziel=S.klassen.find(k=>k.kurs&&klName(k.name).toLowerCase()===g);K.set(g,{g,name:ziel?.name||name,ziel,neu:[],da:[],kommt:[],gesehen:new Set()})}
    const x=K.get(g), s=schonInTed(e,name); e.alt=s; if(s)x.gesehen.add(s.id);
    (!s?x.neu:x.ziel&&leute(x.ziel).includes(s)?x.da:x.kommt).push(e);
  }
  for(const x of K.values()) x.fehlt=x.ziel?leute(x.ziel).filter(s=>!x.gesehen.has(s.id)):[];
  return {K:new Map([...K].sort((a,b)=>klFolge(a[1],b[1]))),ohne};
}
function einPlan(){
  if(ui.ein.art==="kurs") return kursPlan();
  const E=ui.ein,{sp}=E,K=new Map(),doppelt=new Set(); let ohne=0;
  if(sp.nach<0) return {K,ohne};
  const inTed=S.klassen.flatMap(k=>k.schueler.map(s=>({k,s}))), perNr=new Map(inTed.filter(x=>x.s.nr).map(x=>[x.s.nr,x]));
  for(const z of E.zeilen){
    const roh=z[sp.nach]||"", n=sp.vor<0?(roh?nameAus(roh):{nach:"",vor:""}):{nach:roh,vor:z[sp.vor]||"–"}, nr=sp.id<0?"":z[sp.id]||"", kl=klName(sp.kl<0?E.ohneKl||"":z[sp.kl]||"");
    if(!n.nach) continue; if(!kl){ohne++;continue}
    const q=nr||kl+"|"+glattName(n); if(doppelt.has(q)) continue; doppelt.add(q);
    const g=kl.toLowerCase(); if(!K.has(g)){const ziel=S.klassen.find(k=>!k.kurs&&klName(k.name).toLowerCase()===g);K.set(g,{g,name:ziel?.name||kl,ziel,neu:[],da:[],kommt:[],gesehen:new Set()})}
    const x=K.get(g), alt=(nr&&perNr.get(nr))||inTed.find(a=>(a.k===x.ziel||a.k.kurs&&klName(a.s.kl||"").toLowerCase()===g)&&!x.gesehen.has(a.s.id)&&(!nr||!a.s.nr)&&glattName(a.s)===glattName(n)), e={...n,nr,gs:sp.gs<0?"":einGs(z[sp.gs]),geb:sp.geb<0?"":einGeb(z[sp.geb]),alt:alt?.s,aus:alt?.k};
    if(alt) x.gesehen.add(alt.s.id);
    (alt?alt.k===x.ziel?x.da:x.kommt:x.neu).push(e);
  }
  for(const x of K.values()) x.fehlt=x.ziel?x.ziel.schueler.filter(s=>!x.gesehen.has(s.id)):[];
  return {K:new Map([...K].sort((a,b)=>a[1].name.localeCompare(b[1].name,"de",{numeric:true}))),ohne};
}
/* leere Vorlage zum Ausfüllen; die Beispiele stehen auf einem eigenen Blatt, damit sie niemand mit einliest */
function einVorlage(kurs){
  const F=Object.keys(EINNAME).filter(f=>kurs||f!=="kurs"), wie={id:["freiwillig","Nummer aus SchILD. Daran erkennt Ted die Schüler beim nächsten Einlesen wieder."],nach:["ja",""],vor:["ja",""],gs:["freiwillig","m, w oder d"],geb:["freiwillig","Tag.Monat.Jahr"],
    kl:kurs?["freiwillig","Klasse, aus der die Schüler kommen"]:["ja","zum Beispiel 9a oder 09A"],kurs:["ja","Kürzel des Kurses, zum Beispiel 09TC"]};
  const bsp=[["1001","Muster","Mia","w",{d:"2011-05-03"},"9a","09TC"],["1002","Beispiel","Tom","m",{d:"2011-11-21"},"9b","09TC"]].map(z=>z.slice(0,F.length));
  return excel([{name:kurs?"Kurs":"Klassen",zeilen:[F.map(f=>EINNAME[f])]},
    {name:"So geht es",zeilen:[["Spalte","Ausfüllen","Hinweis"],...F.map(f=>[EINNAME[f],...wie[f]]),[],["Trage auf dem ersten Blatt einen Schüler je Zeile ein, so wie hier:"],F.map(f=>EINNAME[f]),...bsp]}]);
}
/* Vorlage für die Reihen: erstes Blatt leer, auf dem zweiten stehen Beispiele und die eigenen Klassen mit Fach */
function reihenVorlage(){
  const kopf=["Klasse","Fach","Titel der Reihe","Stunden","Beginn"], [a,b]=S.gruppen.length>1?S.gruppen:[S.gruppen[0],S.gruppen[0]], z=(g,...r)=>[g?klasse(g.kl).name:"9a",g?.fach||"Mathematik",...r];
  return excel([{name:"Reihen",zeilen:[kopf]},{name:"So geht es",zeilen:[["Spalte","Ausfüllen","Hinweis"],["Klasse","ja","Mit 10 statt 10a gilt die Zeile für alle 10. Klassen."],["Fach","ja",""],["Titel der Reihe","ja",""],["Stunden","ja","Länge in Unterrichtsstunden"],["Beginn","freiwillig","Tag.Monat.Jahr, sonst schließt die Reihe an die vorige an"],[],
    ["Trage auf dem ersten Blatt eine Reihe je Zeile ein, in der Reihenfolge des Unterrichts, so wie hier:"],kopf,z(a,"Erste Reihe",20),z(a,"Zweite Reihe",16),z(b,"Reihe mit festem Beginn",12,{d:S.jahr.von}),[],["Deine Klassen und Fächer:"],...S.gruppen.map(g=>z(g))]}]);
}
/* Excel-Datei mit Reihen als Text, eine Zeile je Reihe; Überschriften fallen weg, ein Excel-Datum wird lesbar */
async function reihenAus(puffer){
  const Z=(await xlsxLesen(puffer))[0].zeilen.filter(z=>!z.some(c=>/^(stunden|std\.?|stundenzahl)$/i.test(c))).map(z=>z.map((c,i)=>(i===4||z.length===3&&i===2?datumText(einGeb(c))||c:c).replace(/;/g,",")).join(";"));
  if(!Z.length) throw new Error("In der Datei stehen noch keine Reihen. Trage sie unter den Überschriften ein.");
  return Z.join("\n");
}
async function einDatei(f){
  try{
    const b=await xlsxLesen(await f.arrayBuffer()), faech=Object.fromEntries([...new Set(S.gruppen.map(g=>g.fach))].map(n=>[n,1])), k=einKopf(b);
    if(!k.zeilen.length) throw new Error("In der Datei stehen noch keine Schüler. Trage sie unter den Überschriften ein.");
    /* ein Kurs, wenn es eine Spalte Kurs gibt oder die Datei so heißt, z. B. „Kurs 09TC.xlsx“ */
    const kurse=k.sp.kurs<0?[]:k.zeilen.map(z=>(z[k.sp.kurs]||"").trim()).filter(Boolean), name=/(?:^|[^A-Za-z0-9])(\d{1,2}[A-Z]{2,4}\d?)(?![A-Za-z0-9])/.exec(f.name)?.[1]||"";
    if(!kurse.length) k.sp.kurs=-1;
    ui.ein={datei:f.name,...k,wahl:{},fach:faech,art:kurse.length||name?"kurs":"kl",ohneKl:kurse.length?"":name,kursFach:kursFach(kurse[0]||name)}; einVorwahl();
  }catch(e){ui.ein=null;melde(/Excel|Datei/.test(e.message)?e.message:"Die Datei konnte nicht gelesen werden.",1)}
  zeichne(1);
}
/* angehakt sind Klassen, die es in Ted schon gibt, bei wenigen Klassen alle */
function einVorwahl(){const {K}=einPlan(),L=[...K.values()],da=L.some(x=>x.ziel);ui.ein.wahl=Object.fromEntries(L.map(x=>[x.g,da&&ui.ein.art!=="kurs"?!!x.ziel:L.length<=6]))}
function einUebernehmen(){
  const E=ui.ein,L=[...einPlan().K.values()].filter(x=>E.wahl[x.g]), fach=Object.keys(E.fach).filter(f=>E.fach[f]);
  if(E.art==="kurs") return kursUebernehmen(L);
  if(!L.length) return melde("Wähle zuerst mindestens eine Klasse aus.",1);
  if(L.some(x=>!x.ziel)&&!fach.length) return melde("Wähle für die neuen Klassen mindestens ein Fach aus.",1);
  let neu=0,kommt=0,anders=0;
  aendern(()=>{
    for(const x of L){
      let k=x.ziel; if(!k){k={id:"k"+S.nr++,name:x.name,schueler:[]};S.klassen.push(k);for(const f of fach){S.gewicht[f]??=50;S.gruppen.push({id:"g"+S.nr++,kl:k.id,fach:f,raum:""})}}
      const setz=(s,e)=>{if(s.nach!==e.nach||s.vor!==e.vor)anders++;s.nach=e.nach;s.vor=e.vor;if(e.nr)s.nr=e.nr;if(e.gs)s.gs=e.gs;if(e.geb)s.geb=e.geb};
      for(const e of x.da) setz(e.alt,e);
      for(const e of x.kommt){e.aus.schueler=e.aus.schueler.filter(s=>s!==e.alt);/* im Kurs bleibt ein Verweis */if(e.aus.kurs){(e.aus.mit??=[]).push(e.alt.id);delete e.alt.kl}setz(e.alt,e);k.schueler.push(e.alt);kommt++}
      for(const e of x.neu){const s={id:"s"+S.nr++,nach:e.nach,vor:e.vor};if(e.nr)s.nr=e.nr;if(e.gs)s.gs=e.gs;if(e.geb)s.geb=e.geb;k.schueler.push(s);neu++}
      k.schueler.sort(nachName);
    }
    S.klassen.sort((a,b)=>a.name.localeCompare(b.name,"de",{numeric:true}));
  });
  melde([neu+" Schüler neu",kommt&&kommt+" aus anderer Klasse oder Kurs",anders&&(anders===1?"1 Name":anders+" Namen")+" geändert"].filter(Boolean).join(", ")+".");
  ui.ein=null; zeichne(1); return [neu,kommt,anders];
}
function kursUebernehmen(L){
  const E=ui.ein; if(!L.length) return melde("Wähle zuerst mindestens einen Kurs aus.",1);
  if(L.some(x=>!x.ziel&&!kursFach(x.name))&&!E.kursFach) return melde("Wähle zuerst das Fach des Kurses aus.",1);
  let neu=0,kommt=0;
  aendern(()=>{
    for(const x of L){
      const k=x.ziel||kursAnlegen(x.name,L.length===1&&E.kursFach||kursFach(x.name)||E.kursFach);
      for(const e of [...x.da,...x.kommt]){const s=kursDazu(k,e);for(const f of ["nr","gs","geb"])if(e[f]&&!s[f])s[f]=e[f];if(heimat(s.id).kurs&&e.kl)s.kl=e.kl}
      for(const e of x.neu){const s=kursDazu(k,e);if(k.schueler.includes(s))neu++}
      kommt+=x.kommt.length; ui.klOffen=k.id;
    }
    S.klassen.sort(klFolge);
  });
  melde((L.length===1?"Kurs "+L[0].name:L.length+" Kurse")+": "+[neu+" Schüler neu",kommt&&kommt+" aus deinen Klassen"].filter(Boolean).join(", ")+".");
  ui.ein=null; zeichne(1); return [neu,kommt];
}
function einKarte(){
  const E=ui.ein, kurs=E?.art==="kurs", was=kurs?"Kurs":"Klasse", knopf=t=>`<label class="kn${E?"":" haupt"}">${t}<input type="file" accept=".xlsx" data-c="einDatei" hidden></label>`;
  if(!E) return `<div class="karte"><div class="zeile"><h2>Schüler aus Excel einlesen</h2><span class="lueck"></span>${knopf("Datei wählen")}</div><p class="leise" style="margin:0">Zum Beispiel ein eigener Export aus SchILD als .xlsx. Ted übernimmt nur ID, Name, Geschlecht, Geburtsdatum, Klasse und Kurs. Du siehst vor dem Übernehmen, was sich ändert.</p><div class="zeile" style="margin:10px 0 0"><span>Leere Vorlage zum Ausfüllen:</span>${kn("einVorlage","Vorlage für Klassen",{w:"kl"})}${kn("einVorlage","Vorlage für einen Kurs",{w:"kurs"})}</div></div>`;
  const {K,ohne}=einPlan(), L=[...K.values()], neue=L.some(x=>!x.ziel&&E.wahl[x.g]), an=L.filter(x=>E.wahl[x.g]), namen=(t,A,f)=>A.length?`<br><span class="leise">${t}: ${A.map(f||(s=>esc(s.nach+", "+s.vor))).join("; ")}</span>`:"";
  return `<div class="karte"><div class="zeile"><h2>Schüler aus Excel einlesen</h2><span class="leise">${esc(E.datei)} · ${E.zeilen.length} Zeilen</span><span class="lueck"></span>${knopf("Andere Datei")}</div>
  <div class="zeile"><span class="lab">Einlesen als</span><span class="seg">${[["kl","Klassen"],["kurs","Kurs"]].map(([w,n])=>kn("einArt",n,{w},"",E.art===w)).join("")}</span>${kurs?'<span class="leise">Die Schüler bleiben auch in ihren Klassen.</span>':""}</div>
  <div class="zeile">${Object.keys(EINNAME).filter(f=>kurs||f!=="kurs").map(f=>`<label>${EINNAME[f]} <select data-c="einSp" data-f="${f}" aria-label="Spalte für ${EINNAME[f]}">${opt("-1",f==="nach"?"Bitte wählen":f==="vor"?"steht beim Nachnamen":"keine Spalte",String(E.sp[f]))}${E.kopf.map((k,i)=>opt(String(i),k||"Spalte "+spalte(i),String(E.sp[f]))).join("")}</select></label>`).join("")}</div>
  ${kurs&&E.sp.nach>=0?`<div class="zeile">${E.sp.kurs<0?`<label>Name des Kurses <input data-c="einName" data-k="ekl" value="${esc(E.ohneKl)}" placeholder="z. B. 09TC" style="width:110px"></label>`:""}${neue&&(an.length===1||an.some(x=>!x.ziel&&!kursFach(x.name)))?`<label>Fach ${fachWahl('data-c="einKursFach"',E.kursFach||"","Bitte wählen")}</label>`:""}</div>`:""}
  ${!kurs&&E.sp.kl<0&&E.sp.nach>=0?`<div class="zeile"><label>Alle gehören zur Klasse <input data-c="einName" data-k="ekl" value="${esc(E.ohneKl)}" placeholder="z. B. 8a" style="width:110px"></label></div>`:""}
  ${E.sp.id<0&&E.sp.nach>=0?'<p class="leise">Ohne ID erkennt Ted die Schüler nur am Namen wieder.</p>':""}
  ${L.length?`<table class="ein"><thead><tr><th>${was}</th><th>In der Datei</th><th class="l">Änderungen</th></tr></thead><tbody>${L.map(x=>{const um=x.da.filter(e=>e.alt.nach!==e.nach||e.alt.vor!==e.vor);return `<tr><td><label><input type="checkbox" data-c="einKl" data-kl="${esc(x.g)}"${E.wahl[x.g]?" checked":""}> <b>${esc(x.name)}</b></label></td><td>${x.da.length+x.kommt.length+x.neu.length}</td><td class="l text">${[!x.ziel&&was+" ist neu",x.neu.length&&x.neu.length+" Schüler neu",kurs&&x.kommt.length&&x.kommt.length+" aus deinen Klassen",x.da.length&&x.da.length+(kurs?" schon im Kurs":" schon in Ted")].filter(Boolean).join(" · ")}${x.ziel?namen("Neu",x.neu):""}${kurs?namen("Aus deinen Klassen",x.kommt,e=>esc(e.alt.nach+", "+e.alt.vor+" ("+herkunft(e.alt)+")")):namen("Wechselt hierher",x.kommt,e=>esc(e.nach+", "+e.vor+" aus "+e.aus.name))}${kurs?"":namen("Name geändert",um,e=>esc(e.alt.nach+", "+e.alt.vor+" → "+e.nach+", "+e.vor))}${namen("Nicht in der Datei, bleibt "+(kurs?"im Kurs":"in Ted"),x.fehlt)}</td></tr>`}).join("")}</tbody></table>`:E.sp.nach<0?'<p class="rot">Ted erkennt die Spalten nicht. Wähle oben aus, wo Nachname, Vorname und Klasse stehen.</p>':""}
  ${ohne&&(kurs?E.sp.kurs>=0:E.sp.kl>=0)?`<p class="leise">${ohne===1?"1 Zeile ohne "+was+" wird":ohne+" Zeilen ohne "+was+" werden"} übersprungen.</p>`:""}
  ${neue&&!kurs?`<div class="zeile"><span class="lab">Fächer der neuen Klassen</span>${faecher().map(f=>`<label><input type="checkbox" data-c="einFach" data-f="${esc(f)}"${E.fach[f]?" checked":""}> ${esc(f)}</label>`).join("")}</div>`:""}
  <div class="zeile" style="margin:10px 0 0"><button data-a="einUeb" class="haupt"${an.length?"":" disabled"}>${an.length===1?"1 "+was:an.length+(kurs?" Kurse":" Klassen")} übernehmen</button>${kn("einZu","Abbrechen")}</div></div>`;
}
