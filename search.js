const $=s=>document.querySelector(s),field=$('textarea'),list=$('#list'),statusBox=$('#status');
const catalog=Promise.resolve(window.libraryData);
let worker,version=0;
function infer(text,id){
 return new Promise(resolve=>{
  try{
   worker??=new Worker('engine.js');
   worker.onerror=()=>{worker?.terminate();worker=null;resolve(null)};
   worker.onmessage=({data})=>{if(data.id===id){if(data.error)console.warn(data.error);resolve(data.scores)}};
   worker.postMessage({id,text});
  }catch{resolve(null)}
 })
}
const norm=s=>s.toLowerCase().replace(/[^一-鿿a-z0-9]/g,'');
const aliases=[
 [/日子.*快|时间.*快|时光飞逝|一眨眼|转眼间/,'时光 时间 流逝 飞快 青春'],
 [/雨.*大|大雨|暴雨|倾盆/,'暴雨 大雨'],
 [/有人.*懂我|有人.*理解我|能懂我/,'不懂我 知己 理解 共鸣'],
 [/困局|出路|转机|会好起来|会好的|难关|困境.*(走出|过去)|熬过|一切都会好/,'困境 转机 总有办法 希望 顺其自然'],
 [/车到山前|船到桥头|总会有.*办法|总有.*办法|办法总比困难多|天无绝人之路|绝处逢生|柳暗花明|天无绝人|总能解决|还有转机|总有出路|有路可走/,'困境 转机 总有办法 希望 顺其自然'],
 [/回不去|回到从前|以前的日子|那时候|再也回不到/,'怀念 过去 时光'],
 [/不开心|不快乐|不高兴|心情不好|开心不起来/,'难过 伤心'],
 [/不孤独|不寂寞|不孤单|独自.*(享受|喜欢|舒服|惬意)|一个人.*(自在|舒服|挺好|惬意|自由|开心|很爽|快乐)/,'自在 独处 悠闲'],
 [/没有人懂|没人懂|不懂我|无人理解/,'不懂我 委屈'],
 [/不再.*(难过|伤心|纠结)|不想再纠结|不再强求/,'释怀 放下'],
 [/想家|想.*爸妈|想.*家乡|思念.*故乡/,'想家 思乡'],
 [/雪.*(树|白|山)|山.*雪|树.*雪/,'雪 下雪 白茫茫'],
 [/晚霞|落日|夕阳|太阳落山/,'晚霞 夕阳 日落'],
 [/尽力.*(就好|无愧)|听天由命|听天命|剩下的交给/,'顺其自然 坦然 放下'],
 [/不想放弃|永不放弃|不要放弃/,'坚持 努力 不放弃']
];
const dictionary={
 '黑云翻墨':'暴雨 大雨 骤雨',
 '随风潜入':'小雨 细雨 春雨 夜雨',
 '天街小雨':'小雨 春天 细雨',
 '梧桐更兼':'细雨 梧桐 难过',
 '小楼一夜':'春雨 细雨 雨声',
 '斯是陋室':'品德 简朴 陋室',
 '路漫漫其':'追寻 探索 不懈 理想 追求',
 '沉舟侧畔':'转机 希望 逆境 困境 低谷',
 '举头望明':'想家 思乡 故乡 月亮',
 '山有木兮':'暗恋 喜欢你 心动 表白',
 '知我者，':'不懂我 知己 委屈 没人',
 '山重水复':'困境 转机 绝境 柳暗花明 希望 总有办法',
 '行到水穷':'困境 顺其自然 自在 放下 不焦虑 尽头',
 '长风破浪':'希望 未来 相信 坚持 努力 理想',
 '横看成岭':'庐山 角度 山峰 山',
 '飞流直下':'瀑布 银河 壮观 庐山',
 '白云回望':'云海 白云 山 雾',
 '会当凌绝':'登山 爬山 山顶 登高 志向 山',
 '举杯邀明':'孤独 一个人 孤单 寂寞 喝酒 月亮',
 '念天地之':'孤单 孤独 寂寞 渺小',
 
 '雾凇沆砀':'雾凇 白茫茫 天地 雪 冰雪',
 '忽如一夜':'下雪 雪 树 树枝 雪花',
 '孤舟蓑笠':'孤独 雪 钓鱼 冬天',
 '山气日夕':'日落 傍晚 归鸟 山',
 '一道残阳':'日落 夕阳 晚霞 江面 水面',
 '落霞与孤':'晚霞 天空 日落 江水 秋水',
 '海上生明':'月亮 月光 月色 思念 异地',
 '当时只道':'怀念 过去 回不去 从前 以前 日子',
 '此情可待':'回不去 怀念 过去 惘然 遗憾',
 '逝者如斯':'时间 时光 飞快 流逝'
};
function rank(raw,db,scores){
 const [core,ids,supp]=db;
 const literal=norm(raw),intent=aliases.find(([r])=>r.test(literal))?.[1];
 const q=intent||literal;
 const rows=[...core,...ids,...supp],end=core.length+ids.length;
 const items=rows.map(([line,ref,meaning,tags],i)=>{
  let bonus=0;
  if(tags){
   const keys=(dictionary[line.slice(0,4)]||tags).split(' ');
   const hits=keys.filter(k=>q.includes(k));
   if(hits.length)bonus=Math.min(.215,Math.max(...hits.map(k=>k.length===1 ? .051 : .127))+.032*(hits.length-1));
   if(i<130)bonus+=.008*(4-i%5);
  }
  const exact=norm(line);
  if(literal.includes(exact)||exact.includes(literal)&&literal.length>=4)bonus+=.35;
  const overlap=[...new Set(literal)].filter(c=>line.includes(c)&&'雪雨月花山云海秋风江柳水星夜枫春夏桃日树家'.includes(c)).length;
  if(!intent||!intent.includes('困境'))bonus+=Math.min(.045,overlap*.016);
  if(!scores&&!tags){
   for(let j=1;j<literal.length;j++)if((i<end?meaning:line).includes(literal.slice(j-1,j+1)))bonus+=.023
  }
  const sem=scores?.[i]||0;
  if(intent?.includes('困境')){
   if(/^(山重水复|行到水穷|沉舟侧畔|长风破浪|柳暗花明|绝处逢生|峰回路转|否极泰来|天无绝人|苦尽甘来)/.test(line))bonus+=.19;
   if(line.startsWith('山重水复'))bonus+=.13;
  }
  if(intent?.includes('难过')&&/高兴|快乐|喜事|喜悦|欢乐/.test(meaning))bonus-=.28;
  if(intent?.includes('飞快')&&/度日如年|漫长/.test(meaning))bonus-=.27;
  if(intent?.includes('飞快')&&/光阴似箭|白驹过隙|日月如梭|逝者如斯/.test(line))bonus+=.23;
  if(intent?.includes('暴雨')&&/细雨|小雨|春雨/.test(meaning))bonus-=.32;
  if(intent?.includes('自在')&&/思亲|异乡|寂寞|孤单|孤独/.test(meaning))bonus-=.21;
  if(intent?.includes('晚霞')&&!/思乡|难过/.test(raw)&&/断肠|天涯/.test(line))bonus-=.24;
  if(intent?.includes('困境')&&line==='峰回路转')bonus+=.24;
  const prior=tags&&ref!=='成语' ? .07 : 0;
  const score=sem+bonus+prior;
  return {line,ref,meaning,score,sem,external:i>=end,idiom:ref==='成语'}
 });
 const sort=(a,b)=>b.score-a.score;
 const proverb='车到山前必有路，船到桥头自然直。';
 const sayings=[{line:proverb,ref:'俗语',meaning:'车行至山前，自会找到通路；船靠近桥洞，船身自然调直。比喻不必过早发愁，到时候总会有解决的办法。',score:0}];
 const direct=[];
 function match(item){
  const t=norm(item.line),title=norm(item.ref.split('《')[1]||'');
  let priority=literal===t?6:literal.length>=3&&t.includes(literal)?5:
   title&&(literal===title||literal===norm(item.ref))?4:literal.length>=4&&t.length>=4&&literal.includes(t)?3:0;
  if(priority)direct.push({...item,priority})
 }
 if(literal) [...sayings,...items].forEach(match);
 if(literal.length>=4&&!direct.some(r=>r.priority>=5)){
  for(const [ref,[full,translation]] of Object.entries(window.works)){
   if(!norm(full).includes(literal))continue;
   const sections=full.match(/[^。！？]+[。！？]?/g)||[full];
   let line='',start=norm(full).indexOf(literal),offset=0;
   for(const part of sections){
    offset+=norm(part).length;
    if(offset>start)line+=part;
    if(offset>=start+literal.length)break
   }
   direct.push({ref,line,priority:5,score:1,whole:true,meaning:translation})
  }
 }
 direct.sort((a,b)=>b.priority-a.priority||Number(!!a.external)-Number(!!b.external)||b.score-a.score);
 const candidates=items.slice(0,end).sort(sort).slice(0,50);
 const picks=direct.slice(0,1);
 if(picks[0]?.external&&window.works[picks[0].ref]){
  picks[0]={...picks[0],meaning:window.works[picks[0].ref][1],external:false,whole:true}
 }
 if(!picks.length&&(!/[一-鿿]/.test(literal)&&!literal.includes('emo')||candidates[0].score<(scores ? .41 : .10)))return [];
 while(picks.length<5&&candidates.length){
  const best=candidates.shift();
  if(picks.some(p=>best.line===p.line||best.ref!=='成语'&&best.ref===p.ref))continue;
  if(best.idiom&&picks.filter(p=>p.idiom).length>=2&&candidates.some(p=>!p.idiom))continue;
  picks.push(best)
 }
 return picks
}
const resize=()=>{field.style.height='30px';field.style.height=field.scrollHeight+'px'};
field.oninput=()=>{resize();field.setCustomValidity('')};
field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey&&e.keyCode!==229){e.preventDefault();$('form').requestSubmit()}};
$('#info').onclick=()=>$('dialog').showModal();
$('dialog button').onclick=()=>$('dialog').close();
$('#home').onclick=()=>{version++;document.body.className='';list.replaceChildren();statusBox.textContent='';field.value='';field.oninput();field.focus()};
document.querySelectorAll('aside button').forEach(b=>b.onclick=()=>{field.value=b.innerText;field.oninput();$('form').requestSubmit()});
function elem(tag,text,parent){
 const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
}
const reader=$('#reader');
reader.querySelector('button').onclick=()=>reader.close();
reader.onclick=e=>{
 const box=reader.getBoundingClientRect();
 if(e.target===reader&&(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom))reader.close()
};
function openWork({line,ref,external,meaning}){
 const content=$('#reading');content.replaceChildren();
 const entry=window.works[ref];
 const [text,translation,excerpt]=entry||[window.originals[meaning],'',false];
 const [author,title]=ref.replace(/》$/,'').split('《');
 $('#kind').textContent=excerpt?'原文 · 节选':'原文 · 全篇';
 elem('h2',title||ref,content).id='workName';
 if(author)elem('div',author,content).className='by';
 const orig=elem('div','',content);
 const verse=text.length<160&&!excerpt&&!/序|铭|记|答谢/.test(ref);
 orig.className='original'+(verse?' verse':'');
 const parts=text.match(/[^。！？]+[。！？]*[”’]?/g)||[text];
 const visible=parts.map((p,i)=>p+(!verse&&p.length<60&&i%3!==2?'':'\n')).join('').trim();
 const hit=norm(line).slice(0,80).split('').join('[，。！？、；：、”“「」\\s]*');
 const pos=visible.match(new RegExp(hit));
 if(pos){
  orig.append(visible.slice(0,pos.index));elem('mark',pos[0],orig);
  orig.append(visible.slice(pos.index+pos[0].length))
 }else orig.textContent=visible;
 if(translation){
  elem('h3',excerpt?'选段译文':translation.length>260||text.length>360?'白话意译':'译文',content);
  elem('div',translation.length>220?translation.replace(/([^。！？]+[。！？][^。！？]+[。！？])/g,'$1\n'):translation,content).className='translation'
 }else if(external){
  const a=elem('a','前往古诗文网查看译注 ↗',content);
  a.href='https://www.gushiwen.cn/shiwenv_'+meaning+'.aspx';a.target='_blank';a.rel='noopener noreferrer';
 }
 reader.showModal();reader.scrollTop=0
}
function draw(parent,rows){
 rows.forEach((item,i)=>{
 const {line,ref,meaning,external,idiom}=item;
 const art=elem('article','',parent),row=elem('button','',art);
 row.className='row';row.setAttribute('aria-expanded','false');
 elem('b','0'+(i+1),row);elem('span',line,row);
 const book=window.works[ref]||external;
 const credit=elem(book?'button':'small',ref,art);credit.className='credit';
 if(book){credit.setAttribute('aria-haspopup','dialog');credit.onclick=()=>openWork(item)}
 const detail=elem('section','',art);
 detail.id='d'+i;detail.hidden=true;row.setAttribute('aria-controls',detail.id);
 if(external)elem('button','查看原文与译注',detail).onclick=()=>openWork(item);
 else{elem('b',idiom||!book?'释义　':item.whole?'篇意　':'译文　',detail);detail.append(meaning)}
 row.onclick=()=>{
 const open=detail.hidden;
 list.querySelectorAll('section').forEach(d=>{d.hidden=true;d.parentElement.querySelector('.row').setAttribute('aria-expanded','false')});
 detail.hidden=!open;row.setAttribute('aria-expanded',String(open))
 };
 const copy=elem('button','复制原句',detail);
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(line);copy.textContent='已复制'}catch{const range=document.createRange();range.selectNodeContents(row.querySelector('span').firstChild);getSelection().removeAllRanges();getSelection().addRange(range);copy.textContent='已选中，请手动复制'}setTimeout(()=>copy.textContent='复制原句',1800)};
 })
}
$('form').onsubmit=async e=>{
 e.preventDefault();const q=field.value.trim();
 if(!q){field.setCustomValidity('请写下一句话');field.reportValidity();return}
 const id=++version;
 list.replaceChildren();field.blur();document.body.classList.add('show');
 statusBox.textContent='正在寻句…';resize();window.scrollTo(0,0);
 const db=await catalog;
 if(id!==version)return;
 if(!db){statusBox.textContent='未能加载选本，请联网后刷新页面。';return}
 const note=setTimeout(()=>{
 if(id!==version)return;
 statusBox.textContent='正在准备本地语义模型，首次约 40 MB。';
 elem('button','先用关键词查找',statusBox).onclick=()=>{version++;render(null)}
 },950);
 function render(scores){
 const picks=rank(q,db,scores);
 list.replaceChildren();
 statusBox.textContent=picks.length?(scores?'寻得五句':'关键词匹配')+' · 点原句看简译，点篇名读原文':'暂时没找到贴切的句子。试着写出具体的景物或心情。';
 draw(list,picks);

 }
 const theme=aliases.find(([r])=>r.test(norm(q)))?.[1];
 const scores=location.protocol==='file:'?null:await infer(theme ? theme+'。'+q : q,id);clearTimeout(note);
 if(id===version)render(scores)
}
