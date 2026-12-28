const base='https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/';
importScripts(base+'sql-wasm.js');
onmessage=async({data})=>{
 try{
 const SQL=await initSqlJs({locateFile:file=>base+file});
 const db=new SQL.Database();
 db.run("CREATE TABLE suspects(id INTEGER,name TEXT);INSERT INTO suspects VALUES(1,'Noor'),(2,'Ira'),(3,'Leo');CREATE TABLE crime_reports(suspect_id INTEGER,room TEXT);INSERT INTO crime_reports VALUES(1,'Gallery'),(2,'Cafe'),(3,'Gallery');CREATE TABLE alibis(suspect_id INTEGER,verified INTEGER);INSERT INTO alibis VALUES(1,1),(2,1),(3,0);PRAGMA query_only=ON");
 const query=data.code.trim().replace(/;$/,'');
 if(!/^select\s/i.test(query)||/;|--|\/\*|\b(?:load_extension|randomblob|zeroblob|printf|format|repeat|recursive)\b/i.test(query))throw Error('Use one SELECT statement without comments.');
 function read(q){return db.exec('SELECT * FROM ('+q.trim().replace(/;$/,'')+') LIMIT 12')[0]||{columns:[],values:[]}}
 const rows=read(query);
 if(data.rule==='explore'){
   const plan=db.exec('EXPLAIN QUERY PLAN '+query)[0].values.slice(0,24).map(row=>row[3]);
   db.close();postMessage({rows,plan,ok:true});return
 }
 const expected=read(data.solution);
 const same=()=>JSON.stringify(rows.values.slice().sort())===JSON.stringify(expected.values.slice().sort());
 const pattern=data.rule==='where'?/\bwhere\b/i.test(query):data.rule==='join'?/\bjoin\b/i.test(query):true;
 let ok=same()&&pattern;
 db.run("PRAGMA query_only=OFF;UPDATE suspects SET name='Dev' WHERE id=1;UPDATE suspects SET name='Sam' WHERE id=3;UPDATE crime_reports SET room='Gallery' WHERE suspect_id=2;UPDATE alibis SET verified=0 WHERE suspect_id=2;PRAGMA query_only=ON");
 const normalize=q=>JSON.stringify(read(q).values.sort());
 ok=ok&&normalize(query)===normalize(data.solution);
 db.close();postMessage({ok,rows});
 }catch(e){postMessage({error:e.message})}
};
