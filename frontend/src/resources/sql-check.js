const base='https://cdn.jsdelivr.net/npm/sql.js@1.13.0/dist/';
importScripts(base+'sql-wasm.js');
onmessage=async ({data:{source,fixtures,reference,schema}})=>{
 try{
  const SQL=await initSqlJs({locateFile:file=>base+file});
  const results=fixtures.map(([customers,orders])=>{
   const db=new SQL.Database();
   try{
    for(const table of schema.split('\n'))db.run('CREATE TABLE '+table);
    schema.split('\n').forEach((table,i)=>{
      const name=table.split('(')[0];
      for(const row of (i?orders:customers))db.run('INSERT INTO '+name+' VALUES ('+row.map(()=>'?').join(',')+')',row);
    });
    db.run('PRAGMA query_only=ON');
    const expected=db.exec(reference)[0]?.values||[];
    if(!/^\s*(SELECT|WITH)\b/i.test(source))throw Error('Start with SELECT or WITH.');
    const statements=[...db.iterateStatements(source)].length;
    if(statements!==1)throw Error('Submit one statement.');
    const values=db.exec(source)[0]?.values||[];
    return {expected,actual:JSON.stringify(values).slice(0,500),ok:JSON.stringify(values)===JSON.stringify(expected)};
   }finally{db.close()}
  });
  postMessage({done:true,result:JSON.stringify(results)});
 }catch(e){postMessage({done:true,text:e.message})}
};
