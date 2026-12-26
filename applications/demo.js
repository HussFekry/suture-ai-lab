// Suture joints in action: the 3D scene. Lengths in metres; +X is forward, +Y is up, +Z is the person's right.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
const $=id=>document.getElementById(id), V=(x,y,z)=>new THREE.Vector3(x,y,z), RAD=Math.PI/180;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const stage=$('stage');

// ---------- scene
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});
R.setPixelRatio(Math.min(devicePixelRatio||1,2)); R.shadowMap.enabled=true; R.shadowMap.type=THREE.PCFSoftShadowMap;
R.toneMapping=THREE.ACESFilmicToneMapping; R.toneMappingExposure=1.05;
stage.prepend(R.domElement);
const S=new THREE.Scene(); S.fog=new THREE.Fog(0x1d2630,5,13);
const pm=new THREE.PMREMGenerator(R); S.environment=pm.fromScene(new RoomEnvironment(),.03).texture; S.environmentIntensity=.75;
const cam=new THREE.PerspectiveCamera(32,1,.02,60);
const orb=new OrbitControls(cam,R.domElement); orb.enableDamping=true; orb.enablePan=false; orb.minDistance=.22; orb.maxDistance=7; orb.maxPolarAngle=Math.PI*.54;
const sun=new THREE.DirectionalLight(0xfff1dd,2.6); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-1.5,right:1.5,top:2.1,bottom:-1,near:.5,far:9}); sun.shadow.bias=-.0004; sun.shadow.normalBias=.012; S.add(sun,sun.target);
const rimL=new THREE.DirectionalLight(0x8fb8ff,1.5); S.add(rimL,rimL.target);

// ---------- materials
function weave(){ const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),t=n/4;
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const w=((i-j+4)%4)<2,x=i*t,y=j*t,l=w?g.createLinearGradient(x,0,x+t,0):g.createLinearGradient(0,y,0,y+t),a=w?74:34;
    l.addColorStop(0,`rgb(${a*.35|0},${a*.38|0},${a*.42|0})`);l.addColorStop(.5,`rgb(${a},${a*1.05|0},${a*1.12|0})`);l.addColorStop(1,`rgb(${a*.35|0},${a*.38|0},${a*.42|0})`);g.fillStyle=l;g.fillRect(x,y,t,t);}
  const x=new THREE.CanvasTexture(c);x.wrapS=x.wrapT=THREE.RepeatWrapping;x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x}
const std=(color,roughness,metalness=0,o={})=>new THREE.MeshStandardMaterial({color,roughness,metalness,...o});
const carbon=new THREE.MeshPhysicalMaterial({map:weave(),roughness:.42,metalness:.35,clearcoat:1,clearcoatRoughness:.12});
const M={carbon,ti:std(0xc4beb2,.3,1),steel:std(0xc9ccd0,.22,1),rubber:std(0x15171a,.8),liner:std(0x5f656d,.7),
  gold:std(0xffb03a,.35,.2,{emissive:0xff9a1f,emissiveIntensity:1.25}),dull:std(0xc9d2dc,.5),
  skin:std(0xd3d0ca,.62),joint:std(0x9ea6af,.5),cloth:std(0x24405f,.85),shoe:std(0x2c333c,.7),stone:std(0x8d8478,.9),limb:std(0xc2b8ad,.65)};
const mesh=(g,m,p)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;if(p)p.add(o);return o};

// ---------- stairs and floor. Tread k spans x = k*RUN to (k+1)*RUN at height -k*RISE; the floor is tread 6.
const RUN=.29,RISE=.17,FLOOR=-6*RISE,railY=x=>-RISE*(x/RUN-.5)+.93,RZ=-.40;
{ const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#3a434d';g.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${i%2?255:0},${i%2?255:0},${i%2?255:0},.035)`;g.fillRect(i*97%256,i*53%251,2,2)} g.strokeStyle='#2a323b';g.lineWidth=5;g.strokeRect(0,0,256,256);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(64,40);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const o=mesh(new THREE.PlaneGeometry(38.4,24),std(0xffffff,.92,0,{map:t,envMapIntensity:.22}),S);o.rotation.x=-Math.PI/2;o.position.y=FLOOR;o.castShadow=false;
  const con=std(0x77828e,.88,0,{envMapIntensity:.35}),nose=std(0xd9c9a4,.7),metal=std(0xb9c0c8,.28,1);
  for(let k=-6;k<6;k++){const w=k<0?RUN*1:RUN,y=k<=0?0:-k*RISE,b=mesh(new THREE.BoxGeometry(w,y-FLOOR+.3,1.15),con,S);b.position.set((k+.5)*RUN,(y+FLOOR-.3)/2,0);if(k>=0){const n=mesh(new THREE.BoxGeometry(.028,.006,1.15),nose,S);n.position.set((k+1)*RUN-.016,y+.002,0)}}
  const rail=(a,b)=>{const g=new THREE.TubeGeometry(new THREE.LineCurve3(a,b),1,.019,14);mesh(g,metal,S)};const A=V(.12,railY(.12),RZ),B=V(6.25*RUN,railY(6.25*RUN),RZ);rail(V(-1.7,railY(.12),RZ),A);rail(A,B);
  const post=(x,y0)=>{const y1=railY(Math.max(.12,x)),p=mesh(new THREE.CylinderGeometry(.012,.012,y1-y0,12),metal,S);p.position.set(x,(y0+y1)/2,RZ)};[-1.5,-.7,.12].forEach(x=>post(x,0));[2,4].forEach(k=>post((k+.5)*RUN,-k*RISE));post(6.25*RUN,FLOOR);rail(B,V(6.25*RUN+.001,railY(6.25*RUN)-.001,RZ)); }

