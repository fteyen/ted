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
/* an einem Tag ohne Unterricht steht hier der Grund; mit g auch, was nur für diese Gruppe gilt */
function frei(d,g){
  const f=feiertag(d); if(f) return f;
  const x=FERIEN.find(f=>d>=f[1]&&d<=f[2]); if(x) return x[0];
  const y=S.frei.find(f=>d>=f.von&&d<=(f.bis||f.von)); if(y) return y.name||"Frei"; const u=utAm(d,g); return u&&!u.n?u.name:"";
}
/* Unterricht an Beratungstagen, Konferenzen und Zeugnistagen. S.ut[f] = 0 frei, 99 ganzer Tag, sonst bis zu dieser Stunde; fehlt es, gilt die Vorgabe hier.
   S.ut.nur10 = die Konferenz der Klasse 10 betrifft nur Klasse 10. An verkürzten Tagen laufen keine Reihen (zt in termine). */
const UTAGE=[["b1","Beratungstag",0],["b2","Beratungstag",0],["zk","Zeugniskonferenz",0],["zk2","Zeugniskonferenz",0],["zk10","Zeugniskonferenz Klasse 10",0],["hz","Zeugnisse",3],["bis","Zeugnisse",3],["zg10","Zeugnisse Klasse 10",3]];
const utTag=(f,s=S)=>f==="bis"?s.jahr.bis:s.eck[f], utWert=(f,s=S)=>s.ut?.[f]??UTAGE.find(u=>u[0]===f)[2];
function utAm(d,g){
  let x=null;
  for(const [f,name] of UTAGE) if(utTag(f)===d){
    if((f==="zg10"||f==="zk10"&&S.ut?.nur10)&&!(g&&istZehn(g))) continue;
    const n=utWert(f); if(!x||n<x.n) x={f,n,name};
  }
  return x;
}

/* erster Unterrichtstag nach den Halbjahreszeugnissen */
function halbjahrStart(){let d=plus(S.eck.hz,1);while(tagNr(d)%6===0||frei(d))d=plus(d,1);return d}
/* Noteneingabe und Konferenz, die zu einem Abschnitt gehören */
/* Klasse 10 bekommt im 2. Halbjahr früher Zeugnisse (eck.ne10, zk10, zg10), danach ist kein Unterricht mehr */
const istZehn=g=>/^10/.test(klasse(gruppe(g)?.kl)?.name||"");
const endeFuer=(g,bis=S.jahr.bis)=>istZehn(g)&&S.eck.zg10&&S.eck.zg10<bis?S.eck.zg10:bis;
const fristen=(z,g)=>{const e=S.eck,x=istZehn(g);return ["za","z2"].includes(z)?[e.ne,e.zk]:["zb","z4"].includes(z)?[x&&e.ne10||e.ne2,x&&(e.zk10||e.zg10)?e.zk10:e.zk2]:[]};
const TERMINE=()=>{const e=S.eck,f=e.ne10||e.zk10||e.zg10?" Klasse 5–9":"";return [[e.b1,"Beratungstag"],[e.ne,"Ende der Noteneingabe"],[e.zk,"Zeugniskonferenz"],[e.hz,"Halbjahreszeugnisse"],[halbjahrStart(),"2. Halbjahr beginnt"],[e.mn,"Mahnungen eintragen"],[e.b2,"Beratungstag"],[e.ne10,"Ende der Noteneingabe Klasse 10"],[e.zk10,"Zeugniskonferenz Klasse 10"],[e.zg10,"Zeugnisse Klasse 10"],[e.ne2,"Ende der Noteneingabe"+f],[e.zk2,"Zeugniskonferenz"+f],...S.spaeter.map(w=>[w.ab,"Neuer Stundenplan"]),[S.jahr.bis,"Letzter Schultag, Zeugnisse"]].filter(x=>x[0])};
function anlaesse(d){
  const a=TERMINE().filter(x=>x[0]===d).map(x=>x[1]);
  return a.concat(S.tage.filter(t=>t.d===d).map(t=>t.name));
}

/* ---------- Stand ---------- */
function neuRechnen(){cache={}}
/* vor jeder Änderung merken, damit „Rückgängig“ geht */
/* Schuljahre: das laufende ist das jüngste, das schon begonnen hat. Ältere sind gesperrt, bis sie entsperrt werden (ui.jahrAuf, nur bis zum nächsten Wechsel). */
const jahrLauf=()=>{const L=Object.keys(T.jahre).sort(),h=heute();return L.filter(j=>(j===T.aktiv?S:T.jahre[j]).jahr.von<=h).at(-1)||L[0]};
const jahrAlt=()=>T.aktiv<jahrLauf(), jahrZu=()=>jahrAlt()&&ui.jahrAuf!==T.aktiv;
/* bricht jede Änderung im gesperrten Schuljahr ab, bevor etwas geschieht */
function jahrPruefen(){
  if(!jahrZu()) return;
  setTimeout(()=>{zeichne();melde("Das Schuljahr "+T.aktiv+" ist gesperrt. Zum Ändern oben entsperren.",1)});
  throw Object.assign(Error("Schuljahr gesperrt"),{gesperrt:true});
}
addEventListener("error",ev=>{if(ev.error?.gesperrt)ev.preventDefault()}); addEventListener("unhandledrejection",ev=>{if(ev.reason?.gesperrt)ev.preventDefault()});
/* das laufende Halbjahr, vor und nach dem Schuljahr das erste oder zweite */
const halbjahrJetzt=()=>heute()<=S.eck.hz?"z2":"z4";
function aendern(fn,text){jahrPruefen();rueck.push({s:JSON.stringify(S),o:ortJetzt()});if(rueck.length>30)rueck.shift();const v=rvBild();fn();rvAbgleich(v);fernSetzen();speichern();if(text)melde(text)}

const klasse=id=>S.klassen.find(k=>k.id===id), gruppe=id=>S.gruppen.find(g=>g.id===id), reihe=id=>S.reihen.find(r=>r.id===id);
const schueler=sid=>{for(const k of S.klassen){const s=k.schueler.find(s=>s.id===sid);if(s)return s}};
/* Ein Kurs steht wie eine Klasse in S.klassen (kurs:true). Wer schon in einer Klasse von Ted ist, steht dort nur als Verweis in mit:[id],
   damit Notizen, Geburtstag und Fehlzeiten einmalig bleiben. Alle anderen gehören dem Kurs und haben ihre Klasse als Text in s.kl. */
