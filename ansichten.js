/* Alle Ansichten: jede Funktion gibt fertiges HTML zurück */
"use strict";
const ui={v:"plan",w:null,g:null,key:null,modus:"sitz",werk:"",entwurf:null,ber:null,von:null,bis:null,filter:"alle",zeig:"noten",lst:null,kap:"klassen",pop:null,detail:null,pinsel:null,imp:"",wahl:null,box:null};
const kn=(a,text,daten={},kl="",an)=>`<button data-a="${a}"${Object.entries(daten).map(([k,v])=>` data-${k}="${esc(v)}"`).join("")}${kl?` class="${kl}"`:""}${an===undefined?"":` aria-pressed="${!!an}"`}>${text}</button>`;
/* am Tablet keine Bildschirmtastatur, dafür die Notenleiste */
const GROB=matchMedia("(pointer:coarse)").matches?' inputmode="none"':"";
const opt=(w,t,a)=>`<option value="${esc(w)}"${w===a?" selected":""}>${esc(t)}</option>`;
const stdText=t=>t.len>1?`${t.std}.–${t.std+t.len-1}. Stunde`:`${t.std}. Stunde`;
const reiheText=t=>{const r=t.r&&reihe(t.r);return r?`${esc(r.titel)} · ${t.n1===t.n2?t.n1:t.n1+"–"+t.n2}/${r.std}`:t.zus?"zusätzliche Stunde":"ohne Reihe"};

/* Zeichen der Leiste, 24 × 24, nur Linien */
const ZEICHEN={heim:"M20 12H5M11 6l-6 6 6 6",ein:"M4 6l2 2 3-4M4 13l2 2 3-4M4 20l2 2 3-4M12 6h8M12 13h8M12 20h8",torte:"M4 20h16v-7H4zM4 16.500h16M8 13V9M12 13V9M16 13V9M8 6.500V5M12 6.500V5M16 6.500V5",plan:"M3 5h18v16H3zM3 10h18M8 2v5M16 2v5",stunde:"M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z",noten:"M4 20h16M6 20v-7h3v7M11 20V4h3v16M16 20V9h3v11",schrift:"M5 2h10l4 4v16H5zM9 10h6M9 14h6M9 18h4",offen:"M3 3h18v18H3zM7 12l4 4 6-8",reihen:"M3 5h9v4H3zM8 11h9v4H8zM13 17h8v4h-8z",einst:"M3 6h10M17 6h4M13 3v6h4V3zM3 17h4M11 17h10M7 14v6h4v-6z",zurueck:"M9 5L4 10l5 5M4 10h16v9h-9",notiz:"M4 20l1-5L16 4l4 4L9 19z",kind:"M8 3h8v8H8zM4 21v-6h16v6z",sperren:"M5 11h14v10H5zM8 11V3h8v8"};
const bild=n=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ZEICHEN[n]}"/></svg>`;
/* Einträge und Benoten sind dieselbe Ansicht mit demselben Zeitraum (ui.ber), ui.zeig sagt, welcher Reiter offen ist */
const einTab=()=>ui.v==="noten"&&ui.zeig==="ein";
/* rote Zahl an „Offenes“: so viele Schüler sind noch zu mahnen, über alle Klassen */
const mahnZahl=()=>{const n=S.gruppen.reduce((a,g)=>a+mahnOffen(g.id).length,0);return n?`<span class="zahl" title="noch zu mahnen">${n}</span>`:""};
function kopf(){
  const j=jetzt(), R=[["plan","Stundenplan"],["stunde","Sitzplan"],["ein","Einträge"],["noten","Benoten"],["schrift","Schriftliches"],["offen","Offenes"],["kind","Schüler"],["reihen","Reihen"],["einst","Einrichten"]];
  return `<b><img src="bild.svg" alt="" width="24" height="24">Ted</b>${j.t?kn("jetzt",`<small>${j.laeuft?"Jetzt:":"Nächste:"}</small>${esc(gName(j.t.g))}${j.laeuft?"":`<small>${langDatum(j.t.d).slice(0,9)}</small>`}`,{},"haupt"):""}
  <nav>${R.map(([v,n])=>kn("ansicht",bild(v)+n+(v==="offen"?mahnZahl():""),{v},"",v==="ein"?einTab():ui.v===v&&!(v==="noten"&&einTab()))).join("")}</nav><span class="lueck"></span>
  ${kn("sperren",bild("sperren")+"Sperren")}`;
}
/* Aufbau jeder Ansicht: schmale Zeile oben, darunter der Inhalt (scrollt für sich), rechts Werkzeuge, dazu ein Klappfeld für Seltenes */
/* beim Umsetzen der Plätze hat der Entwurf eigene Schritte (ui.er) */
const kannZurueck=()=>!!(ui.entwurf?ui.er?.length:rueck.length);
/* welche Einstellung zu welcher Seite gehört; der Sitzplan öffnet dort sein eigenes Klappfeld */
const EINST=[["klassen","Klassen"],["faecher","Fächer und Gewichtung"],["jahr","Schuljahr"],["punkte","Punkte"],["stunden","Stundenplan"],["zeit","Zeiträume und freie Tage"],["archiv","Archiv"],["sicher","Sicherung"],["bild","Aussehen"]];
const einstFuer=()=>({plan:"stunden",noten:einTab()?"punkte":"faecher",schrift:"faecher",offen:"punkte",kind:"klassen",reihen:"zeit"})[ui.v];
function einstKnopf(){
  if(ui.entwurf) return "";
  const k=einstFuer(), t=ui.v==="stunde"?"Sitzplan und Punkte einstellen":k?"Einstellungen: "+EINST.find(e=>e[0]===k)[1]:"Einstellungen schließen";
  return `<button class="zahn" data-a="${ui.v==="stunde"?"menue":"einstZu"}"${k?` data-k="${k}"`:""} title="${t}" aria-label="${t}" aria-pressed="${ui.v==="einst"||ui.v==="stunde"&&!!ui.menue}">${bild("einst")}</button>`;
}
const bau=(oben,inhalt,rechts="",klapp="",zeile="")=>`<div class="oben"><button class="heim" data-a="seiteZurueck" title="Zurück zur letzten Seite" aria-label="Zurück zur letzten Seite">${bild("heim")}</button>${oben}${einstKnopf()}<button data-a="zurueck" class="rueck" title="Rückgängig"${kannZurueck()?"":" disabled"}>${bild("zurueck")}<span>Rückgängig</span></button></div>${zeile?`<div class="zl">${zeile}</div>`:""}<div class="feld">${jahrStreif()}${inhalt}</div>${rechts?`<div class="rechts">${rechts}</div>`:""}${klapp&&ui.menue?`<div class="decke unter" data-a="menue"></div><div class="klapp${zeile?" kzl":""}">${klapp}</div>`:""}`;
/* steht Ted nicht im laufenden Schuljahr, sagt das ein Streifen auf jeder Seite */
function jahrStreif(){
  const j=jahrLauf(), alt=jahrAlt(); if(j===T.aktiv||!alt&&heute()>(T.jahre[j].jahr.bis)) return "";
  const zu=kn("jahrWahl","Zurück zu "+j,{j});
  return alt?`<div class="jstr${jahrZu()?"":" auf"}"><span><b>Schuljahr ${T.aktiv}</b> ${jahrZu()?"ist vorbei und gesperrt":"ist entsperrt, du änderst alte Daten"}</span>${kn("jahrSperre",jahrZu()?"Zum Ändern entsperren":"Wieder sperren")}${zu}</div>`
    :`<div class="jstr"><span><b>Schuljahr ${T.aktiv}</b> beginnt am ${langDatum(S.jahr.von)}</span>${zu}</div>`;
}
/* Klasse und Fach in der Farbe des Stundenplans, abschaltbar unter Aussehen (data-kopf) */
const fachTitel=(g,wahl)=>`<h1 class="${fachKlasse(gruppe(g).fach)}">${wahl?`<button class="fwahl" data-a="paStunde" title="Diese Stunde ändern: andere Klasse, Vertretung, Ausfall, verlegen">${esc(gName(g))}</button>`:esc(gName(g))}</h1>`;
/* erst die Klassen, hinter dem Strich die Fächer der gewählten Klasse. Beim Wechsel der Klasse bleibt das Fach, wenn es dort unterrichtet wird.
   anzahl(g) = was offen ist; die Zahl hat immer ihren Platz, damit beim Wechsel der Seite nichts springt */
/* ein Kurs steht oben mit seinem Jahrgang wie eine Klasse: „09 Technik“ und „09TC“ werden „09“, daneben steht das Fach */
const klasseKurz=k=>k.kurs&&(/^\d{1,2}[a-z]?(?=\s|$)/i.exec(k.name)||/^\d{1,2}/.exec(k.name))?.[0]||k.name;
function gruppenWahl(anzahl=()=>0){
  const jetzt=gruppe(ui.g), an=g=>klasseKurz(klasse(g.kl)), da=jetzt&&an(jetzt), K=[...new Set(S.gruppen.map(an))], F=S.gruppen.filter(g=>an(g)===da), zahl=L=>{const n=L.reduce((a,g)=>a+anzahl(g.id),0);return n?`<small class="anz">${n}</small>`:""};
  return `<div class="gruppen wg"><div class="wgr" role="group" aria-label="Klasse">${K.map(k=>{const L=S.gruppen.filter(g=>an(g)===k), z=L.find(g=>g.fach===jetzt?.fach)||L[0];return kn("gruppe",esc(k)+zahl(L),{g:z.id,kl:z.kl},"wkl",k===da)}).join("")}</div><i class="wst"></i><div class="wgr" role="group" aria-label="Fach">${F.map(g=>kn("gruppe",esc(F.filter(q=>q.fach===g.fach).length>1&&klasse(g.kl).kurs?gName(g.id):fachKurz(g.fach))+zahl([g]),{g:g.id},fachKlasse(g.fach),g===jetzt)).join("")}</div></div>`;
}
/* alle Filter mit ihren Namen, damit Auswahl und Hinweis bei leerer Liste gleich heißen */
const FILTER={
  filter:()=>[["alle","Alle Schüler"],["offen","Ohne Note"],["ohne","Ohne Mitarbeitseintrag"],["minus","Negative Bilanz"],["marke","Ab "+S.wert.marke+" markiert"],["fehlt","Unentschuldigt gefehlt"],["mahn","Gemahnt"]],
  mf:()=>[["alle","Alle Schüler"],["gef","Stand 5, nicht gemahnt"],["gem","Gemahnt"]],
  sf:()=>[["","Alle Schüler"],["ohne","Benotete ausblenden"],["uok","Unterschrift fehlt"],["bok","Berichtigung fehlt"],["hok","Hefter fehlt"]],
  nf:()=>[["","Alle Notizen"],["s","Allgemein"],["t","Aus Stunden"],["l","Schriftliches"],["z","Endnoten"]],
  lz:()=>[["","Ganzes Jahr"],...S.zeitraeume.map(z=>[z.id,z.name])],
  /* Offenes hat einen eigenen Zeitraum, damit nichts aus dem 1. Halbjahr übersehen wird */
  oz:()=>FILTER.lz()
};
const filterOpt=f=>FILTER[f]().map(([w,t],i)=>opt(w,t,ui[f]||(i?null:w))).join("");
const leer=(f,satz="")=>`<div class="nichts"><h2>Filter „${esc(FILTER[f]().find(x=>x[0]===ui[f])?.[1]||"")}“: keine Einträge</h2>${satz?`<p>${satz}</p>`:""}${kn("filterWeg","Filter zurücksetzen",{f},"haupt")}</div>`;
const zeitWahl=(f="lz")=>`<select data-c="${f}" class="zeitw" aria-label="Zeitraum">${filterOpt(f)}</select>`;
/* Zusatz im Spaltenkopf, der nicht mit in die Excel-Datei kommt */
const klein=t=>`<br><span class="leise" data-weg>${t}</span>`;

/* ---------- Stundenplan ---------- */
/* Geburtstage eines Tages im Wochenplan, Samstag und Sonntag stehen beim Freitag */
function gebPlan(d,freitag){
  const h=heute(), L=(freitag?[d,plus(d,1),plus(d,2)]:[d]).flatMap(q=>gebAm(q).map(g=>({...g,q})));
  return L.map(({s,k,alt,q})=>`<button class="gb${q===h?" j":""}" data-a="kind" data-sid="${s.id}" title="${esc(s.vor+" "+s.nach+", "+k.name+", "+langDatum(q))}">${bild("torte")}<span>${q===h?"Heute: ":q!==d?TAGE[tagNr(q)]+": ":""}${esc(s.vor+" "+s.nach[0]+". ("+k.name+")")} ${q<h?"wurde":"wird"} ${alt}</span></button>`).join("");
}
/* die 20 Fachfarben, oben satt, unten hell */
const farbWahl=(aktion,jetzt,daten={})=>`<div class="pal">${FACHFARBEN.map(([f,n])=>kn(aktion,(f===jetzt?"✓ ":"")+n,{...daten,f},"fb q-"+f+(f===jetzt?" an":""))).join("")}</div>`;
function vPlan(){
  const n=stdZahl(), naechste=jetzt().t?.key, h=heute(), mk=markArten(); let x="";
  /* heute: getönte Spalte, der rote Strich zeigt die Uhrzeit (uhrStellen) */
  const ht=Array.from({length:5},(_,i)=>plus(ui.w,i)).indexOf(h); if(ht>=0) x+=`<div class="tgs" style="grid-column:${ht+2}"></div>`;
  /* nach diesen Stunden ist eine Pause; sie bekommt eine eigene schmale Zeile */
  const P=Array.from({length:n-1},(_,i)=>i+1).filter(s=>{const e=S.zeiten[s-1]?.[1],b=S.zeiten[s]?.[0];return e&&b&&e<b});
  const zeile=s=>s+1+P.filter(p=>p<s).length, platz=(s,len)=>`grid-row:${zeile(s)}/${zeile(s+len-1)+1}`;
  for(const p of P) x+=`<div class="pause" style="grid-row:${zeile(p)+1}">Pause ${S.zeiten[p-1][1]}–${S.zeiten[p][0]}</div>`;
  for(let i=0;i<5;i++){const d=plus(ui.w,i);x+=`<div class="tag${d===h?" heut":""}" style="grid-column:${i+2};grid-row:1">${TAGE[i+1]} ${kurzDatum(d)}${anlaesse(d).map(t=>`<span class="hinweis">${esc(t)}</span>`).join("")}${gebPlan(d,i===4)}</div>`}
  for(let s=1;s<=n;s++){const z=S.zeiten[s-1]||["",""];x+=`<div class="zeit" style="grid-column:1;${platz(s,1)}"><b>${s}.</b>${z[0]}<br>${z[1]}</div>`}
  for(let i=0;i<5;i++){
    const d=plus(ui.w,i), f=d<S.jahr.von||d>S.jahr.bis?(frei(d)||"Kein Unterricht"):frei(d);
    if(f){x+=`<div class="ferien" style="grid-column:${i+2};${platz(1,n)}">${esc(f)}</div>`;continue}
    /* gleiche Marken hintereinander werden ein Feld */
    const sonst=wocheAm(d).sonst.filter(p=>p.tag===i+1);
    for(const p of [...sonst].sort((a,b)=>a.std-b.std).reduce((L,p)=>{const l=L.at(-1);if(l&&l.name===p.name&&l.std+l.len===p.std)l.len++;else L.push({...p,len:1});return L},[])) x+=`<div class="marke" style="grid-column:${i+2};${platz(p.std,p.len)}">${esc(p.name)}</div>`;
    /* leere Stunden zwischen zwei belegten */
    const nach=S.lst.filter(l=>l.ns?.d===d&&l.ns.std&&nachschreiber(l).length).map(l=>({ns:l,g:l.g,d,std:l.ns.std,len:l.len||1}));
    const vt=abwTag(d,"v").map(x=>({...x,vt:x.wert})), leer=ui.pa?[]:abwTag(d,"leer").filter(x=>abwReihe(x.len).every(k=>!abwBelegt(d,x.std+k)));
    const voll=new Set([...alleTermine().filter(t=>t.d===d),...nach,...vt,...leer,...sonst.map(p=>({std:p.std,len:1}))].flatMap(t=>Array.from({length:t.len},(_,j)=>t.std+j))), ende=Math.max(...voll);
    for(const q of leer){const [nd,ns]=q.wert.split("|");x+=`<div class="freistd abwl" style="grid-column:${i+2};${platz(q.std,q.len)}">${esc(gruppe(q.was)?gName(q.was):"")} verlegt auf ${nd===d?ns+". Stunde":langDatum(nd).slice(0,9)}</div>`}
    if(!ui.pa) for(let s=Math.min(...voll);s<ende;s++) if(!voll.has(s)){let len=1;while(!voll.has(s+len)&&!P.includes(s+len-1))len++;x+=`<div class="freistd" style="grid-column:${i+2};${platz(s,len)}">${len>1?len+" Freistunden":"Freistunde"}</div>`;s+=len-1}
    /* was ausfällt, macht gleichzeitigen Stunden Platz */
    const alle=[...alleTermine().filter(t=>t.d===d),...nach,...vt], tag=alle.filter(t=>!t.aus||!alle.some(q=>!q.aus&&q.std<t.std+t.len&&t.std<q.std+q.len));
    if(ui.pa) for(let s=1;s<=n;s++) if(!tag.some(t=>s>=t.std&&s<t.std+t.len)&&!sonst.some(p=>p.std===s)) x+=`<button class="plusf" data-a="paPlus" data-d="${d}" data-std="${s}" style="grid-column:${i+2};${platz(s,1)}" aria-label="${ui.pz?"Hierher verlegen":"Zusätzliche Stunde"}, ${TAGE[i+1]} ${s}. Stunde">+</button>`;
    for(const t of tag){
      /* gleichzeitige Stunden, z. B. eine zentrale Arbeit, stehen nebeneinander */
      const g=gruppe(t.g), l=t.ns?[]:S.lst.filter(l=>lstPasst(l,t)), N=tag.filter(q=>q.std<t.std+t.len&&t.std<q.std+q.len), neben=N.length>1?`;width:calc(${100/N.length}% - 2px);margin-left:${N.indexOf(t)*100/N.length}%`:"";
      if(t.vt){const a=`<b>${esc(t.vt)}</b><span class="abw">Vertretung</span>`;x+=`<div class="block vt" style="grid-column:${i+2};${platz(t.std,t.len)}${neben}"><button class="auf" data-a="paVtAuf" data-d="${d}" data-std="${t.std}" data-len="${t.len}" title="Vertretung ändern">${a}</button></div>`;continue}
      if(t.ns){const W=nachschreiber(t.ns).map(s=>s.vor+" "+s.nach[0]+".").join(", ");x+=`<div class="block ${fachKlasse(g.fach)} lang" style="grid-column:${i+2};${platz(t.std,t.len)}${neben}"><button class="auf" data-a="lstAuf" data-id="${t.ns.id}" title="${esc("Nachschreiben: "+t.ns.titel+", "+W)}"><b>${esc(gName(t.g))}</b><span><strong>Nach&shy;schreiben</strong></span><span>${esc(W)}</span></button></div>`;continue}
      const th=stdThema(t), vor=t.aus?[]:lstDanach(t);
      /* in einer kurzen Stunde ist nur für zwei Zeilen Platz, dann entfällt die Reihe */
      const kurz=t.len===1&&!t.aus&&l.length+vor.length>1;
      x+=`<div class="block ${fachKlasse(g.fach)}${ui.pz?.key===t.key?" wahlb":""}${t.key===naechste?" naechste":""}${t.aus?" aus":""}${t.len>1?" lang":""}" style="grid-column:${i+2};${platz(t.std,t.len)}${neben}">
      <button class="auf" ${ui.pa?`data-a="paWahl" data-key="${t.key}" title="Stunde ändern"`:`data-a="stunde" data-key="${t.key}" data-m="sitz" title="Sitzplan öffnen"`}><b>${esc(gName(t.g))}</b>${(a=>a?`<span class="abw">${esc(a)}</span>`:"")(abwText(t))}${l.filter(l=>!mk.includes(l.art)).map(l=>`<span><strong>${esc(l.titel)}</strong></span>`).join("")}${th&&t.len>1?`<span class="thp">${esc(th)}</span>`:""}${kurz?"":`<span>${t.aus?"Ausfall":t.r?(t.n1===t.n2?t.n1:t.n1+"–"+t.n2)+"/"+reihe(t.r).std+" · "+esc(th&&t.len===1?th:reihe(t.r).titel):th&&t.len===1?esc(th):t.zus?"zusätzlich":"ohne Reihe"}</span>`}${t.aus?"":l.filter(l=>mk.includes(l.art)).map(l=>`<span class="lstr">${esc(l.titel)}</span>`).join("")+vor.map(l=>`<span class="lstr vor">${langDatum(l.von||l.d).slice(0,9)} ${esc(l.art)}</span>`).join("")}</button></div>`;
    }
  }
  return bau(`<h1>KW ${kw(ui.w)}</h1><span class="leise">${kurzDatum(ui.w)}–${kurzDatum(plus(ui.w,4))}${plus(ui.w,4).slice(0,4)}</span><span class="lueck"></span>${kn("paAn","Ändern",{},"",!!ui.pa)}
  <select data-c="springe" class="zeitw" aria-label="Gehe zu Termin">${opt("","Gehe zu …","")}${TERMINE().map(([d,n])=>opt(d,kurzDatum(d)+" "+n)).join("")}${Object.keys(T.jahre).length>1?`<optgroup label="Schuljahr">${Object.keys(T.jahre).sort().map(j=>opt("j"+j,(j===T.aktiv?"✓ ":"")+j)).join("")}</optgroup>`:""}</select><button data-a="woche" data-n="-7" aria-label="Woche zurück" class="pfeil">‹</button><button data-a="woche" data-n="0" class="heutew" title="Aktuelle Woche">Heute</button><button data-a="woche" data-n="7" aria-label="Woche weiter" class="pfeil">›</button>`,`${ui.pa?abwStreif():""}<div class="woche${n>6?" eng":""}${ui.pa?" abwm":""}" style="--n:${n};--p:${P.length};grid-template-rows:auto ${Array.from({length:n},(_,i)=>"minmax(0,1fr)"+(P.includes(i+1)?" 16px":"")).join(" ")}">${x}${ht>=0&&!frei(h)?'<div class="uhrs" hidden><b></b></div>':""}</div>`);
}