// ---------- the leg. Model file: millimetres, toe toward -y, z up. Leg frame: origin on the ground under the ankle.
const LEAN=9*RAD, AX={x:Math.sin(LEAN),y:Math.cos(LEAN)};         // socket axis in the leg frame
const KNEE={x:.165*0+(.110+.285)*AX.x,y:.165+(.110+.285)*AX.y};   // knee centre, 285 mm above the socket base
const TOE={x:.174,y:.014};
const leg=new THREE.Group(),upper=new THREE.Group(),lower=new THREE.Group(); leg.add(upper,lower);
const inner=new THREE.Group();upper.add(inner);
const sutOnly=[],cutOnly=[],glows=[];
const skinR=(z,a)=>{const f=Math.max(0,1-z/60);return(49+.088*z-22*f*f)*(1+.03*z/290*Math.cos(2*a))+2.5*z/290*Math.sin(3*a)}; // same formula as the CAD part, mm
const sock=(r,a,z)=>{const x=r*Math.cos(a),y=r*Math.sin(a); // socket mm -> leg frame m
  const my=y*Math.cos(LEAN)-(110+z)*Math.sin(LEAN), mz=165+y*Math.sin(LEAN)+(110+z)*Math.cos(LEAN); return V(-my/1000,mz/1000,-x/1000)};
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
function part(d,crease){ const q=new Uint16Array(bytes(d.p)),I=new Uint16Array(bytes(d.i)),p=new Float32Array(q.length);
  for(let k=0;k<q.length;k+=3){const x=d.o[0]+q[k]*d.s,y=d.o[1]+q[k+1]*d.s,z=d.o[2]+q[k+2]*d.s;p[k]=-y/1000;p[k+1]=z/1000;p[k+2]=-x/1000}
  let g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setIndex(new THREE.BufferAttribute(I,1));return toCreasedNormals(g,crease*RAD)}
function wrapUV(g,kind){ const P=g.attributes.position,uv=new Float32Array(P.count*2),T=.0155;
  for(let k=0;k<P.count;k+=3){let a0;for(let j=0;j<3;j++){const x=P.getX(k+j),y=P.getY(k+j),z=P.getZ(k+j);
    if(kind==='blade'){uv[(k+j)*2]=z/T;uv[(k+j)*2+1]=(x*.75+y)/T;continue}
    const h=(x*AX.x+(y-.165)*AX.y),cx=x-h*AX.x;let a=Math.atan2(z,cx*AX.y-0);if(j&&a-a0>Math.PI)a-=2*Math.PI;if(j&&a0-a>Math.PI)a+=2*Math.PI;if(!j)a0=a;
    uv[(k+j)*2]=a*.0624/T;uv[(k+j)*2+1]=h/T}}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
function surf(f,nu,nv,flip){const p=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)p.push(...f(i/nu,j/nv).toArray());
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(I);return toCreasedNormals(g,40*RAD)}
const rimZ=a=>{let z=290;for(let i=0;i<12;i++){const r=skinR(z,a),u=r*Math.cos(a)/110,v=r*Math.sin(a)/110;z=258+74*(u*u-v*v)+10*v}return z};
function shell(z0,z1){ // plain socket half between two heights: outside, edge, inside, edge
  const A=u=>u*2*Math.PI, at=(u,w,ins)=>{const a=A(u),lo=z0(a),hi=z1(a);return sock(skinR(mix(lo,hi,w),a)-ins,a,mix(lo,hi,w))};
  const gs=[surf((u,v)=>at(u,v,0),96,40),surf((u,v)=>at(u,v,5),96,40,true),surf((u,v)=>at(u,0,5*v),96,1,true),surf((u,v)=>at(u,1,5*v),96,1)];
  return gs.map(g=>wrapUV(g,'socket'))}
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,240,205,1)');r.addColorStop(.3,'rgba(255,140,40,.75)');r.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const glowM=new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0});
function buildLeg(D){
  const add=(n,m,g,c=30)=>D[n]&&mesh(part(D[n],c),m,g);
  for(const[n,g]of[['socket_upper',upper],['socket_lower',lower]]){const o=mesh(wrapUV(part(D[n],32),'socket'),M.carbon,g);sutOnly.push(o)}
  sutOnly.push(add('suture_cord',M.gold,lower,60));
  mesh(wrapUV(part(D.blade,32),'blade'),M.carbon,lower); add('sole',M.rubber,lower); add('liner',M.liner,inner,50);
  for(const n of['foot_adapter','socket_adapter','tube','clamp_plate'])add(n,M.ti,lower);
  for(const n of['ankle_screws','middle_bolt','lower_set_screws','upper_set_screws','socket_screws'])add(n,M.steel,lower);
  // One-piece socket: the same outer shape in one shell. It is stored as two pieces that meet on a jagged line low down, where it will crack.
  const zc=a=>47+7*Math.sin(2*a+.6)+3.2*Math.sin(5*a+1)+1.7*Math.sin(11*a)+1.1*Math.sin(23*a+2);
  for(const g of shell(()=>0,zc))cutOnly.push(mesh(g,M.carbon,lower));for(const g of shell(zc,rimZ))cutOnly.push(mesh(g,M.carbon,upper));
  // residual limb inside the liner
  mesh(surf((u,v)=>{const z=mix(26,300,v);return sock(Math.max(0,skinR(z,u*2*Math.PI)-9.2)*Math.min(1,Math.sqrt(v*9+.0001))*(1-.42*ease((z-205)/95)),u*2*Math.PI,z)},48,30),M.limb,inner).name='limb';
  for(let k=0;k<20;k++){const a=k*Math.PI/10,s=new THREE.Sprite(glowM);s.position.copy(sock(skinR(112,a)+2.4,a,112));s.scale.setScalar(.022);s.userData.a=a;s.material=glowM.clone();glows.push(s);lower.add(s);sutOnly.push(s)}
}

// ---------- the mannequin
const body=new THREE.Group();
function turned(pts,sx=1,sz=1){if(pts[0][1]>pts[pts.length-1][1])pts=[...pts].reverse(); // bottom to top, so faces point outward
  const c=new THREE.CatmullRomCurve3(pts.map(p=>V(p[0],p[1],0)),false,'centripetal').getPoints(40).map(p=>new THREE.Vector2(Math.max(0,p.x),p.y));const g=new THREE.LatheGeometry(c,40);g.scale(sx,1,sz);g.computeVertexNormals();return g}
