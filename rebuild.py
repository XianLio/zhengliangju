"""Rebuild from distributed text only. Run in repository root with numpy and onnxruntime installed."""
import json, numpy as np, onnxruntime as ort, time
def read(n):return json.load(open(n+'.json'))
def save(n,d):json.dump(d,open(n+'.json','w'),ensure_ascii=False,separators=(',',':'))
opts=ort.SessionOptions();opts.intra_op_num_threads=4
rt=ort.InferenceSession('model.onnx',opts)
vocab=read("vocab")
def encode(ss):
 start=time.time()
 a=np.zeros((len(ss),512),np.float32)
 order=sorted(range(len(ss)),key=lambda i:len(ss[i]))
 for j in range(0,len(ss),32):
  idx=order[j:j+32]
  batch=[[101]+[vocab.get(c,100) for c in ss[i][:78] if not c.isspace()]+[102] for i in idx]
  ids=np.zeros((len(idx),max(len(t) for t in batch)),np.int64)
  for k,t in enumerate(batch): ids[k,:len(t)]=t
  a[idx]=rt.run(None,dict(input_ids=ids,attention_mask=(ids>0).astype(np.int64),token_type_ids=ids*0))[0][:,0,:]
  if j%1024==0:print(j,time.time()-start,flush=True)
 a/=np.linalg.norm(a,axis=1,keepdims=True)
 return a

core,ids,supp=json.loads(open('catalog.js',encoding='utf-8').read().split('=',1)[1].strip().rstrip(';'))
adapt={
'行到':'走到尽头也可以停下来看看云，顺其自然，别为眼前的困境焦虑。','山重':'看似走投无路的时候出现转机，眼前的难题终会有办法解决。','长风':'面对挫折仍然相信会有机会实现理想。','柳暗':'困境中出现转机。','采菊':'一个人悠闲放松，享受宁静。','知我':'没有人理解我的难过和委屈。','回首':'走过坎坷之后已经释怀，不再计较得失。','当时':'想念过去平常的美好，回不去了。','天生':'相信自己一定有用，失败也能重新开始。'}

texts=[r[2]+adapt.get(r[0][:2],'')+r[0] for r in core]
texts+=[w+'。'+exp for w,_,exp in ids]
texts+=[line for line,_,_ in supp]
v=encode(texts)
np.clip(np.round(v*380),-127,127).astype(np.int8).tofile('vectors.bin')
