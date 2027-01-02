/* Reihen: eine Zeile je Reihe, Balken mit Griffen zum Verschieben, Kürzen und Verlängern.
   Gespeichert sind nur Reihenfolge, Stunden (std) und ein fester Beginn (ab). Alle Daten folgen daraus über verteile() in kern.js.
   T = Liste der stattfindenden Stunden der Gruppe, Stellen darin sind Zahlen (i0 = erste, i1 = letzte Stunde einer Reihe). */
const rStunden=planStd, rSumme=L=>L.reduce((a,t)=>a+t.len,0), rVon=g=>S.reihen.filter(r=>r.g===g);
function rLage(T,R){
  const o={}, nr=new Map(T.map((t,i)=>[t,i]));
  verteile(T,R,(t,r)=>{const q=o[r.id]??={von:t.d,std:0,i0:nr.get(t)};q.bis=t.d;q.i1=nr.get(t);q.std+=t.len});
  return o;
}
/* Stelle der ersten freien Stunde nach diesen Reihen; gleich T.length, wenn nichts mehr frei ist */
function rDanach(T,davor){
  const L=rLage(T,davor); for(const r of [...davor].reverse()) if(L[r.id]) return L[r.id].std<r.std?T.length:L[r.id].i1+1;
  return davor.length?T.length:0;
}
/* wer danach kommt und einen festen Beginn vor diesem Tag hat, muss mitrücken, sonst verschwindet die Reihe davor */
const rLoesen=(R,d)=>R.map(r=>r.ab&&r.ab<=d?{...r,ab:""}:r);
/* ganze Reihe verschieben: über die Mitte einer anderen hinweg tauscht sie den Platz, davor entsteht eine Lücke */
function rSchieb(T,R,id,ziel){
  const r=R.find(x=>x.id===id), A=R.filter(x=>x!==r), L=rLage(T,A); let k=A.filter(a=>L[a.id]&&(L[a.id].i0+L[a.id].i1)/2<ziel).length;
  /* hinter einem vollen Jahr ist kein Platz */
  while(k&&rDanach(T,A.slice(0,k))>=T.length) k--;
  const vor=A.slice(0,k), f=rDanach(T,vor), rastet=k!==R.indexOf(r)&&ziel-f<=3; /* nach einem Tausch keine kleine Restlücke */
  const luecke=!rastet&&ziel>f&&T[ziel].d>T[f].d, d=T[Math.min(luecke?ziel:f,T.length-1)].d;
  return [...vor,{...r,ab:luecke?T[ziel].d:""},...rLoesen(A.slice(k),d)];
}
/* rechter Griff: Länge. Ein fester Beginn danach bleibt stehen. */
function rEnde(T,R,id,ziel){
  const q=rLage(T,R)[id], i=R.findIndex(r=>r.id===id), fest=R.slice(i+1).find(r=>r.ab)?.ab, n=fest?T.findIndex(t=>t.d>=fest)-1:-2;
  const z=Math.max(q.i0,Math.min(ziel,n>-2&&n>=q.i0?n:T.length-1));
  return R.map(r=>r.id===id?{...r,std:rSumme(T.slice(q.i0,z+1))}:r);
}
/* linker Griff: Beginn, das Ende bleibt. Nach links kürzt er die Reihe davor. */
function rAnfang(T,R,id,ziel){
  const L=rLage(T,R), q=L[id], i=R.findIndex(r=>r.id===id), vor=R.slice(0,i), f=rDanach(T,vor), v=vor.at(-1); let z=Math.min(ziel,q.i1), kurz=null, ab="";
  /* die Reihe davor ist selbst verdrängt: nur nach rechts */
  if(v&&!L[v.id]){z=Math.max(z,q.i0);ab=T[z].d}
  else if(z<f){z=v?Math.max(z,L[v.id].i0+1):0;if(v)kurz=rSumme(T.slice(L[v.id].i0,z))}
  else if(T[z].d>T[f].d) ab=T[z].d; else z=f;
  return R.map(r=>r.id===id?{...r,ab,std:rSumme(T.slice(z,q.i1+1))}:kurz&&r===v?{...r,std:kurz}:r);
}
/* Vorschlag für eine neue Reihe: nach der vorherigen, nie in der Vergangenheit, so lang wie sonst üblich */
function rNeu(g){
  const T=rStunden(g), R=rVon(g), L=rLage(T,R), n=ui.rneu, h=heute(), tag=n.ab||(h>S.jahr.von?h:S.jahr.von);
  const k=n.ab?R.filter(r=>L[r.id]&&L[r.id].von<=n.ab).length:R.length, vor=R.slice(0,k), v=vor.at(-1), f=rDanach(T,vor);
  const i=T.findIndex(t=>t.d>=tag), start=Math.max(f,i<0?T.length:i), frei=rSumme(T.slice(start));
  const ueblich=R.map(r=>r.std).sort((a,b)=>a-b)[R.length>>1]||20, std=n.std||Math.min(ueblich,frei)||ueblich, t=T[start];
  const r={id:"neu",g,titel:n.titel,std,ab:t&&start>f&&t.d>T[f].d?t.d:""}, neu=[...vor,r,...(t?rLoesen(R.slice(k),t.d):R.slice(k))];
  return {T,R:neu,r,v,ende:v&&L[v.id]?.bis,start:t,i:start,ueblich,laeuft:!!(n.ab&&v&&L[v.id]&&n.ab<=L[v.id].bis)};
}
/* sinnvolle Enden ab einer Stelle: die nächsten beiden Termine und das Schuljahresende */
function rBis(g,T,i){
  if(!T[i]) return [];
  const e=S.eck, F=[[plus(e.b1||"0001-01-01",-1),"Beratungstag "+kurzDatum(e.b1)],[e.ne,"Noteneingabe "+kurzDatum(e.ne||"")],[e.b2&&plus(e.b2,-1),"Beratungstag "+kurzDatum(e.b2)],[fristen("z4",g)[0],"Noteneingabe "+kurzDatum(fristen("z4",g)[0]||"")]].filter(x=>x[0]&&x[0]>T[i].d).slice(0,2);
  return [...F,[endeFuer(g),"Schuljahresende"]].map(([d,n])=>({n,std:rSumme(T.slice(i).filter(t=>t.d<=d))})).filter(x=>x.std>0);
}

