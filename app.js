import {initTheme} from './screen.js';
initTheme();

const state = { smileUntil: 0, speakingUntil: 0, listening: false };
import('./portrait.js').then(m => m.portrait(state)).catch(e => console.warn(e.message));
const $ = id => document.getElementById(id);
const input = $('text'), send = $('send'), log = $('log'), consent = $('consent');
const placeholder = input.placeholder;
// The entrance is a one-time reveal, including when tabbing in early.
$('chat').addEventListener('focusin', () => $('chat').classList.add('ready'), {once:true});
$('talk').addEventListener('focus', () => $('chat').classList.add('ready'), {once:true});
let online = false, turns = [], request, noticeTimer;
let recognition, activeTrack, automatic = false, nextListen, watchdog;
const spoken = $('spoken');
let lang = 'zh';

function notice(text = '') {
  clearTimeout(noticeTimer);
  $('notice').textContent = text;
  $('notice').hidden = !text;
  if (text) {
    noticeTimer = setTimeout(() => notice(), 6000);
    $('notice').scrollIntoView({ block: 'nearest' });
  }
}

function fit() {
  input.style.height = '32px';
  input.style.height = Math.max(32, Math.min(input.scrollHeight, 128)) + 'px';
}
function focusInput() {
  input.focus({ preventScroll: true });
  $('compose').scrollIntoView({ block: 'nearest' });
}
function sync() {
  const stop = automatic || !!recognition;
  const hasText = !!input.value.trim();
  if (stop || hasText) send.dataset.icon = stop ? 'stop' : 'send';
  else delete send.dataset.icon;
  send.setAttribute('aria-label', stop ? '停止转写' : hasText ? '发送' : '用语音说一句');
  $('talk').setAttribute('aria-checked', String(automatic));
  $('setting').textContent = automatic ? 'ON' : 'OFF';
  $('compose').classList.toggle('listening', !!recognition);
  input.readOnly = stop || !!request;
  send.disabled = !!request && !stop;
  input.placeholder = recognition ? '正在听…' : request ? '…' :
    online ? 'Ask Michelle · 千问云端' : placeholder;
  fit();
}
input.oninput = () => { notice(); sync(); };
window.addEventListener('resize', fit);
input.onkeydown = e => {
  if (e.key !== 'Enter' || e.shiftKey || e.isComposing || e.keyCode === 229) return;
  e.preventDefault();
  if (!input.readOnly && input.value.trim()) $('compose').requestSubmit();
};
$('portrait').onclick = () => {
  if (performance.now() >= (state.dragUntil || 0)) state.smileUntil = performance.now() + 1500;
};

// Keep a local preview local once the visitor has begun a conversation.
if (location.port === '43873') {
  fetch('/api/mode', {cache:'no-store'}).then(r => r.ok ? r.json() : {}).then(mode => {
    if (!turns.length && !request && !recognition && !automatic && !input.value && !consent.open) {
      online = mode.enabled === true;
      sync();
    }
  }).catch(() => {});
}