/* ---------- Unterrichtsstunde: Sitzplan oder Liste ---------- */
function werkzeuge(t){
  const w=[["","Wählen","Auswählen"],["m+","M +","Mitarbeit plus"],["m-","M −","Mitarbeit minus"],["s+","S +","Schriftliche Mitarbeit plus"],["s-","S −","Schriftliche Mitarbeit minus"],["ha","HA fehlt","Hausaufgabe fehlt"],["ab","Fehlt","Abwesend"],["ve","Spät","Verspätet"],["st","Stört","Stört den Unterricht"],["un","Unaufm.","Unaufmerksam"],["ma","Material","Material fehlt"]];
  for(const l of leistungen(t.g,"0000",t.d).filter(l=>l.u||l.b||l.h).slice(-2)) for(const [f,an,k,n] of [["uok",l.u,"Unt.","Unterschrift"],["bok",l.b,"Ber.","Berichtigung"],["hok",l.h,"Heft.","Hefter"]]) if(an){const o=offen(l,f).length;if(o||ui.werk===`l:${l.id}:${f}`)w.push([`l:${l.id}:${f}`,`✓ ${k} ${o}`,`${n} ${l.titel}, ${o} offen`])}
  /* höchstens vier zum Abhaken, die neuesten, sonst passt die Leiste nicht */
  for(let i=11;w.length>15;) if(w[i][0]===ui.werk) i++; else w.splice(i,1);
  return w.map(([k,n,lang])=>`<button data-a="werk" data-w="${k}" aria-pressed="${ui.werk===k}" title="${esc(lang)}" aria-label="${esc(lang)}">${n}</button>`).join("")+`<span class="lueck"></span>${kn("zufall","Zufall")}${kn("gruppen","Gruppen")}`;
}
/* Verspätet und Abwesend gelb, alle anderen Mängel rot; stark = kräftiger, ab S.wert.marke Einträgen */
const farbe=(a,stark)=>(a==="ve"||a==="ab"?"gelb":"neg")+(stark?"2":"");
const wertFarbe=w=>w>1?"pos2":w>0?"pos":w<-1?"neg2":w<0?"neg":"";
const wertMarke=(e,n)=>`<span class="mk ${wertFarbe(e.w)}">${n} ${plusText(e.w)}</span>`;
function marken(es){
  return es.map(e=>e.a==="m"||e.a==="s"?wertMarke(e,ARTEN[e.a].kurz):e.a==="ab"?`<span class="mk gelb">${e.ok?"entschuldigt":"fehlt"}</span>`:`<span class="mk ${farbe(e.a)}">${ARTEN[e.a].kurz}</span>`).join("");
}
function sitzInhalt(s,es,b,mk=[],nz){return `<span class="vn">${esc(s.vor)}${ks(s.id)}${nz?`<span class="nzz" aria-label="Notiz">${bild("notiz")}</span>`:""}${mk.length?`<span class="warn${mk.every(([a])=>a==="ve")?" gelb2":""}" aria-label="Markiert: ${mk.map(([a,n])=>n+"× "+ARTEN[a].name).join(", ")}">!</span>`:""}</span><span class="nn"><span>${esc(s.nach)}</span>${b?`<i title="Stand im Thema">${b.n?plusText(b.sum):"–"}</i>`:""}</span><span class="marken">${marken(es)}</span>`}
function vStunde(){
  const t=terminAus(ui.key); if(!t) return bau("<h1>Keine Stunde vorhanden</h1>","<p>Lege zuerst unter „Einrichten“ einen Stundenplan an.</p>");
  const T=termine(t.g), i=T.indexOf(t);
  const plan=ui.entwurf||planFuer(t), std=standardPlan(t), plaene=S.plaene.filter(p=>p.kl===gruppe(t.g).kl&&(!p.g||p.g===t.g));
  if(ui.entwurf) return vUmbau(t,plan);
  if(ui.modus==="druck") return vBlatt(t);
  const gm=grModus(t)&&ui.modus==="sitz", gl=gm&&grAkt(t);
  const pfeil=(k,z,n)=>`<button data-a="stunde" data-key="${k?.key||""}" class="pfeil" aria-label="${n}"${k?"":" disabled"}>${z}</button>`;
  return bau(`${gm||t.zus?fachTitel(t.g):fachTitel(t.g,1)}<span>${kurzDatum(t.d)===kurzDatum(heute())?"Heute":langDatum(t.d).slice(0,9)} · ${stdText(t)}</span>${gm?`<select data-c="grLst" class="breit grl" aria-label="Zu welcher Leistung gehören die Gruppen">${grLst(t).map(l=>opt(l.id,l.titel+" · "+lstDatum(l),gl.id)).join("")}${opt("neu",gl.id==="neu"?gl.titel+" (neu)":"Neue Gruppenarbeit",gl.id)}</select>`:t.aus||!t.r?`<span class="leise kurz">${t.aus?"Ausfall":reiheText(t)}</span>`:`<button class="kurz rlk" data-a="zurReihe" data-g="${t.g}" data-id="${t.r}" title="In Reihen öffnen"><span>${reiheText(t)}</span></button>`}<span class="lueck"></span>${pfeil(T[i-1],"‹","Vorige Stunde")}${pfeil(T[i+1],"›","Nächste Stunde")}${kn("modus","Sitzplan",{m:"sitz"},"",ui.modus==="sitz")}${kn("modus","Liste",{m:"liste"},"",ui.modus==="liste")}`,
  ui.modus==="sitz"?grStreif(t,plan)+(gm?grRaster(t,plan,gl):sitzRaster(t,plan)):haZeile(t)+vListe(t), gm?grWerk():ui.modus==="sitz"?werkzeuge(t):"",
  `${ui.modus==="sitz"?`<label>Sitzplan <select data-c="planWahl" aria-label="Sitzplan auswählen">${plan.id?"":opt("",plan.name,"")}${plaene.map(p=>opt(p.id,p.name+(p.ab?" ab "+kurzDatum(p.ab.split("|")[0]):""),plan.id)).join("")}</select></label>${kn("umbau","Sitze ändern")}${kn("drehen","Plan drehen")}${kn("modus","Drucken oder als Bild",{m:"druck"})}`:""}${kn("einstZu","Punkte und Einträge einstellen",{k:"punkte"})}${kn("ausfall",t.aus?"Stunde findet doch statt":"Stunde fällt aus")}`);
}
/* läuft eine Gruppenarbeit, steht oben seit wann; ein Tipp holt den normalen Sitzplan zurück */
function grStreif(t,p){
  if(!p.gr) return ""; const n=p.ab?termine(t.g).filter(q=>!q.aus&&abWert(q.d,q.std)>=p.seit&&abWert(q.d,q.std)<=abWert(t.d,t.std)).length:0;
  return `<div class="grs"><span><b>Gruppenarbeit${(x=>x?" "+esc(x):"")(S.lst.find(l=>l.id===p.lst)?.th)}</b> ${!n?"nur in dieser Stunde":n>1?`seit ${langDatum(p.seit.slice(0,10)).slice(0,9)}, zum ${n}. Mal`:"ab dieser Stunde"}</span>${kn("grEnde","Zurück zum normalen Sitzplan")}</div>`;
}
/* links die letzte Stunde mit Notiz und Hausaufgabe, rechts die neuen Felder; im Sitzplan neben dem Pult */
function haZeile(t,mitte=""){
  const D=t.aus?[]:lstDanach(t); if(D.length) mitte=`<div class="pvor">${mitte}${D.map(l=>`<button data-a="lstAuf" data-id="${l.id}" title="${esc(l.titel)} in Schriftliches öffnen">Nächste Stunde<b>${esc(l.art)} ${langDatum(l.von||l.d).slice(0,9)}</b></button>`).join("")}</div>`;
  const v=vorStunde(t), n=v&&[stdThema(v),S.std[v.key]?.notiz].filter(Boolean).join(" · "), h=v&&haText(v), i=S.std[t.key]||{}, l=stdLst(t);
  const feld=(c,k,name,wert,platz,zu)=>`<label class="fe"><b>${name}</b><input data-c="${c}" data-k="${k}" value="${esc(wert||"")}"${zu?" disabled":""} placeholder="${platz}" aria-label="${name}"></label>`;
  return `<div class="haz${mitte?" mitp":""}"><button class="hah" data-a="hist" title="Alle Stunden öffnen"><b>${v?"Letzte Stunde "+langDatum(v.d).slice(0,9):"Erste Stunde"}<i>Alle Stunden</i></b>${n?`<span class="${h?"":"zwei"}">${esc(n)}</span>`:""}${h?`<span><span class="leise">Hausaufgabe:</span> ${esc(h)}</span>`:""}${n||h||!v?"":'<span class="leise">Nichts notiert</span>'}</button>${mitte}<div class="haf">${feld("stundenThema","th","Thema der Stunde",stdThema(t),"")}${feld("stundenNotiz","sn","Notiz zur Stunde",i.notiz,"auch nächstes Mal zu sehen")}${feld("stundenHa","ha","Neue Hausaufgabe",i.ha,"bis zur nächsten Stunde",t.aus)}<div class="fl"><label class="fe"><b>Schriftliche Leistung</b><select data-c="stundenLst" aria-label="Schriftliche Leistung">${opt("-","keine",l?.id||"-")}${S.lst.filter(q=>q.g===t.g).sort((a,b)=>a.d<b.d?1:-1).map(q=>opt(q.id,q.titel+" · "+lstDatum(q),l?.id)).join("")}<optgroup label="Neu anlegen">${LARTEN.map(a=>opt("neu:"+a,"+ "+a,"")).join("")}</optgroup></select></label>${l?kn("lstAuf","Öffnen",{id:l.id}):""}</div></div></div>`;
}
/* Historie: alle Stunden mit Thema, Notiz, Hausaufgabe oder Schülernotiz, neueste zuerst */
function histSeite(){
  const t=terminAus(ui.key); if(!t) return "";
  const N=nzJeStunde();
  const L=termine(t.g).filter(q=>ui.hr?q.r===t.r:q===t||stdThema(q)||S.std[q.key]?.notiz||S.std[q.key]?.ha||N[q.key]).reverse();
  return `<div class="decke dunkler" data-a="histZu"></div><aside class="seite" role="dialog" aria-label="Alle Stunden"><div class="zeile"><h1>${esc(gName(t.g))}, alle Stunden</h1><span class="lueck"></span>${kn("histZu","Schließen")}</div>
  <div class="zeile">${kn("histNeu","+ Neue Notiz",{},"haupt")}<span class="leise">für ${langDatum(t.d)}</span></div>
  <div class="zeile"><input id="hsuche" data-k="hsuche" type="search" value="${esc(ui.hs||"")}" placeholder="Suchen" aria-label="Stunden durchsuchen">${t.r?kn("histReihe","Nur diese Reihe",{},"",!!ui.hr):""}</div>
  ${L.map(q=>`<div class="stk${q===t?" jetzt":""}"><div><button class="lk" data-a="stunde" data-key="${q.key}" title="Stunde öffnen"><b>${langDatum(q.d).slice(0,9)}</b></button><span class="leise">${q===t?"diese Stunde · ":""}${q.aus?"Ausfall":reiheText(q)}</span></div>${NZF.map(([f,n])=>`<label class="nzl"><span>${n}</span>${nzFeld(q,f,n)}</label>`).join("")}${nzSchueler(q,N)}</div>`).join("")}<p class="leise" id="hleer"${L.length?" hidden":""}>${L.length?"Keine Stunde gefunden.":"Noch nichts notiert."}</p></aside>`;
}
/* Thema, Notiz und Hausaufgabe einer Stunde, in „Alle Stunden“ und in Reihen direkt änderbar */
const NZF=[["th","Thema"],["notiz","Notiz"],["ha","Hausaufgabe"]];
const nzJeStunde=()=>{const N={};for(const n of S.notiz)if(n.a==="t"&&schueler(n.s))(N[n.r]??=[]).push(n);return N};
const nzFeld=(q,f,n)=>`<textarea rows="1" data-c="nzStd" data-f="${f}" data-key="${q.key}" data-k="nz${f}${q.key}" aria-label="${n}, ${langDatum(q.d).slice(0,9)}"${f==="ha"&&q.aus?" disabled":""}>${esc(f==="th"?stdThema(q):S.std[q.key]?.[f]||"")}</textarea>`;
const nzSchueler=(q,N)=>`<div class="nzs">${(N[q.key]||[]).map(n=>`<button data-a="notizI" data-i="${n.i}" title="Notiz ändern"><span class="leise">${esc(schueler(n.s).vor+" "+schueler(n.s).nach)}:</span> ${esc(n.x)}</button>`).join("")}${kn("histNeu","+ Schüler",{key:q.key},"vs")}</div>`;
/* alle Stunden der gewählten Reihe als Tabelle */
function reihenStunden(r){
  const L=termine(r.g).filter(t=>t.r===r.id), N=nzJeStunde(), h=heute(); if(!L.length) return "";
  return `<table class="nzt"><thead><tr><th>Stunde</th>${NZF.map(x=>`<th class="l">${x[1]}</th>`).join("")}<th class="l">Zu Schülern</th></tr></thead><tbody>${L.map(t=>`<tr${t.d===h?' class="jetzt"':""}><td><button class="lk" data-a="stunde" data-key="${t.key}" data-m="sitz" title="Stunde öffnen"><b>${langDatum(t.d).slice(0,9)}</b></button><br><span class="leise">${t.n1===t.n2?t.n1:t.n1+"–"+t.n2}/${r.std}</span></td>${NZF.map(([f,n])=>`<td class="l">${nzFeld(t,f,n)}</td>`).join("")}<td class="l">${nzSchueler(t,N)}</td></tr>`).join("")}</tbody></table>`;
}
/* neue Notiz aus der Historie: für die ganze Klasse (Notiz zur Stunde) oder für einen Schüler */
function histNotiz(){
  const q=ui.nz, t=terminAus(q.r);
  return `<div class="decke dunkler ganz" data-a="nzOk"></div><div class="fenster ganz" role="dialog" aria-label="Neue Notiz"><h2>Neue Notiz</h2>
  <div class="zeile"><b>${esc(gName(q.g))}</b><span class="leise">${langDatum(t.d)}, ${t.std}. Stunde</span></div>
  <div class="zeile"><label>Für <select id="nzf" aria-label="Für wen">${opt("","Ganze Klasse","")}${sch(q.g).map(s=>opt(s.id,s.nach+", "+s.vor,"")).join("")}</select></label></div>
  <textarea id="nzx" data-k="nzx" rows="4" aria-label="Notiz"></textarea>
  <div class="zeile" style="margin:12px 0 0"><span class="lueck"></span>${kn("nzZu","Abbrechen")}${kn("nzOk","Speichern",{},"haupt")}</div></div>`;
}
function histFiltern(){
  const e=$("#hsuche"); if(!e) return; ui.hs=e.value; const w=e.value.toLowerCase().split(/\s+/).filter(Boolean), K=$$(".stk"); let n=0;
  for(const k of K){const x=k.textContent.toLowerCase();k.hidden=!w.every(q=>x.includes(q));n+=!k.hidden} $("#hleer").hidden=!!n;
}
function sitzRaster(t,plan,umbau){
  const es={}; for(const e of stundenEintraege(t)) (es[e.s]??=[]).push(e);
  const r=t.r&&reihe(t.r), sp=r&&spanne(r), sam=sp&&!umbau?sammeln(t.g,sp.von,t.d):null, lw=ui.werk.startsWith("l:")&&!umbau?ui.werk.split(":"):null, l=lw&&S.lst.find(l=>l.id===lw[1]);
  const voll={}; for(const s in plan.sitze) voll[plan.sitze[s].join()]=s;
  const spalten=[...Array(plan.sp).keys()], zeilen=[...Array(plan.z).keys()]; if(S.drehen){spalten.reverse();zeilen.reverse()}
  const dran=umbau?{}:ohneEintrag(t), geb=umbau?{}:gebNah(t);
  const P=Object.values(plan.sitze), cVoll=new Set(P.map(p=>p[1])), rVoll=new Set(P.map(p=>p[0]));
  let x="";
  for(const z of zeilen) for(const c of spalten){
    const sid=voll[z+","+c], ort=`data-z="${z}" data-s="${c}"`, s=sid&&schueler(sid);
    if(!s){x+=rVoll.has(z)&&cVoll.has(c)||umbau?`<div class="leer${rVoll.has(z)&&cVoll.has(c)?"":" gang"}" ${ort} ${umbau?"":`style="box-shadow:none"`}></div>`:"<div></div>";continue}
    const e=es[sid]||[], of=l&&l.noten[sid]&&l.noten[sid]!=="n.v."&&!l[lw[2]][sid];
    x+=`<button class="sitz${e.some(e=>e.a==="ab")?" fehlt":""}${ui.pop===sid||ui.wahl===sid?" wahl":""}${of?" offen":""}${sid in dran||sid in geb?" dran":""}" ${umbau?"":`data-a="sitz"`} data-sid="${sid}" ${ort}>${sitzInhalt(s,umbau?[]:e,sam?bilanz(sam[sid]):null,sam?markiert(sam[sid]):[],!umbau&&notizAn("t",t.key,sid))}${sid in geb?`<span class="ohne geb${geb[sid].heut?" j":""}">${bild("torte")}${geb[sid].w}</span>`:sid in dran?`<span class="ohne">${dran[sid]?dran[sid]+"× ohne":"noch nichts"}</span>`:""}</button>`;
  }
  const pult=(p=>umbau?p:haZeile(t,p))(`<div class="pult">Pult</div>`);
  return `${S.drehen?pult:""}<div class="raum${umbau?" umbau":""}" style="grid-template-columns:${spalten.map(c=>cVoll.has(c)?"minmax(0,1fr)":umbau?"34px":"16px").join(" ")};${umbau?"grid-auto-rows:84px":""}">${x}</div>${S.drehen?"":pult}`;
}
/* nur die Namen auf ihren Plätzen, ohne Einträge, Kürzel und Notizen, als Blatt A4 quer */
function vBlatt(t){
  const voll=ui.namen!=="vor";
  return bau(`${fachTitel(t.g)}<span>Sitzplan ohne Einträge</span><span class="lueck"></span>${kn("modus","Fertig",{m:"sitz"})}`,
  `<canvas id="blatt" width="2970" height="2100" role="img" aria-label="Sitzplan ${esc(gName(t.g))}"></canvas>`,"",
  `${kn("umbau","Sitze ändern")}${kn("einstZu","Punkte und Einträge einstellen",{k:"punkte"})}`,
  `<span class="seg">${kn("blattNamen","Vor- und Nachname",{n:""},"",voll)}${kn("blattNamen","Nur Vorname",{n:"vor"},"",!voll)}</span>${kn("drehen","Plan drehen")}<span class="lueck"></span>${kn("blattBild","Als Bild speichern")}${kn("blattDruck","Drucken",{},"haupt")}`);
}
function blattMalen(){
  const c=$("#blatt"), t=terminAus(ui.key); if(!c||!t) return;
  const p=planFuer(t), x=c.getContext("2d"), B=c.width, H=c.height, R=120, f=(n,g)=>{x.font=g+" "+n+"px Archivo, Arial, sans-serif"};
  const orte=Object.values(p.sitze), sp=[...new Set(orte.map(o=>o[1]))], ze=[...new Set(orte.map(o=>o[0]))], voll=ui.namen!=="vor";
  const auf=(L,n)=>{L.sort((a,b)=>a-b);const o={};let q=0;L.forEach((v,i)=>{if(i){q+=1+Math.min(v-L[i-1]-1,1)*n}o[v]=q});return [o,q+1]};
  const [X,nx]=auf(sp,.3), [Y,ny]=auf(ze,.3);
  x.fillStyle="#fff";x.fillRect(0,0,B,H);x.fillStyle="#0b1626";x.textBaseline="alphabetic";x.textAlign="left";
  f(76,700);x.fillText("Sitzplan "+gName(t.g),R,R+60);f(44,400);x.textAlign="right";x.fillText(langDatum(t.d).slice(3)+(langDatum(t.d).length<12?t.d.slice(0,4):""),B-R,R+60);
  const pult=100, oben=R+130+(S.drehen?pult+50:0), hoch=H-R-oben-(S.drehen?0:pult+50), bw=(B-2*R)/nx, bh=Math.min(hoch/ny,330), a=14;
  x.textAlign="center";x.lineWidth=4;x.strokeStyle="#0b1626";
  const passt=(s,n,g,max)=>{f(n,g);const b=x.measureText(s).width;if(b>max){n=Math.max(22,Math.floor(n*max/b));f(n,g)}while(x.measureText(s).width>max&&s.length>3)s=s.replace(/.…?$/,"…");return s};
  for(const id in p.sitze){
    const s=schueler(id); if(!s) continue; let [z,q]=p.sitze[id], l=X[q], o=Y[z]; if(S.drehen){l=nx-1-l;o=ny-1-o}
    const L=R+l*bw+a, O=oben+o*bh+a, W=bw-2*a, K=bh-2*a, M=L+W/2, g=Math.min(64,K*.34);
    x.strokeRect(L,O,W,K); x.fillText(passt(s.vor,g,700,W-28),M,O+K/2+(voll?-g*.1:g*.36)); if(voll) x.fillText(passt(s.nach,g*.76,400,W-28),M,O+K/2+g*.85);
  }
  const py=S.drehen?R+130:oben+ny*bh+50; x.strokeRect(B/2-300,py,600,pult); f(48,400); x.fillText("Pult",B/2,py+66);
}
function vUmbau(t,p){
  return bau(`${p.gruppe?`<input data-c="planTh" data-k="pt" class="pth" value="${esc(p.thema||"")}" placeholder="Thema der Gruppenarbeit" aria-label="Thema der Gruppenarbeit">`:`<input data-c="planName" data-k="pn" value="${esc(p.name)}" aria-label="Name des Sitzplans">`}<span class="lueck"></span>${kn("umbauZurueck","Abbrechen")}${kn("planSpeichern","Nur für diese Stunde",{fuer:"eine"})}${kn("planSpeichern","Ab dieser Stunde",{fuer:"ab"},"haupt")}`,
  `${sitzRaster(t,p,true)}<p class="leise">Ziehe einen Namen auf einen anderen Platz oder tippe zwei Namen nacheinander an. ${ui.entwurf.gruppe?"Die Gruppen gelten nur in diesem Fach, bis du zum normalen Sitzplan zurückkehrst.":"Frühere Stunden behalten ihren Sitzplan."}</p>`,
  [["reihen","Reihen"],["u","U-Form"],["einzel","Einzeln"],["g2","2er"],["g3","3er"],["g4","4er"],["g5","5er"],["g6","6er"]].map(([v,n])=>kn("vorlage",n,{v},"",ui.entwurf.art===v)).join("")+`<span class="lueck"></span>${kn("mischen","Mischen")}${kn("platz","+ Spalte",{f:"sp"})}${kn("platz","+ Zeile",{f:"z"})}`);
}
/* je Stunde -2 bis +2, eine Doppelstunde also -4 bis +4 */
const wertWahl=(sid,a,e,len)=>`<span class="seg${len>1?" eng":""}">${Array.from({length:4*len+1},(_,i)=>i-2*len).map(w=>kn("wert",plusText(w),{sid,art:a,w},"f-"+wertFarbe(w),e&&e.w===w)).join("")}</span>`;
/* Liste bei Doppelstunden: − Wert +, sonst würde die Tabelle zu breit */
const zaehler=(sid,a,e)=>`<span class="seg zaehl">${kn("stufe","−",{sid,w:a+"-"})}<output class="${e?wertFarbe(e.w):""}">${e?plusText(e.w):""}</output>${kn("stufe","+",{sid,w:a+"+"})}</span>`;
function vListe(t){
  const feld=(sid,a,e)=>t.len>1?zaehler(sid,a,e):wertWahl(sid,a,e,1);
  const es={}; for(const e of stundenEintraege(t)) (es[e.s]??={})[e.a]=e;
  return `<table><thead><tr><th>Name</th><th>Mitarbeit</th><th>Schriftliche Mitarbeit</th>${["ha","ab","ve","st","un","ma"].map(a=>`<th>${ARTEN[a].name}</th>`).join("")}<th>Notiz</th></tr></thead><tbody>${sch(t.g).map(s=>{const e=es[s.id]||{};
  return `<tr><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}</td><td>${feld(s.id,"m",e.m)}</td><td>${feld(s.id,"s",e.s)}</td>${["ha","ab","ve","st","un","ma"].map(a=>`<td>${a==="ab"&&e.ab?kn("art",e.ab.ok?"entschuldigt":"fehlt",{sid:s.id,art:a},"vs f-gelb",true):`<button class="hk f-${farbe(a)}" data-a="art" data-sid="${s.id}" data-art="${a}" aria-pressed="${!!e[a]}" aria-label="${ARTEN[a].name}, ${esc(s.vor)}">✓</button>`}</td>`).join("")}<td>${notizKnopf("t",t.key,s.id,t.g)}</td></tr>`}).join("")}</tbody></table>`;
}
/* ---------- Gruppen im Sitzplan: jeder Tisch ist eine Gruppe, die Note steht im Balken darüber ---------- */
const grModus=t=>ui.grm===t.key;
const grWerk=()=>kn("grAus","Gruppen",{},"",true)+kn("grUm","Umsetzen")+'<span class="lueck"></span>'+kn("grLos","Neu losen")+kn("grAus","Fertig",{},"haupt");
const grNotenfeld=(l,n)=>`<input class="note" data-gnote="${l.id}|${n}" data-k="gn${n}" data-spalte="grn" value="${zeigNote(grNote(l,n))}" autocomplete="off"${GROB} aria-label="Note für Gruppe ${n}">`;
const grThemafeld=(l,n)=>`<input data-c="grThema" data-l="${l.id}" data-n="${n}" data-k="gt${n}" value="${esc(l.gt?.[n]||"")}" placeholder="Thema" aria-label="Thema der Gruppe ${n}">`;
/* Note, die von der Gruppennote abweicht */
const grEigen=(l,sid)=>{const n=l.gr?.[sid],x=l.noten[sid]||"";return n&&x&&(l.ge?.[sid]||x!==grNote(l,n))?x:""};
function grRaster(t,plan,l){
  const G=grTischeVon(t), {ok,nr}=grTische(l,G), P=Object.values(plan.sitze), cVoll=new Set(P.map(p=>p[1])), rVoll=new Set(P.map(p=>p[0]));
  const spalten=[...Array(plan.sp).keys()], zeilen=[...Array(plan.z).keys()]; if(S.drehen){spalten.reverse();zeilen.reverse()}
  /* je Sitzreihe zwei Rasterzeilen: der Balken, wenn hier ein Tisch beginnt, dann die Plätze */
  const ort=s=>[zeilen.indexOf(plan.sitze[s][0]),spalten.indexOf(plan.sitze[s][1])], F=G.map(m=>{const O=m.map(ort),z=O.map(o=>o[0]),c=O.map(o=>o[1]);return {m,z0:Math.min(...z),z1:Math.max(...z),c0:Math.min(...c),c1:Math.max(...c)}});
  const beginnt=new Set(ok?F.map(f=>f.z0):[]), fehlt=new Set(stundenEintraege(t).filter(e=>e.a==="ab").map(e=>e.s));
  const hoehe=zeilen.map((z,i)=>(beginnt.has(i)?(i?"60px":"46px"):rVoll.has(z)&&i?rVoll.has(zeilen[i-1])?"8px":"16px":"0")+" "+(rVoll.has(z)?"84px":"0")).join(" ");
  const tisch=(f,i)=>{const n=nr[i];return `<div class="tgr" style="grid-area:${2*f.z0+1}/${f.c0+1}/${2*f.z1+3}/${f.c1+2};margin-top:${f.z0?14:0}px"><div class="tgk"><b>${f.c1>f.c0&&cVoll.size<7?"Gruppe ":"Gr. "}${n}</b>${f.c1>f.c0?grThemafeld(l,n):""}${grNotenfeld(l,n)}</div></div>`};
  const platz=s=>{const q=schueler(s.id),[z,c]=ort(s.id),n=l.gr?.[s.id],i=G.findIndex(m=>m.includes(s.id)),x=grEigen(l,s.id),fremd=!ok||n!==nr[i];
    return `<button class="sitz${fehlt.has(s.id)?" fehlt":""}${ui.pop===s.id?" wahl":""}" data-a="sitz" data-sid="${s.id}" style="grid-area:${2*z+2}/${c+1}"><span class="vn">${esc(q.vor)}${ks(s.id)}</span><span class="nn"><span>${esc(q.nach)}</span></span><span class="gre">${fremd?`<span class="ks">${n?"Gr. "+n:"ohne Gruppe"}</span>`:""}${x?`<b title="eigene Note">eigene ${zeigNote(x)}</b>`:""}</span></button>`};
  const pult=`<div class="grf"><label class="fe"><b>Thema der Stunde</b><input data-c="stundenThema" data-k="th" value="${esc(stdThema(t))}" aria-label="Thema der Stunde"></label><div class="pult">Pult</div><span>${l.id==="neu"?"":kn("lstAuf","In Schriftliches öffnen",{id:l.id})}</span>${ok?'<span class="leise hin">Die Note im Balken gilt für alle am Tisch. Für eine eigene Note den Schüler antippen.</span>':""}</div>`;
  const hinweis=ok?"":`<div class="rvz"><span><b>${Object.keys(l.gr||{}).length?"Die Gruppen sitzen nicht zusammen.":"Hier gibt es noch keine Gruppen."}</b></span><span class="zeile" style="margin:0">${kn("grTisch","Tische als Gruppen nehmen")}${Object.keys(l.gr||{}).length?kn("grUm","Nach Gruppen setzen",{nach:1},"haupt"):""}</span></div><br>`;
  return `${hinweis}${S.drehen?pult:""}<div class="raum grr" style="grid-template-columns:${spalten.map(c=>cVoll.has(c)?"minmax(0,1fr)":"16px").join(" ")};grid-template-rows:${hoehe}">${ok?F.map((f,i)=>[f,i]).sort(([a],[b])=>a.z0-b.z0||a.c0-b.c0).map(([f,i])=>tisch(f,i)).join(""):""}${sch(t.g).filter(s=>plan.sitze[s.id]).sort((a,b)=>{const p=ort(a.id),q=ort(b.id);return p[0]-q[0]||p[1]-q[1]}).map(platz).join("")}</div>${S.drehen?"":pult}`;
}
const grWahlfeld=(l,sid)=>`<select data-c="grWechsel" data-l="${l.id}" data-sid="${sid}" aria-label="Gruppe von ${esc(schueler(sid).vor)}">${opt("","–",String(l.gr?.[sid]||""))}${Array.from({length:l.gn||0},(_,i)=>opt(String(i+1),"Gruppe "+(i+1),String(l.gr?.[sid]||""))).join("")}</select>`;
/* eigen = Feld im Sitzplan: zeigt nur eine abweichende Note, leer heißt Gruppennote */
const einzelNote=(l,s,eigen)=>`<input class="note${!eigen&&l.gr?.[s.id]&&!grEigen(l,s.id)?" wieg":""}"${eigen?' data-eigen="1"':""} data-lnote="${l.id}|${s.id}" data-k="l${s.id}" data-spalte="lst" value="${zeigNote(eigen&&l.gr?.[s.id]?grEigen(l,s.id):l.noten[s.id])}" autocomplete="off"${GROB} aria-label="Note ${esc(s.vor)}">`;
function grFenster(t){
  const s=schueler(ui.pop), l=grAkt(t), n=l.gr?.[s.id]; if(!s) return "";
  return `<div class="decke" data-a="popZu"></div><div class="fenster grfe" role="dialog" aria-label="${esc(s.vor)}"><h2>${nameLink(s)}${ks(s.id)}</h2>
  <div class="zeile"><span class="lab">Gruppe</span>${grWahlfeld(l,s.id)}</div><div class="zeile"><span class="lab">Gruppennote</span><b>${n&&grNote(l,n)?zeigNote(grNote(l,n)):"–"}</b></div>
  <div class="zeile"><span class="lab">Eigene Note</span>${einzelNote(l,s,1)}<span class="leise">${n?"leer = es gilt die Gruppennote":""}</span></div>
  <div class="zeile" style="margin:0"><span class="lueck"></span>${kn("popZu","Fertig",{},"haupt")}</div></div>`;
}
/* Name in der Kopfzeile eines Fensters führt zur Schülerseite */
const nameLink=s=>kn("kind",esc(s.vor+" "+s.nach),{sid:s.id},"zurS").replace("<button",'<button title="Schülerseite öffnen"');
function fenster(){
  const t=terminAus(ui.key), s=schueler(ui.pop); if(!t||!s) return ""; if(grModus(t)&&ui.modus==="sitz") return grFenster(t);
  const e=a=>eintrag(t,s.id,a), ha=haLetzte(t), ab=e("ab"), r=t.r&&reihe(t.r), mk=r?markiert(sammeln(t.g,spanne(r).von,t.d)[s.id]):[];
  return `<div class="decke" data-a="popZu"></div><div class="fenster" role="dialog" aria-label="${esc(s.vor)}"><h2>${nameLink(s)}${ks(s.id)}</h2>${mk.length?`<p class="rot" style="margin:-4px 0 10px">Im Thema: ${mk.map(([a,n])=>n+"× "+ARTEN[a].name).join(", ")}</p>`:""}${ha?`<p class="hap"><span class="leise">Hausaufgabe vom ${langDatum(ha.d).slice(0,9)}:</span> ${esc(haText(ha))}</p>`:""}
  <div class="zeile"><span class="lab">Mitarbeit</span>${wertWahl(s.id,"m",e("m"),t.len)}</div><div class="zeile"><span class="lab">Schriftlich</span>${wertWahl(s.id,"s",e("s"),t.len)}</div>
  <div class="arten">${kn("art",ab?(ab.ok?"Entschuldigt":"Fehlt"):"Abwesend",{sid:s.id,art:"ab"},"f-gelb",!!ab)}${[["ha","Hausaufgabe fehlt"],["ve","Verspätet"],["st","Stört"],["un","Unaufmerksam"],["ma","Material fehlt"]].map(([a,n])=>kn("art",n,{sid:s.id,art:a},"f-"+farbe(a),!!e(a))).join("")}${(f=>f?kn("kind","Abwesend bis "+kurzDatum(f.bis)+" · ändern",{sid:s.id},"ganz"):kn("fernNeu","Länger abwesend",{sid:s.id,d:t.d},"ganz"))(fernVon(s.id,t.d)[0])}</div>
  <div class="zeile" style="margin:0">${kn("detail","Alle Einträge",{sid:s.id})}${notizKnopf("t",t.key,s.id,t.g,"Notiz")}<span class="lueck"></span>${kn("popZu","Fertig",{},"haupt")}</div></div>`;
}

