import React,{useState,useEffect,useRef} from "react"
import {acquire,investigate,digest} from "../web/evidence"
export default function Private({api,open}){
 const [matters,set]=useState([]),[matter,choose]=useState(''),[docs,list]=useState([]),[doc,pick]=useState(null),[page,num]=useState(1),[text,show]=useState(null),[note,edit]=useState(''),[title,name]=useState(''),[status,tell]=useState(''),[q,query]=useState(''),[busy,block]=useState(false),seq=useRef(0)
 const allowed=op=>open.ops.includes(op)
 const ask=(op,b={})=>api(op==='ingest'?'intake':'invoke',{app:'lex4i',op,body:{matter,...b}})
 const act=async work=>{tell('');block(true);try{await work()}catch(e){tell(e.message)}finally{block(false)}}
 async function refresh(id=matter){list(id?await ask('read',{matter:id}):[])}
 useEffect(()=>{act(async()=>set(await ask('matters')))},[])
 useEffect(()=>{if(!matter)return;const timer=setInterval(async()=>{try{const items=await ask('read');if(timer===seq.current)list(items)}catch{if(timer===seq.current){list([]);choose('');pick(null);show(null);edit('');set([]);tell('Reconnect and sign in again.')}}},12000);seq.current=timer;return ()=>{seq.current=0;clearInterval(timer)}},[matter])
 async function inspect(d,n=1){const r=await ask('investigate',{id:d.id,page:n});pick(d);num(n);show(r);edit(r.note);query('')}
 return <section className="panel"><h2>Private matter records</h2><p>Shared records · personal drafts stay in this tab. Refresh every 12 seconds. Reopen a source to reconcile changes.</p>
 <fieldset disabled={busy}>
 {allowed('create')&&<form onSubmit={e=>{e.preventDefault();act(async()=>{await ask('create',{matter:crypto.randomUUID(),title});set(await ask('matters'));name('')})}}><input aria-label="New matter title" value={title} onChange={e=>name(e.target.value)} required maxLength={89}/><button>Create matter</button></form>}
 <label>Open matter<select value={matter} onChange={e=>{const id=e.target.value;choose(id);pick(null);show(null);query('');edit('');list([]);act(()=>refresh(id))}}><option value="">Select…</option>{matters.map(x=><option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
 {matter&&<><p>Access ID · {matter}</p>{allowed('ingest')&&<label>Upload new evidence (1 MiB maximum, stored on your host)<input type="file" accept=".pdf,.png,.jpg,.jpeg,.txt,.md,.csv" onChange={e=>{const f=e.target.files[0];e.target.value='';if(f)act(async()=>{if(f.size>1048576)throw Error('File exceeds 1 MiB');const d=await acquire(f,tell,new AbortController().signal);const buf=new Uint8Array(await f.arrayBuffer());let data='';for(let i=0;i<buf.length;i+=8192)data+=String.fromCharCode(...buf.subarray(i,i+8192));await ask('ingest',{name:f.name,original:btoa(data),pages:d.pages.map(x=>x.text),operation:crypto.randomUUID()});await refresh();tell('Evidence stored. Review the transcription.')})}}/></label>}<button onClick={()=>act(()=>refresh())}>Refresh list</button>
 {docs.map(x=><div key={x.id}><button onClick={()=>act(()=>inspect(x))}>{x.name} · r{x.revision}</button></div>)}
 {doc&&text&&<><h3>{doc.name} · page {page} of {text.count}</h3>{docs.find(d=>d.id===doc.id)?.revision!==text.revision&&<p>Record changed. Reopen before committing.</p>}
 <p>Unverified transcription</p><pre>{text.text}</pre>
 {[...Array(text.count)].map((_,i)=><button key={i} onClick={()=>act(()=>inspect(doc,i+1))}>{i+1}</button>)}
 <input aria-label="Exact quote" value={q} onChange={e=>query(e.target.value)}/><button onClick={()=>act(async()=>{const r=await investigate(()=>ask('investigate',{id:doc.id,page}),q);tell((r.results.check.found?'Transcription match':'No match')+' · '+r.results.check.status)})}>Check source</button>
 <p>Shared review note · r{text.revision}</p><textarea aria-label="Review note" readOnly={!allowed('revise')} value={note} onChange={e=>edit(e.target.value)} />
 {allowed('revise')&&<button onClick={()=>act(async()=>{const r=await ask('revise',{id:doc.id,note,revision:text.revision,operation:crypto.randomUUID()});await refresh();await inspect(doc,page);tell('Committed '+r.operation)})}>Commit note</button>}
 {allowed('original')&&<button onClick={()=>act(async()=>{const r=await ask('original',{id:doc.id});const b=Uint8Array.from(atob(r.original),c=>c.charCodeAt(0));if(await digest(b)!==doc.digest)throw Error('Digest mismatch');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:'application/octet-stream'}));a.download=doc.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)})}>Download original</button>}</>}</>}
 </fieldset><p role="status">{status}</p></section>
}
