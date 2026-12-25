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

// ---------- ground
{ const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#3a434d';g.fillRect(0,0,256,256);
  for(let i=0;i<2600;i++){g.fillStyle=`rgba(${i%2?255:0},${i%2?255:0},${i%2?255:0},.035)`;g.fillRect(i*97%256,i*53%251,2,2)} g.strokeStyle='#2a323b';g.lineWidth=5;g.strokeRect(0,0,256,256);
  const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(64,40);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  const o=mesh(new THREE.PlaneGeometry(38.4,24),std(0xffffff,.92,0,{map:t,envMapIntensity:.22}),S);o.rotation.x=-Math.PI/2;o.castShadow=false; }

// ---------- the leg. Model file: millimetres, toe toward -y, z up. Leg frame: origin on the ground under the ankle.
const LEAN=9*RAD, AX={x:Math.sin(LEAN),y:Math.cos(LEAN)};         // socket axis in the leg frame
const KNEE={x:.165*0+(.110+.285)*AX.x,y:.165+(.110+.285)*AX.y};   // knee centre, 285 mm above the socket base
const TOE={x:.174,y:.014};
const leg=new THREE.Group(),upper=new THREE.Group(),lower=new THREE.Group(); leg.add(upper,lower);
const sutOnly=[],cutOnly=[];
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
  const A=u=>u*2*Math.PI, at=(u,w,ins)=>{const a=A(u),lo=z0,hi=z1===null?rimZ(a):z1;return sock(skinR(mix(lo,hi,w),a)-ins,a,mix(lo,hi,w))};
  const gs=[surf((u,v)=>at(u,v,0),96,40),surf((u,v)=>at(u,v,5),96,40,true),surf((u,v)=>at(u,0,5*v),96,1,true),surf((u,v)=>at(u,1,5*v),96,1)];
  return gs.map(g=>wrapUV(g,'socket'))}
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,240,205,1)');r.addColorStop(.3,'rgba(255,140,40,.75)');r.addColorStop(1,'rgba(255,90,20,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const glowM=new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,opacity:0});
function buildLeg(D){
  const add=(n,m,g,c=30)=>D[n]&&mesh(part(D[n],c),m,g);
  for(const[n,g]of[['socket_upper',upper],['socket_lower',lower]]){const o=mesh(wrapUV(part(D[n],32),'socket'),M.carbon,g);sutOnly.push(o)}
  sutOnly.push(add('suture_cord',M.gold,lower,60));
  mesh(wrapUV(part(D.blade,32),'blade'),M.carbon,lower); add('sole',M.rubber,lower); add('liner',M.liner,upper,50);
  for(const n of['foot_adapter','socket_adapter','tube','clamp_plate'])add(n,M.ti,lower);
  for(const n of['ankle_screws','middle_bolt','lower_set_screws','upper_set_screws','socket_screws'])add(n,M.steel,lower);
  for(const g of shell(0,111.8)){cutOnly.push(mesh(g,M.carbon,lower))} for(const g of shell(112.2,null)){cutOnly.push(mesh(g,M.carbon,upper))}
  const ring=new THREE.CatmullRomCurve3(Array.from({length:72},(_,i)=>{const a=i/72*2*Math.PI;return sock(skinR(112,a)-.2,a,112)}),true);
  cutOnly.push(mesh(new THREE.TubeGeometry(ring,160,.0009,8,true),M.dull,lower));
  // residual limb inside the liner
  mesh(surf((u,v)=>{const z=mix(26,300,v);return sock(Math.max(0,skinR(z,u*2*Math.PI)-9.2)*Math.min(1,Math.sqrt(v*9+.0001))*(1-.42*ease((z-205)/95)),u*2*Math.PI,z)},48,30),M.limb,upper).name='limb';
  for(let k=0;k<20;k++){const a=k*Math.PI/10,s=new THREE.Sprite(glowM);s.position.copy(sock(skinR(112,a)+2.4,a,112));s.scale.setScalar(.022);s.userData.glow=1;lower.add(s);sutOnly.push(s)}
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
S.add(body,leg);
const stone=mesh(new THREE.BoxGeometry(.07,1,.20,4,4,4),M.stone,S);

// ---------- movement, worked out once. Joint angles are typical walking curves, in degrees, every 10% of a stride.
const HIP=[28,25,16,5,-4,-10,-3,14,28,32],KN=[5,15,15,8,5,12,36,60,50,18],AN=[0,-5,3,7,9,4,-14,-7,0,1];
const cyc=(T,p)=>{p=((p%1)+1)%1*10;const i=Math.floor(p),f=p-i,a=T[(i+9)%10],b=T[i],c=T[(i+1)%10],d=T[(i+2)%10];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))};
const rot=(p,a)=>({x:p.x*Math.cos(a)-p.y*Math.sin(a),y:p.x*Math.sin(a)+p.y*Math.cos(a)});
const footP=[[0,0],[.06,0],[.13,0],[.174,.004]].map(p=>({x:p[0],y:p[1]})),footL=[[-.085,-ANK],[.05,-ANK],[.135,-ANK],[.20,-ANK+.012]].map(p=>({x:p[0],y:p[1]}));
const ptsP=(th,sh)=>{const k=rot({x:0,y:-L1},th);return footP.map(p=>{const q=rot({x:p.x-KNEE.x,y:p.y-KNEE.y},sh);return{x:k.x+q.x,y:k.y+q.y}})};
const ptsL=(th,kn,an)=>{const k=rot({x:0,y:-L1},th),a=rot({x:0,y:-SH},th-kn);return footL.map(p=>{const q=rot(p,th-kn+an);return{x:k.x+a.x+q.x,y:k.y+a.y+q.y}})};
const DT=1/120,CYC=1.18,P0=.92,PT=2.80,HOLD=.30,LIFT=.52;
const trip=(PT-P0)*CYC, END=trip+HOLD+LIFT+1.75, CUTEND=trip+.42;
const K=[];
{ let ph=P0,x=0; const n=Math.ceil(END/DT)+1;
  for(let i=0;i<n;i++){const t=i*DT,u=t-trip; let r=1; if(u>=0)r=u<HOLD?.42:u<HOLD+LIFT?.17:mix(.3,1,ease((u-HOLD-LIFT)/.5));
    const k={t,ph,u,th:cyc(HIP,ph)*RAD,kn:cyc(KN,ph)*RAD,lth:cyc(HIP,ph+.5)*RAD,lkn:cyc(KN,ph+.5)*RAD,lan:cyc(AN,ph+.5)*RAD};
    if(u>0){const b=Math.exp(-(((u-.42)/.24)**2));k.lkn+=9*RAD*b}
    k.L=ptsL(k.lth,k.lkn,k.lan);k.P=ptsP(k.th,k.th-k.kn);k.onlyL=u>=-.05&&u<HOLD+LIFT-.03;K.push(k);ph+=r*DT/CYC}
  // the lowest foot point carries the body and stays where it is on the ground
  for(let i=0;i<n;i++){const k=K[i],all=k.L.map((p,j)=>['L',j,p]).concat(k.onlyL?[]:k.P.map((p,j)=>['P',j,p]));const m=all.reduce((a,b)=>b[2].y<a[2].y?b:a);k.y0=-m[2].y;k.x=x;
    if(i<n-1)x+=Math.max(0,K[i][m[0]][m[1]].x-K[i+1][m[0]][m[1]].x)}
  for(const f of['y0','x']){const w=f==='x'?5:8,s=K.map((k,i)=>{let a=0,c=0;for(let j=-w;j<=w;j++){const q=K[clamp(i+j,0,n-1)][f];a+=q;c++}return a/c});K.forEach((k,i)=>k[f==='x'?'x':'y']=s[i])}
}
const i0=Math.round(trip/DT), k0=K[i0], pin=(()=>{const k=rot({x:0,y:-L1},k0.th),q=rot({x:TOE.x-KNEE.x,y:TOE.y-KNEE.y},k0.th-k0.kn);return{x:k0.x+k.x+q.x,y:k0.y+k.y+q.y}})();
function ik(hx,hy,slip){ // thigh and shank angles that keep the toe on the stone; slip lengthens the shank along the socket
  const d={x:TOE.x-KNEE.x-slip*AX.x,y:TOE.y-KNEE.y-slip*AX.y},L2=Math.hypot(d.x,d.y);let vx=pin.x-hx,vy=pin.y-hy,D=Math.hypot(vx,vy);D=Math.min(D,L1+L2-.002);
  const g=Math.atan2(vy,vx),A=Math.acos(clamp((L1*L1+D*D-L2*L2)/(2*L1*D),-1,1)),ta=g+A,kx=L1*Math.cos(ta),ky=L1*Math.sin(ta);
  return{th:ta+Math.PI/2,sh:Math.atan2(vy-ky,vx-kx)-Math.atan2(d.y,d.x)}}
