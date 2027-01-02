/* Zeichnen, Klicks, Eingaben, Ziehen */
"use strict";
const ANSICHT={plan:vPlan,stunde:vStunde,noten:vNoten,schrift:vSchrift,offen:vOffen,reihen:vReihen,kind:vKind,einst:vEinst};
/* ---------- Verlauf ---------- */
/* Jeder Wechsel von Reiter, Klasse, Arbeit oder Einstellung ist ein Schritt. Der Pfeil in der Kopfzeile, die Zurück-Geste am Tablet
   und die Zurück-Taste des Browsers führen zur vorigen Seite, so wie sie verlassen wurde. */
const FLUECHTIG=["tipp","tippO","entwurf","er","pop","detail","nz","menue","wahl","box","imp","impOk","schnell","hist","hs","rkop","pa","pf","pz"];
let orte=[], ortNr=0, ortLauf=Date.now(), ortGeht=false;
const ortSig=()=>JSON.stringify([ui.v,ui.v==="noten"?einTab():0,["noten","stunde","schrift","offen","reihen"].includes(ui.v)?ui.g:0,ui.v==="einst"?ui.kap:0,ui.v==="schrift"?ui.lst:0,ui.v==="kind"?[ui.kl,ui.kind]:0].map(x=>x||0));
const ortJetzt=()=>({v:ui.v,sig:ortSig(),ui:JSON.stringify(Object.fromEntries(Object.entries(ui).filter(([k])=>!FLUECHTIG.includes(k)))),y:$(".feld")?.scrollTop||0});
function ortSetz(o){for(const k in ui)delete ui[k];Object.assign(ui,JSON.parse(o.ui))}
function ortMerken(y){
  const o=ortJetzt(), alt=orte[ortNr];
  if(!alt||ortGeht||alt.sig===o.sig){orte[ortNr]=o;if(!alt)history.replaceState({ted:0,lauf:ortLauf},"");return}
  alt.y=y; orte.length=++ortNr; orte.push(o); history.pushState({ted:ortNr,lauf:ortLauf},"");
}
/* neues Schuljahr: die alten Seiten gibt es nicht mehr */
function ortNeu(){orte=[];ortNr=0;ortLauf=Date.now()+Math.random()}
/* was über der Seite liegt, schließt der erste Schritt zurück */
function deckeZu(){if(!(ui.menue||ui.pop||ui.detail||ui.nz||ui.entwurf||ui.hist||ui.pf))return false;ui.pf=ui.hist=ui.menue=ui.pop=ui.detail=ui.nz=ui.entwurf=ui.wahl=null;zeichne();return true}
addEventListener("popstate",ev=>{
  const n=ev.state?.ted;
  if(document.body.classList.contains("zu")||ev.state?.lauf!==ortLauf||!orte[n]){if(ev.state?.ted!==undefined)history.back();return}
  if(n===ortNr) return;
  if(n<ortNr&&deckeZu()) return history.go(ortNr-n);
  orte[ortNr].y=$(".feld")?.scrollTop||0; ortNr=n; const y=orte[n].y;
  ortSetz(orte[n]); ortGeht=true; try{zeichne(1)}finally{ortGeht=false} $(".feld").scrollTop=y;
});
/* Farbe des Reiters setzen; beim Wechsel gleitet die Markierung, und der neue Inhalt kommt aus derselben Richtung */
let wechselZeit;
function reiterWechsel(){
  const d=document.documentElement, tab=einTab()?"ein":ui.v, alt=d.dataset.tab, m=$("#inhalt"), R=$$("#kopf nav button"), von=R.find(b=>b.dataset.v===alt), zu=R.find(b=>b.dataset.v===tab), neu=!!von&&!!zu&&von!==zu;
  m.classList.toggle("neu",neu); if(alt!==tab) d.dataset.tab=tab; if(!neu) return;
  m.style.setProperty("--weg",R.indexOf(zu)>R.indexOf(von)?"22px":"-22px"); if(!bewegt) return;
  d.toggleAttribute("data-wechsel",true); clearTimeout(wechselZeit); wechselZeit=setTimeout(()=>d.removeAttribute("data-wechsel"),360);
  const i=document.createElement("i"); i.className="mark"; zu.prepend(i); zu.classList.add("gleit");
  i.animate([{transform:`translate(${von.offsetLeft-zu.offsetLeft}px,${von.offsetTop-zu.offsetTop}px)`},{transform:"none"}],{duration:320,easing:"cubic-bezier(.3,.7,.2,1)"}).onfinish=()=>{i.remove();zu.classList.remove("gleit")};
}
function zeichne(oben){
  const f=document.activeElement?.dataset?.k, y=$(".feld")?.scrollTop||0;
  const d=document.documentElement;
  if(d.dataset.thema!==S.thema){d.dataset.thema=S.thema;$("meta[name=theme-color]").content=getComputedStyle(d).getPropertyValue("--schiene").trim()}
  try{localStorage.setItem("ted-bild",JSON.stringify({t:S.thema}))}catch(e){}
  if(S.gruppen.length&&!gruppe(ui.g)) ui.g=S.gruppen[0].id;
  ui.lz??=halbjahrJetzt();
  if(!ui.w) ui.w=montag(jetzt().t?.d||S.jahr.von);
  if(!ui.key||!gruppe(ui.key.split("|")[0])||!terminAus(ui.key)) ui.key=jetzt().t?.key||null;
  $("#kopf").innerHTML=kopf(); reiterWechsel();
  $("#inhalt").innerHTML=ANSICHT[ui.v]()+(ui.pop&&(ui.v==="stunde"&&!ui.entwurf||ui.v==="kind")?fenster():"")+(ui.detail?seite():"")+(ui.hist&&ui.v==="stunde"&&!ui.entwurf?histSeite():"")+(ui.pf?abwFenster():"")+(ui.nz?notizFenster():"")+(abglFrage?abglFenster():"");
  $(".wkl[aria-pressed=true]")?.scrollIntoView({block:"nearest",inline:"nearest"});
  $("#leiste").innerHTML="";
  ortMerken(y);
  $(".rueck").disabled=!kannZurueck(); $(".heim").disabled=!ortNr&&!ui.entwurf;
  if(ui.pop) platziere();
  obenKnopf(); zeileZeigen(); blattMalen(); uhrStellen();
  const pf=$(".arten2"); if(pf&&pf.getBoundingClientRect().right>$(".feld").getBoundingClientRect().right-12) pf.classList.add("links");
  $(".feld").scrollTop=oben?0:y; $(".gruppen [aria-pressed=true]")?.scrollIntoView({block:"nearest",inline:"nearest"});
  if(ui.tipp&&ui.tippO!==tippOrt()) ui.tipp=""; tippZeig();
  if(f) $(`[data-k="${CSS.escape(f)}"]`)?.focus({preventScroll:true});
  try{const {jahrAuf,kb,kbn,tipp,tippO,entwurf,er,pop,detail,nz,menue,wahl,box,imp,impOk,schnell:_,hist,hs,...r}=ui;sessionStorage.setItem("ted-ui",JSON.stringify(r))}catch(e){}
}
function platziere(){
  const f=$(".fenster"), s=$(`.sitz[data-sid="${ui.pop}"]`); if(!f||!s) return;
  /* gemessen wird in Bildschirmpunkten, gesetzt in vergrößerten */
  const z=zoom(), q=s.getBoundingClientRect(), r={left:q.left/z,right:q.right/z,top:q.top/z}, W=innerWidth/z, H=innerHeight/z, b=f.offsetWidth, h=f.offsetHeight;
  const l=$("main").getBoundingClientRect().left/z+10;
  let x=r.right+10; if(x+b>W-10) x=r.left-b-10; if(x<l) x=Math.max(l,Math.min(W-b-10,r.left));
  const y=Math.max(10,Math.min(H-h-10,r.top));
  f.style.left=x+"px"; f.style.top=y+"px";
}
/* nur berechnete Felder erneuern, damit die Eingabe nicht unterbrochen wird */
function auffrischen(){
  const t=document.createElement("div"); t.innerHTML=ANSICHT[ui.v]();
  for(const e of $$("#inhalt [data-live]")){const n=$(`[data-live="${e.dataset.live}"]`,t);if(n&&n.innerHTML!==e.innerHTML)e.innerHTML=n.innerHTML}
  const alt=$(".listeL"), neu=$(".listeL",t); if(alt&&neu) alt.innerHTML=neu.innerHTML;
  $(".rueck").disabled=!kannZurueck();
}
let mz; function melde(text,ohne){ohne||=!T;const m=$("#meldung");m.innerHTML=`<span>${esc(text)}</span>${rueck.length&&!ohne?kn("zurueck","Rückgängig"):""}`;m.style.display="flex";clearTimeout(mz);mz=setTimeout(()=>m.style.display="none",6000)}
function datei(name,inhalt){const a=document.createElement("a");a.href=URL.createObjectURL(inhalt);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
function entwurfAus(t){const p=planFuer(t);ui.entwurf={name:p.name,z:p.z,sp:p.sp,sitze:{...p.sitze}};ui.er=[];$("#meldung").style.display="none";ui.pop=null;ui.wahl=null}
function grEntwurf(t){entwurfAus(t);const l=grAkt(t);Object.assign(ui.entwurf,{name:"Gruppenarbeit "+kurzDatum(t.d),gruppe:true,thema:l.th||""})}
function aufbau(art,misch){const t=terminAus(ui.key);let ids=sch(t.g).map(s=>s.id);if(misch)ids=mische(ids);else ids.sort((a,b)=>{const p=ui.entwurf.sitze[a],q=ui.entwurf.sitze[b];return p[0]-q[0]||p[1]-q[1]});Object.assign(ui.entwurf,vorlage(art,ids),{art})}
const merke=()=>ui.er.push(JSON.stringify(ui.entwurf));
function tausche(a,z,c){const s=ui.entwurf.sitze;if(s[a][0]===z&&s[a][1]===c)return;merke();const b=Object.keys(s).find(k=>s[k][0]===z&&s[k][1]===c);const alt=s[a];s[a]=[z,c];if(b&&b!==a)s[b]=alt}
const geheZu=v=>{ui.v=v;ui.kb=ui.pa=ui.pf=ui.pz=ui.hist=ui.pop=ui.nz=ui.detail=ui.entwurf=ui.wahl=ui.menue=null};

const A={
  ansicht:d=>{if(ui.modus==="druck")ui.modus="sitz";
    /* der gewählte Zeitraum bleibt beim Wechsel; nur die Endnoten-Übersicht gibt es unter Einträge nicht, sie kommt beim Zurückwechseln wieder */
    if(d.v==="ein"){geheZu("noten");ui.zeig="ein";if(ui.ber==="u:"){ui.ber=ui.berVor||null;ui.berU=true}return zeichne(1)}
    if(d.v==="noten"){ui.zeig="noten";if(ui.berU){ui.berVor=ui.ber;ui.ber="u:"}ui.berU=false}
    geheZu(d.v);if(d.v==="kind"){ui.kl=gruppe(ui.g)?.kl;ui.kind=null}if(d.v==="stunde"&&ui.g&&!ui.key?.startsWith(ui.g+"|")){const n=termine(ui.g).find(t=>t.d>=heute()&&!t.aus);if(n)ui.key=n.key}zeichne(1)},
  jetzt:()=>{const j=jetzt();geheZu("stunde");ui.key=j.t.key;ui.g=j.t.g;ui.modus="sitz";zeichne(1)},
  zurueck:()=>{if(ui.entwurf){const e=ui.er.pop();if(e){ui.entwurf={...JSON.parse(e),name:ui.entwurf.name};ui.wahl=null;zeichne()}return}
    const x=rueck.pop();if(x){const ids=()=>Object.values(S.fest).flat().map(f=>f.i),vor=ids();S=JSON.parse(x.s);
    /* eine zurückgenommene Freigabe gehört auch nicht ins Archiv */
    const da=new Set(ids());if(T.archiv)T.archiv=T.archiv.filter(q=>!vor.includes(q.i)||da.has(q.i));speichern();$("#meldung").style.display="none";
    /* auf einer anderen Seite geändert: dorthin springen, damit man sieht, was zurückgenommen wurde */
    if(x.o.sig!==ortSig()){ortSetz(x.o);zeichne(1);melde("Hier wurde die letzte Änderung zurückgenommen.",1)}else zeichne()}},
  seiteZurueck:()=>{if(!deckeZu()&&ortNr>0)history.back()},
  /* dasselbe Symbol auf jeder Seite: öffnet die passenden Einstellungen, nochmal antippen führt zurück */
  einstZu:d=>{
    if(ui.v==="einst"&&(!d.k||ui.kap===d.k)){let i=ortNr;while(i>=0&&orte[i].v==="einst")i--;return i<0?A.ansicht({v:"plan"}):history.go(i-ortNr)}
    geheZu("einst");ui.kap=d.k;zeichne(1)},
  gruppe:d=>{ui.g=d.g;ui.rw=null;ui.rneu=ui.rkop=null;ui.stand=null;ui.ber=ui.ber?.startsWith("z:")||ui.ber==="f:"||ui.ber==="u:"?ui.ber:null;ui.lst=null;ui.impOk=0;zeichne()},
  woche:d=>{ui.w=+d.n?plus(ui.w,+d.n):montag(jetzt().t?.d||heute());zeichne()},
  /* beim Blättern bleibt die Gruppenansicht, solange die Gruppenarbeit läuft */
  stunde:d=>{const gm=ui.grm&&ui.grm===ui.key&&d.key.split("|")[0]===ui.g;ui.grl=null;geheZu("stunde");ui.key=d.key;ui.g=d.key.split("|")[0];if(d.m)ui.modus=d.m;const t=gm&&terminAus(ui.key);if(t)ui.grm=planFuer(t).gr?t.key:null;zeichne(1)},
  modus:d=>{ui.menue=null;ui.modus=d.m;ui.pop=null;zeichne()},
  werk:d=>{ui.werk=d.w;ui.pop=null;zeichne()},
  sitz:d=>{if(!ui.werk||ui.grm===ui.key){ui.pop=d.sid;return zeichne()}const t=terminAus(ui.key);aendern(()=>stempeln(t,d.sid,ui.werk));zeichne()},
  stufe:d=>{const t=terminAus(ui.key);aendern(()=>stempeln(t,d.sid,d.w));zeichne()},
  wert:d=>{const t=terminAus(ui.key),w=+d.w,e=eintrag(t,d.sid,d.art);aendern(()=>setze(t,d.sid,d.art,e&&e.w===w?null:w));zeichne()},
  art:d=>{const t=terminAus(ui.key);aendern(()=>stempeln(t,d.sid,d.art));zeichne()},
  hist:()=>{ui.pop=null;ui.hs="";ui.hist=1;zeichne()}, histZu:()=>{ui.hist=null;zeichne()}, histReihe:()=>{ui.hr=ui.hr?0:1;zeichne();histFiltern();if(ui.hr)$(".stk.jetzt")?.scrollIntoView({block:"center"})},
  popZu:()=>{ui.pop=null;zeichne()},
  zufall:()=>{const t=terminAus(ui.key),r=t.r&&reihe(t.r),sp=r&&spanne(r),sam=sammeln(t.g,sp?sp.von:t.d,t.d),da=sch(t.g).filter(s=>!eintrag(t,s.id,"ab")&&s.id!==ui.pop);
    /* bevorzugt Schüler mit den wenigsten Einträgen im Thema */
    const n=s=>sam[s.id].filter(e=>e.a==="m"||e.a==="s").length; da.sort((a,b)=>n(a)-n(b)); const k=da.slice(0,Math.max(5,Math.ceil(da.length/2))); ui.werk="";ui.pop=k[Math.floor(Math.random()*k.length)]?.id||null;zeichne()},
  blattNamen:d=>{ui.namen=d.n;zeichne()},
  blattDruck:()=>print(),
  blattBild:()=>$("#blatt").toBlob(b=>{const t=terminAus(ui.key);datei("Sitzplan "+gName(t.g).replace(/[\\/:*?"<>|]/g," ")+" "+t.d+".png",b);melde("Der Sitzplan ist als Bild gespeichert. Das Bild ist nicht verschlüsselt.",1)},"image/png"),
  drehen:()=>{ui.menue=null;S.drehen=!S.drehen;speichern();ui.pop=null;zeichne()},
  ausfall:()=>{ui.menue=null;const t=terminAus(ui.key);aendern(()=>{(S.std[t.key]??={}).aus=!t.aus},t.aus?"Stunde findet statt. Die Reihe ist neu verteilt.":"Ausfall eingetragen. Die Reihe verschiebt sich nach hinten.");zeichne()},
  menue:d=>{const m=d?.m||true;ui.menue=ui.menue===m?null:m;ui.pop=null;zeichne()},
  markArt:d=>{const L=markArten(),n=L.includes(d.w)?L.filter(a=>a!==d.w):[...L,d.w];aendern(()=>{S.mark=n});zeichne()},
  kopfFarbe:d=>{kopffarbe(d.w==="1");zeichne()},
  umbau:()=>{jahrPruefen();ui.menue=null;const t=terminAus(ui.key);if(planFuer(t).gr)grEntwurf(t);else entwurfAus(t);zeichne()},
  grEnde:()=>{const t=terminAus(ui.key),ein=!planFuer(t).ab;aendern(()=>grSchluss(t),(ein?"In":"Ab")+" dieser Stunde gilt wieder der normale Sitzplan.");ui.grm=ui.pop=null;zeichne()},
  /* passt die Sitzordnung zu Gruppentischen, zeigt Ted gleich die Gruppen, sonst setzt es erst um */
  gruppen:()=>{const t=terminAus(ui.key),l=grAkt(t),G=grTischeVon(t),hat=l.id!=="neu"&&Object.keys(l.gr||{}).length;
    if(hat?grTische(l,G).ok:G.every(m=>m.length<=6)&&G.filter(m=>m.length>1).length>1){ui.grm=t.key;ui.werk="";ui.pop=null;return zeichne()}
    if(hat) return A.grUm({nach:1}); A.grLos()},
  grAus:()=>{ui.grm=ui.pop=null;zeichne()},
  grLos:()=>{jahrPruefen();const t=terminAus(ui.key);grEntwurf(t);aufbau("g4",true);zeichne()},
  grUm:d=>{const t=terminAus(ui.key),l=grAkt(t);grEntwurf(t);
    if(d?.nach){const G=Array.from({length:l.gn},(_,i)=>grMit(l,i+1).map(s=>s.id)).filter(m=>m.length),o=sch(t.g).map(s=>s.id).filter(s=>!l.gr[s]);if(o.length)G.push(o);Object.assign(ui.entwurf,grPlatz(G))}zeichne()},
  grTisch:()=>{const t=terminAus(ui.key),l=grAkt(t);aendern(()=>grAusTischen(l,grTischeVon(t)),"Jeder Tisch ist jetzt eine Gruppe.");zeichne()},
  grZeig:d=>{const l=S.lst.find(l=>l.id===d.id),T=termine(l.g).filter(t=>!t.aus),t=l.auf&&lstStunden(l).filter(t=>t.d<=heute()).at(-1)||T.find(t=>t.d===l.d)||lstStunden(l)[0]||T.filter(t=>t.d<=l.d).at(-1)||T[0];if(!t)return melde("Für diese Klasse gibt es noch keinen Stundenplan.",1);
    geheZu("stunde");ui.key=ui.grm=t.key;ui.g=l.g;ui.grl=l.id;ui.modus="sitz";ui.werk="";zeichne(1)},
  umbauZurueck:()=>{ui.entwurf=ui.wahl=null;zeichne()},
  vorlage:d=>{merke();aufbau(d.v,false);if("gruppe" in ui.entwurf)ui.entwurf.gruppe=d.v[0]==="g";ui.wahl=null;zeichne()},
  mischen:()=>{merke();const s=ui.entwurf.sitze,i=Object.keys(s),p=mische(Object.values(s));i.forEach((k,n)=>s[k]=p[n]);ui.wahl=null;zeichne()},
  platz:d=>{merke();ui.entwurf[d.f]++;zeichne()},
  planSpeichern:d=>{const t=terminAus(ui.key),e=ui.entwurf,kl=gruppe(t.g).kl;aendern(()=>{
      const p={id:"p"+S.nr++,kl,name:e.name||"Sitzplan",ab:d.fuer==="ab"?abWert(t.d,t.std):"",z:e.z,sp:e.sp,sitze:e.sitze}, info=S.std[t.key]??={}, lauf=standardPlan(t), vor=planRoh(t);
      if(e.gruppe)Object.assign(p,{gr:1,g:t.g,lst:vor?.gr?vor.lst:undefined},p.ab?{seit:lauf?.gr?lauf.seit:p.ab}:{});else if(p.ab&&lauf?.gr)grSchluss(t);
      if(p.ab){S.plaene=S.plaene.filter(q=>!(q.kl===kl&&q.ab===p.ab&&q.g===p.g));delete info.plan}else info.plan=p.id;
      S.plaene.push(p);
      /* nach dem Umsetzen gilt: wer am Tisch sitzt, gehört zur Gruppe */
      if(e.gruppe){let l=grAkt(t);const th=(e.thema||"").trim();if(l.id==="neu"){l={...l,id:"l"+S.nr++};S.lst.push(l);ui.grl=null}else{const G=grTischeVon(t);if(!grTische(l,G).ok||sch(t.g).some(s=>l.gr[s.id]!==grTische(l,G).nr[G.findIndex(m=>m.includes(s.id))]))grAusTischen(l,G)}if(th&&th!==l.th)l.titel=l.th=th;if(l.th)delete S.std[t.key].th;p.lst=l.id;
        if(p.ab&&!l.auf){l.d=l.von||l.d;if(l.d>t.d)l.d=t.d;delete l.von;l.auf=1}
        if(S.std[t.key].lst)delete S.std[t.key].lst;ui.grm=t.key;ui.werk=""}},d.fuer==="ab"?e.gruppe?"Die Gruppen gelten ab dieser Stunde und stehen in Schriftliches.":"Sitzplan gilt ab dieser Stunde.":"Sitzplan gilt nur für diese Stunde.");ui.entwurf=ui.wahl=null;zeichne()},
  /* von der Marke in Benoten zur Zeile dieses Schülers unter Offenes, Mahnungen */
  mahnAuf:d=>{A.ansicht({v:"offen"});ui.g=d.g;ui.ot="mahn";ui.mf="gef";zeichne(1)},
  zuMahn:d=>{A.ansicht({v:"offen"});ui.g=d.g;ui.ot="mahn";ui.mf="alle";ui.ziel=d.sid;zeichne(1);$("tr.ziel")?.scrollIntoView({block:"center"});ui.ziel=null},
  detail:d=>{ui.menue=null;ui.detail=d.sid;ui.pop=null;ui.ganz="";zeichne()}, detailZu:()=>{ui.detail=null;zeichne()}, ganz:d=>{ui.ganz=d.w;zeichne()},
  entsch:d=>{aendern(()=>{const e=S.e.find(e=>e.i==d.i);e.ok=!e.ok});zeichne()},
  loeschE:d=>{aendern(()=>{austragen(S.e.find(e=>e.i==d.i))},"Eintrag gelöscht.");zeichne()},
  ber:d=>{ui.stand=null;ui.ber=d.b;zeichne()},
  vierWochen:()=>{const h=heute();ui.bis=h<S.jahr.bis?h:S.jahr.bis;ui.von=plus(ui.bis,-28);ui.ber="f:";zeichne()},
  punkte:()=>{geheZu("einst");ui.kap="punkte";zeichne(1)},
  lstHaken:d=>{const l=S.lst.find(l=>l.id===d.l),w=abgabeWert(l);aendern(()=>{(l[d.f]??={})[d.sid]=w},w===2?"Nachgereicht.":"Abgegeben.");zeichne()},
  zurReihe:d=>{geheZu("reihen");ui.g=d.g;ui.rneu=ui.rkop=null;ui.rw=d.id;zeichne(1)},
  zuNote:d=>{A.abschnitt(d);ui.filter="alle";ui.ziel=d.sid;zeichne(1);$("tr.ziel")?.scrollIntoView({block:"center"});ui.ziel=null},
  zuAnlass:d=>{const n=S.notiz.find(n=>n.i==d.i);if(!n)return;if(n.a==="l")return A.lstAuf({id:n.r});if(n.a==="z"){const [z,g]=n.r.split("@");return A.zuNote({z,g,sid:n.s})}A.stunde({key:n.r,m:"sitz"});ui.pop=n.s;zeichne()},
  /* die Striche sind schmal: mit dem Finger gilt der nächste Strich mit Eintrag, mit der Maus genau der getroffene */
  verl:(d,el,ev)=>{const maus=ev?.pointerType==="mouse"&&ev.target.closest("i"),L=[...el.querySelectorAll("i[data-e]")],weg=i=>{const r=i.getBoundingClientRect();return Math.abs(r.left+r.width/2-ev.clientX)};
    const i=maus||(ev?.detail?L.reduce((a,b)=>weg(b)<weg(a)?b:a):L.at(-1));if(!i)return;const mit="e" in i.dataset;A.stunde({key:i.dataset.key,m:"sitz"});if(mit){ui.werk="";ui.pop=d.sid;zeichne()}},
  lstAuf:d=>{const l=S.lst.find(l=>l.id===d.id);if(!l)return;geheZu("schrift");ui.g=l.g;ui.lz="";ui.sf="";ui.lst=l.id;zeichne(1)},
  zurLst:d=>{geheZu("schrift");ui.lz="";ui.lst=d.l;ui.sf="ohne";zeichne(1)},
  zaehlt:d=>{aendern(()=>{S.zaehlt[d.art]=S.zaehlt[d.art]?0:1});zeichne()},
  wasNeu:()=>wasNeu(), wasNeuZu:()=>$("#wneu")?.remove(),
  nimm:d=>{aendern(()=>{S.noten[d.note]=d.w});zeichne()},
  vorschlaege:()=>{const B=bereich(),sam=sammeln(ui.g,B.von,B.bis),t=messlatte(ui.g,B.von,B.bis,sam);let n=0;aendern(()=>{for(const s of sch(ui.g)){const k=["r",B.id,s.id,"m"].join("|"),v=vorschlag(sam[s.id],t);if(!S.noten[k]&&v){S.noten[k]=v;n++}}});melde(n+" Noten eingetragen.");zeichne()},
  zeitVorschlaege:()=>{let n=0;aendern(()=>{n=fuelleZeit(bereich(),ui.g)});melde(n+" Noten eingetragen.");zeichne()},
  nachOben:()=>$(".feld")?.scrollTo({top:0,behavior:bewegt?"smooth":"auto"}),
  filterWeg:d=>{ui[d.f]=FILTER[d.f]()[0][0];if(d.f==="lz")ui.lst=null;zeichne(1)},
  tabelle:()=>{if(!$("main table"))return melde("Der Filter zeigt keine Einträge, es gibt nichts zu speichern.",1);const B=bereich(),z=$$("main table tr").map(r=>$$("th,td",r).filter((c,i)=>!(r.parentNode.parentNode.querySelector("th:nth-child(2)")?.innerText==="Verlauf"&&i===1)).map(c=>{const i=$("input",c),t=($(".ks",c)?$(".ks",c).parentNode.firstChild.textContent:$(".nz",c)?($(".nz.da",c)?.title||""):i?i.value:$("[data-weg]",c)?c.firstChild.textContent:c.innerText).replace(/\s+/g," ").replace(/−/g,"-").trim();return /^[+-]?\d+(,\d+)?$/.test(t)?+t.replace(",","."):t==="–"?"":t}));datei(`Ted ${gName(ui.g)} ${B.name}.xlsx`.replace(/[\\/:*?"<>|]/g," "),excel([{name:B.name,zeilen:z}]));melde("Excel-Datei gespeichert. Sie ist nicht verschlüsselt.",1)},
  fixExcel:()=>{const b=jahrBlaetter().find(b=>b.name==="Endnoten"),n=gName(ui.g);datei(`Ted ${n} Endnoten.xlsx`,excel([{name:b.name,zeilen:b.zeilen.filter((z,i)=>!i||z[0]===n)}]));melde("Excel-Datei gespeichert. Sie ist nicht verschlüsselt.",1)},
  excelJahr:()=>{datei(`Ted Noten ${T.aktiv.replace("/","-")}.xlsx`,excel(jahrBlaetter()));melde("Excel-Datei gespeichert. Sie ist nicht verschlüsselt.",1)},
  sperren, skala:d=>{aendern(()=>{S.skala.art=d.s});zeichne()},
  jahrSperre:()=>{if(jahrZu())ui.jahrAuf=T.aktiv;else{ui.jahrAuf=null;rueck=[]}$("#meldung").style.display="none";zeichne()},
  jahrWahl:d=>{if(d.j===T.aktiv)return;const thema=S.thema;T.aktiv=d.j;S=T.jahre[d.j];S.thema=thema;neuesJahr();melde("Schuljahr "+d.j,1)},
  jahrNeu:d=>{const n=naechstesJahr(T.jahre[Object.keys(T.jahre).sort().at(-1)],!!d.k);T.jahre[n.name]=n.s;T.aktiv=n.name;S=n.s;neuesJahr();melde(n.name+" angelegt. Trage jetzt Beratungstage und freie Tage ein.",1)},
  wiederAb:()=>{ui.box=null;zeichne()},
  wiederLaden:async()=>{const pw=$("#wpw").value;try{const r=await aufschliessen(ui.box,pw),t=pruefeTresor(r.t);Object.assign(tresor,{key:r.key,salt:r.salt,it:r.it});t.stand=vereint(T.stand||{},t.stand);T=t;S=T.jahre[T.aktiv];await schnellWeg();auto.datei="";auto.tag="";ui.box=null;neuesJahr();melde("Sicherung geladen. Ab jetzt gilt das Passwort der Sicherung.",1)}catch(e){melde(e.message==="Datei"?"Die Datei ist beschädigt.":"Das Passwort stimmt nicht.",1)}},
  pwNeu:async()=>{const a=$("#pwn").value;if(a.length<8)return melde("Das Passwort braucht mindestens 8 Zeichen.",1);if(a!==$("#pwn2").value)return melde("Die Passwörter sind verschieden.",1);while(tresor.laeuft)await new Promise(r=>setTimeout(r,30));const hat=schnell.finger||schnell.code;await neuesPasswort(a);await schnellWeg();await speichern();if(!tresor.offen){melde("Passwort geändert. "+(hat?"Schalte das schnelle Entsperren neu ein und speichere":"Speichere")+" am besten gleich eine neue Sicherung.",1);zeichne()}},
  schnellAuf:async d=>{if(d.w==="finger"&&!await fingerGeht())return melde(location.protocol==="file:"?"Die Gerätesperre geht nur in der Ted-App aus dem Internet.":"Auf diesem Gerät ist keine Bildschirmsperre eingerichtet.",1);ui.schnell=d.w;zeichne();$("#spw")?.focus()},
  abglOrdner, abglAus, abglPw:abglPasswort, abglWahl:d=>abglWaehle(d.w),
  abglJetzt:async()=>{await autoErlauben(abgl.ordner);if(abglLauf)await abglLauf;await abgleichen(2);if(!abglFehler&&!abglFrage)melde("Abgeglichen.",1)},
  abglSpaeter:()=>{abglSpaeter=JSON.stringify(abglFrage?.box.abgleich.stand);abglFrage=null;zeichne()},
  abglDatei:async()=>{if(!Object.keys(T.stand).length)await speichern();datei(`Ted Abgleich ${abglSauber(abgl.name)} ${abgl.id}.ted`,new Blob([JSON.stringify(await abglPaket())],{type:"application/octet-stream"}))},
  schnellAb:()=>{ui.schnell="";zeichne()},
  schnellAus:async d=>{await schnellAus(d.w);ui.schnell="";melde(WEG_N[d.w]+" ausgeschaltet.",1);zeichne()},
  schnellAn:async()=>{const w=ui.schnell,pw=$("#spw").value,c=$("#sco")?.value;
    if(w==="code"){if(!/^\d{6}$/.test(c))return melde("Der Code braucht genau 6 Ziffern.",1);if(einfach(c))return melde("Dieser Code ist zu leicht zu erraten.",1);if(c!==$("#sco2").value)return melde("Die Codes sind verschieden.",1)}
    const k=$$("[data-a=schnellAn]")[0];k.disabled=true;
    try{await schnellAn(w,pw,c);ui.schnell="";zeichne();melde(WEG_N[w]+" eingeschaltet.",1)}catch(e){k.disabled=false;melde(schnellFehler(e),1)}},
  tagWeg:d=>{aendern(()=>S.tage.splice(+d.i,1),"Termin gelöscht.");zeichne()},
  tagNeu:()=>{aendern(()=>S.tage.push({name:"Beratungstag",d:S.jahr.von}));zeichne()},
  kl:d=>{ui.kl=d.k;ui.kind=ui.pop=ui.kb=null;zeichne(1)},
  kind:d=>{if(!d.sid)return;const da=ui.v==="kind"&&ui.kind,q=ui.v==="kind"&&!ui.tipp&&klasse(ui.kl),kb=da&&ui.kb;geheZu("kind");ui.kb=kb;if(ui.kind!==d.sid)ui.kbn="";ui.kt=d.t||(da?ui.kt:"ueb");ui.kind=d.sid;ui.kl=(q&&leute(q).some(s=>s.id===d.sid)?q:heimat(d.sid)).id;ui.nf="";zeichne(1)},
  notiz:d=>{const n=d.neu?null:notizAn(d.t,d.r,d.s);ui.nz={a:d.t,r:d.r,s:d.s,g:d.g,i:n?.i,x:n?.x||"",kat:n?n.kat:d.t!=="t"&&d.t!=="f"&&[S.eck.b1,S.eck.b2].includes(heute())?"b":undefined};notizAuf()},
  nzKat:(d,el)=>{const an=el.getAttribute("aria-pressed")!=="true";ui.nz.kat=an?d.k:"";for(const b of $$(".katw button"))b.setAttribute("aria-pressed",an&&b===el)},
  /* Schülerseite: Reiter, Eintrag für eine Stunde, Blatt zum Drucken */
  kt:d=>{ui.kt=d.w;ui.nf="";zeichne(1)}, kbl:()=>{ui.kbl=!ui.kbl;zeichne()}, kBlatt:()=>{ui.kb=ui.kb?null:1;ui.kbn="";zeichne(1)},
  /* Notizen kommen nur mit, wenn ihre Kategorie gewählt ist; die Wahl gilt nur, solange das Blatt dieses Schülers offen ist */
  kbNotiz:d=>{const s=ui.kbn||"";ui.kbn=s.includes(d.k)?s.replace(d.k,""):s+d.k;zeichne()},
  kAuf:d=>{ui.key=d.key;ui.pop=ui.kind;zeichne()},
  kNeu:()=>{const L=kFaecher(schueler(ui.kind)).filter(g=>!ui.kf||g.id===ui.kf).map(g=>kStunden(g)[0]).filter(Boolean).sort((a,b)=>a.d<b.d?1:-1);if(L[0])A.kAuf(L[0])},
  notizI:d=>{ui.nz={...S.notiz.find(n=>n.i==d.i)};notizAuf()},
  stand:d=>{const t=STAENDIG.find(x=>x[0]===d.k)[1],da=n=>n.a==="f"&&n.s===d.sid&&n.k===d.k&&n.x===t,war=S.notiz.some(da);aendern(()=>{if(war)S.notiz=S.notiz.filter(n=>!da(n));else S.notiz.push({i:S.nr++,a:"f",s:d.sid,g:"",r:"",d:heute(),k:d.k,x:t})},schueler(d.sid).vor+": "+t+(war?" entfernt.":" eingetragen."));zeichne()},
  nzZu:()=>{ui.nz=null;zeichne()},
  histNeu:d=>{const k=d.key||ui.key;ui.nz={a:"neu",r:k,g:k.split("|")[0]};notizAuf();if(d.key&&$("#nzf"))$("#nzf").focus()},
  /* Vorhandenes bleibt stehen, die neue Notiz kommt dahinter */
  histOk:()=>{const q=ui.nz,x=$("#nzx").value.trim(),s=$("#nzf").value;ui.nz=null;
    if(x) aendern(()=>{if(s){const n=notizAn("t",q.r,s);if(n)n.x+=" · "+x;else S.notiz.push({i:S.nr++,a:"t",s,g:q.g,r:q.r,d:heute(),x})}else{const i=S.std[q.r]??={};i.notiz=[i.notiz,x.replace(/\s*\n\s*/g," · ")].filter(Boolean).join(" · ")}},"Notiz gespeichert.");
    ui.hs="";zeichne()},
  nzOk:()=>{if(ui.nz.a==="neu")return A.histOk();const q=ui.nz,x=$("#nzx").value.trim(),g=$("#nzg")?.value??q.g,k=$("#nzk")?.value.trim().toUpperCase(),kat=q.kat,alt=S.notiz.find(n=>n.i===q.i);ui.nz=null;
    if(alt?alt.x!==x||alt.g!==g||alt.k!==k||alt.kat!==kat:x) aendern(()=>{if(!alt)S.notiz.push({i:S.nr++,a:q.a,s:q.s,g,r:q.r,d:heute(),x,...(q.a==="f"?{k}:{}),...(kat===undefined?{}:{kat})});else if(x)Object.assign(alt,{x,g},q.a==="f"?{k}:{},kat===undefined?{}:{kat});else S.notiz=S.notiz.filter(n=>n!==alt)},x?"Notiz gespeichert.":"Notiz gelöscht.");
    zeichne()},
  nzWeg:d=>{ui.nz=null;aendern(()=>{S.notiz=S.notiz.filter(n=>n.i!=d.i)},"Notiz gelöscht.");zeichne()},
  fix:()=>{const B=bereich(),ohne=sch(ui.g).filter(s=>!note("z",B.id+"@"+ui.g,s.id,"e")).length;
    if(ohne===sch(ui.g).length) return melde("Es ist noch keine Note eingetragen. „Leere mit Ø füllen“ übernimmt die Durchschnitte.",1);
    ui.menue=null;aendern(()=>{fixiere(B,ui.g);(T.archiv??=[]).push(archivAus(fixiert(B.id,ui.g),B.id,ui.g,S,T.aktiv))},"Endnoten sind freigegeben, gesperrt und im Archiv.");zeichne()},
  fixAuf:()=>{ui.menue=null;const B=bereich();aendern(()=>{fixiert(B.id,ui.g).auf=heute()},"Sperre aufgehoben. Der bisherige Stand bleibt unter „Endnoten“. Gib die Noten danach neu frei.");zeichne()},
  /* aus der Übersicht „Endnoten“ direkt zu den Notenfeldern */
  endEin:d=>{ui.stand=null;if(nurNachtragen(d.z,ui.g)){ui.endz=d.z+"@"+ui.g;ui.ber="u:";ui.menue=null;zeichne();const x=$('.note[data-note$="|e"]');x?.scrollIntoView({block:"nearest",inline:"nearest"});return x?.focus()}ui.ber="z:"+d.z;ui.zeig="noten";ui.filter="alle";ui.menue=null;zeichne(1);$('.note[data-note$="|e"]')?.scrollIntoView({block:"nearest",inline:"end"})},
  endAendern:d=>{ui.ber="z:"+d.z;A.fixAuf();A.endEin(d)},
  endZu:()=>{ui.endz=null;zeichne()},
  endFrei:d=>{const b=ui.ber;ui.ber="z:"+d.z;A.fix();ui.ber=b;zeichne()},
  /* länger abwesend: Zeitraum im Kalender wählen, Ted trägt die Stunden in allen Fächern ein */
  fernNeu:d=>{const s=schueler(d.sid);ui.pop=null;zeichne();kalZeitraum(d.d||heute(),"",(von,bis)=>{aendern(()=>{const f={i:S.nr++,s:s.id,von,bis,ok:true,grund:"",ohne:[]};S.fern.push(f);fernOk(f)},s.vor+" ist vom "+kurzDatum(von)+" bis "+kurzDatum(bis)+" als entschuldigt abwesend eingetragen.");zeichne()},s.vor+" "+s.nach+" abwesend")},
  fernDatum:d=>{const f=S.fern.find(f=>f.i==d.i),s=schueler(f.s);kalZeitraum(f.von,f.bis,(von,bis)=>{aendern(()=>{const f=S.fern.find(f=>f.i==d.i);f.von=von;f.bis=bis;if(f.ok)fernOk(f)},"Zeitraum geändert.");zeichne()},s.vor+" "+s.nach+" abwesend")},
  fernOk:d=>{aendern(()=>{const f=S.fern.find(f=>f.i==d.i);f.ok=!f.ok;fernOk(f)});zeichne()},
  fernWeg:d=>{aendern(()=>{S.fern=S.fern.filter(f=>f.i!=d.i)},"Abwesenheit gelöscht.");zeichne()},
  einUeb:()=>{einUebernehmen()}, einZu:()=>{ui.ein=null;zeichne()},
  kalZu:()=>{kal=null;kalZeichne()}, kalTag:d=>kalTag(d.d), kalTeil:d=>{kal.teil=d.t;if(kal[d.t])kal.m=kal[d.t].slice(0,7);kalZeichne(1)},
  kalMonat:d=>{const [j,m]=kal.m.split("-").map(Number),x=new Date(j,m-1+ +d.n,1,12);kal.m=x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0");kalZeichne();$(`#kal [data-a=kalMonat][data-n="${d.n}"]`).focus({preventScroll:true})},
  kalFertig:()=>{const {von,bis,fertig}=kal;kal=null;kalZeichne();fertig(von,bis)},
  archivZeig:d=>{ui.arch=ui.arch===d.i?null:d.i;zeichne()},
  archivWeg:d=>{T.archiv=T.archiv.filter(q=>q.i!==d.i);speichern();melde("Aus dem Archiv gelöscht.",1);zeichne()},
  archivExcel:()=>datei("Ted Archiv Endnoten.xlsx",excel([archivBlatt()]))||melde("Excel-Datei gespeichert. Sie ist nicht verschlüsselt.",1),
  fixStand:d=>{ui.stand=d.s;zeichne()}, fixZu:()=>{ui.stand=null;zeichne()},
  erledigt:d=>{const e=S.e.find(e=>e.i==d.i);aendern(()=>{if(e.erl)delete e.erl;else e.erl=heute()},e.erl?"Wieder offen.":"Erledigt.");zeichne()},
  mahnen:d=>{const k=d.g+"|"+d.sid,s=schueler(d.sid),war=S.mahn[k];aendern(()=>{if(war)delete S.mahn[k];else S.mahn[k]=heute()},s.vor+" "+s.nach+(war?": Mahnung zurückgenommen.":" ist gemahnt."));zeichne()},
  abschnitt:d=>{geheZu("noten");ui.zeig="noten";ui.berU=false;if(d.g)ui.g=d.g;ui.ber="z:"+d.z;ui.stand=null;zeichne(1)},
  laenge:d=>{const t=laengenTipps(ui.g)[d.i],w=t?.z.id===d.z&&t.wege[d.j];if(!w)return zeichne();aendern(()=>{for(const x of w.aend)Object.assign(reihe(x.id),x)},"Reihen angepasst.");zeichne()},
  lst:d=>{ui.lst=d.id;zeichne()},
  /* die Klasse schreibt während einer anderen Stunde bei mir: diese fällt aus */
  lstAus:d=>{aendern(()=>{(S.std[d.key]??={}).aus=true},gName(d.key.split("|")[0])+" fällt dort aus. Die Reihe verschiebt sich nach hinten.");zeichne()},
  /* zentrale Arbeit: gleicher Termin für die Parallelklassen */
  lstAuch:d=>{const l=S.lst.find(l=>l.id===d.id),G=rvParallel(l.g).filter(g=>!S.lst.some(q=>q.g===g&&q.art===l.art&&q.d===l.d));aendern(()=>{for(const g of G)S.lst.push({...structuredClone(l),id:"l"+S.nr++,g,r:undefined,ns:undefined,...(l.rg!==undefined?{rg:""}:{}),noten:{},uok:{},bok:{},hok:{}})},l.titel+" auch für "+G.map(gName).join(", ")+" geplant.");zeichne()},
  neueLst:d=>{ui.lz="";ui.menue=null;const h=heute(),A0=termine(ui.g).filter(t=>!t.aus),T0=schreibbar(ui.g,A0),T=T0.length?T0:A0,t=T.filter(t=>t.d<=h).at(-1)||T[0];aendern(()=>{const l={id:"l"+S.nr++,...lstBau(d.art,ui.g,t)};S.lst.push(l);ui.lst=l.id},d.art+" angelegt.");zeichne()},
  lstLoeschen:()=>{const l=aktLst();aendern(()=>{S.lst=S.lst.filter(x=>x!==l);S.notiz=S.notiz.filter(n=>!(n.a==="l"&&n.r===l.id));for(const k in S.std)if(S.std[k].lst===l.id)delete S.std[k].lst},l.titel+" gelöscht.");ui.lst=null;zeichne()},
  lstZu:d=>{const l=aktLst();aendern(()=>{l.zu=d.zu});zeichne()},
  grNeu:()=>{const l=aktLst();aendern(()=>{l.gn=(l.gn||0)+1});zeichne()},
  grWeg:d=>{const l=aktLst(),n=+d.n;aendern(()=>{const ohne=o=>{const t={};for(const i in o||{})if(+i!==n)t[i>n?i-1:i]=o[i];return t};for(const s in l.gr||{}){if(l.gr[s]===n)delete l.gr[s];else if(l.gr[s]>n)l.gr[s]--}l.gt=ohne(l.gt);l.gm=ohne(l.gm);l.gn--},"Gruppe entfernt, die Noten bleiben.");zeichne()},
  grPlan:()=>{const l=aktLst(),T=termine(l.g),t=T.filter(t=>t.d<=l.d).at(-1)||T[0];if(!t)return melde("Für diese Gruppe gibt es noch keinen Stundenplan.",1);
    const G=grTischeVon(t);aendern(()=>grAusTischen(l,G),G.length+" Tischgruppen vom "+kurzDatum(t.d)+" übernommen.");zeichne()},
  lstRueck:()=>{const l=aktLst();aendern(()=>{l.rg=heute()},"Zurückgegeben. Abgabe bis "+langDatum(plus(heute(),S.wert.frist-1)).slice(0,9));zeichne()},
  nachAn:()=>{const l=aktLst(),N=sch(l.g).filter(s=>!l.noten[s.id]&&!l.ns?.s[s.id]);aendern(()=>{l.ns??={s:{}};for(const s of N)l.ns.s[s.id]=1},N.length+" als Nachschreiber markiert.");zeichne()},
  nachWeg:d=>{const l=aktLst();aendern(()=>{delete l.ns.s[d.sid];if(!Object.keys(l.ns.s).length)delete l.ns},schueler(d.sid).vor+" schreibt nicht nach.");zeichne()},
  lstSchalter:d=>{const l=aktLst();aendern(()=>{l[d.f]=!l[d.f]});zeichne()},
  haken:(d,el)=>{const l=aktLst(),w=l[d.f]?.[d.sid];aendern(()=>{l[d.f]??={};if(w===2)delete l[d.f][d.sid];else l[d.f][d.sid]=w?2:1});el.outerHTML=hakenKnopf(l,d.f,schueler(d.sid));auffrischen()},
  alleHaken:d=>{const l=aktLst();aendern(()=>{l[d.f]??={};for(const s of offen(l,d.f))l[d.f][s.id]=1},d.f==="hok"?"Alle Hefter abgehakt.":"Alle mit Note abgehakt.");zeichne()},
  tipp:d=>{const e=document.activeElement;if(!e?.classList.contains("note"))return;e.value=d.n;weiter(e,1)},
  zumThema:d=>{geheZu("noten");ui.zeig="noten";ui.berU=false;ui.g=d.g;ui.ber="r:"+d.id;zeichne(1)},
  reiheWeg:d=>{const r=reihe(d.id);aendern(()=>{S.reihen=S.reihen.filter(x=>x!==r)},r.titel+" gelöscht."+rvAuch(r.g));zeichne()},
  impPruefen:()=>{ui.impOk=1;zeichne()},
  impFertig:()=>{const R=impLesen(ui.imp).filter(r=>!r.fehler);aendern(()=>{for(const r of R)for(const g of r.ziel)S.reihen.push({id:"r"+S.nr++,g:g.id,titel:r.titel,std:r.std,ab:r.ab})},"Reihen sind eingetragen und im Stundenplan verteilt.");ui.imp="";ui.impOk=0;zeichne()},
  kap:d=>{ui.kap=d.k;zeichne()}, pinsel:d=>{ui.pinsel=d.g;zeichne()},
  planFeld:d=>{aendern(()=>{const w=wocheUi(),da=x=>x.tag==d.tag&&x.std==d.std,alt=w.plan.find(da)?.g||(m=>m&&"#"+m.name)(w.sonst.find(da));
    for(const L of [w.plan,w.sonst]){const i=L.findIndex(da);if(i>=0)L.splice(i,1)}
    const q=ui.pinsel;if(!q||q===alt)return;const n={tag:+d.tag,std:+d.std};if(q[0]==="#")w.sonst.push({...n,name:q.slice(1)});else w.plan.push({...n,g:q})});zeichne()},
  wpWahl:d=>{ui.wp=d.ab;zeichne()},
  wpNeu:()=>{const h=heute(),hj=halbjahrStart();let ab=h<hj?hj:plus(montag(h<S.jahr.von?S.jahr.von:h),7);while(wochen().some(w=>w.ab===ab))ab=plus(montag(ab),7);if(ab>S.jahr.bis)return melde("Bis zum Ende des Schuljahres ist kein Platz mehr für einen weiteren Plan.",1);
    const v=structuredClone(wocheAm(ab));aendern(()=>S.spaeter.push({ab,plan:v.plan,sonst:v.sonst}),"Neuer Stundenplan als Kopie angelegt.");ui.wp=ab;zeichne()},
  wpWeg:()=>{const w=wocheUi();if(w.erster)return;aendern(()=>{S.spaeter=S.spaeter.filter(x=>x!==w)},"Stundenplan gelöscht. Es gilt wieder der vorige.");ui.wp=null;zeichne()},
  wpLeer:()=>{const w=wocheUi();aendern(()=>{w.plan.length=0;w.sonst.length=0},"Alle Stunden geleert.");zeichne()},
  markeNeu:()=>{const n=$("#eig").value.trim();if(!n)return melde("Trage zuerst einen Namen ein.",1);ui.pinsel="#"+(marken2().find(m=>m.toLowerCase()===n.toLowerCase())||n);zeichne();melde("Tippe jetzt im Plan auf die Stunden für „"+ui.pinsel.slice(1)+"“.",1)},
  klasseWeg:d=>{const k=klasse(d.id);aendern(()=>{const G=S.gruppen.filter(g=>g.kl===k.id).map(g=>g.id),weg=x=>!G.includes(x.g),R=S.reihen.filter(r=>!weg(r)).map(r=>r.id),bleibt=s=>S.klassen.find(q=>q!==k&&q.mit?.includes(s.id));
    /* wer noch in einem Kurs ist, zieht dorthin um */
    const ids=new Set(k.schueler.filter(s=>!bleibt(s)).map(s=>s.id));for(const s of k.schueler){const q=bleibt(s);if(q){q.mit=q.mit.filter(x=>x!==s.id);q.schueler.push(s);if(!k.kurs)s.kl=k.name}}S.klassen=S.klassen.filter(x=>x!==k);S.gruppen=S.gruppen.filter(g=>g.kl!==k.id);for(const f of ["plan","reihen","e","lst"])S[f]=S[f].filter(weg);S.plaene=S.plaene.filter(p=>p.kl!==k.id);S.notiz=S.notiz.filter(n=>!ids.has(n.s)&&!G.includes(n.g));for(const w of S.spaeter)w.plan=w.plan.filter(weg);for(const s in S.std)if(G.includes(s.split("|")[0]))delete S.std[s];for(const m in S.mahn)if(G.includes(m.split("|")[0]))delete S.mahn[m];for(const f in S.fest)if(G.includes(f.split("@")[1]))delete S.fest[f];for(const n in S.noten)if(ids.has(n.split("|")[2])||R.includes(n.split("|")[1])||G.includes(n.split("|")[1].split("@")[1]))delete S.noten[n]},(k.kurs?"Kurs ":"Klasse ")+k.name+" gelöscht.");ui.pinsel=null;zeichne()},
  ffAuf:d=>{ui.ff=ui.ff===d.fach?null:d.fach;zeichne()},
  ffSetz:d=>{aendern(()=>{(S.fachFarbe??={})[d.fach]=d.f});zeichne()},
  nfFarbe:d=>{ui.nf={n:$("#nf-name").value,s:$("#nf-s").value,f:d.f};zeichne()},
  fachStd:d=>{const x=FACHFARBEN.find(x=>x[0]===d.f);aendern(()=>{S.gewicht[x[2]]=x[3];(S.fachFarbe??={})[x[2]]=x[0]},fachKurz(x[2])+" hinzugefügt.");zeichne()},
  fachNeu:()=>{const n=$("#nf-name").value.trim(),s=$("#nf-s").value;if(!n)return melde("Trage zuerst den Namen des Fachs ein.",1);if(faecher().includes(gleichesFach(n)))return melde("Dieses Fach gibt es schon.",1);if(s===""||+s<0||+s>100)return melde("Schriftlich muss zwischen 0 und 100 % liegen.",1);const fa=ui.nf?.f||ahnlich(n)?.[0]||freieFarbe();ui.nf=null;aendern(()=>{S.gewicht[n]=Math.round(+s);(S.fachFarbe??={})[n]=fa},n+" hinzugefügt.");zeichne()},
  fachWeg:d=>{aendern(()=>{delete S.gewicht[d.fach];delete S.teil[d.fach];if(S.fachFarbe)delete S.fachFarbe[d.fach]},d.fach+" entfernt.");zeichne()},
  gruppeWeg:d=>{const n=gName(d.id);if(!gruppeLeer(d.id))return;aendern(()=>{S.gruppen=S.gruppen.filter(g=>g.id!==d.id)},n+" entfernt.");zeichne()},
  klasseNeu:()=>{const n=$("#nk-name").value.trim(),f=[...new Set([...$$("[data-nf]:checked").map(x=>x.dataset.nf),gleichesFach($("#nk-x").value.trim())].filter(Boolean))];
    if(!n||!f.length) return melde("Bitte Klasse und mindestens ein Fach angeben."); if(S.klassen.some(k=>k.name===n)) return melde("Die Klasse "+n+" gibt es schon.");
    const liste=$("#nk-liste").value.split(/\r?\n/).map(z=>z.trim()).filter(Boolean);
    aendern(()=>{for(const x of f)S.gewicht[x]??=50;const id="k"+S.nr++;S.klassen.push({id,name:n,schueler:liste.map(z=>({id:"s"+S.nr++,...nameAus(z)})).sort(nachName)});for(const x of f)S.gruppen.push({id:"g"+S.nr++,kl:id,fach:x,raum:""})},"Klasse "+n+" angelegt. Trage jetzt den Stundenplan ein.");zeichne()},
  einVorlage:d=>{const k=d.w==="kurs";datei(`Ted Vorlage ${k?"Kurs":"Klassen"}.xlsx`,einVorlage(k));melde("Vorlage gespeichert. Ausfüllen, speichern und mit „Datei wählen“ einlesen.",1)},
  reihenVorlage:()=>{datei("Ted Vorlage Reihen.xlsx",reihenVorlage());melde("Vorlage gespeichert. Ausfüllen, speichern und mit „Datei öffnen“ einlesen.",1)},
  einArt:d=>{ui.ein.art=d.w;einVorwahl();zeichne()},
  kursNeu:()=>{const n=$("#nu-name").value.trim(),f=$("#nu-fach").value||kursFach(n);
    if(!n) return melde("Trage zuerst den Namen des Kurses ein, z. B. 09TC.",1); if(!f) return melde("Wähle zuerst das Fach aus.",1);
    if(S.klassen.some(k=>k.name.toLowerCase()===n.toLowerCase())) return melde(n+" gibt es schon.",1);
    const Z=$("#nu-liste").value.split(/\r?\n/).map(z=>z.trim()).filter(Boolean);
    aendern(()=>{const k=kursAnlegen(n,f);for(const z of Z)kursDazu(k,kursZeile(z));S.klassen.sort(klFolge);ui.klOffen=k.id},"Kurs "+n+" in "+fachKurz(f)+" angelegt."+(Z.length?"":" Wähle jetzt die Schüler aus."));zeichne();$("#kl-"+ui.klOffen)?.scrollIntoView({block:"start"})},
  kursMit:d=>{const s=schueler(d.sid),k=klasse(d.kl);aendern(()=>kursDazu(k,{alt:s}),s.vor+" "+s.nach+" ist jetzt im Kurs "+k.name+".");zeichne()},
  kursAlle:d=>{const k=klasse(d.kl),q=klasse(d.aus);aendern(()=>{for(const s of q.schueler)kursDazu(k,{alt:s})},"Alle aus "+q.name+" sind jetzt im Kurs "+k.name+".");zeichne()},
  klOffen:d=>{ui.klOffen=ui.klOffen===d.id?null:d.id;ui.sName=ui.sAn=null;zeichne()},
  sGs:d=>{aendern(()=>{const s=schueler(d.sid);if(s.gs===d.g)delete s.gs;else s.gs=d.g});zeichne()},
  sWahl:d=>{ui.sAn=ui.sAn===d.sid?null:d.sid;ui.sName=null;zeichne()},
  sName:d=>{ui.sName=d.sid;ui.sAn=null;zeichne();const i=$(".sl input");i.focus();i.select()},
  schuelerNeu:d=>{const v=$("#ns-"+d.kl).value.trim();if(!v)return;if(klasse(d.kl).kurs){aendern(()=>kursDazu(klasse(d.kl),kursZeile(v)),v+" hinzugefügt.");return zeichne()}aendern(()=>{const k=klasse(d.kl);k.schueler.push({id:"s"+S.nr++,...nameAus(v)});k.schueler.sort(nachName)},v+" hinzugefügt.");zeichne()},
  schuelerWeg:d=>{const s=schueler(d.sid);
    /* aus dem Kurs nehmen: in der Klasse bleibt alles */
    if(klasse(d.kl).kurs&&klasse(d.kl).mit?.includes(s.id)){aendern(()=>{const k=klasse(d.kl),G=S.gruppen.filter(g=>g.kl===k.id).map(g=>g.id);k.mit=k.mit.filter(x=>x!==s.id);S.e=S.e.filter(e=>e.s!==s.id||!G.includes(e.g));for(const g of G)delete S.mahn[g+"|"+s.id]},s.vor+" "+s.nach+" ist nicht mehr im Kurs.");ui.sAn=null;return zeichne()}
    aendern(()=>{const k=klasse(d.kl);k.schueler=k.schueler.filter(x=>x!==s);for(const q of S.klassen)if(q.mit)q.mit=q.mit.filter(x=>x!==s.id);S.e=S.e.filter(e=>e.s!==s.id);S.fern=S.fern.filter(f=>f.s!==s.id);S.notiz=S.notiz.filter(n=>n.s!==s.id);for(const m in S.mahn)if(m.endsWith("|"+s.id))delete S.mahn[m];for(const f in S.fest)for(const x of S.fest[f])delete x.z[s.id]},s.vor+" "+s.nach+" gelöscht.");zeichne()},
  zrWeg:d=>{aendern(()=>{S.zeitraeume=S.zeitraeume.filter(z=>z.id!==d.id)},"Zeitraum gelöscht.");zeichne()},
  zrNeu:()=>{aendern(()=>S.zeitraeume.push({id:"x"+S.nr++,name:"Neuer Zeitraum",von:S.jahr.von,bis:S.jahr.bis}));zeichne()},
  freiWeg:d=>{aendern(()=>S.frei.splice(+d.i,1),"Freier Tag gelöscht.");zeichne()},
  freiNeu:()=>{aendern(()=>S.frei.push({name:"Beweglicher Ferientag",von:"2027-02-08",bis:"2027-02-08"}));zeichne()},
  auto:d=>autoWahl(d.art),
  autoNochmal:async()=>{await autoErlauben();await autoSichern();if(!auto.fehler)melde("Gesichert.",1);zeichne()},
  sichern:async()=>{T.sicherung=heute();await speichern();datei(`Ted Sicherung ${heute()}.ted`,new Blob([JSON.stringify(await verschluesseln(T))],{type:"application/octet-stream"}));zeichne()},
  testklasse:()=>{if(testDa())return;aendern(()=>{ui.g=testklasse()},"Testklasse 9a Mathe ist angelegt.");geheZu("noten");zeichne(1)},
  beispiel:()=>{jahrPruefen();if(!beispielGeht())return;if(T.aktiv===jahrName(jahrStart()))rueck.push({s:JSON.stringify(S),o:ortJetzt()});else{rueck=[];ui.g=null}beispielJahre(S);speichern();ui.key=ui.ber=ui.lst=ui.pinsel=null;melde("Beispieldaten für "+T.aktiv+" geladen, deine Termine sind geblieben.");zeichne()},
  leeren:()=>{jahrPruefen();auto.datei="";auto.tag="";rueck.push({s:JSON.stringify(S),o:ortJetzt()});const alt=S;S=leererStand();for(const f of ["thema","drehen","jahr","zeiten","nStd","eck","zeitraeume","frei","tage","zaehlt","wert","gewicht","fachFarbe","teil","skala"])S[f]=alt[f];speichern();ui.key=ui.g=ui.ber=ui.lst=ui.pinsel=null;ui.kap="klassen";melde("Alles geleert.");zeichne()},
  thema:d=>{S.thema=d.t;speichern();zeichne()},
  gross:d=>{vergroessern(+d.n);zeichne()}, bewegt:d=>{bewegung(d.w==="1");zeichne()}, zeilen:d=>{zeilenfarbe(d.w==="1");zeichne()}
};
function notizAuf(){zeichne();const t=$("#nzx");t.focus();t.setSelectionRange(t.value.length,t.value.length)}
const nameAus=z=>{const t=z.includes(",")||z.includes(";")||z.includes("\t")?z.split(/[,;\t]/).map(x=>x.trim()):z.split(/\s+/).reverse();return {nach:t[0],vor:t.slice(1).join(" ")||"–"}};
const nachName=(a,b)=>(a.nach+a.vor).localeCompare(b.nach+b.vor,"de");

const C={
  nachFeld:el=>{const l=aktLst(),f=el.dataset.f;aendern(()=>{if(!el.value){delete l.ns[f];if(f==="d")delete l.ns.std}else l.ns[f]=f==="std"?+el.value:el.value})},
  nzStd:el=>{const k=el.dataset.key,f=el.dataset.f,x=el.value.trim().replace(/\s*\n\s*/g," · ");aendern(()=>{const i=S.std[k]??={};if(x===(f==="th"&&stdLst(terminAus(k))?.th||""))delete i[f];else i[f]=x},"Gespeichert.");el.value=x;return 1},
  stundenHa:el=>{aendern(()=>{const i=S.std[ui.key]??={},x=el.value.trim();if(x)i.ha=x;else delete i.ha});return 1},
  planTh:el=>{ui.entwurf.thema=el.value;return 1},
  stundenThema:el=>{aendern(()=>{const i=S.std[ui.key]??={},x=el.value.trim();if(x===(stdLst(terminAus(ui.key))?.th||""))delete i.th;else i.th=x});return 1},
  stundenLst:el=>{const t=terminAus(ui.key),[a,art]=el.value.split(":");aendern(()=>{const i=S.std[t.key]??={};if(a==="neu"){const l={id:"l"+S.nr++,...lstBau(art,t.g,t)};S.lst.push(l);i.lst=l.id}else i.lst=a},a==="neu"?art+" angelegt und mit dieser Stunde verknüpft.":a==="-"?"Keine Leistung in dieser Stunde.":"Mit dieser Stunde verknüpft.")},
  stundenNotiz:(el)=>{aendern(()=>{(S.std[ui.key]??={}).notiz=el.value});return 1},
  planWahl:el=>{const t=terminAus(ui.key);aendern(()=>{const i=S.std[t.key]??={};if(standardPlan(t)?.id===el.value)delete i.plan;else i.plan=el.value},"Sitzplan für diese Stunde gewechselt.")},
  mahnDatum:el=>{if(el.value)aendern(()=>{S.mahn[el.dataset.g+"|"+el.dataset.sid]=el.value})},
  planName:el=>{ui.entwurf.name=el.value;return 1},
  endn:el=>{S.endn=+el.value;speichern()},
  ber:el=>{ui.stand=null;ui.berU=false;if(el.value==="u:"&&ui.ber!=="u:")ui.berVor=ui.ber;if(el.value==="4w")return A.vierWochen();if(el.value==="f+"){const B=bereich();return kalZeitraum(B.von,B.bis,(v,w)=>{ui.von=v;ui.bis=w;ui.ber="f:";zeichne(1)})}ui.ber=el.value},
  kind:el=>{if(!ui.kind)ui.kt="ueb";ui.kbn="";ui.kind=el.value||null;if(!ui.kind)ui.kb=null}, kz:el=>{ui.kz=el.value}, kf:el=>{ui.kf=el.value}, kStunde:el=>{ui.key=el.value}, nf:el=>{ui.nf=el.value},
  aj:el=>{ui.aj=el.value}, ak:el=>{ui.ak=el.value},
  lz:el=>{ui.lz=el.value;ui.lst=null}, oz:el=>{ui.oz=el.value}, mf:el=>{ui.mf=el.value}, ot:el=>{ui.ot=el.value}, sf:el=>{ui.sf=el.value},
  wert:el=>{const n=Math.round(+el.value);if(el.value===""||!(n>=+el.min&&n<=+el.max))return melde("Erlaubt sind "+el.min+" bis "+el.max+".",1);aendern(()=>{S.wert[el.dataset.f]=n})},
  filter:el=>{ui.filter=el.value},
  grThema:el=>{if(el.dataset.l==="neu"&&!el.value.trim())return 1;const neu=el.dataset.l==="neu"&&grAnlegen(),l=S.lst.find(l=>l.id===el.dataset.l);aendern(()=>{(l.gt??={})[el.dataset.n]=el.value.trim()});if(neu)rueck.pop();return 1},
  grLst:el=>{const v=el.value;ui.grl=v;ui.pop=null;if(v!=="neu")aendern(()=>{(S.std[ui.key]??={}).lst=v},"Mit dieser Stunde verknüpft.")},
  grWechsel:el=>{const neu=el.dataset.l==="neu"&&grAnlegen(),l=S.lst.find(l=>l.id===el.dataset.l);aendern(()=>grSetz(l,el.dataset.sid,+el.value||0),schueler(el.dataset.sid).vor+(el.value?" ist jetzt in Gruppe "+el.value+".":" ist in keiner Gruppe."));if(neu)rueck.pop()},
  lstFeld:el=>{const l=S.lst.find(l=>l.id===el.dataset.id)||aktLst(),f=el.dataset.f;if(!el.dataset.id)ui.lst=l.id;if(f==="d"||f==="std"||f==="len"){if(f==="d"&&!el.value)return;return lstTermin(l,f,el.value)}if((f==="d"||f==="von")&&!el.value)return;aendern(()=>{if(f==="gew"){if(el.value==="")delete l.gew;else l.gew=+el.value}else{if(f==="titel"&&l.th)l.th=el.value;if(f==="von"&&el.value>l.d)l.d=el.value;l[f]=el.value;if(l.von>=l.d)delete l.von}});if(f==="titel"){auffrischen();return 1}},
  fern:el=>{aendern(()=>{S.fern.find(f=>f.i==el.dataset.i).grund=el.value.trim()});return 1},
  einDatei:el=>{if(el.files[0])einDatei(el.files[0]);return 1},
  einSp:el=>{ui.ein.sp[el.dataset.f]=+el.value;einVorwahl()}, einName:el=>{ui.ein.ohneKl=el.value.trim();if(ui.ein.art==="kurs")ui.ein.kursFach=kursFach(ui.ein.ohneKl)||ui.ein.kursFach;einVorwahl()}, einKursFach:el=>{ui.ein.kursFach=el.value},
  einKl:el=>{ui.ein.wahl[el.dataset.kl]=el.checked}, einFach:el=>{ui.ein.fach[el.dataset.f]=el.checked},
  sGeb:el=>{const v=el.value.trim(),d=einGeb(v);if((d||"")===(schueler(el.dataset.sid).geb||"")&&(d||!v))return;if(v&&!d){melde("Bitte als TT.MM.JJJJ eingeben, z. B. 24.05.2011.",1);return 1}aendern(()=>{const s=schueler(el.dataset.sid);if(d)s.geb=d;else delete s.geb},d?"Geburtstag gespeichert.":"Geburtstag entfernt.")},
  sName:el=>{const v=el.value.trim(),s=schueler(el.dataset.sid);ui.sName=null;if(!v||!s)return;const n=nameAus(v);if(n.nach===s.nach&&n.vor===s.vor)return;
    aendern(()=>{const s=schueler(el.dataset.sid);Object.assign(s,n);S.klassen.find(k=>k.schueler.includes(s)).schueler.sort(nachName)},"Name geändert: "+n.nach+", "+n.vor+".")},
  imp:el=>{ui.imp=el.value;ui.impOk=0;return 1},
  impDatei:async el=>{const b=await el.files[0].arrayBuffer(), k=new Uint8Array(b.slice(0,2));
    if(k[0]===0x50&&k[1]===0x4B||k[0]===0xD0&&k[1]===0xCF){try{ui.imp=await reihenAus(b);ui.impOk=1}catch(e){melde(/Excel|Datei/.test(e.message)?e.message:"Die Datei konnte nicht gelesen werden.",1)}return zeichne()}
    let t=new TextDecoder().decode(b);if(t.includes("\ufffd"))t=new TextDecoder("windows-1252").decode(b);ui.imp=t.replace(/^\ufeff/,"");ui.impOk=1;zeichne()},
  gr:el=>{const g=gruppe(el.dataset.id),f=el.dataset.f;aendern(()=>{g[f]=el.value})},
  wpAb:el=>{const w=wocheUi(),n=el.value;if(!n||w.erster||n===w.ab)return;if(n<=S.jahr.von||n>S.jahr.bis)return melde("Der Tag muss im Schuljahr liegen.",1);if(wochen().some(x=>x.ab===n))return melde("Ab diesem Tag gilt schon ein anderer Plan.",1);aendern(()=>{w.ab=n},"Gilt jetzt ab "+langDatum(n)+".");ui.wp=n},
  nStd:el=>{const n=+el.value,voll=Math.max(0,...alleStd().map(p=>p.std));if(n<voll)return melde("In der "+voll+". Stunde steht noch etwas. Leere sie zuerst.",1);
    aendern(()=>{S.nStd=n;while(S.zeiten.length<n){const e=S.zeiten.at(-1)[1]||"08:00",m=Math.min(1439,+e.slice(0,2)*60+ +e.slice(3)+45);S.zeiten.push([e,String(Math.floor(m/60)).padStart(2,"0")+":"+String(m%60).padStart(2,"0")])}})},
  zeit:el=>{aendern(()=>{S.zeiten[el.dataset.i][el.dataset.j]=el.value});return 1},
  jahr:el=>{const f=el.dataset.f,v=el.value;if(v)utMach(()=>{S.jahr[f]=v},"",1)},
  eck:el=>{const f=el.dataset.f,v=el.value;if(!v&&f==="hz")return;utMach(()=>{S.eck[f]=v},"Abschnitte sind neu berechnet.",1)},
  springe:el=>{if(el.value[0]==="j"){A.jahrWahl({j:el.value.slice(1)});return}if(el.value)ui.w=montag(el.value)},
  zr:el=>{if(el.value)aendern(()=>{S.zeitraeume.find(z=>z.id===el.dataset.id)[el.dataset.f]=el.value})},
  frei:el=>{aendern(()=>{const f=S.frei[el.dataset.i];f[el.dataset.f]=el.value;if(f.bis<f.von)f.bis=f.von})},
  wieder:async el=>{try{ui.box=await liesDatei(el.files[0]);zeichne();$("#wpw").focus()}catch(e){melde("Das ist keine Sicherung von Ted.",1)}},
  skala:el=>{const v=+el.value,f=el.dataset.f;if(f==="null"?v>=2&&v<=5:v>=10&&v<=100)aendern(()=>{S.skala[f]=v})},
  teil:el=>{aendern(()=>{(S.teil[el.dataset.fach]??={})[el.dataset.f]=+el.value})},
  fachDazu:el=>{if(el.value)aendern(()=>{S.gruppen.push({id:"g"+S.nr++,kl:el.dataset.kl,fach:el.value,raum:""})},el.value+" hinzugefügt. Trage jetzt den Stundenplan ein.")},
  gewicht:el=>{aendern(()=>{S.gewicht[el.dataset.fach]=Math.max(0,Math.min(100,+el.value||0))})},
  abglDatei:el=>{const f=el.files[0];el.value="";if(f)abglHolen(f);return 1},
  sperre:el=>{T.sperre=Math.max(0,Math.min(600,+el.value||0));speichern();return 1},
  tag:el=>{if(el.value)aendern(()=>{S.tage[el.dataset.i][el.dataset.f]=el.value})}
};

/* ---------- Ereignisse ---------- */
/* Löschen fragt nach: das erste Antippen ändert nur den Knopf, das zweite löscht */
/* im laufenden Schuljahr immer; im August auch aus dem alten Beispieljahr heraus, solange es das neue Schuljahr noch nicht gibt */
const beispielGeht=()=>{const n=jahrName(jahrStart());return T.aktiv===n||!T.jahre[n]&&istDemo(S)};
const FRAGT=["fernWeg","fix","fixAuf","endAendern","endFrei","nzWeg","archivWeg","loeschE","lstLoeschen","grWeg","reiheWeg","klasseWeg","gruppeWeg","schuelerWeg","zrWeg","freiWeg","tagWeg","fachWeg","wpWeg","wpLeer","leeren","beispiel"];
/* was beim ersten Antippen dazu gemeldet wird; gibt die Funktion false zurück, entfällt die Rückfrage */
const HINWEIS={
  fix:()=>{const B=bereich(),n=sch(ui.g).filter(s=>!note("z",B.id+"@"+ui.g,s.id,"e")).length;if(n===sch(ui.g).length)return false;melde((n?n+" Schüler ohne Endnote. ":"")+"Nach dem Freigeben sind die Endnoten gesperrt.",1)},
  fixAuf:()=>melde("Diese Endnoten sind freigegeben. Wirklich wieder ändern?",1),
  endAendern:()=>melde("Diese Endnoten sind freigegeben. Wirklich wieder ändern?",1),
  endFrei:d=>{const {n,alle}=endStand(d.z,ui.g);if(!n)return false;melde((n<alle?(alle-n)+" Schüler ohne Endnote. ":"")+"Nach dem Freigeben sind die Endnoten gesperrt.",1)}
};
let frage=null;
function frageZu(){if(!frage)return;clearTimeout(frage.zeit);frage.el.innerHTML=frage.text;frage.el.classList.remove("frage");frage=null}
document.addEventListener("click",ev=>{
  const el=ev.target.closest("[data-a]"), a=el?.dataset.a;
  if(frage&&frage.el!==el) frageZu();
  if(!el||el.disabled||!A[a]) return;
  if(FRAGT.includes(a)&&!frage&&HINWEIS[a]?.(el.dataset)!==false){frage={el,text:el.innerHTML,zeit:setTimeout(frageZu,5000)};el.style.minWidth=el.offsetWidth+"px";el.textContent="Nochmal tippen";el.classList.add("frage");return}
  if(frage){clearTimeout(frage.zeit);frage=null}
  A[a](el.dataset,el,ev);
});
document.addEventListener("change",ev=>{
  const el=ev.target; if(el.classList.contains("note")) return notenEingabe(el);
  const f=C[el.dataset.c]; if(!f) return; const r=f(el); if(r===1&&S&&$(".rueck")) $(".rueck").disabled=!kannZurueck(); if(r!==1&&!(r instanceof Promise)) setTimeout(()=>zeichne(),el.tagName==="SELECT"?0:150);
});
/* die Gruppenarbeit entsteht mit der ersten Eingabe im Sitzplan; Rückgängig nimmt beides zusammen zurück */
function lstTermin(l,f,w){
  const vor=termine(l.g).filter(t=>t.zus&&lstPasst(l,t)).map(t=>t.key), alt=reiheAm(l.g,l.d), auto=alt&&l.titel===l.art+" "+alt.titel&&!l.r;
  aendern(()=>{
    if(f==="d"){for(const k in S.std)if(S.std[k].lst===l.id)delete S.std[k].lst;l.d=w;if(l.von>=l.d)delete l.von}
    else if(f==="std"){if(w)l.std=+w;else{delete l.std;delete l.len}} else if(+w>1)l.len=+w; else delete l.len;
    neuRechnen(); const r=auto&&reiheAm(l.g,l.d); if(r)l.titel=l.art+" "+r.titel;
    /* Thema, Notiz und Einträge der zusätzlichen Stunde ziehen mit um */
    const n=termine(l.g).find(t=>t.zus&&lstPasst(l,t)), a=vor[0];
    if(a&&n&&a!==n.key&&!terminAus(a)){if(S.std[a]&&!S.std[n.key]){S.std[n.key]=S.std[a];delete S.std[a]}const [,d,t]=a.split("|");for(const e of S.e)if(e.g===l.g&&e.d===d&&String(e.t)===t){e.d=n.d;e.t=n.std}}
  },(l.titel+": "+(f==="d"?langDatum(w):langDatum(l.d)).slice(0,9)+(f==="std"&&w?", "+w+". Stunde":l.std&&f!=="std"?", "+lstStd({...l,len:f==="len"?+w:l.len}).slice(0,-5)+". Stunde":"")).replace(/\.$/,"")+".");
}
function grAnlegen(){
  const t=terminAus(ui.key), l={...grAkt(t),id:"l"+S.nr}; aendern(()=>{S.nr++;S.lst.push(l);(S.std[t.key]??={}).lst=l.id}); ui.grl=l.id;
  for(const e of $$('[data-l="neu"]')) e.dataset.l=l.id;
  for(const f of ["gnote","lnote"]) for(const e of $$(`[data-${f}^="neu|"]`)) e.dataset[f]=e.dataset[f].replace("neu",l.id);
  const o=$('.grl option[value="neu"]'); if(o){o.value=l.id;o.textContent=l.titel+" · "+lstDatum(l)} return l;
}
function notenEingabe(el){
  if(/^neu\|/.test(el.dataset.gnote||el.dataset.lnote||"")&&notenText(el.value)){grAnlegen();const ok=notenEingabe(el);rueck.pop();melde("Gruppenarbeit angelegt. Sie steht auch in Schriftliches.");return ok}
  const n=notenText(el.value); if(n===null){el.classList.add("falsch");melde("Erlaubt sind 1+ bis 6 und n für „nicht vorhanden“.",1);return false}
  el.classList.remove("falsch"); el.value=zeigNote(n);
  if(el.dataset.note){const k=el.dataset.note;if((S.noten[k]||"")===n)return true;aendern(()=>{if(n)S.noten[k]=n;else delete S.noten[k]})}
  else if(el.dataset.gnote){const [id,i]=el.dataset.gnote.split("|"),l=S.lst.find(l=>l.id===id),M=grMit(l,+i);if(grNote(l,+i)===n)return true;
    if(!M.length){el.value="";melde("In dieser Gruppe ist noch niemand.",1);return false}
    const alt=grNote(l,+i),mit=M.filter(s=>!l.ge?.[s.id]&&(l.noten[s.id]||"")===alt||!l.noten[s.id]);
    /* wer eine eigene Note hat, behält sie */
    aendern(()=>{l.gm??={};if(n)l.gm[i]=n;else delete l.gm[i];for(const s of M)if(!mit.includes(s))(l.ge??={})[s.id]=1;for(const s of mit)if(n)l.noten[s.id]=n;else delete l.noten[s.id]});for(const s of M){const x=$(`[data-lnote="${CSS.escape(id+"|"+s.id)}"]`);if(x)x.value=zeigNote(l.noten[s.id]);grStand(l,s.id)}}
  else{const [id,sid]=el.dataset.lnote.split("|"),l=S.lst.find(l=>l.id===id),i=l.gr?.[sid],ga=i&&l.gm?.[i]||"",neu=el.dataset.eigen&&!n?ga:n;if((l.noten[sid]||"")===neu&&(!l.ge?.[sid]||neu!==ga))return true;
    /* gleich der Gruppennote oder leer: keine eigene Note mehr */
    aendern(()=>{if(neu)l.noten[sid]=neu;else delete l.noten[sid];if(neu&&ga&&neu!==ga)(l.ge??={})[sid]=1;else if(l.ge)delete l.ge[sid]});const x=i&&$(`[data-gnote="${CSS.escape(id+"|"+i)}"]`);if(x)x.value=zeigNote(grNote(l,i));grStand(l,sid)}
  auffrischen(); return true;
}
/* Hinweis „eigene“ und Schriftstärke nachziehen, ohne die Liste neu zu zeichnen */
function grStand(l,sid){const x=$(`[data-lnote="${CSS.escape(l.id+"|"+sid)}"]`),e=grEigen(l,sid);if(!x||!l.gr?.[sid]||x.dataset.eigen)return;x.classList.toggle("wieg",!e);const h=x.parentNode.querySelector(".eig");if(h)h.textContent=e?"eigene":""}
/* Endnoten aus Excel einfügen: Zeilen gehen nach unten, Spalten nach rechts */
document.addEventListener("paste",ev=>{
  const el=ev.target, t=ev.clipboardData?.getData("text/plain").replace(/[\r\n]+$/,"")||""; if(!el.dataset?.note||!el.classList.contains("note")||!/[\t\n]/.test(t)) return;
  ev.preventDefault();
  const a=$$(`input.note[data-spalte="${CSS.escape(el.dataset.spalte)}"]`), ab=a.indexOf(el), Z=t.split(/\r?\n/), neu=[]; let falsch=Math.max(0,Z.length-(a.length-ab));
  Z.forEach((z,i)=>{const s=a[ab+i]; if(!s) return; const R=$$("input.note",s.closest("tr")), j=R.indexOf(s);
    z.split("\t").forEach((w,q)=>{w=w.trim();if(!w||!R[j+q]?.dataset.note)return;const n=notenText(w);if(n===null)falsch++;else neu.push([R[j+q].dataset.note,n])})});
  if(!neu.length) return melde("Darin sind keine Noten, die Ted kennt.",1);
  aendern(()=>{for(const [k,n] of neu)if(n)S.noten[k]=n;else delete S.noten[k]},neu.length+" Noten eingefügt"+(falsch?", "+falsch+" nicht erkannt":"")+". Prüfe, ob die Reihenfolge der Namen stimmt."); zeichne();
});
/* Name einer Schülerliste: Escape bricht ab, ohne Änderung wird aus dem Feld wieder der Name */
document.addEventListener("keydown",ev=>{const el=ev.target;if(el.dataset?.c==="sName"&&ev.key==="Escape"){el.value=el.defaultValue;el.blur()}});
document.addEventListener("focusout",ev=>{const el=ev.target,s=el.dataset?.c==="sName"&&schueler(el.dataset.sid);if(s&&el.value===el.defaultValue)setTimeout(()=>{if(el.isConnected&&document.activeElement!==el){ui.sName=null;el.outerHTML=nameKnopf(s)}},0)});
/* stehen: am Ende der Liste im Feld bleiben, damit noch ein + oder − folgen kann */
function weiter(el,n,stehen){
  if(!notenEingabe(el)) return; letzte=null;
  const a=$$(`input.note[data-spalte="${CSS.escape(el.dataset.spalte)}"]`).filter(x=>x===el||!x.closest("tr")?.hidden&&!x.closest("tr.weg")), z=a[a.indexOf(el)+n];
  if(z){z.focus();z.select()}else if(!stehen) el.blur();
  if(ui.v==="schrift"&&ui.sf==="ohne"&&el.value&&el.dataset.lnote){if(z)el.closest("tr").hidden=true;else if(!stehen)setTimeout(()=>zeichne(),0)}
  return z;
}
/* Schriftliches: sofort zum nächsten Schüler; ein danach getipptes + oder − gehört noch zur vorigen Note */
let letzte=null; document.addEventListener("pointerdown",()=>{letzte=null});
document.addEventListener("input",ev=>{if(ev.target.id==="hsuche")histFiltern()});
document.addEventListener("input",ev=>{
  const el=ev.target; if(!(el.dataset?.lnote||el.dataset?.gnote)||!el.classList.contains("note")||/^delete/.test(ev.inputType||"")) return;
  const w=el.value.trim().replace("−","-");
  if(/^[+-]$/.test(w)&&letzte?.n&&letzte.z===el){
    const v=letzte.el, n=notenText(letzte.n+w); letzte={el:v,z:el,n:""};
    const [id,x]=(el.dataset.lnote||el.dataset.gnote).split("|"), l=S.lst.find(l=>l.id===id); el.value=zeigNote(el.dataset.lnote?l.noten[x]:grNote(l,+x)); el.select();
    if(n){v.value=n;notenEingabe(v)} else melde("Diese Note gibt es nicht.",1);
    return;
  }
  if(/^([1-6]|[1-6][+-]|n)$/i.test(w)&&notenText(w)!==null){const z=weiter(el,1,w.length===1&&w!=="n");if(z)letzte={el,z,n:/^[1-6]$/.test(w)?w:""}}
});
document.addEventListener("focusin",ev=>{
  if(!ev.target.classList?.contains("note")) return; ev.target.select();
  if(!$("#leiste").innerHTML) $("#leiste").innerHTML=NOTEN.map(([n])=>kn("tipp",zeigNote(n),{n})).join("")+kn("tipp","n. v.",{n:"n.v."},"w")+kn("tipp","Leeren",{n:""},"w");
  const r=ev.target.getBoundingClientRect(); const z=zoom(),u=(r.bottom-innerHeight)/z; if(u>-130) $(".feld").scrollBy(0,u+190);
});
document.addEventListener("focusout",()=>setTimeout(()=>{if(!document.activeElement?.classList.contains("note"))$("#leiste").innerHTML=""},120));
$("#leiste").addEventListener("pointerdown",ev=>ev.preventDefault()); $("#leiste").addEventListener("mousedown",ev=>ev.preventDefault());
document.addEventListener("keydown",ev=>{
  const el=ev.target;
  if(el.classList?.contains("note")){if(ev.key==="Enter"||ev.key==="ArrowDown"){ev.preventDefault();/* gleich nach dem automatischen Sprung: nicht noch einen weiter */if(ev.key==="Enter"&&letzte?.z===el)letzte=null;else weiter(el,1)}else if(ev.key==="ArrowUp"){ev.preventDefault();weiter(el,-1)}}
  if(ev.key==="Escape"){if($("#wneu"))A.wasNeuZu();else if(S&&ui.nz)A.nzOk();else if(S&&(ui.pf||ui.pz)){ui.pf=ui.pz=null;zeichne()}else if(S&&(ui.pop||ui.detail||ui.hist)){ui.pop=ui.detail=ui.hist=null;zeichne()}}
  if((ev.ctrlKey||ev.metaKey)&&ev.key==="z"&&S&&!/INPUT|TEXTAREA/.test(el.tagName)){ev.preventDefault();A.zurueck()}
});
/* Lostippen am Computer: Buchstaben ohne Eingabefeld filtern die Schüler, Enter öffnet den ersten, Escape beendet */
const tippGlatt=t=>t.toLowerCase().replace(/ß/g,"ss").replace(/ı/g,"i").normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const tippPasst=(name,q)=>{const N=tippGlatt(name).split(/[\s,\-]+/);return tippGlatt(q).split(/[\s,\-]+/).filter(Boolean).every(w=>N.some(n=>n.startsWith(w)))};
const tippOrt=()=>ui.v==="kind"?"kind":ui.v==="einst"?"einst"+ui.kap+ui.klOffen:ui.v+ui.g;
const tippZeilen=()=>{
  if(ui.v==="stunde"&&ui.modus==="sitz") return $$("main .sitz[data-sid]").map(e=>({e,n:(s=>s?s.nach+" "+s.vor:"")(schueler(e.dataset.sid))}));
  if(ui.v==="einst") return ui.kap==="klassen"?$$("main .sl>div").filter(e=>e.querySelector(".n")).map(e=>({e,n:e.querySelector(".n").textContent})):[];
  const alle=new Set(S.klassen.flatMap(k=>k.schueler.map(s=>s.nach+", "+s.vor)));
  return $$("main tbody tr").map(e=>{const z=e.cells[0]?.cloneNode(true);z?.querySelectorAll(".ks,.leise,.mk").forEach(x=>x.remove());return {e,n:z?z.textContent.trim():""}}).filter(x=>alle.has(x.n));
};
function tippZeig(){
  let k=$("#tipp"); if(!k){k=document.createElement("div");k.id="tipp";k.setAttribute("role","status");document.body.append(k)}
  k.hidden=!ui.tipp; if(!ui.tipp){$$("main .weg").forEach(e=>e.classList.remove("weg"));return []}
  const T=tippZeilen().filter(x=>{const p=tippPasst(x.n,ui.tipp);x.e.classList.toggle("weg",!p);return p});
  k.innerHTML=`<span>Suche <b>${esc(ui.tipp)}</b></span><span>${T.length===0?"kein Treffer":T.length===1?"1 Treffer, Enter öffnet":T.length+" Treffer"}</span>${kn("tippWeg","Alle zeigen")}`;
  return T;
}
A.tippWeg=()=>{ui.tipp="";if(ui.v==="kind"&&!ui.kind)zeichne();else tippZeig()};
document.addEventListener("keydown",ev=>{
  if(!S||kal||ui.nz||ui.detail||ui.hist||ui.entwurf||abglFrage||ev.defaultPrevented||ev.ctrlKey||ev.metaKey||ev.altKey||ev.isComposing||ev.target.closest?.("input,select,textarea")||!$("main .oben")) return;
  const q=ui.tipp||"", buchstabe=/^\p{L}$/u.test(ev.key)||q&&/^[ \-]$/.test(ev.key);
  if(buchstabe){
    if(!q){
      if(ui.v==="plan"||ui.v==="reihen"||ui.v==="kind"){ui.v="kind";ui.kind=null;ui.pop=null;ui.tipp=ev.key;ui.tippO=tippOrt();document.activeElement?.blur();ev.preventDefault();zeichne(1);return}
      if(ui.pop){ui.pop=null;zeichne()}
      if(!tippZeilen().length) return;
    }
    ev.preventDefault();document.activeElement?.blur();ui.tipp=q+ev.key;ui.tippO=tippOrt();tippZeig();
  }else if(!q) return;
  else if(ev.key==="Backspace"){ev.preventDefault();if(q.length>1){ui.tipp=q.slice(0,-1);tippZeig()}else A.tippWeg()}
  else if(ev.key==="Escape"){ev.preventDefault();A.tippWeg()}
  else if(ev.key==="Enter"){
    ev.preventDefault();const e=tippZeig()[0]?.e;if(!e)return;
    const feld=e.querySelector("input.note:not([readonly]):not(:disabled)"), ziel=e.matches("button")?e:e.querySelector("td.name button, .n");
    ui.tipp="";tippZeig();e.scrollIntoView({block:"nearest"});if(feld){feld.focus();feld.select()}else ziel?.click();
  }
});
/* Sitze ziehen: Maus, Stift und Finger */
let zug=null;
document.addEventListener("pointerdown",ev=>{const b=ev.target.closest(".umbau .sitz");if(b){zug={b,x:ev.clientX,y:ev.clientY,weg:false}}});
document.addEventListener("pointermove",ev=>{if(!zug)return;const dx=ev.clientX-zug.x,dy=ev.clientY-zug.y;if(!zug.weg&&Math.hypot(dx,dy)<6)return;zug.weg=true;zug.b.classList.add("zieht");zug.b.style.transform=`translate(${dx/zoom()}px,${dy/zoom()}px) scale(.8)`;
  /* das Feld unter dem Finger zeigen: dort landet der Name */
  const z=document.elementFromPoint(ev.clientX,ev.clientY)?.closest(".umbau [data-z]");if(z!==zug.ziel){zug.ziel?.classList.remove("ziel");z?.classList.add("ziel");zug.ziel=z}});
document.addEventListener("pointerup",ev=>{
  if(!zug) return; const {b,weg}=zug,sid=b.dataset.sid; zug=null;
  if(weg){const z=document.elementFromPoint(ev.clientX,ev.clientY)?.closest("[data-z]");if(z)tausche(sid,+z.dataset.z,+z.dataset.s);ui.wahl=null}
  else if(ui.wahl&&ui.wahl!==sid){tausche(ui.wahl,+b.dataset.z,+b.dataset.s);ui.wahl=null}
  else ui.wahl=ui.wahl===sid?null:sid;
  zeichne();
});
document.addEventListener("pointercancel",()=>{if(zug){zug=null;zeichne()}});
document.addEventListener("click",ev=>{const l=ev.target.closest(".umbau .leer");if(l&&ui.wahl){tausche(ui.wahl,+l.dataset.z,+l.dataset.s);ui.wahl=null;zeichne()}});
addEventListener("resize",()=>{if(ui.pop)platziere()});
setInterval(()=>{if(S&&!ui.entwurf&&!document.activeElement?.matches("input,textarea,select"))$("#kopf").innerHTML=kopf()},60000);

function neuesJahr(){rueck=[];ortNeu();speichern();ui.key=ui.g=ui.ber=ui.lst=ui.lz=ui.pinsel=ui.w=ui.pop=ui.detail=ui.rkop=ui.rneu=ui.rw=ui.oz=ui.kz=ui.kf=ui.jahrAuf=null;zeichne(1)}
/* ---------- Neue Fassung ----------
   Beim Öffnen liest Ted einmal die Fassung aus sw.js im Internet; dabei gehen keine Daten hinaus. Ist sie neuer, steht „Neu laden“ in der Leiste.
   „ted-fassung“ im Browserspeicher merkt sich nur die zuletzt benutzte Fassung, damit nach einem Update einmal „Was ist neu“ angeboten wird. */
async function fassungPruefen(){
  try{const alt=localStorage.getItem("ted-fassung");localStorage.setItem("ted-fassung",FASSUNG);
    if(alt&&alt!==FASSUNG){melde("Ted ist aktualisiert.",1);$("#meldung").insertAdjacentHTML("beforeend",kn("wasNeu","Was ist neu"));clearTimeout(mz);mz=setTimeout(()=>$("#meldung").style.display="none",12000)}}catch(e){}
  if(!location.protocol.startsWith("http")) return;
  try{const t=await (await fetch("sw.js",{cache:"no-store"})).text(), n=+/FACH="ted-(\d+)"/.exec(t)?.[1];
    if(n>+FASSUNG.slice(4)){neuDa=true;if(S)$("#kopf").innerHTML=kopf()}}catch(e){}
}
/* oberster Abschnitt aus dem CHANGELOG */
async function wasNeu(){
  $("#meldung").style.display="none"; let L=[], bau=BAU;
  try{const t=(await (await fetch("CHANGELOG.md",{cache:"no-cache"})).text()).replaceAll("\r\n","\n").split("\n## ")[1]||"", z=t.split("\n"); bau=z[0].trim()||BAU; L=z.filter(x=>x.startsWith("- ")&&x.length>3).map(x=>x.slice(2))}catch(e){}
  $("#wneu")?.remove(); const k=document.createElement("div"); k.id="wneu"; document.body.append(k);
  k.innerHTML=`<div class="decke dunkler" data-a="wasNeuZu"></div><div class="fenster mitte" role="dialog" aria-label="Was ist neu"><h2>Was ist neu in ${esc(bau)}</h2>${L.length?`<ul>${L.map(x=>`<li>${esc(x)}</li>`).join("")}</ul>`:"<p>Die Liste lässt sich gerade nicht laden.</p>"}<div class="zeile" style="margin:0"><span class="lueck"></span>${kn("wasNeuZu","Schließen",{},"haupt")}</div></div>`;
}
/* nach dem Öffnen: letzte Ansicht wiederherstellen */
function losgehts(){try{Object.assign(ui,JSON.parse(sessionStorage.getItem("ted-ui"))||{})}catch(e){}zeichne(1);autoStart();fassungPruefen()}
start();

/* Gewählte Zeile: Antippen oder Hineinspringen markiert sie, bis eine andere gewählt wird. Nochmal auf eine freie Stelle hebt es auf.
   Der Schlüssel hängt am Namen und nicht an der Stelle, damit er nach dem Filtern stimmt. Nur im Speicher, nichts davon wird abgelegt. */
const wahlZ={ort:"",k:""}, listenZeilen=()=>$$(".feld table:not(.raster) tbody tr:not(.gz)").filter(r=>!r.closest(".seite,.fenster"));
function zeilenNamen(){
  const da={}, T=$$(".feld table"); return listenZeilen().map(r=>{const z=r.cells[0]?.cloneNode(true);z?.querySelectorAll(".ks,.leise,.mk,small").forEach(x=>x.remove());
    const k=T.indexOf(r.closest("table"))+"|"+(z?.textContent.trim()||"");da[k]=(da[k]||0)+1;return {r,k:k+"|"+da[k]}});
}
function zeileZeigen(){const an=wahlZ.k&&wahlZ.ort===ortSig();for(const x of zeilenNamen())x.r.classList.toggle("gewaehlt",!!an&&x.k===wahlZ.k)}
function zeileWaehlen(el,frei){
  const r=el.closest?.(".feld table:not(.raster) tbody tr:not(.gz)"), x=r&&zeilenNamen().find(x=>x.r===r); if(!x) return;
  const weg=frei&&r.classList.contains("gewaehlt"); Object.assign(wahlZ,{ort:ortSig(),k:weg?"":x.k}); zeileZeigen();
}
document.addEventListener("click",ev=>{if(S)zeileWaehlen(ev.target,!ev.target.closest?.("button,input,select,textarea,label,a"))},true);
document.addEventListener("focusin",ev=>{if(S&&ev.target.matches?.("input,select"))zeileWaehlen(ev.target)});

/* „Nach oben“ unter der Liste, nur wenn sie länger als der Bildschirm ist */
function obenKnopf(){
  const f=$("main .feld"); if(!f) return;
  $(".nachoben",f)?.remove(); if($(".raum,#blatt",f)||f.scrollHeight<=f.clientHeight+40) return;
  const T=[...f.children].filter(e=>e.tagName==="TABLE").at(-1), k='<div class="nachoben">'+kn("nachOben","↑ Nach oben")+"</div>";
  T?T.insertAdjacentHTML("afterend",k):f.insertAdjacentHTML("beforeend",k);
}
addEventListener("resize",obenKnopf);

/* ---------- Schnellauswahl beim Thema der Stunde ---------- */
/* vorheriges Thema, dazu bei verknüpften Reihen das Thema der anderen Klassen: dieselbe Stunde der Reihe, sonst deren letztes */
function themaTipps(t){
  const L=[], dazu=(wo,x)=>{if(x&&x!==stdThema(t)&&!L.some(q=>q.x===x))L.push({wo,x})}, T=termine(t.g), v=vorStunde(t);
  const alt=T.slice(0,T.indexOf(t)).findLast(q=>!q.aus&&stdThema(q)); if(alt) dazu(alt===v?"Letzte Stunde":langDatum(alt.d).slice(0,9),stdThema(alt));
  const r=t.r&&reihe(t.r);
  for(const g of rvMit(t.g)){
    const Q=termine(g).filter(q=>!q.aus), n=klasse(gruppe(g).kl).name;
    const gleich=r&&Q.find(q=>{const x=q.r&&reihe(q.r);return x&&(r.v?x.v===r.v:rGleich(x.titel)===rGleich(r.titel))&&q.n1<=t.n2&&t.n1<=q.n2&&stdThema(q)});
    if(gleich) dazu(n+", gleiche Stunde",stdThema(gleich));
    const zuletzt=Q.findLast(q=>q.d<=t.d&&stdThema(q)); if(zuletzt) dazu(n+", "+langDatum(zuletzt.d).slice(0,9),stdThema(zuletzt));
  }
  return L;
}
const themaFeld=e=>S&&e?.matches?.("[data-c=stundenThema],[data-c=nzStd][data-f=th]")?e:null;
function themaZu(){$(".thv")?.remove()}
function themaAuf(el,alle){
  themaZu(); const t=terminAus(el.dataset.key||ui.key); if(!t) return;
  const w=alle?"":el.value.trim().toLowerCase(), L=themaTipps(t).filter(q=>q.x.toLowerCase().includes(w)&&q.x!==el.value.trim()); if(!L.length) return;
  const d=document.createElement("div"); d.className="thv"; d.setAttribute("role","group"); d.setAttribute("aria-label","Themen zur Auswahl");
  d.innerHTML=L.map(q=>`<button type="button" tabindex="-1" data-thema="${esc(q.x)}"><b>${esc(q.x)}</b><span>${esc(q.wo)}</span></button>`).join("");
  document.body.append(d);
  const z=zoom(), r=el.getBoundingClientRect(), b=Math.max(r.width/z,300), h=d.offsetHeight, unten=r.bottom/z+h+4<innerHeight/z;
  d.style.width=b+"px"; d.style.left=Math.max(6,Math.min(r.left/z,innerWidth/z-b-6))+"px"; d.style.top=(unten?r.bottom/z+2:Math.max(4,r.top/z-d.offsetHeight-2))+"px";
  d.addEventListener("pointerdown",ev=>ev.preventDefault()); d.addEventListener("mousedown",ev=>ev.preventDefault());
  d.addEventListener("click",ev=>{const k=ev.target.closest("button");if(!k)return;ev.stopPropagation();el.value=k.dataset.thema;themaZu();el.dispatchEvent(new Event("change",{bubbles:true}));el.blur()});
}
document.addEventListener("focusin",ev=>{const e=themaFeld(ev.target);if(e)themaAuf(e,1);else themaZu()});
document.addEventListener("focusout",ev=>{if(themaFeld(ev.target))setTimeout(()=>{if(!themaFeld(document.activeElement))themaZu()},120)});
document.addEventListener("input",ev=>{const e=themaFeld(ev.target);if(e)themaAuf(e)});
document.addEventListener("scroll",ev=>{if($(".thv")&&!ev.target.closest?.(".thv"))themaZu()},true);
document.addEventListener("keydown",ev=>{if(ev.key==="Escape"&&$(".thv")){themaZu();ev.stopPropagation()}},true);

/* ---------- Uhrzeit im Stundenplan ---------- */
/* Minuten seit Mitternacht; zwischen Beginn und Ende der Stunden wandert der Strich gleichmäßig, in Pausen von Stunde zu Stunde */
function uhrStellen(){
  const u=$(".uhrs"); if(!u) return;
  const min=x=>+x.slice(0,2)*60+ +x.slice(3), d=new Date(), m=d.getHours()*60+d.getMinutes()+d.getSeconds()/60;
  const Z=$$(".woche .zeit").map((e,i)=>S.zeiten[i]?.[0]&&S.zeiten[i][1]?{a:min(S.zeiten[i][0]),e:min(S.zeiten[i][1]),o:e.offsetTop,u:e.offsetTop+e.offsetHeight}:null).filter(Boolean);
  let y=null;
  Z.forEach((q,i)=>{const f=Z[i+1];if(m>=q.a&&m<=q.e)y=q.o+(m-q.a)/(q.e-q.a||1)*(q.u-q.o);else if(f&&m>q.e&&m<f.a)y=q.u+(m-q.e)/(f.a-q.e)*(f.o-q.u)});
  u.hidden=y===null; if(y===null) return;
  u.style.top=y+"px"; u.firstChild.textContent=String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0");
}
setInterval(()=>{if(S&&!document.hidden)uhrStellen()},10000);
addEventListener("resize",()=>{if(S)uhrStellen()});
document.addEventListener("visibilitychange",()=>{if(S&&!document.hidden)uhrStellen()});
