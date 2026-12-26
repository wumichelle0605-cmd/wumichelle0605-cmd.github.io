import { makeScreen, follow } from './screen.js';
import * as T from './three.js';

export async function portrait(state){
  const canvas=document.querySelector('#face'), holder=canvas.parentNode;
  if(holder.classList.contains('personal')){
    if(holder.dataset.sculpt==='true')await (await import('./sculpt.js')).sculpt(state,canvas,holder,T);
    return;
  }
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.8));
  const camera=new T.PerspectiveCamera(28,1,.04,6);
  const scene=new T.Scene();
  const {scene:body}=await new T.GLTFLoader().loadAsync('portrait.glb');
  scene.add(body);
  const head=body.getObjectByName('Head'), neck=body.getObjectByName('Neck');
  const bones=[head,neck].filter(Boolean).map(bone=>({bone,rest:bone.quaternion.clone()}));
  scene.add(new T.HemisphereLight(0xffffff,0xf4edf2,1.28));
  const light=(color,p,x,y,z)=>{const l=new T.DirectionalLight(color,p);l.position.set(x,y,z);scene.add(l)};
  light(0xffffff,4.8,4,3,3);light(0xffffff,.82,-4,1,3);light(0xffffff,3.4,-3,2,-2);
  const shapes=[];
  body.traverse(o=>{
    if(!o.isMesh)return;
    o.frustumCulled=false;
    if(o.morphTargetDictionary)shapes.push(o);
    const m=o.material;
    if(m.name.includes('casualsuit')){m.map=null;m.color.set(0xa3b1b8);m.roughness=1;}
    if(m.name.includes('ponytail')){m.color.set(0x181d2c);m.roughness=.79;}
    if(m.name.includes('body')){m.roughness=.81;}
  });
  body.updateMatrixWorld(true);
  const jewel = new T.MeshStandardMaterial({color:0xffce65,metalness:.38,roughness:.26});
  for(const side of [-1,1]){
    const ring=new T.Mesh(new T.TorusGeometry(.009,.0017,12,40),jewel);
    const bead=new T.Mesh(new T.SphereGeometry(.0029,16,14),jewel);
    ring.position.set(.079*side,1.596,.068);
    bead.position.set(.079*side,1.606,.068);
    ring.rotation.y=side*.45;head.attach(ring);head.attach(bead);
    const shine=new T.Mesh(new T.SphereGeometry(.00124,14,12),new T.MeshBasicMaterial({color:0xfff9eb}));
    shine.position.set(.032*side-.002,1.656,.147);
    head.attach(shine);
  }
  function morph(key,weight){
    for(const mesh of shapes){
      const i=mesh.morphTargetDictionary[key];
      if(i!==undefined)mesh.morphTargetInfluences[i]=weight;
    }
  }
  const print=await makeScreen(T,renderer,holder,state);
  function resize(){
    const w=holder.clientWidth,h=holder.clientHeight;
    if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;
    camera.position.set(0,1.63,.86);
    camera.lookAt(0,1.613,.045);
    camera.updateProjectionMatrix();
  }
  let lastWidth=0;
  const media=matchMedia('(prefers-reduced-motion: reduce)');
  const track=follow(holder);
  let last=0,nextBlink=2.4,smile=0;
  const pose=new T.Quaternion(),rotation=new T.Euler();
  function animate(now){
    requestAnimationFrame(animate);
    const reduced=media.matches;
    if(document.hidden||document.body.classList.contains("reading")||now-last<1000/(reduced?12:42))return;
    last=now;
    let t=now*.001;
    const {yaw:px,pitch:py}=track(now,reduced);
    const idle=reduced?0:1,attention=state.listening?1:0;
    const blink=idle*Math.exp(-Math.pow((t-nextBlink)/.064,2));
    if(t>nextBlink+.2)nextBlink=t+2.3+Math.random()*3;
    const nod=idle*(.013*Math.sin(t*1.9)+.20*py+.047*attention);
    const turn=idle*(.024*Math.sin(t*.93)+px*.40);
    const tilt=idle*(.019*Math.sin(t*.72)-.03*px+attention*.078);
    for(const {bone,rest} of bones){
      const s=bone===head?.72:.28;
      bone.quaternion.copy(rest).multiply(pose.setFromEuler(rotation.set(nod*s,turn*s,tilt*s,'YXZ')));
    }
    body.position.y=.0025*Math.sin(t*1.76)*idle;
    smile+=((now<state.smileUntil?.93:.69)-smile)*.13;
    for(const side of ['Left','Right']){
      const sign=side==='Left'?1:-1;
      morph('eyeBlink'+side,blink);
      morph('eyeLookOut'+side,Math.max(0,px*sign*.23)*idle);
      morph('eyeLookIn'+side,Math.max(0,-px*sign*.23)*idle);
      morph('eyeLookDown'+side,Math.max(0,py*.25)*idle);
      morph('eyeLookUp'+side,Math.max(0,-py*.22)*idle);
      morph('cheekSquint'+side,smile*.23);
      morph('mouthSmile'+side,smile*.83);
      morph('browOuterUp'+side,.09+.1*attention);
    }
    morph('browInnerUp',.14+.13*attention);
    if(lastWidth!==holder.clientWidth){resize();lastWidth=holder.clientWidth;}
    print(scene,camera,now);
    if(!holder.classList.contains('live'))holder.classList.add('live');
  }
  animate(performance.now());
}
