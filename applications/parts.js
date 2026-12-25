// Three suture pieces: a small viewer. Model files are in millimetres with z up; the scene is in metres with y up.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const $=id=>document.getElementById(id),stage=$('stage');
const R=new THREE.WebGLRenderer({antialias:true,alpha:true});R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;R.toneMapping=THREE.NeutralToneMapping;stage.prepend(R.domElement);
const S=new THREE.Scene();S.environment=new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(),.02).texture;S.environmentIntensity=.85;
const cam=new THREE.PerspectiveCamera(28,1,.01,20),orb=new OrbitControls(cam,R.domElement);orb.enableDamping=true;orb.enablePan=false;orb.autoRotateSpeed=1.1;orb.autoRotate=!matchMedia('(prefers-reduced-motion:reduce)').matches;
orb.addEventListener('start',()=>{orb.autoRotate=false});
const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(.7,1.6,1);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-.5,right:.5,top:.8,bottom:-.4,near:.1,far:4});sun.shadow.bias=-.0003;sun.shadow.normalBias=.002;sun.shadow.radius=6;S.add(sun);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(6,6),new THREE.ShadowMaterial({opacity:.22}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;S.add(floor);

function weave(){const n=256,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d'),t=n/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){const w=((i-j+4)%4)<2,x=i*t,y=j*t,l=w?g.createLinearGradient(x,0,x+t,0):g.createLinearGradient(0,y,0,y+t),a=w?74:32,k=f=>`rgb(${a*f|0},${a*f*1.05|0},${a*f*1.12|0})`;l.addColorStop(0,k(.35));l.addColorStop(.5,k(1));l.addColorStop(1,k(.35));g.fillStyle=l;g.fillRect(x,y,t,t)}
  const x=new THREE.CanvasTexture(c);x.wrapS=x.wrapT=THREE.RepeatWrapping;x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x}
const std=(color,roughness,metalness=0,o={})=>new THREE.MeshPhysicalMaterial({color,roughness,metalness,...o});
const MAT={carbon:()=>std(0xffffff,.42,.35,{map:weave(),clearcoat:1,clearcoatRoughness:.12}),ti:()=>std(0xcac8c2,.34,1),steel:()=>std(0xc9ccd0,.22,1),polish:()=>std(0xd4d7db,.12,1),rubber:()=>std(0x15171a,.8),liner:()=>std(0x6b7178,.75),foam:()=>std(0x24282e,.9),
  gold:()=>std(0xf0a52c,.25,.9),bone:()=>std(0xffffff,.55,0,{vertexColors:true}),navy:()=>std(0x14306f,.3,0,{clearcoat:1,clearcoatRoughness:.06}),teal:()=>std(0x0f7f88,.3,0,{clearcoat:1,clearcoatRoughness:.06})};
// move: how far each part goes when the joint is open, in mm of the model's own axes
const ax=[0,Math.sin(9*Math.PI/180),-Math.cos(9*Math.PI/180)],dn=ax.map(v=>v*90);
const PIECES={
 leg:{name:'Prosthetic leg',what:'Dovetail teeth join the two halves of the socket.',turn:.62,facts:[['567 mm','tall, life size'],['10 teeth','dovetail, 26 mm high, all the way round'],['0.4 mm','gap between the two halves in the design']],
  parts:[['Upper socket',['socket_upper'],'carbon',0,'Carbon shell that takes the leg.'],['Lower socket',['socket_lower'],'carbon',dn,'Carbon cup that passes the load to the metal adapter.'],['Gold line',['suture_cord'],'gold',dn,'Marks the suture. It fills the groove along the seam.'],['Liner',['liner'],'liner',0,'Soft layer between the leg and the shell.'],['Adapter',['foot_adapter','socket_adapter','tube','clamp_plate','ankle_screws','middle_bolt','lower_set_screws','upper_set_screws','socket_screws'],'ti',dn,'Metal tube, clamps and screws.'],['Foot blade',['blade'],'carbon',dn,'Curved carbon spring, 16 mm thick.'],['Sole',['sole'],'rubber',dn,'Rubber with grooves for grip.']]},
 knee:{name:'Bone implant',what:'Replaces the lower thigh bone and the knee end after a tumour is removed.',turn:-.35,facts:[['409 mm','tall, life size'],['6 teeth','round jigsaw heads, all the way round'],['0.4 mm','gap between bone and metal in the design']],
  parts:[['Thigh bone',['bone'],'bone',[0,0,110],'Hollow bone. The window is only there to show the stem inside.'],['Implant body',['body'],'ti',0,'Metal stem, teeth and a porous band meant for bone to grow into.'],['Gold line',['gold'],'gold',0,'Marks the suture between bone and metal.'],['Knee end',['knee'],'polish',0,'Two polished rollers, shaped like the end of the thigh bone.']]},
 helmet:{name:'Helmet',what:'Two shells meet in one jigsaw seam from side to side.',turn:-.95,facts:[['294 × 218 mm','long and wide, 158 mm high'],['17 heads','round jigsaw heads over the top'],['0.4 mm','gap between the two shells in the design']],
  parts:[['Front shell',['front'],'navy',[0,-55,0],'Hard outer shell, front half.'],['Back shell',['back'],'teal',[0,55,0],'Hard outer shell, back half.'],['Gold line',['gold'],'gold',[0,-55,0],'Marks the suture between the shells.'],['Foam liner',['liner'],'foam',0,'Foam inside, seen through the vents.'],['Trim',['trim'],'rubber',0,'Soft edge along the bottom.']]}};
const buf=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
const h3=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s)},sm=t=>t*t*(3-2*t);
function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),u=sm(x-i),v=sm(y-j),w=sm(z-k),m=(a,b,t)=>a+(b-a)*t;return m(m(m(h3(i,j,k),h3(i+1,j,k),u),m(h3(i,j+1,k),h3(i+1,j+1,k),u),v),m(m(h3(i,j,k+1),h3(i+1,j,k+1),u),m(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)}
function geom(d,mat,piece){const q=new Uint16Array(buf(d.p)),I=new Uint16Array(buf(d.i)),N=new Int8Array(buf(d.n)),n=I.length,p=new Float32Array(n*3),nn=new Float32Array(n*3),uv=mat==='carbon'?new Float32Array(n*2):null,col=mat==='bone'?new Float32Array(n*3):null;
  for(let k=0;k<n;k++){const j=I[k]*3,x=d.o[0]+q[j]*d.s,y=d.o[1]+q[j+1]*d.s,z=d.o[2]+q[j+2]*d.s;p.set([x/1000,z/1000,-y/1000],k*3);nn.set([N[k*3]/127,N[k*3+2]/127,-N[k*3+1]/127],k*3);
    if(uv){const T=15.5;if(d.blade)uv.set([x/T,(z-y*.75)/T],k*2);else{const s=(z-165)*Math.cos(.157)-y*Math.sin(.157),cy=y*Math.cos(.157)+(z-165)*Math.sin(.157);let a=Math.atan2(cy,x);const f=k%3;if(f){while(a-uv.a>Math.PI)a-=2*Math.PI;while(uv.a-a>Math.PI)a+=2*Math.PI}else uv.a=a;uv.set([a*62.4/T,s/T],k*2)}}
    if(col){const t=.6*noise(x/16,y/16,z/26)+.4*noise(x/5,y/5,z/9),hd=Math.hypot(x-45.5,y+6,z-386)<24.4&&((x-45.5)*.72+(z-386)*.69)>-8?1:0,c=hd?[.80,.77,.69]:[.66+.12*t,.56+.15*t,.40+.18*t];col.set(c,k*3)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('normal',new THREE.BufferAttribute(nn,3));if(uv)g.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)g.setAttribute('color',new THREE.BufferAttribute(col,3));return g}
const cache={};let cur=null,id='',only=-1;
async function load(k){if(cache[k])return cache[k];const r=await fetch(`parts/${k}.json`);if(!r.ok)throw new Error(r.status);const D=await r.json(),root=new THREE.Group(),P=PIECES[k];
  const groups=P.parts.map(([,names,mat,move])=>{const g=new THREE.Group(),m=MAT[mat]();if(mat!=='gold'&&k==='helmet')m.side=THREE.DoubleSide;g.userData={m,move:move||[0,0,0]};for(const n of names)if(D[n]){D[n].blade=n==='blade';const o=new THREE.Mesh(geom(D[n],mat,k),/screw|bolt/.test(n)?(g.userData.m2??=MAT.steel()):m);o.castShadow=o.receiveShadow=true;g.add(o)}root.add(g);return g});
  const box=new THREE.Box3().setFromObject(root);root.position.y=-box.min.y;const c=box.getCenter(new THREE.Vector3());root.position.x=-c.x;root.position.z=-c.z;return cache[k]={root,groups,size:box.getSize(new THREE.Vector3())}}
let touched=false;orb.addEventListener('start',()=>{touched=true});
function aim(){const far=+$('open').value/100,s=cur.size,a=cam.aspect,h=s.y+(id==='knee'?.11:id==='leg'?.09:0)*far,w=Math.max(s.x,s.z)*1.05,f=Math.tan(cam.fov*Math.PI/360),d=Math.max(h/2/f*(a<.95?1.42:1.22),w/2/f/a*(a<.95?1.12:1.5))+Math.max(s.x,s.z)/2;
  orb.target.set(0,h*(a<.95?.56:.5),0);const t=far>0&&touched===false?Math.atan2(cam.position.x,cam.position.z):PIECES[id].turn,e=id==='helmet'?.30:.13;cam.position.set(Math.sin(t)*Math.cos(e),Math.sin(e),Math.cos(t)*Math.cos(e)).multiplyScalar(d).add(orb.target);orb.minDistance=d*.25;orb.maxDistance=d*1.9;orb.maxPolarAngle=id==='helmet'?Math.PI*.9:Math.PI*.56;orb.update()}
function openTo(v){const k=v/100;cur.groups.forEach(g=>{const m=g.userData.move;g.position.set(m[0]*k/1000,m[2]*k/1000,-m[1]*k/1000)});const low=Math.min(0,...cur.groups.map(g=>g.position.y));cur.root.position.y=cur.base-low;if(!touched&&cur.root.parent)aim();note()}
function pick(i){only=only===i?-1:i;cur.groups.forEach((g,j)=>[g.userData.m,g.userData.m2].forEach(m=>{if(!m)return;const dim=only>=0&&j!==only;m.transparent=dim;m.opacity=dim?.10:1;m.depthWrite=!dim;m.needsUpdate=true;g.children.forEach(o=>o.castShadow=!dim)}));
  [...$('list').querySelectorAll('button')].forEach((b,j)=>b.setAttribute('aria-pressed',j-1===only||(j===0&&only<0)));note()}
function note(){const P=PIECES[id];$('note').textContent=only>=0?P.parts[only][4]:+$('open').value>0?'Opened only to show the teeth. Rigid halves could not come apart like this.':'Drag to turn it, pinch or scroll to zoom. Pick a part to see it alone.'}
let ask=0;
async function show(k){const n=++ask;id=k;[...$('pieces').children].forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));const P=PIECES[k];$('name').textContent=P.name;$('what').textContent=P.what;
  $('facts').innerHTML=P.facts.map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');if(cur){S.remove(cur.root);cur=null}$('wait').hidden=false;const c=await load(k);if(n!==ask)return;$('wait').hidden=true;cur=c;cur.base??=c.root.position.y;S.add(c.root);
  $('open').value=0;touched=false;$('list').innerHTML='<span>Parts</span><button>All</button>'+P.parts.map(p=>`<button>${p[0]}</button>`).join('');[...$('list').querySelectorAll('button')].forEach((b,j)=>b.onclick=()=>j?pick(j-1):(only=-2,pick(-1)));only=-2;pick(-1);openTo(0);aim();draw()}