/* ---------- Verknüpfte Klassen ----------
   S.rv = [[Gruppe, Gruppe, …], …]: diese Gruppen haben immer dieselben Reihen. Jede Gruppe behält eigene Einträge mit eigener id,
   damit Noten getrennt bleiben; r.v sagt, welche Reihen zusammengehören. aendern() gleicht nach jeder Änderung an. */
const rvMit=g=>(S.rv?.find(L=>L.includes(g))||[]).filter(x=>x!==g);
const rvNamen=L=>L.map(gName).join(", ").replace(/, ([^,]*)$/," und $1"), rvAuch=g=>{const L=rvMit(g);return L.length?" Gilt auch für "+rvNamen(L)+".":""};
const rvBildVon=g=>JSON.stringify(rVon(g).map(r=>[r.v,r.titel,r.std,r.ab||""]));
function rvBild(){return S?.rv?Object.fromEntries(S.rv.flat().map(g=>[g,rvBildVon(g)])):{}}
function rvAbgleich(vor){
  if(!S.rv) return;
  /* gelöschte Gruppen zuerst heraus, sonst würde ihr leerer Plan auf die anderen übertragen */
  S.rv=S.rv.map(L=>L.filter(gruppe)).filter(L=>L.length>1); if(!S.rv.length){delete S.rv;return}
  for(const L of S.rv){const X=L.filter(g=>g in vor&&vor[g]!==rvBildVon(g));if(X.length)rvAngleichen(X.includes(ui.g)?ui.g:X[0],L)}
}
function rvAngleichen(q,L){
  const R=rVon(q); for(const r of R) r.v??="v"+S.nr++; const V=new Set(R.map(r=>r.v));
  for(const h of L){
    if(h===q) continue; const alt=rVon(h), weg=new Set(), nimm=f=>{const x=alt.find(x=>!weg.has(x)&&f(x));if(x)weg.add(x);return x};
    const N=R.map(r=>({r,p:nimm(x=>x.v===r.v)})); for(const n of N) n.p??=nimm(x=>!V.has(x.v)&&rGleich(x.titel)===rGleich(n.r.titel));
    const neu=N.map(({r,p})=>({...(p||{id:"r"+S.nr++,g:h}),v:r.v,titel:r.titel,std:r.std,ab:r.ab||""}));
    S.reihen=S.reihen.filter(r=>r.g!==h).concat(neu);
  }
}
/* Parallelklassen: gleiches Fach, gleicher Jahrgang */
const rvParallel=g=>{const a=gruppe(g),st=x=>parseInt(klasse(x.kl).name);return S.gruppen.filter(x=>x.id!==g&&x.fach===a.fach&&st(x)===st(a)).map(x=>x.id)};
function rvPlan(){const g=ui.g, an=ui.rkop.an||(rvMit(g).length?rvMit(g):rvParallel(g)); return {an,q:rVon(g).length?g:an.find(x=>rVon(x).length)||g}}
function rvKarte(){
  const g=ui.g, {an,q}=rvPlan(), da=rvMit(g), T1=new Set(rVon(q).map(r=>rGleich(r.titel))), V=new Set(rVon(q).map(r=>r.v).filter(Boolean)), mitNote=r=>Object.keys(S.noten).some(k=>k.startsWith("r|"+r.id+"|"));
  const fort=[g,...an].filter(x=>x!==q).map(x=>[x,rVon(x).filter(r=>!T1.has(rGleich(r.titel))&&!V.has(r.v))]).filter(x=>x[1].length);
  return `<div class="karte rk" id="rkop"><h2>Klassen verknüpfen mit ${esc(gName(g))}</h2><p>Verknüpfte Klassen haben dieselben Reihen. Verschiebst, kürzt oder löschst du eine Reihe in einer Klasse, ändert sie sich in allen. Noten und Einträge bleiben getrennt.</p>
  <div class="zeile">${rvParallel(g).concat(da.filter(x=>!rvParallel(g).includes(x))).map(x=>kn("rvWahl",(an.includes(x)?"✓ ":"")+esc(gName(x)),{id:x},"",an.includes(x))).join("")}</div>
  ${an.length?`<p>Für alle gilt der Plan von <b>${esc(gName(q))}</b> mit ${rVon(q).length===1?"1 Reihe":rVon(q).length+" Reihen"}.</p>`:""}${fort.map(([x,R])=>`<p class="rot">In ${esc(gName(x))} ${R.length===1?"fällt":"fallen"} weg: ${R.map(r=>esc(r.titel)+(mitNote(r)?" (mit Noten)":"")).join(", ")}</p>`).join("")}
  <div class="zeile" style="margin:0"><span class="lueck"></span>${kn("rkWeg","Abbrechen")}${an.length?kn("rvOk","Verknüpfen",{},"haupt"):da.length?kn("rvOk","Verknüpfung lösen",{},"haupt"):""}</div></div>`;
}