const blendA=(a,b,w)=>({th:mix(a.th,b.th,w),sh:mix(a.sh,b.sh,w)});
function pose(t,cut){
  const f=clamp(t/DT,0,K.length-1.001),i=Math.floor(f),w=f-i,a=K[i],b=K[i+1],g=n=>mix(a[n],b[n],w),u=t-trip;
  const o={u,x:g('x'),y:g('y'),th:g('th'),sh:g('th')-g('kn'),lth:g('lth'),lkn:g('lkn'),lan:g('lan'),slip:0,load:0,ph:g('ph')};
  if(u>0){
    if(cut){o.slip=.075*ease((u-.02)/.40);Object.assign(o,ik(o.x,o.y,o.slip))}
    else{ o.load=u<HOLD+.16?ease(u/.10)*(1-ease((u-HOLD+.02)/.16)):0; o.slip=.0014*ease(u/.07)*(1-ease((u-HOLD)/.12));
      if(u<HOLD)Object.assign(o,ik(o.x,o.y,o.slip));
      else if(u<HOLD+LIFT){const e=ik(K[i0+Math.round(HOLD/DT)].x,K[i0+Math.round(HOLD/DT)].y,0),q=(u-HOLD)/LIFT,up={th:62*RAD,sh:-22*RAD},land={th:o.th,sh:o.sh};
        Object.assign(o,q<.5?blendA(e,up,ease(q/.5)):blendA(up,land,ease((q-.5)/.5)))}}
  }
  const lurch=u>0?ease(u/.34)*(1-ease((u-.55)/.95)):0;o.lurch=lurch;o.lean=(4+24*lurch)*RAD;return o}