/* ---------- Notizen ---------- */
const ks=sid=>staendig(sid).map(n=>`<span class="ks" aria-label="${esc(n.x)}">${esc(n.k||"!")}</span>`).join("");
/* gefüllt = es gibt eine Notiz; der Text steht nie offen im Sitzplan */
function notizKnopf(a,r,sid,g,wort=""){
  const n=notizAn(a,r,sid);
  return `<button data-a="notiz" data-t="${a}" data-r="${esc(r)}" data-s="${sid}" data-g="${g}" class="nz${n?" da":""}${wort?" wort":""}" title="${esc(n?.x||"Notiz")}" aria-label="Notiz${sid?" zu "+esc(schueler(sid).vor):""}${n?", vorhanden":""}">${bild("notiz")}${wort}</button>`;
}
function notizFenster(){
  if(ui.nz.a==="neu") return histNotiz();
  const q=ui.nz, fest=q.a==="f", s=schueler(q.s), z=notizZu({...q,d:heute()}), G=s&&q.a==="s"?S.gruppen.filter(g=>sch(g.id).includes(s)):[];
  return `<div class="decke dunkler ganz" data-a="nzOk"></div><div class="fenster ganz" role="dialog" aria-label="Notiz"><h2>${s?esc(s.vor+" "+s.nach):"Notiz"}</h2>
  <div class="zeile">${fest?`<label>Kürzel <input id="nzk" maxlength="3" value="${esc(q.k||"")}" style="width:76px;text-transform:uppercase" aria-label="Kürzel"></label><span class="leise">Steht hinter dem Namen, ohne Kürzel ein „!“.</span>`:q.a==="s"?`<label>Fach <select id="nzg" aria-label="Fach">${opt("","Allgemein",q.g)}${G.map(g=>opt(g.id,g.fach,q.g)).join("")}</select></label>`:`<b>${esc(z.zu)}</b><span class="leise">${esc([z.fach,q.a==="t"?langDatum(z.d)+", "+z.wo:""].filter(Boolean).join(" · "))}</span>`}</div>
  <textarea id="nzx" data-k="nzx" rows="${fest?2:5}"${fest?' placeholder="z. B. sitzt vorn (Brille)"':""} aria-label="Notiz">${esc(q.x)}</textarea>
  <div class="zeile" style="margin:12px 0 0">${q.i?kn("nzWeg","Löschen",{i:q.i}):""}<span class="lueck"></span>${kn("nzZu","Abbrechen")}${kn("nzOk","Speichern",{},"haupt")}</div></div>`;
}
function vKind(){
  if(!S.klassen.length) return bau("<h1>Noch keine Klasse</h1>",kn("ansicht","Klasse anlegen",{v:"einst"},"haupt"));
  const k=klasse(ui.kl)||klasse(gruppe(ui.g)?.kl)||S.klassen[0], K=leute(k), i=K.findIndex(s=>s.id===ui.kind), s=K[i];
  const pf=(q,z,n)=>`<button data-a="kind" data-sid="${q?.id||""}" class="pfeil" aria-label="${n}"${q?"":" disabled"}>${z}</button>`;
  const oben=`<div class="gruppen wg"><div class="wgr" role="group" aria-label="Klasse">${S.klassen.map(q=>kn("kl",esc(q.name),{k:q.id},"wkl",q===k)).join("")}</div></div>${s?pf(K[i-1],"‹","Voriger Schüler")+pf(K[i+1],"›","Nächster Schüler"):""}<select data-c="kind" class="breit zeitw" aria-label="Schüler">${opt("",k.kurs?"Ganzer Kurs":"Ganze Klasse",s?.id||"")}${K.map(q=>opt(q.id,q.nach+", "+q.vor,s?.id)).join("")}</select>`;
  if(!s) return bau(oben+'<span class="filterw"></span>',`<table><thead><tr><th>Name${klein(K.length+" Schüler")}</th><th>Notizen</th><th class="l">Neueste Notiz</th><th></th></tr></thead><tbody>${(ui.tipp?S.klassen.flatMap(k=>k.schueler):K).map(q=>{const N=notizenVon(q.id),n=N[0];return `<tr><td class="name">${kn("kind",esc(q.nach+", "+q.vor)+ks(q.id),{sid:q.id})}${ui.tipp||k.kurs?`<span class="leise">${esc(herkunft(q))}</span>`:""}</td><td>${N.length||""}</td><td class="l text">${n?`<span class="leise">${kurzDatum(n.d)} · ${esc(n.zu)}</span><br>${esc(n.n.x)}`:""}</td><td>${notizNeu(q.id,"+ Notiz")}</td></tr>`}).join("")}</tbody></table>`);
  const FS=staendig(s.id), N=notizenVon(s.id), Z=N.filter(n=>!ui.nf||n.n.a===ui.nf), G=S.gruppen.filter(g=>sch(g.id).includes(s)), E=FIXBAR.filter(z=>S.zeitraeume.some(q=>q.id===z));
  /* frühere Schuljahre aus dem Archiv, eine Zeile je Jahr und Fach */
  const frueh=Object.values(archivAlle().filter(a=>a.neu&&a.jahr<T.aktiv).reduce((o,a)=>{const n=a.n.find(q=>q.id===s.id);if(n)(o[a.jahr+a.fach]??={jahr:a.jahr,fach:a.fach})[a.z]=n.e;return o},{}));
  return bau(oben+`<select data-c="nf" class="filterw" aria-label="Notizen filtern">${filterOpt("nf")}</select>`,
  `<div class="zeile"><h1>${esc(s.vor+" "+s.nach)}${ks(s.id)}</h1><span class="leise">Klasse ${esc(k.name)}</span><label>Geboren <input data-c="sGeb" data-sid="${s.id}" data-k="kg${s.id}" value="${datumText(s.geb)}" placeholder="TT.MM.JJJJ" inputmode="numeric" style="width:128px"></label>${s.geb?`<span class="leise">${alter(s)} Jahre</span>`:""}<span class="lueck"></span>${kn("fernNeu","+ Länger abwesend",{sid:s.id})}${notizNeu(s.id,"+ Notiz","haupt")}</div>${fernListe(s.id)}
  <div class="fest"><span class="leise">Ständige Notizen</span>${STAENDIG.map(([q,t])=>kn("stand",t===q?t:`${t} (${q})`,{k:q,sid:s.id},"",FS.some(n=>n.k===q&&n.x===t))).join("")}${FS.filter(n=>!STAENDIG.some(([q,t])=>n.k===q&&n.x===t)).map(n=>kn("notizI",esc(n.x)+(n.k?` (${esc(n.k)})`:""),{i:n.i},"",true)).join("")}${kn("notiz","+ Eigene",{t:"f",r:"",s:s.id,g:"",neu:1})}</div>
  ${G.length&&E.length?`<table class="plan"><thead><tr><th>Endnoten</th>${E.map(z=>`<th>${esc(FIXNAME[z]())}</th>`).join("")}</tr></thead><tbody>${G.map(g=>`<tr><td>${esc(g.fach)}</td>${E.map(z=>{const e=fixiert(z,g.id)?.z[s.id]?.e;return `<td><button class="lk nl" data-a="zuNote" data-g="${g.id}" data-z="${z}" data-sid="${s.id}" title="In Benoten öffnen"><b class="${mangel(e)?"rot":""}">${zeigNote(e)||"–"}</b></button></td>`}).join("")}</tr>`).join("")}${frueh.map(a=>`<tr><td>${esc(a.fach)} <span class="leise">${a.jahr}</span></td>${E.map(z=>`<td><b class="${mangel(a[z])?"rot":""}">${zeigNote(a[z])||"–"}</b></td>`).join("")}</tr>`).join("")}</tbody></table><br>`:""}
  ${Z.length?`<table><thead><tr><th>Datum</th><th class="l">Zu</th><th class="l">Notiz</th><th></th></tr></thead><tbody>${Z.map(n=>`<tr><td>${langDatum(n.d)}</td><td class="l">${zielVon(n)?`<button class="lk" data-a="zuAnlass" data-i="${n.n.i}" title="Öffnen">${esc(n.zu)}</button>`:esc(n.zu)}${n.fach?`<br><span class="leise">${esc(n.fach)}${n.alt?" · "+n.jahr:""}</span>`:n.alt?`<br><span class="leise">${n.jahr}</span>`:""}</td><td class="l text">${esc(n.n.x)}</td><td style="white-space:nowrap">${n.alt?"":kn("notizI","Ändern",{i:n.n.i},"vs")+" "+kn("nzWeg","Löschen",{i:n.n.i},"vs")}</td></tr>`).join("")}</tbody></table>`:N.length?leer("nf"):"<p>Noch keine Notizen.</p>"}`);
}
/* eine Notiz führt zu Stunde, Arbeit oder Endnote, soweit es sie noch gibt */
const zielVon=n=>!n.alt&&(n.n.a==="t"?terminAus(n.n.r):n.n.a==="l"?S.lst.some(l=>l.id===n.n.r):n.n.a==="z");
const fernListe=sid=>{const L=fernVon(sid);return L.length?`<table class="fern"><thead><tr><th>Länger abwesend</th><th>Stunden</th><th class="l">Grund</th><th></th></tr></thead><tbody>${L.map(f=>`<tr><td>${kn("fernDatum",kurzDatum(f.von)+"–"+kurzDatum(f.bis),{i:f.i})}</td><td>${S.e.filter(e=>e.f===f.i).reduce((n,e)=>n+(terminAus(e.g+"|"+e.d+"|"+e.t)?.len||1),0)}</td><td class="l"><input data-c="fern" data-i="${f.i}" data-k="fg${f.i}" value="${esc(f.grund)}" placeholder="freiwillig" aria-label="Grund" style="width:100%"></td><td style="white-space:nowrap">${kn("fernOk",f.ok?"Entschuldigt":"Unentschuldigt",{i:f.i},"",f.ok)} ${kn("fernWeg","Löschen",{i:f.i})}</td></tr>`).join("")}</tbody></table>`:""};
const alter=(s,h=heute())=>h.slice(0,4)-s.geb.slice(0,4)-(gebTag(s,h.slice(0,4))>h?1:0);
const datumText=d=>d?d.split("-").reverse().join("."):"";
const nameKnopf=s=>kn("sWahl",esc(s.nach+", "+s.vor),{sid:s.id},"n").replace("<button",`<button aria-expanded="${ui.sAn===s.id}"`);
const notizNeu=(sid,wort,kl="vs")=>kn("notiz",wort,{t:"s",r:"",s:sid,g:"",neu:1},kl);

