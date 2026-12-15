// Pyodide runs locally. Only runtime files are downloaded from the CDN.
const base='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
importScripts(base+'pyodide.js');
self.onmessage=async event=>{
  let output='';
  const log=line=>{if(output.length<30000) output+=line.slice(0,30000)+'\n';};
  try {
    const python=await loadPyodide({indexURL:base,stdout:log,stderr:log});
    const result=await python.runPythonAsync(event.data);
    if(result!==undefined) log(String(result));
  } catch(error){log(error.message);}
  postMessage(output || 'Finished without output.');
};
