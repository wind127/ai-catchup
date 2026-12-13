import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
const port=Number(process.env.PORT||4173);
createServer(async(req,res)=>{
  if(!['/','/index.html'].includes(req.url.split('?')[0])){
    res.writeHead(404).end(); return;
  }
  try{
    const file=await readFile('dist/index.html');
    res.writeHead(200,{'content-type':'text/html; charset=utf-8','cache-control':'no-store'}).end(file);
  }catch{res.writeHead(500).end('Run npm run build first');}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port));
