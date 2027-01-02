/* Datum wählen: links ein Monat mit Ferien und Terminen, rechts alle wichtigen Daten des Schuljahrs.
   Ersetzt in ganz Ted den Kalender des Browsers. Entweder ein Tag für ein Feld oder ein Zeitraum (von, bis). */
"use strict";
let kal=null;   /* {feld, leer, d, m} oder {von, bis, teil, m, fertig} */
const KALFARBE={b:"var(--mr)",k:"var(--ro)",f:"var(--li)",z:"var(--gr)",h:"var(--akt)"};
function wichtigeDaten(){
  const L=[[heute(),"Heute","h"],[S.jahr.von,"Erster Schultag","z"]], da=new Set();
  for(const [d,n] of TERMINE()) L.push([d,n,/Beratung/.test(n)?"b":/onferenz|Noteneingabe|Mahnungen/.test(n)?"k":"z"]);
  for(const t of S.tage) if(t.d) L.push([t.d,t.name,/Beratung/.test(t.name)?"b":"z"]);
  for(const [n,von,bis] of FERIEN.concat(S.frei.map(f=>[f.name,f.von,f.bis||f.von]))) if(von&&bis>=S.jahr.von&&von<=S.jahr.bis) L.push([von,n+(bis>von?" bis "+kurzDatum(bis):""),"f"]);
  return L.filter(([d,n])=>d&&!da.has(d+n)&&da.add(d+n)).sort((a,b)=>a[0]<b[0]?-1:a[0]>b[0]?1:0);
}
const kalArt=d=>kal.feld?d===kal.d?"wahl":"":d===kal.von||d===kal.bis?"wahl":kal.bis&&d>kal.von&&d<kal.bis?"in":"";
function kalMonat(L){
  const [j,m]=kal.m.split("-").map(Number), vor=(new Date(j,m-1,1,12).getDay()+6)%7, n=new Date(j,m,0).getDate();
  let x=["Mo","Di","Mi","Do","Fr","Sa","So"].map(t=>`<span class="wt">${t}</span>`).join("")+"<span></span>".repeat(vor);
  for(let i=1;i<=n;i++){
    const d=kal.m+"-"+String(i).padStart(2,"0"), T=L.filter(l=>l[0]===d&&l[2]!=="h"), t=T.find(l=>l[2]!=="f"), frei=FERIEN.some(f=>d>=f[1]&&d<=f[2])||S.frei.some(f=>d>=f.von&&d<=(f.bis||f.von))||utAm(d)?.n===0;
    x+=`<button data-a="kalTag" data-d="${d}" class="${[frei?"frei":"",(vor+i-1)%7>4?"we":"",t?"mitT":"",d===heute()?"heute":"",kalArt(d)].filter(Boolean).join(" ")}"${t?` style="--c:${KALFARBE[t[2]]}"`:""} aria-label="${langDatum(d)}${T.length?", "+esc(T.map(l=>l[1]).join(", ")):""}"${kalArt(d)==="wahl"?' aria-current="date"':""}>${i}</button>`;
  }
  return `<div class="tage">${x}</div>`;
}
function kalZeichne(rolle){
  let k=$("#kal"); if(!kal){k?.remove();return}
  if(!k){k=document.createElement("div");k.id="kal";document.body.append(k)}
  const y=$(".liste",k)?.scrollTop||0, L=wichtigeDaten(), q=d=>d?kurzDatum(d):"…";
  k.innerHTML=`<div class="decke dunkler" data-a="kalZu"></div><div class="kal" role="dialog" aria-label="Datum wählen"><div>
  ${kal.titel?`<h2>${esc(kal.titel)}</h2>`:""}${kal.feld?"":`<div class="zeile"><span class="seg">${kn("kalTeil","Von "+q(kal.von),{t:"von"},"",kal.teil==="von")}${kn("kalTeil","Bis "+q(kal.bis),{t:"bis"},"",kal.teil==="bis")}</span></div>`}
  <div class="mo"><button data-a="kalMonat" data-n="-1" aria-label="Monat zurück">‹</button><b>${new Date(kal.m+"-01T12:00").toLocaleDateString("de-DE",{month:"long",year:"numeric"})}</b><button data-a="kalMonat" data-n="1" aria-label="Monat weiter">›</button></div>
  ${kalMonat(L)}<p class="leise">Grau: Ferien und freie Tage.<br> Strich: wichtiger Termin</p>
  <div class="zeile">${kal.feld?(kal.leer&&kal.d?kn("kalTag","Datum löschen",{d:""}):""):`<button data-a="kalFertig" class="haupt"${kal.von&&kal.bis?"":" disabled"}>Übernehmen</button>`}${kn("kalZu","Abbrechen")}</div></div>
  <div class="liste">${L.map(([d,n,a])=>`<button data-a="kalTag" data-d="${d}" class="${kalArt(d)}"><i style="background:${KALFARBE[a]}"></i><b>${kurzDatum(d)}</b><span>${esc(n)}</span></button>`).join("")}</div></div>`;
  const l=$(".liste",k);
  if(rolle){const z=kal.feld?kal.d:kal[kal.teil]||kal.von, e=[...l.children].find(b=>b.dataset.d>=(z||heute()));if(e)l.scrollTop=e.offsetTop-l.offsetTop-l.clientHeight/2}
  else l.scrollTop=y;
}
function kalFeld(feld){kal={feld,leer:"leer" in feld.dataset,d:feld.value,m:(feld.value||heute()).slice(0,7)};kalZeichne(1);$("#kal .mo button").focus({preventScroll:true})}
function kalZeitraum(von,bis,fertig,titel=""){kal={von,bis,teil:"von",m:von.slice(0,7),fertig,titel};kalZeichne(1)}
function kalTag(d){
  if(!kal) return;
  if(kal.feld){
    /* nach einem Neuzeichnen ist das Feld ein anderes Element mit denselben Angaben */
    const gleich=JSON.stringify(kal.feld.dataset), e=kal.feld.isConnected?kal.feld:$$("input[type=date]").find(i=>JSON.stringify(i.dataset)===gleich);
    kal=null; kalZeichne(); if(e&&e.value!==d){e.value=d;e.dispatchEvent(new Event("change",{bubbles:true}))}
    return;
  }
  if(kal.teil==="von"||d<kal.von){kal.von=d;if(kal.bis<d)kal.bis="";kal.teil="bis"} else kal.bis=d;
  kal.m=d.slice(0,7); kalZeichne();
}
document.addEventListener("click",ev=>{const i=ev.target.closest?.("input[type=date]");if(i&&!i.disabled&&T){ev.preventDefault();kalFeld(i)}});
document.addEventListener("keydown",ev=>{
  if(kal&&ev.key==="Escape"){ev.preventDefault();kal=null;kalZeichne()}
  else if(!kal&&T&&["Enter"," ","ArrowDown"].includes(ev.key)&&ev.target.matches?.("input[type=date]:not(:disabled)")){ev.preventDefault();kalFeld(ev.target)}
});
