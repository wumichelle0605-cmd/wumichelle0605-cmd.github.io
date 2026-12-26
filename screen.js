// Monochrome CRT display for both the personal mesh and the public sample.
export function initTheme(){
  const button=document.getElementById('theme'), system=matchMedia('(prefers-color-scheme: dark)');
  let preferred;
  try{preferred=localStorage.getItem('michelle-theme')}catch{}
  function sync(){
    const theme=preferred||(system.matches?'dark':'light');
    document.documentElement.dataset.theme=theme;
    button.title='Switch to '+(theme==='dark'?'light':'dark')+' mode';
    button.setAttribute('aria-label',button.title);
  }
  button.onclick=()=>{
    preferred=document.documentElement.dataset.theme==='dark'?'light':'dark';
    try{localStorage.setItem('michelle-theme',preferred)}catch{}
    sync();
  };
  system.addEventListener('change',sync);
  sync();
}

export function follow(holder){
  const gaze={x:0,y:0,yaw:0,pitch:0};
  let tx=0,ty=0,last=0,prev=0,drag;
  function aim(e){
    if(!e.isPrimary || document.querySelector('dialog[open]'))return;
    const b=holder.getBoundingClientRect();
    tx=Math.tanh((e.clientX-b.left-b.width/2)/(b.height*.69));
    ty=Math.tanh((e.clientY-b.top-b.height*.43)/(b.height*.64));
    if(drag?.id===e.pointerId){
      tx=Math.max(-1,Math.min(1,(e.clientX-drag.x)/(b.height*.39)));
      ty=Math.max(-1,Math.min(1,(e.clientY-drag.y)/(b.height*.56)));
    }
    last=performance.now();
  }
  const rest=()=>{tx=0;ty=0;drag=null};
  holder.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
    holder.setPointerCapture(e.pointerId);
  });
  holder.addEventListener('lostpointercapture',()=>{drag=null;last=performance.now()});
  window.addEventListener('pointermove',aim,{passive:true});
  document.documentElement.addEventListener('pointerleave',rest);
  window.addEventListener('blur',rest);
  window.addEventListener('resize',rest);
  return (now,still)=>{
    if((!drag&&now-last>3400)||still)rest();
    const dt=Math.min(100,Math.max(0,now-prev));prev=now;
    const chase=still?1:1-Math.exp(-dt/158);
    const eyes=still?1:1-Math.exp(-dt/58);
    gaze.x+=(tx-gaze.x)*eyes;gaze.y+=(ty-gaze.y)*eyes;
    gaze.yaw+=((drag?1.84:1)*tx-gaze.yaw)*chase;
    gaze.pitch+=(ty-gaze.pitch)*chase;
    return gaze;
  };
}