const leute=(k,s=S)=>!k.kurs?k.schueler:[...k.schueler,...(k.mit||[]).map(id=>{for(const q of s.klassen){const x=q.schueler.find(x=>x.id===id);if(x)return x}}).filter(Boolean)].sort((a,b)=>(a.nach+a.vor).localeCompare(b.nach+b.vor,"de"));
const heimat=sid=>S.klassen.find(k=>k.schueler.some(s=>s.id===sid)), herkunft=s=>{const k=heimat(s.id);return k?.kurs?s.kl||"":k?.name||""};
const sch=g=>{const x=gruppe(g);return x?leute(klasse(x.kl)):[]};
const fachKurz=f=>f==="Mathematik"?"Mathe":f;
/* ein Kurs hat meist nur ein Fach, dann genügt sein Name */
const gName=g=>{const x=gruppe(g),k=klasse(x.kl);return k.kurs&&S.gruppen.filter(q=>q.kl===k.id).length===1?k.name:k.name+" "+fachKurz(x.fach)};
/* Fachfarben: pastell, damit kräftige Farben ihre Bedeutung behalten. [Schlüssel, Name, Standardfach, Schriftlich in %] */
const FACHFARBEN=[["rot","Rot","Deutsch",50],
  ["rose","Rosé","Praktische Philosophie",40],
  ["kupfer","Kupfer","Geschichte",40],
  ["pfirsich","Pfirsich","Hauswirtschaft",40],
  ["gelb","Gelb","Englisch",50],
  ["vanille","Vanille","Französisch",50],
  ["limette","Limette","Erdkunde",40],
  ["lindgruen","Lindgrün","Sport",40],
  ["gruen","Grün","Biologie",40],
  ["mint","Mint","Naturwissenschaften",40],
  ["tuerkis","Türkis","Informatik",40],
  ["aqua","Aqua","Technik",40],
  ["himmelblau","Himmelblau","Physik",40],
  ["eisblau","Eisblau","Chemie",40],
  ["blau","Blau","Mathematik",50],
  ["taubenblau","Taubenblau","Wirtschaft",40],
  ["violett","Violett","Politik",40],
  ["flieder","Flieder","Religion",40],
  ["pink","Pink","Kunst",40],
  ["rosa","Rosa","Musik",40]];
const ahnlich=f=>FACHFARBEN.find(x=>x[2].toLowerCase()===f.toLowerCase())||[[/^mathe/i,"blau"],[/^(politik|sozial|gesell)/i,"violett"],[/^info/i,"tuerkis"],[/^(spanisch|latein|italien|türkisch|niederl)/i,"vanille"],[/philo|ethik/i,"rose"],[/relig/i,"flieder"],[/^(nawi|naturw)/i,"mint"],[/^(geo|erdk)/i,"limette"],[/^bio/i,"gruen"]].filter(x=>x[0].test(f)).map(x=>[x[1]])[0];
/* freie Farbe für ein unbekanntes Fach, möglichst eine, die noch kein Fach hat */
const freieFarbe=()=>{const weg=faecher().map(fachFarbe);return (FACHFARBEN.find(x=>!weg.includes(x[0]))||FACHFARBEN[0])[0]};
const fachFarbe=f=>S.fachFarbe?.[f]||ahnlich(f)?.[0]||FACHFARBEN[[...f].reduce((n,z)=>(n*31+z.charCodeAt(0))%997,7)%20][0];
const fachKlasse=f=>"q-"+fachFarbe(f);

/* Stundenpläne: S.plan und S.sonst gelten ab Schuljahresbeginn, S.spaeter=[{ab,plan,sonst}] löst sie ab einem Tag ab */
const wochen=()=>[{ab:S.jahr.von,plan:S.plan,sonst:S.sonst,erster:true},...[...S.spaeter].sort((a,b)=>a.ab<b.ab?-1:1)];
const wocheAm=d=>wochen().findLast((w,i)=>!i||w.ab<=d);
const alleStd=()=>wochen().flatMap(w=>[...w.plan,...w.sonst]);
/* Einträge zu Stunden, die es im Stundenplan nicht (mehr) gibt */
const verwaist=()=>S.e.filter(e=>gruppe(e.g)&&!terminAus(e.g+"|"+e.d+"|"+e.t));

/* ---------- Termine: Stundenplan + Ferien + Ausfall, darauf die Reihen verteilt ---------- */
/* Stunden hintereinander werden ein Block. Abweichende bleiben für sich (von), damit sie sich einzeln zurücknehmen lassen */
const inBloecke=(L,von={})=>{const B=[];for(const s of L.sort((a,b)=>a-b)){const l=B.at(-1),q=von[s]||"";if(l&&l.std+l.len===s&&l.von===q)l.len++;else B.push({std:s,len:1,von:q})}return B};
function termine(g){
  const c="t"+g; if(cache[c]) return cache[c];
  const W=wochen().map(w=>{const slots={}; for(const p of w.plan) if(p.g===g) (slots[p.tag]??=[]).push(p.std);
  const bloecke={}; for(const t in slots) bloecke[t]=inBloecke(slots[t]);
  return {ab:w.ab,bloecke,slots}});
  /* Abweichungen an einzelnen Tagen (abweichen.js) */
  const AB=cache.abw??=Object.entries(S.abw||{}).reduce((o,[k,x])=>{const [d,s]=k.split("|");if(!x.g||gruppe(x.g))(o[d]??=[]).push([+s,x]);return o},{});
  const liste=[];
  for(let d=S.jahr.von,ende=endeFuer(g);d<=ende;d=plus(d,1)){
    const w=W.findLast((w,i)=>!i||w.ab<=d); let b=w.bloecke[tagNr(d)]; if(!b&&!AB[d]||frei(d,g)) continue;
    if(AB[d]){const s=new Set(w.slots[tagNr(d)]),von={};for(const [n,x] of AB[d]){s.delete(n);if(x.g===g){s.add(n);von[n]=x.i||"a"}}b=inBloecke([...s],von)}
    const u=utAm(d,g), zt=u&&u.n<99; if(zt) b=b.filter(x=>x.std<=u.n).map(x=>({...x,len:Math.min(x.len,u.n-x.std+1)}));
    for(const x of b){const key=g+"|"+d+"|"+x.std;liste.push({g,d,std:x.std,len:x.len,key,aus:!!S.std[key]?.aus,...(zt?{zt:1}:{})})}
  }
  /* geplante Arbeiten mit Schulstunde: außerhalb des Stundenplans entsteht eine zusätzliche Stunde (zus), die nicht zur Reihe zählt */
  let mehr=0;
  for(const l of S.lst) if(l.g===g&&l.std&&l.d>=S.jahr.von&&l.d<=S.jahr.bis&&!frei(l.d,g)) for(let s=l.std,e=l.std+(l.len||1);s<e;){
    const da=liste.find(t=>t.d===l.d&&s>=t.std&&s<t.std+t.len); if(da){s=da.std+da.len;continue}
    let n=1; while(s+n<e&&!liste.some(t=>t.d===l.d&&t.std===s+n)) n++;
    const key=g+"|"+l.d+"|"+s; liste.push({g,d:l.d,std:s,len:n,key,aus:!!S.std[key]?.aus,zus:1}); mehr=1; s+=n;
  }
  if(mehr) liste.sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:a.std-b.std);
  verteile(liste.filter(t=>!t.zus&&!t.zt),S.reihen.filter(r=>r.g===g),(t,r,n)=>{t.r=r.id;t.n1=n+1;t.n2=n+t.len});
  return cache[c]=liste;
}
/* Reihen der Folge nach auf die Stunden legen; rechnet auch die Vorschau beim Ziehen (reihen.js) */
function verteile(liste,R,setz){
  let i=0,n=0;
  for(const t of liste){
    if(t.aus) continue;
    while(i<R.length&&n>=R[i].std){i++;n=0}
    while(i+1<R.length&&R[i+1].ab&&R[i+1].ab<=t.d){i++;n=0}
    if(!R[i]||(R[i].ab&&R[i].ab>t.d)) continue;
    setz(t,R[i],n); n+=t.len;
  }
}
/* Unterricht nach Stundenplan, ohne Ausfall, zusätzliche Stunden und verkürzte Zeugnistage */
const planStd=g=>termine(g).filter(t=>!t.aus&&!t.zus&&!t.zt);
/* zwischen dem Ende der Noteneingabe und den Zeugnissen plant Ted nichts Schriftliches */
const nachSchluss=(g,d)=>{const a=fristen("z2",g)[0],b=fristen("z4",g)[0];return !!(a&&d>a&&d<=S.eck.hz||b&&d>b)};
const schreibbar=(g,L)=>L.filter(t=>!t.zt&&!nachSchluss(g,t.d));
/* welche Reihe an einem Tag läuft */
const reiheAm=(g,d)=>reihe(termine(g).findLast(t=>t.r&&t.d<=d)?.r);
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
/* Gruppenplan: p.gr=1, gilt nur im Fach p.g, seit Beginn p.seit, bis ausschließlich p.bis. Er geht dem normalen Sitzplan vor. */
function standardPlan(t){const x=abWert(t.d,t.std);return S.plaene.filter(p=>p.kl===gruppe(t.g).kl&&(!p.g||p.g===t.g)&&p.ab&&p.ab<=x&&(!p.bis||x<p.bis)).sort((a,b)=>(a.gr||0)-(b.gr||0)||(a.ab<b.ab?-1:1)).at(-1)}
/* Gruppenarbeit beenden: ab dieser Stunde gilt wieder der normale Sitzplan, frühere Stunden behalten die Gruppen.
   Die Leistung bekommt die erste und letzte Gruppenstunde als Datum. Gab es keine Gruppenstunde und steht nichts darin, verschwindet sie. */
