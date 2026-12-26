// Orthographic miniature prints. Sample the solids into a low-resolution depth
// buffer, then render one engraved dot per sample, whatever the canvas DPR.
const tau=2*Math.PI, {sin,cos,abs,max,min,sqrt,hypot}=Math;
const cut=x=>min(1,max(0,x));
const unit=([x,y,z])=>{const m=hypot(x,y,z)||1;return [x/m,y/m,z/m]};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const sub=([x,y,z],[a,b,c])=>[x-a,y-b,z-c];
const identity=v=>v;
function spin(yaw,pitch,roll){
 const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
 return (v,i,out)=>{
   const x=v[i],y=v[i+1],z=v[i+2];
   const t=x*a+z*b,u=z*a-x*b,h=y*c-u*d;
   out[0]=t*e-h*f;out[1]=t*f+h*e;out[2]=y*d+u*c;
 }
}
function solid(){
 const vertices=[],indices=[],points=[],tones=[];
 function grid(nx,ny,sample,ink=.42,coat=.35,axes=identity,cull=null){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
    const [position,normal,density=ink]=sample(i/nx,j/ny,i,j);
    points.push([0.,0.,0.]);
    vertices.push([...axes(position),...axes(normal),density,coat]);
    if(i&&j&&(!cull||!cull((i-.5)/nx,(j-.5)/ny))){
      const d=vertices.length-1,c=d-1,b=c-nx,a=b-1;
      indices.push(a,b,d,a,d,c);
    }
  }
 }
 function tube(path,r,n=112,m=20,ink=.5,coat=.8){
  grid(n,m,(u,v)=>{
    const center=path(u),t=unit(sub(path(u+.0001),path(u-.0001)));
    const a=unit(cross(t,[0,0,1])), b=cross(t,a);
    const normal=a.map((x,i)=>x*cos(v*tau)+b[i]*sin(v*tau));
    return [center.map((x,i)=>x+r*normal[i]),normal]
  },ink,coat);
 }
 function lathe(cx,cy,profile,ink=.45,coat=.3,axes=identity,count=40){
  // A radial cross-section, in order from the rear toward the front.
  for(let q=1;q<profile.length;q++){
   const [r0,z0]=profile[q-1],[r1,z1,density=ink]=profile[q];
   const [nx,,nz]=unit([z1-z0,0,r0-r1]);
   grid(count,1,(u,v)=>{
    const x=cos(u*tau),y=sin(u*tau),r=v?r1:r0;
    return [[cx+x*r,cy+y*r,v?z1:z0],[x*nx,y*nx,nz]];
   },density,coat,axes);
  }
 }
 function box(x,y,z,w,h,d,r,ink=.3,coat=.18,axes=identity){
  const hw=w/2-r,hh=h/2-r,k=min(r,d/2,.028);
  // Rounded rectangular cross-section.
  const contour=(t,i)=>{
   const corner=Math.floor(i/5)%4,a=(corner+i%5/4)*Math.PI/2;
   const a0=corner===0||corner===3?hw:-hw,b0=corner<2?hh:-hh;
   return [a0+cos(a)*t,b0+sin(a)*t,cos(a),sin(a)];
  }
  function strip(z0,z1,r0,r1,s,c){
   grid(20,1,(_,v,i)=>{
    const [a,b,n,m]=contour(v?r1:r0,i);
    return [[x+a,y+b,z+(v?z1:z0)],[n*s,m*s,c]];
   },ink,coat,axes);
  }
  const end=d/2;
  strip(-end+k,end-k,r,r,1,0);
  for(const sign of [1,-1]){
   strip((end-k)*sign,end*sign,r,r-k,.7,sign*.7);
   grid(20,1,(_,v,i)=>{
    const [a,b]=contour(r-k,i);
    return [[x+a*v,y+b*v,z+end*sign],[0,0,sign]];
   },ink,coat,axes);
  }
 }
 return {vertices,indices,points,tones,grid,tube,lathe,box};
}

