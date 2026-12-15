import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
const mount=document.querySelector('#game');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8eb6c7);scene.fog=new THREE.Fog(0x9db8b5,45,180);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,400);camera.position.set(0,5.6,12);camera.lookAt(0,1,-8);
const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9f0ff,0x45523a,2));const sun=new THREE.DirectionalLight(0xffedc7,2.3);sun.position.set(-15,25,12);sun.castShadow=true;scene.add(sun);
const mat=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r});
const road= new THREE.Mesh(new THREE.PlaneGeometry(12,260),mat(0x30383c));road.rotation.x=-Math.PI/2;road.position.z=-95;road.receiveShadow=true;scene.add(road);
const grass=new THREE.Mesh(new THREE.PlaneGeometry(260,260),mat(0x466747));grass.rotation.x=-Math.PI/2;grass.position.set(0,-.08,-95);scene.add(grass);
for(let x of [-6.15,6.15]){let edge=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,260),mat(0xd5c9a0));edge.position.set(x,.02,-95);scene.add(edge)}
const dashes=[];for(let z=8;z>-240;z-=10){let d=new THREE.Mesh(new THREE.BoxGeometry(.13,.025,4),mat(0xf5e7b2));d.position.set(0,.025,z);scene.add(d);dashes.push(d)}
// Rolling Rift Valley hills plus genuine textured 3D tree assets (CC0).
const treeObjects=[];
for(let side of [-1,1]){
 for(let i=0;i<22;i++){
  let z=-i*11-8,x=side*(12+Math.random()*35),h=8+Math.random()*19;
  let hill=new THREE.Mesh(new THREE.ConeGeometry(8+Math.random()*8,h,7),mat([0x496b59,0x5f795e,0x71816b][i%3]));
  hill.position.set(x,h/2-1,z);hill.rotation.z=(Math.random()-.5)*.18;scene.add(hill);
 }
}
const treeLoader=new GLTFLoader();
const treeAssets=[
 {name:'Savanna Acacia',url:'https://cdn.mint.gg/owned-artifacts/f9b082a572ffa7d55c2d518368399ddf94b98333af10cb5d70a3b615470254a5',height:8},
 {name:'Eucalyptus',url:'https://cdn.mint.gg/owned-artifacts/0c9c1675458a26903928c8f747cae7e6d2fad0590261fd522e08ad9da140c621',height:7},
 {name:'Neem',url:'https://cdn.mint.gg/owned-artifacts/5d8006672d3596e00f57c4893ca69933ef1098274f559b4ef8267489a3dad706',height:6.5}
];
function addRealTreeForest(){
 const ready=[];
 Promise.all(treeAssets.map(a=>treeLoader.loadAsync(a.url).then(g=>({asset:a,model:g.scene})).catch(e=>{console.warn('Tree asset could not load:',a.name,e);return null}))).then(items=>{
  items.filter(Boolean).forEach(v=>ready.push(v));
  if(!ready.length)return;
  for(let side of [-1,1])for(let i=0;i<18;i++){
   const entry=ready[(i+(side===1?1:0))%ready.length],tree=entry.model.clone(true);
   const bounds=new THREE.Box3().setFromObject(tree),size=bounds.getSize(new THREE.Vector3());
   const factor=entry.asset.height/Math.max(size.y,.01);
   tree.scale.setScalar(factor);
   const scaled=new THREE.Box3().setFromObject(tree);
   tree.position.y-=scaled.min.y;
   tree.position.x=side*(9+Math.random()*13);
   tree.position.z=-Math.random()*240;
   tree.rotation.y=Math.random()*Math.PI*2;
   tree.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true}});
   scene.add(tree);treeObjects.push(tree);
  }
 });
}
addRealTreeForest();
const van=new THREE.Group();scene.add(van);
function box(parent,size,color,pos,material=null){let m=new THREE.Mesh(new THREE.BoxGeometry(...size),material||mat(color));m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function tube(parent,a,b,r,color){const d=new THREE.Vector3(...b).sub(new THREE.Vector3(...a));const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),10),mat(color));m.position.copy(new THREE.Vector3(...a).add(new THREE.Vector3(...b)).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());parent.add(m);return m}
// Custom long-wheelbase Kenyan matatu body, sculpted from layered body panels.
const shellMat=mat(0x171522,.38),paintMat=mat(0x7a16a8,.32),chrome=mat(0xbac5d1,.22),glass= new THREE.MeshStandardMaterial({color:0x071b2b,metalness:.55,roughness:.16});
box(van,[2.18,1.42,3.82],0x171522,[0,1.02,0]);
box(van,[2.12,.34,3.7],0x7a16a8,[0,1.82,-.02]);
box(van,[2.05,.16,3.72],0x171522,[0,2.04,-.02]);
// Front windscreen and destination board
box(van,[1.82,.78,.055],0x06121c,[0,1.87,1.94],glass);
box(van,[1.72,.22,.09],0x080b12,[0,2.37,1.9]);
box(van,[1.52,.12,.035],0xffd52a,[0,2.38,1.96]);
box(van,[.9,.075,.035],0xf7f3e8,[0,2.38,1.99]);
// Front bumper, chrome grille, layered fascia
box(van,[2.16,.28,.22],0x090c12,[0,.48,1.96]);
box(van,[1.22,.46,.09],0x090d13,[0,.91,2.005]);
for(let y of [.73,.84,.95,1.06])box(van,[1.12,.035,.045],0xaeb9c5,[0,y,2.06]);
for(let x of [-.79,.79]){box(van,[.42,.27,.1],0x101820,[x,.91,2.02]);box(van,[.3,.12,.055],0x39dfff,[x,.94,2.09]);box(van,[.32,.045,.06],0xffffff,[x,.79,2.09]);}
box(van,[.9,.09,.08],0xff2c75,[0,.59,2.09]);
box(van,[.64,.16,.04],0x111820,[0,.35,2.09]);
// Rear door and tail-light treatment
box(van,[1.65,.9,.045],0x0a1019,[0,1.15,-1.94]);
for(let x of [-.88,.88]){box(van,[.2,.48,.09],0xff315b,[x,1.05,-1.99]);box(van,[.13,.18,.04],0xffd33e,[x,1.31,-2.04]);}
// Side windows, pillars and lower body skirts
for(let side of [-1,1]){
 box(van,[.045,.62,2.92],0x071522,[side*1.105,1.83,-.08],glass);
 for(let z of [-1.53,-.55,.42,1.32])box(van,[.065,.73,.075],0x21172c,[side*1.13,1.83,z]);
 box(van,[.08,.16,3.45],0x0a0b12,[side*1.12,.58,0]);
 box(van,[.1,.1,3.5],0x13dff2,[side*1.17,.5,0]);
 // side mirrors and wheel arches
 tube(van,[side*1.03,1.9,1.45],[side*1.48,2.13,1.48],.045,0x111820);
 box(van,[.13,.27,.24],0x111820,[side*1.48,2.15,1.48]);
}
// Wheels, chrome rims and hubs
for(let side of [-1,1])for(let z of [-1.2,1.2]){
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.24,24),mat(0x090a0d,.9));tire.rotation.z=Math.PI/2;tire.position.set(side*1.12,.48,z);tire.castShadow=true;van.add(tire);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.27,.27,.255,20),chrome);rim.rotation.z=Math.PI/2;rim.position.set(side*1.13,.48,z);van.add(rim);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.27,16),mat(0x252c35,.3));hub.rotation.z=Math.PI/2;hub.position.set(side*1.14,.48,z);van.add(hub);
 for(let k=0;k<8;k++){let a=k*Math.PI/4;let stud=new THREE.Mesh(new THREE.SphereGeometry(.035,8,8),mat(0xe8edf2));stud.position.set(side*1.27,.48+Math.sin(a)*.19,z+Math.cos(a)*.19);van.add(stud)}
}
// Individually designed airbrush-style side mural textures
function muralTexture(route){const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');
const g=x.createLinearGradient(0,0,1024,256);g.addColorStop(0,'#090d24');g.addColorStop(.48,'#47106d');g.addColorStop(1,'#071f36');x.fillStyle=g;x.fillRect(0,0,1024,256);
for(let i=0;i<65;i++){x.fillStyle=['#ff2d79','#00e5ff','#ffd52a','#8dff45'][i%4];x.globalAlpha=.35;x.beginPath();x.arc(Math.random()*1024,Math.random()*256,8+Math.random()*36,0,Math.PI*2);x.fill()}x.globalAlpha=1;
x.strokeStyle='#00eaff';x.lineWidth=9;x.strokeRect(12,12,1000,232);
x.fillStyle='#fff';x.font='900 76px sans-serif';x.shadowColor='#ff1680';x.shadowBlur=18;x.fillText('MA3 KENYA',38,105);
x.font='900 42px sans-serif';x.fillStyle='#ffd52a';x.fillText(route,42,166);
x.font='bold 28px sans-serif';x.fillStyle='#fff';x.fillText('NAIROBI • NGANYA CULTURE',42,213);
x.shadowBlur=0;x.fillStyle='#ff2d79';x.beginPath();x.moveTo(700,25);x.lineTo(890,25);x.lineTo(975,128);x.lineTo(850,228);x.lineTo(690,185);x.closePath();x.fill();
x.fillStyle='#081321';x.beginPath();x.arc(830,125,62,0,Math.PI*2);x.fill();x.fillStyle='#00eaff';x.font='900 52px sans-serif';x.fillText('254',780,143);
return new THREE.CanvasTexture(c)}
const mural=muralTexture('CBD • THIKA ROAD');
for(let side of [-1,1]){const art=new THREE.Mesh(new THREE.PlaneGeometry(3.35,.62),new THREE.MeshStandardMaterial({map:mural,roughness:.55,emissive:0x170526,emissiveIntensity:.35}));art.rotation.y=side*Math.PI/2;art.position.set(side*1.145,1.18,-.05);van.add(art)}
// Roof rack with a proper row of bass subwoofers
box(van,[1.82,.13,.62],0x080b10,[0,2.25,-.12]);
for(let x of [-.68,-.23,.23,.68]){const sub=new THREE.Mesh(new THREE.CylinderGeometry(.19,.2,.1,24),mat(0x020307));sub.position.set(x,2.37,-.12);van.add(sub);const cone=new THREE.Mesh(new THREE.CylinderGeometry(.135,.135,.035,24),mat(0x19dff3,.3));cone.position.set(x,2.435,-.12);van.add(cone);const cap=new THREE.Mesh(new THREE.CylinderGeometry(.055,.055,.04,16),mat(0xff2d79));cap.position.set(x,2.46,-.12);van.add(cap)}
// Roof spoiler, LED bars, light pods and exhaust-style trim
box(van,[2.15,.13,.22],0x11131b,[0,2.24,-1.68]);
for(let i=0;i<9;i++){let lamp=new THREE.Mesh(new THREE.BoxGeometry(.16,.1,.1),mat(i%2?0x00eaff:0xff2d79));lamp.position.set(-.8+i*.2,2.34,1.52);van.add(lamp)}
for(let side of [-1,1]){box(van,[.06,.055,3.5],0xff2d79,[side*1.19,2.08,0]);box(van,[.06,.055,3.5],0x00eaff,[side*1.19,.72,0])}
box(van,[.12,.13,.65],0xffd52a,[0,2.12,1.98]);
van.position.set(0,0,5);
const traffic=[],coins=[];
function spawnTraffic(){
 const g=new THREE.Group(),palette=[0xd51f45,0x087e91,0xe4b52a,0x252b38,0x6b2e91],c=palette[Math.floor(Math.random()*palette.length)];
 // Nairobi-style matatu traffic vans: high roof, passenger glazing, route board and bright livery.
 box(g,[1.92,1.42,3.72],c,[0,.96,0]);
 box(g,[1.82,.74,2.88],0x10232e,[0,1.91,-.12],glass);
 box(g,[1.55,.16,.08],0x090d13,[0,2.34,1.72]);
 box(g,[1.12,.1,.05],0xffd52a,[0,2.35,1.78]);
 box(g,[1.9,.2,.16],0x11151b,[0,.32,1.88]);
 box(g,[1.9,.18,.16],0x11151b,[0,.32,-1.88]);
 for(let side of [-1,1]){
  box(g,[.055,.62,2.55],0x071923,[side*.97,1.91,-.18],glass);
  for(let z of [-1.13,-.42,.34,1.02])box(g,[.075,.72,.07],0x20232b,[side*1,1.91,z]);
  box(g,[.09,.12,3.3],0xffd52a,[side*1,.78,0]);
  box(g,[.09,.08,3.3],0x00d9e8,[side*1,.66,0]);
  for(let z of [-1.25,1.25]){
   const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.18,16),mat(0x08090c));w.rotation.z=Math.PI/2;w.position.set(side*1,.39,z);g.add(w);
   const rim=new THREE.Mesh(new THREE.CylinderGeometry(.18,.18,.2,14),chrome);rim.rotation.z=Math.PI/2;rim.position.set(side*1.02,.39,z);g.add(rim);
  }
 }
 for(let x of [-.72,.72]){box(g,[.26,.2,.08],0xffe6a0,[x,.9,1.91]);box(g,[.22,.22,.08],0xff315b,[x,.9,-1.91]);}
 g.position.set([-3,0,3][Math.floor(Math.random()*3)],0,-105);scene.add(g);traffic.push(g);
}
function spawnCoin(){let m=new THREE.Mesh(new THREE.TorusGeometry(.48,.13,8,18),mat(0xffd33d,.3));m.position.set([-3,0,3][Math.floor(Math.random()*3)],1.25,-105);scene.add(m);coins.push(m)}
let active=false,over=false,speed=0,distance=0,cash=2500,steer=0,gas=false,brake=false,spawn=0,coinSpawn=3;
let nitro=100,score=0,combo=0,comboTimer=0,jumpTime=0,policeAlert=0,police=null,policeSiren=null,shake=0;
const ramps=[];
function makeRamp(z){const r=new THREE.Mesh(new THREE.BoxGeometry(3.2,.55,4),mat(0xff8a22));r.position.set((Math.random()-.5)*3,.2,z);r.rotation.x=-.16;scene.add(r);ramps.push(r);return r}
function makePolice(){
 const p=new THREE.Group();
 box(p,[2.02,.82,3.65],0x101820,[0,.72,0]);
 box(p,[1.65,.72,1.72],0x18364a,[0,1.43,-.12],glass);
 box(p,[1.8,.16,.72],0x101820,[0,1.92,-.1]);
 box(p,[1.9,.18,.16],0x151a20,[0,.35,.08]);
 for(let side of [-1,1]){
  for(let z of [-1.15,1.15]){
   const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.2,18),mat(0x08090c));w.rotation.z=Math.PI/2;w.position.set(side*1.03,.38,z);p.add(w);
   const hub=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.22,16),chrome);hub.rotation.z=Math.PI/2;hub.position.set(side*1.04,.38,z);p.add(hub);
  }
 }
 const red=box(p,[.62,.13,.16],0xff183d,[-.38,2.03,0]);
 const blue=box(p,[.62,.13,.16],0x16dfff,[.38,2.03,0]);
 p.userData.flash=[red,blue];p.position.set(0,0,25);scene.add(p);return p;
}
const $=s=>document.querySelector(s);function updateHud(){$('#speed').innerHTML=Math.round(speed*4)+' <small>KM/H</small>';$('#cash').textContent='KSh '+cash.toLocaleString('en-KE');$('#distance').textContent=Math.floor(distance)+' m';const sc=$('#score');if(sc)sc.textContent='SCORE '+score.toLocaleString('en-KE');const nb=$('#nitro');if(nb)nb.textContent='NITRO '+Math.round(nitro)+'%';const alert=$('#policeAlert');if(alert)alert.classList.toggle('show',policeAlert>0)}
function start(){active=true;over=false;speed=20;distance=0;score=0;combo=0;nitro=100;policeAlert=0;jumpTime=0;spawn=0;coinSpawn=2;van.position.y=0;van.position.x=0;if(police)scene.remove(police);police=null;ramps.splice(0).forEach(r=>scene.remove(r));traffic.splice(0).forEach(x=>scene.remove(x));coins.splice(0).forEach(x=>scene.remove(x));$('#start').classList.add('hidden');$('#end').classList.add('hidden');}
function crash(){active=false;over=true;$('#result').textContent='You drove '+Math.floor(distance)+' metres and earned KSh '+cash.toLocaleString('en-KE')+'.';$('#end').classList.remove('hidden')}
// Original synthesized Nganya-style bass beat (no copyrighted recording).
let audioCtx=null, musicOn=false, master=null, beatTimer=null;
function startMusic(){
 if(musicOn)return;
 const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
 audioCtx=audioCtx||new AC();audioCtx.resume();master=audioCtx.createGain();master.gain.value=.34;master.connect(audioCtx.destination);
 let step=0;const bass=[55,55,73.42,55,82.41,55,73.42,55],lead=[220,0,261.63,0,293.66,0,261.63,0];
 function tick(){if(!musicOn)return;const t=audioCtx.currentTime;
 const osc=audioCtx.createOscillator(),g=audioCtx.createGain();osc.type='sine';osc.frequency.setValueAtTime(bass[step%8],t);osc.frequency.exponentialRampToValueAtTime(38,t+.12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.8,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+.22);osc.connect(g);g.connect(master);osc.start(t);osc.stop(t+.23);
 if(step%2===0){const n=audioCtx.createBufferSource(),buf=audioCtx.createBuffer(1,audioCtx.sampleRate*.07,audioCtx.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length);n.buffer=buf;const ng=audioCtx.createGain();ng.gain.value=.16;n.connect(ng);ng.connect(master);n.start(t)}
 if(lead[step%8]){const o=audioCtx.createOscillator(),v=audioCtx.createGain();o.type='sawtooth';o.frequency.value=lead[step%8];v.gain.setValueAtTime(.0001,t);v.gain.linearRampToValueAtTime(.045,t+.02);v.gain.exponentialRampToValueAtTime(.0001,t+.13);o.connect(v);v.connect(master);o.start(t);o.stop(t+.14)}
 step++;beatTimer=setTimeout(tick,250)}
 musicOn=true;tick();$('#musicBtn').textContent='🔊 NGANYA MUSIC ON';
}
function stopMusic(){musicOn=false;clearTimeout(beatTimer);if(master)master.gain.setTargetAtTime(.0001,audioCtx.currentTime,.08);$('#musicBtn').textContent='🔇 MUSIC OFF'}
$('#musicBtn').onclick=()=>musicOn?stopMusic():startMusic();
$('#hornBtn').onclick=()=>{if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=new AC()}audioCtx.resume();const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='sawtooth';o.frequency.value=440;g.gain.value=.18;o.connect(g);g.connect(audioCtx.destination);o.start();o.frequency.setValueAtTime(520,audioCtx.currentTime+.18);o.stop(audioCtx.currentTime+.42)};
$('#startBtn').onclick=()=>{start();startMusic()};$('#againBtn').onclick=()=>{start();if(!musicOn)startMusic()};
let nitroHeld=false;hold('#nitroBtn',v=>nitroHeld=v);
document.querySelectorAll('[data-steer]').forEach(b=>{let v=Number(b.dataset.steer);b.addEventListener('pointerdown',e=>{e.preventDefault();steer=v});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>{if(steer===v)steer=0}))});
function hold(id,set){let b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();set(true)});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>set(false)))}hold('#gas',v=>gas=v);hold('#brake',v=>brake=v);
addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key))steer=-1;if(['ArrowRight','d','D'].includes(e.key))steer=1;if(['ArrowUp','w','W'].includes(e.key))gas=true;if(['ArrowDown','s','S'].includes(e.key))brake=true});addEventListener('keyup',e=>{if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key))steer=0;if(['ArrowUp','w','W'].includes(e.key))gas=false;if(['ArrowDown','s','S'].includes(e.key))brake=false});
const clock=new THREE.Clock();function loop(){requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04);if(active){const boosting=nitroHeld&&nitro>0;if(boosting){nitro=Math.max(0,nitro-34*dt);speed=THREE.MathUtils.clamp(speed+27*dt,10,68);score+=Math.floor(18*dt)}else nitro=Math.min(100,nitro+7*dt);speed=THREE.MathUtils.clamp(speed+(gas?13:0)-(brake?24:0)-(!gas?2:0),10,boosting?68:48);distance+=speed*dt*.75;score+=Math.floor(speed*dt*.35);cash+=Math.floor(speed*dt*.05);van.position.x=THREE.MathUtils.clamp(van.position.x+steer*7*dt,-4,4);van.rotation.z=THREE.MathUtils.lerp(van.rotation.z,-steer*.13,dt*5);camera.position.x=THREE.MathUtils.lerp(camera.position.x,van.position.x*.3,dt*2);for(let d of dashes){d.position.z+=speed*dt;if(d.position.z>12)d.position.z=-238}for(const tree of treeObjects){tree.position.z+=speed*dt*.8;if(tree.position.z>18){tree.position.z=-225-Math.random()*20;tree.position.x=(Math.random()<.5?-1:1)*(9+Math.random()*13);}}spawn-=dt;coinSpawn-=dt;if(spawn<=0){spawnTraffic();spawn=1.15+Math.random()*.7}if(coinSpawn<=0){spawnCoin();coinSpawn=2.5+Math.random()*2}if(distance>110&&!police){police=makePolice();policeAlert=1}if(Math.floor(distance/180)>ramps.length&&ramps.length<8)makeRamp(-115);for(let a of traffic){a.position.z+=speed*dt*.8;if(a.position.z>14){scene.remove(a);traffic.splice(traffic.indexOf(a),1);cash+=35;continue}if(Math.abs(a.position.z-van.position.z)<2.5&&Math.abs(a.position.x-van.position.x)<1.65&&van.position.y<.8){shake=.35;score=Math.max(0,score-250);crash();break}}for(let r of ramps){r.position.z+=speed*dt*.8;if(r.position.z>14){scene.remove(r);ramps.splice(ramps.indexOf(r),1);continue}if(Math.abs(r.position.z-van.position.z)<2.4&&Math.abs(r.position.x-van.position.x)<2&&jumpTime<=0){jumpTime=1.05;score+=500;cash+=100;combo++;comboTimer=3;}}if(jumpTime>0){jumpTime-=dt;van.position.y=Math.sin((1.05-jumpTime)/1.05*Math.PI)*2.5}else van.position.y=THREE.MathUtils.lerp(van.position.y,0,dt*8);if(comboTimer>0)comboTimer-=dt;else combo=0;if(police){police.position.z=THREE.MathUtils.lerp(police.position.z,van.position.z+2.8,dt*.24);police.position.x=THREE.MathUtils.lerp(police.position.x,van.position.x+Math.sin(distance*.025)*.7,dt*.5);const flashOn=Math.floor(performance.now()/180)%2===0;police.userData.flash[0].material.color.setHex(flashOn?0xff183d:0x35101a);police.userData.flash[1].material.color.setHex(flashOn?0x12334a:0x16dfff);policeAlert=1;if(Math.abs(police.position.z-van.position.z)<3.2&&speed<14){crash();}}for(let c of coins){c.position.z+=speed*dt*.8;c.rotation.y+=dt*3;if(c.position.z>14){scene.remove(c);coins.splice(coins.indexOf(c),1);continue}if(Math.abs(c.position.z-van.position.z)<2&&Math.abs(c.position.x-van.position.x)<1.5){cash+=150;score+=250*(1+combo);combo++;comboTimer=3;nitro=Math.min(100,nitro+12);scene.remove(c);coins.splice(coins.indexOf(c),1)}}updateHud()}renderer.render(scene,camera)}loop();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
