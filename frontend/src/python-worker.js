// Pyodide runs locally. Only runtime files are downloaded from the CDN.
const base='https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
importScripts(base+'pyodide.js');
self.onmessage=async event=>{
  let output='';
  let lastUpdate=0;
  const log=line=>{
    if(output.length>=30000)return;
    output+=String(line).slice(0,30000-output.length)+'\n';
    if(performance.now()-lastUpdate>80){
      lastUpdate=performance.now();
      postMessage({text:output,done:false});
    }
  };
  try {
    const python=await loadPyodide({indexURL:base,stdout:log,stderr:log});
    const result=await python.runPythonAsync(event.data);
    if(result!==undefined){postMessage({text:output+String(result),done:true,result:String(result)});return;}
  } catch(error){log(error.message);}
  postMessage({text:output || 'Finished without output.',done:true});
};
