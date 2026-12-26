import {voice} from './voice.js';

// Short, authored exchanges. Only the spoken reply reaches the browser speech engine.
const hello = ['Hi, I’m Minzhen’s digital double. How was your day, really?', '嗨，我是 Minzhen 的数字分身。今天过得怎么样？我想听听细节。'];
const quiet = ['We can sit here a minute. I’ll save you the window seat.', '可以先坐一会儿，靠窗的位置留给你。'];
const prompts = [
  [['Why a lily?', '为什么是百合？'], ['Under all these pixels, I picture my soul as a lily. What would yours look like?', '我把自己的灵魂画成了一朵百合，藏在这些像素底下。换成你，会画什么？']],
  [['What color is today?', '今天是什么颜色？'], ['That blue just after the streetlights come on, while the sky is still deciding whether to go dark.', '路灯刚亮，天还没决定要不要黑下来的那种蓝。']],
  [['Tell me a tiny story', '讲个很短的故事吧'], ['A leaf slipped into a library book. A stranger opened it in February and found October.', '一片树叶躲进借来的书里。下个翻开它的人，在二月遇到了十月。']],
  [['Ask me something', '换你问我吧'], ['If you could bottle ten seconds of today and open them again next winter, which ten would you keep?', '如果能把今天的十秒钟装进瓶子里，留到明年冬天再打开，你想留住哪十秒？']],
  [['What makes you smile?', '什么会让你笑？'], ['When someone pauses the cursor right on the tip of my nose. You just tried it, didn’t you?', '有人把光标停在我鼻尖上的时候。你刚刚是不是也试了一下？']],
  [['Can we sit quietly?', '能陪我坐一会儿吗？'], quiet],
  [['What are you making?', '最近在做什么？'], ['I’m working on this face. A tiny turn of the head can make someone feel heard.', '最近在做这张脸。听人说话时，头往旁边轻轻一偏，感觉就不一样了。']],
  [['How does your face move?', '分身怎么动起来的？'], ['Each pose is a grid of characters. Try dragging across my face.', '每个表情都是用字符拼成的。试试在我脸上轻轻拖一下。']],
  [['Why a digital double?', '为什么有两个你？'], ['One Minzhen can go out with her camera while the other stays here. What should I ask her to bring back?', '一个 Minzhen 可以带着相机出门，另一个留在这里。你想让她带什么回来？']]
];
const replies = [
  [/百合|花|lil(?:y|ies)|flower/i, ...prompts[0][1]],
  [/表情|像素|动作|pixel|pose/i, ...prompts[7][1]],
  [/检索|知识库|retrieval|\brag\b/i, 'I tried sixteen questions. Searching the top three results found the same ten sources as checking the first. I’m curious about the six misses.', '我试了十六道题。看前三条和只看第一条，都只给十道题找到了出处。我更想弄懂漏掉的那六道。'],
  [/麦克风|收音|iphone|microphone|\bmic\b/i, 'Once the sound meter was moving, but it was the wrong mic. That’s how my input test started.', '有一回波形明明在跳，收音的却是另一支麦克风。我就做了个收音测试。'],
  [/项目|做什么|作品|agent|project|work|making|portfolio/i, ...prompts[6][1]],
  [/网站|分身|你是谁|关于你|介绍|who are you|about you|yourself|website|this site|minzhen/i, 'I’m Minzhen’s digital double. Can a website feel like two people sitting across from each other?', '我是 Minzhen 的数字分身。你觉得，逛一个网页，能像和一个人面对面坐着吗？'],
  [/故事|story/i, ...prompts[2][1]],
  [/颜色|colou?r|blue/i, ...prompts[1][1]],
  [/伤心|不开心|累|烦|难过|安静|tired|sad|rough day|quiet|lonely|anxious/i, ...quiet],
  [/开心|快乐|happy|great day|excited/i, 'Tell me the bit you’d replay on the way home.', '哪一幕是回家路上想起来还会笑的？'],
  [/你好|嗨|哈喽|在吗|\b(hi|hey|hello)\b/i, ...hello]
];