/* ---------- Reihen übernehmen: aus einer anderen Klasse oder einem früheren Schuljahr ----------
   ui.rkop = {q:"Schuljahr|Gruppe", an:[ids]}, an = null heißt: alle, die es hier noch nicht gibt */
const rJahr=j=>j===T.aktiv?S:T.jahre[j], rGleich=t=>t.trim().toLowerCase();
function rQuellen(ziel){
  const z=gruppe(ziel), stufe=x=>parseInt(x)||0, zs=stufe(klasse(z.kl).name), L=[];
  for(const j of Object.keys(T.jahre).filter(j=>j<=T.aktiv).sort().reverse()){
    const s=rJahr(j);
    for(const g of s.gruppen){
      const R=s.reihen.filter(r=>r.g===g.id), k=s.klassen.find(k=>k.id===g.kl); if(!R.length||!k||(j===T.aktiv&&g.id===ziel)) continue;
      L.push({q:j+"|"+g.id,jahr:j,name:k.name+" "+fachKurz(g.fach),R,passt:(g.fach===z.fach?2:0)+(stufe(k.name)===zs?1:0)});
    }
  }
  return L;
}
/* die übernommenen Reihen kommen hinter die vorhandenen und nie in die Vergangenheit. In eine leere Klasse desselben Schuljahrs kommt der Plan genau so, auch mit festem Beginn. */
function rKopie(ziel){
  const Q=rQuellen(ziel), da=new Set(rVon(ziel).map(r=>rGleich(r.titel))), frisch=x=>x.R.some(r=>!da.has(rGleich(r.titel)));
  const x=Q.find(x=>x.q===ui.rkop.q)||Q.reduce((a,b)=>!a||(b.passt+(frisch(b)?4:0))>(a.passt+(frisch(a)?4:0))?b:a,null); if(!x) return null;
  const T0=rStunden(ziel), R=rVon(ziel), an=ui.rkop.an||x.R.filter(r=>!da.has(rGleich(r.titel))).map(r=>r.id), genau=!R.length&&x.jahr===T.aktiv;
  const N=x.R.filter(r=>an.includes(r.id)).map((r,i)=>({id:"kop"+i,g:ziel,titel:r.titel,std:r.std,ab:genau?r.ab||"":""}));
  if(N.length&&R.length){const f=rDanach(T0,R), h=heute(), i=T0.findIndex(t=>t.d>=h); if(i>f&&T0[f]&&T0[i].d>T0[f].d) N[0].ab=T0[i].d}
  return {Q,x,da,an,N,T:T0,R:[...R,...N]};
}
function rKopKarte(v){
  const L=rLage(v.T,v.R), da=v.N.filter(r=>L[r.id]), voll=v.N.filter(r=>!L[r.id]||L[r.id].std<r.std), jahre=[...new Set(v.Q.map(x=>x.jahr))], summe=v.N.reduce((a,r)=>a+r.std,0);
  return `<div class="karte rk" id="rkop"><h2>Reihen übernehmen für ${esc(gName(ui.g))}</h2>
  <div class="zeile"><label>Aus <select data-c="rkop" aria-label="Woher">${jahre.map(j=>`<optgroup label="${j===T.aktiv?"Dieses Schuljahr":"Schuljahr "+esc(j)}">${v.Q.filter(x=>x.jahr===j).map(x=>opt(x.q,x.name+(j===T.aktiv?"":" · "+j),v.x.q)).join("")}</optgroup>`).join("")}</select></label>${kn("rkAlle",v.an.length===v.x.R.length?"Keine":"Alle")}${Object.keys(T.jahre).some(j=>j<T.aktiv)?"":'<span class="leise">Frühere Schuljahre stehen hier, sobald es in Ted welche gibt.</span>'}</div>
  <div class="zeile">${v.x.R.map(r=>{const an=v.an.includes(r.id);return kn("rkReihe",`${an?"✓ ":""}${esc(r.titel)} · ${r.std} Std.${v.da.has(rGleich(r.titel))?" · schon da":""}`,{id:r.id},"",an)}).join("")}</div>
  <p>${!v.N.length?"Tippe an, was du übernehmen möchtest.":!v.T.length?"Der Stundenplan fehlt noch. Die Reihen erscheinen im Kalender, sobald du ihn einträgst.":`${v.N.length===1?"1 Reihe":v.N.length+" Reihen"}, ${summe} Stunden${da.length?": "+langDatum(L[da[0].id].von)+" bis "+langDatum(L[da.at(-1).id].bis):""}.${voll.length?` <span class="rot">Nicht genug Platz im Schuljahr für: ${voll.map(r=>esc(r.titel)).join(", ")}.</span>`:""}`}</p>
  <div class="zeile" style="margin:0"><span class="leise">Noten und Einträge werden nicht übernommen.</span><span class="lueck"></span>${kn("rkWeg","Abbrechen")}${v.N.length?kn("rkOk",v.N.length===1?"Übernehmen":v.N.length+" Reihen übernehmen",{},"haupt"):""}</div></div>`;
}