/* ---------- Benoten ---------- */
function bereich(){
  const [a,id]=(ui.ber||"").split(":");
  if(a==="r"){const r=reihe(id),sp=r&&r.g===ui.g&&spanne(r);if(sp)return {art:"r",id,name:r.titel,von:sp.von,bis:sp.bis,std:sp.std}}
  if(a==="z"){const z=S.zeitraeume.find(z=>z.id===id);if(z)return {art:"z",id,name:z.name,von:z.von,bis:endeFuer(ui.g,z.bis),std:planStd(ui.g).filter(t=>t.d>=z.von&&t.d<=z.bis).reduce((s,t)=>s+t.len,0)}}
  if(a==="f"&&ui.von&&ui.bis) return {art:"f",id:"frei",name:"Eigener Zeitraum",von:ui.von,bis:ui.bis,std:planStd(ui.g).filter(t=>t.d>=ui.von&&t.d<=ui.bis).reduce((s,t)=>s+t.len,0)};
  if(a==="u") return {art:"u",id:"u",name:"Endnoten",von:S.jahr.von,bis:S.jahr.bis,std:0};
  /* Vorgabe: das laufende Halbjahr */
  const z=S.zeitraeume.find(z=>z.id===halbjahrJetzt())||S.zeitraeume[0]; if(!z) return null;
  ui.ber="z:"+z.id; return bereich();
}
const notenFeld=(art,id,sid,teil,platz="")=>`<input class="note" data-note="${[art,id,sid,teil].join("|")}" data-k="${art+id+sid+teil}" data-spalte="${art+id+teil}" value="${zeigNote(note(art,id,sid,teil))}" autocomplete="off"${GROB} aria-label="Note ${esc(schueler(sid).vor)}"${platz}>`;
function verlauf(T,es,sid){
  const m={}; for(const e of es)(m[e.d+"|"+e.t]??=[]).push(e);
  const da=es.some(e=>!e.l);
  return `<${da?`button data-a="verl" data-sid="${sid}" aria-label="Stunde zum Eintrag öffnen"`:"span"} class="verl">${T.map(t=>{const x=m[t.d+"|"+t.std]||[],b=bilanz(x).sum,ab=x.find(e=>e.a==="ab");return `<i data-key="${t.key}"${x.length?" data-e":""} class="${ab?"f":b>1?"b":b>0?"a":b<-1?"d":b<0?"c":""}" title="${langDatum(t.d)}${x.length?": "+x.map(e=>ARTEN[e.a].name+(e.a==="m"||e.a==="s"?" "+plusText(e.w):"")).join(", "):""}"></i>`}).join("")}</${da?"button":"span"}>`;
}
/* eine Zeile mit den Namen, verschwindet, sobald alle gemahnt sind */
function mahnHinweis(g){
  const L=mahnZeit()?mahnOffen(g):[]; if(!L.length) return "";
  return `<div class="erin"><span><b>Mahnungen ${heute()>S.eck.mn?"waren bis "+langDatum(S.eck.mn).slice(0,9)+" fällig.":"bis "+langDatum(S.eck.mn).slice(0,9)}</b> Nicht gemahnt: ${L.map(s=>esc(s.nach+", "+s.vor)).join(" · ")}</span>${kn("mahnAuf","Öffnen",{g})}</div>`;
}
function vNoten(){
  if(!S.gruppen.length) return bau("<h1>Noch keine Klasse</h1>",kn("ansicht","Klasse anlegen",{v:"einst"},"haupt"));
  const B=bereich(), g=gruppe(ui.g), h=heute();
  const th=S.reihen.filter(r=>r.g===ui.g&&spanne(r)).map(r=>{const da=sch(ui.g).filter(s=>note("r",r.id,s.id,"m")).length;return opt("r:"+r.id,r.titel+(da&&da>=sch(ui.g).length?" ✓":""),ui.ber)}).join("");
  const wahl=`<select data-c="ber" class="breit zeitw" aria-label="Thema oder Zeitraum"><optgroup label="Zeitraum">${S.zeitraeume.map(z=>opt("z:"+z.id,z.name+(fixiert(z.id,ui.g)?" ✓":""),ui.ber)).join("")}${opt("4w","Letzte 4 Wochen","")}${ui.ber==="f:"?opt("f:",kurzDatum(ui.von)+"–"+kurzDatum(ui.bis),ui.ber):""}${opt("f+","Zeitraum wählen …","")}</optgroup><optgroup label="Thema">${th}</optgroup>${einTab()?"":`<optgroup label="Übersicht">${opt("u:","Endnoten",ui.ber)}</optgroup>`}</select>`;
  if(!B) return bau(gruppenWahl()+wahl+`<span class="filterw"></span>`,"<p>Lege zuerst unter „Einrichten“ einen Stundenplan an.</p>");
  if(B.art==="u") return bau(gruppenWahl()+wahl+`<span class="filterw"></span>`,vFixiert(g),"","",`<span class="lueck"></span>${kn("fixExcel","Als Excel")}`);
  const SS=sch(ui.g), sam=sammeln(ui.g,B.von,B.bis), T=termine(ui.g).filter(t=>!t.aus&&t.d>=B.von&&t.d<=B.bis), latte=messlatte(ui.g,B.von,B.bis,sam), L=leistungen(ui.g,B.von,B.bis);
  const ein=einTab(), noten=B.art==="z"&&!ein;
  const istOffen=s=>B.art==="r"?!note("r",B.id,s.id,"m"):B.art==="z"?!note("z",B.id+"@"+ui.g,s.id,"e"):!sam[s.id].length;
  const F={alle:()=>1,offen:istOffen,ohne:s=>!sam[s.id].some(e=>["m","s","ha"].includes(e.a)),minus:s=>bilanz(sam[s.id]).sum<0,marke:s=>markiert(sam[s.id]).length,fehlt:s=>sam[s.id].filter(e=>e.a==="ab"&&!e.ok).length>0,mahn:s=>mahnung(ui.g,s.id)};
  const Z=SS.filter(F[ui.filter]);
  const [ne,zk]=B.art==="z"?fristen(B.id,g.id):[], fix=B.art==="z"&&fixiert(B.id,g.id);
  /* frühere Endnoten als Spalten: nur anbieten, wenn es außer der gerade gezeigten welche gibt */
  const frueher=endnoten(ui.g,9,noten&&fix).length, endWahl=frueher>1?[[3,frueher>2?"Letzte drei Endnoten":"Letzte zwei Endnoten"],[1,"Nur letzte Endnote"],[0,"Keine Endnoten"]]:[[3,"Letzte Endnote"],[0,"Keine Endnoten"]];
  const filter=`<select data-c="filter" class="filterw" aria-label="Schüler filtern">${filterOpt("filter")}</select>`;
  const spalten=frueher?`<label>Spalten <select data-c="endn" aria-label="Frühere Endnoten als Spalten">${endWahl.map(([w,t])=>opt(w,t,frueher===1&&S.endn?3:S.endn)).join("")}</select></label>`:"", excelK=kn("tabelle","Als Excel"), lueck='<span class="lueck"></span>';
  /* jede Einstellung zeigt auf dem Knopf, was gerade gilt; Antippen klappt nur diese eine auf */
  const auf=(m,t)=>kn("menue",t+" ▾",{m},"",ui.menue===m);
  const regeln=auf("zaehlt",`Zählt mit: ${ZAEHLT.filter(x=>S.zaehlt[x]).length} von ${ZAEHLT.length}`)+auf("note1","Note 1: "+(S.skala.art==="std"?"Nach Stunden":"Bester Schüler"));
  const frist=[ne&&"Noteneingabe bis <b>"+langDatum(ne)+"</b>",zk&&"Zeugniskonferenz "+langDatum(zk)].filter(Boolean).join(" · "), da=SS.filter(s=>note("z",B.id+"@"+g.id,s.id,"e")).length, end=FIXBAR.includes(B.id);
  const zeile=ein?regeln+spalten+lueck+excelK
    :noten?(fix?"":kn("zeitVorschlaege","Leere mit Ø füllen"))+spalten+excelK+lueck+`<span class="stand"><span data-live="stand">${end?da+" von "+SS.length+" Endnoten":""}</span>${frist?"<br>"+frist:""}</span>`+(fix?kn("fixAuf","Sperre aufheben"):end?kn("fix","Endnoten freigeben",{},"haupt"):"")
    :B.art==="r"?kn("vorschlaege","Leere mit Vorschlag füllen")+regeln+spalten+lueck+excelK
    :regeln+spalten+excelK+lueck+`<span class="stand">In einem freien Zeitraum gibt es keine Notenfelder.<br>Wähle dafür oben ein Halbjahr oder ein Thema.</span>`;
  const klapp=ui.menue==="zaehlt"?zaehltWahl():ui.menue==="note1"?note1Wahl(latte):"";
  return bau(gruppenWahl()+wahl+filter,(noten?mahnHinweis(g.id):"")+(SS.length&&!Z.length?leer("filter"):noten?tabZeitraum(B,Z,L,g):tabEintraege(B,Z,L,sam,T.filter(t=>t.d<=h),latte)),"",klapp,zeile);
}
const lstKopf=(l,zusatz="")=>`<th><button class="lk" data-a="lstAuf" data-id="${l.id}" title="In Schriftliches öffnen">${esc(l.titel)}</button>${zusatz}</th>`;
const kopfName=(B,std)=>"<th>Name"+klein(kurzDatum(B.von)+"–"+kurzDatum(B.bis)+(std?" · "+std+" Std.":""))+"</th>";
/* Spalten mit den letzten Endnoten des Fachs, auch aus früheren Schuljahren */
function endSpalten(g,ohne){
  const E=endnoten(g,S.endn,ohne);
  return {kopf:E.map(e=>`<th class="en" title="${esc(e.f.name)} ${e.jahr}"><span class="leise">Endnote</span><br>${esc(e.kurz)}</th>`).join(""),zelle:sid=>E.map(e=>{const n=e.f.z[sid]?.e;return `<td class="en"><b class="${mangel(n)?"rot":""}">${zeigNote(n)||"–"}</b></td>`}).join("")};
}
/* Was zählt und ab wann gibt es eine 1 */
const ZAEHLT=["m","s","ve","st","un","ma","fu","fb","fh","ab"];
const zaehltWahl=()=>`<b>Was zählt für den Vorschlag?</b><div class="zwahl">${ZAEHLT.map(a=>kn("zaehlt",(S.zaehlt[a]?"✓ ":"")+ARTEN[a].name,{art:a},"",!!S.zaehlt[a])).join("")}</div><div class="zeile"><span class="leise">Wie viel ein Eintrag zählt:</span>${kn("punkte","Punkte einstellen")}</div>`;
const note1Wahl=latte=>`<b>Ab wann gibt es eine 1?</b><div class="zeile"><span class="seg">${kn("skala","Bester Schüler",{s:"best"},"",S.skala.art==="best")}${kn("skala","Nach Stunden",{s:"std"},"",S.skala.art==="std")}</span><b>1 ab ${plusText(latte.eins)}${latte.wer?" ("+esc(latte.wer)+")":""}</b></div>${S.skala.art==="std"?`<div class="zeile"><span>1 ab <input type="number" min="10" max="100" step="5" data-c="skala" data-f="proz" value="${S.skala.proz}" style="width:76px" aria-label="Prozent für Note 1"> % von ${latte.moeglich} möglichen Punkten</span></div>`:""}<div class="zeile"><label>Note bei 0 Punkten <input type="number" min="2" max="5" step="0.5" data-c="skala" data-f="null" value="${S.skala.null}" style="width:70px" aria-label="Note bei 0 Punkten"></label></div>`;
function tabEintraege(B,Z,L,sam,T,latte){
  const en=endSpalten(ui.g);
  const mitNote=B.art==="r"&&!einTab();
  const pm=(es,a)=>{const p=es.filter(e=>e.a===a&&e.w>0).reduce((s,e)=>s+e.w,0),n=es.filter(e=>e.a===a&&e.w<0).reduce((s,e)=>s+e.w,0)-(a==="s"?es.filter(e=>e.a==="ha").length*S.wert.ha:0);return `<td class="zahl">${p?`<span class="gruen">+${p}</span>`:""} ${n?`<span class="rot">−${-n}</span>`:""}</td>`};
  const anz=(es,a)=>{const n=es.filter(e=>e.a===a).length;return `<td>${n?`<span class="mk ${farbe(a,es.filter(e=>e.a===a&&!e.erl).length>=S.wert.marke)}">${n}</span>`:""}</td>`};
  return `<table><thead><tr>${kopfName(B,B.std)}${en.kopf}<th>Verlauf</th><th>Gefehlt<br>(unentsch.)</th><th>Verspätet</th><th>Mitarbeit</th><th>Schriftliche<br>Mitarbeit</th><th>Stört</th><th>Unauf-<br>merksam</th><th>Material<br>fehlt</th><th>Bilanz</th><th>Vorschlag${klein("1 ab "+plusText(latte.eins))}</th>${mitNote?"<th>Mündlich</th>":""}${L.map(l=>lstKopf(l)).join("")}${L.filter(l=>!zuMuendlich(l)).length>1?"<th>Ø schriftlich</th>":""}</tr></thead><tbody>
  ${Z.map(s=>{const es=sam[s.id],b=bilanz(es),v=vorschlag(es,latte),f=es.filter(e=>e.a==="ab"),u=f.filter(e=>!e.ok).length;
  return `<tr><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}</td>${en.zelle(s.id)}<td>${verlauf(T,es,s.id)}</td><td>${f.length?`<span class="mk gelb">${f.length}${u?` (${u})`:""}</span>`:""}</td>${anz(es,"ve")}${pm(es,"m")}${pm(es,"s")}${anz(es,"st")}${anz(es,"un")}${anz(es,"ma")}<td><b>${b.n?plusText(b.sum):"–"}</b></td><td>${v?(mitNote?kn("nimm",zeigNote(v),{note:["r",B.id,s.id,"m"].join("|"),w:v},"vs"):zeigNote(v)):"–"}</td>${mitNote?`<td>${notenFeld("r",B.id,s.id,"m")}</td>`:""}${L.map(l=>{const f=es.filter(e=>e.l===l.id);return `<td>${zeigNote(l.noten[s.id])||"–"}${f.length?`<span data-weg> ${f.map(e=>`<span class="mk neg" title="${ARTEN[e.a].name}">${ARTEN[e.a].kurz}</span>`).join(" ")}</span>`:""}</td>`}).join("")}${L.filter(l=>!zuMuendlich(l)).length>1?`<td>${dez(schnitt(L.filter(l=>!zuMuendlich(l)).map(l=>[l.noten[s.id],gewL(l)])))}</td>`:""}</tr>`}).join("")}</tbody></table>`;
}
/* Themen zählen nach ihren Stunden, die im Zeitraum liegen */
function themenIm(B,g=ui.g){return S.reihen.filter(r=>r.g===g).map(r=>{const sp=spanne(r);if(!sp)return null;const n=sp.termine.filter(t=>t.d>=B.von&&t.d<=B.bis).reduce((a,t)=>a+t.len,0);return n?{r,n}:null}).filter(Boolean)}
function zeitNoten(B,sid,Th,L,g){
  /* ein Referat zählt im Verhältnis zu einem durchschnittlich langen Thema */
  const je=Th.length?Th.reduce((a,x)=>a+x.n,0)/Th.length:1;
  const m=schnitt([...Th.map(x=>[note("r",x.r.id,sid,"m"),x.n]),...L.filter(zuMuendlich).map(l=>[l.noten[sid],gewL(l)*je])]), s=schnitt(L.filter(l=>!zuMuendlich(l)).map(l=>[l.noten[sid],gewL(l)]));
  const M=note("z",B.id+"@"+g.id,sid,"m")||(m?noteAus(m):""), Sx=note("z",B.id+"@"+g.id,sid,"s")||(s?noteAus(s):"");
  return {m,s,e:schnitt([[M,gewicht(g.id).gm],[Sx,gewicht(g.id).gs]])};
}
/* im 2. Halbjahr neben dem Namen: gemahnt oder Stand 5 ohne Mahnung */
function mahnMarke(g,sid){const m=mahnung(g,sid),n=stand2(g,sid);const k=(t,c)=>` <button class="mk ${c}" data-a="zuMahn" data-g="${g}" data-sid="${sid}" title="Zu den Mahnungen">${t}</button>`;return m?k("gemahnt",""):n&&mangel(n.n)?k("nicht gemahnt","neg2"):""}
function tabZeitraum(B,Z,L,g){
  const fix=fixiert(B.id,g.id), w=gewicht(g.id); if(fix) return tabFix(fix,Z,B,g);
  const Th=themenIm(B), benotet=Th.some(x=>sch(ui.g).some(s=>note("r",x.r.id,s.id,"m")));
  const LM=L.filter(zuMuendlich), LS=L.filter(l=>!zuMuendlich(l)), kopfL=l=>lstKopf(l,gewL(l)===1?"":klein(GEWNAME[gewL(l)]||"× "+gewL(l))), zelleL=(l,s)=>`<td>${zeigNote(l.noten[s.id])||"–"}</td>`;
  const zweites=B.von>S.eck.hz, end=FIXBAR.includes(B.id), en=endSpalten(g.id);
  const vk=(v,sid,teil)=>v==null?"–":kn("nimm",dez(v),{note:["z",B.id+"@"+g.id,sid,teil].join("|"),w:noteAus(v)},"vs");
  return `${benotet?"":`<p class="rot">In diesem Zeitraum ist noch kein Thema benotet. Wähle oben ein Thema aus und trage die Mitarbeitsnoten ein.</p>`}
  <table><thead><tr>${kopfName(B,B.std)}${en.kopf}${Th.map(x=>`<th>${esc(x.r.titel)}<br><span class="leise">${x.n} Std.</span></th>`).join("")}${LM.map(kopfL).join("")}<th>Ø</th><th>Mündlich ${w.gm} %</th>${LS.map(kopfL).join("")}<th>Ø</th><th>Schriftlich ${w.gs} %</th><th>Ø gesamt</th><th>${end?"Endnote":"Note"}</th>${end?"<th>Notiz</th>":""}</tr></thead><tbody>
  ${Z.map(s=>{const n=zeitNoten(B,s.id,Th,L,g);return `<tr${ui.ziel===s.id?' class="ziel"':""}><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}${zweites?`<span data-live="w${s.id}">${mahnMarke(g.id,s.id)}</span>`:""}</td>${en.zelle(s.id)}${Th.map(x=>`<td>${zeigNote(note("r",x.r.id,s.id,"m"))||"–"}</td>`).join("")}${LM.map(l=>zelleL(l,s)).join("")}<td data-live="m${s.id}">${vk(n.m,s.id,"m")}</td><td>${notenFeld("z",B.id+"@"+g.id,s.id,"m")}</td>${LS.map(l=>zelleL(l,s)).join("")}<td data-live="s${s.id}">${vk(n.s,s.id,"s")}</td><td>${notenFeld("z",B.id+"@"+g.id,s.id,"s")}</td><td data-live="e${s.id}">${vk(n.e,s.id,"e")}</td><td>${notenFeld("z",B.id+"@"+g.id,s.id,"e")}</td>${end?`<td>${notizKnopf("z",B.id+"@"+g.id,s.id,g.id)}</td>`:""}</tr>`}).join("")}</tbody></table>`;
}