const obH=pin.y+.022; stone.scale.y=obH;stone.position.set(pin.x+.042,obH/2,HIPZ);

function setPose(t,cut){
  const o=pose(t,cut);hips.position.set(o.x,o.y,0);thR.rotation.z=o.th;thL.rotation.z=o.lth;shL.rotation.z=-o.lkn;ftL.rotation.z=o.lan;
  trunk.rotation.z=-o.lean;head.rotation.z=o.lean*.7;hips.rotation.y=0;
  const k=rot({x:0,y:-L1},o.th),c=rot(KNEE,o.sh);leg.position.set(o.x+k.x-c.x,o.y+k.y-c.y,HIPZ);leg.rotation.z=o.sh;
  lower.position.set(-o.slip*AX.x,-o.slip*AX.y,0);glowM.opacity=cut?0:o.load*.95;M.gold.emissiveIntensity=1.25+o.load*.9;
  const sw=Math.sin((o.ph+.06)*2*Math.PI);
  armR[0].rotation.set(-.10-.30*o.lurch,0,(-20*sw*(1-o.lurch)+58*o.lurch)*RAD);armL[0].rotation.set(.10+.50*o.lurch,0,(20*sw*(1-o.lurch)+38*o.lurch)*RAD);
  armR[1].rotation.z=(18+34*o.lurch)*RAD;armL[1].rotation.z=(18+42*o.lurch)*RAD;return o}