const planRoh=t=>S.plaene.find(p=>p.id===S.std[t.key]?.plan)||standardPlan(t);
function grSchluss(t){
  const i=S.std[t.key], x=abWert(t.d,t.std), e=i?.plan&&S.plaene.find(p=>p.id===i.plan), ids=new Set(); if(e?.gr){delete i.plan;ids.add(e.lst)}
  const q=standardPlan(t);
  if(q?.gr){
    for(const p of S.plaene) if(p.gr&&p.g===q.g&&p.seit===q.seit){p.bis=x;ids.add(p.lst)}
    const fest=new Set(Object.values(S.std).map(i=>i.plan)); S.plaene=S.plaene.filter(p=>!p.bis||p.ab<p.bis||fest.has(p.id));
  }
  for(const l of S.lst.filter(l=>ids.has(l.id))){
    const D=termine(l.g).filter(u=>!u.aus&&planRoh(u)?.lst===l.id).map(u=>u.d); delete l.auf;
    if(D.length){l.d=D.at(-1);if(D[0]<l.d)l.von=D[0];else delete l.von}
    else if(!Object.keys(l.noten).length&&!Object.values(l.gt||{}).some(Boolean)&&!S.notiz.some(n=>n.a==="l"&&n.r===l.id)){S.lst=S.lst.filter(y=>y!==l);for(const k in S.std)if(S.std[k].lst===l.id)delete S.std[k].lst}
  }
}
/* Steht die Leistung in dieser Stunde? Ohne Schulstunde zählt jede Stunde des Tages. */
const lstPasst=(l,t)=>l.g===t.g&&l.d===t.d&&(!l.std||l.std<t.std+t.len&&t.std<l.std+(l.len||1));
/* Leistung zu einer Stunde: gewählt (S.std[key].lst, "-" = keine), sonst die Gruppenarbeit des Sitzplans, sonst am selben Tag oder im Zeitraum von bis */
function stdLst(t){
  const i=S.std[t.key]?.lst, L=S.lst.filter(l=>l.g===t.g), p=planRoh(t); if(i==="-") return null;
  return i&&L.find(l=>l.id===i)||p?.gr&&L.find(l=>l.id===p.lst)||L.find(l=>l.std&&lstPasst(l,t))||L.find(l=>lstPasst(l,t))||L.find(l=>l.von&&l.von<=t.d&&t.d<=l.d)||null;
}
/* Welche Arten im Stundenplan einen Streifen bekommen, einstellbar unter Aussehen */
const markArten=()=>S.mark??["Arbeit","Test"];
/* die letzte Stunde vor einer Leistung; eine Gruppenarbeit beginnt mit l.von */
function stundeVor(l){
  const T=termine(l.g), x=l.von?T.find(t=>t.d>=l.von&&!t.aus):T.find(t=>lstPasst(l,t));
  return x?vorStunde(x):T.findLast(t=>!t.aus&&t.d<l.d)||null;
}
/* welche markierten Leistungen in der Stunde nach t kommen */
const lstDanach=t=>S.lst.filter(l=>l.g===t.g&&(l.von||l.d)>=t.d&&markArten().includes(l.art)&&!lstPasst(l,t)&&stundeVor(l)===t);
/* Thema der Stunde: eigenes, sonst das der Gruppenarbeit (l.th) */
const stdThema=t=>S.std[t.key]?.th??stdLst(t)?.th??"";
/* l.d zählt für Zeitraum und Note; l.von = Beginn, l.auf=1 solange die Gruppenarbeit läuft */
const lstDatum=l=>l.auf?"läuft seit "+kurzDatum(l.d):l.von?kurzDatum(l.von)+"–"+kurzDatum(l.d):kurzDatum(l.d);
const lstStunden=l=>termine(l.g).filter(t=>!t.aus&&stdLst(t)===l);
/* neue Schüler bekommen einen freien Platz, abgemeldete verschwinden */
function vervollstaendige(p,kl){
  const ids=leute(klasse(kl)).map(s=>s.id), q={...p,sitze:{}}, belegt=new Set();
  for(const s of ids) if(p.sitze[s]){q.sitze[s]=p.sitze[s];belegt.add(p.sitze[s].join())}
  for(const s of ids) if(!q.sitze[s]){let r=0,c=0;while(belegt.has(r+","+c)||(r<p.z&&c>=p.sp)){c++;if(c>=Math.max(p.sp,1)){c=0;r++}}q.sitze[s]=[r,c];belegt.add(r+","+c);q.z=Math.max(q.z,r+1);q.sp=Math.max(q.sp,c+1)}
  return q;
}

/* ---------- Hausaufgaben ---------- */
/* S.std[key].ha = Text, steht bei der Stunde, in der sie aufgegeben wurde. Ausgefallene Stunden zählen nicht. */
const haText=t=>!t.aus&&S.std[t.key]?.ha||"";
/* die vorige Stunde, die stattgefunden hat */
function vorStunde(t){return termine(t.g).slice(0,termine(t.g).indexOf(t)).findLast(q=>!q.aus)||null}
/* die letzte überhaupt: auf sie bezieht sich eine fehlende Hausaufgabe */
function haLetzte(t){return t?termine(t.g).slice(0,termine(t.g).indexOf(t)).findLast(haText)||null:null}
const haVon=e=>haLetzte(terminAus(e.g+"|"+e.d+"|"+e.t));