/* freigegebene Endnote: gesperrt, nur lesen, bis die Sperre aufgehoben wird. Notizen bleiben möglich. */
function tabFix(f,Z,B,g,alt){
  const en=endSpalten(g.id,f), n=x=>zeigNote(x)||"–", o=x=>x==null?"–":dez(x);
  return `${alt?`<div class="zeile"><b>${esc(f.name)}, freigegeben am ${langDatum(f.d)}</b><span class="lueck"></span>${kn("fixZu","Zurück")}</div>`:""}
  <table><thead><tr><th>Name${klein("freigegeben "+kurzDatum(f.d)+", gesperrt")}</th>${en.kopf}${f.th.map(([t,k])=>`${(l=>l?lstKopf(l,'<br><span class="leise">Referat</span>'):`<th>${esc(t)}<br><span class="leise">${k?k+" Std.":"Referat"}</span></th>`)(!k&&!alt&&S.lst.find(l=>l.g===g.id&&l.titel===t))}`).join("")}<th>Ø</th><th>Mündlich ${f.gm} %</th>${f.l.map(t=>{const l=!alt&&S.lst.find(l=>l.g===g.id&&l.titel===t);return l?lstKopf(l):`<th>${esc(t)}</th>`}).join("")}<th>Ø</th><th>Schriftlich ${f.gs} %</th><th>Ø gesamt</th><th>${esc(f.name)}</th>${alt?"":"<th>Notiz</th>"}</tr></thead><tbody>
  ${Z.map(s=>{const z=f.z[s.id]||{t:f.th.map(()=>""),l:f.l.map(()=>"")};return `<tr${ui.ziel===s.id?' class="ziel"':""}><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}${f.von>S.eck.hz?mahnMarke(g.id,s.id):""}</td>${en.zelle(s.id)}${z.t.map(x=>`<td>${n(x)}</td>`).join("")}<td>${o(z.om)}</td><td><b>${n(z.m)}</b></td>${z.l.map(x=>`<td>${n(x)}</td>`).join("")}<td>${o(z.os)}</td><td><b>${n(z.s)}</b></td><td>${o(z.oe)}</td><td class="endnote"><b>${n(z.e)}</b></td>${alt?"":`<td>${notizKnopf("z",B.id+"@"+g.id,s.id,g.id)}</td>`}</tr>`}).join("")}</tbody></table>`;
}
/* alle Endnoten einer Gruppe nebeneinander, darunter frühere Stände. Noch nicht freigegebene Noten stehen grau dabei. */
function vFixiert(g){
  const P=FIXBAR.filter(z=>S.zeitraeume.some(q=>q.id===z)).map(z=>[z,fixiert(z,g.id)]);
  const alle=FIXBAR.flatMap(z=>staende(z,g.id).map((f,i)=>({z,i,f}))), alt=alle.filter(x=>x.f!==fixiert(x.z,g.id));
  const w=alle.find(x=>x.z+":"+x.i===ui.stand);
  if(w) return tabFix(w.f,sch(g.id),null,g,true);
  const ein=Object.fromEntries(P.map(([z])=>[z,endStand(z,g.id).n])), offen=(z,s)=>Object.fromEntries(["m","s","e"].map(t=>[t,note("z",z+"@"+g.id,s,t)]));
  return `${P.some(([z,f])=>!f&&ui.endz===z+"@"+g.id)?'<p class="leise">Mündlich und Schriftlich sind freiwillig. Du kannst auch eine Spalte aus Excel kopieren und im obersten Feld einfügen.</p>':""}<table class="zwei end"><thead><tr><th rowspan="2">Name</th>${P.map(([z,f])=>`<th colspan="3" class="gr">${kn("ber",esc(f?f.name:FIXNAME[z]()),{b:"z:"+z})}<br><span class="leise">${f?"freigegeben am "+langDatum(f.d).slice(3):"noch nicht freigegeben"+(ein[z]?`, ${ein[z]} von ${sch(g.id).length}`:"")}</span><div class="knz">${f?kn("endAendern","Ändern",{z},"vs"):ui.endz===z+"@"+g.id?kn("endZu","Fertig",{},"vs")+kn("endFrei","Freigeben",{z},"vs haupt"):kn("endEin","Eintragen",{z},"vs")+(ein[z]&&ein[z]===sch(g.id).length?kn("endFrei","Freigeben",{z},"vs haupt"):"")}</div></th>`).join("")}</tr><tr>${P.map(()=>'<th class="gr">Mündlich</th><th>Schriftlich</th><th>Note</th>').join("")}</tr></thead><tbody>
  ${sch(g.id).map(s=>`<tr><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}</td>${P.map(([q,f])=>{if(!f&&ui.endz===q+"@"+g.id)return ["m","s","e"].map((t,i)=>`<td${i?"":' class="gr"'}>${notenFeld("z",q+"@"+g.id,s.id,t)}</td>`).join("");const z=f?f.z[s.id]||{}:offen(q,s.id),l=f?"":" leise";return `<td class="gr${l}">${zeigNote(z.m)||"–"}</td><td class="${l}">${zeigNote(z.s)||"–"}</td><td class="${l}"><b class="${f&&mangel(z.e)?"rot":""}">${zeigNote(z.e)||"–"}</b></td>`}).join("")}</tr>`).join("")}</tbody></table>
  ${alt.length?`<br><div class="zeile"><span class="lab">Frühere Stände</span>${alt.map(x=>kn("fixStand",esc(x.f.name)+", "+langDatum(x.f.d).slice(3),{s:x.z+":"+x.i})).join("")}</div>`:""}`;
}

/* ---------- Einzelner Schüler ---------- */
function seite(){
  const s=schueler(ui.detail), g=ui.v==="stunde"?terminAus(ui.key)?.g:ui.g; if(!s||!g) return "";
  const alle=S.e.filter(e=>e.s===s.id&&e.g===g&&gilt(e)).concat(fehlend(g,"0000","9999").filter(e=>e.s===s.id)), B=ui.v==="noten"?bereich():(()=>{const t=terminAus(ui.key),r=t?.r&&reihe(t.r),sp=r&&spanne(r);return sp?{name:r.titel,von:sp.von,bis:sp.bis}:null})();
  const es=(ui.ganz||!B?alle:alle.filter(e=>e.d>=B.von&&e.d<=B.bis)).sort((a,b)=>a.d<b.d?1:a.d>b.d?-1:b.t-a.t), b=bilanz(es);
  const L=S.lst.filter(l=>l.g===g&&l.noten[s.id]&&(ui.ganz||!B||(l.d>=B.von&&l.d<=B.bis)));
  return `<div class="decke dunkler" data-a="detailZu"></div><aside class="seite" role="dialog" aria-label="${esc(s.vor)}"><div class="zeile"><h1>${nameLink(s)}${ks(s.id)}</h1><span class="lueck"></span>${kn("detailZu","Schließen")}</div>
  <div class="zeile"><span class="seg">${kn("ganz",B?esc(B.name):"Auswahl",{w:""},"",!ui.ganz)}${kn("ganz","Ganzes Schuljahr",{w:"1"},"",!!ui.ganz)}</span><span class="lueck"></span>${kn("kind","Notizen"+(nz=>nz?` (${nz})`:"")(notizenVon(s.id).length),{sid:s.id})}</div>
  <p>${esc(gName(g))} · ${es.length} Einträge · Bilanz <b>${b.n?plusText(b.sum):"–"}</b></p>
  ${FIXBAR.some(z=>fixiert(z,g)?.z[s.id])?`<table><thead><tr><th>Endnoten</th><th>Mündlich</th><th>Schriftlich</th><th>Note</th></tr></thead><tbody>${FIXBAR.map(z=>{const f=fixiert(z,g),n=f?.z[s.id];return n?`<tr><td>${esc(f.name)}</td><td>${zeigNote(n.m)||"–"}</td><td>${zeigNote(n.s)||"–"}</td><td><b>${zeigNote(n.e)||"–"}</b></td></tr>`:""}).join("")}</tbody></table><br>`:""}
  <div class="zeile"><span>Versetzung: <b>${mahnText(mahnung(g,s.id))}</b></span>${mahnKnopf(g,s.id)}</div>
  ${L.length?`<table><tbody>${L.map(l=>`<tr><td>${esc(l.titel)}</td><td>${lstDatum(l)}</td><td><b>${zeigNote(l.noten[s.id])}</b></td></tr>`).join("")}</tbody></table><br>`:""}
  <table><tbody>${es.map(e=>`<tr><td>${langDatum(e.d).slice(0,9)}</td><td class="l">${e.a==="m"||e.a==="s"?wertMarke(e,ARTEN[e.a].name):`<span class="mk ${farbe(e.a)}">${ARTEN[e.a].name}</span>`+(e.l?" · "+esc(e.titel):"")+(q=>q?`<br><span class="leise">${esc(haText(q))} (vom ${kurzDatum(q.d)})</span>`:"")(e.a==="ha"&&haVon(e))}</td><td>${e.a==="ab"?kn("entsch",e.ok?"entschuldigt":"unentschuldigt",{i:e.i},"vs",e.ok):ABHAKEN.includes(e.a)?kn("erledigt",e.erl?"✓ erledigt "+kurzDatum(e.erl):"erledigen",{i:e.i},"vs",e.erl):""}</td><td>${e.l?kn("lstHaken","Nachgereicht",{l:e.l,f:e.a==="fu"?"uok":"bok",sid:s.id},"vs"):kn("loeschE","Löschen",{i:e.i},"vs")}</td></tr>`).join("")}</tbody></table>${es.length?"":"<p>Keine Einträge in diesem Zeitraum.</p>"}</aside>`;
}

