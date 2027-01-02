/* Feste Daten: Ferien NRW, Notenwerte, Eintragsarten, Beispielklassen */
"use strict";

/* Ferienordnung NRW bis 2029/30 (schulministerium.nrw) */
const FERIEN = [
  ["Sommerferien","2025-07-14","2025-08-26"],["Herbstferien","2025-10-13","2025-10-25"],["Weihnachtsferien","2025-12-22","2026-01-06"],
  ["Osterferien","2026-03-30","2026-04-11"],["Pfingstferien","2026-05-26","2026-05-26"],
  ["Sommerferien","2026-07-20","2026-09-01"],["Herbstferien","2026-10-17","2026-10-31"],["Weihnachtsferien","2026-12-23","2027-01-06"],
  ["Osterferien","2027-03-22","2027-04-03"],["Pfingstferien","2027-05-18","2027-05-18"],["Sommerferien","2027-07-19","2027-08-31"],
  ["Herbstferien","2027-10-23","2027-11-06"],["Weihnachtsferien","2027-12-24","2028-01-08"],["Osterferien","2028-04-10","2028-04-22"],
  ["Sommerferien","2028-07-10","2028-08-22"],["Herbstferien","2028-10-23","2028-11-04"],["Weihnachtsferien","2028-12-21","2029-01-05"],
  ["Osterferien","2029-03-26","2029-04-07"],["Pfingstferien","2029-05-22","2029-05-22"],["Sommerferien","2029-07-02","2029-08-14"],
  ["Herbstferien","2029-10-15","2029-10-27"],["Weihnachtsferien","2029-12-20","2030-01-04"],
  ["Osterferien","2030-04-15","2030-04-27"],["Sommerferien","2030-06-24","2030-08-06"]
];
/* Ausgabe der Halbjahreszeugnisse: BASS 12-65 Nr. 1, geändert am 14.10.2024 */
const ZEUGNIS={"2025/26":"2026-02-06","2026/27":"2027-02-12","2027/28":"2028-02-04","2028/29":"2029-01-26","2029/30":"2030-01-25"};

const NOTEN = [["1+",.7],["1",1],["1-",1.3],["2+",1.7],["2",2],["2-",2.3],["3+",2.7],["3",3],["3-",3.3],["4+",3.7],["4",4],["4-",4.3],["5+",4.7],["5",5],["5-",5.3],["6",6]];
const WERT = Object.fromEntries(NOTEN);

/* m und s haben Werte von -2 bis +2, alle anderen Arten gibt es je Stunde einmal */
const ARTEN = {
  m:  {name:"Mitarbeit", kurz:"M"},
  s:  {name:"Schriftliche Mitarbeit", kurz:"S"},
  ha: {name:"Hausaufgabe fehlt", kurz:"HA"},
  ab: {name:"Abwesend", kurz:"fehlt"},
  ve: {name:"Verspätet", kurz:"spät"},
  st: {name:"Stört den Unterricht", kurz:"stört"},
  un: {name:"Unaufmerksam", kurz:"unaufm."},
  ma: {name:"Material fehlt", kurz:"Material"},
  fu: {name:"Unterschrift fehlt", kurz:"U"},
  fb: {name:"Berichtigung fehlt", kurz:"B"},
  fh: {name:"Hefter fehlt", kurz:"H"}
};
/* Abzug in Punkten. ve gilt je veJe Verspätungen; fu und fb zählen erst frist Tage nach der Arbeit; marke = ab so vielen Einträgen markieren */
const WERTE={ha:1,ve:1,veJe:3,st:1,un:1,ma:1,ab:1,fu:1,fb:2,fh:1,frist:14,marke:3};

const DEMO_NAMEN = {
"9b":"Adler Mia|Aydın Emre|Bachmann Jonas|Becker Lina|Brandt Finn|Çelik Elif|Dietrich Paul|Engel Sophie|Fischer Ben|Gerlach Nele|Hartmann Luca|Horn Clara|Ivanov Maxim|Jansen Marie|Kaya Deniz|Keller Tom|Lorenz Hannah|Maurer Noah|Nowak Julia|Otto Erik|Pohl Leonie|Richter Jan|Sommer Ida|Vogt Malik|Winter Amelie",
"10a":"Albrecht Tim|Arslan Zeynep|Baumann Lea|Berger Felix|Böhm Charlotte|Demir Can|Ebert Lukas|Franke Emma|Graf Anton|Haas Maya|Hoffmann Moritz|Huber Lara|Jung Oskar|Kühn Frieda|Lang Samuel|Lehmann Alina|Marek Filip|Neumann Greta|Özdemir Kerem|Peters Johanna|Roth David|Schulte Pia|Simon Levi|Thiele Rosa|Yıldız Aylin",
"10c":"Ahmadi Sara|Arnold Max|Beck Theresa|Busch Henri|Conrad Zoe|Dogan Mert|Ernst Helena|Fuchs Jakob|Günther Ella|Heinrich Leo|Hübner Carla|Jäger Niklas|Kaiser Melina|Kowalski Adam|Krämer Lotta|Ludwig Vincent|Möller Annika|Nguyen Minh|Petrov Nina|Rahimi Amir|Sauer Jule|Schreiber Till|Stein Romy|Wagner Julian|Ziegler Marlene"};

/* Geschlecht der ausgedachten Schüler in derselben Reihenfolge */
const DEMO_GS={"9b":"wmmwmwmwmwmwmwmmwmwmwmwmw","10a":"mwwmwmmwmwmwmwmwmwmwmwmww","10c":"wmwmwmwmwmwmwmwmwmwmwmwmw"};
/* s.nr = ID aus der Schulverwaltung, s.geb = Geburtsdatum JJJJ-MM-TT, beides freiwillig.
   s.gs beim Schüler: m, w, d oder leer. Kommt aus der Datei oder wird von Hand gesetzt, nie aus dem Vornamen geraten */
const GS={m:["Junge","Jungen"],w:["Mädchen","Mädchen"],d:["divers","divers"]};

const DEMO_REIHEN = {
"9b-M":[["Reelle Zahlen",18],["Ähnlichkeit",20],["Kreis und Kreisteile",20],["Satz des Pythagoras",20],["Zylinder, Pyramide, Kegel",22],["Daten und Zufall",14]],
"10a-M":[["Quadratische Gleichungen",20],["Parabeln und Brücken",20],["Potenzen und Wachstum",20],["Trigonometrie",22],["Prüfungsvorbereitung",20],["Daten und Zufall",12]],
"10c-M":[["Quadratische Gleichungen",20],["Parabeln und Brücken",20],["Potenzen und Wachstum",20],["Trigonometrie",22],["Prüfungsvorbereitung",20],["Daten und Zufall",12]],
"9b-P":[["Jugend und Recht",12],["Demokratie in Deutschland",16],["Medien und Meinung",12],["Soziale Marktwirtschaft",16]],
"10a-P":[["Europa",14],["Frieden und Sicherheit",14],["Globalisierung",14],["Wahlen und Parteien",12]],
"10c-P":[["Europa",14],["Frieden und Sicherheit",14],["Globalisierung",14],["Wahlen und Parteien",12]]};
/* dieselben Klassen ein Jahr früher: die 9b war die 8b, 10a und 10c hatten den Stoff der 9 */
const DEMO_VORJAHR={
"9b-M":[["Terme und Gleichungen",20],["Lineare Funktionen",22],["Prozente und Zinsen",20],["Dreiecke und Vierecke",20],["Prismen",16],["Zufall und Wahrscheinlichkeit",14]],
"9b-P":[["Familie und Zusammenleben",12],["Mitbestimmen in der Gemeinde",14],["Werbung und Verbraucher",14],["Umwelt und Nachhaltigkeit",14]],
"10a-M":DEMO_REIHEN["9b-M"],"10c-M":DEMO_REIHEN["9b-M"],"10a-P":DEMO_REIHEN["9b-P"],"10c-P":DEMO_REIHEN["9b-P"]};
/* ständige Notizen: Nummer des Schülers, Kürzel, eigener Text. Ein Jahr früher waren andere Klassensprecher und Schülervertretung. */
const DEMO_STAENDIG={"9b":[[14,"KS"],[6,"SV"],[6,"","Sitzt vorn (Brille)"],[9,"Med"],[23,"LRS"]],
"10a":[[5,"KS"],[12,"SV"],[15,"","Sitzt vorn (Brille)"],[15,"Med"],[21,"SB"]],
"10c":[[7,"KS"],[7,"","Streitschlichter"],[16,"Med"],[3,"IK"]],
"09TE":[[4,"Med"],[7,"IK"],[10,"","Linkshändig"]]};

