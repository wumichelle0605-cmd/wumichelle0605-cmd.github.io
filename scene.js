// A reversible timeline in viewport units. Browser scrolling stays native, including touch and momentum.
const $=id=>document.getElementById(id);
const clamp=n=>Math.min(1,Math.max(0,n));
const smooth=x=>x*x*(3-2*x);
const ease=(a,b,x)=>smooth(clamp((x-a)/(b-a)));
const rand=i=>{const x=Math.sin(i*17.12+1)*12333.815;return x-Math.floor(x)};
const stops={home:0,talk:1.12,story:2.34,archive:4.18,work:5.47,about:6.7};
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
const waves=$('waves'),bars=waves.getContext('2d');
const glare=document.querySelector('.glare');

const root=document.documentElement;
const orb=document.querySelector('.reflection');

const title=document.querySelector('.archive-label');
const message=$('statement').querySelector('h2');
const line=$('statement').querySelector('.flag');
const cursor={x:0,y:0};
function visibility(el,alpha,active=false){
 el.style.visibility=alpha>.001?'visible':'hidden';
 el.style.opacity=alpha.toFixed(4);
 if(el.inert!==!active)el.inert=!active;
}
function wave(p,t,w,h,mobile){
 const c=bars;
 c.clearRect(0,0,w,h);
 const talk=ease(.48,1,p)*(1-ease(1.48,2,p));
 const cover=ease(2.49,2.98,p)*(1-ease(3.02,3.8,p));
 const trail=ease(3.04,3.58,p)*(1-ease(4.45,5,p));
 const low=ease(4.84,5.19,p)*(1-ease(5.78,6.32,p));
 const top=ease(5.88,6.35,p);
 if(!(talk+cover+trail+low+top))return;
 const N=mobile?62:124,d=w/N;
 const time=t*.00068;
 c.fillStyle='#354ac6';
 for(let j=0;j<N;j++) {
   const u=(j+.5)/N, x=u*w;
   const rag=rand(j),a=Math.sin(u*14.1+time),b=Math.sin(u*43-1.2*time);
   function stripe(y,up,down,max,dir=1) {
     if(max<.01||Math.max(up,down)<.3)return;
     c.beginPath();c.moveTo(x,y-up);
     c.lineTo(x-max*.5,y-.12*up);c.lineTo(x-max*.5,y+down*.12);
     c.lineTo(x,y+down);c.lineTo(x+max*.5,y+.12*down);
     c.lineTo(x+max*.5,y-up*.12);c.closePath();c.fill();
   }
   if(talk>.005){
     const dist=clamp(Math.abs(u-.5)*2);
     const inner=mobile?.67:Math.min(.74,Math.max(.32,h*.62/w));
     const z=ease(inner,1,dist);
     const y=h*(.67-dist*.143+a*.033+b*.011);
     const amp=h*(.073+.032*a+.031*b+.043*rag)*talk*z*(mobile?.5:1);
     c.globalAlpha=talk*(mobile?.36:.67);
     stripe(y,amp*1.15,amp*.92,d*(.46+.17*rag)*talk*z);
   }
   if(cover>.002){
     c.globalAlpha=1;
     const drift=.21*a+.15*b+.26*rag;
     const rise=ease(2.48,3,p);
     const split=ease(2.99,3.71,p);
     const edge=h*(1.6-(2.5+drift)*rise);
     const r=1.26*split;
     const gap=h*Math.sqrt(Math.max(0,r*r-(u-.5)**2*1.28))*(.83+.11*rag);
     const size=d*(.05+rise*.91);
     const block=(from,to)=>{
       if(from>=to)return;
       c.beginPath();c.moveTo(x,from);c.lineTo(x-size*.5,from+h*.25*(1-split));
       c.lineTo(x-size*.5,to-8);c.lineTo(x,to);c.lineTo(x+size*.5,to-8);
       c.lineTo(x+size*.5,from+h*.25*(1-split));c.fill();
     };
     if(split<.001)block(edge,h*1.5);
     else{block(-h,.5*h-gap);block(h*.5+gap,1.7*h)}
   }
   if(trail>.005||low>.005){
     const z=Math.max(trail,low);
     const y=h*(.896+.05*a+.026*b+(rag-.5)*.035+.02*Math.sin(u*84));
     c.globalAlpha=z*.86;
     const amp=h*(.04+.033*a+.02*b+.042*rag)*z*(.5+.45*Math.cos(2*u+time)**2)*(.65+.35*Math.sin(9*u+time)**2);
     stripe(y,amp*1.3,amp,d*(.4+.25*rag)*z);
   }
   if(top>.005){
     c.globalAlpha=top;
     const size=d*(.32+.49*rag)*top*ease(.08,.255,Math.min(u,1-u));
     const y=h*(-.007+.016*a+.012*b+.023*rag);
     stripe(y,h*.24*top,h*(.068+.02*b+.028*rag)*top,size);
   }
 }
 c.globalAlpha=1;
}
function aperture(p,w,h,mobile) {
 const layer=$('home');
 const open=ease(.055,.862,p);
 if(reduced.matches){layer.style.opacity=1-open;return}
 if(open<=0 || open>=1){layer.style.maskImage='none';glare.style.display='none';return}
 const cy=h*(mobile?.328:.42),cx=.5*w;
 const max=Math.hypot(.5*w,h-cy), r=open*(max+.11*h);
 const f=Math.min(1,open*8,(1-open)*8);
 layer.style.maskImage='radial-gradient(circle at '+cx+'px '+cy+'px,transparent '+r+'px,#000 '+(r+h*.044)+'px)';
 glare.style.display='block';glare.style.opacity=f;
 // Draw glowing, irregular edges at one-sixth resolution. No full-page blur pass.
 const sx=glare.width/w,sy=glare.height/h;
 const ctx=glare.getContext('2d');
 ctx.clearRect(0,0,glare.width,glare.height);
 const data=ctx.createImageData(glare.width,glare.height);
 const pixels=data.data;
 for(let j=0,n=0;j<data.height;j++){
   for(let i=0;i<data.width;i++,n+=4){
     const x=(i/sx-cx)/h,y=(j/sy-cy)/h;
     const d=Math.sqrt(x*x+y*y)-r/h;
     if(Math.abs(d)>.21)continue;
     const k=Math.sin(24*x+13*y+open*3)*Math.sin(25*y-17*x);
     const wobble=.025*k+.015*Math.cos(52*x+31*y)+.012*rand(Math.floor(i/2)+Math.floor(j/2)*344);
     const distance=Math.abs(d-.016+wobble);
     const core=ease(.061,.012,distance);
     const glow=ease(.145,.004,distance);
     pixels[n]=255;pixels[n+1]=226+core*29;pixels[n+2]=161+core*94;
     pixels[n+3]=255*clamp(core*.97+glow*.55);
   }
 }
 ctx.putImageData(data,0,0);
}
export function createScene({renderFace,chat,drawObjects}){
 let w,h,unit,ratio,mobile,prev=0,previous=-1,current=0,travel=null,engaged=false,forced=false;
 // Let the figure settle onto the upper edge of the composer when a
 // question opens the thread, or when a message takes another line.
 const figure=$('portrait'),chatPanel=$('chat');
 let previousBox;
 const followPanel=new ResizeObserver(()=>{
   const box={y:figure.offsetParent.offsetTop+figure.offsetTop,h:figure.offsetHeight,
     bottom:chatPanel.offsetTop+chatPanel.offsetHeight,top:chatPanel.offsetTop,width:innerWidth};
   const prev=previousBox;
   previousBox=box;
   if(!prev||prev.width!==box.width||!engaged||reduced.matches||box.h<40||prev.h<40)return;
   if(Math.abs(prev.h-box.h)<2&&Math.abs(prev.y-box.y)<2)return;
   const options={duration:310,easing:'cubic-bezier(.2,.7,.2,1)'};
   figure.animate([
     {translate:'0 '+(prev.y-box.y+(prev.h-box.h)*.5)+'px',scale:String(prev.h/box.h)},
     {translate:'0 0',scale:'1'}
   ],options);
   if(prev.top>box.top)chatPanel.animate([
     {clipPath:'inset('+Math.max(0,prev.top-box.top)+'px 0 0)'},{clipPath:'inset(0 0 0)'}
   ],options);
   if(prev.bottom!==box.bottom)chatPanel.animate([
     {translate:'0 '+(prev.bottom-box.bottom)+'px'},{translate:'0 0'}
   ],options);
 });
 followPanel.observe(figure);
 followPanel.observe(chatPanel);
 const deck=[...document.querySelectorAll('.slot')], projects=[...document.querySelectorAll('.project')];
 let lastDraw=-100,settleTimer,interacting=false,touching=false,lastScroll=scrollY,direction=1;
 // Gentle settling only between compositions, never while the user is still moving.
 function settle(){
   clearTimeout(settleTimer);
   if(!interacting||travel||touching||reduced.matches)return;
   settleTimer=setTimeout(()=>{
     interacting=false;
     if(document.querySelector('dialog[open]')||document.activeElement===$('text'))return;
     const p=scrollY/unit;
     const keys=Object.keys(stops);
     for(let i=0;i<keys.length-1;i++){
       const start=stops[keys[i]],end=stops[keys[i+1]];
       if(p<start||p>end)continue;
       const fraction=(p-start)/(end-start);
       if(direction>0&&fraction>.14&&fraction<.98)go(keys[i+1],true);
       if(direction<0&&fraction<.86&&fraction>.02)go(keys[i],true);
       break;
     }
   },245);
 }
 addEventListener('scroll',()=>{
   if(interacting&&scrollY!==lastScroll){direction=Math.sign(scrollY-lastScroll);settle()}
   lastScroll=scrollY;
 },{passive:true});
 function measure(){
   w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio,2);mobile=matchMedia('(max-aspect-ratio: 9/10), (max-width: 700px) and (orientation:portrait)').matches;
   unit=(document.body.offsetHeight-h)/6.7;
   glare.width=Math.round(w/5);glare.height=Math.round(h/5);
   waves.width=w*ratio;waves.height=h*ratio;bars.setTransform(ratio,0,0,ratio,0,0);previous=-1;
 }
 measure();
 if(new URLSearchParams(location.search).has('talk')) {
   history.scrollRestoration='manual';
   scrollTo(0,stops.talk*unit);
 }
 current=scrollY/unit;
 function go(key,settling=false){
   interacting=false;clearTimeout(settleTimer);
   if(!(key in stops))return;
   const from=scrollY/unit,to=stops[key];
   if(document.activeElement===$('text'))$('text').blur();
   const ms=reduced.matches?0:Math.min(1500,(settling?260:610)+Math.abs(to-from)*238);
   travel={from,to,key,start:performance.now(),ms};
 }
 function interrupt(){
   if(document.querySelector('dialog[open]'))return;
   travel=null;interacting=true;settle();
 }
 addEventListener('wheel',interrupt,{passive:true});
 addEventListener('touchstart',()=>{touching=true;interrupt()},{passive:true});
 for(const name of ['touchend','touchcancel'])addEventListener(name,()=>{touching=false;settle()},{passive:true});
 addEventListener('pointermove',e=>{cursor.x=e.clientX/w-.5;cursor.y=e.clientY/h-.5},{passive:true});
 addEventListener('keydown',e=>{
   if(document.querySelector('dialog[open]')||e.target.matches('textarea,input,select,[contenteditable],#log'))return;
   if(['ArrowDown','ArrowUp','PageUp','PageDown','Home','End',' '].includes(e.key))interrupt();
 });
 document.querySelectorAll('[data-go]').forEach(btn=>btn.addEventListener('click',()=>go(btn.dataset.go)));
 addEventListener('resize',measure);
 // Keep the fixed composer in the visible area while the mobile keyboard is up.
 const viewport=window.visualViewport;
 function fitKeyboard(){
   const compact=viewport && viewport.scale<=1.01 && viewport.height<innerHeight*.81
     && document.activeElement===$('text');
   $('meet').classList.toggle('typing',!!compact);
   if(compact){
     $('meet').style.setProperty('--visible',viewport.height+'px');
     $('meet').style.setProperty('--offset',viewport.offsetTop+'px');
   }
 }
 for(const type of ['resize','scroll'])viewport?.addEventListener(type,fitKeyboard,{passive:true});
 for(const type of ['focus','blur'])$('text').addEventListener(type,fitKeyboard);
 function draw(p,t){
   const still=reduced.matches;
   const change=Math.abs(p-previous)>.00006 || forced;
   const dx=still?0:cursor.x*28,dy=still?0:cursor.y*28;
   if(p<.87)orb.style.transform='translate('+dx+'px,'+dy+'px)';
   const speaking=p>.06&&p<2;
   if(speaking)renderFace(t);
   if((change||(!still&&t-lastDraw>66))&&p>.41){wave(p,t,w,h,mobile);lastDraw=t}
   if(p>1.65&&p<4.96&&(!still||change))drawObjects(p,still?0:t);
   if(!change)return;
   previous=p;forced=false;
   const dark=p<.675||(p>2.915&&p<3.31);
   root.classList.toggle('dark',dark);
   const a=ease(1.38,2.02,p),m=ease(1.58,2.17,p),gone=ease(2.48,2.97,p);
   const active=p>.61&&p<1.68;
   if(engaged&&!active){chat.leave();if(document.activeElement===$('text'))$('text').blur()}
   engaged=active;
   visibility($('home'),p<.861?1:0,p<.61);
   aperture(p,w,h,mobile);
   visibility($('meet'),ease(.06,.27,p)*(1-a),active);
   $('meet').style.setProperty('--lift',((1-ease(.21,.85,p))*9-54*a)+'%');
   const dock=$('compose').parentElement;
   dock.style.opacity=ease(.56,.95,p);
   dock.style.transform='translateY('+((1-ease(.55,.94,p))*48-56*a)+'%)';
   visibility($('statement'),m*(1-gone));
   line.style.opacity=1-gone;
   message.style.transform='translateY('+(53*(1-m)-42*gone)+'%) rotateX('+(gone*47)+'deg) scale('+(1+gone*1.2)+')';
   const arise=ease(2.994,3.39,p), float=ease(3.53,4.06,p), depart=ease(4.45,4.94,p);
   visibility($('archive'),arise*(1-depart),p>3.54&&p<4.88);
   title.style.transform='translate(-50%,-50%) translateY('+(-h*((mobile?.335:.319)*float+.26*depart))+'px) scale('+((.38+.62*ease(3.19,3.61,p))*(1-float*(mobile?.20:.34)))+')';
   deck.forEach((slot,i)=>{
     const enter=ease(3.42+i*.115,3.99+i*.062,p),exit=ease(4.43+i*.065,4.82+i*.061,p);
     const x=mobile?((i%2-.5)*.458):((i-.5)*.236);
     const y=mobile?((Math.floor(i/2))*Math.min(h*.333,w*.568)+(i%2?.015:-.015)*h):([-5,2.8,-2.5,5][i]*h*.01);
     const f=(1-enter)-exit;
     const ang=([-4,2,-2,4][i]+f*(i%2?10:-13))*(still?0:1);
     slot.style.transform='translate(-50%,-50%) translate('+(x*w+f*w*.21)+'px,'+(y+h*.81*f)+'px) rotate('+ang+'deg)';
     slot.style.opacity=(enter*3);
     slot.inert=p<3.55 || enter<.46 || exit>.62;
   });
   const load=ease(4.59,5.13,p),out=ease(5.76,6.29,p);
   visibility($('work'),load*(1-out),p>4.91&&p<6.12);
   $('work').style.transform='translateY('+((1-load)*51-out*72)+'%)';
   projects.forEach((card,i)=>{
     const f=1-ease(4.76+i*.115,5.26+i*.096,p);
     const tilt=(mobile?0:[-2.2,1.3,-1][i])+f*7;
     card.style.transform='translate('+((mobile?0:[0,17,5][i])+f*72)+'%,'+(f*h*.36)+'px) rotate('+tilt+'deg)';
   });
   const final=ease(5.93,6.58,p);
   visibility($('about'),final,p>6.12);
   $('frieze').style.transform='translateY('+((1-ease(6.12,6.68,p))*83)+'%)';
   document.querySelector('.last-word').style.transform='translateY('+((1-final)*110)+'%)';
 }
 function tick(t){
   const dt=prev?Math.min(64,t-prev):16;prev=t;
   if(travel){
     const tt=travel.ms?clamp((t-travel.start)/travel.ms):1;
     const pos=travel.from+(travel.to-travel.from)*smooth(tt);
     window.scrollTo(0,pos*unit);
     current=pos;
     if(tt===1)travel=null;
   }else{
     const target=Math.max(0,Math.min(6.7,scrollY/unit));
     current+=(target-current)*(reduced.matches?1:1-Math.exp(-dt/80));
     if(Math.abs(target-current)<.0003)current=target;
   }
   draw(current,t);requestAnimationFrame(tick);
 }
 requestAnimationFrame(tick);
 return go;
}