/* ---------- Offenes: abhaken und mahnen ---------- */
const mahnText=m=>!m?"nicht gemahnt":m.auto?"automatisch gemahnt, "+zeigNote(m.n)+" im 1. Halbjahr":"gemahnt am "+langDatum(m.d).slice(3);
const mahnKnopf=(g,sid)=>{const m=mahnung(g,sid);return m?.auto?"":kn("mahnen",m?"Mahnung zurücknehmen":"Mahnen",{g,sid})};
function vOffen(){
  if(!S.gruppen.length) return bau("<h1>Noch keine Klasse</h1>",kn("ansicht","Klasse anlegen",{v:"einst"},"haupt"));
  const g=ui.g, teil=["mahn","end"].includes(ui.ot)?ui.ot:"abg";
  /* links der Zeitraum oder Filter, rechts immer die Übersicht, damit nichts springt */
  const klassen=gruppenWahl(q=>teil==="abg"?fehltNoch(q).length:teil==="mahn"?mahnOffen(q).length:0), oben=`<select data-c="ot" class="filterw" aria-label="Übersicht">${[["abg","Nicht abgegeben"],["end","Endnoten"],["mahn","Mahnungen"+(mahnOffen(g).length?` (${mahnOffen(g).length})`:"")]].map(([w,t])=>opt(w,t,teil)).join("")}</select>`;
  if(teil==="abg") return bau(klassen+zeitWahl("oz")+oben,vAbgaben(g));
  if(teil==="end") return bau(klassen+'<span class="zeitw"></span>'+oben,vEndStand());
  return bau(klassen+`<select data-c="mf" class="zeitw" aria-label="Schüler filtern">${filterOpt("mf")}</select>`+oben,vMahn(g));
}
/* welche Gruppe hat zu welchem Termin schon Endnoten? */
function vEndStand(){
  const P=FIXBAR.filter(z=>S.zeitraeume.some(q=>q.id===z)), h=heute();
  return `<table><thead><tr><th>Gruppe</th>${P.map(z=>`<th>${esc(FIXNAME[z]())}</th>`).join("")}</tr></thead><tbody>${S.gruppen.map(g=>`<tr><td class="name">${esc(gName(g.id))}</td>${P.map(z=>{const e=endStand(z,g.id),spaet=!e.f&&e.bis&&e.bis<h;return `<td>${kn("abschnitt",e.f?"✓ "+(e.n<e.alle?e.n+" von "+e.alle:"Freigegeben"):e.n+" von "+e.alle,{z,g:g.id},"vs "+(e.f?"pos":spaet?"neg":""))}<br><span class="leise klein">${e.f?"am "+kurzDatum(e.f.d):e.bis?"bis "+kurzDatum(e.bis):""}</span></td>`}).join("")}</tr>`).join("")}</tbody></table>
  <p class="leise">Grün: freigegeben und gesperrt. Rot: Termin vorbei, noch nicht freigegeben. Antippen öffnet die Endnoten.</p>`;
}
/* je Schüler alles, was noch fehlt; rot = Frist vorbei */
function vAbgaben(g){
  const z=S.zeitraeume.find(z=>z.id===ui.oz), E=fehltNoch(g,z?.von,z?.bis), Z=sch(g).filter(s=>E.some(e=>e.s===s.id)), hf=E.some(e=>e.f==="hok"), nf=!hf||E.some(e=>e.f==="note");
  const feld=(s,f)=>`<td class="l"><div class="haken">${E.filter(e=>e.s===s.id&&e.f===f).map(e=>kn(f==="note"?"zurLst":"lstHaken",(n=>n?"Nachschreiben: "+esc(e.l.titel)+(e.l.ns.d?" am "+kurzDatum(e.l.ns.d):""):esc(e.l.titel)+" "+kurzDatum(e.l.d))(f==="note"&&nachschreiber(e.l).includes(s)),{l:e.l.id,f,sid:s.id},"vs "+((f==="note"&&nachschreiber(e.l).includes(s)?e.l.ns.d&&e.l.ns.d<heute():abgabeWert(e.l)===2)?"neg":""))).join("")}</div></td>`;
  return `${Z.length?`<table><thead><tr><th>Name${klein(Z.length+" Schüler")}</th><th class="l">Unterschrift fehlt</th><th class="l">Berichtigung fehlt</th>${hf?'<th class="l">Hefter fehlt</th>':""}${nf?'<th class="l">Abgabe oder Note fehlt</th>':""}</tr></thead><tbody>${Z.map(s=>`<tr><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}</td>${feld(s,"uok")}${feld(s,"bok")}${hf?feld(s,"hok"):""}${nf?feld(s,"note"):""}</tr>`).join("")}</tbody></table>`:z?leer("oz","In diesem Zeitraum haben alle alles abgegeben."):"<p>Alle haben alles abgegeben.</p>"}
  <p class="leise">Rot: Frist vorbei, ${S.wert.frist} Tage nach der Rückgabe. Tippe eine Arbeit an, sobald Unterschrift, Berichtigung oder Hefter da ist. Nach der Frist gilt sie als nachgereicht.</p>`;
}
function vMahn(g){
  const R=sch(g).map(s=>({s,h:note("z","z2@"+g,s.id,"e"),n:stand2(g,s.id),m:mahnung(g,s.id)})), fehlt=R.filter(x=>!x.h).length;
  const F={alle:()=>1,gef:x=>!x.m&&x.n&&mangel(x.n.n),gem:x=>x.m}, f=F[ui.mf]?ui.mf:"alle", Z=R.filter(F[f]);
  return `  ${fehlt?`<div class="zeile"><span class="rot">Bei ${fehlt} Schülern fehlt noch die Endnote im 1. Halbjahr.</span>${kn("abschnitt","Endnoten eintragen",{z:"z2"})}</div>`:""}
  ${Z.length?`<table><thead><tr><th>Name${klein(R.filter(F.gem).length+" gemahnt")}</th><th>1. Halbjahr</th><th>Stand 2. Halbjahr</th><th class="l">Mahnung</th><th></th></tr></thead><tbody>${Z.map(({s,h,n,m})=>`<tr${ui.ziel===s.id?' class="ziel"':""}><td class="name">${kn("detail",esc(s.nach+", "+s.vor)+ks(s.id),{sid:s.id})}</td><td>${h?`<b class="${mangel(h)?"rot":""}">${zeigNote(h)}</b>`:"–"}</td><td>${n?`<b class="${mangel(n.n)?"rot":""}">${zeigNote(n.n)}</b> <span class="leise">${n.woher}</span>`:"–"}</td><td class="l">${m?.auto?"Automatisch durch das Zeugnis":m?`<span>Gemahnt am <input type="date" readonly data-c="mahnDatum" data-g="${g}" data-sid="${s.id}" value="${m.d}" aria-label="Datum der Mahnung"></span>`:n&&mangel(n.n)?'<span class="rot">noch nicht gemahnt</span>':""}</td><td>${mahnKnopf(g,s.id)}</td></tr>`).join("")}</tbody></table>`:f!=="alle"?leer("mf"):"<p>Noch keine Schüler.</p>"}
  <p class="leise">Wer im 1. Halbjahr eine 5 oder 6 auf dem Zeugnis hatte, ist automatisch gemahnt.</p>`;
}

/* ---------- Schriftliche Leistungen ---------- */
const lstListe=()=>{const z=S.zeitraeume.find(z=>z.id===ui.lz);return leistungen(ui.g,z?z.von:"0000",z?z.bis:"9999").reverse()};
const aktLst=()=>{const L=lstListe();return L.find(l=>l.id===ui.lst)||L[0]};
/* leer, abgegeben, nachgereicht: jedes Antippen schaltet weiter */
const GEWNAME={0:"zählt nicht",.5:"halb",1:"einfach",2:"doppelt"};
const gewWahl=(w,liste=[.5,1,2])=>[...new Set([...liste,...(w===undefined?[]:[w])])].sort((a,b)=>a-b).map(x=>opt(x,GEWNAME[x]||x+"-fach",w)).join("");
const HAKEN={uok:"Unterschrift",bok:"Berichtigung",hok:"Hefter"};
const hakenKnopf=(l,f,s)=>{const w=l[f]?.[s.id];return `<button class="hk breit${w===2?" f-gelb":""}" data-a="haken" data-f="${f}" data-sid="${s.id}" aria-pressed="${!!w}" aria-label="${HAKEN[f]} ${esc(s.vor)}: ${w===2?"nachgereicht":w?"abgegeben":"fehlt"}">${w===2?"nachgereicht":"✓"}</button>`};
const SF={ohne:(l,s)=>!l.noten[s.id],uok:(l,s)=>offen(l,"uok").includes(s),bok:(l,s)=>offen(l,"bok").includes(s),hok:(l,s)=>l.h&&offen(l,"hok").includes(s)};
/* „+“ steht neben der letzten Arbeit und klappt die Arten auf */
const LARTEN=["Arbeit","Test","Abgabe","Hefter","Referat","Gruppenarbeit"];
const plusFeld=()=>{const auf=ui.menue==="neu";return `<div class="plus"><button data-a="menue" data-m="neu" aria-expanded="${auf}" aria-pressed="${auf}" aria-label="Neue Leistung anlegen" title="Neue Leistung anlegen">+</button>${auf?`<div class="decke unter" data-a="menue" data-m="neu"></div><div class="arten2">${LARTEN.map(a=>kn("neueLst",a,{art:a})).join("")}</div>`:""}</div>`};
/* Schulstunde einer geplanten Arbeit; die eigenen Stunden des Tages sind markiert */
const lstStd=l=>l.std+(l.len>1?".–"+(l.std+l.len-1):"")+". Std.";
function stdFelder(l,id=""){
  const da=new Set(termine(l.g).filter(t=>t.d===l.d&&!t.zus&&!t.aus).flatMap(t=>Array.from({length:t.len},(_,i)=>t.std+i)));
  return `<select data-c="lstFeld" data-f="std" data-id="${id}" aria-label="Schulstunde">${opt("","Stunde …",String(l.std||""))}${Array.from({length:stdZahl()},(_,i)=>opt(String(i+1),(i+1)+". Stunde"+(da.has(i+1)?" (Unterricht)":""),String(l.std||""))).join("")}</select>${l.std?`<select data-c="lstFeld" data-f="len" data-id="${id}" aria-label="Länge">${[1,2,3,4].map(n=>opt(String(n),n===1?"1 lang":n+" lang",String(l.len||1))).join("").replaceAll(" lang"," Std.")}</select>`:""}`;
}
/* Rückgabe der Arbeit und letzter Tag für Unterschrift, Berichtigung und Hefter */
function rueckZeile(l){
  if(l.art==="Hefter") return `<div class="zeile"><span class="leise">Der Hefter ist am ${langDatum(l.d).slice(0,9)} fällig. Eine Note ist freiwillig.</span></div>`;
  if(mitGruppen(l)||!(l.u||l.b||l.h)) return ""; const f=lstFrist(l), bis=f&&plus(f,-1);
  return `<div class="zeile"><label>Rückgabe <input type="date" readonly data-leer data-c="lstFeld" data-f="rg" value="${l.rg||""}" aria-label="Rückgabe"></label>${l.rg===""&&l.d<=heute()?kn("lstRueck","Heute zurückgegeben"):""}<span${f&&f<=heute()?"":' class="leise"'}>${!f?"Die Frist von "+S.wert.frist+" Tagen beginnt mit der Rückgabe.":"Abgabe bis "+langDatum(bis).slice(0,9)+(l.rg?"":", gerechnet ab dem Tag der Arbeit")+(f<=heute()?", Frist vorbei":"")}</span></div>`;
}
/* Nachschreiber: auf Knopfdruck alle ohne Note, dazu ein gemeinsamer Termin */
function nachZeile(l){
  if(!mitNach(l)) return ""; const N=nachschreiber(l), ohne=sch(l.g).filter(s=>!l.noten[s.id]&&!l.ns?.s[s.id]).length, da=Object.keys(l.noten).length, q=l.ns||{};
  if(!N.length) return da&&ohne?`<div class="zeile">${kn("nachAn","Rest sind Nachschreiber")}<span class="leise">${ohne} ohne Note</span></div>`:"";
  const f=q.d&&(frei(q.d)||([0,6,7].includes(tagNr(q.d))?"Wochenende":""));
  return `<div class="zeile"><b>${N.length} Nachschreiber</b><label>Termin <input type="date" readonly data-leer data-c="nachFeld" data-f="d" value="${q.d||""}" aria-label="Nachschreibtermin"></label>${q.d?`<select data-c="nachFeld" data-f="std" aria-label="Stunde zum Nachschreiben">${opt("","Stunde …",String(q.std||""))}${Array.from({length:stdZahl()},(_,i)=>opt(String(i+1),(i+1)+". Stunde",String(q.std||""))).join("")}</select>`:""}${ohne?kn("nachAn",`Auch die ${ohne} übrigen`):""}<span class="${f?"rot":"leise"}">${f?esc(f)+": An diesem Tag ist kein Unterricht.":q.d&&!q.std?"Mit der Stunde steht der Termin im Stundenplan.":""}</span></div>`;
}
/* sagt, wo die Arbeit im Stundenplan landet */
function planHinweis(l){
  if(mitGruppen(l)||l.art==="Hefter"||l.d<heute()&&!l.std) return "";
  const f=frei(l.d), T=termine(l.g).filter(t=>t.d===l.d), z=T.some(t=>t.zus&&lstPasst(l,t)), a=l.std?alleTermine().filter(t=>t.g!==l.g&&t.d===l.d&&!t.aus&&t.std<l.std+(l.len||1)&&l.std<t.std+t.len):[], auch=l.std?rvParallel(l.g).filter(g=>!S.lst.some(q=>q.g===g&&q.art===l.art&&q.d===l.d)):[];
  const x=f?`<span class="rot">${esc(f)}: An diesem Tag ist kein Unterricht.</span>`:z?"Außerhalb deines Stundenplans. Die Arbeit steht dort als zusätzliche Stunde.":l.std?"":T.length?"":"An diesem Tag hast du die Klasse nicht. Wähle die Schulstunde, dann steht die Arbeit im Stundenplan.";
  const y=a.length?"Gleichzeitig: "+a.map(t=>esc(gName(t.g))).join(", ")+".":"";
  return x||y||a.length||auch.length&&l.d>=heute()?`<div class="zeile plh"><span>${[x,y].filter(Boolean).join(" ")}</span>${!f&&auch.length&&l.d>=heute()?kn("lstAuch","Auch für "+esc(auch.map(gName).join(", ")),{id:l.id}):""}${a.filter(t=>gruppe(t.g).kl===gruppe(l.g).kl).map(t=>kn("lstAus",esc(gName(t.g))+" ausfallen lassen",{key:t.key})).join("")}${z?kn("stunde","Im Sitzplan öffnen",{key:T.find(t=>t.zus&&lstPasst(l,t)).key,m:"sitz"}):""}</div>`:"";
}
function vSchrift(){
  if(!S.gruppen.length) return bau("<h1>Noch keine Klasse</h1>",kn("ansicht","Klasse anlegen",{v:"einst"},"haupt"));
  const L=lstListe(), l=aktLst();
  const oben=gruppenWahl()+zeitWahl()+`<select data-c="sf" class="filterw" aria-label="Schüler filtern">${filterOpt("sf")}</select>`;
  const x=`  <div class="listeL">${L.map(q=>{const d=offen(q,"uok").length,b=offen(q,"bok").length,n=Object.keys(q.noten).length;return `<button data-a="lst" data-id="${q.id}" aria-pressed="${q===l}"><b>${esc(q.titel)}</b><span>${q.titel.includes(q.art)?"":q.art+" · "}${lstDatum(q)}${q.std?`, ${lstStd(q)}`:""} · ${q.art==="Hefter"?`${sch(ui.g).length-offen(q,"hok").length}/${sch(ui.g).length} abgegeben`:`${n}/${sch(ui.g).length} Noten`}${q.u&&d?` · ${d} Unterschriften offen`:""}${q.b&&b?` · ${b} Berichtigungen offen`:""}${q.h&&q.art!=="Hefter"&&q.d<=heute()?` · ${offen(q,"hok").length} Hefter offen`:""}</span></button>`}).join("")}${plusFeld()}</div>`;
  if(!l) return bau(oben,x+(ui.lz?leer("lz"):"<p>Noch keine Leistung. Lege mit „+“ etwas an, z. B. eine Arbeit, einen Test oder ein Referat.</p>"));
  const sp=[l.u&&["uok","Unterschrift"],l.b&&["bok","Berichtigung"],l.h&&["hok","Hefter"]].filter(Boolean);
  const Z=sch(ui.g).filter(s=>!SF[ui.sf]||SF[ui.sf](l,s));
  return bau(oben,x+`<div class="karte"><div class="zeile"><input data-c="lstFeld" data-f="titel" data-k="lt" value="${esc(l.titel)}" aria-label="Titel" style="flex:1;min-width:220px;font-weight:600">${l.auf?'<span class="leise">läuft seit</span>':l.art==="Gruppenarbeit"?`<input type="date" readonly data-c="lstFeld" data-f="von" value="${l.von||l.d}" aria-label="Beginn"><span class="leise">bis</span>`:""}<input type="date" readonly data-c="lstFeld" data-f="d" value="${l.d}" aria-label="${l.auf?"Beginn":"Datum"}">${mitGruppen(l)||l.art==="Hefter"?"":stdFelder(l)}<label>Zählt <select data-c="lstFeld" data-f="gew" aria-label="Gewicht">${opt("",GEWNAME[artGew(gruppe(l.g).fach,l.art)]+" (Vorgabe)",l.gew??"")}${gewWahl(l.gew,[0,.5,1,2])}</select></label>${l.art==="Arbeit"?"":`<span class="seg">${kn("lstZu","zu Mündlich",{zu:"m"},"",zuMuendlich(l))}${kn("lstZu","zu Schriftlich",{zu:"s"},"",!zuMuendlich(l))}</span>`}${mitGruppen(l)?"":kn("lstSchalter","Unterschrift",{f:"u"},"",l.u)+kn("lstSchalter","Berichtigung",{f:"b"},"",l.b)+kn("lstSchalter","Hefter",{f:"h"},"",!!l.h)}${notizKnopf("l",l.id,"",l.g,"Notiz")}${kn("lstLoeschen","Löschen")}</div>
  ${rueckZeile(l)}<div data-live="nach">${nachZeile(l)}</div>${planHinweis(l)}<div data-live="spiegel">${spiegel(l)}</div>${(T=>T.length?`<div class="zeile lst2"><span class="lab">Stunden</span>${T.map(t=>kn("stunde",langDatum(t.d).slice(0,9)+(stdThema(t)?" · "+esc(stdThema(t)):""),{key:t.key})).join("")}</div>`:"")(lstStunden(l))}</div>${mitGruppen(l)?gruppenZeile(l):""}
  ${!Z.length&&ui.sf?leer("sf",ui.sf==="ohne"?"Alle haben eine Note.":"Hier fehlt nichts mehr."):`<table${l.gn?' class="grt"':""}><thead><tr><th>Name</th>${l.gn?"<th>Gruppe</th>":""}<th>Note</th>${sp.map(([f,n])=>`<th>${n} ${kn("alleHaken","Alle",{f},"vs")}</th>`).join("")}<th>Notiz</th></tr></thead><tbody>${(zeile=>l.gn?gruppenBloecke(l,Z,zeile,4+sp.length):Z.map(zeile).join(""))(s=>`<tr><td>${esc(s.nach+", "+s.vor)}${ks(s.id)}${mitNach(l)?`<span data-live="ns-${s.id}">${l.ns?.s[s.id]&&!l.noten[s.id]?kn("nachWeg","Nachschreiber",{sid:s.id},"vs f-gelb nsm",true):""}</span>`:""}</td>${l.gn?`<td>${grWahlfeld(l,s.id)}</td>`:""}<td>${einzelNote(l,s)}${l.gn?`<span class="leise eig">${grEigen(l,s.id)?"eigene":""}</span>`:""}</td>${sp.map(([f])=>`<td>${hakenKnopf(l,f,s)}</td>`).join("")}<td>${notizKnopf("l",l.id,s.id,l.g)}</td></tr>`)}</tbody></table>`}<p class="leise">Noten kannst du ohne Enter hintereinander tippen, z. B. 3+ 2 4−, n für „nicht vorhanden“.${sp.length?" Haken: einmal tippen = abgegeben, zweimal = nachgereicht.":""}</p>`);
}
/* eine Note je Gruppe gilt für alle Mitglieder, einzelne Noten lassen sich darunter ändern */
const gruppenZeile=l=>`<div class="zeile">${kn("grNeu","+ Gruppe",{},l.gn?"":"haupt")}${kn("grPlan","Tische aus dem Sitzplan")}${l.gn?kn("grZeig","Im Sitzplan zeigen",{id:l.id}):'<span class="leise">Ohne Gruppen trägst du die Noten einzeln ein.</span>'}</div>`;
function gruppenBloecke(l,Z,zeile,breit){
  const kopf=(n,M)=>`<tr class="gz"><td colspan="${breit}"><div><b>Gruppe ${n}</b>${grThemafeld(l,n)}<span class="leise">${M.length?M.length+" Schüler":"noch niemand"}</span><span class="lueck"></span>${kn("grWeg","Entfernen",{n},"vs")}<label>Gruppennote ${grNotenfeld(l,n)}</label></div></td></tr>`;
  const ohne=Z.filter(s=>!l.gr?.[s.id]);
  return Array.from({length:l.gn},(_,i)=>i+1).map(n=>{const M=grMit(l,n),z=Z.filter(s=>l.gr?.[s.id]===n);return ui.sf&&!z.length?"":kopf(n,M)+z.map(zeile).join("")}).join("")+(ohne.length?`<tr class="gz"><td colspan="${breit}"><div><b>Ohne Gruppe</b><span class="leise">In der Spalte „Gruppe“ zuordnen</span></div></td></tr>`+ohne.map(zeile).join(""):"");
}
function spiegel(l){
  const n=[0,0,0,0,0,0]; for(const s of sch(l.g)){const x=l.noten[s.id];if(WERT[x]!=null)n[+x[0]-1]++}
  const m=Math.max(1,...n), d=schnitt(Object.values(l.noten).map(x=>[x,1]));
  return `<div class="zeile" style="align-items:flex-end;margin:0"><div class="spiegel">${n.map((a,i)=>`<div>${a||""}<i style="height:${a/m*30}px"></i>${i+1}</div>`).join("")}</div><span>Durchschnitt <b>${d?dez(d):"–"}</b></span></div>`;
}