const ball=(r,m,p,x=0,y=0,z=0,sx=1,sy=1,sz=1)=>{const o=mesh(new THREE.SphereGeometry(r,32,24),m,p);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o};
const L1=.445,HIPZ=.095,SH=.455,ANK=.085; // thigh, half hip width, shank, ankle height of the sound foot
const mk=(p)=>{const g=new THREE.Group();p.add(g);return g};
const hips=mk(body),trunk=mk(hips);
mesh(turned([[0,-.085],[.10,-.075],[.150,-.02],[.152,.05],[.135,.12],[0,.125]],.78,1.08),M.cloth,hips);
mesh(turned([[0,.09],[.118,.10],[.122,.18],[.140,.28],[.165,.39],[.160,.46],[.105,.515],[.055,.535],[0,.54]],.70,1.12),M.skin,trunk);
mesh(turned([[0,.50],[.054,.51],[.050,.57],[.050,.62],[0,.63]]),M.joint,trunk);
const head=mk(trunk);head.position.y=.60; {const g=new THREE.SphereGeometry(.1,48,36),P=g.attributes.position;for(let i=0;i<P.count;i++){const y=P.getY(i)/.1,n=y<0?1+.24*y:1;P.setXYZ(i,P.getX(i)*n*1.02+(y<0?-.028*y:0),y*.128,P.getZ(i)*n*.80)}g.computeVertexNormals();mesh(g,M.skin,head).position.set(.008,.115,0)}
const thigh=side=>{const g=mk(hips);g.position.z=side*HIPZ;ball(.082,M.cloth,g,0,0,0);
  mesh(turned([[0,.02],[.086,0],[.092,-.06],[.092,-.12],[.091,-.17],[.090,-.186],[.086,-.190],[0,-.191]]),M.cloth,g);mesh(turned([[0,-.10],[.070,-.12],[.069,-.24],[.056,-.36],[.050,-L1+.02],[0,-L1]]),M.skin,g);ball(.051,M.joint,g,0,-L1,0);return g};
const thR=thigh(1),thL=thigh(-1);
const shL=mk(thL);shL.position.y=-L1;mesh(turned([[0,0],[.046,-.02],[.053,-.09],[.056,-.15],[.044,-.27],[.031,-.39],[.034,-SH],[0,-SH-.005]]),M.skin,shL);
const ftL=mk(shL);ftL.position.y=-SH;ball(.038,M.joint,ftL);
{ const s=new THREE.Shape();s.moveTo(-.075,-ANK);s.lineTo(.13,-ANK);s.quadraticCurveTo(.205,-ANK,.205,-ANK+.022);s.quadraticCurveTo(.20,-.035,.11,-.022);s.quadraticCurveTo(.05,-.005,.045,.012);s.lineTo(-.048,.018);s.quadraticCurveTo(-.085,-.03,-.075,-ANK);
  const g=new THREE.ExtrudeGeometry(s,{depth:.056,bevelEnabled:true,bevelSize:.012,bevelThickness:.014,bevelSegments:5,curveSegments:18});g.translate(0,.012,-.028);mesh(toCreasedNormals(g,50*RAD),M.shoe,ftL)}
const arm=side=>{const a=mk(trunk);a.position.set(0,.455,side*.200);ball(.056,M.joint,a);mesh(turned([[0,.02],[.045,0],[.046,-.09],[.037,-.27],[0,-.285]]),M.skin,a);
  const f=mk(a);f.position.y=-.285;ball(.036,M.joint,f);mesh(turned([[0,0],[.035,-.02],[.037,-.08],[.024,-.24],[0,-.25]]),M.skin,f);ball(.036,M.skin,f,.006,-.295,0,.72,1.5,.5);return[a,f]};
const armR=arm(1),armL=arm(-1);
// a big, heavy backpack
const pack=new THREE.Group();trunk.add(pack);pack.position.set(-.20,.31,0);
{ const b=(w,h,d,r0,m,x,y,z)=>{const s=new THREE.Shape(),a=d/2-r0,c=h/2-r0;s.moveTo(-a,-h/2);s.lineTo(a,-h/2);s.quadraticCurveTo(d/2,-h/2,d/2,-c);s.lineTo(d/2,c);s.quadraticCurveTo(d/2,h/2,a,h/2);s.lineTo(-a,h/2);s.quadraticCurveTo(-d/2,h/2,-d/2,c);s.lineTo(-d/2,-c);s.quadraticCurveTo(-d/2,-h/2,-a,-h/2);
    const g=new THREE.ExtrudeGeometry(s,{depth:w-.05,bevelEnabled:true,bevelSize:.02,bevelThickness:.025,bevelSegments:5,curveSegments:10});g.rotateY(Math.PI/2);g.translate(-w/2+.025,0,0);const o=mesh(toCreasedNormals(g,50*RAD),m,pack);o.position.set(x,y,z)};
  const cl=std(0x9a4f2c,.85),dk=std(0x3b2a22,.85);b(.25,.56,.38,.08,cl,-.04,.01,0);b(.09,.26,.28,.05,dk,-.20,-.10,0);{const o=mesh(new THREE.CapsuleGeometry(.062,.30,8,20),std(0x5d6b4a,.9),pack);o.rotation.x=Math.PI/2;o.position.set(-.05,.355,0)}
  for(const z of[-.105,.105]){const c=new THREE.CatmullRomCurve3([V(.06,.19,z),V(.17,.235,z),V(.285,.17,z*1.05),V(.31,.03,z*1.15),V(.22,-.14,z*1.35),V(.06,-.17,z*1.1)]);const g=new THREE.TubeGeometry(c,30,.013,8);g.scale(1,1,1);mesh(g,dk,pack)} }