function knot(mesh){
 const path=u=>{
   const t=u*tau+Math.PI/6,r=.89+.39*cos(3*t);
   return [r*cos(2*t),r*sin(2*t),.43*sin(3*t)];
 };
 mesh.tube(path,.293,170,28,.46,1.12);
}
function camera({box,lathe,tube}){
 // Compact SLR in satin aluminium and textured leather.
 const top=([x,y,z])=>[x,z,-y];
 box(0,0,0,2,.98,.49,.105,.45);
 box(0,-.018,.009,2.045,.765,.518,.085,.74);
 box(0,.447,.005,2.044,.192,.54,.061,.27,.61);
 box(0,-.454,.005,2.04,.11,.534,.041,.29,.58);
 box(-.837,-.003,.253,.286,.71,.231,.093,.64);
 box(.025,.536,-.014,.738,.207,.537,.061,.31,.72);
 box(.025,.657,-.02,.55,.133,.403,.045,.36);
 box(.025,.726,-.023,.347,.02,.251,.009,.28);
 box(.025,.555,.262,.339,.096,.04,.019,.62);
 for(const x of [-.75,.745]){
  lathe(x,0,[[.179,.533],[.179,.635,.56],[.157,.668,.25],[0,.668,.21]],.36,.51,top);
  lathe(x,0,[[.107,.668],[.107,.71],[0,.71,.42]],.32,.45,top);
  for(let i=0;i<22;i++)box(x+.177*cos(tau*i/22),.591,.177*sin(tau*i/22),.017,.093,.018,.005,.77);
 }
 box(.724,.423,.286,.296,.092,.04,.012,.43);
 box(.85,.194,.272,.101,.083,.036,.018,.25);
 box(-.471,.435,.291,.1,.106,.04,.014,.68);
 lathe(.035,.006,[[.532,.233],[.532,.323],[.506,.359,.24],[.469,.38,.38],[.466,.534,.78],[.469,.6,.36],[.491,.615],[.491,.741,.63],[.464,.778,.32],[.39,.778,.6],[.381,.746,.35],[.347,.746,.86],[.324,.71,.26],[.289,.71,.81]],.48,.36,identity,64);
 for(let i=0;i<61;i++){
   const a=i*tau/61;
   const orient=([x,y,z])=>[x*cos(a)-y*sin(a),x*sin(a)+y*cos(a),z];
   box(.491+.035*cos(a)+.006*sin(a),-.035*sin(a)+.006*cos(a),.681,.019,.012,.106,.004,.83,.1,orient);
 }
 // Iris blades and curved front element.
 lathe(.035,.006,[[.305,.682],[.287,.708,.95],[.26,.709,.52],[.2,.733,.68],[.141,.744,.79],[.085,.751,.98],[0,.755,.91]],.59,.58,identity,54);
 lathe(-.08,.135,[[.047,.758],[0,.758,.04]],.06,.01,identity,16);
 lathe(.01,.206,[[.021,.758],[0,.759,.02]],.1,.01,identity,10);
 for(const x of [.69,-.61])lathe(x,.09,[[.063,.258],[.063,.31],[0,.31,.26]],.38,.43,identity,15);
 for(const x of [-1,1])tube(t=>[x*(1+.08*cos(t*tau)),.259+.099*sin(t*tau),0],.02,15,6,.4,.34);
}
function film({lathe,tube,grid}){
 const count=5, cx=-.165, cy=.04;
 const disk=(v,r=1)=>[cx+r*cos(v),cy+r*sin(v)];
 const hole=(x,y)=>{
   const a=Math.atan2(y,x),q=Math.round(a/tau*count)*tau/count;
   return (x-.569*cos(q))**2+(y-.569*sin(q))**2<.255**2;
 };
 // Two spool flanges with punched holes. The middle winding lies just behind them.
 for(const sign of [-1,1]){
  const z=.173*sign;
  grid(144,37,(u,v)=>{
    const r=.182+.775*v;
    return [[...disk(u*tau,r),z],[0,0,sign]];
  },.31,.38,identity,(u,v)=>{
    const r=.182+.775*v;
    return hole(r*cos(u*tau),r*sin(u*tau));
  });
  for(let i=0;i<count;i++){
    const [x,y]=disk(i*tau/count,.569);
    lathe(x,y,[[.254,z-.035],[.254,z+.001]],.62,.21,identity,40);
    tube(t=>[x+.257*cos(tau*t),y+.257*sin(tau*t),z],.013,40,6,.43,.32);
  }
  tube(t=>[...disk(t*tau,.953),z],.031,72,8,.36,.65);
  tube(t=>[...disk(t*tau,.881),z],.009,72,5,.46,.17);
  lathe(cx,cy,[[.206,z-.012],[.207,z+.027],[.181,z+.039,.48],[.125,z+.04,.28],[.098,z+.077],[.064,z+.077,.46],[.052,z+.048,.94],[0,z+.05,.87]],.55,.59);
 }
 lathe(cx,cy,[[0,-.11],[.876,-.115],[.876,.108,.72],[0,.108,.82]],.65,.16,identity,66);
 for(let i=0;i<6;i++)tube(t=>[...disk(tau*t,.31+i*.099),.115],.005,48,5,.48,.25);
 const curve=t=>[cx+.26+t*1.68,cy-.955+.09*t+.082*sin(t*tau+.22),.06+.45*sin(t*4.8-.6)];
 grid(180,16,(u,v)=>{
  const [x,y,z]=curve(u), tangent=unit(sub(curve(u+.001),curve(u-.001)));
  const ribbon=unit([.08,.78+.4*sin(u*4),.54+.78*cos(u*6)]);
  let n=unit(cross(tangent,ribbon));
  if(n[2]<0)n=n.map(a=>-a);
  return [[x+.43*(v-.5)*ribbon[0],y+.43*(v-.5)*ribbon[1],z+.43*(v-.5)*ribbon[2]],n,v<.29||v>.71||u*6%1<.091 ? .84 : .3];
 },.45,.2,identity,(u,v)=>(v<.23||v>.77)&&(v>.056&&v<.945)&&u*16%1>.21&&u*16%1<.79);
}

