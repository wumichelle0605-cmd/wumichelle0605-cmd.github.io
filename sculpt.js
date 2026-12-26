import { makeScreen, follow } from './screen.js';
// Two registered photographic views, in a common head coordinate frame.
const contour = [10,109,67,103,54,21,162,127,234,93,132,58,172,136,150,149,176,148,152,377,400,378,379,365,397,288,361,323,454,356,389,251,284,332,297,338];
const eyes = [
  [[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
  [[362,398,384,385,386,387,388,466,263],[362,382,381,380,374,373,390,249,263]]
];
const lips = [[78,191,80,81,82,13,312,311,310,415,308],[78,95,88,178,87,14,317,402,318,324,308]];
const clamp = t=>Math.max(0,Math.min(1,t));
function ease(a,b,x){
  const t=clamp((x-a)/(b-a));
  return t*t*(3-2*t);
}

const sin=Math.sin,cos=Math.cos,pi=Math.PI;
const mix=(a,b,v)=>a+(b-a)*v;

// A single key light above the cheek, soft opposite fill, narrow rim light.
// Return scene luminance directly. The last pass maps it to character density.
function finish(T,value,texture=null,hair=false,edge=false){
  return new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{tone:{value},ink:{value:texture}},
    vertexShader:`varying vec2 st;varying vec3 n;varying vec3 point;varying vec3 local;
      void main(){st=uv; local=position;vec4 p=modelViewMatrix*vec4(position,1.);
      point=p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`uniform float tone;uniform sampler2D ink;varying vec2 st;varying vec3 n;varying vec3 point;varying vec3 local;
    void main(){
      vec3 N=normalize(n),V=normalize(-point);
      if(dot(N,V)<0.)N=-N;
      vec3 key=normalize(vec3(.91,.62,.70));
      float diffuse=max(0.,dot(N,key));
      float fill=max(0.,dot(N,normalize(vec3(-.91,.19,.23))));
      float rim=pow(1.-max(0.,dot(N,V)),3.)*max(0.,.35-N.x);
      float spec=pow(max(0.,dot(N,normalize(key+V))),22.);
      float a=tone*(.223+.665*diffuse+.265*fill+.36*rim+.10*spec);
      ${texture||edge?`
        float pigment=${texture?'dot(texture2D(ink,st).rgb,vec3(.3,.59,.11))':'1.'};
        float details=(1.-smoothstep(.74,.96,abs(local.x)))*smoothstep(.53,.80,local.z);
        a*=mix(1.,.025+.975*smoothstep(.03,.88,pigment),details);
        a*=.78+.22*smoothstep(-1.21,-.72,local.y);
        a*=.68+.32*smoothstep(.18,.74,local.z);
        a=pow(a,.73);
      `:''}
      ${hair?`
        float locks=.5+.5*cos(113.*st.x+.65*sin(st.y*7.));
        a+=.25*spec*locks+.28*rim+.125*pow(locks,5.);
      `:''}
      gl_FragColor=vec4(vec3(clamp(a,.0,1.)),1.);
    }`
  });
}

// A loft around the neck, shoulders, collar and each half of the parted hair.
function patch(T,parent,material,cols,rows,sample){
  const p=[],uv=[],tri=[];
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    const u=i/cols,v=j/rows;
    p.push(...sample(u,v));uv.push(u,v);
    if(i<cols&&j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      tri.push(a,b,a+1,a+1,b,b+1);
    }
  }
  const g=new T.BufferGeometry();
  g.setIndex(tri);g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  const mesh=new T.Mesh(g,material);parent.add(mesh);return mesh;
}
function bust(T,head,body){
  const hair=finish(T,.089,null,true),neck=finish(T,.86),shirt=finish(T,.98);
  function oval(parent,mat,x,y,z,w,h,d){
    const mesh=new T.Mesh(new T.SphereGeometry(1,32,24),mat);
    mesh.position.set(x,y,z);mesh.scale.set(w,h,d);parent.add(mesh);return mesh;
  }
  // Back of skull and ear cartilage stay rigid with the cranium.
  oval(head,hair,0,.32,-.26,1.054,1.32,1.02);
  for(const side of [-1,1]){
    oval(head,finish(T,.70),side*.994,-.04,.052,.143,.318,.159);
    oval(head,finish(T,.23),side*1.04,-.035,.155,.075,.19,.075);
    oval(head,finish(T,1.54),side*1.013,-.31,.193,.053,.056,.053);
    // Construct hair downwards from a part, not as a plate behind the face.
    const strand=(u,v,back)=>{
      const h=mix(1.747,-1.95,v);
      const spread=Math.sqrt(Math.max(.0001,1-Math.pow(Math.max(0,(h-.36)/1.388),2)));
      const swing=.05*sin(4.35*v+side*.26)+.062*sin(19*v+side*.87)*ease(.28,.8,v)+.075*ease(.4,.94,v);
      const angle=(.982*ease(1.19,.11,h)+.07*sin(v*9+side*.4)+.06*side)*Math.min(1,Math.max(0,1.205-h)*5);
      const a=mix(angle,pi+.06,u);
      const bundles=.024*cos(42*u+sin(v*13+side))+.012*cos(105*u+v*4);
      const taper=ease(-.82,-2.22,h);
      const r=(1.246+swing+bundles-.08*taper)*spread;
      const thickness=back*.37*ease(.92,.14,h);
      const flick=.24*taper*sin(6*u+side*.86)+.09*sin(15*v+side*.77)*ease(.4,.8,v);
      const x=side*(r-thickness+flick)*sin(a)-.08*ease(.22,1.21,h);
      const z=(1.46*spread-thickness)*cos(a)-.145+.075*sin(9*v+side*.42)+taper*.33;
      const y=h+taper*taper*(.18*sin(23*u+side)+.06*sin(65*u+v*5)+.28*u+.13*sin(44*u+side));
      return [x,y,z];
    };
    patch(T,head,hair,85,58,(u,v)=>strand(u,v,0));
    patch(T,head,hair,32,37,(u,v)=>strand(u,v,1));
    patch(T,head,hair,7,58,(u,v)=>strand(0,v,u));
    patch(T,head,hair,85,4,(u,v)=>strand(u,1,v));
  }
  patch(T,body,neck,64,34,(u,v)=>{
    const a=2*pi*u,y=mix(-.39,-2.32,v),base=ease(.48,1,v);
    const r=.574+.205*base+.19*(1-ease(0,.28,v));
    return [r*sin(a),y,(r+.026)*cos(a)-.12];
  });
  patch(T,body,shirt,84,38,(u,v)=>{
    const a=2*pi*u,k=Math.sin(v*pi/2);
    const x=(.65+2.09*k)*sin(a),z=(.68+.42*k)*cos(a)-.107;
    const y=-1.495-.33*k-.32*Math.pow(k,5)-1.14*v**8-.26*Math.max(0,cos(a))*(1-k);
    return [x,y,z];
  });
  patch(T,body,finish(T,.54),64,8,(u,v)=>{
    const a=2*pi*u,r=.64+.072*v;
    return [r*sin(a),-1.477-.26*Math.max(0,cos(a))-.059*v,(r+.04)*cos(a)-.1];
  });
}

export async function sculpt(state,canvas,holder,T){
  const poster=holder.querySelector('img');
  const [{xyz,uv,triangles}]=await Promise.all([fetch('/art/sculpt.json').then(r=>r.json()),poster.decode()]);
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:false,preserveDrawingBuffer:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));
  const print=makeScreen(T,renderer,holder,state);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,1,.1,40);
  camera.position.set(0,-.18,11.43);
  const head=new T.Group(),body=new T.Group();
  scene.add(body);body.add(head);
  const map=new T.Texture(poster);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  const ink=finish(T,1.07,map);
  bust(T,head,body);

  // Continue the outer contour around the jaw, temples and vault. Use
  // separate UVs here so the ink texture ends exactly at the facial rim.
  const rest=xyz.map(p=>new T.Vector3(...p)),animated=rest.map(p=>p.clone());
  const temp=new T.Vector3();
  const skin=new T.BufferGeometry();
  const pos=new T.Float32BufferAttribute(new Float32Array(rest.length*3),3);
  skin.setIndex(triangles.flat());skin.setAttribute('position',pos);
  skin.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));
  const face=new T.Mesh(skin,ink);face.frustumCulled=false;head.add(face);
  const edge=patch(T,head,finish(T,1.07,null,false,true),contour.length,12,(u,v)=>{
    const i=contour[Math.round(u*contour.length)%contour.length];
    const {x,y,z}=rest[i];
    const crown=ease(.24,1.02,y),jaw=ease(-.38,-1.16,y);
    return [x*(1-.29*v*v),y+crown*.37*sin(v*pi)+jaw*(.53*v*v-.049*sin(v*pi)),mix(z,-.59,v)];
  }).geometry;
  const rim=edge.getAttribute('position'),baseRim=rim.clone(),stride=contour.length+1;
  function updateRim(){
    // Move the jaw extension with the chin. Blend back into the fixed skull.
    for(let col=0;col<stride;col++){
      const i=contour[col%contour.length];
      temp.subVectors(animated[i],rest[i]);
      for(let row=0;row<4;row++){
        const n=row*stride+col,w=1-ease(0,4,row);
        rim.setXYZ(n,baseRim.getX(n)+temp.x*w,baseRim.getY(n)+temp.y*w,baseRim.getZ(n)+temp.z*w);
      }
    }
    rim.needsUpdate=true;
    edge.computeVertexNormals();
    const a=skin.getAttribute('normal'),b=edge.getAttribute('normal');
    // Opposite triangle windings must agree before averaging the two normals.
    for(let col=0;col<stride;col++){
      const i=contour[col%contour.length];
      temp.fromBufferAttribute(a,i);
      const x=b.getX(col),y=b.getY(col),z=b.getZ(col);
      const sign=temp.x*x+temp.y*y+temp.z*z<0?-1:1;
      temp.x+=sign*x;temp.y+=sign*y;temp.z+=sign*z;
      temp.normalize();
      a.setXYZ(i,temp.x,temp.y,temp.z);
      b.setXYZ(col,sign*temp.x,sign*temp.y,sign*temp.z);
    }
  }
  // Articulated eyelids sit over curved corneas. Move each iris across the
  // surface separately so the gaze leads the skull by a fraction of a second.
  function bridge([a,b],material,depth=0){
    const count=a.length,rows=5;
    const mesh=patch(T,head,material,count-1,rows,()=>[0,0,0]);
    mesh.frustumCulled=false;
    const g=mesh.geometry,attr=g.getAttribute('position'),tex=g.getAttribute('uv');
    return (blink,gazeX,gazeY)=>{
      for(let k=0;k<=rows;k++)for(let n=0;n<count;n++){
        const t=k/rows,j=k*count+n,L=a[n],R=b[n];
        temp.lerpVectors(animated[L],animated[R],t);
        temp.z+=depth*4*t*(1-t)*sin(n*pi/(count-1))*(1-blink);
        attr.setXYZ(j,temp.x,temp.y,temp.z);
        const s=mix(t,.8,blink);
        tex.setXY(j,mix(uv[L][0],uv[R][0],s)-gazeX*.008,mix(uv[L][1],uv[R][1],s)+gazeY*.004);
      }
      attr.needsUpdate=true;tex.needsUpdate=true;g.computeVertexNormals();
    };
  }
  const corneas=eyes.map(e=>bridge(e,ink,.018));
  const mouth=bridge(lips,finish(T,.045),-.06);
  const lower=new Set(lips[1]),upper=new Set(lips[0]);
  const media=matchMedia('(prefers-reduced-motion: reduce)'),track=follow(holder);
  let last=-100,blinkAt=performance.now()+4850,smile=0,focus=0,jaw=0;
  canvas.addEventListener('webglcontextlost',()=>holder.classList.remove('live'));
  function render(now){
    requestAnimationFrame(render);
    const still=media.matches;
    if(document.hidden||now-last<(still?120:30))return;
    last=now;
    const t=now*.001,amp=still?0:1;
    const gaze=track(now,still);
    focus+=((state.listening?1:0)-focus)*.12;
    smile+=((now<state.smileUntil?1:0)-smile)*.13;
    const speaking=now<state.speakingUntil;
    jaw+=((speaking?.39+.27*sin(t*19)+.18*sin(t*27):0)-jaw)*.51;
    const blink=amp*ease(-95,-6,now-blinkAt)*(1-ease(12,140,now-blinkAt));
    if(now>blinkAt+155)blinkAt=now+2750+Math.random()*3000;
    const breath=amp*sin(1.73*t);
    const nod=speaking?.026*sin(t*5):0;
    body.position.y=.014*breath;
    body.rotation.y=.083*gaze.yaw;
    head.rotation.set(.048+amp*(.188*gaze.pitch+.015*breath+.045*focus+nod),
      .432*gaze.yaw+amp*.028*sin(.77*t),
      -.053*gaze.yaw+amp*(.015*sin(.88*t)+.047*focus-.03*smile),'YXZ');
    for(let i=0;i<rest.length;i++){
      const p=animated[i].copy(rest[i]);
      const corner=Math.exp(-((Math.abs(p.x)-.413)**2/.045+(p.y+.55)**2/.035));
      const amount=upper.has(i)?0:lower.has(i)?1:ease(-.48,-.65,p.y)*ease(.84,.42,Math.abs(p.x));
      const angle=amount*jaw*.098*amp,dy=p.y+.04,dz=p.z-.08;
      p.y+=dy*(cos(angle)-1)-dz*sin(angle)+corner*smile*.061;
      p.z+=dy*sin(angle)+dz*(cos(angle)-1);
      p.x+=Math.sign(p.x)*corner*smile*.024;
    }
    for(const [upperLid,lowerLid] of eyes)for(let j=1;j<upperLid.length-1;j++){
      const a=animated[upperLid[j]],b=animated[lowerLid[j]];
      temp.lerpVectors(a,b,.79);temp.z+=.022*sin(j*pi/8);
      a.lerp(temp,blink);b.lerp(temp,blink);
    }
    animated.forEach((v,i)=>pos.setXYZ(i,v.x,v.y,v.z));
    pos.needsUpdate=true;skin.computeVertexNormals();updateRim();
    for(const update of corneas)update(blink,gaze.x,gaze.y);
    mouth(0,0,0);
    print(scene,camera,now);
    if(!renderer.getContext().isContextLost())holder.classList.add('live');
  }
  render(performance.now());
}
