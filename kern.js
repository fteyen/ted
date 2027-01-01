/* Rechnen mit Daten, Terminen, Reihen, Einträgen und Noten */
"use strict";
let S, cache={}, rueck=[];
const $=(q,w=document)=>w.querySelector(q), $$=(q,w=document)=>[...w.querySelectorAll(q)];
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* ---------- Datum ---------- */
const TAGE=["So","Mo","Di","Mi","Do","Fr","Sa"], MONATE=["Jan","Feb","Mär","Apr","Mai","Jun","Jul","Aug","Sep","Okt","Nov","Dez"];
const D=s=>new Date(s+"T12:00:00Z"), iso=d=>d.toISOString().slice(0,10);
const plus=(s,n)=>{const d=D(s);d.setUTCDate(d.getUTCDate()+n);return iso(d)};
const tagNr=s=>D(s).getUTCDay(), montag=s=>plus(s,-((tagNr(s)+6)%7));
const abstand=(a,b)=>Math.round((D(b)-D(a))/864e5);
const heute=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const uhr=()=>new Date().toTimeString().slice(0,5);
const kurzDatum=s=>s.slice(8)+"."+s.slice(5,7)+".";
const langDatum=s=>TAGE[tagNr(s)]+" "+kurzDatum(s)+s.slice(0,4);
const kw=s=>{const d=D(s);d.setUTCDate(d.getUTCDate()+3-(d.getUTCDay()+6)%7);const j=new Date(Date.UTC(d.getUTCFullYear(),0,4,12));return 1+Math.round(((d-j)/864e5-3+(j.getUTCDay()+6)%7)/7)};

function ostern(j){const a=j%19,b=Math.floor(j/100),c=j%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),n=h+l-7*m+114;return j+"-"+String(Math.floor(n/31)).padStart(2,"0")+"-"+String(n%31+1).padStart(2,"0")}
const feiertage={};
function feiertag(d){
  const j=d.slice(0,4);
  if(!feiertage[j]){const o=ostern(+j);feiertage[j]={[j+"-01-01"]:"Neujahr",[plus(o,-2)]:"Karfreitag",[plus(o,1)]:"Ostermontag",[j+"-05-01"]:"Tag der Arbeit",[plus(o,39)]:"Christi Himmelfahrt",[plus(o,50)]:"Pfingstmontag",[plus(o,60)]:"Fronleichnam",[j+"-10-03"]:"Tag der Deutschen Einheit",[j+"-11-01"]:"Allerheiligen",[j+"-12-25"]:"1. Weihnachtstag",[j+"-12-26"]:"2. Weihnachtstag"}}
  return feiertage[j][d]||"";
}
function frei(d){
  const f=feiertag(d); if(f) return f;
  const x=FERIEN.find(f=>d>=f[1]&&d<=f[2]); if(x) return x[0];
  const y=S.frei.find(f=>d>=f.von&&d<=(f.bis||f.von)); return y?(y.name||"Frei"):"";
}

/* erster Unterrichtstag nach den Halbjahreszeugnissen */
function halbjahrStart(){let d=plus(S.eck.hz,1);while(tagNr(d)%6===0||frei(d))d=plus(d,1);return d}
/* Noteneingabe und Konferenz, die zu einem Abschnitt gehören */
const fristen=(z,e=S.eck)=>["za","z2"].includes(z)?[e.ne,e.zk]:["zb","z4"].includes(z)?[e.ne2,e.zk2]:[];
function anlaesse(d){
  const e=S.eck,a=[]; if(d===e.b1||d===e.b2)a.push("Beratungstag"); if(d===e.ne||d===e.ne2)a.push("Ende der Noteneingabe"); if(d===e.zk||d===e.zk2)a.push("Zeugniskonferenz"); if(d===e.hz)a.push("Halbjahreszeugnisse"); if(d===S.jahr.bis)a.push("Letzter Schultag, Zeugnisse"); if(d===halbjahrStart())a.push("2. Halbjahr beginnt");
  return a.concat(S.tage.filter(t=>t.d===d).map(t=>t.name));
}

/* ---------- Stand ---------- */
function neuRechnen(){cache={}}
/* vor jeder Änderung merken, damit „Rückgängig“ geht */
function aendern(fn,text){rueck.push(JSON.stringify(S));if(rueck.length>30)rueck.shift();fn();speichern();if(text)melde(text)}

