/* Schülerseite: alle Fächer eines Schülers in Reitern (ui.kt), Zeitraum ui.kz, Fach ui.kf, Blatt zum Drucken ui.kb */
"use strict";
const KTEILE=[["ueb","Übersicht"],["ein","Einträge"],["noten","Noten"],["mahn","Mahnung"],["notiz","Notizen"]];
const kFaecher=s=>S.gruppen.filter(g=>sch(g.id).includes(s));
const kBereich=g=>{const z=S.zeitraeume.find(z=>z.id===ui.kz);return {id:z?.id||"",name:z?.name||"Ganzes Schuljahr",von:z?.von||S.jahr.von,bis:endeFuer(g.id,z?.bis||S.jahr.bis)}};
const kEintraege=(s,g,B)=>S.e.filter(e=>e.s===s.id&&e.g===g.id&&gilt(e)&&e.d>=B.von&&e.d<=B.bis).concat(fehlend(g.id,B.von,B.bis).filter(e=>e.s===s.id));
/* alle Noten eines Fachs im Zeitraum: Themen, mündliche und schriftliche Leistungen, Durchschnitte */
function kNoten(s,g,B){const Th=themenIm(B,g.id),L=leistungen(g.id,B.von,B.bis);return {Th,LM:L.filter(zuMuendlich),LS:L.filter(l=>!zuMuendlich(l)),n:zeitNoten(B,s.id,Th,L,g)}}
const rotNote=n=>`<b class="${mangel(n)?"rot":""}">${zeigNote(n)||"–"}</b>`, rotWert=x=>x==null?"–":`<b class="${x>4.5?"rot":""}">${dez(x)}</b>`;
/* Zähler über die Einträge, im Blatt und in der Übersicht gleich */
const KZAHL=[["Gefehlt",E=>E.filter(e=>e.a==="ab").length],["davon unentsch.",E=>E.filter(e=>e.a==="ab"&&!e.ok).length],["Verspätet",E=>E.filter(e=>e.a==="ve").length],["Hausaufg. fehlt",E=>E.filter(e=>e.a==="ha").length],["Material fehlt",E=>E.filter(e=>e.a==="ma").length],["Stört",E=>E.filter(e=>e.a==="st").length],["Unaufm.",E=>E.filter(e=>e.a==="un").length]];
function vKind(){
  if(!S.klassen.length) return bau("<h1>Noch keine Klasse</h1>",kn("ansicht","Klasse anlegen",{v:"einst"},"haupt"));
  const k=klasse(ui.kl)||klasse(gruppe(ui.g)?.kl)||S.klassen[0], K=leute(k), i=K.findIndex(s=>s.id===ui.kind), s=K[i];
  const pf=(q,z,n)=>`<button data-a="kind" data-sid="${q?.id||""}" class="pfeil" aria-label="${n}"${q?"":" disabled"}>${z}</button>`;
  const oben=`<div class="gruppen wg"><div class="wgr" role="group" aria-label="Klasse">${S.klassen.map(q=>kn("kl",esc(q.name),{k:q.id},"wkl",q===k)).join("")}</div></div>${s?pf(K[i-1],"‹","Voriger Schüler")+pf(K[i+1],"›","Nächster Schüler"):""}<select data-c="kind" class="breit zeitw" aria-label="Schüler">${opt("",k.kurs?"Ganzer Kurs":"Ganze Klasse",s?.id||"")}${K.map(q=>opt(q.id,q.nach+", "+q.vor,s?.id)).join("")}</select>`;
  if(!s) return bau(oben+'<span class="filterw"></span>',`<table><thead><tr><th>Name${klein(K.length+" Schüler")}</th><th>Notizen</th><th class="l">Neueste Notiz</th><th></th></tr></thead><tbody>${(ui.tipp?S.klassen.flatMap(k=>k.schueler):K).map(q=>{const N=notizenVon(q.id),n=N[0];return `<tr><td class="name">${kn("kind",esc(q.nach+", "+q.vor)+ks(q.id),{sid:q.id})}${ui.tipp||k.kurs?`<span class="leise">${esc(herkunft(q))}</span>`:""}</td><td>${N.length||""}</td><td class="l text">${n?`<span class="leise">${kurzDatum(n.d)} · ${esc(n.zu)}</span><br>${esc(n.n.x)}`:""}</td><td>${notizNeu(q.id,"+ Notiz")}</td></tr>`}).join("")}</tbody></table>`);
  const FS=staendig(s.id), N=notizenVon(s.id), alleG=kFaecher(s), t=KTEILE.some(x=>x[0]===ui.kt)?ui.kt:"ueb"; ui.kz??=halbjahrJetzt();
  if(ui.kf&&!alleG.some(g=>g.id===ui.kf)) ui.kf="";
  const G=alleG.filter(g=>!ui.kf||g.id===ui.kf), rot=alleG.filter(g=>mahnOffen(g.id).includes(s)).length;
  const fach=alleG.length>1&&t!=="notiz"?`<select data-c="kf" aria-label="Fach">${opt("","Alle Fächer",ui.kf||"")}${alleG.map(g=>opt(g.id,faecherDoppelt(alleG,g)?gName(g.id):g.fach,ui.kf)).join("")}</select>`:"";
  const zeit=`<select data-c="kz" class="filterw" aria-label="Zeitraum">${filterOpt("kz")}</select>`;
  if(ui.kb) return bau(oben+zeit,kBogen(s,k,G),"","",kn("kBlatt","Zurück zur Schülerseite")+fach+`${kn("kbl",(ui.kbl?"✓ ":"")+"Einzelne Einträge",{},"",!!ui.kbl)}<span class="lueck"></span>`+kn("blattDruck","Drucken oder als PDF",{},"haupt"));
  const reiter=`<span class="seg kreiter">${KTEILE.map(([w,n])=>kn("kt",n+(w==="notiz"&&N.length?` (${N.length})`:w==="mahn"&&rot?` <span class="zahlk">${rot}</span>`:""),{w},"",w===t)).join("")}</span>`;
  const kopfz=`<div class="zeile"><h1>${esc(s.vor+" "+s.nach)}${ks(s.id)}</h1><span class="leise">Klasse ${esc(k.name)}</span>`;
  const teil={ueb:()=>kUebersicht(s,k,G,N,FS),ein:()=>kEin(s,G),noten:()=>kNotenTab(s,G),mahn:()=>kMahn(s,G),notiz:()=>kNotiz(s,N)}[t]();
  const rechts=t==="ueb"?`<label>Geboren <input data-c="sGeb" data-sid="${s.id}" data-k="kg${s.id}" value="${datumText(s.geb)}" placeholder="TT.MM.JJJJ" inputmode="numeric" style="width:128px"></label>${s.geb?`<span class="leise">${alter(s)} Jahre</span>`:""}<span class="lueck"></span>${kn("fernNeu","+ Länger abwesend",{sid:s.id})}${notizNeu(s.id,"+ Notiz","haupt")}`
    :`<span class="lueck"></span>${t==="ein"?kn("fernNeu","+ Länger abwesend",{sid:s.id})+(G.some(kStunden1)?kn("kNeu","+ Eintrag",{},"haupt"):""):t==="notiz"?notizNeu(s.id,"+ Notiz","haupt"):""}`;
  return bau(oben+(t==="notiz"?`<select data-c="nf" class="filterw" aria-label="Notizen filtern">${filterOpt("nf")}</select>`:t==="mahn"?'<span class="filterw"></span>':zeit),kopfz+rechts+"</div>"+teil,"","",reiter+fach+`<span class="lueck"></span>${kn("kBlatt","Blatt drucken")}`);
}
const faecherDoppelt=(L,g)=>L.filter(q=>q.fach===g.fach).length>1;
const kName=(G,g)=>esc(faecherDoppelt(G,g)?gName(g.id):g.fach);
/* ---------- Übersicht ---------- */
function kUebersicht(s,k,G,N,FS){
  const E=FIXBAR.filter(z=>S.zeitraeume.some(q=>q.id===z));
  /* frühere Schuljahre aus dem Archiv, eine Zeile je Jahr und Fach */
  const frueh=Object.values(archivAlle().filter(a=>a.neu&&a.jahr<T.aktiv).reduce((o,a)=>{const n=a.n.find(q=>q.id===s.id);if(n)(o[a.jahr+a.fach]??={jahr:a.jahr,fach:a.fach})[a.z]=n.e;return o},{}));
  return `${fernListe(s.id)}
  <div class="fest"><span class="leise">Ständige Notizen</span>${STAENDIG.map(([q,t])=>kn("stand",t===q?t:`${t} (${q})`,{k:q,sid:s.id},"",FS.some(n=>n.k===q&&n.x===t))).join("")}${FS.filter(n=>!STAENDIG.some(([q,t])=>n.k===q&&n.x===t)).map(n=>kn("notizI",esc(n.x)+(n.k?` (${esc(n.k)})`:""),{i:n.i},"",true)).join("")}${kn("notiz","+ Eigene",{t:"f",r:"",s:s.id,g:"",neu:1})}</div>
  ${G.length?`<table class="kue"><thead><tr><th>${esc(kBereich(G[0]).name)}</th><th>Ø mündlich</th><th>Ø schriftlich</th><th>Ø gesamt</th><th>Bilanz</th>${KZAHL.slice(0,4).map(z=>`<th>${z[0]}</th>`).join("")}<th class="l">Versetzung</th></tr></thead><tbody>${G.map(g=>{const B=kBereich(g),q=kNoten(s,g,B).n,e=kEintraege(s,g,B),b=bilanz(e),m=mahnung(g.id,s.id),offen=mahnOffen(g.id).includes(s);
    return `<tr><td>${kName(G,g)}</td><td>${rotWert(q.m)}</td><td>${rotWert(q.s)}</td><td>${rotWert(q.e)}</td><td><b>${b.n?plusText(b.sum):"–"}</b></td>${KZAHL.slice(0,4).map(z=>`<td>${z[1](e)||""}</td>`).join("")}<td class="l">${m?"gemahnt":offen?'<b class="rot">Stand 5, nicht gemahnt</b>':""}</td></tr>`}).join("")}</tbody></table><br>`:""}
  ${G.length&&E.length?`<table class="plan"><thead><tr><th>Endnoten</th>${E.map(z=>`<th>${esc(FIXNAME[z]())}</th>`).join("")}</tr></thead><tbody>${G.map(g=>`<tr><td>${esc(g.fach)}</td>${E.map(z=>{const e=fixiert(z,g.id)?.z[s.id]?.e;return `<td><button class="lk nl" data-a="zuNote" data-g="${g.id}" data-z="${z}" data-sid="${s.id}" title="In Benoten öffnen"><b class="${mangel(e)?"rot":""}">${zeigNote(e)||"–"}</b></button></td>`}).join("")}</tr>`).join("")}${frueh.map(a=>`<tr><td>${esc(a.fach)} <span class="leise">${a.jahr}</span></td>${E.map(z=>`<td><b class="${mangel(a[z])?"rot":""}">${zeigNote(a[z])||"–"}</b></td>`).join("")}</tr>`).join("")}</tbody></table><br>`:""}
  ${N.length?`<table><thead><tr><th>Neueste Notizen</th><th class="l"></th><th>${kn("kt",N.length>3?"Alle "+N.length+" zeigen":"Öffnen",{w:"notiz"},"vs")}</th></tr></thead><tbody>${N.slice(0,3).map(n=>`<tr><td>${langDatum(n.d)}<br><span class="leise">${esc(n.zu)}</span></td><td class="l text" colspan="2">${katMarke(n.n)} ${esc(n.n.x)}</td></tr>`).join("")}</tbody></table>`:""}`;
}
/* ---------- Einträge ---------- */
const kStunden=g=>{const B=kBereich(g),h=heute();return termine(g.id).filter(t=>!t.aus&&t.d>=B.von&&t.d<=B.bis&&t.d<=h).reverse()};
const kStunden1=g=>kStunden(g).length>0;
/* Auswahl der Stunde im Fenster eines Eintrags */
function kStundenWahl(t){
  const s=schueler(ui.pop), G=kFaecher(s).filter(g=>!ui.kf||g.id===ui.kf), L=G.map(g=>[g,kStunden(g)]), da=L.some(([,T])=>T.some(q=>q.key===t.key));
  return `<div class="zeile"><select data-c="kStunde" aria-label="Stunde" style="width:100%">${da?"":opt(t.key,gName(t.g)+" · "+langDatum(t.d)+" · "+stdText(t),t.key)}${L.map(([g,T])=>`<optgroup label="${esc(gName(g.id))}">${T.map(q=>opt(q.key,fachKurz(g.fach)+" · "+langDatum(q.d)+" · "+stdText(q),t.key)).join("")}</optgroup>`).join("")}</select></div>`;
}
function kEin(s,G){
  const E=G.flatMap(g=>kEintraege(s,g,kBereich(g)).map(e=>({e,g}))).sort((a,b)=>a.e.d<b.e.d?1:a.e.d>b.e.d?-1:(b.e.t||0)-(a.e.t||0));
  const kopf=`<div class="kzl">${G.map(g=>{const e=E.filter(x=>x.g===g).map(x=>x.e),b=bilanz(e);return `<span><b>${kName(G,g)}</b> ${e.length===1?"1 Eintrag":e.length+" Einträge"}, Bilanz <b>${b.n?plusText(b.sum):"–"}</b></span>`}).join("")}</div>`;
  if(!E.length) return ui.kz?leer("kz"):"<p>Noch keine Einträge.</p>";
  return kopf+`<table><thead><tr><th>Datum</th>${G.length>1?'<th class="l">Fach</th>':""}<th class="l">Eintrag</th><th></th><th></th></tr></thead><tbody>${E.map(({e,g})=>{const key=e.g+"|"+e.d+"|"+e.t;return `<tr><td>${langDatum(e.d).slice(0,9)}${e.l?"":`<br><span class="leise">${e.t}. Stunde</span>`}</td>${G.length>1?`<td class="l">${kName(G,g)}</td>`:""}<td class="l">${eintragText(e)}</td><td>${eintragStand(e)}</td><td style="white-space:nowrap">${!e.l&&terminAus(key)?kn("kAuf","Ändern",{key},"vs")+" ":""}${eintragWeg(e,s.id)}</td></tr>`}).join("")}</tbody></table>`;
}
/* ---------- Noten ---------- */
function kNotenTab(s,G){
  if(!G.length) return "<p>Noch kein Fach.</p>";
  return G.map(g=>{
    const B=kBereich(g),q=kNoten(s,g,B),w=gewicht(g.id), gew=l=>gewL(l)===1?"":`<br><span class="leise">zählt ${GEWNAME[gewL(l)]?.replace("zählt ","")||"× "+gewL(l)}</span>`;
    const reiheZ=x=>{const sp=spanne(x.r);return `<tr><td><button class="lk" data-a="zumThema" data-g="${g.id}" data-id="${x.r.id}" title="In Benoten öffnen">${esc(x.r.titel)}</button><br><span class="leise">${kurzDatum(sp.von)}–${kurzDatum(sp.bis)} · ${x.n} Std.</span></td><td>${notenFeld("r",x.r.id,s.id,"m")}</td></tr>`};
    const lstZ=l=>`<tr><td><button class="lk" data-a="lstAuf" data-id="${l.id}" title="In Schriftliches öffnen">${esc(l.titel)}</button><br><span class="leise">${lstDatum(l)}${l.gr?.[s.id]&&grNote(l,l.gr[s.id])?" · Gruppennote "+zeigNote(grNote(l,l.gr[s.id])):""}</span>${gew(l)}</td><td>${einzelNote(l,s)}</td></tr>`;
    const block=(name,Z,t)=>`<table><thead><tr><th>${name}</th><th>Note</th></tr></thead><tbody>${Z||'<tr><td class="leise" colspan="2">Im Zeitraum nichts</td></tr>'}<tr class="ksum"><td>Durchschnitt</td><td data-live="k${t}${g.id}">${rotWert(q.n[t])}</td></tr></tbody></table>`;
    /* Endnoten, deren Abschnitt im gewählten Zeitraum liegt */
    const Z=FIXBAR.map(z=>S.zeitraeume.find(x=>x.id===z)).filter(z=>z&&z.von>=B.von&&(z.bis<=B.bis||z.id===ui.kz||!ui.kz));
    const end=Z.length?`<table class="ken"><thead><tr><th>Endnoten</th><th>Ø</th><th>Mündlich</th><th>Ø</th><th>Schriftlich</th><th>Ø gesamt</th><th>Note</th><th></th></tr></thead><tbody>${Z.map(z=>{
      const f=fixiert(z.id,g.id),b={id:z.id,von:z.von,bis:endeFuer(g.id,z.bis)},x=f?.z[s.id]; if(f) return `<tr><td>${esc(f.name)}</td><td></td><td>${zeigNote(x?.m)||"–"}</td><td></td><td>${zeigNote(x?.s)||"–"}</td><td></td><td>${rotNote(x?.e)}</td><td class="l"><span class="leise">freigegeben ${kurzDatum(f.d)}</span> ${kn("zuNote","Ändern",{g:g.id,z:z.id,sid:s.id},"vs")}</td></tr>`;
      const n=kNoten(s,g,b).n, v=(x,t)=>`<td data-live="k${z.id+t+g.id}">${x==null?"–":kn("nimm",dez(x),{note:["z",z.id+"@"+g.id,s.id,t].join("|"),w:noteAus(x)},"vs")}</td>`, feld=t=>`<td>${notenFeld("z",z.id+"@"+g.id,s.id,t)}</td>`;
      return `<tr><td>${esc(FIXNAME[z.id]())}</td>${v(n.m,"m")}${feld("m")}${v(n.s,"s")}${feld("s")}${v(n.e,"e")}${feld("e")}<td></td></tr>`}).join("")}</tbody></table>`:"";
    return `<div class="karte kno"><h2>${kName(G,g)}</h2><div class="kn2">${block("Mündlich "+w.gm+" %",q.Th.map(reiheZ).join("")+q.LM.map(lstZ).join(""),"m")}${block("Schriftlich "+w.gs+" %",q.LS.map(lstZ).join(""),"s")}</div>${end}</div>`}).join("");
}
/* ---------- Mahnung ---------- */
const kMahn=(s,G)=>`<table><thead><tr><th>Fach</th><th>1. Halbjahr</th><th>Stand 2. Halbjahr</th><th class="l">Mahnung</th><th></th></tr></thead><tbody>${G.map(g=>`<tr><td>${kName(G,g)}</td>${mahnZellen(g.id,s)}</tr>`).join("")}</tbody></table>
  <p class="leise">${S.eck.mn?"Mahnungen eintragen bis "+langDatum(S.eck.mn)+". ":""}Wer im 1. Halbjahr eine 5 oder 6 auf dem Zeugnis hatte, ist automatisch gemahnt.</p>`;
