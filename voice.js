export function voice(state,notice,local){
 const sound=document.getElementById('sound'),control=document.getElementById('play');
 const synth=window.speechSynthesis,available=!!(synth&&window.SpeechSynthesisUtterance);
 let enabled=available,latest='',current,frame,timer,started=false;
 function refresh(){
   sound.setAttribute('aria-pressed',String(enabled));
   sound.title=enabled?local('Mute voice','关闭朗读'):local('Enable voice','开启朗读');
   sound.setAttribute('aria-label',sound.title);
   control.textContent=current?local('Stop','停止'):local('Replay','重播');
   control.title=current?local('Stop speech','停止朗读'):local('Listen again','再听一次');
   control.setAttribute('aria-label',control.title);
   control.disabled=state.listening||(!latest&&!current);
   document.body.classList.toggle('speaking',started);
   document.body.classList.toggle('voicing',!!current&&!started);
 }
 function fallback(){notice(local('No voice here. You can keep chatting by text.','当前浏览器无法朗读，可以继续文字对话。'))}
 function stop(cancel=true){
   const active=current;current=null;started=false;
   cancelAnimationFrame(frame);clearTimeout(timer);state.vocal=null;
   if(active&&cancel)synth.cancel();
   refresh();
 }
 function speak(text){
   stop();latest=text;refresh();
   if(!enabled||!text)return;
   try{
     const line=current=new SpeechSynthesisUtterance(text);
     line.lang=/[\u3400-\u9fff]/.test(text)?'zh-CN':'en-US';
     const native=synth.getVoices().find(v=>v.localService&&v.lang.replace('_','-')===line.lang);
     if(native)line.voice=native;
     let beatAt=performance.now();
     const fail=()=>{if(line===current){stop();fallback()}};
     timer=setTimeout(fail,4500);
     line.onboundary=()=>{beatAt=performance.now()};
     line.onstart=()=>{
       if(line!==current)return;
       clearTimeout(timer);timer=setTimeout(fail,180000);started=true;refresh();
       const animate=t=>{
         if(line!==current)return;
         const phase=Math.floor(t/147)%4;
         state.vocal={beat:Math.exp(-Math.max(0,t-beatAt)/170),[['aa','ee','oo','rest'][phase]]:1};
         frame=requestAnimationFrame(animate);
       };
       frame=requestAnimationFrame(animate);
     };
     line.onend=()=>{if(line===current)stop(false)};
     line.onerror=fail;
     synth.speak(line);
   }catch{stop();fallback()}
 }
 control.onclick=()=>{
   if(!available)return fallback();
   if(current)return stop();
   enabled=true;notice();speak(latest);
 };
 sound.onclick=()=>{
   if(!available)return fallback();
   enabled=!enabled;
   if(!enabled)stop();else {notice();speak(latest)}
 };
 return {speak,stop,refresh,clear(text=''){latest=text;stop()}};
}