const models=new Map();
const buffers=new WeakMap();
function project(mesh,kind,phase,w,h){
 const {vertices,points,tones}=mesh;
 const rot=kind==='knot'?spin(.38+.48*sin(phase),-.27+.24*cos(phase),phase+.18)
   :kind==='camera'?spin(-.66+.61*sin(phase),.29+.09*sin(phase*2),-.06*cos(phase))
   :spin(-.53+.33*sin(phase),.18+.11*sin(phase),.06+.09*sin(phase*2));
 const normal=[0.,0.,0.];
 let left=Infinity,right=-Infinity,top=-Infinity,bottom=Infinity;
 for(let i=0;i<vertices.length;i++){
   const v=vertices[i];
   const p=points[i];rot(v,0,p);rot(v,3,normal);
   const a=normal[0],b=normal[1],c=normal[2];
   left=min(left,p[0]);right=max(right,p[0]);top=max(top,p[1]);bottom=min(bottom,p[1]);
   const light=cut((.78*b-.44*a+.45*c+.31)/1.31);
   // Studio key, softbox reflection and rim.
   const rim=1-abs(c),edge=rim*rim*rim;
   const x=2*a*c, y=2*b*c;
   const sheen=1.2*cut((.28-abs(y-.49+.23*x))*6)*cut((.65-abs(x+.16))*3)+.77*cut((.24-abs(x-.75))*5)+.37*cut((.23-abs(y+.73))*5);
   tones[i]=cut(v[6]*(1.33-.78*light)-v[7]*(sheen*.72+edge*.23)+.085*edge);
 }
 const s=min(w*.87/(right-left),h*.925/(top-bottom));
 for(const p of points){p[0]=(p[0]-(right+left)*.5)*s+w*.5;p[1]=(-(p[1]-(top+bottom)*.5))*s+h*.5;p[2]*=s;}
}
function raster(mesh,buf){
 const {indices,points,tones}=mesh,{depth,ink,w,h}=buf;
 depth.fill(-1000);
 for(let t=0;t<indices.length;t+=3){
   const i=indices[t],j=indices[t+1],k=indices[t+2];
   const A=points[i], B=points[j], C=points[k];
   const ax=A[0],ay=A[1],bx=B[0]-ax,by=B[1]-ay,cx=C[0]-ax,cy=C[1]-ay;
   const det=bx*cy-by*cx;
   if(abs(det)<.000001)continue;
   const x0=Math.ceil(ax+min(0,bx,cx)),x1=Math.floor(ax+max(0,bx,cx));
   const y0=Math.ceil(ay+min(0,by,cy)),y1=Math.floor(ay+max(0,by,cy));
   for(let y=y0;y<=y1;y++){
    for(let x=x0;x<=x1;x++){
     const u=((x-ax)*cy-(y-ay)*cx)/det,v=((y-ay)*bx-(x-ax)*by)/det;
     if(u<0||v<0||u+v>1)continue;
     const z=A[2]*(1-u-v)+B[2]*u+C[2]*v,p=y*w+x;
     if(z<=depth[p])continue;
     depth[p]=z;
     ink[p]=tones[i]*(1-u-v)+tones[j]*u+tones[k]*v;
    }
   }
 }
}