const prompts = [
  ['Who are you?', 'I’m Michelle’s digital double. She wanted a little corner of the internet where two strangers could skip the small talk.'],
  ['What are you making?', 'This face, for one. A tiny turn of the head can make the difference between being watched and feeling heard.'],
  ['Ask me something', 'If you could bottle ten seconds of today and open them again next winter, which ten would you keep?'],
  ['Why this site?', 'I like the pause after someone asks a good question. Michelle wanted to see if a website could leave room for that pause.'],
  ['Can we sit quietly?', 'Of course. I’ll save you the window seat.'],
  ['Tell me a tiny story', 'A leaf slipped into a library book. A stranger opened it in February and found October.'],
  ['What makes you smile?', 'A cursor that hesitates by my nose. Try moving yours a little.'],
  ['What did you learn?', 'A moving sound meter proves a mic is on. It took a failed test to realise it might be the wrong mic. Now we check which one.'],
  ['Pick a color for today', 'That blue just after the streetlights come on, while the sky is still deciding whether to go dark.']
];
const questions = [...$('suggestions').querySelectorAll('[data-question]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let touch, suppressClickUntil = 0, selecting = false;
function choose(excluded) {
  const options=prompts.map(([q])=>q).filter(q=>!excluded.includes(q));
  return options[Math.floor(Math.random()*options.length)];
}
function setSuggestion(button, text, delta=0) {
  button.querySelector('.truncate').textContent = text;
  button.dataset.prompt=text;
  if (!reduced.matches && delta) button.animate([
    {opacity:0,transform:'translateX('+delta*25+'%)'}, {opacity:1,transform:'none'}
  ],{duration:215,easing:'ease-out'});
}
function refresh() {
  const desktop = questions.slice(0,3);
  const exclude = desktop.map(button=>button.dataset.prompt);
  desktop.forEach((button,i)=>{
    const label=choose(exclude);
    exclude.push(label);
    setSuggestion(button,label);
    if (!reduced.matches) button.animate([
      {opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}
    ],{duration:350,delay:i*80,easing:'ease-out',fill:'backwards'});
  });
}
const mobileHistory=[choose([])];
let offset=0;
function step(delta){
  if (offset+delta<0) return;
  if (offset+delta===mobileHistory.length) mobileHistory.push(choose([mobileHistory[offset]]));
  offset+=delta;
  setSuggestion(questions[3],mobileHistory[offset],delta);
  $('prev').disabled=offset===0;
}
refresh();
step(0);
$('refresh').onclick = () => {
  if (!reduced.matches) $('refresh').querySelector('svg').animate(
    [{transform:'rotate(0)'},{transform:'rotate(-360deg)'}],{duration:380,easing:'ease-out'});
  refresh();
};
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
const carousel = $('prev').parentElement;
carousel.addEventListener('touchstart', e => {
  touch = e.touches.length === 1 ? e.touches[0] : null;
}, {passive:true});
carousel.addEventListener('touchcancel', () => { touch = null; });
carousel.addEventListener('touchend', e => {
  if (!touch || !e.changedTouches.length) return;
  const dx = e.changedTouches[0].clientX - touch.clientX;
  const dy = e.changedTouches[0].clientY - touch.clientY;
  touch = null;
  if (Math.abs(dx) < 34 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
  if (e.cancelable) e.preventDefault();
  suppressClickUntil = performance.now() + 350;
  step(dx < 0 ? 1 : -1);
}, {passive:false});
carousel.addEventListener('click', e => {
  if (e.detail && performance.now() < suppressClickUntil) e.stopPropagation();
}, true);
questions.forEach((button,index)=>{
  if (index<3) {
    const tip=document.createElement('span'),key=document.createElement('kbd');
    tip.className='shortcut';
    tip.setAttribute('aria-hidden','true');
    button.setAttribute('aria-keyshortcuts',String(index+1));
    key.textContent=index+1;
    tip.append('PRESS ',key);
    button.append(tip);
  }
  button.onclick=async()=>{
    if (request || selecting || recognition || automatic || !$('thread').hidden) return;
    if (input.value.trim()) return notice('先发送或清空草稿，再选推荐问题。');
    selecting=true;
    const question=button.dataset.prompt;
    button.classList.add('pressed');
    if (!reduced.matches) await new Promise(resolve=>setTimeout(resolve,180));
    selecting=false;
    button.classList.remove('pressed');
    if (request || input.value.trim() || recognition || automatic || consent.open || !$('thread').hidden) return;
    input.value=question;
    await submitText();
  };
});
window.addEventListener('keydown',event=>{
  if (event.repeat || event.isComposing || event.altKey || event.metaKey || event.ctrlKey ||
    consent.open || event.target.matches('textarea, input, select, [contenteditable]') ||
    !/^[1-3]$/.test(event.key) || !questions[0].offsetWidth) return;
  event.preventDefault();
  questions[Number(event.key)-1].click();
});

// Browser dictation is single-utterance. Only the separately confirmed
// Conversation Mode may submit final results and listen for another turn.
const phoneAvailable = !!navigator.mediaDevices?.enumerateDevices &&
  /Mac/.test(navigator.platform) && Number(navigator.userAgent.match(/Chrome\/(\d+)/)?.[1]) >= 135;
$('phoneChoice').hidden = !phoneAvailable;
$('systemInput').hidden = phoneAvailable;
const phoneName = label => /iphone|连续互通|連續互通|continuity (camera|microphone)/i.test(label || '');
const speechAPI = () => window.SpeechRecognition || window.webkitSpeechRecognition;
function releaseTrack() {
  clearTimeout(watchdog);
  if (activeTrack) {
    activeTrack.onended = null;
    activeTrack.stop();
    activeTrack = null;
  }
  state.listening = false;
}
function stopListening(message = '') {
  clearTimeout(nextListen);
  automatic = false;
  const mic = recognition;
  recognition = null;
  releaseTrack();
  try { mic?.abort(); } catch { /* A cancelled permission request never started. */ }
  sync();
  if (message) notice(message);
}
async function findPhone(mic) {
  const media = navigator.mediaDevices;
  const list = async () => (await media.enumerateDevices()).filter(d => d.kind === 'audioinput');
  let devices = await list();
  if (recognition !== mic) return;
  if (!devices.some(d => d.label)) {
    const probe = await media.getUserMedia({ audio:true, video:false });
    try { if (recognition === mic) devices = await list(); }
    finally { for (const track of probe.getTracks()) track.stop(); }
  }
  if (recognition !== mic) return;
  const matches = devices.filter(d => d.deviceId && !['default','communications'].includes(d.deviceId) && phoneName(d.label));
  if (matches.length !== 1) throw Error('phone');
  const id = matches[0].deviceId;
  const stream = await media.getUserMedia({audio:{deviceId:{exact:id},echoCancellation:true,noiseSuppression:true},video:false});
  const track = stream.getAudioTracks()[0];
  try {
    if (mic !== recognition || !phoneName(track?.label) || track.readyState !== 'live' || track.getSettings().deviceId !== id)
      throw Error('phone');
    activeTrack = track;
    track.onended = () => { if (mic === recognition) stopListening('iPhone 已断开，转写已停止。'); };
    return track;
  } finally {
    for (const t of stream.getTracks()) if (t !== activeTrack) t.stop();
  }
}

async function startMic() {
  if (document.hidden || request || recognition || input.value.trim()) return stopListening();
  const Recognition = speechAPI();
  const phone = phoneAvailable && $('onlyPhone').checked;
  let mic, finalText = '';
  try {
    mic = recognition = new Recognition();
    mic.lang = spoken.value;
    mic.interimResults = true;
    mic.continuous = false;
    mic.onstart = () => {
      if (mic !== recognition) return;
      state.listening = true;
      state.speakingUntil = 0;
    };
    mic.onresult = e => {
      if (mic !== recognition) return;
      const results = Array.from(e.results);
      const text = results.map(result => result[0].transcript).join('').trim();
      input.value = text.slice(0, input.maxLength);
      fit();
      if (text.length > input.maxLength)
        return stopListening('这句话有点长，已保留前 480 个字，请编辑后发送。');
      finalText = results.every(result => result.isFinal === true) ? text : '';
    };
    mic.onerror = e => {
      if (mic !== recognition) return;
      stopListening(({
        'no-speech': '刚才没听清，再试一次？',
        'not-allowed': '麦克风没有授权，仍然可以打字。',
        'audio-capture': '没找到麦克风，请检查系统输入设备。',
        network: '语音转写没有连上，可以改用打字。'
      })[e.error] || '浏览器转写暂时不可用，可以先打字。');
    };
    mic.onend = () => {
      if (mic !== recognition) return;
      recognition = null;
      releaseTrack();
      if (automatic && finalText && !document.hidden) return submitText();
      stopListening(input.value.trim() ? '请核对文字，确认后发送。' : '刚才没听清，再试一次？');
    };
    sync();
    watchdog = setTimeout(() => {
      if (recognition === mic) stopListening('转写超时，已停止收音。');
    }, 45000);
    if (phone) {
      input.placeholder = '正在找 iPhone…';
      const track = await findPhone(mic);
      if (mic !== recognition) return;
      input.placeholder = '正在用 iPhone 听…';
      mic.start(track);
    } else mic.start();
  } catch (error) {
    if (mic && mic !== recognition) return;
    stopListening(error.name === 'NotAllowedError' ? '麦克风没有授权，仍然可以打字。' :
      phone ? '未能确认 iPhone，已停止。请在 Mac「声音 → 输入」检查连接。' : '浏览器无法开始转写，可以直接打字。');
  }
}

function askConsent(continuous) {
  if (!speechAPI()) return notice('这个浏览器不支持语音转写。可直接打字，或试试 Chrome 或 Safari。');
  if (request || input.value.trim()) return notice('请先发出或清空当前草稿，再开始语音对话。');
  notice();
  spoken.value = lang === 'en' ? 'en-US' : 'zh-CN';
  consent.querySelector('h2').textContent = continuous ? '开启连续语音对话？' : '用声音聊一句？';
  const destination = online ? '阿里云千问（含最近四轮上下文）' : '本页预写对话';
  consent.querySelector('p').textContent = '浏览器会请求麦克风权限，语音可能交给浏览器厂商在线转写。' +
    (continuous ? '每句转写完成后自动发送给' + destination + '，文字回复后继续听。点停止、关闭开关或切走页面即停止收音。' :
      '转写只填进草稿，确认后才发给' + destination + '。');
  consent.querySelector('[value=yes]').textContent = continuous ? '同意自动发送并开始' : '开始说话';
  consent.querySelector('form').onsubmit = e => {
    if (e.submitter?.value !== 'yes') return;
    automatic = continuous;
    startMic();
  };
  consent.showModal();
}
$('talk').onclick = () => {
  if (automatic || recognition) stopListening();
  else askConsent(true);
};
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !document.querySelector('dialog[open]')) stopListening();
});
document.addEventListener('visibilitychange', () => { if (document.hidden) stopListening(); });
window.addEventListener('pagehide', () => stopListening());

