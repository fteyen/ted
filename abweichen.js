/* Vom Stundenplan abweichen, nur für einzelne Tage. S.abw["Datum|Stunde"] ist eine von diesen Formen:
   {g}                 andere Klasse in dieser Stunde oder eine zusätzliche Stunde
   {v}                 Vertretung als Text, ohne Sitzplan
   {leer,nach,i}       von hier verlegt, der Platz ist frei
   {g,von,i,tausch}    hierher verlegt oder getauscht, i verbindet alle Plätze eines Zugs
   alt = was vorher an dem Platz stand, kommt mit „Wieder nach Plan“ zurück. Ausfall steht weiter in S.std[key].aus. */
const abwPlatz=(f,k)=>f.d+"|"+(f.std+k), abwReihe=n=>Array.from({length:n},(_,k)=>k);
const abwStd=(d,s)=>langDatum(d).slice(0,9)+", "+s+". Std.";
const planAm=(d,s)=>{const g=wocheAm(d).plan.find(p=>p.tag===tagNr(d)&&p.std===s)?.g;return gruppe(g)?g:undefined};
/* Hinweis im Stundenplan */
function abwText(t){
  for(const k of abwReihe(t.len)){
    const x=S.abw?.[abwPlatz(t,k)]; if(x?.g!==t.g) continue;
    if(x.von){const [d,s]=x.von.split("|");return (x.tausch?"getauscht mit ":"verlegt von ")+(d===t.d?s+". Stunde":langDatum(d).slice(0,9))}
    const p=planAm(t.d,t.std+k); return p?"statt "+gName(p):"zusätzlich";
  }
  return "";
}
/* Vertretungen und frei gewordene Plätze eines Tages, gleiche hintereinander als ein Feld */
function abwTag(d,feld){
  const L=[]; for(let s=1;s<=stdZahl();s++){const x=S.abw?.[d+"|"+s]; if(!x||x.g||!x[feld]) continue;
    const l=L.at(-1); if(l&&l.wert===(x.nach||x.v)&&l.std+l.len===s) l.len++; else L.push({d,std:s,len:1,wert:x.nach||x.v,was:x.was})}
  return L;
}
const abwBelegt=(d,s)=>alleTermine().some(t=>t.d===d&&!t.aus&&s>=t.std&&s<t.std+t.len)||!!S.abw?.[d+"|"+s]?.v||wocheAm(d).sonst.some(p=>p.tag===tagNr(d)&&p.std===s);

/* Ändert S.abw und nimmt Einträge, Notizen und Leistungen mit. umzug = [[Schlüssel der Stunde, {d,std}]].
   Würden Einträge ihre Stunde verlieren, bleibt alles, wie es ist. */
