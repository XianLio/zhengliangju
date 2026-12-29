importScripts("ort.wasm.min.js");
// Chinese character tokenization, 512-D normalized CLS embeddings, cosine retrieval.
let model;
async function setup(){
 const load=async path=>{const r=await fetch(path);if(!r.ok)throw Error(path);return r};
 ort.env.wasm.numThreads=1;
 const [session,vocab,vec]=await Promise.all([
  ort.InferenceSession.create('model.onnx',{executionProviders:['wasm']}),
  load('vocab.json').then(r=>r.json()),
  load('vectors.bin').then(r=>r.arrayBuffer()).then(b=>new Int8Array(b))
 ]);
 const norms=new Float32Array(vec.length/512);
 for(let i=0;i<vec.length;i++)norms[i>>9]+=vec[i]**2;
 return {session,vocab,vec,norms:norms.map(Math.sqrt)}
}
onmessage=async({data:{id,text}})=>{
 try{
 const {session,vocab,vec,norms}=await(model??=setup());
 const chars=[...text.toLowerCase().replace(/\s/g,'')];
 const tokens=[101,...(chars.length>78?[...chars.slice(0,39),...chars.slice(-39)]:chars).map(c=>vocab[c]??100),102];
 const tensor=a=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),[1,a.length]);
 const out=await session.run({input_ids:tensor(tokens),attention_mask:tensor(tokens.map(()=>1)),token_type_ids:tensor(tokens.map(()=>0))});
 const q=out.last_hidden_state.data.subarray(0,512),len=Math.hypot(...q);
 const scores=norms.map((norm,i)=>{
  let dot=0; for(let j=0;j<512;j++)dot+=q[j]*vec[i*512+j];
  return dot/(len*norm);
 });
 postMessage({id,scores},[scores.buffer])
 }catch(e){model=null;postMessage({id,error:String(e)})}
};
