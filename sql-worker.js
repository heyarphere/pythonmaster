const base='https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/';
importScripts(base+'sql-wasm.js');
onmessage=async ({data})=>{
  try{
    const SQL=await initSqlJs({locateFile:file=>base+file});
    const db=new SQL.Database();
    db.run("CREATE TABLE books(id INTEGER PRIMARY KEY,title TEXT); INSERT INTO books VALUES (1,'Python'),(2,'FastAPI')");
    const rows=db.exec(data);
    postMessage(rows.map(x=>[x.columns,...x.values.slice(0,100)].map(r=>r.join(' | ')).join('\n')).join('\n') || 'Done. No rows.');
    db.close();
  }catch(e){postMessage(e.message);}
};