/* ---------- Einträge ---------- */
function eintrag(t,sid,a){return S.e.find(e=>e.s===sid&&e.g===t.g&&e.d===t.d&&e.t===t.std&&e.a===a)}
function stundenEintraege(t){return S.e.filter(e=>e.g===t.g&&e.d===t.d&&e.t===t.std)}
function setze(t,sid,a,w,mehr={}){
  const alt=eintrag(t,sid,a);
  if(w===null){if(alt)austragen(alt);return}
  if(alt)Object.assign(alt,{w},mehr);else S.e.push({i:S.nr++,s:sid,g:t.g,d:t.d,t:t.std,a,w,...mehr});
}
/* Länger abwesend: S.fern = {i, s Schüler, von, bis, ok entschuldigt, grund, ohne [Stunden, in denen er doch da war]}.
   Daraus entstehen normale Einträge "ab" mit f = i. Nach jeder Änderung neu abgeglichen, damit sie auch bei
   neuem Stundenplan oder Ausfall stimmen. Einträge in der Zukunft zählen noch nicht (gilt). */
const gilt=e=>!e.f||e.d<=heute();
const fernVon=(sid,d)=>S.fern.filter(f=>f.s===sid&&(!d||d>=f.von&&d<=f.bis)).sort((a,b)=>a.von<b.von?-1:1);
function austragen(e){const f=e.f&&S.fern.find(f=>f.i===e.f);if(f)f.ohne.push(e.g+"|"+e.d+"|"+e.t);S.e.splice(S.e.indexOf(e),1)}
function fernSetzen(){
  if(!S.fern.length&&!S.e.some(e=>e.f)) return;
  neuRechnen();
  const key=e=>e.s+"|"+e.g+"|"+e.d+"|"+e.t, soll=new Map(), da=new Set(S.e.filter(e=>["m","s","ve","st","un"].includes(e.a)).map(key));
  for(const f of S.fern){
    for(const g of S.gruppen) if(sch(g.id).some(s=>s.id===f.s)) for(const t of termine(g.id)) if(!t.aus&&t.d>=f.von&&t.d<=f.bis&&!f.ohne.includes(t.key)&&!da.has(f.s+"|"+t.key)&&!soll.has(f.s+"|"+t.key)) soll.set(f.s+"|"+t.key,[f,t])}
  S.e=S.e.filter(e=>!e.f||soll.get(key(e))?.[0].i===e.f);
  const hat=new Set(S.e.filter(e=>e.a==="ab").map(key));
  for(const [q,[f,t]] of soll) if(!hat.has(q)) S.e.push({i:S.nr++,s:f.s,g:t.g,d:t.d,t:t.std,a:"ab",w:1,ok:f.ok,f:f.i});
}
/* die Entschuldigung gilt auch für Fehlstunden, die vorher schon einzeln eingetragen waren */
function fernOk(f){for(const e of S.e)if(e.a==="ab"&&(e.f===f.i||f.ok&&e.s===f.s&&e.d>=f.von&&e.d<=f.bis))e.ok=f.ok}
/* Werkzeug im Sitzplan: m+ / m- zählen hoch und runter, Abwesend wechselt fehlt → entschuldigt → weg */
function stempeln(t,sid,w){
  if(w.startsWith("l:")){const [,id,f]=w.split(":"),l=S.lst.find(l=>l.id===id);l[f]??={};if(l[f][sid])delete l[f][sid];else l[f][sid]=abgabeWert(l);return}
  const a=w.replace(/[+-]$/,""), alt=eintrag(t,sid,a);
  if(/[+-]$/.test(w)){const n=Math.max(-2*t.len,Math.min(2*t.len,(alt?alt.w:0)+(w.endsWith("+")?1:-1)));setze(t,sid,a,n===0?null:n)}
  else if(a==="ab"){if(!alt)setze(t,sid,a,1,{ok:false});else if(!alt.ok)alt.ok=true;else setze(t,sid,a,null)}
  else setze(t,sid,a,alt?null:1);
}
function sammeln(g,von,bis){
  const m={}; for(const s of sch(g)) m[s.id]=[];
  for(const e of S.e) if(e.g===g&&e.d>=von&&e.d<=bis&&m[e.s]&&gilt(e)) m[e.s].push(e);
  for(const e of fehlend(g,von,bis)) m[e.s]?.push(e);
  return m;
}
/* fehlende Unterschriften, Berichtigungen und Hefter als berechnete Einträge, sobald die Frist vorbei ist. Hefter nur, wenn er Punkte kostet */
function fehlend(g,von,bis){
  const h=heute();
  return leistungen(g,von,bis).filter(l=>lstFrist(l)&&lstFrist(l)<=h).flatMap(l=>[["fu",l.u,"uok"],["fb",l.b,"bok"],["fh",l.h&&S.wert.fh>0,"hok"]].flatMap(([a,an,f])=>an?offen(l,f).map(s=>({s:s.id,g,d:l.d,a,l:l.id,titel:l.titel})):[]));
}
/* fehlende Hausaufgabe zählt wie schriftliche Mitarbeit -1 */
function bilanz(es){
  let sum=0,n=0,ve=0;
  for(const e of es){
    if(!S.zaehlt[e.a==="ha"?"s":e.a]) continue;
    if(e.a==="ab"&&e.ok) continue; /* entschuldigt gibt nie Abzug */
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
/* gleicher Name in anderer Schreibweise ist dasselbe Fach */
const gleichesFach=n=>faecher().find(f=>f.toLowerCase()===n.toLowerCase())||n;
/* ohne Einträge, Noten, Stunden und Reihen darf ein Fach einer Klasse wieder weg */
const gruppeLeer=g=>!S.e.some(e=>e.g===g)&&![S.lst,S.reihen,alleStd(),S.plaene].some(L=>L.some(x=>x.g===g))&&!Object.keys(S.noten).some(k=>k.includes("@"+g+"|"))&&!Object.keys(S.fest).some(k=>k.endsWith("@"+g));
const stdZahl=()=>Math.max(S.nStd,...alleStd().map(p=>p.std));
const MARKEN=["Mittagspause","Aufsicht","Bereitschaft"], marken2=()=>[...new Set([...MARKEN,...wochen().flatMap(w=>w.sonst).map(p=>p.name)])];
const faecher=()=>[...new Set([...Object.keys(S.gewicht),...S.gruppen.map(g=>g.fach)])];
/* wie stark zählt eine Art im Fach? S.teil[fach]={Test,Referat}; Referate und Gruppenarbeiten gehören zusammen */
const artGew=(fach,art)=>{const k=art==="Gruppenarbeit"?"Referat":art;return S.teil[fach]?.[k]??(k==="Referat"?.5:1)};
const gewL=l=>l.gew??artGew(gruppe(l.g).fach,l.art);
const mitGruppen=l=>l.art==="Referat"||l.art==="Gruppenarbeit", zuMuendlich=l=>l.zu==="m";
/* Gruppen einer Leistung: l.gr={Schüler:Nummer}, l.gt={Nummer:Thema}, l.gn=Anzahl, l.gm={Nummer:Gruppennote}, l.ge={Schüler:1} = eigene Note.
   Die Noten selbst stehen immer je Schüler in l.noten, l.gm merkt sich nur, was für die Gruppe galt. */
const grMit=(l,n)=>sch(l.g).filter(s=>l.gr?.[s.id]===n);
const grNote=(l,n)=>{if(l.gm?.[n])return l.gm[n];const x=new Set(grMit(l,n).map(s=>l.noten[s.id]||""));return x.size===1?[...x][0]:""};
/* Tischgruppen: Plätze, die sich berühren, gehören zusammen */
function tischGruppen(p){
  const rest=new Map(Object.entries(p.sitze).map(([s,[z,c]])=>[z+"|"+c,s])), G=[];
  while(rest.size){const q=[rest.keys().next().value],m=[];
    while(q.length){const x=q.pop();if(!rest.has(x))continue;m.push(rest.get(x));rest.delete(x);const [z,c]=x.split("|").map(Number);q.push((z+1)+"|"+c,(z-1)+"|"+c,z+"|"+(c+1),z+"|"+(c-1))}
    G.push(m)}
  return G;
}
/* Gruppe eines Schülers wechseln: hatte er die Gruppennote, bekommt er die der neuen Gruppe. Eine eigene Note bleibt. */
function grSetz(l,sid,n){
  const alt=l.gr?.[sid], ga=alt?grNote(l,alt):"", gn=n?grNote(l,n):""; l.gr??={};
  if(n) l.gr[sid]=n; else delete l.gr[sid];
  if(n&&!l.ge?.[sid]&&(l.noten[sid]||"")===ga){if(gn)l.noten[sid]=gn;else delete l.noten[sid]}
}
/* Tische den Gruppen zuordnen: {ok, nr:[Nummer je Tisch]}. Es passt, wenn jeder Tisch eine eigene Gruppe hat; einzelne dürfen woanders sitzen. */
function grTische(l,G){
  const nr=G.map(m=>{const z={};for(const s of m){const n=l.gr?.[s];if(n)z[n]=(z[n]||0)+1}const b=Object.entries(z).sort((a,b)=>b[1]-a[1])[0];return b&&b[1]*2>=m.length?+b[0]:0});
  const da=new Set(nr), alle=new Set(Object.values(l.gr||{}));
  return {ok:!!nr.length&&!da.has(0)&&da.size===nr.length&&[...alle].every(n=>da.has(n)),nr};
}
/* Tische als Gruppen übernehmen. Die Nummer mit Thema und Note bleibt bei dem Tisch, an dem die meisten der alten Gruppe sitzen. */
function grAusTischen(l,G){
  const alt={...l.gr}, paare=[], nr=[], gm={}; for(let n=1;n<=(l.gn||0);n++){const x=grNote(l,n);if(x)gm[n]=x}
  G.forEach((m,i)=>{const z={};for(const s of m)if(alt[s])z[alt[s]]=(z[alt[s]]||0)+1;for(const n in z)paare.push([z[n],i,+n])});
  const weg=new Set(); for(const [,i,n] of paare.sort((a,b)=>b[0]-a[0])) if(!nr[i]&&!weg.has(n)){nr[i]=n;weg.add(n)}
  let frei=1; G.forEach((m,i)=>{if(!nr[i]){while(weg.has(frei))frei++;nr[i]=frei;weg.add(frei)}});
  /* ohne Lücken neu zählen */
  const ord=[...nr].sort((a,b)=>a-b), zu=n=>ord.indexOf(n)+1, gt={}, g2={}, gr={};
  for(const n of ord){if(l.gt?.[n]&&alt&&Object.values(alt).includes(n))gt[zu(n)]=l.gt[n];if(gm[n])g2[zu(n)]=gm[n]}
  G.forEach((m,i)=>m.forEach(s=>{gr[s]=zu(nr[i]);const ga=alt[s]?gm[alt[s]]||"":"",x=gm[nr[i]]||"";if(!l.ge?.[s]&&(l.noten[s]||"")===ga){if(x)l.noten[s]=x;else delete l.noten[s]}}));
  Object.assign(l,{gr,gt,gm:g2,gn:G.length});
}
/* Sitzplan, in dem jede Gruppe einen Tisch hat */
function grPlatz(G){
  const jz=G.length>6?4:3, hoch=[], sitze={}; let z0=0;
  G.forEach((m,i)=>{const r=Math.floor(i/jz);hoch[r]=Math.max(hoch[r]||0,Math.ceil(m.length/2))});
  G.forEach((m,i)=>{const r=Math.floor(i/jz);z0=hoch.slice(0,r).reduce((a,h)=>a+h+1,0);m.forEach((s,j)=>{sitze[s]=[z0+(j>>1),(i%jz)*3+j%2]})});
  return {z:hoch.reduce((a,h)=>a+h+1,-1),sp:jz*3-1,sitze};
}
const lstBau=(art,g,t)=>({g,art,titel:art+(t?.r?" "+reihe(t.r).titel:""),d:t?.d||heute(),u:art==="Arbeit"||art==="Test",b:art==="Arbeit",h:art==="Hefter",...(mitGruppen({art})||art==="Hefter"?{}:{rg:""}),zu:mitGruppen({art})?"m":"s",noten:{},uok:{},bok:{},hok:{}});
const grTischeVon=t=>{const ids=new Set(sch(t.g).map(s=>s.id));return tischGruppen(planFuer(t)).map(m=>m.filter(s=>ids.has(s))).filter(m=>m.length)};
/* zu welcher Leistung die Gruppen dieser Stunde gehören. Gibt es noch keine, entsteht sie mit der ersten Eingabe (id "neu"). */
const grLst=t=>S.lst.filter(l=>l.g===t.g&&mitGruppen(l)).sort((a,b)=>a.d<b.d?1:-1);
function grAkt(t){
  const L=grLst(t), v=stdLst(t), l=ui.grl!=="neu"&&(L.find(l=>l.id===ui.grl)||v&&L.find(l=>l===v)||L.find(l=>l.d===t.d)); if(l) return l;
  const n={id:"neu",...lstBau("Gruppenarbeit",t.g,t)}; grAusTischen(n,grTischeVon(t)); if(S.std[t.key]?.th)n.titel=n.th=S.std[t.key].th; return n;
}
const gewicht=g=>{const s=S.gewicht[gruppe(g).fach]??50;return {gm:100-s,gs:s}};
/* ab S.wert.marke Einträgen derselben Art im Thema oder Zeitraum wird markiert */
const markiert=es=>["ve","st","un","ma"].map(a=>[a,es.filter(e=>e.a===a&&!e.erl).length]).filter(x=>x[1]>=S.wert.marke);
/* Wie viele Punkte ergeben die Note 1? Entweder so viele, wie der beste Schüler hat, oder ein Anteil der möglichen Punkte (2 je Stunde) */
function messlatte(g,von,bis,sam){
  const h=heute(), std=planStd(g).filter(t=>t.d>=von&&t.d<=bis&&t.d<=h).reduce((a,t)=>a+t.len,0), moeglich=std*2;
  const best=sch(g).map(s=>[bilanz(sam[s.id]).sum,s]).sort((a,b)=>b[0]-a[0]), top=best[0]?.[0]||0;
  const anteil=Math.max(1,Math.round(moeglich*S.skala.proz/100));
  if(S.skala.art==="best"&&top>0){const n=best.filter(x=>x[0]===top);return {eins:top,moeglich,std,wer:n.length>2?n.length+" Schüler":n.map(x=>x[1].vor+" "+x[1].nach).join(", ")}}
  return {eins:anteil,moeglich,std,wer:""};
}
/* gerade Linie: 0 Punkte = eingestellte Note, volle Punktzahl = 1, darunter im selben Maß bis 6 */
function vorschlag(es,latte){const b=bilanz(es),n=S.skala.null;return b.n?noteAus(Math.min(6,Math.max(1,n-(n-1)*b.sum/(latte.eins*(b.sum>0?anwesend(es,latte.std):1))))):""}
/* Wer entschuldigt fehlt, kann weniger Punkte sammeln und braucht deshalb entsprechend weniger für dieselbe Note.
   Höchstens die Hälfte weniger, sonst würde aus wenigen Stunden eine zu gute Note. Minuspunkte werden nie größer. */
function anwesend(es,std){
  if(!std) return 1;
  const weg=es.filter(e=>e.a==="ab"&&e.ok).reduce((a,e)=>a+(terminAus(e.g+"|"+e.d+"|"+e.t)?.len||1),0);
  return Math.max(.5,1-weg/std);
}
function note(art,id,sid,teil){return S.noten[[art,id,sid,teil].join("|")]||""}
/* Nachschreiber: l.ns={s:{Schüler:1},d,std}, auf Knopfdruck gesetzt; wer eine Note bekommt, gehört nicht mehr dazu */
const mitNach=l=>l.art==="Arbeit"||l.art==="Test";
const nachschreiber=l=>mitNach(l)&&l.ns?sch(l.g).filter(s=>l.ns.s[s.id]&&!l.noten[s.id]):[];
/* l.uok, l.bok und l.hok (Hefter) je Schüler: 1 = abgegeben, 2 = nachgereicht (nach der Frist) */
/* l.rg = Tag der Rückgabe, ab dann läuft die Frist; "" = noch nicht zurückgegeben. Ältere Arbeiten ohne das Feld zählen ab dem Tag der Arbeit.
   Ergebnis: erster Tag, an dem es zu spät ist. Ein Hefter ist am eingetragenen Tag fällig. */
const lstFrist=l=>l.art==="Hefter"?plus(l.d,1):(r=>r&&plus(r,S.wert.frist))(l.rg??l.d);
const abgabeWert=l=>lstFrist(l)&&lstFrist(l)<=heute()?2:1;
/* wer hat was noch nicht abgegeben? note: keine Note eingetragen, obwohl es eine Abgabe ist oder andere schon eine haben */
const fehltNoch=(g,von="0000",bis="9999")=>leistungen(g,von,bis).filter(l=>l.d<=heute()).flatMap(l=>[...(l.u?offen(l,"uok").map(s=>({l,s:s.id,f:"uok"})):[]),...(l.b?offen(l,"bok").map(s=>({l,s:s.id,f:"bok"})):[]),...(l.h?offen(l,"hok").map(s=>({l,s:s.id,f:"hok"})):[]),...(l.art==="Abgabe"||l.art!=="Hefter"&&!mitGruppen(l)&&Object.keys(l.noten).length?sch(g).filter(s=>!l.noten[s.id]).map(s=>({l,s:s.id,f:"note"})):[])]);
/* Unterschrift und Berichtigung fehlen nur, wer eine Note hat; den Hefter geben alle ab */
function offen(l,f){if(f==="hok")return sch(l.g).filter(s=>!l.hok?.[s.id]);return sch(l.g).filter(s=>l.noten[s.id]&&l.noten[s.id]!=="n.v."&&!l[f][s.id])}

/* ---------- Abhaken und Mahnen ---------- */
/* Verspätungen und fehlendes Material lassen sich beim Schüler erledigen (e.erl = Datum), sie zählen weiter zur Bilanz */
const ABHAKEN=["ve","ma"];
const mangel=n=>WERT[n]>4.5;
/* gemahnt ist, wer im 1. Halbjahr eine 5 oder 6 auf dem Zeugnis hatte oder von Hand gemahnt wurde */
function mahnung(g,sid){
  const n=note("z","z2@"+g,sid,"e"); if(mangel(n)) return {auto:true,n};
  const d=S.mahn[g+"|"+sid]; return d?{auto:false,d}:null;
}
/* Stand im 2. Halbjahr: Endnote, sonst Zwischennote vor der Beratung, sonst der Schnitt der bisherigen Noten */
function stand2(g,sid){
  for(const [z,t] of [["z4","Endnote"],["z3","Endnote Beratungstag"]]){const n=note("z",z+"@"+g,sid,"e");if(WERT[n]!=null)return {n,woher:t}}
  const z=S.zeitraeume.find(z=>z.id==="z4"), B={id:"z4",von:z.von,bis:z.bis}, e=zeitNoten(B,sid,themenIm(B,g),leistungen(g,z.von,z.bis),gruppe(g)).e;
  return e==null?null:{n:noteAus(e),woher:"Ø bisher"};
}

/* wer im 2. Halbjahr auf 5 oder 6 steht und noch nicht gemahnt ist */
const mahnOffen=g=>cache["mo"+g]??=sch(g).filter(s=>!mahnung(g,s.id)&&mangel(stand2(g,s.id)?.n));
/* Erinnerung in Benoten: eine Woche vor bis drei Wochen nach dem Termin */
const mahnZeit=()=>!!S.eck.mn&&heute()>=plus(S.eck.mn,-7)&&heute()<=plus(S.eck.mn,21);

/* ---------- Gespeicherte Endnoten ---------- */
/* S.fest["z1@gruppe"] = Liste von Ständen, der letzte gilt, solange er nicht aufgehoben ist (auf). Ein Stand ist eine
   vollständige Kopie, damit spätere Änderungen an Themen, Arbeiten oder Gewichtung ihn nicht verändern. */
const FIXBAR=["z1","z2","z3","z4"];
const FIXNAME={z1:()=>"Beratungstag "+kurzDatum(S.eck.b1),z2:()=>"Halbjahresnote",z3:()=>"Beratungstag "+kurzDatum(S.eck.b2),z4:()=>"Zeugnisnote"};
const staende=(z,g)=>S.fest[z+"@"+g]||[];
const fixiert=(z,g)=>{const f=staende(z,g).at(-1);return f&&!f.auf?f:null};
/* leere Noten eines Zeitraums mit den Durchschnitten füllen, gibt die Anzahl zurück */
function fuelleZeit(B,g){
  const Th=themenIm(B,g), L=leistungen(g,B.von,B.bis), G=gruppe(g); let n=0;
  for(const s of sch(g)) for(const f of ["m","s","e"]){const k=["z",B.id+"@"+g,s.id,f].join("|"),v=zeitNoten(B,s.id,Th,L,G)[f];if(!S.noten[k]&&v!=null){S.noten[k]=noteAus(v);n++}}
  return n;
}
function fixiere(B,g,tag=heute()){
  const Th=themenIm(B,g), L=leistungen(g,B.von,B.bis), LM=L.filter(zuMuendlich), LS=L.filter(l=>!zuMuendlich(l)), G=gruppe(g), w=gewicht(g), z={};
  for(const s of sch(g)){const o=zeitNoten(B,s.id,Th,L,G),n=t=>note("z",B.id+"@"+g,s.id,t);
    z[s.id]={m:n("m"),s:n("s"),e:n("e"),om:o.m,os:o.s,oe:o.e,t:[...Th.map(x=>note("r",x.r.id,s.id,"m")),...LM.map(l=>l.noten[s.id]||"")],l:LS.map(l=>l.noten[s.id]||"")}}
  (S.fest[B.id+"@"+g]??=[]).push({i:crypto.randomUUID(),d:tag,name:FIXNAME[B.id](),von:B.von,bis:B.bis,gm:w.gm,gs:w.gs,th:[...Th.map(x=>[x.r.titel,x.n]),...LM.map(l=>[l.titel,0])],l:LS.map(l=>l.titel),z});
}
/* ---------- Archiv ---------- */
/* T.archiv liegt neben den Schuljahren: eine Kopie mit Namen, unabhängig von Klassen, Schülern und Beispieldaten */
function archivAus(f,z,g,s,jahr){
  const G=s.gruppen.find(x=>x.id===g), K=s.klassen.find(x=>x.id===G?.kl); if(!K) return null;
  return {i:f.i||[jahr,z,g,f.d].join("|"),jahr,z,d:f.d,termin:f.name,klasse:K.name,fach:G.fach,n:leute(K,s).filter(q=>f.z[q.id]).map(q=>{const n=f.z[q.id];return {id:q.id,nach:q.nach,vor:q.vor,m:n.m,s:n.s,e:n.e}})};
}
/* Archiv und alle noch vorhandenen Freigaben; neu = false, wenn es zum selben Termin eine spätere Freigabe gibt */
function archivAlle(){
  const L=[...(T.archiv||[])], da=new Set(L.map(x=>x.i));
  for(const j in T.jahre){const s=j===T.aktiv?S:T.jahre[j];for(const q in s.fest||{}){const [z,g]=q.split("@");for(const f of s.fest[q]){if(da.has(f.i))continue;const e=archivAus(f,z,g,s,j);if(e)L.push(e)}}}
  const wie=x=>[x.jahr,x.klasse,x.fach,x.z].join("|"), letzte={}; L.forEach((x,i)=>{const q=letzte[wie(x)];if(q==null||L[q].d<=x.d)letzte[wie(x)]=i});
  return L.map((x,i)=>({...x,neu:letzte[wie(x)]===i})).sort((a,b)=>a.jahr!==b.jahr?(a.jahr<b.jahr?1:-1):a.klasse.localeCompare(b.klasse,"de",{numeric:true})||a.fach.localeCompare(b.fach,"de")||(a.z<b.z?-1:a.z>b.z?1:a.d<b.d?-1:1));
}

/* Endnoten einer Gruppe zu einem Termin: freigegeben, sonst wie viele schon eingetragen sind und bis wann */
function endStand(z,g){
  const S0=sch(g), f=fixiert(z,g), n=S0.filter(s=>f?f.z[s.id]?.e:note("z",z+"@"+g,s.id,"e")).length;
  return {f,n,alle:S0.length,bis:z==="z1"?S.eck.b1:z==="z3"?S.eck.b2:fristen(z,g)[0]};
}
/* Hat Ted zu einem Termin nichts außer den Endnoten? Dann begann die Arbeit mit Ted erst später und die Noten werden nur nachgetragen. */
function nurNachtragen(z,g){const B=S.zeitraeume.find(q=>q.id===z);return !!B&&!S.e.some(e=>e.g===g&&!e.f&&e.d>=B.von&&e.d<=B.bis)&&!leistungen(g,B.von,B.bis).length}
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

/* wer ist dran? Schüler ohne Eintrag zur Mitarbeit (mündlich oder schriftlich) in den letzten OHNE besuchten Stunden vor t,
   Ergebnis {Schüler: Anzahl Stunden, 0 = noch nie}. Wer in t fehlt oder schon einen Eintrag hat, steht nicht darin. */
/* Geburtstage. Wer am 29.02. geboren ist, feiert in anderen Jahren am 01.03. */
function gebTag(s,jahr){const x=jahr+s.geb.slice(4);return x.endsWith("02-29")&&new Date(+jahr,1,29).getMonth()!==1?jahr+"-03-01":x}
const gebAm=d=>S.klassen.flatMap(k=>k.schueler.filter(s=>s.geb&&gebTag(s,d.slice(0,4))===d).map(s=>({s,k,alt:d.slice(0,4)-s.geb.slice(0,4)})));
/* Sitzplan: Geburtstage am Tag der Stunde, sonst die seit der vorigen und bis zur nächsten Stunde, höchstens drei Wochen entfernt */
function gebNah(t){
  const T=termine(t.g).filter(x=>!x.aus), vor=T.findLast(x=>x.d<t.d)?.d||"", nach=T.find(x=>x.d>t.d)?.d||"9999", o={};
  for(const s of sch(t.g)) if(s.geb) for(const j of [-1,0,1]){
    const d=gebTag(s,String(+t.d.slice(0,4)+j)), n=abstand(t.d,d), alt=d.slice(0,4)-s.geb.slice(0,4), am=Math.abs(n)<7?TAGE[tagNr(d)]:kurzDatum(d);
    if(d<=vor||d>=nach||Math.abs(n)>21) continue;
    o[s.id]=n?{w:(n>0?"wird ":"wurde ")+alt+" am "+am}:{w:t.d===heute()?"wird heute "+alt:(t.d<heute()?"wurde ":"wird ")+alt,heut:1};
  }
  return o;
}
const OHNE=3;
function ohneEintrag(t){
  const vor=termine(t.g).filter(x=>!x.aus&&(x.d<t.d||x.d===t.d&&x.std<t.std)).reverse(), mit={}, weg={}, o={};
  for(const e of S.e) if(e.g===t.g){const q=e.a==="m"||e.a==="s"?mit:e.a==="ab"?weg:null;if(q)(q[e.s]??=new Set()).add(e.d+"|"+e.t)}
  const jetzt=t.d+"|"+t.std;
  for(const s of sch(t.g)){
    const M=mit[s.id], W=weg[s.id]; if(M?.has(jetzt)||W?.has(jetzt)) continue;
    let n=0, nie=true; for(const x of vor){const k=x.d+"|"+x.std;if(M?.has(k)){nie=false;break}if(!W?.has(k))n++}
    if(nie||n>=OHNE) o[s.id]=nie?0:n;
  }
  return o;
}

/* ---------- Notizen ---------- */
/* S.notiz = [{i,a,s,g,r,d,x}]: a = "f" ständig (k = Kürzel hinter dem Namen), "s" allgemein, "t" Stunde, "l" Arbeit oder Test, "z" Endnote; s = Schüler ("" = ganze Arbeit),
   r = worauf sie sich bezieht, d = Tag, x = Text. Allgemeine gibt es beliebig viele, sonst eine je Schüler und Anlass. */
/* Kürzel, Bedeutung, 1 = wird jedes Schuljahr neu gewählt */
const STAENDIG=[["KS","Klassensprecher",1],["SV","Schülervertretung",1],["IK","Internationale Klasse"],["LRS","LRS"],["SB","Schulbegleitung"],["Med","Medikament"]];
const staendig=sid=>S.notiz.filter(n=>n.a==="f"&&n.s===sid);
const notizAn=(a,r,sid)=>S.notiz.find(n=>n.a===a&&n.r===r&&n.s===sid);
function notizZu(n,s=S){
  const g=s.gruppen.find(g=>g.id===n.g), fach=g?fachKurz(g.fach):"";
  if(n.a==="t"){const [,d,std]=n.r.split("|");return {d,zu:"Stunde",fach,wo:std+". Stunde"}}
  if(n.a==="l") return {d:n.d,zu:s.lst.find(l=>l.id===n.r)?.titel||"Schriftliches",fach,wo:""};
  if(n.a==="z"){const z=n.r.split("@")[0],b=s.eck[z==="z1"?"b1":"b2"];return {d:n.d,zu:z==="z2"?"Halbjahresnote":z==="z4"?"Zeugnisnote":"Beratungstag"+(b?" "+kurzDatum(b):""),fach,wo:""}}
  return {d:n.d,zu:n.a==="f"?"Ständig":"Allgemein",fach,wo:""};
}
/* Kategorie einer Notiz: n.kat, leer = bewusst keine. Fehlt sie, gilt der Vorschlag aus der Herkunft */
const NKAT=[["u","Unterricht"],["g","Gespräch"],["e","Elterngespräch"],["b","Beratungstag"]], katName=k=>NKAT.find(x=>x[0]===k)?.[1]||"";
const katVon=n=>n.kat??(n.a==="t"?"u":n.a==="z"&&/^z[13]@/.test(n.r)?"b":"");
const katMarke=n=>(k=>k?`<span class="nkat">${katName(k)}</span>`:"")(katVon(n));
/* alle Notizen zu einem Schüler, neueste zuerst, auch aus früheren Schuljahren */
function notizenVon(sid){
  return Object.keys(T.jahre).filter(j=>j<=T.aktiv).flatMap(j=>{const s=j===T.aktiv?S:T.jahre[j];return (s.notiz||[]).filter(n=>n.s===sid&&!(n.a==="f"&&j===T.aktiv)).map(n=>({n,jahr:j,alt:j!==T.aktiv,...notizZu(n,s)}))}).sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.n.i-a.n.i);
}

/* ---------- Länge der Reihen ---------- */
/* Abschnitte, nach denen geplant wird: bis zum Beratungstag, dann bis zum Ende des Halbjahrs */
const planAbschnitte=g=>{const hat=id=>S.zeitraeume.some(z=>z.id===id);return S.zeitraeume.filter(z=>["z1","za","z3","zb"].includes(z.id)||(z.id==="z2"&&!hat("z1"))||(z.id==="z4"&&!hat("z3"))).map(z=>({...z,bis:endeFuer(g,z.bis)}))};
const stdSumme=L=>L.reduce((a,t)=>a+t.len,0);
/* welche Reihe läuft über das Ende des Abschnitts hinaus, und um wie viele Stunden? */
function ueberhang(g,z){
  for(const r of S.reihen.filter(r=>r.g===g)){const sp=spanne(r);if(sp&&sp.von<=z.bis&&sp.bis>z.bis){const drin=stdSumme(sp.termine.filter(t=>t.d<=z.bis));return {r,sp,drin,zuviel:r.std-drin}}}
  return null;
}
/* Änderungen nur ausprobieren: [{id,std,ab}] anwenden, prüfen, zurücknehmen */
function probe(aend,fn){
  const alt=aend.map(x=>{const r=reihe(x.id);return [r,r.std,r.ab]});
  for(const x of aend)Object.assign(reihe(x.id),x);neuRechnen();
  try{return fn()}finally{for(const [r,std,ab] of alt){r.std=std;r.ab=ab}neuRechnen()}
}
/* Vorschläge je Abschnitt: {z,r,text,wege:[{name,aend}]}, der erste Weg ist der empfohlene */
function laengenTipps(g){
  const h=heute(), T=planStd(g), L=[];
  for(const z of planAbschnitte(g).filter(z=>z.bis>=h)){
    const R=S.reihen.filter(r=>r.g===g).map(r=>({r,sp:spanne(r)})).filter(x=>x.sp), weg=r=>stdSumme(r.sp.termine.filter(t=>t.d<h)), u=ueberhang(g,z), wege=[];
    if(u){
      const schon=weg(u), i=R.findIndex(x=>x.r===u.r), vor=R[i-1];
      const kurz={name:`Auf ${u.drin} Stunden kürzen`,aend:[{id:u.r.id,std:u.drin}]};
      if(u.drin>=u.r.std/2||schon) wege.push(kurz);
      /* erst kurz vorher angefangen: lieber danach beginnen und die vorige Reihe verlängern */
      if(!schon&&u.drin<u.r.std/2){const gut=vor&&vor.sp.bis>=z.von&&vor.sp.bis>=h;
        wege.push({name:"Erst danach beginnen"+(gut?`, ${vor.r.titel} auf ${vor.r.std+u.drin} Stunden verlängern`:""),aend:[{id:u.r.id,ab:plus(z.bis,1)},...(gut?[{id:vor.r.id,std:vor.r.std+u.drin}]:[])]})}
      /* die Kürzung auf alle Reihen verteilen, die im Abschnitt noch laufen */
      const K=R.filter(x=>x.sp.von<=z.bis&&x.sp.bis>=h&&x.sp.bis>=z.von);
      if(K.length>1){
        const min=K.map(x=>Math.max(1,weg(x),Math.ceil(x.r.std/2))), neu=K.map(x=>x.r.std), auf=()=>K.map((x,j)=>({id:x.r.id,std:neu[j]}));
        const passt=()=>probe(auf(),()=>spanne(u.r)?.bis<=z.bis);
        let ok=passt();
        while(!ok){let b=-1,best=0;neu.forEach((n,j)=>{const q=n/K[j].r.std;if(n>min[j]&&q>best){best=q;b=j}});if(b<0)break;neu[b]--;ok=passt()}
        if(ok){const j=K.findIndex(x=>x.r===u.r);neu[j]=probe(auf(),()=>{const von=spanne(u.r).von;return stdSumme(planStd(g).filter(t=>t.d>=von&&t.d<=z.bis))});ok=neu[j]<=u.r.std&&probe(auf(),()=>!ueberhang(g,z))}
        if(ok) wege.push({name:"Gleichmäßig kürzen: "+K.map((x,j)=>neu[j]<x.r.std?`${x.r.titel} ${x.r.std} → ${neu[j]}`:"").filter(Boolean).join(", "),aend:auf().filter((x,j)=>neu[j]<K[j].r.std)});
      }
      L.push({z,r:u.r,zuviel:u.zuviel,text:`läuft ${u.zuviel} ${u.zuviel===1?"Stunde":"Stunden"} zu lange`,wege});
    } else {
      const letzte=R.filter(x=>x.sp.bis<=z.bis&&x.sp.bis>=z.von).at(-1); if(!letzte||letzte.sp.bis<h) continue;
      const frei=stdSumme(T.filter(t=>!t.r&&t.d>letzte.sp.bis&&t.d<=z.bis));
      if(frei) L.push({z,r:letzte.r,zuviel:0,text:`ist die letzte Reihe, danach ${frei===1?"ist 1 Stunde":"sind "+frei+" Stunden"} noch frei`,wege:frei>letzte.r.std/2?[]:[{name:`Auf ${letzte.r.std+frei} Stunden verlängern`,aend:[{id:letzte.r.id,std:letzte.r.std+frei}]}]});
    }
  }
  return L;
}
