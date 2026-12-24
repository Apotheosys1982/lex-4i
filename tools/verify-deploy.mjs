import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const [dir='dist',base='https://barros-lex-4i.netlify.app/']=process.argv.slice(2)
const sha=b=>createHash('sha256').update(b).digest('hex')
const files={}
for (const f of readdirSync(dir,{recursive:true,withFileTypes:true})){
 if (!f.isFile()||f.name==='_headers')continue
 const path=f.parentPath+'/'+f.name,name=path.slice(dir.length+1)
 const r=await fetch(base+(name==='index.html'?'':name))
 assert.equal(r.status,200)
 const bytes=readFileSync(path),remote=Buffer.from(await r.arrayBuffer())
 if(name==='index.html'){
 const src=String(remote)
 assert(r.headers.get("content-security-policy")?.includes("frame-ancestors 'none'"))
 assert(!src.includes("workspace-pin"))
 for(const [,asset] of String(bytes).matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g))assert(src.includes(asset))
 }else assert.equal(sha(remote),sha(bytes),name)
 files[name]={sha256:sha(remote),exact:sha(bytes)===sha(remote)}
}
console.log(JSON.stringify({base,at:new Date().toISOString(),files},null,2))
