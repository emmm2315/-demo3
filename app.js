const $=s=>document.querySelector(s), main=$('main'), team=$('#team'), person=$('#person')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names=['林夏','陈宇','苏晴'], roles=[['队长','开发','设计'],['答辩手','队长','策划']]
const pages=['会议看板','团队任务','成果反馈','成长档案']
const icons=['M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z','M4 4h16v16H4z M8 12l3 3 6-7','M3 4h18v13H9l-6 4z M8 9h8 M8 13h5','M4 20V10 M11 20V4 M18 20V7']
let page=+sessionStorage.page||0, t=+sessionStorage.team||0, me=+sessionStorage.me||0, listening=false, rec, voice=false, flash=false
const key=()=> 'sync-demo-v1-'+t
const today=n=>{let d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString('sv-SE')}
function seed(){
 const goal=t?'梳理大创答辩材料，明确实验与展示分工':'确定协作助手的接口方案与原型分工'
 const decision=t?'答辩先展示实验结果，再演示产品。':'接口采用 REST，会议消息通过 WebSocket 实时同步。'
 return {title:t?'大创答辩筹备会':'协作助手 · 原型评审会',goal,decisions:[decision],start:null,
 logs:[[0,'现场',goal,'14:00'],[1,'现场',decision,'14:02'],[-1,'共识','已记录共识，接下来可以确认负责人和交付时间。','14:03']],
 tasks:(t?['整理实验结果','制作答辩演示稿']:['整理接口文档','绘制看板交互原型','确认核心演示流程']).map((x,i)=>[x,[1,2,0][i],today(i+1),i===2]),files:[]}
}
function read(){return JSON.parse(localStorage.getItem(key()))||seed()}
let d=read()
function save(){localStorage.setItem(key(),JSON.stringify(d));render()}
function options(i){return names.map((n,j)=>'<option value="'+j+'" '+(j===i?'selected':'')+'>'+n+' · '+roles[t][j]+'</option>').join('')}
function go(i){page=i;render()}
team.onchange=()=>{stopMic();speechStop();t=team.selectedIndex;d=read();go(0)}
person.onchange=()=>{me=+person.value;render()}
function clock(){
 let s=d.start?Math.floor((Date.now()-d.start)/1000):0
 return [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
function tasks(){
 const count=d.tasks.filter(a=>a[3]).length
 return `<div class="card"><div class="between"><h2>任务分工 <small>${count} / ${d.tasks.length}</small></h2><button class="link" onclick="editTask()">＋ 添加任务</button></div>
 <progress value="${count}" max="${d.tasks.length||1}"></progress>
 ${d.tasks.map(([x,i,date,done],j)=>`<div class="entry"><input aria-label="完成任务" type="checkbox" ${done?'checked':''} onchange="d.tasks[${j}][3]=this.checked;save()"><div><strong class="${done?'done':''}">${esc(x)}</strong><br><small>${names[i]}　·　${esc(date)} ${!done&&date<today(0)?'已逾期':''}</small></div><button class="link" onclick="editTask(${j})">编辑</button></div>`).join('')||'暂无任务'}</div>`
}
function board(){
 return `<div class="hero"><article><span class="chip live" id="timer">${d.start?'● 会议中 '+clock():'● 小同在线'}</span>
 <h2>${esc(d.title)}</h2><p>${esc(d.goal)}</p>
 <div class="row"><button class="primary" onclick="toggleMeeting()">${d.start?'结束并总结':'开始会议'}</button><button onclick="mic()">${listening?'停止拾音':'开启拾音'}</button><button onclick="voice=!voice;if(!voice)speechStop();render()">播报${voice?'已开':'已关'}</button><button class="link" onclick="settings()">设置</button></div></article>
 <div class="robot ${flash?'talking':''}"><em></em><div class="face"><b></b></div></div></div>
 <div class="grid"><div class="card"><div class="between"><h2>讨论实录</h2><button class="compact" onclick="demo()">▷ 演示介入</button></div>
 <div class="feed">${d.logs.map(([i,src,x,time])=>`<div class="entry ${i<0?'bot':''}"><span class="avatar">${i<0?'∿':names[i][0]}</span><div><time>${time}</time><strong>${names[i]||'小同'} · ${src}</strong><p>${esc(x)}</p></div></div>`).join('')}</div>
 <form id="message" class="row"><select aria-label="发言渠道"><option>现场</option><option>远程</option></select><input required placeholder="输入讨论内容…" aria-label="讨论内容"><button class="primary">发送</button></form>
 <p class="muted">试试「陈宇负责整理测试用例，明天截止」或「小助手，刚才定了什么？」</p></div>
 <div>${tasks()}<div class="card"><h2>会议纪要</h2>${d.decisions.map(x=>'<p>• '+esc(x)+'</p>').join('')||'等待确认共识'}</div></div></div>`
}
function render(){
 sessionStorage.page=page;sessionStorage.team=t;sessionStorage.me=me;team.selectedIndex=t
 person.innerHTML=options(me)
 $('nav').innerHTML=pages.map((x,j)=>`<button class="${page===j?'active':''}" onclick="go(${j})"><svg viewBox="0 0 24 24"><path d="${icons[j]}"/></svg>${x}</button>`).join('')
 main.innerHTML=`<header><div><h1>${pages[page]}</h1><small>${team.value}　/　${names[me]} · ${roles[t][me]}</small></div><span class="chip">本机已就绪</span></header>`+[board,tasks,feedback,growth][page]()
 if(!page){
 $('.feed').scrollTop=$('.feed').scrollHeight
 $('#message').onsubmit=e=>{e.preventDefault();const [s,x]=e.target.elements;send(x.value,s.value)}
 }
}
function modal(title,fields,fn){
 const form=$('#editor')
 form.querySelector('h2').textContent=title
 form.querySelector('section').innerHTML=fields
 form.onsubmit=e=>{e.preventDefault();fn(Object.fromEntries(new FormData(form)));$('dialog').close();save()}
 $('dialog').showModal()
}
const field=(label,name,value,type='text')=>`<label>${label}<input required name="${name}" type="${type}" value="${esc(value)}"></label>`
function editTask(j=d.tasks.length){
 let [x,i,date,done]=d.tasks[j]||['',me,today(1),false]
 modal('任务分工',field('任务','x',x)+'<label>负责人<select name="i">'+options(i)+'</select></label>'+field('截止日期','date',date,'date'),a=>d.tasks[j]=[a.x,+a.i,a.date,done])
}
function settings(){
 modal('会议设置',field('主题','title',d.title)+field('项目目标','goal',d.goal)+field('提醒时间（分钟）','limit',d.limit||15,'number'),a=>Object.assign(d,a,{limit:Math.max(1,+a.limit),warned:false}))
}
function log(i,s,x){d.logs.push([i,s,x,new Date().toTimeString().slice(0,5)])}
function speechStop(){window.speechSynthesis?.cancel()}
function say(x){
 flash=true;$('.robot')?.classList.add('talking')
 setTimeout(()=>{flash=false;$('.robot')?.classList.remove('talking')},2800)
 if(voice&&window.speechSynthesis){let u=new SpeechSynthesisUtterance(x);u.lang='zh-CN';speechSynthesis.speak(u)}
}
function bot(s,x){log(-1,s,x);say(x)}
function summary(){return (d.decisions.slice(-3).join('；')||'暂无明确共识')+'。待办：'+(d.tasks.filter(a=>!a[3]).map(([x,i,date])=>names[i]+'负责'+x+'，'+date+'截止').join('；')||'无')}
function toggleMeeting(){
 if(d.start){stopMic();d.start=null;bot('总结',summary())}
 else{d.start=Date.now();d.warned=false;bot('开场','本次目标：'+d.goal)}
 save()
}
function send(input,src='现场'){
 let x=input.trim();if(!x)return
 log(me,src,x)
 if(src==='远程')bot('转达',names[me]+'说：'+x)
 let m=x.match(/(林夏|陈宇|苏晴|我)\s*负责\s*(.+?)[，,。\s]*(今天|明天|后天|\d{4}-\d{2}-\d{2})/)
 if(/小助手|小同/.test(x))bot('回答',summary())
 else if(m){
 const i=m[1]==='我'?me:names.indexOf(m[1]),date=m[3].includes('-')?m[3]:today(['今天','明天','后天'].indexOf(m[3]))
 d.tasks.push([m[2],i,date,false]);bot('任务','已同步：'+names[i]+'负责'+m[2]+'，'+date+'截止。')
 }else if(/吃什么|打游戏|奶茶|看电影|火锅/.test(x))bot('议题提醒','先把这个话题留到会后吧。当前目标是'+d.goal+'。'+summary())
 else if(/不懂|不清楚|不知道|不会|没搞明白/.test(x))bot('疑问','建议先明确输入、输出和一个实际例子。谁可以解释一下或会后验证？')
 else if(/决定|确定采用|就用|达成共识|定为|一致同意/.test(x)){d.decisions.push(x);bot('共识','已写入会议纪要。')}
 save()
}
function demo(){
 send('我们决定先完成'+(t?'答辩演练':'看板联调')+'。')
 send('苏晴负责整理演示素材，后天截止。')
 send('今晚去吃火锅吧？')
}
setInterval(()=>{
 if(!d.start)return
 if($('#timer'))$('#timer').textContent='● 会议中 '+clock()
 if(!d.warned&&Date.now()-d.start>=(d.limit||15)*60000){d.warned=true;bot('时间提醒','已到预定时间，请确认分工。'+summary());save()}
},1000)
function stopMic(){listening=false;rec?.abort()}
function mic(){
 if(listening){stopMic();render();return}
 const R=window.SpeechRecognition||window.webkitSpeechRecognition
 if(!R)return alert('当前浏览器不支持语音识别，请使用文字输入。')
 if(!confirm('请先征得在场成员同意。浏览器可能将音频发送至语音识别服务，是否继续？'))return
 rec=new R();rec.lang='zh-CN';rec.continuous=true
 rec.onresult=e=>{for(let i=e.resultIndex;i<e.results.length;i++)if(e.results[i].isFinal&&listening&&!window.speechSynthesis?.speaking)send(e.results[i][0].transcript)}
 rec.onerror=e=>{if(listening)alert('拾音中断 '+e.error+'，可继续文字讨论。')}
 rec.onend=()=>{listening=false;render()}
 rec.start();listening=true;render()
}
const rules=[
 [/字多|字太多|文字|密集|精简|太长|累/,'每页保留一个结论和三条要点，将详细说明移入备注。'],
 [/逻辑|顺序|结构|混乱|看不懂/,'按问题、方案、验证结果重排内容，在各节开头补一句结论。'],
 [/配色|丑|排版|颜色|字号/,'统一标题字号与对齐方式，检查投影时正文和背景的对比度。'],
 [/数据|证据|来源|依据/,'为关键结论补充数据来源、样本范围和对比结果。'],
 [/接口|测试|bug|错误|故障/i,'补充输入输出样例，复现异常并记录修复前后的测试结果。'],
 [/时间|进度|慢/,'标明当前进度、阻塞项和下一次交付日期。']
]
function feedback(){
 return `<div class="card"><h2>提交阶段成果</h2>
 <form class="row wrap" onsubmit="upload(event)"><input style="flex:1;min-width:175px" type="file" required><select aria-label="成果负责人" style="width:auto">${options(me)}</select><button class="primary">上传成果</button></form>
 <p class="muted">文件保存在本机浏览器。报告按意见关键词归类，仅对 TXT / MD 正文做基础检查。匿名仅隐藏界面署名。</p></div>
 ${d.files.map((f,j)=>`<div class="card"><div class="between"><h3>${esc(f.name)}</h3><button class="link" onclick="downloadFile(${j})">下载</button></div>
 <small>负责人 · ${names[f.owner]}　已收集 ${f.notes.length} 条意见</small>
 <form onsubmit="comment(event,${j})"><label><textarea required placeholder="说说需要改进的地方，原话不会出现在报告中"></textarea></label>
 <div class="row wrap"><select style="width:auto" aria-label="署名"><option>匿名</option><option>实名 · ${names[me]}</option></select><button>提交意见</button></div></form>
 <hr style="border:1px solid #f3f3fa">
 <button class="primary" onclick="report(${j})" ${f.notes.length?'':'disabled'}>生成报告并交给${names[f.owner]}</button>
 ${f.report?(me===f.owner?'<div class="bot"><h3>修改建议 · '+f.count+' 条意见</h3><p>'+esc(f.report)+'</p></div>':'<p>已送达负责人，切换演示身份可查看。</p>'):''}</div>`).join('')||'<div class="card">还没有成果。上传第一份文件，邀请团队成员给出意见。</div>'}`
}
function fileStore(mode){
 return new Promise((resolve,reject)=>{
 let open=indexedDB.open('sync-files',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('files')
 open.onerror=()=>reject(open.error)
 open.onsuccess=()=>resolve(open.result.transaction('files',mode).objectStore('files'))
 })
}
async function upload(e){
 e.preventDefault()
 const [input,owner]=e.target.elements,file=input.files[0],id=crypto.randomUUID(),k=key(),o=+owner.value
 try{
 const body=/\.(txt|md)$/i.test(file.name)?await file.slice(0,50000).text():null
 const store=await fileStore('readwrite')
 store.put(file,id)
 store.transaction.oncomplete=()=>{
 if(k!==key())return
 d.files.unshift({name:file.name,id,owner:o,notes:[],body});save()
 }
 store.transaction.onabort=()=>alert('保存失败，请检查浏览器存储空间。')
 }catch{alert('上传失败，请检查本地存储权限。')}
}
async function downloadFile(j){
 const f=d.files[j],r=(await fileStore('readonly')).get(f.id)
 r.onsuccess=()=>{if(!r.result)return alert('文件已丢失')
 const a=document.createElement('a');a.href=URL.createObjectURL(r.result);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
}
function comment(e,j){
 e.preventDefault()
 const [x,s]=e.target.elements
 if(!x.value.trim())return
 d.files[j].notes.push([s.selectedIndex?names[me]:'匿名',x.value.trim()]);save()
}
function report(j){
 const f=d.files[j],lines=['项目目标：'+d.goal,'参与反馈：'+f.notes.map(a=>a[0]).join('、')]
 for(const [re,tip] of rules){
 const n=f.notes.filter(a=>re.test(a[1])).length
 if(n)lines.push('• '+tip+'（'+n+' 条提及）')
 }
 if(f.body!==null){
 if(f.body.split('\n').some(x=>x.length>160))lines.push('• 正文存在超过 160 字的长行，建议分段。')
 if(!/验证|测试|结果/.test(f.body))lines.push('• 正文未发现验证相关关键词，建议补充验收说明。')
 }
 if(f.notes.some(a=>!rules.some(([re])=>re.test(a[1]))))lines.push('• 部分意见未能归类，请邀请成员补充具体位置和期望效果。')
 lines.push('复核：请在开头明确本次成果如何支持「'+d.goal+'」，并附一项可演示的结果。')
 f.report=lines.join('\n');f.count=f.notes.length;save()
}
function growth(){
 return [0,1].map(i=>{
 const data=JSON.parse(localStorage.getItem('sync-demo-v1-'+i))||(i===t?d:null)
 if(!data)return '<div class="card">'+team.options[i].text+' · 暂无记录</div>'
 const all=data.tasks.filter(a=>a[1]===me),done=all.filter(a=>a[3]),n=data.logs.filter(a=>a[0]===me).length
 return `<div class="card"><h2>${team.options[i].text} · ${roles[i][me]}</h2><p>已完成 ${done.length} / ${all.length} 项任务　会议发言 ${n} 次</p>
 <p>经历草稿：参与${esc(data.title)}，担任${roles[i][me]}${done.length?'，完成'+esc(done.map(a=>a[0]).join('、')):'，暂无已完成的任务'}。</p>
 <p>下一步：${done.length<all.length?'按截止时间梳理未完成的分工。':'整理成果和可量化的验证结果。'}</p>
 ${data.files.filter(f=>f.owner===me&&f.report).map(f=>'<p class="bot">'+esc(f.report)+'</p>').join('')}</div>`
 }).join('')+'<small>统计含演示数据，角色来自团队设置。</small>'
}
window.addEventListener('storage',e=>{
 if(e.key!==key()||!e.newValue)return
 const prev=d.logs.length;d=JSON.parse(e.newValue)
 for(const [i,,x] of d.logs.slice(prev))if(i<0)say(x)
 if(!$('dialog[open]')&&!document.activeElement.matches('input,textarea'))render()
})
if(!localStorage.getItem(key()))save();else render()