S.add(body,leg);
// ---------- movement on the stairs. Everything here is staged by hand; it is not a simulation.
const rot=(p,a)=>({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)}),add=(a,b)=>({x:a.x+b.x,y:a.y+b.y}),sub=(a,b)=>({x:a.x-b.x,y:a.y-b.y}),mixP=(a,b,k)=>({x:mix(a.x,b.x,k),y:mix(a.y,b.y,k)});
const tr=k=>-k*RISE, STEP=.64, C1=.34, IMP=C1+3*STEP+.17;           // contact times: C1, +STEP, +2 STEP; the missed step would be C1+3 STEP
const ENDS={hard:IMP+2.7,over:IMP+3.0};
const PIV=sock(62,-Math.PI/2,112),PIVC=sock(56,-Math.PI/2,48),pv={x:PIV.x,y:PIV.y},pc={x:PIVC.x,y:PIVC.y}; // the joint opens at the back, about its front edge
// Force and opening. Suture: the shape of our Abaqus curve N4_00142 (0 to 8.96 mm). One-piece: assumed to follow it to the same peak, then break.
const F=[0,6.29888,12.5282,18.1321,23.1549,27.6433,31.6071,35.0915,38.1273,40.7454,42.9728,44.8358,46.3596,47.5648,48.4755,49.1096,49.4866,49.5278,49.5278,49.2236,48.7163,48.0182,47.1351,46.0784,44.8437,43.443,41.8636,40.1049,38.1606,35.996,33.6078,30.925,27.8404,24.2969,19.9248,14.1811,4.29594,11.9988,2.99145,.705,.139,.031,.007,.002,0,0,0,0,0,0,0];
const DU=8.96/50,UP=17*DU,UE=6.8,fAt=u=>{const k=clamp(u/DU,0,49.99),i=Math.floor(k);return mix(F[i],F[i+1],k-i)};
const UH=(()=>{let e=0,u=0;while(e<150){e+=fAt(u)*.01;u+=.01}return u})();   // where the suture stops if the landing brings 150 N mm: more than up to the peak (105), less than the whole curve (236)
const opening=(u,cut,over)=>u<=0?0:cut?UP*ease(u/.05)+(u>.05?(u-.05)*60:0):over?mix(0,UP,ease(u/.10))+(UE-UP)*ease((u-.06)/.46):UH*(1-Math.pow(1-clamp(u/.32),2.4));
const DET=(cut,over)=>cut?.10:over?.50:1e9;                             // when the two halves come apart
const ang=(U,cut)=>(cut?1.6*Math.min(1,U/UP)+(U>UP?(U-UP)*3.2:0):9.5*U/UE)*RAD;

function ikP(h,c,loc,knee){ // thigh and foot angles: hip h, contact point c on the ground, contact and knee in the leg frame
  const d=sub(loc,knee),L2=Math.hypot(d.x,d.y),v=sub(c,h),D=Math.min(Math.hypot(v.x,v.y),L1+L2-.002),g=Math.atan2(v.y,v.x),A=Math.acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1)),ta=g+A,k={x:L1*Math.cos(ta),y:L1*Math.sin(ta)};
  return{th:ta+Math.PI/2,ph:Math.atan2(v.y-k.y,v.x-k.x)-Math.atan2(d.y,d.x)}}
function ikL(h,a){const v=sub(a,h),D=Math.min(Math.hypot(v.x,v.y),L1+SH-.002),g=Math.atan2(v.y,v.x),A=Math.acos(clamp((L1*L1+D*D-SH*SH)/(2*L1*D),-1,1)),ta=g+A;return{th:ta+Math.PI/2,sh:Math.atan2(v.y-L1*Math.sin(ta),v.x-L1*Math.cos(ta))+Math.PI/2}}
const keys=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],w=ease((t-a[0])/(b[0]-a[0]));return a.slice(1).map((x,j)=>mix(x,b[j+1],w))};
const lin=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[i],b=K[i+1],w=clamp((t-a[0])/(b[0]-a[0]));return a.slice(1).map((x,j)=>mix(x,b[j+1],w))};
const ankL=k=>({x:k*RUN+.095,y:tr(k)+ANK}),toeR=k=>({x:k*RUN+.215,y:tr(k)+TOE.y});
function swing(a,b,w,h){const s=ease(w),p=mixP(a,b,s);p.y=mix(a.y,b.y,ease((w-.25)/.75))+h*Math.sin(Math.PI*Math.min(1,w*1.15))*(w<.87?1:0);return p}
const HB=k=>[k*RUN-.055,tr(k)+.955]; // hip when the foot meets tread k
function walkHip(t){const c=(t-C1)/STEP;return c<3?[RUN*(1+c)-.055,-RISE*(1+c)+.955+.012*Math.cos(2*Math.PI*c)]:null}
const G5=toeR(5);G5.x=5*RUN+.212;
const hipK=(cut,over)=>{const d5=tr(5),K=[[IMP-.17,4*RUN-.055,tr(4)+.967],[IMP,1.375,d5+.905]];
  return K.concat(!cut&&!over?[[IMP+.30,1.445,d5+.77],[IMP+1.05,1.47,d5+.82],[IMP+1.9,1.50,d5+.955],[IMP+9,1.50,d5+.955]]:cut?[[IMP+.12,1.41,d5+.83],[IMP+9,1.41,d5+.83]]:[[IMP+.30,1.43,d5+.755],[IMP+.55,1.45,d5+.69],[IMP+9,1.45,d5+.69]])};