const klasse=id=>S.klassen.find(k=>k.id===id), gruppe=id=>S.gruppen.find(g=>g.id===id), reihe=id=>S.reihen.find(r=>r.id===id);
const schueler=sid=>{for(const k of S.klassen){const s=k.schueler.find(s=>s.id===sid);if(s)return s}};
const sch=g=>{const x=gruppe(g);return x?klasse(x.kl).schueler:[]};
const fachKurz=f=>f==="Mathematik"?"Mathe":f;
const gName=g=>{const x=gruppe(g);return klasse(x.kl).name+" "+fachKurz(x.fach)};
const fachKlasse=f=>/^math/i.test(f)?"f-m":/^poli/i.test(f)?"f-p":"f-x";

/* ---------- Termine: Stundenplan + Ferien + Ausfall, darauf die Reihen verteilt ---------- */
function termine(g){
  const c="t"+g; if(cache[c]) return cache[c];
  const slots={}; for(const p of S.plan) if(p.g===g) (slots[p.tag]??=[]).push(p.std);
  const bloecke={}; for(const t in slots){bloecke[t]=[];for(const s of slots[t].sort((a,b)=>a-b)){const l=bloecke[t].at(-1);if(l&&l.std+l.len===s)l.len++;else bloecke[t].push({std:s,len:1})}}
  const liste=[];
  for(let d=S.jahr.von;d<=S.jahr.bis;d=plus(d,1)){
    const b=bloecke[tagNr(d)]; if(!b||frei(d)) continue;
    for(const x of b){const key=g+"|"+d+"|"+x.std;liste.push({g,d,std:x.std,len:x.len,key,aus:!!S.std[key]?.aus})}
  }
  const R=S.reihen.filter(r=>r.g===g); let i=0,n=0;
  for(const t of liste){
    if(t.aus) continue;
    while(i<R.length&&n>=R[i].std){i++;n=0}
    while(i+1<R.length&&R[i+1].ab&&R[i+1].ab<=t.d){i++;n=0}
    if(!R[i]||(R[i].ab&&R[i].ab>t.d)) continue;
    t.r=R[i].id; t.n1=n+1; n+=t.len; t.n2=n;
  }
  return cache[c]=liste;
}
function spanne(r){
  const t=termine(r.g).filter(t=>t.r===r.id);
  return t.length?{von:t[0].d,bis:t.at(-1).d,std:t.reduce((a,x)=>a+x.len,0),termine:t}:null;
}
function alleTermine(){return cache.alle??=S.gruppen.flatMap(g=>termine(g.id)).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.std-b.std)}
function terminAus(key){if(!key)return;const [g]=key.split("|");return termine(g).find(t=>t.key===key)}
/* laufende Stunde, sonst die nächste */
function jetzt(){
  const h=heute(),u=uhr(),T=alleTermine().filter(t=>!t.aus);
  const end=t=>S.zeiten[t.std+t.len-2]?.[1]||"23:59", beg=t=>S.zeiten[t.std-1]?.[0]||"00:00";
  const l=T.find(t=>t.d===h&&beg(t)<=u&&u<=end(t)); if(l) return {t:l,laeuft:true};
  const n=T.find(t=>t.d>h||(t.d===h&&beg(t)>u)); return n?{t:n,laeuft:false}:{t:T.at(-1),laeuft:false};
}

