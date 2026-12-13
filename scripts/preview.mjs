import http from "node:http";
import {DatabaseSync} from "node:sqlite";
import {readFileSync, statSync} from "node:fs";
const db=new DatabaseSync(":memory:");
db.exec(readFileSync("drizzle/0000_study.sql","utf8"));
const DB={prepare(sql){return {bind(...values){return {first:async()=>db.prepare(sql).get(...values) || null}}}}}
const origin="http://127.0.0.1:5727";
http.createServer(async(req,res)=>{
 try {
 const {default:worker}=await import("../worker/index.js?v="+statSync("worker/index.js").mtimeMs);
 const data=[];
 for await(const part of req)data.push(part);
 const request=new Request(origin+req.url,{method:req.method,headers:{...req.headers,"oai-authenticated-user-id":"preview"},body:data.length?Buffer.concat(data):undefined});
 const response=await worker.fetch(request,{DB});
 res.writeHead(response.status,Object.fromEntries(response.headers));
 res.end(Buffer.from(await response.arrayBuffer()));
 }catch(e){console.error(e);res.writeHead(500);res.end(String(e))}
}).listen(5727,"127.0.0.1",()=>console.log("Local: "+origin));