// ---------- state and controls
const st={mode:'walk',cut:false,view:'auto',play:!matchMedia('(prefers-reduced-motion:reduce)').matches,t:0,open:0,done:false};
const seamW=new THREE.Vector3(),seamL=sock(0,0,112),tgt=V(0,1,0),want=new THREE.Vector3();let dist=3.6,free=false,hold=0;
const portrait=()=>cam.aspect<.95;
const press=(ids,on)=>ids.forEach(i=>$(i).setAttribute('aria-pressed',i===on));
function place(az,pol,d){cam.position.set(Math.sin(pol)*Math.sin(az),Math.cos(pol),Math.sin(pol)*Math.cos(az)).multiplyScalar(d).add(orb.target)}
function focus(o){ // what the camera follows and how far away it is
  if(st.mode==='look'){want.set(.045,.285,HIPZ);return portrait()?1.75:1.35}
  leg.updateMatrixWorld();seamW.copy(seamL).applyMatrix4(leg.matrixWorld);
  const near=o.near=st.view==='seam'?1:st.view==='body'?0:ease((o.u+.30)/.32)*(st.cut?1:1-ease((o.u-.38)/.26));
  want.set(o.x+.05,.80,0).lerp(seamW,near);const far=portrait()?5.4:4.2,cl=st.cut?.72:.46;return Math.exp(mix(Math.log(far),Math.log(portrait()?cl*1.45:cl),near))}
function restart(){st.t=0;st.done=false;hold=0;st.play=true;free=false;snap()}
function snap(){const o=st.mode==='walk'?setPose(st.t,st.cut):null;dist=focus(o);orb.target.copy(want);place(st.mode==='look'?.62:.42,1.42,dist);orb.update()}
function mode(m){$('head').style.opacity=1;st.mode=m;press(['mWalk','mLook'],m==='walk'?'mWalk':'mLook');body.visible=stone.visible=m==='walk';$('cams').hidden=$('tl').hidden=m!=='walk';$('ol').hidden=m==='walk';free=false;
  const l=upper.getObjectByName('limb');if(l)l.visible=m==='walk';
  if(m==='look'){leg.position.set(0,0,HIPZ);leg.rotation.z=0;glowM.opacity=0;M.gold.emissiveIntensity=1.25;st.open=+$('open').value}snap();say()}
function joint(c){st.cut=c;press(['jSut','jCut'],c?'jCut':'jSut');sutOnly.forEach(o=>o.visible=!c);cutOnly.forEach(o=>o.visible=c);if(st.mode==='walk'){st.t=Math.max(0,trip-.75);st.done=false;hold=0;st.play=true;free=false;snap()}tags();say()}
function view(v){st.view=v;free=false;press(['cAuto','cBody','cSeam'],{auto:'cAuto',body:'cBody',seam:'cSeam'}[v]);snap()}
const endT=()=>st.cut?CUTEND:END;
let said='';
function say(){let a='',b='';const u=st.t-trip;
  if(st.mode==='look'){a=st.open>0?(st.cut?'A straight cut lifts straight off':'Opened only to show the teeth'):'';b=st.open>0&&!st.cut?'Rigid halves could not slide apart like this: the teeth lock all the way round.':''}
  else if(u<-.05)a='Walking';
  else if(st.cut){a=u<.10?'The toe catches a stone':'The straight cut opens';b=u<.10?'Slow motion':'With no glue, nothing in a straight seam holds the two halves.'}
  else if(u<.05){a='The toe catches a stone';b='Slow motion'}
  else if(u<HOLD+.12){a='The teeth close the gap and lock';b='Slow motion. The glow marks where the teeth press on each other.'}
  else if(u<HOLD+LIFT+.1){a='The joint holds, the leg lifts over';b=''} else a='Walking again';
  if(a+b!==said){said=a+b;const s=$('say');s.textContent=a;s.hidden=!a;if(b){const m=document.createElement('small');m.textContent=b;s.append(m)}}
  $('play').textContent=st.done?'Replay':st.play?'Pause':'Play'}