const rPos=d=>Math.max(0,Math.min(100,abstand(S.jahr.von,d)/(abstand(S.jahr.von,S.jahr.bis)+1)*100)), rOrt=q=>`left:${rPos(q.von)}%;width:${rPos(plus(q.bis,1))-rPos(q.von)}%`;
function rPlan(){
  const g=ui.g, T=rStunden(g), nv=ui.rneu?rNeu(g):null, vk=!nv&&!!ui.rkop?.art, kv=!nv&&ui.rkop&&!vk?rKopie(g):null, mit=rvMit(g), R=nv?nv.R:kv?kv.R:rVon(g), L=rLage(T,R), h=heute(), J=S.jahr, farbe=fachKlasse(gruppe(g).fach);
  if(ui.rw&&!R.some(r=>r.id===ui.rw)) ui.rw=null;
  let mon="",d=J.von.slice(0,7); while(d<=J.bis.slice(0,7)){mon+=`<span style="left:${rPos(d+"-01")}%">${MONATE[+d.slice(5)-1]}</span>`;d=plus(d+"-28",7).slice(0,7)}
  const hinten=FERIEN.concat(S.frei.map(f=>[f.name,f.von,f.bis||f.von])).filter(f=>f[2]>=J.von&&f[1]<=J.bis).map(f=>`<i class="fe" title="${esc(f[0])}" style="${rOrt({von:f[1]<J.von?J.von:f[1],bis:f[2]>J.bis?J.bis:f[2]})}"></i>`).join("")+[S.eck.b1,S.eck.hz,S.eck.b2].filter(Boolean).map(d=>`<i class="he ek" style="left:${rPos(d)}%"></i>`).join("")+(h>=J.von&&h<=J.bis?`<i class="he" style="left:${rPos(h)}%"></i>`:"");
  const zeile=r=>{const q=L[r.id], neu=r.id==="neu", kop=r.id.startsWith("kop"), an=neu||ui.rw===r.id;
    const klein=!T.length?"<small>noch kein Stundenplan</small>":!q?'<small class="rot">passt nicht ins Schuljahr</small>':q.std<r.std?`<small class="rot">nur ${q.std} von ${r.std} Std.</small>`:neu||kop?"<small>Vorschlag</small>":r.ab?`<small>fest ab ${kurzDatum(r.ab)}</small>`:"";
    return `<div class="zr${an?" an":""}"><button class="zn" ${neu||kop?"disabled":`data-a="rWahl" data-id="${r.id}" aria-expanded="${an}"`}><span>${esc(r.titel)||"Neue Reihe"}</span>${klein}</button><div class="spur">${q?`<div class="ba ${farbe}${neu||kop?" ne":""}" ${neu||kop?"":'data-a="rWahl"'} data-id="${r.id}" style="${rOrt(q)}" title="${esc(r.titel)}: ${langDatum(q.von)} bis ${langDatum(q.bis)}"><span>${q.std} Std.</span>${an?'<i class="gr l"></i><i class="gr r"></i>':""}</div>`:""}${neu||kop?"":rLst(r,q).map(l=>`<button class="ka" data-a="lstAuf" data-id="${l.id}" style="left:${rPos(l.d)}%" title="${esc(l.titel)}: ${langDatum(l.d)}${l.std?", "+lstStd(l):""}">${l.art[0]}</button>`).join("")}${hinten}</div></div>`};
  return `<div class="zb"><div class="zm">${mon}</div>${R.map(zeile).join("")}${nv||kv?"":`<div class="zr"><span class="zn">${kn("rNeu","+ Neue Reihe")}</span><div class="spur">${hinten}</div></div>`}</div>
  ${mit.length&&!vk?`<div class="rvz"><span><b>Verknüpft mit ${esc(rvNamen(mit))}.</b> Jede Änderung gilt in ${mit.length===1?"beiden":"allen "+(mit.length+1)} Klassen.</span>${kn("rvAuf","Ändern")}</div>`:""}${nv||kv||vk||ui.rw?"":`<div class="zeile" style="margin:10px 0 0">${rQuellen(g).length?kn("rKop","Reihen übernehmen")+'<span class="leise">aus anderer Klasse oder früherem Schuljahr</span>':""}${!mit.length&&rvParallel(g).length?kn("rvAuf","Klassen verknüpfen")+`<span class="leise">mit ${esc(rvNamen(rvParallel(g)))}</span>`:""}</div>`}${nv?rNeuKarte(nv):vk?rvKarte():kv?rKopKarte(kv):ui.rw?rKarte(reihe(ui.rw),T,R,L)+reihenStunden(reihe(ui.rw)):R.length?'<p class="leise">Balken ziehen verschiebt die Reihe. Antippen zeigt die Griffe für Beginn und Länge. Die folgenden Reihen rücken mit, ein fester Beginn bleibt stehen.</p>':""}`;
}
const rLaengen=(B,std,neu)=>B.length?`<div class="zeile"><span class="lab">Länge</span>${B.map(x=>kn("rLang",`bis ${esc(x.n)} (${x.std} Std.)`,{n:x.std},"",x.std===std)).join("")}</div>`:"";
/* Arbeiten und Tests einer Reihe: fest zugeordnet (l.r) oder mit Datum in der Reihe */
const rLst=(r,q)=>S.lst.filter(l=>l.g===r.g&&!mitGruppen(l)&&(reihe(l.r)?l.r===r.id:q&&l.d>=q.von&&l.d<=q.bis)).sort((a,b)=>a.d<b.d?-1:1);
function rArbeiten(r,q){
  const L=rLst(r,q);
  return `${L.map(l=>`<div class="zeile ral"><button data-a="lstAuf" data-id="${l.id}" title="In Schriftliches öffnen">${esc(l.titel)}</button><input type="date" readonly data-c="lstFeld" data-f="d" data-id="${l.id}" value="${l.d}" aria-label="Datum">${stdFelder(l,l.id)}</div>${planHinweis(l)}`).join("")}${q?`<div class="zeile"><span class="lab">Planen</span>${kn("rArbeit","+ Arbeit",{id:r.id,art:"Arbeit"})}${kn("rArbeit","+ Test",{id:r.id,art:"Test"})}</div>`:""}`;
}
function rKarte(r,T,R,L){
  const q=L[r.id];
  return `<div class="karte rk"><div class="zeile"><input data-c="reihe" data-f="titel" data-id="${r.id}" data-k="rt${r.id}" value="${esc(r.titel)}" aria-label="Thema" style="flex:1;min-width:200px;font-weight:600"><label>Stunden <input type="number" min="1" max="200" data-c="reihe" data-f="std" data-id="${r.id}" value="${r.std}" aria-label="Stunden" style="width:76px"></label><label>Beginn <input type="date" readonly data-leer data-c="reihe" data-f="ab" data-id="${r.id}" value="${r.ab||q?.von||""}" aria-label="Beginn"></label>${q?`<span>bis ${langDatum(q.bis)}</span>`:""}</div>
  ${q?rLaengen(rBis(r.g,T,q.i0),r.std):""}
  ${rArbeiten(r,q)}
  <div class="zeile" style="margin:0">${r.ab?kn("rLos","Direkt an die vorherige anschließen",{id:r.id}):""}${kn("zumThema","Einträge und Noten",{g:r.g,id:r.id})}${S.gruppen.length>1?`<select data-c="rNach" data-id="${r.id}" aria-label="In andere Klasse kopieren">${opt("","Kopieren nach …","")}${[...S.gruppen].filter(x=>x.id!==r.g&&!rvMit(r.g).includes(x.id)).sort((a,b)=>(b.fach===gruppe(r.g).fach)-(a.fach===gruppe(r.g).fach)).map(x=>opt(x.id,gName(x.id),"")).join("")}</select>`:""}<span class="lueck"></span>${kn("reiheWeg",rvMit(r.g).length?"In allen Klassen löschen":"Löschen",{id:r.id})}${kn("rWahl","Fertig",{id:r.id},"haupt")}</div></div>`;
}
function rNeuKarte(v){
  const q=rLage(v.T,v.R).neu;
  return `<div class="karte rk"><h2>Neue Reihe</h2><p>${v.v?`Davor: <b>${esc(v.v.titel)}</b>${v.ende?", endet "+langDatum(v.ende):""}`:"Erste Reihe im Schuljahr"}${v.laeuft?`. <span class="rot">An dem Tag läuft sie noch, die neue Reihe beginnt direkt danach.</span>`:""}</p>
  ${v.start?`<div class="zeile"><input data-c="rneu" data-f="titel" data-k="rneu" value="${esc(ui.rneu.titel)}" placeholder="Thema" aria-label="Thema" style="flex:1;min-width:200px"><label>Stunden <input type="number" min="1" max="200" data-c="rneu" data-f="std" value="${v.r.std}" aria-label="Stunden" style="width:76px"></label><label>Beginn <input type="date" readonly data-c="rneu" data-f="ab" value="${v.start.d}" aria-label="Beginn"></label>${q?`<span>bis ${langDatum(q.bis)}</span>`:""}</div>
  ${rLaengen([...(rSumme(v.T.slice(v.i))>v.ueblich?[{n:"wie sonst",std:v.ueblich}]:[]),...rBis(ui.g,v.T,v.i)],v.r.std).replace("bis wie sonst","wie sonst")}`:'<p class="rot">In diesem Schuljahr ist keine Stunde mehr frei. Kürze zuerst eine andere Reihe.</p>'}
  <div class="zeile" style="margin:0"><span class="lueck"></span>${kn("rNeuWeg","Abbrechen")}${v.start?kn("rAnlegen","Anlegen",{},"haupt"):""}</div></div>`;
}

