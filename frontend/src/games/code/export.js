import {program} from './practice.js';
const skeleton=(title,content)=>`<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>${title}</title>
<style>body{font:18px system-ui;background:#10162a;color:#afffed;padding:2rem}button{padding:1rem}</style>
</head><body>
${content}
</body></html>`;

export function exportKit(id,rule,code){
 const web='Review the text, then save it as index.html in a spare local folder. Open it in a browser. Keep real passwords and private data out of practice files.';
 switch(id){
  case 'python':return ['dungeon.py',program(rule,code),'Paste into a spare Python editor buffer. Save previous work first. Try using variables or while loops to reach the door.'];
  case 'html':return ['fortress.html.txt',skeleton('Fortress',code),web];
  case 'css':return ['defense.html.txt',skeleton('Defense',`<style>
.lane {
  height: 60vh;
  background: #233354;
  ${code}
}
.lane b { width: 18%; text-align: center; }
</style>
<section class="lane"><b>▲</b><b>▲</b><b>▲</b></section>`),web];
  case 'javascript':return ['vault.html.txt',skeleton('Vault',`<button id="lock" ${rule==='unlock'?'disabled':''}>Switch</button>
<output id="result"></output>
<script>
const codes = [2, 7, 4, 9];
const result = document.querySelector('#result');
function unlock(){ result.textContent = 'Unlocked'; }
${rule==='filter'?'result.textContent = '+code:code}
</script>`),web+' Modify the script to try other DOM methods or events.'];
  case 'sql':return ['case.sql.txt',`-- Use a fresh, disposable SQLite database.
CREATE TABLE suspects(id INTEGER, name TEXT);
INSERT INTO suspects VALUES(1,'Noor'),(2,'Ira'),(3,'Leo');
CREATE TABLE crime_reports(suspect_id INTEGER, room TEXT);
INSERT INTO crime_reports VALUES(1,'Gallery'),(2,'Cafe'),(3,'Gallery');
CREATE TABLE alibis(suspect_id INTEGER, verified INTEGER);
INSERT INTO alibis VALUES(1,1),(2,1),(3,0);
${code}`,'Open a new, empty SQLite database. Run the setup once, then change the final query to explore the evidence.'];
  case 'backend':return ['main.py.txt',`from fastapi import FastAPI

app = FastAPI()

# A single fixture response for the mission. No persistence or payment.
${code}
`,'Review and save as main.py in a separate environment with FastAPI and Uvicorn. Run python -m uvicorn main:app --host 127.0.0.1 and try /docs locally. Add request validation yourself. This starter returns only the selected example.'];
 }
}
