// Vor jedem Upload: node hoch.mjs        zählt die Programmfassung (sw.js) hoch, nach fünf Uploads auch die Buildnummer
//                  node hoch.mjs --neu  gibt bei größeren Veränderungen sofort eine neue Buildnummer
// Den Abschnitt im CHANGELOG danach von Hand füllen: höchstens vier Änderungen, die wichtigste zuerst, alles Weitere in einer Zeile „Sonstige Verbesserungen“. Beispieldaten nie nennen.
import {readFileSync,writeFileSync} from "node:fs";
const ort=f=>new URL(f,import.meta.url), lies=f=>readFileSync(ort(f),"utf8");
let sw=lies("sw.js"), daten=lies("daten.js"), log=lies("CHANGELOG.md");
const fach=+/FACH="ted-(\d+)/.exec(sw)[1]+1, seit=+/ab ted-(\d+)/.exec(sw)[1];
sw=sw.replace(/FACH="ted-\d+/,`FACH="ted-${fach}`);
const alt=/const BAU="([^"]+)"/.exec(daten)[1], namen=[.../(\w+):"/g[Symbol.matchAll](/const FORSCHER=\{.*\}/.exec(daten)[0])].map(m=>m[1]);
let bau=alt;
if(process.argv.includes("--neu")||fach-seit>=5){
  const jahr=String(new Date().getFullYear()%100).padStart(2,"0"), [,j,name,r]=/^(\d+)\.([a-z]+)(\d*)$/.exec(alt), i=namen.indexOf(name)+1, runde=(+r||1)+(i===namen.length?1:0);
  bau=j===jahr?jahr+"."+namen[i%namen.length]+(runde>1?runde:""):jahr+"."+namen[0];
  daten=daten.replace(`const BAU="${alt}"`,`const BAU="${bau}"`); sw=sw.replace(/ab ted-\d+/,"ab ted-"+fach); log=log.replace("\n## ",`\n## ${bau}\n- \n\n## `);
}
daten=daten.replace(/const FASSUNG="ted-\d+"/,`const FASSUNG="ted-${fach}"`);
writeFileSync(ort("sw.js"),sw);writeFileSync(ort("daten.js"),daten);writeFileSync(ort("CHANGELOG.md"),log);
console.log(`ted-${fach}, Buildnummer ${bau}${bau===alt?"":" (neu)"}`);
