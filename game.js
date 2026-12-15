import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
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
// layered green hills and forest silhouettes
for(let side of [-1,1]){for(let i=0;i<22;i++){let z=-i*11-8,x=side*(12+Math.random()*35),h=8+Math.random()*19;let hill=new THREE.Mesh(new THREE.ConeGeometry(8+Math.random()*8,h,5),mat([0x496b59,0x5f795e,0x71816b][i%3]));hill.position.set(x,h/2-1,z);hill.rotation.z=(Math.random()-.5)*.18;scene.add(hill)}for(let i=0;i<60;i++){let z=Math.random()*-240,x=side*(8+Math.random()*13),h=2+Math.random()*2;let trunk=new THREE.Mesh(new THREE.CylinderGeometry(.15,.25,1.6,6),mat(0x55402d));trunk.position.set(x,.8,z);scene.add(trunk);let crown=new THREE.Mesh(new THREE.IcosahedronGeometry(h,1),mat([0x174a35,0x286342,0x386f45][i%3]));crown.position.set(x,2.4,z);scene.add(crown)}}
const van=new THREE.Group();scene.add(van);function box(parent,size,color,pos){let m=new THREE.Mesh(new THREE.BoxGeometry(...size),mat(color));m.position.set(...pos);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
box(van,[2.05,1.15,3.6],0xf2b51c,[0,1.1,0]);box(van,[1.82,.78,1.85],0x142b39,[0,1.92,-.25]);box(van,[1.9,.13,.12],0x111820,[0,.57,1.83]);box(van,[1.9,.13,.12],0x111820,[0,.57,-1.83]);for(let x of [-1.02,1.02])for(let z of [-1.15,1.15]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.22,16),mat(0x101215));w.rotation.z=Math.PI/2;w.position.set(x,.48,z);van.add(w)}
box(van,[.9,.1,.12],0xffe8a1,[0,1.3,-1.84]);
// Nganya styling: loud roof sound system, LED strips, custom graphics and route board
box(van,[1.7,.12,.38],0x11151b,[0,2.38,-.25]);
for(let x of [-.62,-.2,.2,.62]){let sp=new THREE.Mesh(new THREE.CylinderGeometry(.16,.16,.12,16),mat(0x050608));sp.rotation.x=Math.PI/2;sp.position.set(x,2.48,-.25);van.add(sp);let cone=new THREE.Mesh(new THREE.CylinderGeometry(.105,.105,.025,16),mat(0x13d9e8));cone.rotation.x=Math.PI/2;cone.position.set(x,2.48,-.18);van.add(cone)}
for(let x of [-.94,.94]){box(van,[.055,.09,2.6],0x11d9e8,[x,1.53,0]);box(van,[.06,.06,.65],0xff2d79,[x,2.02,-.25])}
box(van,[1.45,.18,.08],0x090d12,[0,2.13,1.02]);
box(van,[1.25,.12,.04],0xff2d79,[0,2.15,1.07]);
box(van,[.75,.22,.08],0x10151c,[0,2.05,-1.03]);
box(van,[.68,.1,.04],0xffd52a,[0,2.07,-1.08]);
// colourful side graffiti panels
for(let side of [-1,1]){
 box(van,[.025,.3,1.45],0x11131b,[side*1.04,1.18,-.1]);
 box(van,[.035,.11,1.25],0xff2d79,[side*1.06,1.2,-.1]);
 box(van,[.035,.09,.75],0x16d9e8,[side*1.065,1.43,-.15]);
}
van.position.set(0,0,5);
const traffic=[],coins=[];function spawnTraffic(){let g=new THREE.Group(),c=[0xd94b3d,0x267bb5,0xe2e5e5,0x252b30][Math.floor(Math.random()*4)];box(g,[1.9,1.15,3.4],c,[0,.95,0]);box(g,[1.5,.65,1.6],0x1b303c,[0,1.65,-.15]);g.position.set([-3,0,3][Math.floor(Math.random()*3)],0,-105);scene.add(g);traffic.push(g)}
function spawnCoin(){let m=new THREE.Mesh(new THREE.TorusGeometry(.48,.13,8,18),mat(0xffd33d,.3));m.position.set([-3,0,3][Math.floor(Math.random()*3)],1.25,-105);scene.add(m);coins.push(m)}
let active=false,over=false,speed=0,distance=0,cash=2500,steer=0,gas=false,brake=false,spawn=0,coinSpawn=3;
const $=s=>document.querySelector(s);function updateHud(){$('#speed').innerHTML=Math.round(speed*4)+' <small>KM/H</small>';$('#cash').textContent='KSh '+cash.toLocaleString('en-KE');$('#distance').textContent=Math.floor(distance)+' m'}
function start(){active=true;over=false;speed=20;distance=0;spawn=0;coinSpawn=2;van.position.x=0;traffic.splice(0).forEach(x=>scene.remove(x));coins.splice(0).forEach(x=>scene.remove(x));$('#start').classList.add('hidden');$('#end').classList.add('hidden');}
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
document.querySelectorAll('[data-steer]').forEach(b=>{let v=Number(b.dataset.steer);b.addEventListener('pointerdown',e=>{e.preventDefault();steer=v});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>{if(steer===v)steer=0}))});
function hold(id,set){let b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();set(true)});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>set(false)))}hold('#gas',v=>gas=v);hold('#brake',v=>brake=v);
addEventListener('keydown',e=>{if(['ArrowLeft','a','A'].includes(e.key))steer=-1;if(['ArrowRight','d','D'].includes(e.key))steer=1;if(['ArrowUp','w','W'].includes(e.key))gas=true;if(['ArrowDown','s','S'].includes(e.key))brake=true});addEventListener('keyup',e=>{if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key))steer=0;if(['ArrowUp','w','W'].includes(e.key))gas=false;if(['ArrowDown','s','S'].includes(e.key))brake=false});
const clock=new THREE.Clock();function loop(){requestAnimationFrame(loop);let dt=Math.min(clock.getDelta(),.04);if(active){speed=THREE.MathUtils.clamp(speed+(gas?13:0)-(brake?24:0)-(!gas?2:0),10,48);distance+=speed*dt*.75;cash+=Math.floor(speed*dt*.05);van.position.x=THREE.MathUtils.clamp(van.position.x+steer*7*dt,-4,4);van.rotation.z=THREE.MathUtils.lerp(van.rotation.z,-steer*.13,dt*5);camera.position.x=THREE.MathUtils.lerp(camera.position.x,van.position.x*.3,dt*2);for(let d of dashes){d.position.z+=speed*dt;if(d.position.z>12)d.position.z=-238}spawn-=dt;coinSpawn-=dt;if(spawn<=0){spawnTraffic();spawn=1.35+Math.random()*.7}if(coinSpawn<=0){spawnCoin();coinSpawn=3+Math.random()*2}for(let a of traffic){a.position.z+=speed*dt*.8;if(a.position.z>14){scene.remove(a);traffic.splice(traffic.indexOf(a),1);cash+=35;continue}if(Math.abs(a.position.z-van.position.z)<2.5&&Math.abs(a.position.x-van.position.x)<1.65){crash();break}}for(let c of coins){c.position.z+=speed*dt*.8;c.rotation.y+=dt*3;if(c.position.z>14){scene.remove(c);coins.splice(coins.indexOf(c),1);continue}if(Math.abs(c.position.z-van.position.z)<2&&Math.abs(c.position.x-van.position.x)<1.5){cash+=150;scene.remove(c);coins.splice(coins.indexOf(c),1)}}updateHud()}renderer.render(scene,camera)}loop();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