// Short, authored conversations for the offline preview. No persistent profile.
function sampleReply(text) {
  const en = lang === 'en';
  const previous = turns.at(-1) || '';
  const match = prompts.find(([q]) => q.toLowerCase() === text.toLowerCase());
  if (match) return match[1];
  if (/\brag\b|检索|资料库|知识库|retrieval/i.test(text))
    return en ? 'Ask me what I worked on and I need a source. Retrieval can find a project note. If it’s missing, I should tell you I don’t know.' : '比如你问我做过什么，我希望分身先翻到项目笔记。找不到，就坦白说不知道。这是我想用 RAG 的地方。';
  if (/harness|agent|智能体|工作流/i.test(text))
    return en ? 'A chat call is enough to say hello. If you ask for a project detail, I want to check the source and know when to stop.' : '聊两句，一个模型就够了。要替我查项目，就得限定能翻哪些笔记、找不到时怎么停。这些规则和检查才是我想交给 Harness 的事。';
  if (/网站|网页|分身|怎么来的|你是谁|介绍你|为什么做|website|\bsite\b|who are you|about you/i.test(text))
    return en ? 'I’m Michelle’s digital double. Could a website feel like sitting across from someone by a window?' : '我是 Michelle 的数字分身。她想知道，一个网页能不能像两个人坐在窗边，聊着聊着，就忘了时间。';
  if (/难过|不开心|累|孤单|焦虑|烦|糟|失落|难受|想哭|压力|sad|tired|lonely|exhausted|rough day|anxious/i.test(text))
    return en ? 'We can sit here a minute. You don’t have to make a story out of it.' : '那就先在这儿坐一会儿吧。想说哪一小段，就从哪一小段说起。';
  if (/照片|摄影|拍照|相机|照相|窗|photo|camera|window/i.test(text))
    return en ? 'If you could keep just one image of today, what would be in the frame?' : '如果今天只能留下一张照片，你想把哪一刻框进去？';
  if (/开心|高兴|快乐|好玩|哈哈|happy|great day|excited/i.test(text))
    return en ? 'Tell me the bit you’d replay on the way home.' : '快讲讲，哪一幕是回家路上想起来还会笑的？';
  if (/^(你好|嗨|哈喽|在吗|hi\b|hello\b|hey\b)/i.test(text))
    return en ? 'Hi, I’m Michelle’s digital double. How’s your day going, really?' : '嗨，见到你啦。今天过得怎么样，想听你讲点细节。';
  if (/先在这儿|sit here/i.test(previous))
    return en ? 'I’m still here. We can just let that sit.' : '嗯，我听到了。慢慢来，不用急着把话说完。';
  if (previous) return en ? 'This preview has a few short conversations. Try asking me about the site.' : '这段预写的小对话到这里啦。还可以问我这个网站怎么来的。';
  return en ? 'What part would you want to remember a year from now?' : '如果过一年再想起来，你最想记住的是哪一小段？';
}

