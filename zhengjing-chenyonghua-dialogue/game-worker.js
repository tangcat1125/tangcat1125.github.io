'use strict';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const prefix=new URL('play/',self.registration.scope).pathname;
const headers={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
self.addEventListener('fetch',e=>{
  const url=new URL(e.request.url);
  if(url.origin!==self.location.origin||!url.pathname.startsWith(prefix))return;
  e.respondWith(serve(e,url.pathname.slice(prefix.length)));
});
function requestAsset(client,token,path){
  return new Promise(resolve=>{
    const ch=new MessageChannel();
    const finish=value=>{clearTimeout(timer);ch.port1.close();resolve(value);};
    const timer=setTimeout(()=>finish(null),25000);
    ch.port1.onmessage=e=>finish(e.data);
    try {client.postMessage({kind:'rise-fall-asset',token,path},[ch.port2]);}catch {finish(null);}
  });
}
async function serve(e,tail){
  const req=e.request, cut=tail.indexOf('/');
  let path;
  const token=tail.slice(0,cut);
  try {path=decodeURIComponent(tail.slice(cut+1));}catch {path='';}
  if(cut===-1||!path||!/^[a-f0-9-]{36}$/.test(token))return new Response('Not found',{status:404,headers});
  if(req.method!=='GET'&&req.method!=='HEAD')return new Response(null,{status:405,headers});
  const gatePaths=[new URL('./',self.registration.scope).pathname,new URL('index.html',self.registration.scope).pathname];
  const clients=(await self.clients.matchAll({type:'window',includeUncontrolled:true})).filter(c=>gatePaths.includes(new URL(c.url).pathname));
  const entries=await Promise.all(clients.map(c=>requestAsset(c,token,path)));
  const file=entries.find(value=>value?.buffer instanceof ArrayBuffer);
  if(!file){
    if(entries.some(value=>value?.unavailable))return new Response('Try again',{status:503,headers});
    if(entries.some(value=>value?.missing))return new Response('Not found',{status:404,headers});
    const link=self.registration.scope;
    return req.mode==='navigate' ? Response.redirect(link,302) : new Response('Locked',{status:401,headers});
  }
  const h=new Headers(headers);
  h.set('Content-Type',file.type);h.set('Content-Length',String(file.buffer.byteLength));
  if(file.type==='audio/mpeg'){
    h.set('Accept-Ranges','bytes');
    const range=req.headers.get('Range'), m=range&&/^bytes=(\d*)-(\d*)$/.exec(range);
    const length=file.buffer.byteLength;
    if(range){
      const start=m&&m[1]?Number(m[1]):m&&m[2]?Math.max(0,length-Number(m[2])):length;
      const end=m&&m[1]&&m[2]?Math.min(length-1,Number(m[2])):length-1;
      if(!m||start>=length||start>end){h.set('Content-Range','bytes */'+length);h.delete('Content-Length');return new Response(null,{status:416,headers:h});}
      h.set('Content-Range','bytes '+start+'-'+end+'/'+length);h.set('Content-Length',String(end-start+1));
      return new Response(req.method==='HEAD'?null:file.buffer.slice(start,end+1),{status:206,headers:h});
    }
  }
  return new Response(req.method==='HEAD'?null:file.buffer,{headers:h});
}
