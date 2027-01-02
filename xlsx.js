/* Kleine Excel-Ausgabe ohne fremde Bibliothek.
   blaetter: [{name, zeilen:[[Zelle]]}], Zelle = Text, Zahl, {d:"JJJJ-MM-TT"} oder leer. Erste Zeile ist die Überschrift. */
"use strict";
const CRC=(()=>{const t=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
const crc32=u=>{let c=~0;for(const b of u)c=CRC[(c^b)&255]^(c>>>8);return ~c>>>0};
function zip(dateien){
  const teile=[],mitte=[]; let ort=0;
  for(const [name,text] of dateien){
    const n=new TextEncoder().encode(name),d=new TextEncoder().encode(text),c=crc32(d);
    const kopf=(sig,z)=>{const u=new Uint8Array(z?46:30),v=new DataView(u.buffer);let p=0;const w=(x,l)=>{l===2?v.setUint16(p,x,true):v.setUint32(p,x,true);p+=l};
      w(sig,4);if(z)w(20,2);w(20,2);w(0x800,2);w(0,2);w(0,2);w(0x5A21,2);w(c,4);w(d.length,4);w(d.length,4);w(n.length,2);w(0,2);if(z){w(0,2);w(0,2);w(0,2);w(0,4);w(ort,4)}return u};
    const k=kopf(0x04034b50),m=kopf(0x02014b50,1); teile.push(k,n,d); mitte.push(m,n); ort+=k.length+n.length+d.length;
  }
  const g=mitte.reduce((a,x)=>a+x.length,0),e=new Uint8Array(22),v=new DataView(e.buffer);
  v.setUint32(0,0x06054b50,true);v.setUint16(8,dateien.length,true);v.setUint16(10,dateien.length,true);v.setUint32(12,g,true);v.setUint32(16,ort,true);
  return new Blob([...teile,...mitte,e],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
const xml=x=>String(x).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
const spalte=i=>{let s="";for(i++;i>0;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
function excel(blaetter){
  const K='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n',N="http://schemas.openxmlformats.org/spreadsheetml/2006/main",R="http://schemas.openxmlformats.org/officeDocument/2006/relationships",P="http://schemas.openxmlformats.org/package/2006/";
  const namen=new Set(), nn=blaetter.map(b=>{const g=b.name.replace(/[\[\]:*?\/\\']/g," ").slice(0,28)||"Blatt";let n=g,i=2;while(namen.has(n.toLowerCase()))n=g+" "+i++;namen.add(n.toLowerCase());return n});
  const blatt=b=>{
    const breit=[]; for(const z of b.zeilen.slice(0,400)) z.forEach((c,i)=>breit[i]=Math.min(34,Math.max(breit[i]||9,(c?.d?10:String(c??"").length)+3)));
    const zelle=(c,i,r)=>{const a=spalte(i)+(r+1),s=r?"":' s="1"';if(c==null||c==="")return r?"":`<c r="${a}" s="1"/>`;if(c.d)return `<c r="${a}" s="2"><v>${abstand("1899-12-30",c.d)}</v></c>`;if(typeof c==="number")return `<c r="${a}"${s}><v>${c}</v></c>`;return `<c r="${a}"${s} t="inlineStr"><is><t xml:space="preserve">${xml(c)}</t></is></c>`};
    return `${K}<worksheet xmlns="${N}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${breit.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${b.zeilen.map((z,r)=>`<row r="${r+1}">${z.map((c,i)=>zelle(c,i,r)).join("")}</row>`).join("")}</sheetData></worksheet>`};
  return zip([
    ["[Content_Types].xml",`${K}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${nn.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels",`${K}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml",`${K}<workbook xmlns="${N}" xmlns:r="${R}"><sheets>${nn.map((n,i)=>`<sheet name="${xml(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels",`${K}<Relationships xmlns="${P}relationships">${nn.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${R}/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join("")}<Relationship Id="rId${nn.length+1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml",`${K}<styleSheet xmlns="${N}"><numFmts count="1"><numFmt numFmtId="164" formatCode="dd.mm.yyyy"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Aptos"/></font><font><b/><sz val="11"/><name val="Aptos"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFDBE8F8"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs></styleSheet>`],
    ...blaetter.map((b,i)=>[`xl/worksheets/sheet${i+1}.xml`,blatt(b)])]);
}
/* ganzes Schuljahr: je Gruppe ein Blatt, dazu alle Einträge */
function jahrBlaetter(){
  const B=S.gruppen.map(g=>{
    const R=S.reihen.filter(r=>r.g===g.id), L=S.lst.filter(l=>l.g===g.id).sort((a,b)=>a.d<b.d?-1:1);
    return {name:gName(g.id),zeilen:[["Nachname","Vorname",...R.map(r=>r.titel+" mündlich"),...L.map(l=>l.titel),...S.zeitraeume.flatMap(z=>["Mündlich","Schriftlich","Note"].map(n=>z.name+" "+n)),"Mahnung"],
      ...sch(g.id).map(s=>[s.nach,s.vor,...R.map(r=>zahlNote(note("r",r.id,s.id,"m"))),...L.map(l=>zahlNote(l.noten[s.id])),...S.zeitraeume.flatMap(z=>["m","s","e"].map(t=>zahlNote(note("z",z.id+"@"+g.id,s.id,t)))),(m=>!m?"":m.auto?"automatisch (Zeugnis)":{d:m.d})(mahnung(g.id,s.id))])]}});
  const wer={}; for(const k of S.klassen) for(const s of k.schueler) wer[s.id]=s;
  const thema={}; for(const t of alleTermine()) thema[t.key]=t.r&&reihe(t.r).titel;
  const E=S.e.filter(e=>wer[e.s]&&gilt(e)).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.t-b.t);
  const X=S.gruppen.flatMap(g=>FIXBAR.flatMap(z=>{const f=fixiert(z,g.id);return f?sch(g.id).filter(s=>f.z[s.id]).map(s=>[gName(g.id),f.name,{d:f.d},s.nach,s.vor,...["m","s","e"].map(t=>zahlNote(f.z[s.id][t]))]):[]}));
  return [...B,...(X.length?[{name:"Endnoten",zeilen:[["Gruppe","Zeitpunkt","Freigegeben am","Nachname","Vorname","Mündlich","Schriftlich","Note"],...X]}]:[]),...(S.notiz.length?[{name:"Notizen",zeilen:[["Datum","Klasse","Nachname","Vorname","Fach","Zu","Notiz","Kategorie"],...S.notiz.filter(n=>!n.s||wer[n.s]).map(n=>{const q=notizZu(n),s=wer[n.s];return [{d:q.d},S.klassen.find(k=>s?k.schueler.includes(s):k.id===gruppe(n.g)?.kl)?.name||"",s?.nach||"",s?.vor||"",q.fach,q.zu,n.x+(n.k?" ("+n.k+")":""),n.a==="f"?"":katName(katVon(n))]})]}]:[]),{name:"Einträge",zeilen:[["Datum","Stunde","Gruppe","Thema","Nachname","Vorname","Eintrag","Wert","Entschuldigt","Erledigt","Hausaufgabe"],...E.map(e=>[{d:e.d},e.t,gName(e.g),thema[e.g+"|"+e.d+"|"+e.t]||"",wer[e.s].nach,wer[e.s].vor,ARTEN[e.a].name,e.a==="ha"?-S.wert.ha:e.a==="m"||e.a==="s"?e.w:"",e.a==="ab"?(e.ok?"ja":"nein"):"",e.erl?{d:e.erl}:"",e.a==="ha"?(q=>q?haText(q):"")(haVon(e)):""])]}];
}
const archivBlatt=()=>({name:"Archiv Endnoten",zeilen:[["Schuljahr","Termin","Freigegeben am","Klasse","Fach","Nachname","Vorname","Mündlich","Schriftlich","Note","Stand"],...archivAlle().flatMap(a=>a.n.map(s=>[a.jahr,a.termin,{d:a.d},a.klasse,a.fach,s.nach,s.vor,zahlNote(s.m),zahlNote(s.s),zahlNote(s.e),a.neu?"aktuell":"früherer Stand"]))]});
const zahlNote=n=>/^[1-6]$/.test(n||"")?+n:n||"";