/* ---------- Reihen ---------- */
/* Zeitraum ohne Ferien: Liste von [von, bis]. Einzelne freie Tage unterbrechen nicht. */
function ohneFerien(von,bis){
  const F=FERIEN.concat(S.frei.map(f=>[f.name,f.von,f.bis||f.von]).filter(f=>abstand(f[1],f[2])>=4)).filter(f=>f[2]>=von&&f[1]<=bis).sort((a,b)=>a[1]<b[1]?-1:1), x=[]; let a=von;
  for(const f of F){if(f[1]>a)x.push([a,plus(f[1],-1)]);if(f[2]>=a)a=plus(f[2],1)}
  if(a<=bis) x.push([a,bis]); return x.length?x:[[von,bis]];
}
function vReihen(){
  const ges=abstand(S.jahr.von,S.jahr.bis)+1, pos=d=>Math.max(0,Math.min(100,abstand(S.jahr.von,d)/ges*100)), br=(a,b)=>pos(plus(b,1))-pos(a), h=heute();
  let mon="",d=S.jahr.von.slice(0,7); while(d<=S.jahr.bis.slice(0,7)){mon+=`<span style="left:${pos(d+"-01")}%">${MONATE[+d.slice(5)-1]}</span>`;d=plus(d+"-28",7).slice(0,7)}
  const fer=FERIEN.concat(S.frei.map(f=>[f.name,f.von,f.bis||f.von])).filter(f=>f[2]>=S.jahr.von&&f[1]<=S.jahr.bis).map(f=>`<div class="fer" title="${esc(f[0])}" style="left:${pos(f[1])}%;width:${br(f[1],f[2])}%"></div>`).join("");
  const band=`<div class="band"><div class="mon">${mon}</div>${S.gruppen.map(g=>`<div class="rz"><b>${esc(gName(g.id))}</b>${S.reihen.filter(r=>r.g===g.id).map(r=>{const sp=spanne(r);if(!sp) return "";
    /* in den Ferien ist der Balken unterbrochen, der Titel steht im längsten Stück */
    const st=ohneFerien(sp.von,sp.bis), lang=st.reduce((a,b)=>abstand(...b)>abstand(...a)?b:a);
    return st.map(q=>`<button class="rb ${fachKlasse(g.fach)}" data-a="zumThema" data-g="${g.id}" data-id="${r.id}" title="${esc(r.titel)}: ${langDatum(sp.von)} bis ${langDatum(sp.bis)}"${q===lang?"":' tabindex="-1" aria-hidden="true"'} style="left:${pos(q[0])}%;width:${br(...q)}%">${q===lang?`<span>${esc(r.titel)}</span>`:""}</button>`).join("")}).join("")}</div>`).join("")}${fer}${[S.eck.b1,S.eck.hz,S.eck.b2].filter(Boolean).map(d=>`<div class="jz ek" title="${esc(anlaesse(d)[0])} ${kurzDatum(d)}" style="left:${pos(d)}%"></div>`).join("")}${h>=S.jahr.von&&h<=S.jahr.bis?`<div class="jz" title="Heute" style="left:${pos(h)}%"></div>`:""}</div>`;
  if(!ui.g) return bau("<h1>Noch keine Klasse</h1>",kn("ansicht","Klasse anlegen",{v:"einst"},"haupt"));
  const R=S.reihen.filter(r=>r.g===ui.g), T=planStd(ui.g), ges2=T.reduce((a,t)=>a+t.len,0), sum=R.reduce((a,r)=>a+r.std,0);
  const oben=gruppenWahl()+`<span class="beidew">${ges2} Stunden, ${sum} verplant${sum>ges2?`, <span class="rot">${sum-ges2} zu viel</span>`:""}</span>`;
  const x=`${rPlan()}${planung(ui.g)}
  <div class="karte"><h2>Mehrere Reihen eintragen oder importieren</h2><p class="leise">Eine Reihe je Zeile. Für die gewählte Gruppe: <b>Parabeln und Brücken; 20</b>. Für andere Klassen: <b>10a; Mathematik; Parabeln und Brücken; 20</b>. Mit <b>10</b> statt 10a gilt die Zeile für alle 10. Klassen. Aus Excel kannst du die Spalten direkt einfügen.</p>
  <textarea rows="5" data-c="imp" data-k="imp" aria-label="Reihen">${esc(ui.imp)}</textarea><div class="zeile" style="margin:10px 0"><label class="kn">Datei öffnen<input type="file" accept=".xlsx,.csv,.txt" data-c="impDatei" hidden></label>${kn("impPruefen","Prüfen")}<span class="lueck"></span>${kn("reihenVorlage","Vorlage für Excel")}</div><div data-live="imp">${impVorschau()}</div></div>`;
  return bau(oben,x+`<details class="alleK"${ui.alleK?" open":""}><summary>Alle Klassen im Überblick</summary>${band}</details>`);
}
/* Planung nach Abschnitten: Was wird bis zum Beratungstag oder Halbjahr fertig? */
function planung(g){
  const h=heute(), ids=planAbschnitte(g), tipps=laengenTipps(g);
  const T=planStd(g), std=L=>L.reduce((a,t)=>a+t.len,0), R=S.reihen.filter(r=>r.g===g).map(r=>[r,spanne(r)]).filter(x=>x[1]);
  return `<table class="plan"><thead><tr><th>Abschnitt</th><th>Stunden</th><th>Noch übrig</th><th>Ohne Reihe</th><th class="l">Wird fertig</th><th class="l">Läuft darüber hinaus</th></tr></thead><tbody>${ids.map(z=>{
    const ne=fristen(z.id,g)[0], L=T.filter(t=>t.d>=z.von&&t.d<=z.bis), rest=std(L.filter(t=>t.d>=h)), leer=std(L.filter(t=>!t.r)), fertig=R.filter(([r,sp])=>sp.bis>=z.von&&sp.bis<=z.bis&&sp.std>=r.std), q=ueberhang(g,z);
    return `<tr><td>${kn("abschnitt",esc(z.name),{z:z.id})} <span class="leise" style="white-space:nowrap">${kurzDatum(z.von)}–${kurzDatum(z.bis)}</span></td><td>${std(L)}</td><td>${z.bis<h?"–":rest}${ne&&ne>=h?`<br><span class="leise">${std(L.filter(t=>t.d>=h&&t.d<=ne))} bis Noteneingabe</span>`:""}</td><td>${leer||""}</td><td class="l">${fertig.map(([r])=>esc(r.titel)).join(", ")||'<span class="rot">kein Thema</span>'}</td><td class="l">${q?esc(q.r.titel)+`, <span class="${z.bis>=h?"rot":"leise"}">${q.zuviel} Std. zu lang</span>`:""}</td></tr>`}).join("")}</tbody></table><br>${tipps.length?`<div class="karte"><h2>Vorschläge für die Länge</h2>${tipps.map((t,i)=>`<div class="tipp"><p><b>${esc(t.r.titel)}</b> ${t.text} <span class="leise">(${esc(t.z.name)}, bis ${kurzDatum(t.z.bis)})</span></p><div class="zeile">${t.wege.map((w,j)=>kn("laenge",esc(w.name),{i,j,z:t.z.id},j?"":"haupt")).join("")}</div></div>`).join("")}</div>`:""}`;
}
function impLesen(text){
  return text.split(/\r?\n/).map(z=>z.trim()).filter(Boolean).map(z=>{
    let f=z.split(/[;\t]/).map(x=>x.trim().replace(/^"|"$/g,"")), ziel=[], titel, std, ab="";
    if(f.length>=4){
      const [k,fach]=f; titel=f[2]; std=parseInt(f[3]); ab=f[4]||"";
      ziel=S.gruppen.filter(g=>{const n=klasse(g.kl).name.toLowerCase(),q=k.toLowerCase();return (n===q||(/^\d+$/.test(q)&&parseInt(n)===+q))&&fach&&g.fach.toLowerCase().startsWith(fach.toLowerCase().slice(0,4))});
      if(!ziel.length) return {z,fehler:/stunden|std/i.test(f[3])?"Überschrift, wird übersprungen":"Klasse oder Fach nicht gefunden"};
    } else {
      if(f.length===1){const m=z.match(/^(.*?)[\s,]+(\d+)\s*(h|std\.?|stunden)?$/i);f=m?[m[1],m[2]]:f}
      titel=f[0]; std=parseInt(f[1]); ab=f[2]||""; ziel=[gruppe(ui.g)];
    }
    const m=ab.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); if(m) ab=`${m[3]}-${m[2].padStart(2,"0")}-${m[1].padStart(2,"0")}`;
    if(ab&&!/^\d{4}-\d\d-\d\d$/.test(ab)) return {z,fehler:"Datum bitte als TT.MM.JJJJ"};
    if(!titel||!(std>0&&std<=200)) return {z,fehler:"Stundenzahl fehlt"};
    return {z,titel,std,ab,ziel};
  });
}
function impVorschau(){
  if(!ui.impOk||!ui.imp.trim()) return "";
  const R=impLesen(ui.imp), gut=R.filter(r=>!r.fehler);
  return `<table><tbody>${R.map(r=>r.fehler?`<tr><td>${esc(r.z)}</td><td colspan="2" class="rot l">${r.fehler}</td></tr>`:`<tr><td>${esc(r.titel)}</td><td>${r.std} Stunden</td><td class="l">${r.ziel.map(g=>esc(gName(g.id))).join(", ")}</td></tr>`).join("")}</tbody></table><br>${gut.length?kn("impFertig",`${gut.length===1?"1 Reihe":gut.length+" Reihen"} hinten anfügen`,{},"haupt"):""}`;
}

/* ---------- Archiv ---------- */
function vArchiv(){
  const A=archivAlle(), J=[...new Set(A.map(a=>a.jahr))], K=[...new Set(A.map(a=>a.klasse))], Z=A.filter(a=>(!ui.aj||a.jahr===ui.aj)&&(!ui.ak||a.klasse===ui.ak)), fest=new Set((T.archiv||[]).map(a=>a.i));
  return `<div class="karte"><h2>Archiv der Endnoten</h2><p class="leise">Jede Freigabe zum Beratungstag und zum Zeugnis bleibt hier erhalten, auch aus früheren Schuljahren und nach dem Löschen einer Klasse.</p>
  ${A.length?`<div class="zeile"><select data-c="aj" aria-label="Schuljahr">${opt("","Alle Schuljahre",ui.aj||"")}${J.map(j=>opt(j,j,ui.aj)).join("")}</select><select data-c="ak" aria-label="Klasse">${opt("","Alle Klassen",ui.ak||"")}${K.map(j=>opt(j,j,ui.ak)).join("")}</select><span class="lueck"></span>${kn("archivExcel","Als Excel speichern")}</div>
  <table class="plan"><thead><tr><th>Schuljahr</th><th class="l">Termin</th><th>Klasse</th><th>Fach</th><th>Freigegeben</th><th></th></tr></thead><tbody>${Z.map(a=>`<tr><td>${esc(a.jahr)}</td><td class="l">${esc(a.termin)}${a.neu?"":'<br><span class="leise klein">früherer Stand</span>'}</td><td>${esc(a.klasse)}</td><td>${esc(a.fach)}</td><td>${langDatum(a.d)}</td><td style="white-space:nowrap">${kn("archivZeig",ui.arch===a.i?"Schließen":"Ansehen",{i:a.i},"vs",ui.arch===a.i)}${fest.has(a.i)?" "+kn("archivWeg","Löschen",{i:a.i},"vs"):""}</td></tr>${ui.arch===a.i?`<tr><td colspan="6"><table class="plan"><thead><tr><th>Name</th><th>Mündlich</th><th>Schriftlich</th><th>Note</th></tr></thead><tbody>${a.n.map(s=>`<tr><td>${esc(s.nach+", "+s.vor)}</td><td>${zeigNote(s.m)||"–"}</td><td>${zeigNote(s.s)||"–"}</td><td><b class="${mangel(s.e)?"rot":""}">${zeigNote(s.e)||"–"}</b></td></tr>`).join("")}</tbody></table></td></tr>`:""}`).join("")}</tbody></table>`:"<p>Noch keine Endnoten freigegeben.</p>"}</div>`;
}