const FALL=.95,LIE={x:2.50,y:FLOOR+.125}; // the fall: seconds, and where the hips end
function pose(t,cut,over){
  const u=t-IMP,o={u,U:opening(u,cut,over)},K=hipK(cut,over),w=walkHip(t);let h;
  if(t<IMP-.17)h=w;else if(u<0){const f=(u+.17)/.17,a=K[0],b=K[1];h=[mix(a[1],b[1],f),mix(a[2],b[2],f*(.55+.45*f))]}else h=keys(K.slice(1),t);
  const falls=cut||over,det=DET(cut,over),td=IMP+det,s=falls?clamp((t-td)/FALL):0;o.s=s;
  if(s>0){const k=keys(K.slice(1),td);h=[mix(k[0],LIE.x,Math.pow(s,1.25)),mix(k[1],LIE.y,Math.pow(s,1.7))]}
  const H={x:h[0],y:h[1]};o.h=H;
  // sound leg: tread 1, tread 3, then it follows down
  let a,pit=0;const s1=(t-(C1+STEP))/STEP;
  if(s1<0)a=ankL(1);else if(s1<1){a=swing(ankL(1),ankL(3),s1,.10);pit=-.35*Math.sin(Math.PI*s1)}
  else{a=ankL(3);const up=ease((t-(IMP-.30))/.32);const go=falls?[td+.08,td+.88]:[IMP+.75,IMP+1.35],q=clamp((t-go[0])/(go[1]-go[0]));const heel={x:a.x+.05,y:a.y+.075};a=mixP(a,heel,up);pit=-.75*up;
    if(q>0){const g=falls?{x:5*RUN+.16,y:tr(5)+.15}:{x:4*RUN+.075,y:tr(4)+ANK};a=swing(heel,g,q,falls?.04:.10);pit=falls?mix(-.75,-2.35,ease(q)):-.75*(1-ease(q*1.3))}}
  if(s1<0&&t>C1+STEP*.55){const q=ease((t-C1-STEP*.55)/(STEP*.45));a=mixP(a,{x:a.x+.045,y:a.y+.06},q*.8);pit=-.45*q}
  const l=ikL(H,a);o.lth=l.th;o.lsh=l.sh;o.lpit=pit;
  // prosthetic leg: landing, tread 2, then the step it misses
  let c;const r1=t-C1<0?0:(t-C1)/STEP,r3=(t-(C1+2*STEP))/(STEP+.17);
  const start={x:.215,y:TOE.y};
  if(r1<1)c=swing(start,toeR(2),r1,.09);else if(r3<0){c=toeR(2)}else if(u<0){const f=clamp(r3),x=mix(toeR(2).x,G5.x,ease(f*1.12)),y0=toeR(2).y;c={x,y:f<.62?y0+.075*Math.sin(Math.PI*clamp(f/.62)*.8)-.12*ease(f/.62):0};if(f>=.62){const g=(f-.62)/.38,ya=y0+.075*Math.sin(Math.PI*.8)-.12;c.y=mix(ya,G5.y,g*g)}}else c=G5;
  o.d=ang(o.U,cut);const P=cut?pc:pv;o.P=P;
  const joined=u<det,UU=joined?u:det,dd=joined?o.d:ang(opening(det,cut,over),cut);
  const hh=joined?H:(()=>{const k=keys(K.slice(1),td);return{x:k[0],y:k[1]}})();
  const knee=dd>0?add(P,rot(sub(KNEE,P),-dd)):KNEE,s0=ikP(hh,c,TOE,knee);
  const lowAt=q=>sub(c,rot(TOE,q));
  if(joined){o.th=s0.th;o.low={...lowAt(s0.ph),a:s0.ph};const w0=add(o.low,rot(P,s0.ph));o.upA=s0.ph-dd;o.up=sub(w0,rot(P,o.upA))}
  else{ // the lower part tips over to the floor beside the steps; nothing carries the person any more
    const q=(t-td)/(cut?.85:.95);o.th=mix(s0.th,-80*RAD,ease(s*1.05));o.upA=mix(s0.ph-dd,-88*RAD,ease(s*1.05));
    const kn=add(H,rot({x:0,y:-L1},o.th));o.up=sub(kn,rot(KNEE,o.upA));
    const f=clamp(q),a1=mix(s0.ph,-97*RAD,1-Math.pow(1-f,1.9)),p0=lowAt(s0.ph),end={x:6*RUN+.06,y:FLOOR+.075};const g=mixP(p0,end,1-Math.pow(1-f,2.2));g.y=mix(p0.y,end.y,f*f);o.low={...g,a:a1};o.lz=.40*ease(f*1.3)}
  o.joined=joined;
  const j=u>0?ease(u/.22):0,calm=ease((u-.9)/.9);
  o.lean=mix(4+5*ease((u+.35)/.3)+24*j*(1-calm),84,ease(s*1.05))*RAD;o.hl=o.lean*ease(s*1.4)*.85;o.jolt=j*(1-calm);
  // the left hand goes for the rail. It gets there only if the leg still holds.
  o.reach=falls?ease((t-td+.05)/.30)*.72:ease((u-.22)/.42);o.floor=falls?ease((s-.42)/.42):0;
  const st0=ease((t-C1)/.2);o.sw=(u<-.2?1:1-ease((u+.2)/.2))*st0;o.cy=(t-C1)/STEP;return o}

function armTo(A,side,tgt,hint){ // point a two-part arm at a world position
  trunk.updateWorldMatrix(true,false);const p=trunk.worldToLocal(tgt.clone()).sub(A[0].position),l1=.285,l2=.285,D=Math.min(p.length(),l1+l2-.003);const n=p.clone().normalize(),x=(l1*l1+D*D-l2*l2)/(2*D),e=n.clone().multiplyScalar(x).add(hint.clone().addScaledVector(n,-hint.dot(n)).normalize().multiplyScalar(Math.sqrt(Math.max(0,l1*l1-x*x))));
  const dn=V(0,-1,0);A[0].quaternion.setFromUnitVectors(dn,e.clone().normalize());A[1].quaternion.setFromUnitVectors(dn,n.multiplyScalar(D).sub(e).normalize().applyQuaternion(A[0].quaternion.clone().invert()))}