const rSetzen=(g,R,text)=>aendern(()=>{S.reihen=S.reihen.filter(r=>r.g!==g).concat(R)},text);
const rText=(g,id)=>{const r=reihe(id),q=rLage(rStunden(g),rVon(g))[id];return r.titel+(q?": "+kurzDatum(q.von)+" bis "+kurzDatum(q.bis)+", "+r.std+" Stunden.":rStunden(g).length?" passt nicht mehr ins Schuljahr.":".")+rvAuch(g)};
Object.assign(A,{
  rWahl:d=>{ui.rneu=ui.rkop=null;ui.rw=ui.rw===d.id?null:d.id;zeichne()},
  rKop:()=>{ui.rw=ui.rneu=null;ui.rkop={q:"",an:null};zeichne();$("#rkop")?.scrollIntoView({block:"nearest"})},
  rvAuf:()=>{ui.rw=ui.rneu=null;ui.rkop={art:"v",an:null};zeichne();$("#rkop")?.scrollIntoView({block:"nearest"})},
  rvWahl:d=>{const {an}=rvPlan();ui.rkop.an=an.includes(d.id)?an.filter(x=>x!==d.id):[...an,d.id];zeichne()},
  rvOk:()=>{const g=ui.g,{an,q}=rvPlan(),L=[g,...an];aendern(()=>{S.rv=(S.rv||[]).map(x=>x.filter(y=>!L.includes(y))).filter(x=>x.length>1);if(an.length){S.rv.push(L);rvAngleichen(q,L)}if(!S.rv.length)delete S.rv},an.length?rvNamen(L)+" sind verknüpft.":"Verknüpfung gelöst. Die Reihen bleiben, wie sie sind.");ui.rkop=null;zeichne()},
  rkWeg:()=>{ui.rkop=null;zeichne()},
  rkReihe:d=>{const v=rKopie(ui.g);ui.rkop={q:v.x.q,an:v.an.includes(d.id)?v.an.filter(i=>i!==d.id):[...v.an,d.id]};zeichne()},
  rkAlle:()=>{const v=rKopie(ui.g);ui.rkop={q:v.x.q,an:v.an.length===v.x.R.length?[]:v.x.R.map(r=>r.id)};zeichne()},
  rkOk:()=>{const v=rKopie(ui.g),n=v.N.length;aendern(()=>{for(const r of v.N)S.reihen.push({...r,id:"r"+S.nr++})},(n===1?"„"+v.N[0].titel+"“":n+" Reihen")+" aus "+v.x.name+(v.x.jahr===T.aktiv?"":" ("+v.x.jahr+")")+" übernommen."+rvAuch(ui.g));ui.rkop=null;zeichne()},
  rNeu:()=>{ui.rw=ui.rkop=null;ui.rneu={titel:"",std:0,ab:""};zeichne();$('[data-k="rneu"]')?.focus()},
  /* Vorschlag: letzte Stunde der Reihe, aber nicht in der Vergangenheit */
  rArbeit:d=>{const r=reihe(d.id),T=rStunden(r.g),q=rLage(T,rVon(r.g))[r.id],L=schreibbar(r.g,T.slice(q.i0,q.i1+1)),t=L.findLast(t=>t.d>=heute())||L.at(-1)||schreibbar(r.g,T).findLast(t=>t.d<=T[q.i1].d)||T[q.i1];aendern(()=>{S.lst.push({id:"l"+S.nr++,...lstBau(d.art,r.g,t),titel:d.art+" "+r.titel,std:t.std,...(t.len>1?{len:t.len}:{}),r:r.id})},d.art+" am "+langDatum(t.d).slice(0,9)+" geplant. Datum und Stunde kannst du ändern.");zeichne()},
  rNeuWeg:()=>{ui.rneu=null;zeichne()},
  rAnlegen:()=>{const t=($('[data-k="rneu"]')?.value||"").trim();if(!t){melde("Trage zuerst das Thema ein.",1);return $('[data-k="rneu"]')?.focus()}
    ui.rneu.titel=t;const g=ui.g,v=rNeu(g);let id;rSetzen(g,v.R.map(r=>r.id==="neu"?{...r,titel:t,id:"?"}:r));const r=S.reihen.find(r=>r.id==="?");id=r.id="r"+S.nr++;speichern();ui.rneu=null;ui.rw=null;melde(rText(g,id));zeichne()},
  rLang:d=>{if(ui.rneu){ui.rneu.std=+d.n}else{const r=reihe(ui.rw);aendern(()=>{r.std=+d.n});melde(rText(r.g,r.id))}zeichne()},
  rLos:d=>{const r=reihe(d.id);aendern(()=>{r.ab=""});melde(rText(r.g,r.id));zeichne()}
});
Object.assign(C,{
  rkop:el=>{ui.rkop={q:el.value,an:null}},
  rNach:el=>{if(!el.value)return 1;const r=reihe(el.dataset.id);A.gruppe({g:el.value});ui.rkop={q:T.aktiv+"|"+r.g,an:[r.id]}},
  rneu:el=>{const f=el.dataset.f;if(f==="std"&&!(+el.value>0))return;ui.rneu[f]=f==="std"?Math.round(+el.value):el.value},
  /* Beginn von Hand: vor dem Ende der vorherigen Reihe gibt es keinen, dann schließt sie direkt an */
  reihe:el=>{
    const r=reihe(el.dataset.id), f=el.dataset.f; if(f==="std"&&!(+el.value>0)) return;
    if(f!=="ab"||!el.value){aendern(()=>{r[f]=f==="std"?Math.round(+el.value):el.value});return}
    const T=rStunden(r.g), R=rVon(r.g), k=R.indexOf(r), i=T.findIndex(t=>t.d>=el.value), n=rDanach(T,R.slice(0,k)), frueh=i>=0&&i<n;
    rSetzen(r.g,[...R.slice(0,k),{...r,ab:frueh?"":el.value},...rLoesen(R.slice(k+1),el.value)]);
    melde(frueh?"Davor läuft noch „"+R[k-1].titel+"“. Die Reihe schließt direkt daran an.":rText(r.g,r.id));
  }
});