function abwMach(fn,text,umzug=[]){
  const alt=S.abw||{}, neu={...alt}, um=new Map(umzug), i="a"+S.nr; fn(neu,i);
  const K=new Set([...S.e.map(e=>e.g+"|"+e.d+"|"+e.t),...S.notiz.filter(n=>n.a==="t").map(n=>n.r),...Object.keys(S.std).filter(k=>{const {aus,...x}=S.std[k];return Object.values(x).some(Boolean)})].filter(k=>gruppe(k.split("|")[0])&&terminAus(k)));
  const lst=umzug.flatMap(([k,z])=>{const t=terminAus(k);return S.lst.filter(l=>t&&lstPasst(l,t)&&(l.std||termine(t.g).filter(q=>q.d===t.d).length===1)).map(l=>[l,z.d,l.std?l.std-t.std+z.std:termine(t.g).some(q=>q!==t&&q.d===z.d)?z.std:0,t.len])});
  S.abw=neu; neuRechnen();
  const ziel={}; let weg="";
  for(const k of K){
    const [g,d,s]=k.split("|"), z=um.get(k)||{d,std:+s}; if(!um.has(k)&&terminAus(k)) continue;
    const t=termine(g).find(t=>t.d===z.d&&z.std>=t.std&&z.std<t.std+t.len); if(t) ziel[k]=t.key; else weg=k;
  }
  const Z=Object.values(ziel), eng=Z.find((k,n)=>Z.indexOf(k)!==n||K.has(k)&&!(k in ziel));
  S.abw=alt; neuRechnen();
  if(weg||eng){const k=weg||eng,[g,d,s]=k.split("|");melde(`${gName(g)} hat am ${abwStd(d,s)} schon Einträge oder Notizen. Verlege die Stunde oder lösche sie dort zuerst.`,1);return false}
  aendern(()=>{
    S.nr++; S.abw=neu;
    for(const [k] of umzug) if(S.std[k]){delete S.std[k].aus;if(!Object.keys(S.std[k]).length)delete S.std[k]}
    const st=Object.entries(ziel).filter(([a])=>S.std[a]).map(([a,n])=>[n,S.std[a],a]); for(const x of st) delete S.std[x[2]]; for(const [n,x] of st) S.std[n]=x;
    for(const e of S.e){const n=ziel[e.g+"|"+e.d+"|"+e.t];if(n){const [,d,s]=n.split("|");e.d=d;e.t=+s}}
    for(const n of S.notiz) if(n.a==="t"&&ziel[n.r]) n.r=ziel[n.r];
    /* hat die Klasse am neuen Tag schon Unterricht, gehört die Leistung fest zur verlegten Stunde */
    for(const [l,d,s,n] of lst){l.d=d;if(s){if(!l.std&&n>1)l.len=n;l.std=s}}
    neuRechnen();
  },text);
  return true;
}
/* alle Tage, für die eine Änderung gilt: nur dieser oder jede Woche bis … */
function abwTage(f){
  const L=[f.d]; if(!f.bis) return L;
  for(let d=plus(f.d,7);d<=f.bis&&d<=S.jahr.bis;d=plus(d,7)) if(!frei(d)&&abwReihe(f.len).every(k=>planAm(d,f.std+k)===planAm(f.d,f.std+k)&&!S.abw?.[d+"|"+(f.std+k)])) L.push(d);
  return L;
}
function abwSetz(f,x){
  return abwMach(neu=>{for(const d of abwTage(f)) for(const k of abwReihe(f.len)){
    const p=d+"|"+(f.std+k), y=neu[p], alt=y?.alt||(y?.leer?y:null);
    if(x.g&&!alt&&planAm(d,f.std+k)===x.g) delete neu[p]; else neu[p]={...x,...(alt?{alt}:{})}}},
    (x.g?gName(x.g):"Vertretung „"+x.v+"“")+" eingetragen"+(f.bis?", jede Woche bis "+langDatum(f.bis):"")+".");
}
const abwWort=f=>f.g?gName(f.g):"";
function abwVerlegen(f,d,std){
  if(abwReihe(f.len).some(k=>std+k>stdZahl()||abwBelegt(d,std+k)&&!(d===f.d&&std+k>=f.std&&std+k<f.std+f.len))) return melde(f.len>1?`Hier sind keine ${f.len} freien Stunden hintereinander.`:"Hier ist kein freier Platz.",1);
  if(abwMach((neu,i)=>{
    const v=abwReihe(f.len).map(k=>neu[abwPlatz(f,k)]), z=abwReihe(f.len).map(k=>d+"|"+(std+k));
    abwReihe(f.len).forEach(k=>neu[abwPlatz(f,k)]={leer:1,nach:d+"|"+std,was:f.g,i,...(v[k]?{alt:v[k]}:{})});
    z.forEach((p,k)=>{const y=neu[p];neu[p]={g:f.g,von:f.d+"|"+f.std,i,...(y?{alt:y}:{})}});
  },abwWort(f)+" auf "+abwStd(d,std).replace("Std.","Stunde")+" verlegt.",[[f.key,{d,std}]])){ui.pz=null;abwZeig(f,d,std)}
}
function abwTauschen(f,t){
  if(t.g===f.g) return melde("Das ist dieselbe Klasse im selben Fach.",1);
  if(t.len!==f.len) return melde("Tauschen geht nur mit einer gleich langen Stunde.",1);
  if(abwReihe(t.len).some(k=>S.abw?.[abwPlatz(t,k)]?.i)) return melde("Diese Stunde ist schon verlegt oder getauscht.",1);
  if(abwMach((neu,i)=>{for(const k of abwReihe(f.len)){const a=abwPlatz(f,k),b=abwPlatz(t,k),x=neu[a],y=neu[b];
    neu[a]={g:t.g,von:t.d+"|"+t.std,tausch:1,i,...(x?{alt:x}:{})};neu[b]={g:f.g,von:f.d+"|"+f.std,tausch:1,i,...(y?{alt:y}:{})}}},
    gName(f.g)+" und "+gName(t.g)+" getauscht.",[[f.key,{d:t.d,std:t.std}],[t.key,{d:f.d,std:f.std}]])){ui.pz=null;abwZeig(f,t.d,t.std)}
}
/* nach dem Ändern dort weitermachen, wo es begonnen hat */
function abwZeig(f,d=f.d,std=f.std){
  ui.pf=null;
  if(ui.v==="stunde"){const t=alleTermine().find(t=>t.d===d&&std>=t.std&&std<t.std+t.len&&(!f.neu||t.g===f.neu));if(t){ui.key=t.key;ui.g=t.g;ui.grm=null}else{ui.v="plan";ui.w=montag(d)}}
  zeichne();
}
function abwZurueck(f){
  const p=abwPlatz(f,0), x=S.abw?.[p], raus=(neu,q)=>{if(neu[q].alt)neu[q]=neu[q].alt;else delete neu[q]};
  if(!x) return;
  let ok;
  if(x.i){
    const P=Object.keys(S.abw).filter(k=>S.abw[k].i===x.i), [vd,vs]=x.von.split("|");
    if(S.abw[x.von]?.i!==x.i) return melde("Am alten Platz liegt inzwischen anderer Unterricht. Nimm zuerst diese Änderung zurück.",1);
    if(!x.tausch&&abwReihe(f.len).some(k=>abwBelegt(vd,+vs+k))) return melde("Der alte Platz ist inzwischen belegt.",1);
    const t2=x.tausch&&alleTermine().find(t=>t.d===vd&&+vs>=t.std&&+vs<t.std+t.len);
    ok=abwMach(neu=>P.forEach(q=>raus(neu,q)),"Wieder nach Plan.",[[f.key,{d:vd,std:+vs}],...(t2?[[t2.key,{d:f.d,std:f.std}]]:[])]);
  }else ok=abwMach(neu=>{for(const k of abwReihe(f.len))if(neu[abwPlatz(f,k)]&&!neu[abwPlatz(f,k)].i)raus(neu,abwPlatz(f,k))},"Wieder nach Plan.");
  if(ok) abwZeig(f);
}