const put=(g,p,a)=>{g.position.set(p.x,p.y,0);g.rotation.z=a};
const palm=V(0,-.285,0),RAILX=1.70;
function setPose(t,cut,over){
  const o=pose(t,cut,over);hips.position.set(o.h.x,o.h.y,0);hips.rotation.z=-o.hl;trunk.rotation.z=o.hl-o.lean;head.rotation.z=o.lean*(o.s>0?mix(.55,.42,o.s):.55)-.16*(1-o.s);
  thL.rotation.z=o.lth+o.hl;shL.rotation.z=o.lsh-o.lth;ftL.rotation.z=o.lpit-o.lsh;thR.rotation.z=o.th+o.hl;
  leg.position.set(0,0,HIPZ);leg.rotation.z=0;put(lower,o.low,o.low.a);lower.position.z=o.lz||0;put(upper,o.up,o.upA);
  {const a=o.joined&&o.d>0?o.d*.42:0,q=sub(KNEE,rot(KNEE,a)),l=o.joined?(o.d||0)*.05:0;inner.rotation.z=a;inner.position.set(q.x+l*AX.x,q.y+l*AX.y,0)}
  for(const[A,side]of[[armR,1],[armL,-1]]){const sw=-side*Math.sin(o.cy*Math.PI)*o.sw*-1,q=o.jolt; // swinging arms, then the hands go where they are needed
    A[0].rotation.set(side*(-.10-.5*q),0,(4+15*sw+46*q)*RAD);A[1].rotation.set(0,0,(20+30*q)*RAD);
    const rch=side<0?o.reach:0;if(rch>0||o.floor>0){A[1].updateWorldMatrix(true,false);const T=A[1].localToWorld(palm.clone());
      if(rch>0)T.lerp(V(RAILX,railY(RAILX)+.03,RZ),rch);if(o.floor>0)T.lerp(V(o.h.x+.76,FLOOR+.03,side*.31),o.floor);
      armTo(A,side,T,V(-1,-.35,side*.25).lerp(V(-.35,-.1,side),o.floor))}}
  const f=fAt(Math.min(o.U,UE))/49.5;glows.forEach(s=>{const back=.5+.5*Math.sin(s.userData.a);s.material.opacity=cut||!o.joined?0:f*(.12+.88*back)*(o.u>1.2&&!over?.35:1)});M.gold.emissiveIntensity=1.25+(cut?0:f*.2);return o}

// ---------- force curve on the stage
const NS='http://www.w3.org/2000/svg';
const G=(()=>{const X=u=>14+u/7.4*192,Y=f=>104-f/55*82,path=(a,b,cut)=>{let s='';for(let u=a;u<=b+1e-6;u+=.04)s+=(s?'L':'M')+X(u).toFixed(1)+' '+Y(cut&&u>UP?0:fAt(u)).toFixed(1);return s};
  $('force').innerHTML=`<svg viewBox="0 0 216 128" aria-hidden="true"><path d="M14 14V104H208" fill="none" stroke="#7c8a9a"/><path id="fa" fill="#ffb547" opacity=".32"/><path id="fg" fill="none" stroke="#7c8a9a" stroke-dasharray="3 4"/><path id="fl" fill="none" stroke="#ffb547" stroke-width="2.6"/><circle id="fd" r="5" fill="#fff"/><text x="18" y="13" fill="#c9d2dc" font-size="12">Force</text><text x="208" y="121" text-anchor="end" fill="#c9d2dc" font-size="12">Opening of the joint</text></svg><p id="fn"></p>`;
  $('force').querySelector('svg').insertAdjacentHTML('beforeend','<path id="wa" fill="#e6ebf0" opacity=".30"/><path id="wl" fill="none" stroke="#e6ebf0" stroke-width="2.6"/><circle id="wd" r="4.5" fill="#e6ebf0" stroke="#0b0f14"/>');
  let last='';const show=(ids,on)=>ids.forEach(i=>$(i).style.display=on?'':'none');
  return{set(U,cmp,cut){const S=cmp||!cut,C=cmp||cut,k=U.map(x=>x.toFixed(2)).join()+S+C;if(k===last)return;last=k;show(['fa','fl','fd'],S);show(['wa','wl','wd'],C);
    $('fg').setAttribute('d',S?path(0,UE):path(0,UP,1)+`L${X(UP)} 104`);
    if(S){const e=Math.min(U[1],UE),l=path(0,Math.max(.01,e));$('fl').setAttribute('d',l);$('fa').setAttribute('d',l+`L${X(e).toFixed(1)} 104L14 104Z`);$('fd').setAttribute('cx',X(e));$('fd').setAttribute('cy',Y(fAt(e)))}
    if(C){const e=Math.min(U[0],UP),l=path(0,Math.max(.01,e)),br=U[0]>UP+.02;$('wl').setAttribute('d',l+(br?`L${X(UP)} 104`:''));$('wa').setAttribute('d',l+`L${X(e).toFixed(1)} 104L14 104Z`);$('wd').setAttribute('cx',X(e));$('wd').setAttribute('cy',Y(br?0:fAt(e)))}
    $('fn').innerHTML=cmp?'<b style="color:#ffb547">Suture:</b> shape from our simulation<br><b>One-piece:</b> snaps at the peak (assumed)':S?'Fades as the teeth slide (shape from our simulation)':'Drops to zero at the peak (assumed)'}}})();

