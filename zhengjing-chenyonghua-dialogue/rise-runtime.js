const encoder = new TextEncoder();
const decode64 = s => Uint8Array.from(atob(s), c=>c.charCodeAt(0));
export const keyFromSecret = secret => crypto.subtle.importKey('raw',decode64(secret),'AES-GCM',false,['decrypt']);
export async function keyFromPassword(password, manifest) {
  const source=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:decode64(manifest.salt)},source,{name:'AES-GCM',length:256},false,['decrypt']);
}
function open(path, iv, bytes, key) {
  return crypto.subtle.decrypt({name:'AES-GCM',iv:decode64(iv),additionalData:encoder.encode('rise-fall-20261215:'+path)},key,bytes);
}
export const testKey = (edition,key) => open('@login',edition.check[0],decode64(edition.check[1]),key);
export function makeEdition(base) {
  let catalog;
  const parts=new Map();
  const url=id=>new URL(id,base);
  async function get(id) {
    const response=await fetch(url(id));
    if(!response.ok)throw Error('edition response '+response.status);
    return response;
  }
  const manifest=()=>catalog??=(async()=>{
    const out=await (await get('edition.json')).json();
    if(out.v!==1||out.iter!==600000||out.size!==786432||!Object.hasOwn(out.files,'index.html'))throw Error('edition manifest');
    return out;
  })().catch(e=>{catalog=null;throw e;});
  function part(index){
    if(parts.has(index))return parts.get(index);
    const name='part-'+String(index).padStart(2,'0')+'.bin';
    const run=get(name).then(r=>r.arrayBuffer()).then(b=>new Uint8Array(b)).catch(e=>{if(parts.get(index)===run)parts.delete(index);throw e;});
    parts.set(index,run);
    if(parts.size>14)parts.delete(parts.keys().next().value);
    return run;
  }
  async function read(path,key) {
    const m=await manifest();
    if(!Object.hasOwn(m.files,path))return null;
    const [type,iv,pos,len,gzip]=m.files[path], size=m.size;
    const first=Math.floor(pos/size), last=Math.floor((pos+len-1)/size);
    const segments=await Promise.all(Array.from({length:last-first+1},(_,i)=>part(i+first)));
    const cipher=new Uint8Array(len);
    let count=0;
    for(let index=first;index<=last;index++){
      const bytes=segments[index-first].subarray(Math.max(0,pos-index*size),Math.min(size,pos+len-index*size));
      cipher.set(bytes,count);count+=bytes.byteLength;
    }
    if(count!==len)throw Error('edition length');
    const clear=await open(path,iv,cipher,key);
    const buffer=gzip?await new Response(new Response(clear).body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():clear;
    return {buffer,type};
  }
  return {manifest,read};
}