// Each cell samples the lit 3D render, then fetches a single glyph. The
// offscreen texture is deliberately low-res to keep the facial animation cheap.
export function makeScreen(T,renderer,holder,state) {
  const atlas=document.createElement('canvas');
  const glyphs=" .:,'-^=*+?!|0#X%WM@";
  atlas.width=64*glyphs.length;atlas.height=64;
  const ctx=atlas.getContext('2d');
  ctx.font='54px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='white';
  Array.from(glyphs).forEach((ch,i)=>ctx.fillText(ch,i*64+32,32));
  const chars=new T.Texture(atlas);
  chars.generateMipmaps=false;chars.minFilter=T.LinearFilter;chars.magFilter=T.LinearFilter;chars.needsUpdate=true;
  const target=new T.WebGLRenderTarget(2,2);
  const camera=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.Scene();
  const trail=new Float32Array(12*3);
  const uniforms={surface:{value:target.texture},atlas:{value:chars},count:{value:glyphs.length},grid:{value:new T.Vector2()},shown:{value:0},clock:{value:0},trail:{value:trail},personal:{value:holder.classList.contains('personal')?1:0}};
  const shader=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 st;
    uniform sampler2D surface,atlas;
    uniform vec2 grid;
    uniform vec3 trail[12];
    uniform float clock,count,shown,personal;
    float rand(vec2 p){return fract(sin(dot(p,vec2(19.189,47.91)))*11872.28);}
    void main(){
      vec2 loc=st*grid;
      vec2 cell=floor(loc);
      vec2 uv=(cell+.5)/grid;
      vec4 t=texture2D(surface,uv);
      if(t.a<.24||1.-st.y>shown)discard;
      vec2 dx=vec2(.22/grid.x,0.),dy=vec2(0.,.22/grid.y);
      vec4 avg=(4.*t+texture2D(surface,uv+dx)+texture2D(surface,uv-dx)+
                    texture2D(surface,uv+dy)+texture2D(surface,uv-dy))*.125;
      float lum=dot(avg.rgb,vec3(.299,.587,.114));
      if(personal<.5)lum=pow(lum,.62)*.87;
      float strength=0.;
      for(int i=0;i<12;i++){
        if(trail[i].z<=.01)continue;
        vec2 diff=(trail[i].xy-uv)*vec2(grid.x/grid.y,1.);
        strength=max(strength,trail[i].z*(1.-smoothstep(0.,.16,length(diff))));
      }
      if(rand(cell+clock)<strength)lum=rand(cell-clock*.23);
      lum=clamp(lum,0.,1.);
      float index=floor(lum*(count-1.));
      float mask=texture2D(atlas,vec2((index+fract(loc.x))/count,fract(loc.y))).a;
      float white=smoothstep(.025,.76,mask);
      // A small continuous contribution keeps nose and cheek relief legible
      // even where two different glyphs cover the same number of screen pixels.
      float tone=personal>.5?(.13*t.r + white*(.60+.27*lum)):white;
      gl_FragColor=vec4(vec3(tone),1.);
    }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),shader));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let pointer=0,px=0,py=0,stamp=0,prev=0;
  function mark(e){
    if(reduced.matches)return;
    const b=holder.getBoundingClientRect();
    const now=performance.now(),x=(e.clientX-b.x)/b.width,y=1-(e.clientY-b.y)/b.height;
    const speed=Math.hypot(x-px,y-py)*1000/Math.max(1,now-stamp);
    const intensity=e.type==='pointerdown'?1:Math.min(.96,Math.max(0,speed-.85)*.56);
    if(intensity>.02){
      const i=(pointer++%12)*3;
      trail[i]=x;trail[i+1]=y;trail[i+2]=intensity;
    }
    stamp=now;px=x;py=y;
  }
  holder.addEventListener('pointermove',mark,{passive:true});
  holder.addEventListener('pointerdown',mark,{passive:true});
  return (scene,view,now)=>{
    const w=holder.clientWidth,h=holder.clientHeight;
    if(!w||!h)return;
    if(renderer.domElement.clientWidth!==w||renderer.domElement.clientHeight!==h||
      renderer.domElement.width!==Math.floor(w*renderer.getPixelRatio())||renderer.domElement.height!==Math.floor(h*renderer.getPixelRatio())){
      renderer.setSize(w,h,false);
    }
    if(view.aspect!==w/h){view.aspect=w/h;view.updateProjectionMatrix()}
    const ratio=renderer.getPixelRatio(),end=Math.round((ratio<2?6.5:6)*ratio)/ratio;
    const ms=reduced.matches?3000:Math.max(0,now-1100);
    const u=Math.min(ms/1500,1);
    uniforms.shown.value=u<.5?2*u*u:1-2*(1-u)*(1-u);
    const size=25+(end-25)*Math.pow(Math.min(ms/2000,1),3);
    uniforms.grid.value.set(w/size,h/size);
    uniforms.clock.value=Math.floor(now*.04);
    const decay=Math.exp(-(now-prev)*.005);prev=now;
    for(let i=2;i<trail.length;i+=3)trail[i]*=decay;
    const rw=Math.round(w*.72),rh=Math.round(h*.72);
    if(target.width!==rw||target.height!==rh)target.setSize(rw,rh);
    renderer.setRenderTarget(target);renderer.render(scene,view);
    renderer.setRenderTarget(null);renderer.render(screen,camera);
  };
}