function answer(text, previous) {
  const read = text.match(/^(?:跟我读|请读|朗读|say|read aloud)[\s:：，,]+(.+)/is);
  if (read) return [read[1],read[1]];
  const normalize = s => s.toLowerCase().replace(/[?.。？!！]+$/, '');
  const prompt = prompts.find(([labels])=>labels.some(label=>normalize(label)===normalize(text)));
  if (prompt) return prompt[1];
  for (const [pattern,en,zh] of replies) if (pattern.test(text)) return [en,zh];
  if (previous?.[0] === quiet[0]) return ['I’m still here. Take your time.', '我在听，慢慢来。'];
  return previous && previous !== hello
    ? ['Ask me about my microphone test or how these pixels move.', '问问我怎么测试麦克风，或者怎么让像素动起来吧。']
    : prompts[3][1];
}

export function setupChat(state) {
  const $ = id => document.getElementById(id);
  const form = $('compose'), input = $('text'), send = $('send'), output = $('notice'), consent = $('consent');
  const thread = $('thread'), log = $('log'), suggestions = $('suggestions');
  const questions = [...suggestions.querySelectorAll('[data-question]')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const labels = new WeakMap();
  let zh = false, last, mic, watchdog, restore;
  const local = (en,cn) => zh ? cn : en;
  const player = voice(state,notice,local);
  const line = () => last ? local(...last) : '';
  log.setAttribute('role','log');
  log.setAttribute('aria-live','polite');
  output.setAttribute('role','status');
  input.maxLength = 480;
  $('play').type = $('sound').type = 'button';
  consent.innerHTML = '<h2 id="micTitle"></h2><p id="micNote"></p><form method="dialog"><button value="no" autofocus></button><button value="yes"></button></form>';
  consent.setAttribute('aria-labelledby','micTitle');
  consent.setAttribute('aria-describedby','micNote');
  function notice(message) {
    clearTimeout(restore);
    output.textContent = message || '';
    output.hidden = !message;
    if (message) restore = setTimeout(() => notice(),4200);
  }
  function reveal() { log.scrollTop = log.scrollHeight }
  function fit() {
    const pinned = log.scrollHeight - log.clientHeight - log.scrollTop < 3;
    input.style.height = '32px';
    input.style.height = Math.max(32, Math.min(input.scrollHeight,128)) + 'px';
    if (pinned) reveal();
  }
  function sync() {
    const writing = !!input.value.trim() && !mic;
    form.classList.toggle('writing',writing);
    form.classList.toggle('recording',!!mic);
    input.readOnly = !!mic;
    input.placeholder = mic ? local('Listening…','在听…') : last ? local('Reply…','接着聊…') : local('Ask Minzhen…','想问 Minzhen 什么？');
    input.setAttribute('aria-label',local('Message Minzhen','给 Minzhen 留句话'));
    send.title = mic ? local('Stop listening','停止转写') : writing ? local('Send','发送') : local('Speak','语音输入');
    send.setAttribute('aria-label',send.title);
    fit();
  }
  function stopMic(message) {
    if (!mic) return;
    const active = mic;
    mic = null;
    clearTimeout(watchdog);
    state.listening = false;
    try {active.abort()} catch {}
    player.refresh();
    sync();
    notice(message);
  }
  function startMic() {
    if (mic || document.hidden || input.value.trim()) return;
    const failed = local('Dictation unavailable. You can still type.','暂时无法转写，可以继续打字。');
    try {
      const current = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
      mic = current;
      current.lang = local('en-US','zh-CN');
      current.continuous = false;
      current.interimResults = true;
      current.onstart = () => {
        if (current !== mic) return;
        state.listening = true;
        player.refresh();
      };
      current.onresult = event => {
        if (current !== mic) return;
        input.value = Array.from(event.results,r=>r[0].transcript).join('').trim().slice(0,input.maxLength);
        fit();
      };
      current.onerror = event => {
        if (current !== mic) return;
        stopMic({
          'not-allowed': local('Microphone access denied. You can type instead.','没有麦克风权限，可以打字。'),
          'audio-capture': local('No microphone found.','没有找到麦克风。'),
          'no-speech': local('I didn’t catch that.','刚才没听清。')
        }[event.error] || failed);
      };
      current.onend = () => {
        if (current !== mic) return;
        stopMic(input.value ? '' : local('I didn’t catch that.','刚才没听清。'));
      };
      sync();
      watchdog = setTimeout(() => stopMic(local('Listening timed out.','收音超时，已停止。')),30000);
      current.start();
    } catch {if (mic) stopMic(failed); else notice(failed)}
  }
  function ask() {
    player.stop();
    if (!(window.SpeechRecognition || window.webkitSpeechRecognition))
      {input.focus();return notice(local('Use keyboard dictation or type here.','可使用手机输入法的语音键，或直接打字。'))}
    $('micTitle').textContent = local('Use your microphone?', '用麦克风说一句？');
    $('micNote').textContent = local('Your browser may process speech online. You can edit the words before sending.', '浏览器可能在线转写语音。发送前，你可以先检查和修改文字。');
    consent.querySelector('[value=no]').textContent = local('Type instead','继续打字');
    consent.querySelector('[value=yes]').textContent = local('Start','开始');
    consent.showModal();
  }
  consent.querySelector('form').onsubmit = e => {
    if (e.submitter?.value === 'yes') startMic();
  };
  // The log is in memory only. Authored text can switch languages while a
  // visitor's own messages remain exactly as written.
  function bubble(kind, text) {
    const item = document.createElement('div');
    item.className = kind;
    if (Array.isArray(text)) {
      labels.set(item,text);
      item.textContent = local(...text);
    } else item.textContent = text;
    if (kind === 'assistant') {
      log.querySelector('#reply')?.removeAttribute('id');
      item.id = 'reply';
    }
    log.append(item);
  }
  function expandChat(expanded) {
    thread.classList.toggle('expanded', expanded);
    const button = $('expand');
    button.setAttribute('aria-expanded',String(expanded));
    button.title = expanded ? local('Collapse chat','收起对话') : local('Expand chat','展开对话');
    button.setAttribute('aria-label',button.title);
    button.textContent = expanded ? '⤡' : '⤢';
    reveal();
  }
  $('expand').onclick = () => expandChat(!thread.classList.contains('expanded'));
  $('reset').onclick = () => {
    stopMic();
    player.clear();
    state.smileUntil = 0;
    last = null;
    input.value = '';
    log.replaceChildren();
    notice();
    expandChat(false);
    thread.hidden = true;
    suggestions.hidden = false;
    sync();
    if (matchMedia('(hover:hover)').matches) $('refresh').focus({preventScroll:true});
  };
  function say(lines,question) {
    if (mic || consent.open) return;
    last = lines;
    notice();
    thread.hidden = false;
    suggestions.hidden = true;
    if (question) bubble('user',question);
    bubble('assistant',lines);
    state.smileUntil = performance.now()+900;
    player.speak(line());
    sync();
    reveal();
  }
  form.onsubmit = event => {
    event.preventDefault();
    if (mic) return stopMic();
    const text = input.value.trim();
    if (!text) return ask();
    input.value = '';
    sync();
    say(answer(text,last),text);
  };
  input.oninput = () => {notice(); sync()};
  input.onkeydown = e => {
    if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
    e.preventDefault();
    if (!input.readOnly && input.value.trim()) form.requestSubmit();
  };
  window.addEventListener('resize',fit);

  // Keep the same three keycaps across language changes. Each new set
  // excludes all three currently on screen. The phone keeps swipe history.
  let picks = [0,1,2], offset = 0, touch, suppressUntil = 0, selecting = false;
  const history = [0];
  function choose(excluded) {
    const available = prompts.map((_,i)=>i).filter(i=>!excluded.includes(i));
    return available[Math.floor(Math.random()*available.length)];
  }
  function showPrompt(button,index) {
    button.dataset.prompt = local(...prompts[index][0]);
    button.querySelector('.truncate').textContent = button.dataset.prompt;
  }
  function refresh(animate) {
    if (animate) {
      const excluded = [...picks];
      picks = picks.map(()=>{
        const i = choose(excluded);
        excluded.push(i);
        return i;
      });
    }
    picks.forEach((index,i)=>{
      const button = questions[i];
      showPrompt(button,index);
      if (animate && !reduced.matches) button.animate([
        {opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}
      ],{duration:350,delay:i*80,easing:'ease-out',fill:'backwards'});
    });
  }
  $('refresh').onclick = () => {
    if (!reduced.matches) $('refresh').querySelector('svg')?.animate(
      [{transform:'rotate(0)'},{transform:'rotate(-360deg)'}],{duration:380,easing:'ease-out'});
    refresh(true);
  };
  function step(delta) {
    if (offset+delta<0) return;
    if (offset+delta===history.length) history.push(choose(history.slice(-3)));
    offset+=delta;
    showPrompt(questions[3],history[offset]);
    $('prev').disabled = offset===0;
    if (delta && !reduced.matches) questions[3].animate([
      {opacity:0,transform:'translateX('+delta*25+'%)'}, {opacity:1,transform:'none'}
    ],{duration:215,easing:'ease-out'});
  }
  $('prev').onclick = () => step(-1);
  $('next').onclick = () => step(1);
  const carousel = suggestions.querySelector('.carousel');
  carousel.addEventListener('touchstart',e=>{
    touch = e.touches.length===1 ? e.touches[0] : null;
  },{passive:true});
  carousel.addEventListener('touchcancel',()=>{touch=null},{passive:true});
  carousel.addEventListener('touchend',e=>{
    if (!touch || !e.changedTouches.length) return;
    const dx = e.changedTouches[0].clientX-touch.clientX;
    const dy = e.changedTouches[0].clientY-touch.clientY;
    touch = null;
    if (Math.abs(dx)<34 || Math.abs(dx)<Math.abs(dy)*1.4) return;
    if (e.cancelable) e.preventDefault();
    suppressUntil = performance.now()+350;
    step(dx<0 ? 1 : -1);
  },{passive:false});
  carousel.addEventListener('click',e=>{
    if (e.detail && performance.now()<suppressUntil) e.stopPropagation();
  },true);
  questions.forEach((button,i)=>{
    if (i<3) {
      const tip = document.createElement('span'),key = document.createElement('kbd');
      tip.className = 'shortcut';
      tip.setAttribute('aria-hidden','true');
      button.setAttribute('aria-keyshortcuts',String(i+1));
      key.textContent = i+1;
      tip.append('PRESS ',key);
      button.append(tip);
    }
    button.onclick = async () => {
      if (selecting || mic || consent.open || !thread.hidden) return;
      if (input.value.trim()) return notice(local('Send or clear your draft first.','先发送或清空草稿，再选问题。'));
      const [question,reply] = prompts[i<3 ? picks[i] : history[offset]];
      if (!reduced.matches && !matchMedia("(pointer:coarse)").matches) {
        selecting = true;
        button.classList.add('pressed');
        await new Promise(resolve=>setTimeout(resolve,150));
        button.classList.remove('pressed');
        selecting = false;
        if ($('meet').inert || document.hidden || input.value.trim() || !thread.hidden) return;
      }
      say(reply,question);
    };
  });
  window.addEventListener('keydown',event=>{
    if (event.repeat || event.isComposing || event.altKey || event.metaKey || event.ctrlKey ||
        !/^[1-3]$/.test(event.key) || event.target.matches?.('textarea,input,select,[contenteditable]') ||
        $('meet').inert || document.querySelector('dialog[open]') || !questions[0].offsetWidth) return;
    event.preventDefault();
    questions[Number(event.key)-1].click();
  });
  function leave() {
    if (consent.open) consent.close();
    stopMic();
    player.stop();
  }
  function language(chinese) {
    zh = !!chinese;
    if (consent.open) consent.close();
    stopMic();
    player.clear(line());
    notice();
    $('mode').textContent = local('Scripted','预写对话');
    $('reset').textContent = local('Reset','重置');
    for (const [id,en,cn] of [
      ['reset','Reset chat','清空本次对话'],['log','Conversation','聊天记录'],
      ['refresh','Refresh questions','换一组问题'],['prev','Previous question','上一个问题'],
      ['next','Next question','下一个问题']
    ]) $(id).setAttribute('aria-label',local(en,cn));
    suggestions.querySelectorAll('.shortcut').forEach(tip=>tip.firstChild.nodeValue=local('PRESS ','按 '));
    refresh(false);
    step(0);
    for (const item of log.children) {
      const pair = labels.get(item);
      if (pair) item.textContent = local(...pair);
    }
    expandChat(thread.classList.contains('expanded'));
    sync();
  }
  document.addEventListener('keydown',e=>{if (e.key === 'Escape') stopMic()});
  document.addEventListener('visibilitychange',()=>{if (document.hidden) leave()});
  window.addEventListener('pagehide',leave);
  sync();
  return {language,leave,greet:()=>say(hello)};
}