/* ---------- Anzeige ---------- */
function abwStreif(){
  const z=ui.pz;
  return `<div class="grs abws"><span>${z?`<b>${esc(abwWort(z))} ${z.art==="verl"?"verlegen":"tauschen"}:</b> ${z.art==="verl"?"Tippe auf einen freien Platz":"Tippe auf die andere Stunde"}, auch in einer anderen Woche.`:"Tippe eine Stunde an, um sie zu ändern. „+“ legt eine zusätzliche Stunde an."}</span>${z?kn("pzZu","Abbrechen"):kn("paAn","Fertig",{},"haupt")}</div>`;
}
function abwFenster(){
  const f=ui.pf, t=f.key&&terminAus(f.key), x=S.abw?.[abwPlatz(f,0)], zug=x?.i&&x.g, eigen=x&&!(x.leer), p=planAm(f.d,f.std);
  const klassen=S.gruppen.map(g=>kn("paKl",esc(gName(g.id)),{g:g.id},"fb "+fachKlasse(g.fach),t?.g===g.id)).join("");
  return `<div class="decke ganz" data-a="paZu"></div><div class="fenster ganz abwf" role="dialog" aria-label="Stunde ändern"><h2>${langDatum(f.d).slice(0,9)}, ${stdText(f)}</h2>
  ${eigen?`<p>${zug?esc(gName(x.g))+" ist "+esc(abwText(t||{...f,g:x.g}))+".":p?"Nach Plan: "+esc(gName(p))+".":"Nach Plan ist hier frei."}</p>`:""}
  ${zug?"":`<div class="zeile"><span class="lab">Gilt</span>${kn("paBis","Nur diese Stunde",{},"",!f.bis)}<label>jede Woche bis <input type="date" readonly data-leer data-c="paBis" value="${f.bis||""}" aria-label="Jede Woche bis"></label></div>
  ${!t&&!x?.v&&!abwBelegt(f.d,f.std+1)&&f.std<stdZahl()||f.lang?`<div class="zeile"><span class="lab">Dauer</span>${[1,2].map(n=>kn("paLen",n===1?"1 Stunde":"2 Stunden",{n},"",f.len===n)).join("")}</div>`:""}
  <div class="zeile"><span class="lab">Unterricht</span><div class="pal">${klassen}</div></div>
  <div class="zeile"><span class="lab">Vertretung</span><input id="pvt" data-k="pvt" value="${esc(x?.v||"")}" placeholder="z. B. 7b Englisch" maxlength="40" aria-label="Vertretung" style="flex:1;min-width:0">${kn("paVt","Eintragen")}</div>`}
  ${t?`<div class="zeile"><span class="lab">${esc(gName(t.g))}</span>${kn("paAus",t.aus?"Findet doch statt":"Fällt aus")}${zug?"":kn("paZiel","Verlegen",{art:"verl"})+kn("paZiel","Tauschen",{art:"tausch"})}</div>`:""}
  <div class="zeile" style="margin:12px 0 0">${eigen?kn("paPlan","Wieder nach Plan"):""}<span class="lueck"></span>${kn("paZu","Abbrechen")}</div></div>`;
}
const abwAuf=f=>{ui.menue=ui.pop=null;ui.pf=f;zeichne()};
const abwVon=t=>({d:t.d,std:t.std,len:t.len,g:t.g,key:t.key});
Object.assign(A,{
  paAn:()=>{ui.pa=ui.pa?0:1;ui.pz=null;zeichne()},
  paZu:()=>{ui.pf=null;zeichne()},
  pzZu:()=>{ui.pz=null;zeichne()},
  /* im Stundenplan eine Stunde angetippt: ändern oder als Ziel nehmen */
  paWahl:d=>{const t=terminAus(d.key),z=ui.pz;
    if(z){if(t.key===z.key)return;if(z.art==="tausch")return t.aus?melde("Diese Stunde fällt aus. Mit „Verlegen“ kannst du den Platz nutzen.",1):abwTauschen(z,t);return t.aus?abwVerlegen(z,t.d,t.std):melde("Hier ist schon Unterricht. Nimm einen freien Platz oder „Tauschen“.",1)}
    if(t.zus)return melde("Diese Stunde gehört zu einer Arbeit. Ändere Datum und Stunde in Schriftliches.",1);abwAuf(abwVon(t))},
  paPlus:d=>{const z=ui.pz,s=+d.std;if(z)return z.art==="verl"?abwVerlegen(z,d.d,s):melde("Zum Tauschen brauchst du eine belegte Stunde.",1);abwAuf({d:d.d,std:s,len:1})},
  paVtAuf:d=>ui.pz?melde("Hier ist schon eine Vertretung.",1):abwAuf({d:d.d,std:+d.std,len:+d.len}),
  paStunde:()=>{const t=terminAus(ui.key);if(t&&!t.zus)abwAuf(abwVon(t))},
  paLen:d=>{ui.pf.len=+d.n;ui.pf.lang=1;zeichne()},
  paBis:()=>{ui.pf.bis="";zeichne()},
  paKl:d=>{const f=ui.pf;if(f.g===d.g&&!f.bis)return A.paZu();f.neu=d.g;if(abwSetz(f,{g:d.g}))abwZeig(f)},
  paVt:()=>{const f=ui.pf,v=$("#pvt").value.trim();if(!v){melde("Trage die Klasse oder das Fach ein, z. B. 7b Englisch.",1);return $("#pvt").focus()}if(abwSetz(f,{v}))abwZeig(f)},
  paAus:()=>{const f=ui.pf,t=terminAus(f.key),aus=!t.aus,L=abwTage(f).map(d=>termine(t.g).find(q=>q.d===d&&q.std===f.std&&q.len===f.len)).filter(Boolean);
    aendern(()=>{for(const q of L)(S.std[q.key]??={}).aus=aus},aus?"Ausfall eingetragen. Die Reihe verschiebt sich nach hinten.":"Stunde findet statt. Die Reihe ist neu verteilt.");ui.pf=null;zeichne()},
  paZiel:d=>{const f=ui.pf;geheZu("plan");ui.w=montag(f.d);ui.pa=1;ui.pz={...f,art:d.art};zeichne()},
  paPlan:()=>abwZurueck(ui.pf)
});
Object.assign(C,{paBis:el=>{const f=ui.pf;f.bis=el.value>f.d?el.value:"";if(el.value&&!f.bis)melde("Wähle einen Tag nach dieser Stunde.",1)}});

