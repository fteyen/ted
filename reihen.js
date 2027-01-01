/* Reihen: eine Zeile je Reihe, Balken mit Griffen zum Verschieben, Kürzen und Verlängern.
   Gespeichert sind nur Reihenfolge, Stunden (std) und ein fester Beginn (ab). Alle Daten folgen daraus über verteile() in kern.js.
   T = Liste der stattfindenden Stunden der Gruppe, Stellen darin sind Zahlen (i0 = erste, i1 = letzte Stunde einer Reihe). */
const rStunden=g=>termine(g).filter(t=>!t.aus), rSumme=L=>L.reduce((a,t)=>a+t.len,0), rVon=g=>S.reihen.filter(r=>r.g===g);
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

const rPos=d=>Math.max(0,Math.min(100,abstand(S.jahr.von,d)/(abstand(S.jahr.von,S.jahr.bis)+1)*100)), rOrt=q=>`left:${rPos(q.von)}%;width:${rPos(plus(q.bis,1))-rPos(q.von)}%`;
function rPlan(){
  const g=ui.g, T=rStunden(g), nv=ui.rneu?rNeu(g):null, R=nv?nv.R:rVon(g), L=rLage(T,R), h=heute(), J=S.jahr, farbe=fachKlasse(gruppe(g).fach);
  if(ui.rw&&!R.some(r=>r.id===ui.rw)) ui.rw=null;
  let mon="",d=J.von.slice(0,7); while(d<=J.bis.slice(0,7)){mon+=`<span style="left:${rPos(d+"-01")}%">${MONATE[+d.slice(5)-1]}</span>`;d=plus(d+"-28",7).slice(0,7)}
  const hinten=FERIEN.concat(S.frei.map(f=>[f.name,f.von,f.bis||f.von])).filter(f=>f[2]>=J.von&&f[1]<=J.bis).map(f=>`<i class="fe" title="${esc(f[0])}" style="${rOrt({von:f[1]<J.von?J.von:f[1],bis:f[2]>J.bis?J.bis:f[2]})}"></i>`).join("")+[S.eck.b1,S.eck.hz,S.eck.b2].filter(Boolean).map(d=>`<i class="he ek" style="left:${rPos(d)}%"></i>`).join("")+(h>=J.von&&h<=J.bis?`<i class="he" style="left:${rPos(h)}%"></i>`:"");
  const zeile=r=>{const q=L[r.id], neu=r.id==="neu", an=neu||ui.rw===r.id;
    const klein=!q?'<small class="rot">passt nicht ins Schuljahr</small>':q.std<r.std?`<small class="rot">nur ${q.std} von ${r.std} Std.</small>`:neu?"<small>Vorschlag</small>":r.ab?`<small>fest ab ${kurzDatum(r.ab)}</small>`:"";
    return `<div class="zr${an?" an":""}"><button class="zn" ${neu?"disabled":`data-a="rWahl" data-id="${r.id}" aria-expanded="${an}"`}><span>${esc(r.titel)||"Neue Reihe"}</span>${klein}</button><div class="spur">${q?`<div class="ba ${farbe}${neu?" ne":""}" ${neu?"":'data-a="rWahl"'} data-id="${r.id}" style="${rOrt(q)}" title="${esc(r.titel)}: ${langDatum(q.von)} bis ${langDatum(q.bis)}"><span>${q.std} Std.</span>${an?'<i class="gr l"></i><i class="gr r"></i>':""}</div>`:""}${hinten}</div></div>`};
  return `<div class="zb"><div class="zm">${mon}</div>${R.map(zeile).join("")}${nv?"":`<div class="zr"><span class="zn">${kn("rNeu","+ Neue Reihe")}</span><div class="spur">${hinten}</div></div>`}</div>
  ${nv?rNeuKarte(nv):ui.rw?rKarte(reihe(ui.rw),T,R,L):R.length?'<p class="leise">Balken ziehen verschiebt die Reihe. Antippen zeigt die Griffe für Beginn und Länge. Die folgenden Reihen rücken mit, ein fester Beginn bleibt stehen.</p>':""}`;
}
const rLaengen=(B,std,neu)=>B.length?`<div class="zeile"><span class="lab">Länge</span>${B.map(x=>kn("rLang",`bis ${esc(x.n)} (${x.std} Std.)`,{n:x.std},"",x.std===std)).join("")}</div>`:"";
function rKarte(r,T,R,L){
  const q=L[r.id];
  return `<div class="karte rk"><div class="zeile"><input data-c="reihe" data-f="titel" data-id="${r.id}" data-k="rt${r.id}" value="${esc(r.titel)}" aria-label="Thema" style="flex:1;min-width:200px;font-weight:600"><label>Stunden <input type="number" min="1" max="200" data-c="reihe" data-f="std" data-id="${r.id}" value="${r.std}" aria-label="Stunden" style="width:76px"></label><label>Beginn <input type="date" readonly data-leer data-c="reihe" data-f="ab" data-id="${r.id}" value="${r.ab||q?.von||""}" aria-label="Beginn"></label>${q?`<span>bis ${langDatum(q.bis)}</span>`:""}</div>
  ${q?rLaengen(rBis(r.g,T,q.i0),r.std):""}
  <div class="zeile" style="margin:0">${r.ab?kn("rLos","Direkt an die vorherige anschließen",{id:r.id}):""}${kn("zumThema","Einträge und Noten",{g:r.g,id:r.id})}<span class="lueck"></span>${kn("reiheWeg","Löschen",{id:r.id})}${kn("rWahl","Fertig",{id:r.id},"haupt")}</div></div>`;
}
function rNeuKarte(v){
  const q=rLage(v.T,v.R).neu;
  return `<div class="karte rk"><h2>Neue Reihe</h2><p>${v.v?`Davor: <b>${esc(v.v.titel)}</b>${v.ende?", endet "+langDatum(v.ende):""}`:"Erste Reihe im Schuljahr"}${v.laeuft?`. <span class="rot">An dem Tag läuft sie noch, die neue Reihe beginnt direkt danach.</span>`:""}</p>
  ${v.start?`<div class="zeile"><input data-c="rneu" data-f="titel" data-k="rneu" value="${esc(ui.rneu.titel)}" placeholder="Thema" aria-label="Thema" style="flex:1;min-width:200px"><label>Stunden <input type="number" min="1" max="200" data-c="rneu" data-f="std" value="${v.r.std}" aria-label="Stunden" style="width:76px"></label><label>Beginn <input type="date" readonly data-c="rneu" data-f="ab" value="${v.start.d}" aria-label="Beginn"></label>${q?`<span>bis ${langDatum(q.bis)}</span>`:""}</div>
  ${rLaengen([...(rSumme(v.T.slice(v.i))>v.ueblich?[{n:"wie sonst",std:v.ueblich}]:[]),...rBis(ui.g,v.T,v.i)],v.r.std).replace("bis wie sonst","wie sonst")}`:'<p class="rot">In diesem Schuljahr ist keine Stunde mehr frei. Kürze zuerst eine andere Reihe.</p>'}
  <div class="zeile" style="margin:0"><span class="lueck"></span>${kn("rNeuWeg","Abbrechen")}${v.start?kn("rAnlegen","Anlegen",{},"haupt"):""}</div></div>`;
}