// Cache the 256 ink coverages as microtype to avoid re-rasterizing each dot.
const dots=new Uint8ClampedArray(256*25);
for(let i=0;i<256;i++){
 const t=i/255, radius=.41+2.72*t,base=.066+t*t*.13;
 for(let k=0;k<25;k++){
  const d=sqrt((k%5-2)**2+(Math.floor(k/5)-2)**2*.92);
  dots[i*25+k]=(base+cut(radius-d+.49)*.81)*255;
 }
}
function print(ctx,buf){
 const {w,h,depth,ink,image}=buf;
 const data=image.data;
 data.fill(0);
 const size=5;
 const stride=w*size;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){
   const i=y*w+x,z=depth[i];
   if(z<-999)continue;
   const border=max(z-depth[i-1],z-depth[i+1],z-depth[i-w],z-depth[i+w]);
   const density=cut(ink[i]+.17*cut((border-1.9)*.36));
   let dot=Math.round(255*density)*25;
   let p=(y*size*stride+x*size)*4;
   for(let b=0;b<size;b++){
    for(let a=0;a<size;a++){
      data[p]=32;data[p+1]=48;data[p+2]=155;data[p+3]=dots[dot++];p+=4;
    }
    p+=(stride-size)*4;
   }
 }
 ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);
 if(stride===ctx.canvas.width&&h*size===ctx.canvas.height)ctx.putImageData(image,0,0);
 else{
  const scratch=buf.tmp.getContext('2d');
  scratch.putImageData(image,0,0);ctx.drawImage(buf.tmp,0,0,ctx.canvas.width,ctx.canvas.height);
 }
}

export function drawObject(canvas,kind,phase=0){
 let mesh=models.get(kind);
 if(!mesh){
   mesh=solid();
   ({knot,camera,film})[kind](mesh);
   models.set(kind,mesh);
 }
 const ctx=canvas.getContext('2d');
 const w=132,h=Math.round(w*canvas.height/canvas.width);
 let buf=buffers.get(canvas);
 if(!buf||buf.h!==h){
   const tmp=document.createElement('canvas');
   tmp.width=w*5;tmp.height=h*5;
   buf={w,h,tmp,ink:new Float32Array(w*h),depth:new Float32Array(w*h),image:ctx.createImageData(w*5,h*5)};
   buffers.set(canvas,buf);
 }
 project(mesh,kind,phase,w,h);
 raster(mesh,buf);
 print(ctx,buf);
}