/* ---------- Unterricht an Beratungstagen, Konferenzen und Zeugnistagen (S.ut, siehe kern.js) ---------- */
const utName=f=>UTAGE.find(u=>u[0]===f)[1]+" "+kurzDatum(utTag(f));
/* Schalter unter dem Datum in „Zeiträume“ */
function utFeld(f,d){
  if(!d||!UTAGE.some(u=>u[0]===f)) return ""; const n=utWert(f);
  return `<div class="utf">${kn("utWahl",(n?"✓ ":"")+"Unterricht",{f},"vs",n>0)}${n?`<select data-c="utBis" data-f="${f}" aria-label="Unterricht, ${esc(utName(f))}">${Array.from({length:stdZahl()-1},(_,i)=>opt(i+1,"bis "+(i+1)+". Std.",n)).join("")}${opt(99,"ganzer Tag",n)}</select>`:f==="zk10"?`<select data-c="utNur" aria-label="Für welche Klassen ist frei">${opt("","frei für alle",S.ut?.nur10?"1":"")}${opt("1","frei nur für 10",S.ut?.nur10?"1":"")}</select>`:'<span class="leise">frei</span>'}</div>`;
}
/* nach dem Umstieg: an diesen Tagen stehen schon Einträge */
const utHinweis=()=>S.utAlt?.length&&!jahrZu()?`<div class="erin"><span><b>${esc(S.utAlt.map(utName).join(", "))}:</b> Dort stehen schon Einträge in Stunden, die sonst ausfallen.</span>${kn("utFrei","Unterrichtsfrei machen")}${kn("utLass","Unterricht lassen")}</div>`:"";
/* Ändert Tage oder Schalter. Fallen dadurch Stunden mit Einträgen aus, fragt Ted vorher und löscht sie mit. */
let utOffen=null;
function utMach(fn,text,abs,ja){
  jahrPruefen();
  const alt={ut:S.ut,eck:S.eck,jahr:S.jahr}, eKey=e=>e.g+"|"+e.d+"|"+e.t, da=k=>gruppe(k.split("|")[0])&&terminAus(k), voll=k=>{const {aus,...x}=S.std[k];return Object.values(x).some(Boolean)};
  const E=S.e.filter(e=>da(eKey(e))), N=S.notiz.filter(n=>n.a==="t"&&da(n.r)), I=Object.keys(S.std).filter(da), L=S.lst.filter(l=>!frei(l.d,l.g));
  Object.assign(S,{ut:{...S.ut},eck:{...S.eck},jahr:{...S.jahr}}); fn(); neuRechnen();
  const weg=k=>{const [g,d]=k.split("|");return !terminAus(k)&&!!utAm(d,g)}, e=new Set(E.filter(x=>weg(eKey(x)))), n=new Set(N.filter(x=>weg(x.r))), i=I.filter(weg), l=L.filter(x=>frei(x.d,x.g)&&utAm(x.d,x.g));
  Object.assign(S,alt); neuRechnen();
  const ne=[...e].filter(x=>!x.f).length, ni=i.filter(voll).length, tage=[...new Set([...[...e].map(x=>x.d),...[...n].map(x=>x.r.split("|")[1]),...i.map(k=>k.split("|")[1])])].sort();
  if(!ja&&(ne||n.size||ni)){
    utOffen={fn,text,abs}; const teile=[ne&&(ne===1?"1 Eintrag":ne+" Einträge"),n.size&&(n.size===1?"1 Notiz":n.size+" Notizen"),ni&&(ni===1?"1 Stunde mit Thema, Hausaufgabe oder Notiz":ni+" Stunden mit Thema, Hausaufgabe oder Notiz")].filter(Boolean);
    $("#utf")?.remove(); const k=document.createElement("div"); k.id="utf"; document.body.append(k);
    k.innerHTML=`<div class="decke dunkler" data-a="utNein"></div><div class="fenster mitte" role="alertdialog" aria-label="Einträge löschen"><h2>Einträge löschen?</h2><p>Am ${tage.map(d=>langDatum(d)).join(", ")} fallen Stunden aus, in denen schon etwas steht:</p><p><b>${teile.join(", ")}</b></p>${l.length?`<p class="leise">Bleibt stehen, bitte verschieben: ${esc(l.map(x=>x.titel+" ("+gName(x.g)+")").join(", "))}</p>`:""}<div class="zeile" style="margin:0">${kn("utNein","Abbrechen")}<span class="lueck"></span>${kn("utJa","Löschen und frei machen",{},"haupt")}</div></div>`;
    return;
  }
  aendern(()=>{
    S.ut={...S.ut}; fn(); if(abs) abschnitte(S);
    S.e=S.e.filter(x=>!e.has(x)); S.notiz=S.notiz.filter(x=>!n.has(x)); for(const k of i) delete S.std[k];
    if(S.utAlt){S.utAlt=S.utAlt.filter(f=>S.ut[f]===99);if(!S.utAlt.length)delete S.utAlt}
  },text);
}
const utZu=()=>{utOffen=null;$("#utf")?.remove()};
const utSatz=(f,n)=>utName(f)+": "+(n===0?"unterrichtsfrei.":n===99?"Unterricht am ganzen Tag.":"Unterricht bis zur "+n+". Stunde.");
Object.assign(A,{
  utWahl:({f})=>{const n=utWert(f)?0:UTAGE.find(u=>u[0]===f)[2]||99;utMach(()=>{S.ut[f]=n},utSatz(f,n));zeichne()},
  utFrei:()=>{utMach(()=>{for(const f of S.utAlt||[])delete S.ut[f]},"Die Tage sind jetzt unterrichtsfrei.");zeichne()},
  utLass:()=>{aendern(()=>{delete S.utAlt},"Der Unterricht bleibt an diesen Tagen stehen.");zeichne()},
  utNein:()=>{utZu();zeichne()}, utJa:()=>{const o=utOffen;utZu();if(o)utMach(o.fn,o.text,o.abs,1);zeichne()},
  /* alle Programmdateien am Zwischenspeicher des Browsers vorbei holen, dann neu starten. Ohne Internet startet die gespeicherte Fassung. */
  neuLaden:async()=>{
    melde("Ted wird neu geladen …",1); while(tresor.laeuft) await new Promise(r=>setTimeout(r,30));
    if(tresor.offen) return melde("Neu laden geht erst, wenn alles gespeichert ist.",1);
    const L=["./","CHANGELOG.md",...$$("script[src]").map(e=>e.src),...$$('link[rel="stylesheet"]').map(e=>e.href)];
    await Promise.race([Promise.allSettled(L.map(u=>fetch(u,{cache:"reload"}))),new Promise(r=>setTimeout(r,8000))]);
    try{await (await navigator.serviceWorker?.getRegistration())?.update()}catch(e){}
    location.reload();
  }
});
Object.assign(C,{utBis:el=>{const f=el.dataset.f,n=+el.value;utMach(()=>{S.ut[f]=n},utSatz(f,n))}, utNur:el=>{const j=el.value;utMach(()=>{if(j)S.ut.nur10=1;else delete S.ut.nur10},j?"Nur Klasse 10 hat frei.":"Alle Klassen haben frei.")}});