function bubble(kind, text) {
  const item = document.createElement('div');
  item.className = kind;
  item.lang = lang;
  item.textContent = text;
  log.append(item);
  return item;
}
function reveal() {
  log.scrollTop = log.scrollHeight;
  $('compose').scrollIntoView({ block:'nearest' });
}
function expandChat(expanded){
  $('thread').classList.toggle('expanded',expanded);
  $('expand').setAttribute('aria-expanded',String(expanded));
  $('expand').setAttribute('aria-label',expanded?'收起对话':'展开对话');
  $('expand').textContent=expanded?'⤡':'⤢';
}
$('expand').onclick=()=>{
  expandChat(!$('thread').classList.contains('expanded'));
  reveal();
};
function showThread(visible){
  $('thread').hidden=!visible;
  $('suggestions').hidden=visible;
  if (!visible) expandChat(false);
}
$('reset').onclick = () => {
  request?.abort();
  request = null;
  stopListening();
  notice();
  turns = [];
  lang = 'zh';
  state.speakingUntil = state.smileUntil = 0;
  input.value = '';
  log.replaceChildren();
  showThread(false);
  sync();
  focusInput();
};

async function submitText() {
  const text = input.value.trim();
  if (request || !text) return;
  notice();
  if (/\p{Script=Han}/u.test(text)) lang = 'zh';
  else if (/[a-z]/i.test(text) && !/^(rag|agent|harness|ai|api)[?？]?$/i.test(text)) lang = 'en';
  input.value = '';
  const controller = request = new AbortController();
  sync();
  showThread(true);
  $('mode').textContent = online ? '千问 · 云端' : '预写对话';
  const question = bubble('user', text), answer = bubble('reply', '…');
  reveal();
  try {
    let reply;
    if (online) {
      const response = await fetch('/api/chat', {
        method:'POST', signal:controller.signal, headers:{'Content-Type':'application/json'},
        body:JSON.stringify([...turns, text])
      });
      if (response.status === 429) throw new Error('busy');
      if (!response.ok) throw new Error();
      reply = (await response.json()).text;
      if (typeof reply !== 'string' || !reply.trim()) throw new Error();
    } else reply = sampleReply(text);
    if (request !== controller) return;
    turns = [...turns.slice(-6), text, reply];
    answer.textContent = reply;
    state.smileUntil = performance.now() + 900;
    state.speakingUntil = performance.now() + Math.min(4400, 850 + reply.length * (lang === 'zh' ? 62 : 30));
    reveal();
  } catch (error) {
    if (request !== controller) return;
    question.remove();
    answer.remove();
    showThread(!!log.childElementCount);
    input.value = text;
    stopListening(error.message === 'busy' ? '请求过多，草稿已保留。' : '暂时连不上千问。草稿还在，可以再试一次。');
  } finally {
    if (request === controller) {
      request = null;
      sync();
      if (automatic) nextListen = setTimeout(() => { if (automatic) startMic(); }, 500);
    }
  }
}
$('compose').onsubmit = e => {
  e.preventDefault();
  if (request && !automatic) return;
  if (automatic || recognition) return stopListening();
  if (!input.value.trim()) askConsent(false);
  else submitText();
};
sync();