/* Ziehen mit Maus, Finger oder Stift */
let rz=null, rKlick=false;
document.addEventListener("pointerdown",ev=>{
  /* auch auf der Marke einer Arbeit lässt sich der Balken ziehen */
  const k=ev.target.closest?.(".zb .ka"), b=k?$(".ba",k.parentNode):ev.target.closest?.(".zb .ba"); if(!b||ev.button) return;
  const g=ui.g, T=rStunden(g), R=ui.rneu?rNeu(g).R:rVon(g), q=rLage(T,R)[b.dataset.id]; if(!q) return;
  rz={b,id:b.dataset.id,g,T,R,q,x:ev.clientX,p:ev.pointerId,breit:b.parentNode.getBoundingClientRect().width,art:ev.target.closest(".gr.l")?rAnfang:ev.target.closest(".gr.r")?rEnde:rSchieb};
});
document.addEventListener("pointermove",ev=>{
  if(!rz||ev.pointerId!==rz.p) return; const dx=ev.clientX-rz.x; if(!rz.weg&&Math.abs(dx)<5) return;
  if(!rz.weg){rz.weg=true;rz.b.setPointerCapture?.(rz.p);rz.b.classList.add("zieht")}
  const {T,q}=rz, tage=Math.round(dx/rz.breit*(abstand(S.jahr.von,S.jahr.bis)+1)), d=plus(rz.art===rEnde?q.bis:q.von,tage);
  let i=rz.art===rEnde?T.findLastIndex(t=>t.d<=d):T.findIndex(t=>t.d>=d); if(i<0) i=rz.art===rEnde?0:T.length-1;
  rz.neu=rz.art(T,rz.R,rz.id,i); const L=rLage(T,rz.neu);
  for(const e of $$(".zb .ba")){const o=L[e.dataset.id];e.style.visibility=o?"":"hidden";if(o){const [l,w]=rOrt(o).split(";");e.style.left=l.slice(5);e.style.width=w.slice(6);e.firstElementChild.textContent=o.std+" Std."}}
  const o=L[rz.id]; let s=$(".zb .sch"); if(!s){s=document.createElement("span");s.className="sch";rz.b.parentNode.append(s)}
  s.textContent=o?kurzDatum(o.von)+"–"+kurzDatum(o.bis)+" · "+o.std+" Std.":"passt nicht";
  const re=o?rPos(plus(o.bis,1)):100; s.style.cssText=re<72?`left:calc(${re}% + 16px)`:`right:calc(${100-(o?rPos(o.von):100)}% + 16px)`;
});
document.addEventListener("pointerup",ev=>{
  const z=rz; if(!z||ev.pointerId!==z.p) return; rz=null; if(!z.weg) return;
  rKlick=true; setTimeout(()=>{rKlick=false},0);
  if(z.id==="neu"){const o=rLage(z.T,z.neu).neu;if(o){ui.rneu.std=o.std;ui.rneu.ab=o.von}}
  else if(JSON.stringify(z.neu)!==JSON.stringify(z.R)){rSetzen(z.g,z.neu);ui.rw=z.id;melde(rText(z.g,z.id))}
  zeichne();
});
document.addEventListener("pointercancel",()=>{if(rz){const w=rz.weg;rz=null;if(w)zeichne()}});
/* nach dem Ziehen nicht auch noch als Antippen werten */
document.addEventListener("click",ev=>{if(rKlick){rKlick=false;ev.stopPropagation();ev.preventDefault()}},true);