const rSetzen=(g,R,text)=>aendern(()=>{S.reihen=S.reihen.filter(r=>r.g!==g).concat(R)},text);
const rText=(g,id)=>{const r=reihe(id),q=rLage(rStunden(g),rVon(g))[id];return r.titel+(q?": "+kurzDatum(q.von)+" bis "+kurzDatum(q.bis)+", "+r.std+" Stunden.":" passt nicht mehr ins Schuljahr.")};
Object.assign(A,{
  rWahl:d=>{ui.rneu=null;ui.rw=ui.rw===d.id?null:d.id;zeichne()},
  rNeu:()=>{ui.rw=null;ui.rneu={titel:"",std:0,ab:""};zeichne();$('[data-k="rneu"]')?.focus()},
  rNeuWeg:()=>{ui.rneu=null;zeichne()},
  rAnlegen:()=>{const t=($('[data-k="rneu"]')?.value||"").trim();if(!t){melde("Trage zuerst das Thema ein.",1);return $('[data-k="rneu"]')?.focus()}
    ui.rneu.titel=t;const g=ui.g,v=rNeu(g);let id;rSetzen(g,v.R.map(r=>r.id==="neu"?{...r,titel:t,id:"?"}:r));const r=S.reihen.find(r=>r.id==="?");id=r.id="r"+S.nr++;speichern();ui.rneu=null;ui.rw=null;melde(rText(g,id));zeichne()},
  rLang:d=>{if(ui.rneu){ui.rneu.std=+d.n}else{const r=reihe(ui.rw);aendern(()=>{r.std=+d.n});melde(rText(r.g,r.id))}zeichne()},
  rLos:d=>{const r=reihe(d.id);aendern(()=>{r.ab=""});melde(rText(r.g,r.id));zeichne()}
});
Object.assign(C,{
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
  const b=ev.target.closest?.(".zb .ba"); if(!b||ev.button) return;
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