// ---------- state and controls
const st={mode:'walk',cmp:true,cut:false,over:false,view:'auto',play:!matchMedia('(prefers-reduced-motion:reduce)').matches,t:0,open:0,done:false};
const seamW=new THREE.Vector3(),seamL=sock(0,0,100),vc=cam.clone();let free=false,P=[];
const endT=()=>IMP+(st.over?2.6:2.9),press=(ids,on)=>ids.forEach(i=>$(i).setAttribute('aria-pressed',i===on));
// One view, or two views of the same moment: one-piece socket first, suture second. Side by side, or stacked on a phone.
const mkPane=()=>{const e=document.createElement('div');e.className='cap';e.innerHTML='<i></i><b></b><small></small>';const g=document.createElement('div');g.className='tag';g.textContent='80 kg bag';stage.append(e,g);return{e,g,off:V(0,0,1),want:V(0,0,0),said:''}};
const pool=[mkPane(),mkPane()],bar=document.createElement('div');bar.id='bar';stage.append(bar);
function layout(){const w=stage.clientWidth,h=stage.clientHeight,stack=w/h<.95,two=st.cmp;P=two?pool:[pool[0]];pool.forEach((p,i)=>{p.on=i<P.length;p.e.hidden=!p.on;p.g.hidden=true});
  P.forEach((p,i)=>{p.cut=two?i===0:st.cut;p.w=two&&!stack?w/2:w;p.h=two&&stack?h/2:h;p.x=two&&!stack?i*w/2:0;p.y=two&&stack?i*h/2:0;p.e.style.left=p.x+p.w/2+'px';p.e.style.maxWidth=p.w-16+'px';p.e.style.bottom=h-p.y-p.h+10+'px'});
  stage.classList.toggle('wide',two&&!stack);bar.hidden=!two;bar.className=stack?'h':'v'}
const wear=c=>{sutOnly.forEach(o=>o.visible=!c);cutOnly.forEach(o=>o.visible=c)};
function place(az,pol,d){cam.position.set(Math.sin(pol)*Math.sin(az),Math.cos(pol),Math.sin(pol)*Math.cos(az)).multiplyScalar(d).add(orb.target)}
const AZ=.34,azOf=o=>mix(AZ,-.62,o?.near||0);
// put the figures in the pose of this pane and find what its camera should look at: returns the distance
function stagePane(p){wear(p.cut);const asp=p.w/p.h;
  if(st.mode==='look'){const s=st.open/1000;leg.position.set(0,s,HIPZ);put(lower,{x:-s*AX.x,y:-s*AX.y},0);lower.position.z=0;put(upper,{x:0,y:0},0);inner.position.set(0,0,0);inner.rotation.z=0;glows.forEach(s=>s.material.opacity=0);M.gold.emissiveIntensity=1.25;p.want.set(.045,.285+s*.5,HIPZ);p.o=null;return asp<.95?1.75:1.35}
  const o=p.o=setPose(st.t,p.cut,st.over);lower.updateWorldMatrix(true,false);upper.updateWorldMatrix(true,false);const q=seamL.clone().applyMatrix4(upper.matrixWorld);seamW.copy(seamL).applyMatrix4(lower.matrixWorld).lerp(q,.5);
  const out=p.cut?.26:st.over?.60:.50,n=o.near=st.view==='seam'?1:st.view==='body'?0:ease((o.u+.28)/.24)*(1-ease((o.u-out)/.34)),low=ease((o.u-.4)/1);
  p.want.set(o.h.x+.10+.28*o.s,o.h.y-.02+.02*low+.10*o.s,0).lerp(seamW,n);const far=(asp<.95?4.7:3.9),cl=p.cut?.80:.62;return Math.exp(mix(Math.log(far),Math.log(asp<.95?cl*1.3:cl),n))}
const polar=(az,pol,d)=>V(Math.sin(pol)*Math.sin(az),Math.cos(pol),Math.sin(pol)*Math.cos(az)).multiplyScalar(d);
function restart(){st.t=0;st.done=false;st.play=true;free=false;snap()}
function snap(){layout();for(const p of P){const d=stagePane(p);p.off.copy(polar(st.mode==='look'?.62:azOf(p.o),1.40,d))}const q=P[P.length-1];orb.target.copy(q.want);cam.position.copy(q.want).add(q.off);orb.update()}
const stairObj=S.children.filter(o=>o.isMesh&&o.geometry.type!=='PlaneGeometry'),plane=S.children.find(o=>o.isMesh&&o.geometry.type==='PlaneGeometry');
function stairs(v){stairObj.forEach(o=>o.visible=v);plane.position.y=v?FLOOR:0}
function mode(m){st.mode=m;press(['mWalk','mLook'],m==='walk'?'mWalk':'mLook');body.visible=m==='walk';stairs(m==='walk');for(const i of['cams','tl','loads','force'])$(i).hidden=m!=='walk';$('ol').hidden=m==='walk';free=false;
  const l=upper.getObjectByName('limb');if(l)l.visible=m==='walk';if(m==='look')st.open=+$('open').value;snap();say()}
function replay(){if(st.mode==='walk'){st.t=IMP-1.0;st.done=false;st.play=true;free=false}snap();say()}
function joint(j){st.cmp=j==='both';st.cut=j==='cut';press(['jBoth','jSut','jCut'],{both:'jBoth',cut:'jCut',sut:'jSut'}[j]);replay()}
function load(o){st.over=o;press(['lHard','lOver'],o?'lOver':'lHard');replay()}
function view(v){st.view=v;free=false;press(['cAuto','cBody','cSeam'],{auto:'cAuto',body:'cBody',seam:'cSeam'}[v]);snap()}
function words(cut,u){
  if(st.mode==='look')return st.open>0?cut?['Pulled apart along the crack','']:['Opened only to show the teeth','Rigid halves could not slide apart like this: the teeth lock all the way round.']:['',''];
  if(u<-.30)return['Down the stairs','Hands off the rail'];if(u<.01)return['The foot misses a step',''];
  if(cut)return u<.06?[st.over?'Even harder landing':'Hard landing','Slow motion']:u<.55?['It cracks through','After the peak nothing holds the two parts.']:['The person falls','The hand did not reach the rail.'];
  if(st.over)return u<.08?['Even harder landing','Slow motion']:u<.50?['The teeth slide out','The force fades as they go.']:u<1.0?['Past its limit it lets go too','']:['The person falls','A suture also has a limit.'];
  return u<.08?['Hard landing','Slow motion']:u<.62?['The teeth slide, rub and still hold','Sliding uses up the energy of the landing.']:u<1.7?['The leg still holds','The hand reaches the rail.']:['Still standing','The joint has shifted. It needs repair.']}