/* Zufall mit festem Startwert: die Beispieldaten sehen immer gleich aus */
function wuerfel(a){return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

function leererStand(){
  return abschnitte({version:10, thema:"hell", drehen:false,
    jahr:{von:"2026-09-02",bis:"2027-07-16"},
    zeiten:[["08:00","08:45"],["08:45","09:30"],["09:50","10:35"],["10:35","11:20"],["11:40","12:25"],["12:25","13:10"],["13:45","14:30"],["14:30","15:15"]],
    eck:{b1:"2026-12-03",ne:"2027-02-04",zk:"2027-02-08",hz:"2027-02-12",mn:"2027-04-12",b2:"2027-05-03",ne2:"2027-07-05",zk2:"2027-07-09",ne10:"2027-06-25",zk10:"2027-06-29",zg10:"2027-07-02"}, zeitraeume:[],
    frei:[{name:"Beweglicher Ferientag",von:"2027-02-15",bis:"2027-02-15"},{name:"Fortbildungstag 1",von:"2027-02-16",bis:"2027-02-16"},{name:"Fortbildungstag 2",von:"2027-04-29",bis:"2027-04-29"},{name:"Beweglicher Ferientag",von:"2027-05-07",bis:"2027-05-07"}],
    tage:[], gewicht:{Mathematik:50,Politik:40,Informatik:40}, skala:{art:"best",null:4,proz:75}, klassen:[], gruppen:[], plan:[], reihen:[], plaene:[], std:{}, e:[], lst:[], noten:{},
    zaehlt:{m:1,s:1,ve:1,st:1,un:1,ma:1,fu:1,fb:1,fh:1,ab:0}, wert:{...WERTE}, teil:{}, sonst:[], spaeter:[], nStd:6, sicherung:null, mahn:{}, fest:{}, endn:3, notiz:[], fern:[], nr:1});
}

/* Abschnitte aus den Eckdaten: Beginn – Beratungstag – Halbjahreszeugnis – Beratungstag – Ende.
   Die Kennungen bleiben gleich, damit Noten beim Verschieben eines Datums erhalten bleiben. Eigene Zeiträume stehen dahinter. */
const FEST=["z1","za","z2","z3","zb","z4"];
function abschnitte(s){
  const {b1,hz,b2}=s.eck,{von,bis}=s.jahr,n=plus(hz,1),kurz=d=>kurzDatum(d),L=[];
  if(b1>von&&b1<=hz) L.push({id:"z1",name:"Bis Beratung "+kurz(b1),von,bis:plus(b1,-1)},{id:"za",name:"Beratung bis Halbjahr",von:b1,bis:hz});
  L.push({id:"z2",name:"1. Halbjahr",von,bis:hz});
  if(b2>n&&b2<=bis) L.push({id:"z3",name:"Bis Beratung "+kurz(b2),von:n,bis:plus(b2,-1)},{id:"zb",name:"Beratung bis Schuljahresende",von:b2,bis});
  L.push({id:"z4",name:"2. Halbjahr",von:n,bis});
  s.zeitraeume=[...L,...s.zeitraeume.filter(z=>!FEST.includes(z.id))]; return s;
}
/* Beginn, Zeugnisse und Ende eines Schuljahres, soweit amtlich bekannt */
function jahrDaten(j){
  const s1=FERIEN.find(f=>f[0]==="Sommerferien"&&f[1].startsWith(j)), s2=FERIEN.find(f=>f[0]==="Sommerferien"&&f[1].startsWith(j+1)), name=j+"/"+String(j+1).slice(2);
  if(!s1||!s2||!ZEUGNIS[name]) return null;
  let bis=plus(s2[1],-1); while(tagNr(bis)%6===0) bis=plus(bis,-1);
  return {name,von:plus(s1[2],1),hz:ZEUGNIS[name],bis};
}

/* Kategorien der ausgedachten Notizen, auch für schon geladene Beispieldaten */
const DEMO_KAT={"Möchte nach der 10 in die Oberstufe wechseln.":"g","Hat Nachhilfe angeboten, kann anderen gut erklären.":"u","Rechenweg gut, Einheiten vergessen.":"u","Möchte sich mündlich öfter melden.":"g"};
const demoKat=s=>{for(const n of s.notiz||[])if(n.a!=="f"&&n.kat===undefined&&DEMO_KAT[n.x])n.kat=DEMO_KAT[n.x];return s};
/* ältere Stände auf den heutigen Aufbau bringen */
function erneuern(s){
  if(s.version===1){
    const n=leererStand(); for(const f of ["tage","gewicht","skala"]) s[f]=n[f];
    if(!s.frei.length) s.frei=n.frei;
    /* Noten eines Zeitraums galten früher für alle Fächer der Klasse */
    for(const k of Object.keys(s.noten)){const [a,id,sid,t]=k.split("|");if(a!=="z")continue;const kl=s.klassen.find(k=>k.schueler.some(x=>x.id===sid));
      for(const g of s.gruppen) if(g.kl===kl?.id) s.noten[["z",id+"@"+g.id,sid,t].join("|")]=s.noten[k]; delete s.noten[k]}
    delete s.teiler; s.version=2;
  }
  if(s.version===2){
    const j=+s.jahr.von.slice(0,4), d=jahrDaten(j);
    s.eck={b1:j===2026?"2026-12-03":"",hz:d?.hz||(j+1)+"-01-31",b2:j===2026?"2027-05-03":""};
    if(d&&j!==2026) s.jahr.bis=d.bis;
    s.tage=s.tage.filter(t=>!(t.name==="Beratungstag"&&t.d==="2027-05-03"));
    if(j===2026&&!s.frei.some(f=>f.von==="2027-04-29")) s.frei.push({name:"Fortbildungstag",von:"2027-04-29",bis:"2027-04-29"});
    abschnitte(s); s.version=3;
  }
  if(s.version===3){
    const j=s.jahr.von.startsWith("2026"); s.eck={ne:j?"2027-02-04":"",zk:j?"2027-02-08":"",ne2:"",zk2:"",...s.eck};
    if(j){const f=s.frei.find(f=>f.von==="2027-04-29"&&f.name==="Fortbildungstag");if(f)f.name="Fortbildungstag 2";
      if(!s.frei.some(f=>f.von==="2027-02-16"))s.frei.push({name:"Fortbildungstag 1",von:"2027-02-16",bis:"2027-02-16"})}
    s.frei.sort((a,b)=>a.von<b.von?-1:1); s.version=4;
  }
  if(s.version===4){s.zaehlt={m:1,s:1,st:1,un:1,ma:1,ab:0,...s.zaehlt,ve:1,fu:1,fb:1};s.wert={...WERTE};s.version=5}
  /* gew fehlt = wie für die Art im Fach eingestellt */
  if(s.version===5){for(const l of s.lst)if(l.gew===1)delete l.gew;s.teil={};s.version=6}
  /* sonst = Mittagspause, Aufsicht usw. im Wochenplan, nStd = Stunden je Tag */
  s.sonst??=[]; s.spaeter??=[]; s.nStd??=Math.max(6,...s.plan.map(p=>p.std));
  if(s.version===6){const j=s.jahr.von.startsWith("2026"),e=s.eck;if(j){e.ne2||="2027-07-05";e.zk2||="2027-07-09"}s.eck={ne10:j?"2027-06-25":"",zk10:"",zg10:j?"2027-07-02":"",...e};s.version=7}
  if(s.version===7){if(s.jahr.von.startsWith("2026"))s.eck.zk10||="2027-06-29";s.version=8}
  /* mn = Mahnungen eintragen */
  if(s.version===8){s.eck.mn||=s.jahr.von.startsWith("2026")?"2027-04-12":"";s.version=9}
  /* ut = Unterricht an besonderen Tagen. Vergangene Schuljahre bleiben, wie sie waren; stehen sonst schon Einträge in Stunden, die jetzt ausfallen, fragt Ted zuerst (utAlt) */
  if(s.version===9){
    s.ut={}; const K=[...s.e.filter(e=>!e.f).map(e=>e.d+"|"+e.t),...(s.notiz||[]).filter(n=>n.a==="t"&&n.r).map(n=>n.r.split("|").slice(1).join("|")),...Object.keys(s.std||{}).filter(k=>{const {aus,...x}=s.std[k];return Object.values(x).some(Boolean)}).map(k=>k.split("|").slice(1).join("|"))].map(k=>k.split("|"));
    if(s.jahr.bis<heute()) for(const [f] of UTAGE) s.ut[f]=99;
    else{const L=UTAGE.filter(([f,,n])=>K.some(([d,t])=>d===utTag(f,s)&&+t>n)).map(u=>u[0]);for(const f of L)s.ut[f]=99;if(L.length)s.utAlt=L}
    s.version=10;
  }
  if(s.thema==="kontrast") s.thema="dunkel"; /* gibt es nicht mehr */
  delete s.farbe; s.mahn??={}; s.fest??={}; s.endn??=3; s.notiz??=[]; s.fern??=[]; s.wert.fh??=1; s.zaehlt.fh??=1;
  return demoKat(s);
}
/* neues Schuljahr: Beginn und Ende aus der Ferienordnung, Klassen auf Wunsch eine Stufe höher */
function naechstesJahr(alt,mitKlassen){
  const d=jahrDaten(+alt.jahr.von.slice(0,4)+1); if(!d) return null;
  const n=leererStand(); n.jahr={von:d.von,bis:d.bis}; n.eck={b1:"",ne:"",zk:"",hz:d.hz,mn:"",b2:"",ne2:"",zk2:"",ne10:"",zk10:"",zg10:""}; n.frei=[]; abschnitte(n);
  for(const f of ["thema","drehen","zeiten","nStd","zaehlt","wert","gewicht","fachFarbe","teil","skala","mark"]) if(alt[f]!==undefined) n[f]=structuredClone(alt[f]);
  n.nr=alt.nr;
  if(mitKlassen){n.klassen=structuredClone(alt.klassen);n.gruppen=structuredClone(alt.gruppen);if(alt.rv)n.rv=structuredClone(alt.rv);const hoch=t=>t.replace(/^\d+/,x=>String(+x+1).padStart(x.length,"0"));for(const k of n.klassen){k.name=hoch(k.name);for(const s of k.schueler)if(s.kl)s.kl=hoch(s.kl)}
    /* ständige Notizen gehen mit, Klassensprecher und Schülervertretung werden neu gewählt */
    n.notiz=structuredClone((alt.notiz||[]).filter(q=>q.a==="f"&&!STAENDIG.some(([k,t,wahl])=>wahl&&k===q.k&&t===q.x)))}
  return {name:d.name,s:n};
}

/* ausgedachte Einträge, Arbeiten und Noten einer Gruppe bis HEUTE */
function demoEintraege(g,z,koennen,HEUTE){
  /* in einem abgeschlossenen Schuljahr ist nichts mehr offen */
  const alt=HEUTE===S.jahr.bis?HEUTE:plus(HEUTE,-32);
  const sch=leute(klasse(g.kl));
  for(const t of termine(g.id)){
    if(t.d>HEUTE) break;
    for(const s of sch){
      const k=koennen[s.id];
      if(z()<.045){S.e.push({i:S.nr++,s:s.id,g:g.id,d:t.d,t:t.std,a:"ab",w:1,ok:z()<.75});continue}
      const neu=(a,w=1)=>S.e.push({i:S.nr++,s:s.id,g:g.id,d:t.d,t:t.std,a,w});
      if(z()<.3+Math.abs(k)*.15){const x=k+z()*1.6-.7;neu("m",x>1.1?2:x>0?1:x>-1.1?-1:-2)}
      if(z()<.1){const x=k+z()*1.6-.7;neu("s",x>1?2:x>0?1:x>-1?-1:-2)}
      if(z()<.02) neu("ve");
      if(k<.2&&z()<.05) neu("st");
      if(k<.4&&z()<.05) neu("un");
      if(z()<.03) neu("ma");
    }
  }
  for(const r of S.reihen.filter(r=>r.g===g.id)){
    const sp=spanne(r); if(!sp||sp.bis>HEUTE) continue;
    const mathe=g.fach==="Mathematik", t=schreibbar(g.id,sp.termine.slice(0,-1)).at(-1)||schreibbar(g.id,planStd(g.id)).findLast(t=>t.d<sp.von)||sp.termine.at(-1);
    const l={id:"l"+S.nr++,g:g.id,art:mathe?"Arbeit":"Test",titel:(mathe?"Arbeit ":"Test ")+r.titel,d:t.d,u:true,b:mathe,noten:{},uok:{},bok:{}};
    const frisch=sp.bis>alt;
    for(const s of sch){
      const x=Math.min(5.6,Math.max(.7,3.1-koennen[s.id]*1.5+z()*1.4-.7));
      l.noten[s.id]=z()<.03?"n.v.":noteAus(x);
      if(l.noten[s.id]!=="n.v."&&z()<(frisch?.72:1)) l.uok[s.id]=1;
      if(l.noten[s.id]!=="n.v."&&z()<(frisch?.6:1)) l.bok[s.id]=1;
      /* das zuletzt beendete Thema bleibt offen: dort kann das Benoten ausprobiert werden */
      if(sp.bis<=alt) S.noten["r|"+r.id+"|"+s.id+"|m"]=noteAus(Math.min(5,Math.max(.7,2.9-koennen[s.id]*1.5+z()*.8-.4)));
    }
    S.lst.push(l);
  }
}
/* Stundenthemen und Hausaufgaben je Reihe in der Reihenfolge des Unterrichts: Thema = Hausaufgabe */
const DEMO_THEMEN={
"Reelle Zahlen":"Quadratzahlen und Quadratwurzeln=Quadratzahlen bis 20 auswendig lernen|Wurzeln näherungsweise bestimmen=Buch S. 14 Nr. 2 und 4|Irrationale Zahlen=Merkkasten ins Heft übertragen|Rechnen mit Wurzeln=Buch S. 18 Nr. 5 a bis d|Wurzelterme vereinfachen=Arbeitsblatt Wurzeln fertig rechnen|Kubikwurzeln=Buch S. 22 Nr. 3|Übungen zu reellen Zahlen=Checkliste ausfüllen",
"Ähnlichkeit":"Vergrößern und Verkleinern=Ein Foto im Maßstab 2 : 1 zeichnen|Maßstab und Längenverhältnis=Buch S. 34 Nr. 1 und 3|Ähnliche Dreiecke=Buch S. 38 Nr. 4|Zentrische Streckung=Konstruktion sauber fertig zeichnen|Erster Strahlensatz=Buch S. 44 Nr. 2 a bis c|Zweiter Strahlensatz=Buch S. 46 Nr. 5|Höhen messen mit dem Strahlensatz=Messprotokoll ins Reine schreiben|Übungen zur Ähnlichkeit=Lernplan Aufgabe 4",
"Kreis und Kreisteile":"Kreiszahl Pi durch Messen=Drei runde Gegenstände zu Hause ausmessen|Umfang des Kreises=Buch S. 58 Nr. 2 und 3|Flächeninhalt des Kreises=Buch S. 61 Nr. 4|Kreisring=Arbeitsblatt Kreisring|Kreisbogen=Buch S. 66 Nr. 1 a bis d|Kreisausschnitt=Buch S. 67 Nr. 6|Zusammengesetzte Flächen=Eigene Figur entwerfen und berechnen|Übungen zu Kreisteilen=Checkliste ausfüllen",
"Satz des Pythagoras":"Rechtwinklige Dreiecke=Buch S. 76 Nr. 1|Satz des Pythagoras entdecken=Merksatz lernen|Hypotenuse berechnen=Buch S. 79 Nr. 3|Katheten berechnen=Buch S. 80 Nr. 2 a bis d|Pythagoras in Sachaufgaben=Arbeitsblatt Leiter und Mast|Übungen zum Pythagoras=Lernplan Aufgabe 4",
"Quadratische Gleichungen":"Reinquadratische Gleichungen=Buch S. 12 Nr. 2 a bis f|Ausklammern und Nullprodukt=Buch S. 14 Nr. 3|Quadratische Ergänzung=Arbeitsblatt fertig rechnen|p-q-Formel=Formel auswendig lernen|Anzahl der Lösungen=Buch S. 19 Nr. 5|Sachaufgaben mit quadratischen Gleichungen=Buch S. 23 Nr. 1 und 4|Übungen zu quadratischen Gleichungen=Checkliste ausfüllen",
"Parabeln und Brücken":"Normalparabel zeichnen=Wertetabelle und Graph fertig zeichnen|Verschieben der Parabel=Buch S. 36 Nr. 2|Scheitelpunktform=Buch S. 38 Nr. 4 a bis d|Strecken und Stauchen=Buch S. 41 Nr. 3|Nullstellen berechnen=Arbeitsblatt Nullstellen|Brückenbögen modellieren=Foto einer Brücke mitbringen|Funktionsgleichung aufstellen=Buch S. 48 Nr. 1 und 2|Übungen zu Parabeln=Lernplan Aufgabe 4",
"Potenzen und Wachstum":"Potenzen mit ganzen Hochzahlen=Buch S. 62 Nr. 1 und 3|Potenzgesetze=Gesetze auf Karteikarten schreiben|Zehnerpotenzen und große Zahlen=Buch S. 66 Nr. 4|Lineares und exponentielles Wachstum=Tabelle zum Taschengeld fertig rechnen|Wachstumsfaktor=Buch S. 71 Nr. 2 a bis c|Zinseszins=Buch S. 74 Nr. 5|Halbwertszeit=Arbeitsblatt Zerfall|Übungen zum Wachstum=Checkliste ausfüllen",
"Zylinder, Pyramide, Kegel":"Netze und Oberflächen=Netz eines Zylinders zeichnen und ausschneiden|Volumen des Zylinders=Buch S. 92 Nr. 1 und 3|Volumen der Pyramide=Buch S. 96 Nr. 2|Mantelfläche der Pyramide=Arbeitsblatt Pyramide|Volumen des Kegels=Buch S. 101 Nr. 4 a bis c|Zusammengesetzte Körper=Verpackung zu Hause ausmessen|Übungen zu Körpern=Lernplan Aufgabe 4",
"Trigonometrie":"Seitenverhältnisse im rechtwinkligen Dreieck=Merkkasten ins Heft übertragen|Sinus=Buch S. 84 Nr. 2|Kosinus und Tangens=Buch S. 87 Nr. 1 a bis d|Winkel berechnen=Arbeitsblatt Winkel|Höhen und Entfernungen=Sachaufgabe Leuchtturm fertig rechnen|Sinussatz=Buch S. 95 Nr. 3|Sinusfunktion=Graph sauber fertig zeichnen|Übungen zur Trigonometrie=Checkliste ausfüllen",
"Prüfungsvorbereitung":"Aufbau der Prüfung=Formelsammlung mitbringen|Basisaufgaben ohne Taschenrechner=Prüfungsheft Teil 1 Nr. 1 bis 5|Gleichungen und Funktionen=Prüfungsheft S. 12|Körper und Flächen=Prüfungsheft S. 20|Prozente und Zinsen=Prüfungsheft S. 26|Probeprüfung=Fehler der Probeprüfung verbessern",
"Daten und Zufall":"Diagramme lesen=Ein Diagramm aus der Zeitung mitbringen|Mittelwert und Median=Buch S. 118 Nr. 2|Baumdiagramme=Buch S. 122 Nr. 3|Pfadregeln=Arbeitsblatt Glücksrad|Manipulierte Diagramme=Ein irreführendes Diagramm erklären",
"Soziale Marktwirtschaft":"Bedürfnisse und Güter=Einkaufszettel einer Woche auswerten|Angebot und Nachfrage=Schaubild beschriften|Aufgaben des Staates=Buch S. 66 lesen, Nr. 2|Soziale Sicherung=Tabelle der Versicherungen ergänzen|Lohn und Abzüge=Musterabrechnung fertig rechnen",
"Globalisierung":"Der Weg einer Jeans=Herkunft von fünf Kleidungsstücken notieren|Welthandel=Buch S. 58 Nr. 1|Gewinner und Verlierer=Stichworte zum Streitgespräch|Fairer Handel=Produkte im Supermarkt vergleichen|Klimaschutz weltweit=Zeitungsartikel mitbringen",
"Wahlen und Parteien":"Wahlgrundsätze=Fünf Grundsätze auswendig lernen|Erst- und Zweitstimme=Arbeitsblatt Stimmzettel|Wahlprogramme vergleichen=Zwei Parteien vergleichen|Juniorwahl=Ergebnis auswerten",
"Elektrische Schaltungen":"Stromkreis und Schaltzeichen=Schaltzeichen lernen|Reihenschaltung=Schaltplan sauber zeichnen|Parallelschaltung=Arbeitsblatt Parallelschaltung|Messen von Spannung und Strom=Messwerte ins Reine schreiben|Löten=Regeln zum Löten lernen",
"Arbeiten mit Metall":"Metalle und Eigenschaften=Steckbrief zu einem Metall|Messen mit dem Messschieber=Ablesen üben, Arbeitsblatt|Biegen und Feilen=Arbeitsplan schreiben|Gewinde schneiden=Werkzeugliste ergänzen",
"Terme und Gleichungen":"Terme aufstellen=Buch S. 12 Nr. 1 und 2|Ausmultiplizieren=Buch S. 15 Nr. 4 a bis f|Binomische Formeln=Formeln auswendig lernen|Ausklammern=Arbeitsblatt Ausklammern|Gleichungen lösen=Buch S. 22 Nr. 3|Sachaufgaben mit Gleichungen=Buch S. 25 Nr. 2|Übungen zu Termen=Checkliste ausfüllen",
"Lineare Funktionen":"Zuordnung und Funktion=Wertetabelle fertig ausfüllen|Steigung=Buch S. 38 Nr. 2|Achsenabschnitt=Buch S. 40 Nr. 1 a bis d|Graphen zeichnen=Drei Geraden sauber zeichnen|Funktionsgleichung ablesen=Arbeitsblatt Geraden|Schnittpunkte=Buch S. 47 Nr. 5|Übungen zu linearen Funktionen=Lernplan Aufgabe 4",
"Prozente und Zinsen":"Grundwert, Prozentwert, Prozentsatz=Merkkasten ins Heft übertragen|Rabatt und Aufschlag=Zwei Werbeprospekte mitbringen|Mehrwertsteuer=Kassenbon auswerten|Zinsen berechnen=Buch S. 64 Nr. 3|Tageszinsen=Buch S. 67 Nr. 1|Übungen zu Prozenten=Checkliste ausfüllen",
"Dreiecke und Vierecke":"Flächeninhalt des Dreiecks=Buch S. 78 Nr. 2|Parallelogramm=Buch S. 81 Nr. 1|Trapez=Arbeitsblatt Trapez|Drachen und Raute=Buch S. 86 Nr. 4|Zusammengesetzte Figuren=Grundriss des eigenen Zimmers zeichnen|Übungen zu Flächen=Lernplan Aufgabe 4",
"Prismen":"Prismen erkennen=Drei Verpackungen mitbringen|Netz und Oberfläche=Netz sauber zeichnen|Volumen=Buch S. 98 Nr. 2|Umrechnen von Einheiten=Arbeitsblatt Einheiten|Übungen zu Prismen=Checkliste ausfüllen",
"Zufall und Wahrscheinlichkeit":"Zufallsversuche=50-mal würfeln und Tabelle ausfüllen|Relative Häufigkeit=Buch S. 112 Nr. 1|Wahrscheinlichkeit berechnen=Buch S. 115 Nr. 3|Zweistufige Versuche=Arbeitsblatt Glücksrad",
"Familie und Zusammenleben":"Familienformen=Eigene Definition aufschreiben|Aufgaben in der Familie=Wochenplan ausfüllen|Rechte von Kindern=Buch S. 12 lesen, Nr. 1|Konflikte lösen=Rollenkarte vorbereiten",
"Mitbestimmen in der Gemeinde":"Aufgaben der Gemeinde=Schaubild beschriften|Gemeinderat und Bürgermeisteramt=Buch S. 26 Nr. 2|Haushalt der Gemeinde=Tabelle auswerten|Jugendliche reden mit=Eine Idee für den eigenen Ort notieren",
"Werbung und Verbraucher":"Wie Werbung wirkt=Eine Anzeige untersuchen|Kaufvertrag=Fall 1 schriftlich lösen|Umtausch und Garantie=Buch S. 41 Nr. 3|Einkaufen im Internet=Checkliste anlegen",
"Umwelt und Nachhaltigkeit":"Ökologischer Fußabdruck=Eigenen Fußabdruck berechnen|Müll vermeiden=Eine Woche Verpackungen zählen|Energie sparen=Stromzähler ablesen|Nachhaltig handeln=Plakat fertigstellen",
"Jugend und Recht":"Rechte und Pflichten nach Alter=Tabelle im Heft ergänzen|Taschengeldparagraf=Fall 2 schriftlich lösen|Jugendschutzgesetz=Buch S. 18 lesen, Nr. 1|Strafmündigkeit=Stichworte zum Fallbeispiel|Ablauf einer Gerichtsverhandlung=Rollenkarte vorbereiten",
"Demokratie in Deutschland":"Grundrechte im Grundgesetz=Artikel 1 bis 5 lesen|Gewaltenteilung=Schaubild abzeichnen und beschriften|Bundestag und Bundesrat=Buch S. 34 Nr. 2|Weg der Gesetzgebung=Schritte in eigenen Worten aufschreiben|Aufgaben der Parteien=Eine Partei auswählen, Steckbrief anlegen|Bürgerbeteiligung vor Ort=Zeitungsartikel aus dem Lokalteil mitbringen",
"Medien und Meinung":"Medien im Alltag=Einen Tag lang Medientagebuch führen|Nachricht und Kommentar=Je ein Beispiel ausschneiden|Falschmeldungen erkennen=Eine Meldung mit der Checkliste prüfen|Pressefreiheit=Buch S. 52 lesen, Nr. 3",
"Europa":"Europa und die EU=Länder auf der Karte beschriften|Geschichte der Einigung=Zeitleiste fertigstellen|Organe der EU=Schaubild lernen|Binnenmarkt und Euro=Buch S. 24 Nr. 2|Europäisches Parlament=Stichworte zum Kurzvortrag|Zukunft der EU=Eigene Meinung in fünf Sätzen",
"Frieden und Sicherheit":"Was bedeutet Frieden?=Eigene Definition aufschreiben|Ursachen von Konflikten=Zeitungsartikel mitbringen|Aufgaben der Vereinten Nationen=Buch S. 42 lesen, Nr. 2|Der Sicherheitsrat=Rolle für das Planspiel vorbereiten|NATO und Bündnisse=Tabelle ergänzen|Friedenssicherung an einem Beispiel=Stichworte zum Kurzvortrag",
"Sicher arbeiten in der Werkstatt":"Werkstattordnung=Werkstattordnung unterschreiben lassen|Werkzeuge und ihre Namen=Werkzeugblatt beschriften|Sicher sägen und feilen=Regeln auswendig lernen|Werkstattführerschein=Schutzbrille mitbringen",
"Technisches Zeichnen":"Linienarten und Blattaufteilung=Schriftfeld sauber zeichnen|Bemaßung=Werkstück mit Maßen fertig zeichnen|Dreitafelprojektion=Seitenansicht ergänzen|Zeichnen im Maßstab=Streichholzschachtel im Maßstab 2 : 1 zeichnen|Schrägbild=Arbeitsblatt Schrägbild|Eigene Werkstückzeichnung=Zeichnung mit Stückliste fertigstellen",
"Werkstück aus Holz":"Holzarten und Eigenschaften=Zwei Holzproben mitbringen|Arbeitsplan erstellen=Arbeitsplan fertig schreiben|Anreißen und Sägen=Materialliste schreiben|Bohren an der Ständerbohrmaschine=Regeln zum Bohren lernen|Leimen und Schleifen=Werkstück beschriften"};
function demoStunden(g,HEUTE){
  const L=termine(g.id).filter(t=>t.d<=HEUTE), letzte=L.length-1;
  const N=["Aufgaben besprochen, die letzte ist noch offen","Partnerarbeit, lief gut","Neues Thema eingeführt, Beispiel nächstes Mal wiederholen","Fragen gesammelt, Tafelbild fotografiert"];
  for(const r of [...new Set(L.map(t=>t.r))]){
    const Q=termine(g.id).filter(t=>t.r===r), T=(DEMO_THEMEN[reihe(r)?.titel]||"Einführung=Stichworte ins Heft|Stationenlernen=Station zu Hause beenden|Übungsstunde=Arbeitsblatt fertigstellen").split("|").map(x=>x.split("="));
    /* auf die Stunden der Reihe verteilt; geht ein Thema länger, heißt es „Übung“. Ab und zu bleibt ein Feld leer */
    Q.forEach((t,j)=>{const i=letzte-L.indexOf(t); if(i>letzte) return;
      const n=Math.floor(j*T.length/Q.length), neu=!j||Math.floor((j-1)*T.length/Q.length)!==n, s=S.std[t.key]??={};
      if(i&&i%6!==5) s.th=T[n][0]+(neu||T[n][0].startsWith("Übung")?"":", Übung");
      if(!i||neu) s.ha=T[n][1];
      if(i<24&&i%3!==2) s.notiz=N[i%4];
      if(!Object.keys(s).length) delete S.std[t.key]});
  }
}

/* Testklasse 9a Mathe: kommt zu den vorhandenen Klassen dazu und belegt nur freie Stunden. Alle Namen sind ausgedacht. */
const TEST_NAMEN="Ackermann Lilly|Bauer Jannik|Bektaş Selin|Brück Anna|Cordes Mattis|Diallo Amadou|Eckert Paula|Falk Simon|Gärtner Lena|Hesse Philipp|Ilić Milan|Jacobs Merle|Kern Bastian|Klein Sina|König Rafael|Lindner Jana|Meier Tobias|Novak Eva|Oster Kilian|Polat Azra|Reuter Nico|Seidel Marta|Tran Linh|Ulrich Hannes|Weber Laura", TEST_GS="wmwwmmwmwmmwmwmwmwmwmwwmw";
const testDa=()=>S.klassen.some(k=>k.name.toLowerCase()==="9a");
function testklasse(){
  const z=wuerfel(909), id=p=>p+S.nr++, kl=id("k"), g=id("g"), h=heute(), bis=plus(h<=S.jahr.bis?h:plus(S.jahr.bis,1),-1), ab=+S.jahr.von.slice(0,4)-15+"-10-01";
  /* vor die erste Klasse, die im Namen danach kommt: 9a, 9b, 10a */
  const vor=(L,name,x)=>{const i=L.findIndex(y=>!y.kurs&&name(y).localeCompare("9a","de",{numeric:true})>0);L.splice(i<0?L.length:i,0,x)};
  vor(S.gruppen,y=>klasse(y.kl).name,{id:g,kl,fach:"Mathematik",raum:"B 204"});
  vor(S.klassen,y=>y.name,{id:kl,name:"9a",schueler:TEST_NAMEN.split("|").map((n,i)=>{const t=n.split(" ");return {id:id("s"),nach:t[0],vor:t[1],gs:TEST_GS[i],nr:String(9100+i*3),geb:plus(ab,Math.floor(z()*365))}})});
  S.gewicht.Mathematik??=50;
  for(const w of wochen()){
    const frei=(t,s)=>![...w.plan,...w.sonst].some(p=>p.tag===t&&p.std===s); let n=0;
    /* zuerst Doppelstunden an zwei Tagen, sonst einzelne freie Stunden */
    for(const lang of [2,1]) for(let t=5;t>0;t--) for(let s=1;s+lang-1<=6&&n+lang<=4;s++) if(!w.plan.some(p=>p.tag===t&&p.g===g)&&frei(t,s)&&frei(t,s+lang-1)){for(let i=0;i<lang;i++)w.plan.push({tag:t,std:s+i,g});n+=lang}
  }
  for(const [titel,std] of DEMO_REIHEN["9b-M"]) S.reihen.push({id:id("r"),g,titel,std,ab:""});
  const L=klasse(kl).schueler, koennen={}; S.plaene.push({id:id("p"),kl,name:"Tischreihen",ab:S.jahr.von+"|1",...vorlage("reihen",L.map(s=>s.id))});
  neuRechnen(); for(const s of L) koennen[s.id]=z()*2-.6;
  demoEintraege(gruppe(g),z,koennen,bis); demoStunden(gruppe(g),bis);
  const T=termine(g).filter(t=>t.d<=bis&&!t.aus), weg=new Set(S.e.filter(e=>e.g===g&&e.a==="ab").map(e=>e.s+e.d+e.t));
  for(const t of T) for(const s of L) if(!weg.has(s.id+t.d+t.std)&&z()<(koennen[s.id]<.2?.09:.02)) S.e.push({i:S.nr++,s:s.id,g,d:t.d,t:t.std,a:"ha",w:1});
  neuRechnen();
  const b=S.zeitraeume.find(q=>q.id==="z1"); if(b&&S.eck.b1&&S.eck.b1<=h){fuelleZeit(b,g);fixiere(b,g,S.eck.b1)}
  const t=T.at(-1), nz=(a,s,r,d,x,k)=>S.notiz.push({i:S.nr++,a,s:L[s].id,g:a==="f"||a==="s"?"":g,r,d,x,...(k===undefined?{}:{k})});
  if(t){nz("s",3,"",t.d,"Möchte sich mündlich öfter melden.");nz("t",7,t.key,t.d,"Hat Aufgabe 4 an der Tafel vorgerechnet.")}
  nz("f",11,"",S.jahr.von,"Klassensprecher","KS"); nz("f",20,"",S.jahr.von,"Sitzt vorn (Brille)",""); demoKat(S);
  return g;
}

/* mit welchem Schuljahr ein neues Ted beginnt: mit dem laufenden, ab den Sommerferien mit dem nächsten */
function jahrStart(){let s=leererStand();while(heute()>s.jahr.bis){const n=naechstesJahr(s,false);if(!n)break;s=n.s}return s}
const jahrName=s=>{const j=+s.jahr.von.slice(0,4);return j+"/"+String(j+1).slice(2)};
/* ausgedachte Termine für die Beispieldaten ab 2027/28: Beratungstage Anfang Dezember und Ende April, Zeugniskonferenz eine Woche
   vor dem letzten Schultag des Halbjahres, Noteneingabe vier Tage davor, Klasse 10 zwei Wochen früher fertig. Arbeitet auf S. */
function demoTermine(){
  const e=S.eck, j=+S.jahr.von.slice(0,4), o=ostern(j+1), zu=d=>tagNr(d)%6===0||!!frei(d), vor=d=>{while(zu(d))d=plus(d,-1);return d}, nach=d=>{while(zu(d))d=plus(d,1);return d};
  const ab=(d,t)=>{while(tagNr(d)!==t)d=plus(d,1);return d};
  S.frei=[]; const b2=nach(ab((j+1)+"-04-27",1));
  for(const [name,d] of [["Beweglicher Ferientag",plus(o,-48)],["Fortbildungstag 1",plus(o,-47)],["Fortbildungstag 2",vor(plus(b2,-4))],["Beweglicher Ferientag",plus(o,40)]]) if(!zu(d)) S.frei.push({name,von:d,bis:d});
  e.b1=nach(ab(j+"-12-01",4)); e.b2=b2; e.mn=vor(plus(b2,-21));
  const ende=(d,zk,ne)=>{e[zk]=vor(plus(d,-7));e[ne]=vor(plus(e[zk],-4))};
  e.zg10=vor(plus(S.jahr.bis,-14)); ende(e.hz,"zk","ne"); ende(S.jahr.bis,"zk2","ne2"); ende(e.zg10,"zk10","ne10");
  abschnitte(S); neuRechnen();
}
/* bis wann die Beispieldaten gefüllt sind: bis Silvester das 1. Halbjahr, ab Januar schon das 2. Halbjahr bis kurz nach dem Beratungstag */
function demoBis(){
  let d=heute()<(+S.jahr.von.slice(0,4)+1)+"-01-01"?plus(FERIEN.find(f=>f[0]==="Weihnachtsferien"&&f[1]>S.jahr.von)[1],-1):S.eck.b2?plus(S.eck.b2,11):plus(S.eck.hz,80);
  while(tagNr(d)%6===0||frei(d)) d=plus(d,-1); return d;
}
/* Endnoten aller Abschnitte, die schon vorbei sind, sind gespeichert */
function demoEndnoten(g,HEUTE){
  for(const [z,d] of [["z1",S.eck.b1],["z2",S.eck.hz],["z3",S.eck.b2],["z4",S.jahr.bis]]){const b=S.zeitraeume.find(q=>q.id===z);if(b&&d&&d<=HEUTE){fuelleZeit(b,g);fixiere(b,g,d)}}
}
/* eingetragene Termine, Zeiträume und Stundenzeiten bleiben beim Neuladen stehen */
const BEHALTEN=["thema","drehen","jahr","eck","zeitraeume","frei","ut","tage","zeiten","nStd","fachFarbe","mark"];
/* Beispieldaten erkennt Ted an den festen Kennungen; sobald eigene Klassen oder Schüler dabei sind, zählt ein Schuljahr nicht mehr dazu */
const istDemo=s=>s.klassen.length>0&&s.klassen.every(k=>(k.id in DEMO_STAENDIG)&&k.schueler.every(x=>x.id.startsWith(k.id+"-")));
/* Beispieldaten für das laufende und das letzte Schuljahr, ältere Beispieljahre fallen weg. Jahre mit eigenen Klassen bleiben unberührt. */
function beispielJahre(alt){
  const ziel=jahrStart(), name=jahrName(ziel), j=+name.slice(0,4), vorn=(j-1)+"/"+String(j).slice(2), J=T.jahre;
  if(alt) J[T.aktiv]=alt;
  const aussehen=alt||ziel, vor=J[vorn];
  if(!vor||istDemo(vor)){
    const s=j-1===2026?leererStand():naechstesJahr({...leererStand(),jahr:{von:(j-2)+"-09-01"}},false)?.s;
    if(s){s.thema=aussehen.thema;s.drehen=aussehen.drehen;beispielStand(vor,s);J[vorn]=S}
  }
  for(const k of Object.keys(J)) if(k<vorn&&istDemo(J[k])) delete J[k];
  beispielStand(alt&&T.aktiv===name?alt:null); S.thema=aussehen.thema; S.drehen=aussehen.drehen; T.aktiv=name; J[name]=S; neuRechnen();
}
/* Notizen in allen Kategorien, über die Klassen verteilt; am Beratungstag nur, wenn er schon vorbei ist */
function demoGespraeche(HEUTE){
  const nz=(s,g,d,kat,x)=>{while(tagNr(d)%6===0)d=plus(d,-1);if(d&&d<=HEUTE)S.notiz.push({i:S.nr++,a:"s",s,g,r:"",d,x,kat})}, v=n=>plus(S.jahr.von,n);
  nz("9b-04","9b-M",v(34),"e","Telefonat mit den Eltern: Hausaufgaben werden ab jetzt zu Hause kontrolliert.");
  nz("9b-11","",v(48),"g","Fühlt sich am neuen Sitzplatz wohler, kann dort bleiben.");
  nz("10a-03","10a-P",v(41),"u","Hat ein Plakat zu den Wahlen gestaltet, hängt im Flur.");
  nz("10a-07","10a-M",v(62),"e","Eltern wünschen Übungsmaterial für die Abschlussprüfung.");
  nz("10a-16","",v(55),"g","Sucht ein Praktikum im Handwerk, Kontakt zur Berufsberatung vermittelt.");
  nz("10c-07","10c-M",v(70),"e","Gespräch mit Eltern: Förderkurs Mathe am Mittwoch vereinbart.");
  nz("10c-13","10c-P",v(27),"u","Kann Diskussionen gut leiten.");
  nz("09TE-03","09TE-T",v(50),"u","Arbeitet an der Bohrmaschine sehr sorgfältig.");
  if(S.eck.b1) for(const [s,g,x] of [["9b-02","9b-M","Ziel: jede Stunde einmal melden."],["10a-12","10a-M","Übungsblätter zu Gleichungen mitgegeben."],["10c-09","10c-P","Zeitung lesen, Referat im 2. Halbjahr geplant."]]) nz(s,g,S.eck.b1,"b",x);
  if(S.eck.b2) for(const [s,g,x] of [["10a-07","10a-M","Mitarbeit deutlich besser, weiter so."],["9b-04","9b-M","Hausaufgaben jetzt fast immer vollständig."]]) nz(s,g,S.eck.b2,"b",x);
}
/* im 2. Halbjahr rutschen einige auf 5, damit es etwas zu mahnen gibt; im 1. Halbjahr standen sie auf 4 */
function demoSchwach(HEUTE){
  if(HEUTE<=S.eck.hz) return;
  for(const [g,...L] of [["9b-M","07","19"],["9b-P","14"],["10a-M","09","22"],["10a-P","20"],["10c-M","04","15"]]) for(const nr of L){
    const sid=g.split("-")[0]+"-"+nr;
    for(const l of S.lst) if(l.g===g&&l.noten[sid]&&l.noten[sid]!=="n.v.") l.noten[sid]=l.d>S.eck.hz?"5":"4";
    for(const r of S.reihen) if(r.g===g&&S.noten["r|"+r.id+"|"+sid+"|m"]) S.noten["r|"+r.id+"|"+sid+"|m"]=spanne(r)?.bis>S.eck.hz?"5+":"4";
  }
}
/* ist der Termin für Mahnungen vorbei, sind alle Schüler mit Stand 5 gemahnt bis auf einen je Gruppe: der bleibt zum Ausprobieren offen */
function demoMahnungen(HEUTE){
  if(!S.eck.mn||S.eck.mn>HEUTE) return; neuRechnen();
  for(const g of S.gruppen) for(const s of mahnOffen(g.id).slice(1)) S.mahn[g.id+"|"+s.id]=S.eck.mn;
}
function demoNotizen(vor){
  for(const k in DEMO_STAENDIG) if(klasse(k)) for(const [n,q,x] of DEMO_STAENDIG[k]){
    const f=STAENDIG.find(s=>s[0]===q), nr=vor&&f?.[2]?n+3:n;
    S.notiz.push({i:S.nr++,a:"f",s:k+"-"+String(nr).padStart(2,"0"),g:"",r:"",d:plus(S.jahr.von,8),k:q,x:x||f[1]});
  }
}
/* füllt S: das laufende Schuljahr bis demoBis() oder, mit vor, ein ganzes abgeschlossenes Schuljahr */
function beispielStand(alt,vor){
  S=vor||jahrStart(); if(alt) for(const f of BEHALTEN) if(alt[f]!==undefined) S[f]=structuredClone(alt[f]);
  for(const f of alt?.utAlt||[]) delete S.ut?.[f];
  S.nStd=Math.max(6,S.nStd); neuRechnen(); if(!S.eck.b1&&!S.eck.b2&&!S.frei.length) demoTermine();
  const z=wuerfel(2027), HEUTE=vor?S.jahr.bis:demoBis(), von=S.jahr.von, j=+von.slice(0,4)+(vor?1:0), R=vor?DEMO_VORJAHR:DEMO_REIHEN;
  const zg=wuerfel(77), geb=k=>plus((k==="9b"?j-15:j-16)+"-10-01",Math.floor(zg()*365)); let nr=4100;
  for(const k in DEMO_NAMEN) S.klassen.push({id:k,name:vor?k.replace(/^\d+/,x=>x-1):k,schueler:DEMO_NAMEN[k].split("|").map((n,i)=>{const t=n.split(" ");return {id:k+"-"+String(i+1).padStart(2,"0"),nach:t[0],vor:t[1],gs:DEMO_GS[k][i],nr:String(nr+=1+Math.floor(zg()*6)),geb:geb(k)}})});
  for(const k of ["9b","10a","10c"]){
    S.gruppen.push({id:k+"-M",kl:k,fach:"Mathematik",raum:"B 204"});
    S.gruppen.push({id:k+"-P",kl:k,fach:"Politik",raum:"A 112"});
  }
  const w=[["10a-M","10a-M","9b-M","10c-P","10c-M","10c-M"],["9b-M","9b-M",0,"10a-P","10c-M",0],["10c-M",0,"10a-M",0,"9b-P","9b-P"],["10a-P","10c-P",0,"9b-M",0,0],[0,"10a-M",0,0,0,0]];
  w.forEach((t,i)=>t.forEach((g,j)=>{if(g)S.plan.push({tag:i+1,std:j+1,g})}));
  for(const g in R) for(const [titel,std] of R[g]) S.reihen.push({id:"r"+S.nr++,g,titel,std,ab:""});
  for(const k of S.klassen){
    S.plaene.push({id:"p"+S.nr++,kl:k.id,name:"Tischreihen",ab:von+"|1",...vorlage("reihen",k.schueler.map(s=>s.id))});
  }
  neuRechnen();
  const koennen={};
  for(const k of S.klassen) for(const s of k.schueler) koennen[s.id]=z()*2-.6;
  for(const g of S.gruppen) demoEintraege(g,z,koennen,HEUTE);
  /* eine vergangene Gruppenarbeit, damit der Verlauf der Sitzpläne etwas zeigt */
  const t=termine("10a-M").filter(t=>t.d<=HEUTE).pop();
  const p={id:"p"+S.nr++,kl:"10a",name:"Gruppenarbeit "+kurzDatum(t.d),ab:"",...vorlage("g4",mische(klasse("10a").schueler.map(s=>s.id),z))};
  S.plaene.push(p); S.std[t.key]={plan:p.id,notiz:"Gruppenarbeit: Brücken modellieren"};
  /* Hausaufgaben in jeder zweiten Stunde und in der letzten vor heute */
  for(const g of S.gruppen) demoStunden(g,HEUTE);
  neuRechnen();
  if(!vor) demoSchwach(HEUTE);
  /* Endnoten zum ersten Beratungstag sind schon gespeichert, die späteren Abschnitte laufen noch */
  for(const g of S.gruppen) demoEndnoten(g.id,HEUTE);
  if(vor) return demoNotizen(true);
  const nz=(a,s,g,r,d,x,kat)=>S.notiz.push({i:S.nr++,a,s,g,r,d,x,...(kat?{kat}:{})}), l=S.lst.find(l=>l.g==="10a-M");
  nz("s","10a-05","","",plus(von,69),"Möchte nach der 10 in die Oberstufe wechseln.","g");
  nz("s","10a-08","10a-M","",plus(von,90),"Hat Nachhilfe angeboten, kann anderen gut erklären.");
  nz("t","10a-05","10a-M",t.key,t.d,"Hat die Ergebnisse der Gruppe vorgestellt.");
  nz("t","10a-12","10a-M",t.key,t.d,"Aufgabe 4 noch einmal besprechen.");
  nz("l","10a-05","10a-M",l.id,l.d,"Rechenweg gut, Einheiten vergessen.");
  if(S.eck.b1) nz("z","10a-05","10a-M","z1@10a-M",S.eck.b1,"Im Gespräch: mündlich öfter melden.");
  technikKurs(HEUTE); politikGruppen(HEUTE); demoNotizen(); demoGespraeche(HEUTE); demoMahnungen(HEUTE); demoKat(S);
}
/* Beispielkurs 09 Technik: 15 Teilnehmer, 5 davon stehen schon in der 9b, die anderen 10 kommen aus Klassen ohne eigenen Unterricht.
   Eigener Zufall, damit die übrigen Beispieldaten gleich bleiben. Alle Namen sind ausgedacht. */
const TECHNIK_NAMEN="Albers Jonte 9a m|Baran Defne 9c w|Claßen Henrik 9d m|Dreier Maja 9a w|Esser Linus 9c m|Fuchs Emil 9d m|Greven Carla 9a w|Hamdan Yusuf 9c m|Jansky Ole 9d m|Lütke Nora 9c w";
function technikKurs(HEUTE){
  const z=wuerfel(1909), kl="09TE", g=kl+"-T";
  S.klassen.push({id:kl,name:"09 Technik",kurs:true,mit:[2,6,11,17,22].map(i=>klasse("9b").schueler[i].id),schueler:TECHNIK_NAMEN.split("|").map((n,i)=>{const [nach,vor,k,gs]=n.split(" ");return {id:kl+"-"+String(i+1).padStart(2,"0"),nach,vor,gs,kl:k,nr:String(4700+i*4),geb:plus((+S.jahr.von.slice(0,4)-15)+"-10-01",Math.floor(z()*365))}})});
  S.gruppen.push({id:g,kl,fach:"Technik",raum:"Werkraum"}); S.gewicht.Technik??=40;
  S.plan.push({tag:4,std:5,g},{tag:4,std:6,g});
  for(const [titel,std] of [["Sicher arbeiten in der Werkstatt",8],["Technisches Zeichnen",12],["Werkstück aus Holz",14],["Elektrische Schaltungen",14],["Arbeiten mit Metall",12]]) S.reihen.push({id:"r"+S.nr++,g,titel,std,ab:""});
  const L=leute(klasse(kl)), koennen={}; S.plaene.push({id:"p"+S.nr++,kl,name:"Werkbänke",ab:S.jahr.von+"|1",...vorlage("g3",L.map(s=>s.id))});
  neuRechnen(); for(const s of L) koennen[s.id]=z()*2-.6;
  demoEintraege(gruppe(g),z,koennen,HEUTE); demoStunden(gruppe(g),HEUTE); neuRechnen();
  demoEndnoten(g,HEUTE);
}
/* Beispiel einer abgeschlossenen Gruppenarbeit: 10a Politik, drei Stunden im Dezember, eigene Tische, je Gruppe Thema und Note */
function politikGruppen(HEUTE){
  const g="10a-P", T=termine(g).filter(t=>!t.aus&&t.d<=HEUTE), z=wuerfel(1010);
  /* die letzten drei Stunden ohne Test, die Stunde danach gilt wieder der normale Sitzplan */
  let i=T.length-5; while(i>0&&S.lst.some(l=>l.g===g&&l.d>=T[i].d&&l.d<=T[i+2].d)) i--;
  const L=T.slice(i,i+3), nach=T[i+3];
  const ids=mische(sch(g).map(s=>s.id),z), G=Array.from({length:6},(_,i)=>ids.filter((_,j)=>j%6===i)), ab=abWert(L[0].d,L[0].std);
  const l={id:"l"+S.nr++,...lstBau("Gruppenarbeit",g,L[0]),titel:"Friedenssicherung in der Welt",th:"Friedenssicherung in der Welt",von:L[0].d,d:L.at(-1).d,gn:6,gr:{},gm:{},
    gt:{1:"Vereinte Nationen",2:"NATO",3:"Europäische Union",4:"Bundeswehr im Ausland",5:"Hilfsorganisationen",6:"Diplomatie und Verträge"}};
  G.forEach((m,i)=>{const n=["2+","1-","3","2","3+","2-"][i];l.gm[i+1]=n;for(const s of m){l.gr[s]=i+1;l.noten[s]=n}});
  /* eine eigene Note abweichend von der Gruppe */
  l.noten[G[2][0]]="2-";
  S.lst.push(l); S.plaene.push({id:"p"+S.nr++,kl:"10a",name:"Gruppenarbeit Frieden",ab,seit:ab,bis:abWert(nach.d,nach.std),gr:1,g,lst:l.id,...grPlatz(G)});
  for(const t of L) if(S.std[t.key]) delete S.std[t.key].th;
  neuRechnen();
}
/* Fassung des Programms, gleich mit FACH in sw.js. Daran erkennt Ted, ob online eine neuere liegt. Hochzählen nur mit hoch.mjs. */
const FASSUNG="ted-80";
/* Buildnummer Jahr.Name: Vornamen berühmter Forscherinnen und Forscher von A bis Z, jedes Jahr neu. Hochzählen nur mit hoch.mjs. */
const BAU="27.hypatia";
const FORSCHER={ada:"Ada Lovelace, Mathematik",blaise:"Blaise Pascal, Mathematik",carl:"Carl Friedrich Gauß, Mathematik",dorothy:"Dorothy Hodgkin, Chemie",emmy:"Emmy Noether, Mathematik",felix:"Felix Klein, Mathematik",grace:"Grace Hopper, Informatik",hypatia:"Hypatia von Alexandria, Mathematik",isaac:"Isaac Newton, Physik",johannes:"Johannes Kepler, Astronomie",konrad:"Konrad Zuse, Informatik",lise:"Lise Meitner, Physik",marie:"Marie Curie, Physik und Chemie",nikolaus:"Nikolaus Kopernikus, Astronomie",otto:"Otto Lilienthal, Luftfahrt",pierre:"Pierre de Fermat, Mathematik",quirino:"Quirino Majorana, Physik",rosalind:"Rosalind Franklin, Chemie",sofja:"Sofja Kowalewskaja, Mathematik",tycho:"Tycho Brahe, Astronomie",ursula:"Ursula Franklin, Physik",vera:"Vera Rubin, Astronomie",wilhelm:"Wilhelm Conrad Röntgen, Physik",xavier:"Xavier Le Pichon, Geologie",yvonne:"Yvonne Choquet-Bruhat, Mathematik",zacharias:"Zacharias Janssen, Optik"};
