import {setupChat} from './chat.js?v=digital3';
import {drawObject} from './objects.js';
import {startPrint} from './print.js?v=digital3';
import {createScene} from './scene.js';
const $=id=>document.getElementById(id);
const state={listening:false,smileUntil:0},chat=setupChat(state);
const root=document.documentElement;
let zh=/MicroMessenger/i.test(navigator.userAgent)||/^zh/i.test(navigator.language);
const pair=(a,b)=>'<span data-zh="'+b+'">'+a+'</span>';
const text=(a,b)=>zh?b:a;
const plus='<span class="plus"><i class="aim"></i></span>';
const sections=[
 ['portrait','My<br>Résumé','个人<br>简历','A little about me and the work I’m drawn to.','一点关于我，和我好奇的事。'],
 ['knot','Selected<br>Work','项目<br>作品集','Three experiments in how we talk to machines.','三个关于人机对话的实验。'],
];
const projects=[
 ['Digital Double','数字分身','How much of a conversation happens before the first word?', '还没开口时，我们已经交流了多少？','When you move, the eyes follow first. The head catches up a moment later. I wanted the small pause that makes it feel like someone has turned to listen.','你移动鼠标时，眼神先到，头才慢慢转过来。我想留下那一瞬间的停顿，让人感觉对面真的有人在听。'],
 ['Mic Check','收音测试','The meter was moving. But which microphone was listening?','波形在跳。可到底是哪支麦克风在听？','I wanted to speak into my iPhone while using my Mac. A moving waveform told me there was a signal, but the audio track name told me where it came from. That became the first check.','我想在用 Mac 时对着 iPhone 说话。波形只能告诉我有声音，所以我先核对了实际音轨的设备名。选错了，就先停下来。'],
 ['Retrieval Study','检索实验','Sixteen questions. Would three search results beat one?', '同样的十六个问题，多找两条结果会更好吗？','The first result found the right source for ten questions. The first three still found ten. Four of the six misses had no candidate at all. I’d try changing the query next.','只看第一条有十题命中，看前三条还是十题。没命中的六题里，有四题连候选都没找到。下一步，我想先换个问法。']
];
$('deck').innerHTML=sections.map(([kind,en,cn,a,b],i)=>`<div class="slot"><button class="card" data-index="${i}">${plus}<h3><span class="count">/ 0${i+1}</span>${pair(en,cn)}</h3><canvas width="660" height="490" data-object="${kind}"></canvas><p>${pair(a,b)}</p></button></div>`).join('');
$('works').innerHTML=projects.map(([en,cn,a,b],i)=>`<button class="project" data-project="${i}">${plus}<h3><span class="count">/ 0${i+1}</span>${pair(en,cn)}</h3><p>${pair(a,b)}</p></button>`).join('');
const renderFace=startPrint(state,document.querySelector('[data-object=portrait]'));
const objects=[...document.querySelectorAll('canvas[data-object]:not([data-object=portrait])')];
objects.forEach(c=>{c.width=c.closest('#statement')?300:660;c.height=c.width*49/66});
let then=-100;
function drawObjects(p,t){
 if(t-then<83&&t>0)return;
 then=t;
 for(const c of objects){
   const large=c.width>300;
   if(large?p<3.39:p>2.99)continue;
   const phase=.45*Math.sin(t*.00068)+(p-(large?4.18:2.34))*.9;
   drawObject(c,c.dataset.object,phase);
 }
}
const go=createScene({renderFace,chat,drawObjects});
const avatar=$('portrait');
avatar.setAttribute('role','button');
avatar.tabIndex=0;
avatar.onclick=()=>{if(!(performance.now()<state.dragUntil))chat.greet()};
avatar.onkeydown=e=>{
 if([' ','Enter'].includes(e.key)&&!e.repeat){e.preventDefault();avatar.click()}
};
const translatable=[...document.querySelectorAll('[data-zh]')];
for(const el of translatable)el.dataset.en=el.innerHTML;
function localize(){
 root.lang=zh?'zh':'en';
 for(const el of translatable)el.innerHTML=el.dataset[zh?'zh':'en'];
 $('lang').setAttribute('aria-label',text('切换为中文','Switch to English'));
 $('close').setAttribute('aria-label',text('Close','关闭'));
 $('meet').setAttribute('aria-label',text('Conversation','对话'));
 document.querySelector('.lens').setAttribute('aria-label',text('Talk to Minzhen','和 Minzhen 聊聊'));
 avatar.setAttribute('aria-label',text('Say hello to Minzhen','和 Minzhen 打招呼'));
 chat.language(zh);
}
$('lang').onclick=()=>{zh=!zh;localize()};
localize();
const modal=$('sheet'),inner=$('inner');
function openSheet(n){
 if(n===1){go('work');return}
 if(n===0)inner.innerHTML=`<div class="flag">${text('Résumé','简历')}</div><h2 id="sheetTitle">Minzhen</h2><p>${text('AI product · Interaction design','AI 产品 · 交互设计')}</p><div class="lines">${projects.map(([a,b,c,d],i)=>'<button data-item="'+i+'"><span>0'+(i+1)+'</span>'+text(a,b)+'<span>↗</span></button>').join('')}</div>`;
 else if(n<4)return;
 else{
   const [a,b,c,d,e,f]=projects[n-4];
   inner.innerHTML=`<div class="flag">${text('Selected work','项目选集')} / 0${n-3}</div><h2 id="sheetTitle">${text(a,b)}</h2><h3>${text(c,d)}</h3><p>${text(e,f)}</p><div class="lines"><button data-item="${(n-3)%3}">${text('Next project','下一个项目')}<span>→</span></button></div>`;
 }
 inner.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>openSheet(+b.dataset.item+4));
 if(!modal.open)modal.showModal();
 $('close').focus({preventScroll:true});
 modal.scrollTop=0;
}
modal.onclose=()=>inner.replaceChildren();
modal.onclick=e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};

$('close').onclick=()=>modal.close();
document.querySelectorAll('[data-index]').forEach(b=>b.onclick=()=>openSheet(+b.dataset.index));
document.querySelectorAll('[data-project]').forEach(b=>b.onclick=()=>openSheet(+b.dataset.project+4));
