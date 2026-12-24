import {createHash,randomUUID} from 'node:crypto'
export const available=()=>true
export const seed=()=>({schema:1,matters:[]})
const requireOk=(condition,status=400)=>{if(!condition)throw Object.assign(Error('Rejected'),{status})}
const hash=value=>createHash('sha256').update(value).digest('hex')
const word=x=>typeof x==='string'&&/^[a-z0-9-]{2,48}$/.test(x)
const now=()=>new Date().toISOString()
const verbs={matters:'read',read:'read',investigate:'read',create:'manage',ingest:'write',revise:'write',original:'export'}
export function run(state,ctx,op,b){
 const allowed=key=>ctx.records==='all'||Array.isArray(ctx.records)&&ctx.records.includes(key)
 const role=key=>ctx.scopes.includes('legal.'+key)
 requireOk(ctx.user&&Object.hasOwn(verbs,op)&&role(verbs[op])&&role('read'),403)
 const visible=m=>allowed(m.id)
 if(op==='matters')return state.matters.filter(visible).map(({id,title})=>({id,title}))
 requireOk(word(b.matter)&&allowed(b.matter),403)
 const m=state.matters.find(x=>x.id===b.matter)
 if(op==='create'){
 requireOk(!m&&ctx.records==='all'&&state.matters.length<32&&typeof b.title==='string'&&b.title.trim().length&&b.title.length<90)
 state.matters.push({id:b.matter,title:b.title,created:now(),by:ctx.user,docs:[],receipts:[]});return {matter:b.matter}
 }
 requireOk(m,403)
 const canSee=d=>!d.restricted||allowed(d.id)
 const list=m.docs.filter(canSee)
 if(op==='read')return list.map(({id,name,revision,digest,by,at,restricted})=>({id,name,revision,digest,by,at,restricted}))
 const d=list.find(x=>x.id===b.id)
 if(op==='investigate'||op==='original'){
 requireOk(d,403)
 if(op==='original')return {original:d.original,digest:d.digest}
 const n=b.page??1
 requireOk(Number.isInteger(n)&&n>0&&n<=d.pages.length)
 return {authority:'Lex 4i',record:d.id,provenance:[d.digest+'#'+n],access:m.id,revision:d.revision,at:now(),freshness:'current',boundary:'partial',checks:['original SHA-256','unverified transcription'],text:d.pages[n-1],note:d.note,by:d.by,count:d.pages.length}
 }
 requireOk(typeof b.operation==='string'&&/^[a-f0-9-]{36}$/.test(b.operation))
 const request=hash(JSON.stringify([op,b])),prior=m.receipts.find(r=>r.operation===b.operation)
 if(prior){requireOk(prior.actor===ctx.user&&prior.request===request&&list.some(x=>x.id===prior.id),409);return prior}
 requireOk(m.receipts.length<500)
 let doc
 if(op==='ingest'){
 requireOk(typeof b.original==='string'&&b.original.length<=1400000&&typeof b.name==='string'&&/^[^\x00-\x1f/\\]{1,120}\.(pdf|png|jpe?g|txt|md|csv|psv|json)$/i.test(b.name))
 const buf=Buffer.from(b.original,'base64')
 requireOk(buf.length&&buf.toString('base64')===b.original&&buf.length<=1048576)
 const ext=b.name.toLowerCase().split('.').pop()
 requireOk(ext==='pdf'?buf.subarray(0,5).toString()==='%PDF-':ext==='png'?buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a':/^jpe?g$/.test(ext)?buf[0]===255&&buf[1]===216:!buf.includes(0)&&new TextDecoder('utf-8',{fatal:true}).decode(buf).length>0)
 requireOk(Array.isArray(b.pages)&&b.pages.length>0&&b.pages.length<=20&&b.pages.every(t=>typeof t==='string'&&t.length<=40000)&&b.pages.join('').length<=150000)
 const digest=hash(buf)
 requireOk(!m.docs.some(x=>x.digest===digest)&&JSON.stringify(state).length+JSON.stringify(b).length<16000000,409)
 requireOk(!b.restricted||ctx.records==='all'&&role('manage'),403)
 doc={id:randomUUID(),restricted:!!b.restricted,name:b.name,original:b.original,pages:b.pages,digest,note:'',revision:1,versions:[]};m.docs.push(doc)
 }else{
 requireOk(d,403);requireOk(d.revision===b.revision,409)
 requireOk(typeof b.note==='string'&&b.note.trim()&&b.note.length<=4000&&JSON.stringify(state).length<16000000)
 d.versions.push({note:d.note,revision:d.revision,by:d.by,at:d.at});doc=d;doc.note=b.note;doc.revision++
 }
 doc.by=ctx.user;doc.at=now()
 const r={id:doc.id,revision:doc.revision,actor:ctx.user,at:doc.at,operation:b.operation,request}
 m.receipts.push(r);return r
}