/* ---------- Notizen ---------- */
function kNotiz(s,N){const Z=N.filter(n=>!ui.nf||(ui.nf[0]==="k"?katVon(n.n)===ui.nf[1]:n.n.a===ui.nf)); return `${Z.length?`<table><thead><tr><th>Datum</th><th class="l">Zu</th><th class="l">Kategorie</th><th class="l">Notiz</th><th></th></tr></thead><tbody>${Z.map(n=>`<tr><td>${langDatum(n.d)}</td><td class="l">${zielVon(n)?`<button class="lk" data-a="zuAnlass" data-i="${n.n.i}" title="Öffnen">${esc(n.zu)}</button>`:esc(n.zu)}${n.fach?`<br><span class="leise">${esc(n.fach)}${n.alt?" · "+n.jahr:""}</span>`:n.alt?`<br><span class="leise">${n.jahr}</span>`:""}</td><td class="l">${katMarke(n.n)}</td><td class="l text">${esc(n.n.x)}</td><td style="white-space:nowrap">${n.alt?"":kn("notizI","Ändern",{i:n.n.i},"vs")+" "+kn("nzWeg","Löschen",{i:n.n.i},"vs")}</td></tr>`).join("")}</tbody></table>`:N.length?leer("nf"):"<p>Noch keine Notizen.</p>"}`}
/* ---------- Blatt für das Beratungsgespräch: Notizen nur aus gewählten Kategorien (ui.kbn), Vorgabe keine ---------- */
function kBogen(s,k,G){
  const B0=G[0]?kBereich(G[0]):null, D=G.map(g=>{const B=kBereich(g);return {g,B,q:kNoten(s,g,B),e:kEintraege(s,g,B)}}), paar=(t,n)=>`<tr><td>${esc(t)}</td><td>${zeigNote(n)||"–"}</td></tr>`;
  const endN=g=>FIXBAR.map(z=>fixiert(z,g.id)).filter(f=>f?.z[s.id]);
  const wahl=ui.kbn||"", NB=notizenVon(s.id).filter(n=>!n.alt&&n.n.a!=="f"&&katVon(n.n)&&(!B0||n.d>=B0.von&&n.d<=B0.bis)&&(!n.n.g||G.some(g=>g.id===n.n.g))), N=NB.filter(n=>wahl.includes(katVon(n.n))).reverse();
  return `<div class="zeile kbw"><b>Notizen auf das Blatt</b>${NKAT.map(([k,n])=>(z=>kn("kbNotiz",(wahl.includes(k)?"✓ ":"")+n+` (${z})`,{k},"",wahl.includes(k)))(NB.filter(x=>katVon(x.n)===k).length)).join("")}</div><div id="bogen"><header><h1>${esc(s.vor+" "+s.nach)}</h1><p>Klasse ${esc(herkunft(s)||k.name)} · Schuljahr ${T.aktiv}${B0?` · ${esc(B0.name)}`:""} · Stand ${datumText(heute())}</p></header>
  ${D.length?`<table class="bz"><thead><tr><th>Fach</th><th>Ø mündlich</th><th>Ø schriftlich</th><th>Ø gesamt</th><th>Endnoten</th><th>Versetzung</th></tr></thead><tbody>${D.map(({g,q})=>{const m=mahnung(g.id,s.id),E=endN(g);return `<tr><td><b>${kName(G,g)}</b></td><td>${dez(q.n.m)||"–"}</td><td>${dez(q.n.s)||"–"}</td><td><b>${dez(q.n.e)||"–"}</b></td><td>${E.map(f=>esc(f.name)+": <b>"+(zeigNote(f.z[s.id].e)||"–")+"</b>").join("<br>")||"–"}</td><td>${m?esc(mahnText(m)):"–"}</td></tr>`}).join("")}</tbody></table>
  <table class="bz"><thead><tr><th>Einträge</th><th>Mitarbeit +</th><th>Mitarbeit −</th>${KZAHL.map(z=>`<th>${z[0]}</th>`).join("")}</tr></thead><tbody>${D.map(({g,e})=>{const M=e.filter(x=>x.a==="m"||x.a==="s");return `<tr><td><b>${kName(G,g)}</b></td><td>${M.filter(x=>x.w>0).reduce((a,x)=>a+x.w,0)}</td><td>${-M.filter(x=>x.w<0).reduce((a,x)=>a+x.w,0)}</td>${KZAHL.map(z=>`<td>${z[1](e)}</td>`).join("")}</tr>`}).join("")}</tbody></table>
  ${D.map(({g,q,e})=>`<section><h2>${kName(G,g)}</h2><div class="b2"><table><thead><tr><th>Mündlich ${gewicht(g.id).gm} %</th><th>Note</th></tr></thead><tbody>${q.Th.map(x=>paar(x.r.titel,note("r",x.r.id,s.id,"m"))).join("")}${q.LM.map(l=>paar(l.titel,l.noten[s.id])).join("")||(q.Th.length?"":'<tr><td colspan="2">–</td></tr>')}</tbody></table><table><thead><tr><th>Schriftlich ${gewicht(g.id).gs} %</th><th>Note</th></tr></thead><tbody>${q.LS.map(l=>paar(l.titel+", "+lstDatum(l),l.noten[s.id])).join("")||'<tr><td colspan="2">–</td></tr>'}</tbody></table></div>
  ${ui.kbl&&e.length?`<table class="be"><thead><tr><th>Datum</th><th>Eintrag</th><th>Datum</th><th>Eintrag</th></tr></thead><tbody>${(Z=>{const h=Math.ceil(Z.length/2);return Z.slice(0,h).map((x,i)=>"<tr>"+[x,Z[i+h]].map(y=>y?`<td>${kurzDatum(y.d)}</td><td>${esc(ARTEN[y.a].name)}${y.a==="m"||y.a==="s"?" "+plusText(y.w):y.a==="ab"?y.ok?", entschuldigt":", unentschuldigt":y.l?": "+esc(y.titel):""}</td>`:"<td></td><td></td>").join("")+"</tr>").join("")})([...e].sort((a,b)=>a.d<b.d?-1:1))}</tbody></table>`:""}</section>`).join("")}`:"<p>Noch kein Fach.</p>"}${N.length?`<section><h2>Notizen</h2><table class="bn"><thead><tr><th>Datum</th><th>Kategorie</th><th>Notiz</th></tr></thead><tbody>${N.map(n=>`<tr><td>${kurzDatum(n.d)}</td><td>${katName(katVon(n.n))}${n.fach?"<br>"+esc(n.fach):""}</td><td>${esc(n.n.x)}</td></tr>`).join("")}</tbody></table></section>`:""}</div>`;
}