/* ---------- Sitzpläne ---------- */
function mische(a,z=Math.random){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(z()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
/* leere Spalten und Zeilen sind Gänge, sie werden schmal gezeichnet */
function vorlage(art,ids){
  const sitze={}; let z=0,sp=0,i=0;
  const setze=(r,c)=>{if(i<ids.length){sitze[ids[i++]]=[r,c];z=Math.max(z,r+1);sp=Math.max(sp,c+1)}};
  if(art==="reihen"){const c=[0,1,3,4,6,7];for(let r=0;i<ids.length;r++)for(const x of c)setze(r,x)}
  else if(art==="einzel"){for(let r=0;i<ids.length;r++)for(let x=0;x<11;x+=2)setze(r,x)}
  else if(art==="u"){
    const quer=8, hoch=Math.ceil(Math.max(0,ids.length-quer)/2/ (ids.length>22?1:1));
    const tief=Math.min(hoch,5); for(let r=0;r<tief;r++)setze(r,0);
    for(let c=0;c<quer;c++)setze(tief,c);
    for(let r=tief-1;r>=0;r--)setze(r,quer-1);
    for(let r=0;i<ids.length;r++)for(let c=2;c<quer-2;c++)setze(r,c);
  } else {
    const gr=+art.slice(1), anzahl=Math.max(1,gr===3?Math.ceil(ids.length/3):Math.round(ids.length/gr)), breit=gr===2?2:gr<=4?2:3, tiefe=Math.ceil(gr/breit)+(ids.length/anzahl>gr?1:0);
    const jeZeile=breit===3||anzahl===5||anzahl===6?3:4;
    for(let k=0;k<anzahl;k++){
      const n=Math.floor(ids.length/anzahl)+(k<ids.length%anzahl?1:0), r0=Math.floor(k/jeZeile)*(tiefe+1), c0=(k%jeZeile)*(breit+1);
      for(let j=0;j<n;j++)setze(r0+Math.floor(j/breit),c0+j%breit);
    }
  }
  return {z,sp,sitze};
}
const abWert=(d,std)=>d+"|"+std;
function planFuer(t){
  const g=gruppe(t.g), o=S.std[t.key]?.plan, meine=S.plaene.filter(p=>p.kl===g.kl);
  const std=standardPlan(t); return vervollstaendige((o&&meine.find(p=>p.id===o))||std||{id:"",kl:g.kl,name:"Tischreihen",ab:"",...vorlage("reihen",sch(t.g).map(s=>s.id))},g.kl);
}
function standardPlan(t){return S.plaene.filter(p=>p.kl===gruppe(t.g).kl&&p.ab&&p.ab<=abWert(t.d,t.std)).sort((a,b)=>a.ab<b.ab?-1:1).at(-1)}
/* neue Schüler bekommen einen freien Platz, abgemeldete verschwinden */
function vervollstaendige(p,kl){
  const ids=klasse(kl).schueler.map(s=>s.id), q={...p,sitze:{}}, belegt=new Set();
  for(const s of ids) if(p.sitze[s]){q.sitze[s]=p.sitze[s];belegt.add(p.sitze[s].join())}
  for(const s of ids) if(!q.sitze[s]){let r=0,c=0;while(belegt.has(r+","+c)||(r<p.z&&c>=p.sp)){c++;if(c>=Math.max(p.sp,1)){c=0;r++}}q.sitze[s]=[r,c];belegt.add(r+","+c);q.z=Math.max(q.z,r+1);q.sp=Math.max(q.sp,c+1)}
  return q;
}

/* ---------- Einträge ---------- */
function eintrag(t,sid,a){return S.e.find(e=>e.s===sid&&e.g===t.g&&e.d===t.d&&e.t===t.std&&e.a===a)}
function stundenEintraege(t){return S.e.filter(e=>e.g===t.g&&e.d===t.d&&e.t===t.std)}
function setze(t,sid,a,w,mehr={}){
  const alt=eintrag(t,sid,a);
  if(w===null){if(alt)S.e.splice(S.e.indexOf(alt),1);return}
  if(alt)Object.assign(alt,{w},mehr);else S.e.push({i:S.nr++,s:sid,g:t.g,d:t.d,t:t.std,a,w,...mehr});
}
/* Werkzeug im Sitzplan: m+ / m- zählen hoch und runter, Abwesend wechselt fehlt → entschuldigt → weg */
function stempeln(t,sid,w){
  if(w.startsWith("l:")){const [,id,f]=w.split(":"),l=S.lst.find(l=>l.id===id);if(l[f][sid])delete l[f][sid];else l[f][sid]=1;return}
  const a=w.replace(/[+-]$/,""), alt=eintrag(t,sid,a);
  if(/[+-]$/.test(w)){const n=Math.max(-2*t.len,Math.min(2*t.len,(alt?alt.w:0)+(w.endsWith("+")?1:-1)));setze(t,sid,a,n===0?null:n)}
  else if(a==="ab"){if(!alt)setze(t,sid,a,1,{ok:false});else if(!alt.ok)alt.ok=true;else setze(t,sid,a,null)}
  else setze(t,sid,a,alt?null:1);
}
function sammeln(g,von,bis){
  const m={}; for(const s of sch(g)) m[s.id]=[];
  for(const e of S.e) if(e.g===g&&e.d>=von&&e.d<=bis&&m[e.s]) m[e.s].push(e);
  for(const e of fehlend(g,von,bis)) m[e.s]?.push(e);
  return m;
}
/* fehlende Unterschriften und Berichtigungen als berechnete Einträge, sobald die Frist vorbei ist */
function fehlend(g,von,bis){
  const h=heute();
  return leistungen(g,von,bis).filter(l=>plus(l.d,S.wert.frist)<=h).flatMap(l=>[["fu",l.u,"uok"],["fb",l.b,"bok"]].flatMap(([a,an,f])=>an?offen(l,f).map(s=>({s:s.id,g,d:l.d,a,l:l.id,titel:l.titel})):[]));
}
/* fehlende Hausaufgabe zählt wie schriftliche Mitarbeit -1 */
function bilanz(es){
  let sum=0,n=0,ve=0;
  for(const e of es){
    if(!S.zaehlt[e.a==="ha"?"s":e.a]) continue;
    if(e.a==="ve"){ve++;continue}
    if(e.a==="m"||e.a==="s"){n++;sum+=e.w} else if(S.wert[e.a]){n++;sum-=S.wert[e.a]}
  }
  /* Verspätungen zählen nur in vollen Gruppen, z. B. je drei */
  const g=S.wert.ve?Math.floor(ve/S.wert.veJe):0;
  return {sum:sum-g*S.wert.ve,n:n+g};
}
const plusText=n=>n>0?"+"+n:n<0?"−"+(-n):"0";

/* ---------- Noten ---------- */
const noteAus=x=>NOTEN.reduce((a,b)=>Math.abs(b[1]-x)<Math.abs(a[1]-x)-1e-9?b:a)[0];
const zeigNote=n=>(n||"").replace("-","−");
const dez=x=>x==null?"":x.toFixed(2).replace(".",",");
function notenText(t){
  t=t.trim().replace(/[−–]/g,"-").replace(/^([+-])([1-6])$/,"$2$1").toLowerCase();
  if(t==="") return "";
  if(/^(n\.?v\.?|n|x)$/.test(t)) return "n.v.";
  return WERT[t]!=null?t:null;
}
function schnitt(paare){let s=0,g=0;for(const [n,w] of paare)if(WERT[n]!=null&&w>0){s+=WERT[n]*w;g+=w}return g?s/g:null}
function leistungen(g,von,bis){return S.lst.filter(l=>l.g===g&&l.d>=von&&l.d<=bis).sort((a,b)=>a.d<b.d?-1:1)}
const gewicht=g=>{const s=S.gewicht[gruppe(g).fach]??50;return {gm:100-s,gs:s}};
/* ab S.wert.marke Einträgen derselben Art im Thema oder Zeitraum wird markiert */
const markiert=es=>["ve","st","un","ma"].map(a=>[a,es.filter(e=>e.a===a&&!e.erl).length]).filter(x=>x[1]>=S.wert.marke);
/* Wie viele Punkte ergeben die Note 1? Entweder so viele, wie der beste Schüler hat, oder ein Anteil der möglichen Punkte (2 je Stunde) */
function messlatte(g,von,bis,sam){
  const h=heute(), std=termine(g).filter(t=>!t.aus&&t.d>=von&&t.d<=bis&&t.d<=h).reduce((a,t)=>a+t.len,0), moeglich=std*2;
  const best=sch(g).map(s=>[bilanz(sam[s.id]).sum,s]).sort((a,b)=>b[0]-a[0]), top=best[0]?.[0]||0;
  const anteil=Math.max(1,Math.round(moeglich*S.skala.proz/100));
  if(S.skala.art==="best"&&top>0){const n=best.filter(x=>x[0]===top);return {eins:top,moeglich,wer:n.length>2?n.length+" Schüler":n.map(x=>x[1].vor+" "+x[1].nach).join(", ")}}
  return {eins:anteil,moeglich,wer:""};
}
/* gerade Linie: 0 Punkte = eingestellte Note, volle Punktzahl = 1, darunter im selben Maß bis 6 */
function vorschlag(es,latte){const b=bilanz(es),n=S.skala.null;return b.n?noteAus(Math.min(6,Math.max(1,n-(n-1)*b.sum/latte.eins))):""}
function note(art,id,sid,teil){return S.noten[[art,id,sid,teil].join("|")]||""}
function offen(l,f){return sch(l.g).filter(s=>l.noten[s.id]&&l.noten[s.id]!=="n.v."&&!l[f][s.id])}

/* ---------- Abhaken und Mahnen ---------- */
/* Verspätungen und fehlendes Material lassen sich erledigen (e.erl = Datum), sie zählen weiter zur Bilanz */
const ABHAKEN=["ve","ma"];
const offeneE=(g,sid)=>S.e.filter(e=>e.g===g&&ABHAKEN.includes(e.a)&&!e.erl&&(!sid||e.s===sid));
const mangel=n=>WERT[n]>4.5;
/* gemahnt ist, wer im 1. Halbjahr eine 5 oder 6 auf dem Zeugnis hatte oder von Hand gemahnt wurde */
function mahnung(g,sid){
  const n=note("z","z2@"+g,sid,"e"); if(mangel(n)) return {auto:true,n};
  const d=S.mahn[g+"|"+sid]; return d?{auto:false,d}:null;
}
/* Stand im 2. Halbjahr: Endnote, sonst Zwischennote vor der Beratung, sonst der Schnitt der bisherigen Noten */
function stand2(g,sid){
  for(const [z,t] of [["z4","Endnote"],["z3","Zwischennote"]]){const n=note("z",z+"@"+g,sid,"e");if(WERT[n]!=null)return {n,woher:t}}
  const z=S.zeitraeume.find(z=>z.id==="z4"), B={id:"z4",von:z.von,bis:z.bis}, e=zeitNoten(B,sid,themenIm(B,g),leistungen(g,z.von,z.bis),gruppe(g)).e;
  return e==null?null:{n:noteAus(e),woher:"Ø bisher"};
}

/* ---------- Gespeicherte Endnoten ---------- */
/* S.fest["z1@gruppe"] = Liste von Ständen, der letzte gilt, solange er nicht aufgehoben ist (auf). Ein Stand ist eine
   vollständige Kopie, damit spätere Änderungen an Themen, Arbeiten oder Gewichtung ihn nicht verändern. */
const FIXBAR=["z1","z2","z3","z4"];
const FIXNAME={z1:()=>"Beratungstag "+kurzDatum(S.eck.b1),z2:()=>"Halbjahresnote",z3:()=>"Beratungstag "+kurzDatum(S.eck.b2),z4:()=>"Zeugnisnote"};
const staende=(z,g)=>S.fest[z+"@"+g]||[];
const fixiert=(z,g)=>{const f=staende(z,g).at(-1);return f&&!f.auf?f:null};
function fixiere(B,g){
  const Th=themenIm(B,g), L=leistungen(g,B.von,B.bis), G=gruppe(g), w=gewicht(g), z={};
  for(const s of sch(g)){const o=zeitNoten(B,s.id,Th,L,G),n=t=>note("z",B.id+"@"+g,s.id,t);
    z[s.id]={m:n("m"),s:n("s"),e:n("e"),om:o.m,os:o.s,oe:o.e,t:Th.map(x=>note("r",x.r.id,s.id,"m")),l:L.map(l=>l.noten[s.id]||"")}}
  (S.fest[B.id+"@"+g]??=[]).push({d:heute(),name:FIXNAME[B.id](),von:B.von,bis:B.bis,gm:w.gm,gs:w.gs,th:Th.map(x=>[x.r.titel,x.n]),l:L.map(l=>l.titel),z});
}
/* die letzten n Endnoten eines Fachs in zeitlicher Folge, über alle Schuljahre, in denen Schüler dieser Gruppe vorkommen */
function endnoten(g,n,ohne){
  if(!n) return [];
  const fach=gruppe(g).fach, ids=sch(g).map(s=>s.id), L=[];
  for(const j of Object.keys(T.jahre).sort()){
    if(j>T.aktiv) continue;
    const s=j===T.aktiv?S:T.jahre[j];
    for(const z of FIXBAR) for(const q of s.gruppen){
      const f=s.fest?.[z+"@"+q.id]?.at(-1);
      if(!f||f.auf||f===ohne||q.fach!==fach||(j===T.aktiv?q.id!==g:!ids.some(i=>f.z[i]))) continue;
      L.push({f,jahr:j,kurz:({z2:"Halbjahr",z4:"Zeugnis"}[z]||f.name.replace("Beratungstag ",""))+(j===T.aktiv?"":" "+j.slice(2))});
    }
  }
  return L.slice(-n);
}