$('pieces').innerHTML=Object.entries(PIECES).map(([k,p])=>`<button data-k="${k}">${p.name}</button>`).join('');
[...$('pieces').children].forEach(b=>b.onclick=()=>{history.replaceState(null,'','#'+b.dataset.k);show(b.dataset.k).catch(fail)});
$('open').oninput=e=>{if(cur)openTo(+e.target.value)};
const fail=e=>{console.error(e);noScene()};
function size(){const w=stage.clientWidth,h=stage.clientHeight;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
function draw(){R.render(S,cam)}
let last=0,vis=true;const io=new IntersectionObserver(e=>{vis=e[0].isIntersecting});io.observe(stage);
const ro=new ResizeObserver(()=>{size();if(cur&&orb.autoRotate)aim();draw()});size();ro.observe(stage);
function loop(t){const dt=Math.min(.05,(t-last)/1000||0);last=t;if(vis&&cur&&!window.__hold){orb.update(dt);draw()}requestAnimationFrame(loop)}requestAnimationFrame(loop);
const want=()=>PIECES[location.hash.slice(1)]?location.hash.slice(1):'leg';addEventListener('hashchange',()=>show(want()).catch(fail));
show(want()).then(()=>{window.__ready=true},fail);
window.__parts={show,openTo,pick,orb,cam,draw,aim};