/* ---------- Einrichten ---------- */
/* der zum Bearbeiten gewählte Stundenplan, sonst der heute gültige */
const wocheUi=()=>wochen().find(w=>w.ab===ui.wp)||wocheAm(heute());
function vEinst(){
  const K=EINST;
  const oben=`<div class="gruppen">${K.map(([k,n])=>kn("kap",n,{k},"",ui.kap===k)).join("")}</div>`; let x="";
  if(ui.kap==="klassen") x+=einKarte()+S.klassen.map(k=>{const L=leute(k),was=k.kurs?"Kurs":"Klasse";return `<div class="karte" id="kl-${k.id}"><div class="zeile"><h2>${was} ${esc(k.name)}</h2><span class="leise">${L.length} Schüler${k.kurs&&L.length?" aus "+esc([...new Set(L.map(herkunft).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de",{numeric:true})).join(", ")||"verschiedenen Klassen"):""}</span><span class="lueck"></span>${kn("klasseWeg",was+" löschen",{id:k.id})}</div>
    ${S.gruppen.filter(g=>g.kl===k.id).map(g=>`<div class="zeile"><span class="lab">${esc(g.fach)}</span><label>Raum <input data-c="gr" data-f="raum" data-id="${g.id}" value="${esc(g.raum)}" style="width:110px"></label>${gruppeLeer(g.id)?kn("gruppeWeg","Entfernen",{id:g.id},"vs"):""}</div>`).join("")}${(q=>q.length?`<div class="zeile"><select data-c="fachDazu" data-kl="${k.id}" aria-label="Fach für ${esc(k.name)} hinzufügen">${opt("","+ Fach …","")}${q.map(f=>opt(f,f,"")).join("")}</select></div>`:"")(faecher().filter(f=>!S.gruppen.some(g=>g.kl===k.id&&g.fach===f)))}
    <div class="zeile">${kn("klOffen",ui.klOffen===k.id?"Schüler ausblenden":"Schüler anzeigen",{id:k.id},"",ui.klOffen===k.id)}${ui.klOffen!==k.id?"":(w=>w?`<b>${esc(w.vor+" "+w.nach)}</b><span class="seg">${Object.keys(GS).map(g=>kn("sGs",GS[g][0],{sid:w.id,g},"",w.gs===g)).join("")}</span><label>Geboren <input data-c="sGeb" data-sid="${w.id}" data-k="sg${w.id}" value="${datumText(w.geb)}" placeholder="TT.MM.JJJJ" inputmode="numeric" style="width:128px"></label>${w.nr?`<span class="leise">ID ${esc(w.nr)}</span>`:""}`:`<span class="leise">${Object.keys(GS).map(g=>[g,L.filter(s=>s.gs===g).length]).filter(x=>x[1]).map(([g,n])=>`<i class="gsf gs-${g}"></i>${n===1?"1 "+GS[g][0]:n+" "+GS[g][1]}`).join(" &nbsp; ")} &nbsp; Zum Ändern oder Löschen auf den Namen tippen.</span>`)(L.find(s=>s.id===ui.sAn))}</div>
    ${ui.klOffen===k.id?`<div class="sl">${L.map((s,i)=>`<div class="${s.gs?"gs-"+s.gs:""}${ui.sAn===s.id?" an":""}"><span class="nr">${i+1}</span>${ui.sName===s.id?`<input data-c="sName" data-sid="${s.id}" data-k="sn${s.id}" value="${esc(s.nach+", "+s.vor)}" aria-label="Nachname, Vorname">`:nameKnopf(s)+(ui.sAn===s.id?kn("sName","Ändern",{sid:s.id},"kl")+kn("schuelerWeg",k.mit?.includes(s.id)?"Aus Kurs":"Löschen",{kl:k.id,sid:s.id},"kl"):k.kurs?`<span class="leise">${esc(herkunft(s))}</span>`:"")}</div>`).join("")}</div>${k.kurs?kursWahl(k):""}`:""}
    <div class="zeile" style="margin:10px 0 0"><input data-k="ns${k.id}" id="ns-${k.id}" ${k.kurs?'style="width:260px" ':""}placeholder="Nachname, Vorname${k.kurs?", Klasse":""}" aria-label="Neuer Schüler">${kn("schuelerNeu","Schüler hinzufügen",{kl:k.id})}</div></div>`}).join("")+
    `<div class="karte"><h2>Neue Klasse</h2><div class="zeile"><input id="nk-name" placeholder="Klasse, z. B. 8a" aria-label="Klasse">${faecher().map((f,i)=>`<label><input type="checkbox" data-nf="${esc(f)}"${i?"":" checked"} style="height:20px;width:20px;vertical-align:middle"> ${esc(f)}</label>`).join("")}<input id="nk-x" placeholder="Weiteres Fach" aria-label="Weiteres Fach"></div><textarea id="nk-liste" rows="5" placeholder="Ein Schüler je Zeile: Nachname, Vorname" aria-label="Schülerliste"></textarea><div class="zeile" style="margin:10px 0 0">${kn("klasseNeu","Klasse anlegen",{},"haupt")}</div>${testDa()?"":`<div class="zeile" style="margin:14px 0 0">${kn("testklasse","Testklasse 9a Mathe anlegen")}<span class="leise">25 ausgedachte Schüler mit Einträgen, Noten und Reihen. Deine Daten bleiben unverändert.</span></div>`}</div>`+kursKarte();
  if(ui.kap==="stunden"){
    ui.pinsel??=S.gruppen[0]?.id; const W=wochen(), w=wocheUi(), ohne=verwaist().length;
    x+=`<div class="karte"><h2>Stundenplan</h2><div class="zeile">${W.map(q=>kn("wpWahl","Ab "+kurzDatum(q.ab)+q.ab.slice(0,4),{ab:q.ab},"",q.ab===w.ab)).join("")}${kn("wpNeu","+ Neuer Stundenplan")}</div>
    ${w.erster?"":`<div class="zeile"><label>Gilt ab <input type="date" readonly data-c="wpAb" value="${w.ab}" aria-label="Stundenplan gilt ab"></label>${kn("wpWeg","Diesen Plan löschen")}</div>`}${ohne?`<p class="rot">${ohne===1?"1 Eintrag liegt":ohne+" Einträge liegen"} in Stunden, die es nach diesen Stundenplänen nicht gibt. Prüfe den Tag, ab dem ein Plan gilt.</p>`:""}
    <p class="leise">Wähle eine Gruppe oder eine Marke und tippe die Stunden an. Nochmal antippen leert die Stunde.</p><div class="zeile"><label>Stunden je Tag <select data-c="nStd" aria-label="Stunden je Tag">${[4,5,6,7,8,9,10,11,12].map(n=>opt(n,n,stdZahl())).join("")}</select></label>${kn("wpLeer","Alle Stunden leeren")}</div><div class="zeile">${S.gruppen.map(g=>kn("pinsel",esc(gName(g.id)),{g:g.id},"",ui.pinsel===g.id)).join("")}</div>
    <div class="zeile">${[...new Set([...marken2(),...(ui.pinsel?.[0]==="#"?[ui.pinsel.slice(1)]:[])])].map(m=>kn("pinsel",esc(m),{g:"#"+m},"",ui.pinsel==="#"+m)).join("")}<input id="eig" data-k="eig" placeholder="Eigene, z. B. Konferenz" aria-label="Eigene Marke" style="width:220px">${kn("markeNeu","Verwenden")}</div>
    <table class="raster"><thead><tr><th>Stunde</th><th>Beginn</th><th>Ende</th>${[1,2,3,4,5].map(t=>`<th>${TAGE[t]}</th>`).join("")}</tr></thead><tbody>${Array.from({length:stdZahl()},(_,i)=>S.zeiten[i]||["",""]).map((z,i)=>`<tr><td>${i+1}.</td>${[0,1].map(j=>`<td><input type="time" data-c="zeit" data-i="${i}" data-j="${j}" value="${z[j]}" aria-label="${i+1}. Stunde ${j?"Ende":"Beginn"}"></td>`).join("")}${[1,2,3,4,5].map(t=>{const p=w.plan.find(p=>p.tag===t&&p.std===i+1),m=w.sonst.find(p=>p.tag===t&&p.std===i+1);return `<td><button data-a="planFeld" data-tag="${t}" data-std="${i+1}" class="${p?fachKlasse(gruppe(p.g).fach):m?"markeF":""}" aria-label="${TAGE[t]} ${i+1}. Stunde">${p?esc(gName(p.g)):m?esc(m.name):""}</button></td>`}).join("")}</tr>`).join("")}</tbody></table></div>`;
  }
  if(ui.kap==="zeit") x+=`<div class="karte"><h2>Beratungstage und Zeugnisse ${T.aktiv}</h2><p class="leise">Aus diesen Tagen bildet Ted alle Abschnitte zum Filtern und Planen. Noten bleiben erhalten, wenn du einen Tag verschiebst.</p>
    ${(()=>{const e=S.eck,tag=(c,f,w,n)=>`<td><input type="date" readonly${c==="eck"&&f!=="hz"?" data-leer":""} data-c="${c}" data-f="${f}" value="${w||""}" aria-label="${n}">${w?"":'<br><span class="rot klein">bitte eintragen</span>'}</td>`;
    return `<table class="plan termine"><thead><tr><th>Termin</th><th>1. Halbjahr</th><th>2. Halbjahr<br>Klasse 5–9</th><th>2. Halbjahr<br>Klasse 10</th></tr></thead><tbody>
    <tr><td>Beginn</td>${tag("jahr","von",S.jahr.von,"Erster Schultag")}<td>${langDatum(halbjahrStart())}</td><td>${langDatum(halbjahrStart())}</td></tr>
    <tr><td>Beratungstag</td>${tag("eck","b1",e.b1,"Beratungstag 1. Halbjahr")}${tag("eck","b2",e.b2,"Beratungstag 2. Halbjahr")}<td>${e.b2?langDatum(e.b2):"–"}</td></tr>
    <tr><td>Mahnungen eintragen</td><td>–</td>${tag("eck","mn",e.mn,"Mahnungen eintragen")}<td>${e.mn?langDatum(e.mn):"–"}</td></tr>
    <tr><td>Ende der Noteneingabe</td>${tag("eck","ne",e.ne,"Noteneingabe 1. Halbjahr")}${tag("eck","ne2",e.ne2,"Noteneingabe 2. Halbjahr")}${tag("eck","ne10",e.ne10,"Noteneingabe Klasse 10")}</tr>
    <tr><td>Zeugniskonferenz</td>${tag("eck","zk",e.zk,"Zeugniskonferenz 1. Halbjahr")}${tag("eck","zk2",e.zk2,"Zeugniskonferenz 2. Halbjahr")}${tag("eck","zk10",e.zk10,"Zeugniskonferenz Klasse 10")}</tr>
    <tr><td>Zeugnisse</td>${tag("eck","hz",e.hz,"Halbjahreszeugnisse")}${tag("jahr","bis",S.jahr.bis,"Letzter Schultag")}${tag("eck","zg10",e.zg10,"Zeugnisse Klasse 10")}</tr></tbody></table>`})()}<p class="leise" style="margin:10px 0 0">Für Klasse 10 endet der Unterricht mit der Ausgabe der Zeugnisse. Ted plant danach keine Stunden mehr.</p></div>
    <div class="karte"><h2>Eigene Zeiträume</h2>${S.zeitraeume.filter(z=>!FEST.includes(z.id)).map(z=>`<div class="zeile"><input data-c="zr" data-f="name" data-id="${z.id}" value="${esc(z.name)}" aria-label="Name"><input type="date" readonly data-c="zr" data-f="von" data-id="${z.id}" value="${z.von}" aria-label="von"><span>bis</span><input type="date" readonly data-c="zr" data-f="bis" data-id="${z.id}" value="${z.bis}" aria-label="bis">${kn("zrWeg","Löschen",{id:z.id})}</div>`).join("")}${kn("zrNeu","+ Zeitraum")}</div>
    <div class="karte"><h2>Termine der nächsten Schuljahre in NRW</h2><table class="plan"><thead><tr><th>Schuljahr</th><th>Erster Schultag</th><th>Halbjahreszeugnisse</th><th>2. Halbjahr beginnt</th><th>Letzter Schultag</th></tr></thead><tbody>${Object.keys(ZEUGNIS).map(n=>jahrDaten(+n.slice(0,4))).map(d=>`<tr><td>${d.name}</td><td>${langDatum(d.von)}</td><td>${langDatum(d.hz)}</td><td>${langDatum(d.name===T.aktiv?halbjahrStart():plus(d.hz,3))}</td><td>${langDatum(d.bis)}</td></tr>`).join("")}</tbody></table><p class="leise" style="margin-bottom:0">Beim Anlegen eines neuen Schuljahres übernimmt Ted diese Tage. Bewegliche Ferientage und Beratungstage legt deine Schule fest.</p></div>
    <div class="karte"><h2>Freie Tage der Schule</h2><p class="leise">Ferien und Feiertage in NRW sind schon eingetragen. Hier fehlen bewegliche Ferientage, pädagogische Tage und Klassenfahrten.</p>${S.frei.map((f,i)=>`<div class="zeile"><input data-c="frei" data-f="name" data-i="${i}" value="${esc(f.name)}" aria-label="Name"><input type="date" readonly data-c="frei" data-f="von" data-i="${i}" value="${f.von}" aria-label="von"><span>bis</span><input type="date" readonly data-c="frei" data-f="bis" data-i="${i}" value="${f.bis}" aria-label="bis">${kn("freiWeg","Löschen",{i})}</div>`).join("")}${kn("freiNeu","+ Freier Tag")}</div>
    <div class="karte"><h2>Termine im Stundenplan</h2><p class="leise">Nur ein Hinweis über dem Tag, der Unterricht bleibt stehen. Ist der Tag unterrichtsfrei, trage ihn oben als freien Tag ein.</p>${S.tage.map((f,i)=>`<div class="zeile"><input data-c="tag" data-f="name" data-i="${i}" value="${esc(f.name)}" aria-label="Name"><input type="date" readonly data-c="tag" data-f="d" data-i="${i}" value="${f.d}" aria-label="Datum">${kn("tagWeg","Löschen",{i})}</div>`).join("")}${kn("tagNeu","+ Termin")}</div>`;
  if(ui.kap==="faecher"){ const stdF=FACHFARBEN.filter(x=>!faecher().some(f=>f===x[2]||fachKurz(f)===fachKurz(x[2])));
    const teil=(f,k)=>`<select data-c="teil" data-fach="${esc(f)}" data-f="${k}" aria-label="${k} in ${esc(f)}">${gewWahl(artGew(f,k))}</select>`;
    x+=`<div class="karte"><h2>Fächer und Gewichtung ${T.aktiv}</h2><table><thead><tr><th>Fach</th><th>Schriftlich</th><th>Mündlich</th><th>Tests zählen</th><th>Referate und<br>Gruppenarbeiten zählen</th><th></th></tr></thead><tbody>
    ${faecher().map(f=>{const s=S.gewicht[f]??50;return `<tr><td>${kn("ffAuf",esc(f),{fach:f},"fb "+fachKlasse(f),ui.ff===f)}</td><td><input type="number" inputmode="numeric" min="0" max="100" step="5" data-c="gewicht" data-fach="${esc(f)}" value="${s}" style="width:80px" aria-label="Schriftlich in ${esc(f)}"> %</td><td>${100-s} %</td><td>${teil(f,"Test")}</td><td>${teil(f,"Referat")}</td><td>${S.gruppen.some(g=>g.fach===f)?"":kn("fachWeg","Entfernen",{fach:f},"vs")}</td></tr>${ui.ff===f?`<tr><td colspan="6">${farbWahl("ffSetz",fachFarbe(f),{fach:f})}</td></tr>`:""}`}).join("")}</tbody></table>
    <p class="leise">Tippe auf ein Fach, um seine Farbe zu ändern.</p>
    <p class="leise" style="margin:0">„Halb“ heißt: Ein Test zählt halb so viel wie eine Arbeit, ein Referat halb so viel wie die Mitarbeit in einem Thema. Für eine einzelne Leistung kannst du das unter „Schriftliches“ ändern. Ein Fach gibst du einer Klasse unter „Klassen“. Gespeicherte Endnoten ändern sich nicht.</p></div>
    <div class="karte"><h2>Neues Fach</h2>${stdF.length?`<p style="margin:0 0 8px"><b>Standardfächer</b> <span class="leise">Antippen legt das Fach mit seiner Farbe an.</span></p><div class="zeile">${stdF.map(x=>kn("fachStd",fachKurz(x[2]),{f:x[0]},"fb q-"+x[0])).join("")}</div>`:""}
    <p style="margin:14px 0 8px"><b>Eigenes Fach</b></p><div class="zeile"><input id="nf-name"<input id="nf-name" data-k="nf" value="${esc(ui.nf?.n||"")}" placeholder="z. B. Spanisch" aria-label="Neues Fach" style="width:240px"><label>Schriftlich <input type="number" inputmode="numeric" id="nf-s" min="0" max="100" step="5" value="${esc(ui.nf?.s??"50")}" style="width:80px"> %</label>${kn("fachNeu","Fach hinzufügen",{},"haupt")}</div>
    ${farbWahl("nfFarbe",ui.nf?.f||freieFarbe())}</div>`;
  }
  if(ui.kap==="jahr"){const n=naechstesJahr(T.jahre[Object.keys(T.jahre).sort().at(-1)],false);
    x+=`<div class="karte"><h2>Schuljahr</h2><div class="zeile">${Object.keys(T.jahre).sort().map(j=>kn("jahrWahl",j,{j},"",j===T.aktiv)).join("")}</div>${n?`<div class="zeile" style="margin:0">${kn("jahrNeu",n.name+" mit Klassen anlegen",{k:"1"})}${kn("jahrNeu",n.name+" leer anlegen",{k:""})}</div><p class="leise">Mit Klassen: 9b wird zu 10b. Noten, Einträge, Stundenplan und Reihen beginnen neu, das alte Schuljahr bleibt erhalten.</p>`:""}</div>`}
  if(ui.kap==="archiv") x+=vArchiv();
  if(ui.kap==="sicher") x+=`<div class="karte"><h2>Sicherung</h2><p>Alle Daten liegen verschlüsselt auf diesem Gerät. Die Sicherungsdatei ist mit deinem Ted-Passwort geschützt. Damit überträgst du Ted auch auf ein anderes Gerät.</p><p><b>Nichts online, alle Daten bleiben auf deinem Gerät.</b> Deshalb sicherst du selbst: Speichere regelmäßig eine Sicherung und kopiere sie an einen zweiten Ort. <a href="datenschutz.html#fenster" target="_blank">Info und Datenschutz</a></p><p>Letzte Sicherung: <b>${T.sicherung?langDatum(T.sicherung):"noch keine"}</b></p>
    <div class="zeile">${kn("sichern","Sicherung speichern",{},"haupt")}<label class="kn">Sicherung laden<input type="file" data-c="wieder" hidden></label></div>${ui.box?`<div class="zeile"><input type="password" id="wpw" placeholder="Passwort der Sicherung" aria-label="Passwort der Sicherung" autocomplete="off">${kn("wiederLaden","Alles ersetzen",{},"haupt")}${kn("wiederAb","Abbrechen")}</div><p class="rot">Alle Daten in Ted werden durch die Sicherung ersetzt.</p>`:""}</div>
    <div class="karte"><h2>Tägliche Sicherung</h2><p>Ted speichert an jedem Tag, an dem du es öffnest, von selbst eine Sicherungsdatei auf diesem Gerät.</p>
    <p>Speicherort: <b>${auto.art==="ordner"?"Ordner „"+esc(auto.ordner.name)+"“":auto.art==="dl"?"Downloads":"ausgeschaltet"}</b>${auto.art?`<br>Letzte: <b>${auto.zeit?langDatum(auto.tag||heute())+", "+new Date(auto.zeit).toTimeString().slice(0,5)+" Uhr":"noch keine"}</b>`:""}</p>
    ${auto.fehler?`<div class="zeile"><span class="rot">${esc(auto.fehler)}</span>${kn("autoNochmal","Noch einmal versuchen",{},"haupt")}</div>`:""}
    <div class="zeile">${ordnerGeht?kn("auto",auto.art==="ordner"?"Anderen Ordner wählen":"Ordner wählen",{art:"ordner"},auto.art?"":"haupt"):""}${auto.art==="dl"?"":kn("auto","In Downloads speichern",{art:"dl"})}${auto.art?kn("auto","Ausschalten",{art:""}):""}</div>
    <p class="leise" style="margin:0">${ordnerGeht?"Lege dafür am besten einen eigenen Ordner an, z. B. Dokumente/Ted. Änderungen kommen noch am selben Tag in die Datei. ":"Dieser Browser kann keinen Ordner auswählen. "}Alte Sicherungen löscht Ted nicht.</p></div>
    ${abglKarte()}
    <div class="karte"><h2>Excel</h2><p>Alle Noten und Einträge aus ${T.aktiv}, je Gruppe ein Blatt. <span class="rot">Die Excel-Datei ist nicht verschlüsselt.</span></p>${kn("excelJahr","Als Excel speichern")}</div>
    <div class="karte"><h2>Passwort</h2><div class="zeile"><input type="password" id="pwn" placeholder="Neues Passwort" aria-label="Neues Passwort" autocomplete="new-password"><input type="password" id="pwn2" placeholder="Wiederholen" aria-label="Neues Passwort wiederholen" autocomplete="new-password">${kn("pwNeu","Passwort ändern")}</div><p class="leise">Ältere Sicherungen behalten ihr altes Passwort.</p><label>Sperren nach <input type="number" min="0" max="600" data-c="sperre" value="${T.sperre}" style="width:80px"> Minuten ohne Bedienung</label> <span class="leise">0 = nie</span></div>
    <div class="karte schnell"><h2>Schnell entsperren</h2><p>Gilt nur auf diesem Gerät. Dein Passwort funktioniert immer.</p>${[["finger","Gerätesperre","Fingerabdruck, Gesicht, PIN oder Muster deines Geräts. Viele Android-Geräte geben das Gesicht dafür nicht frei und fragen dann nach PIN oder Muster."],["code","Zahlencode","6 Ziffern, nach 5 Fehlversuchen nur noch Passwort. Schützt weniger als Gerätesperre und Passwort."]].map(([w,n,x])=>`<div class="zeile"><span class="wo">${n}</span><span class="seg">${kn(schnell[w]?"schnellAb":"schnellAuf","An",{w},"",!!schnell[w])}${kn(schnell[w]?"schnellAus":"schnellAb","Aus",{w},"",!schnell[w])}</span>${w==="code"&&schnell.code?kn("schnellAuf","Code ändern",{w}):""}<span class="leise">${x}</span></div>${ui.schnell===w?`<div class="zeile"><input type="password" id="spw" placeholder="Ted-Passwort" aria-label="Ted-Passwort" autocomplete="off">${w==="code"?`<input type="password" id="sco" inputmode="numeric" maxlength="6" placeholder="Neuer Code" aria-label="Neuer Code" autocomplete="off"><input type="password" id="sco2" inputmode="numeric" maxlength="6" placeholder="Wiederholen" aria-label="Neuen Code wiederholen" autocomplete="off">`:""}${kn("schnellAn","Einschalten",{},"haupt")}${kn("schnellAb","Abbrechen")}</div>`:""}`).join("")}</div>
    <div class="karte"><h2>Schuljahr ${T.aktiv} zurücksetzen</h2><div class="zeile" style="margin:0">${beispielGeht()?kn("beispiel","Beispieldaten neu laden"):""}${kn("leeren","Alles leeren")}</div></div>`;
  if(ui.kap==="punkte"){
    const f=(k,min,max)=>`<input type="number" inputmode="numeric" min="${min}" max="${max}" step="1" data-c="wert" data-f="${k}" value="${S.wert[k]}" style="width:70px" aria-label="${k in ARTEN?"Abzug "+ARTEN[k].name:k}">`;
    const z=(k,zusatz="")=>`<tr><td>${ARTEN[k].name}</td><td>− ${f(k,0,10)}</td><td class="l">${zusatz}</td><td>${k==="ha"?`<span class="leise">wie schriftliche Mitarbeit</span>`:kn("zaehlt",S.zaehlt[k]?"zählt mit":"zählt nicht",{art:k},"vs",!!S.zaehlt[k])}</td></tr>`;
    x+=`<div class="karte"><h2>Abzüge in der Mitarbeitsnote ${T.aktiv}</h2><table class="plan"><thead><tr><th>Eintrag</th><th>Punkte</th><th></th><th>Benotung</th></tr></thead><tbody>
    ${z("ha")}${z("ve",`je ${f("veJe",1,20)} Verspätungen`)}${z("fu")}${z("fb")}${z("fh","0 = kein Abzug")}${z("st")}${z("un")}${z("ma")}${z("ab","nur unentschuldigt")}</tbody></table>
    <div class="zeile" style="margin-top:14px"><label>Unterschrift, Berichtigung und Hefter fehlen ab ${f("frist",0,90)} Tagen nach der Rückgabe</label><span class="leise">ein eigener Hefter-Termin gilt sofort</span></div>
    <div class="zeile"><label>Markieren ab ${f("marke",1,20)} Einträgen</label><span class="leise">gilt für Verspätet, Stört, Unaufmerksam und Material, im Thema oder Zeitraum</span></div>
    <p class="leise" style="margin:0">Entschuldigte Fehlstunden geben nie Abzug. Wer entschuldigt fehlt, braucht für dieselbe Note entsprechend weniger Pluspunkte, höchstens die Hälfte weniger. Gespeicherte Endnoten ändern sich nicht.</p></div>`;
  }
  if(ui.kap==="bild"){
    const kachel=([t,n])=>`<button data-a="thema" data-t="${t}" aria-pressed="${S.thema===t}" class="wahlk"><span class="kach" data-thema="${t}" aria-hidden="true"><i class="s"></i><i class="k">${["#0d52bf","#007367","#bc245d","#7239b3"].map(f=>`<i style="background:${f}"></i>`).join("")}</i><span class="f"><span>Tim<em>2+</em></span><span>Lea<em>3−</em></span><span>Can<em>1−</em></span><span>Pia<em>4</em></span></span></span>${S.thema===t?"✓ ":""}${n}</button>`;
    const [jahr,wer]=BAU.split(".");
    x+=`<div class="karte"><h2>Aussehen</h2><div class="zeile"><span class="lab">Vergrößerung</span><span class="seg vg">${[0,1,2,3].map(n=>kn("gross",n,{n},"",stufe===n)).join("")}</span><span class="leise">${stufe?stufe*10+" % größer":"Normale Größe"}, nur auf diesem Gerät</span></div>
    <div class="zeile"><span class="lab">Animationen</span><span class="seg vg">${[["1","An"],["0","Aus"]].map(([w,n])=>kn("bewegt",n,{w},"",bewegt===(w==="1"))).join("")}</span><span class="leise">Weiche Übergänge beim Wechsel der Reiter, nur auf diesem Gerät</span></div>
    <div class="zeile"><span class="lab">Zeilen färben</span><span class="seg vg">${[["1","An"],["0","Aus"]].map(([w,n])=>kn("zeilen",n,{w},"",streifen===(w==="1"))).join("")}</span><span class="leise">Jede zweite Zeile in der Farbe der Seite, nur auf diesem Gerät</span></div>
    <div class="zeile"><span class="lab">Fachfarbe oben</span><span class="seg vg">${[["1","An"],["0","Aus"]].map(([w,n])=>kn("kopfFarbe",n,{w},"",kopfbunt===(w==="1"))).join("")}</span><span class="leise">Klasse und Fach in der Kopfzeile wie im Stundenplan, nur auf diesem Gerät</span></div>
    <div class="zeile"><span class="lab">Im Stundenplan markieren</span>${LARTEN.map(a=>kn("markArt",a,{w:a},"",markArten().includes(a))).join("")}<span class="leise">Streifen in dieser Stunde und Hinweis in der Stunde davor</span></div>
    <div class="kacheln">${[["hell","Hell"],["dunkel","Dunkel"]].map(kachel).join("")}</div></div>
    <p class="leise">Ted ${BAU}, benannt nach ${esc(FORSCHER[wer.replace(/\d+$/,"")])}</p>`;
  }
  return bau(oben,x);
}