function say(){for(const p of P){const[a,b]=words(p.cut,st.t-IMP),k=p.cut+a+b;if(k!==p.said){p.said=k;const[i,m,n]=p.e.children;i.textContent=p.cut?'One-piece socket':'Suture joint';p.e.classList.toggle('sut',!p.cut);m.textContent=a;n.textContent=b}}
  $('play').textContent=st.done?'Replay':st.play?'Pause':'Play'}
const TAG=[['567 mm tall',()=>V(.09,.52,HIPZ),1],['10 teeth, 26 mm',()=>sock(62,Math.PI*1.02,112).add(V(0,0,HIPZ)),0],['0.4 mm gap',()=>sock(62,-Math.PI*.42,99).add(V(0,0,HIPZ)),1],['16 mm blade',()=>V(-.075,.09,HIPZ+.04),0]].map(([s,p,right])=>{const e=document.createElement('div');e.className='tag';e.textContent=s;e.hidden=true;stage.append(e);return[e,p(),right]});
function tags(){const w=stage.clientWidth,h=stage.clientHeight;TAG.forEach(([e,p,right],i)=>{const show=st.mode==='look'&&!st.cmp&&st.open===0&&!(st.cut&&(i===1||i===2));e.hidden=!show;if(!show)return;const v=p.clone().project(vc),x=(v.x+1)/2*w,y=(1-v.y)/2*h,left=free?x<w/2:!right,gap=w<600?8:26;const ew=e.offsetWidth;e.style.transform=`translate(${clamp(left?x-ew-gap:x+gap,6,w-ew-6)}px,${clamp(y-14,6,h-34)}px)`})}
const bagP=V(-.26,.06,0);
function bagTag(p){const show=st.mode==='walk'&&p.o.near<.02&&p.o.u<-.2;p.g.hidden=!show;if(!show)return;const v=pack.localToWorld(bagP.clone()).project(vc),ew=p.g.offsetWidth;p.g.style.transform=`translate(${clamp(p.x+(v.x+1)/2*p.w-ew-8,p.x+6,p.x+p.w-ew-6)}px,${p.y+(1-v.y)/2*p.h-14}px)`}

$('mWalk').onclick=()=>mode('walk');$('mLook').onclick=()=>mode('look');$('jBoth').onclick=()=>joint('both');$('jSut').onclick=()=>joint('sut');$('jCut').onclick=()=>joint('cut');$('lHard').onclick=()=>load(false);$('lOver').onclick=()=>load(true);
$('cAuto').onclick=()=>view('auto');$('cBody').onclick=()=>view('body');$('cSeam').onclick=()=>view('seam');
$('play').onclick=e=>{e.preventDefault();if(st.done)restart();else st.play=!st.play;say()};
$('time').oninput=e=>{st.play=false;st.done=false;st.t=+e.target.value*endT();say()};
$('open').oninput=e=>{st.open=+e.target.value;say()};
orb.addEventListener('start',()=>{free=true});orb.maxDistance=8;
function size(){R.setSize(stage.clientWidth,stage.clientHeight,false);layout()}
const ro=new ResizeObserver(()=>{size();if(!free)snap()});

function step(dt){
  if(st.mode==='walk'){
    if(st.play&&!st.done){const u=st.t-IMP,end=st.over?.56:.42,sp=.13;let v=mix(1,sp,ease((u+.10)/.09)*(1-ease((u-end)/.22)));if(u>end)v=Math.min(v,mix(.6,1,ease((u-1.4)/.3)));st.t+=dt*v;if(st.t>=endT()){st.t=endT();st.done=true}}
    $('time').value=st.t/endT()}
  if(free)orb.update();
  const U=[0,0],k=1-Math.exp(-dt*7);R.setScissorTest(true);let near=0;
  P.forEach((p,i)=>{const d=stagePane(p);if(p.o){U[p.cut?0:1]=p.o.U;near=Math.max(near,p.o.near)}
    if(free)p.off.copy(cam.position).sub(orb.target);
    else{const f=p.off,g=st.mode==='look'?.62:azOf(p.o),L=f.length();f.copy(polar(mix(Math.atan2(f.x,f.z),g,k),mix(Math.acos(clamp(f.y/L,-1,1)),1.40,k),mix(L,d,k)))}
    render(p);if(p.o)bagTag(p)});
  if(!free){const q=P[P.length-1];orb.target.copy(q.want);cam.position.copy(q.want).add(q.off)}
  if(st.mode==='walk')G.set(U,st.cmp,st.cut);say();tags()}
function render(p){const c=p.want,H=stage.clientHeight;vc.aspect=p.w/p.h;vc.updateProjectionMatrix();vc.position.copy(c).add(p.off);vc.lookAt(c);vc.updateMatrixWorld();
  sun.target.position.set(c.x,st.mode==='walk'?c.y-.3:.6,0);sun.position.copy(sun.target.position).add(V(1.6,3.3,2.6));rimL.target.position.copy(c);rimL.position.set(c.x-2.5,c.y+1.6,-2.6);
  R.setViewport(p.x,H-p.y-p.h,p.w,p.h);R.setScissor(p.x,H-p.y-p.h,p.w,p.h);R.render(S,vc)}

// ---------- start
let last=0,vis=true;const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});
function loop(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(vis&&!window.__hold)step(dt);requestAnimationFrame(loop)}
try{
  const r=await fetch('leg.json');if(!r.ok)throw new Error(r.status);buildLeg(await r.json());$('wait').remove();size();mode('walk');
  ro.observe(stage);io.observe(stage);if(!st.play){st.t=.6}say();requestAnimationFrame(loop);
}catch(e){console.error(e);dispatchEvent(new Event('demo-failed'))}
window.__demo={st,trip:IMP,pin:UH,step,setPose,snap,mode,joint,load,view,place,orb,cam,R,setFree:v=>{free=v}};