// size labels in the look mode
const TAG=[['567 mm tall',()=>V(.09,.52,HIPZ),1],['10 teeth, 26 mm',()=>sock(62,Math.PI*1.02,112).add(V(0,0,HIPZ)),0],['0.4 mm gap',()=>sock(62,-Math.PI*.42,99).add(V(0,0,HIPZ)),1],['16 mm blade',()=>V(-.075,.09,HIPZ+.04),0]].map(([s,p,right])=>{const e=document.createElement('div');e.className='tag';e.textContent=s;e.hidden=true;stage.append(e);return[e,p(),right]});
function tags(){const w=stage.clientWidth,h=stage.clientHeight;TAG.forEach(([e,p,right],i)=>{const show=st.mode==='look'&&st.open===0&&!(st.cut&&(i===1||i===2));e.hidden=!show;if(!show)return;const v=p.clone().project(cam),x=(v.x+1)/2*w,y=(1-v.y)/2*h,left=free?x<w/2:!right,gap=w<600?8:26;const ew=e.offsetWidth;e.style.transform=`translate(${clamp(left?x-ew-gap:x+gap,6,w-ew-6)}px,${clamp(y-14,6,h-34)}px)`})}

$('mWalk').onclick=()=>{mode('walk')};$('mLook').onclick=()=>mode('look');$('jSut').onclick=()=>joint(false);$('jCut').onclick=()=>joint(true);
$('cAuto').onclick=()=>view('auto');$('cBody').onclick=()=>view('body');$('cSeam').onclick=()=>view('seam');
$('play').onclick=e=>{e.preventDefault();if(st.done)restart();else st.play=!st.play;say()};
$('time').oninput=e=>{st.play=false;st.done=false;st.t=+e.target.value*endT();say()};
$('open').oninput=e=>{st.open=+e.target.value;say()};
orb.addEventListener('start',()=>{free=true});
function size(){const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
const ro=new ResizeObserver(()=>{size();if(!free)snap()});

function step(dt){
  if(st.mode==='walk'){
    if(st.play&&!st.done){const u=st.t-trip,slow=st.cut?ease((u+.16)/.14):ease((u+.16)/.14)*(1-ease((u-HOLD-.04)/.4));st.t+=dt*mix(1,.13,slow);if(st.t>=endT()){st.t=endT();if(st.cut)st.done=true;else{hold+=dt;if(hold>.01)st.done=true}}}
    $('time').value=st.t/endT();const o=setPose(st.t,st.cut),d=focus(o); // follow, but keep the viewer's angle
    $('head').style.opacity=1-o.near;
    const off=cam.position.clone().sub(orb.target);if(!free){off.setLength(mix(off.length(),d,1-Math.exp(-dt*6)));}
    orb.target.lerp(want,free?1:1-Math.exp(-dt*(9)));if(!free&&want.distanceTo(orb.target)>1.2)orb.target.copy(want);cam.position.copy(orb.target).add(off);
  }else{const s=st.open/1000;lower.position.set(-s*AX.x,-s*AX.y,0);leg.position.y=s}
  say();orb.update();draw()}
function draw(){const c=orb.target;sun.target.position.set(c.x,.6,0);sun.position.set(c.x+1.6,3.9,2.6);rimL.target.position.copy(c);rimL.position.set(c.x-2.5,2.2,-2.6);R.render(S,cam);tags()}

// ---------- start
let last=0,vis=true;const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});
function loop(n){const dt=Math.min(.05,(n-last)/1000||0);last=n;if(vis&&!window.__hold)step(dt);requestAnimationFrame(loop)}
try{
  const r=await fetch('leg.json');if(!r.ok)throw new Error(r.status);buildLeg(await r.json());$('wait').remove();size();mode('walk');cutOnly.forEach(o=>o.visible=false);
  ro.observe(stage);io.observe(stage);if(!st.play){st.t=.6}say();requestAnimationFrame(loop);
}catch(e){$('wait').textContent='The 3D scene could not load here. Try another browser, or reload the page.';console.error(e)}
window.__demo={st,trip,END,CUTEND,step,setPose,snap,mode,joint,view,K,pin,place,orb,cam,draw,R,setFree:v=>{free=v}};
