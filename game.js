import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// Register START before scene setup so an optional asset failure cannot
// leave the opening screen without a response.
let ma3StartRequested = false;
document.addEventListener('click', event => {
  if (event.target?.closest?.('#startBtn')) {
    ma3StartRequested = true;
    if (typeof window.__ma3StartGame === 'function') window.__ma3StartGame();
  }
});
const mount=document.querySelector('#game');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x8eb6c7);scene.fog=new THREE.Fog(0x9db8b5,45,180);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,400);camera.position.set(0,5.6,12);camera.lookAt(0,1,-8);
// Stage 2 camera system: chase, driver cockpit and bonnet viewpoints.
let cameraMode='chase';
function cycleCamera(){cameraMode=cameraMode==='chase'?'cockpit':cameraMode==='cockpit'?'bonnet':'chase';const b=document.querySelector('#cameraBtn');if(b)b.textContent='CAM: '+cameraMode.toUpperCase();}
const cameraButton=document.querySelector('#cameraBtn');if(cameraButton)cameraButton.addEventListener('click',cycleCamera);
const isLowEnd=/Android|iPhone|iPad/i.test(navigator.userAgent)||innerWidth<760;const renderer=new THREE.WebGLRenderer({antialias:!isLowEnd,powerPreference:'high-performance',alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio,isLowEnd?1.15:1.6));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=!isLowEnd;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;mount.appendChild(renderer.domElement);
scene.add(new THREE.HemisphereLight(0xd9f0ff,0x45523a,2));const sun=new THREE.DirectionalLight(0xffedc7,2.3);sun.position.set(-15,25,12);sun.castShadow=!isLowEnd;if(!isLowEnd){sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.near=1;sun.shadow.camera.far=90;}scene.add(sun);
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
const treeAssets=[
 {name:'Savanna Acacia',url:'https://cdn.mint.gg/owned-artifacts/f9b082a572ffa7d55c2d518368399ddf94b98333af10cb5d70a3b615470254a5',height:8},
 {name:'Eucalyptus',url:'https://cdn.mint.gg/owned-artifacts/0c9c1675458a26903928c8f747cae7e6d2fad0590261fd522e08ad9da140c621',height:7},
 {name:'Neem',url:'https://cdn.mint.gg/owned-artifacts/5d8006672d3596e00f57c4893ca69933ef1098274f559b4ef8267489a3dad706',height:6.5}
];
async function addRealTreeForest(){
 const ready=[];
 try {
  // Load decorative tree models independently from the driving game.
  const { GLTFLoader } = await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const treeLoader = new GLTFLoader();
  const items = await Promise.all(treeAssets.map(a=>treeLoader.loadAsync(a.url).then(g=>({asset:a,model:g.scene})).catch(e=>{console.warn('Tree asset could not load:',a.name,e);return null})));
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
 } catch(error) { console.warn('Optional tree models unavailable; using built-in scenery.', error); }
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
// Sloped panoramic windscreen and proper Isuzu-style front cab profile.
function quadPanel(parent,points,material){
 const geo=new THREE.BufferGeometry();
 geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
 geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
 const mesh=new THREE.Mesh(geo,material);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
}
quadPanel(van,[[-.91,1.36,1.985],[.91,1.36,1.985],[.88,2.19,1.59],[-.88,2.19,1.59]],glass);
for(let x of [-.94,.94])tube(van,[x,1.34,1.98],[x*.94,2.22,1.57],.045,0x171b25);
box(van,[1.82,.12,.09],0x171b25,[0,2.23,1.58]);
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
// Authentic front-cab details: twin wipers, lower cowl, badge and deep bumper.
for(let side of [-1,1]){
 const wiper=box(van,[.62,.025,.035],0x111820,[side*.36,1.48,1.91]);
 wiper.rotation.z=side*.12;
 box(van,[.34,.045,.045],0xd8e2e8,[side*.78,1.18,2.02]);
}
box(van,[.38,.12,.07],0x9ca8b5,[0,1.24,2.015]);
box(van,[.18,.12,.045],0x171b25,[0,1.24,2.06]);
for(let x of [-.95,.95]){
 box(van,[.12,.3,.18],0x111820,[x,1.72,1.62]);
 box(van,[.16,.07,.28],0x090d13,[x*1.08,1.82,1.55]);
}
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
// Four detailed wheel assemblies, grouped so the tyres visibly rotate while driving.
const rollingWheels=[];
for(let side of [-1,1])for(let z of [-1.2,1.2]){
 const wheel=new THREE.Group();wheel.position.set(side*1.12,.48,z);van.add(wheel);rollingWheels.push(wheel);
 const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.24,32),mat(0x090a0d,.94));tire.rotation.z=Math.PI/2;tire.castShadow=true;wheel.add(tire);
 const rim=new THREE.Mesh(new THREE.CylinderGeometry(.285,.285,.255,24),chrome);rim.rotation.z=Math.PI/2;wheel.add(rim);
 const inner=new THREE.Mesh(new THREE.CylinderGeometry(.205,.205,.27,24),mat(0x343d49,.28));inner.rotation.z=Math.PI/2;wheel.add(inner);
 const hub=new THREE.Mesh(new THREE.CylinderGeometry(.11,.11,.29,20),mat(0x151b24,.24));hub.rotation.z=Math.PI/2;wheel.add(hub);
 for(let k=0;k<10;k++){const ang=k*Math.PI/5;const stud=new THREE.Mesh(new THREE.SphereGeometry(.035,10,8),chrome);stud.position.set(side*.145,Math.sin(ang)*.22,Math.cos(ang)*.22);wheel.add(stud)}
 for(let k=0;k<8;k++){const ang=k*Math.PI/4;const spoke=box(wheel,[.045,.24,.035],0xd9e2eb,[side*.15,Math.sin(ang)*.13,Math.cos(ang)*.13]);spoke.rotation.x=-ang}
}
// Distinct passenger-window divisions, sliding-door seams and lower step rails.
for(let side of [-1,1]){
 for(let z of [-1.35,-.45,.48,1.25]){
  box(van,[.035,.56,.035],0x9ca8b5,[side*1.13,1.84,z]);
  box(van,[.045,.045,.78],0x171b25,[side*1.14,2.17,z-.02]);
 }
 // Door outline, handle and wheel-arch trim make the side read as a real minibus body.
 for(let z of [-.18,.92])box(van,[.035,.72,.035],0x0b1018,[side*1.145,1.12,z]);
 box(van,[.045,.045,.2],0xe2e8ee,[side*1.16,1.42,.7]);
 box(van,[.12,.08,3.35],0xb8c2cc,[side*1.18,.43,0]);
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
// Cabin floor, trim and passenger compartment details.
box(van,[1.88,.12,3.48],0x171a22,[0,.48,-.05]);
box(van,[.18,.16,2.95],0x292631,[0,.61,-.12]); // centre aisle
// Kenyan right-hand-drive cockpit: dashboard, instrument cluster and steering wheel.
box(van,[1.92,.28,.48],0x11151e,[0,1.36,1.34]);
box(van,[.78,.22,.12],0x303846,[.48,1.55,1.17]);
box(van,[.48,.12,.06],0x07101b,[.48,1.68,1.14]);
for(let i=0;i<3;i++){const dial=new THREE.Mesh(new THREE.CircleGeometry(.065,20),mat(i===1?0x00dff4:0xffd34d,.3));dial.position.set(.25+i*.22,1.57,1.235);van.add(dial)}
const steering=new THREE.Group();steering.position.set(.57,1.48,1.12);van.add(steering);
const steeringRing=new THREE.Mesh(new THREE.TorusGeometry(.24,.035,10,32),mat(0x11151b,.25));steeringRing.rotation.x=0;steering.add(steeringRing);
box(steering,[.06,.38,.045],0x9ca8b5,[0,0,0]);
const steeringHub=new THREE.Mesh(new THREE.CylinderGeometry(.075,.075,.07,16),chrome);steeringHub.rotation.x=Math.PI/2;steeringHub.position.z=.015;steering.add(steeringHub);
const frontWheelAssemblies=rollingWheels.filter((_,i)=>i%2===1);
let importedFrontWheelPivots=[];
// Driver and passenger seats with cushions, backs and headrests.
function cabinSeat(x,z,colour=0x292532){
 const seat=new THREE.Group();seat.position.set(x,0,z);van.add(seat);
 box(seat,[.62,.16,.68],colour,[0,.72,0]);
 box(seat,[.62,.78,.18],colour,[0,1.13,-.22]);
 box(seat,[.48,.2,.12],0x11151d,[0,1.62,-.22]);
 box(seat,[.12,.08,.55],0xaaaebb,[0,.59,0]);
 for(let sx of [-.27,.27])box(seat,[.055,.46,.055],0x9ca8b5,[sx,.35,-.18]);
 return seat;
}
cabinSeat(.56,.72,0x252532); // driver
for(let row=0;row<3;row++)for(let x of [-.52,.48])cabinSeat(x,-.05-row*.88,row%2?0x38233f:0x202d3b);
// Inner roof lighting and cabin speaker panels, visible through the glazing.
box(van,[1.82,.09,2.92],0x10131c,[0,2.02,-.08]);
for(let x of [-.62,-.2,.2,.62]){
 const speaker=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.055,20),mat(0x05070b));speaker.position.set(x,1.96,-.6);van.add(speaker);
 const cone=new THREE.Mesh(new THREE.CylinderGeometry(.085,.085,.025,20),mat(0x14dff2,.25));cone.position.set(x,1.92,-.6);van.add(cone);
}
for(let side of [-1,1]){
 for(let z of [-1.35,-.4,.55,1.35]){
  const strip=new THREE.Mesh(new THREE.BoxGeometry(.025,.035,.5),mat(side===1?0xff2d79:0x00dff4,.25));
  strip.position.set(side*.91,1.48,z);van.add(strip);
 }
}
// Headlamps with actual light sources and chrome surrounds.
for(let x of [-.78,.78]){
 const lamp=box(van,[.34,.18,.08],0xe8f5ff,[x,.93,2.11]);
 const glow=new THREE.PointLight(0xcdeeff,.65,13);glow.position.set(x,.96,2.3);van.add(glow);
}


// Load the creator-supplied Kenyan Bus/Nganya GLB scene. Procedural vehicle remains
// a safe fallback until the complete scene.gltf + scene.bin pair is present.
let importedNganya=null;
window.__MA3_NGANYA__={status:'loading'};
async function loadCreatorNganya(){
 const assetUrl=new URL('./assets/kenyan-bus/scene.gltf',import.meta.url).href;
 try{
  const {GLTFLoader}=await import('https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js');
  const loader=new GLTFLoader();
  loader.setCrossOrigin('anonymous');
  const gltf=await loader.loadAsync(assetUrl);
  if(!gltf.scene) throw new Error('The glTF file loaded but contains no scene.');
  const source=gltf.scene;
  // Remove detached Sketchfab export helpers wherever they occur in the hierarchy.
  const helpers=[];
  source.traverse(o=>{
   if(o!==source && /^(Plane(?:\.|$)|Circle$)/i.test(o.name||'')) helpers.push(o);
  });
  helpers.forEach(o=>o.parent?.remove(o));

  const vehicleRoot=new THREE.Group();
  vehicleRoot.add(source);
  vehicleRoot.updateMatrixWorld(true);
  let bounds=new THREE.Box3().setFromObject(vehicleRoot);
  let size=bounds.getSize(new THREE.Vector3());
  if(!Number.isFinite(size.x+size.y+size.z)||size.x<.01||size.y<.01||size.z<.01){
   throw new Error('Nganya model has invalid dimensions: '+size.toArray().join(','));
  }

  // Make the longest horizontal dimension the vehicle's length (game Z axis).
  // This avoids accidentally presenting a side-on or oversized imported model.
  if(size.x>size.z){
   source.rotation.y+=Math.PI/2;
   vehicleRoot.updateMatrixWorld(true);
   bounds.setFromObject(vehicleRoot);
   size=bounds.getSize(new THREE.Vector3());
  }

  // Fit the imported asset to real minibus proportions. The source export is
  // unusually narrow and low, so a measured XYZ fit prevents a car-like result.
  const target={length:4.55,width:2.05,height:2.35};
  const fitScale=new THREE.Vector3(target.width/size.x,target.height/size.y,target.length/size.z);
  if(!Number.isFinite(fitScale.x+fitScale.y+fitScale.z)||fitScale.x<=0||fitScale.y<=0||fitScale.z<=0) throw new Error('Unable to calculate safe Nganya dimensions.');
  vehicleRoot.scale.copy(fitScale);
  vehicleRoot.updateMatrixWorld(true);
  bounds.setFromObject(vehicleRoot);
  const center=bounds.getCenter(new THREE.Vector3());
  vehicleRoot.position.set(-center.x,-bounds.min.y,-center.z);

  // Finish the imported materials for a consistent, readable vehicle under
  // both desktop and low-end Android lighting.
  source.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=true;
   o.receiveShadow=true;
   const originals=Array.isArray(o.material)?o.material:[o.material];
   const finished=originals.map(original=>{
    if(!original)return original;
    const m=original.clone();
    const label=((o.name||'')+' '+(original.name||'')).toLowerCase();
    if(/tyre|tire|rubber|black/.test(label)){
     m.color.set(0x101116);m.roughness=.94;m.metalness=0;
    }else if(/window|glass|windscreen/.test(label)){
     m.color.set(0x18364d);
     m.metalness=.32;
     m.roughness=.2;
     m.transparent=false;
     m.opacity=1;
    }else if(/bus body|body_lights|lights_0|\\bpaint\\b|\\bbody\\b/.test(label)){
     m.color.set(0x68109b);m.metalness=.38;m.roughness=.3;
     if('clearcoat' in m){m.clearcoat=.75;m.clearcoatRoughness=.24;}
    }else if(/head.?light|light|ligt/.test(label)){
     m.color.set(0xe8f5ff);
     m.emissive.set(0x8bbbd4);
     m.emissiveIntensity=.28;
     m.metalness=.12;
     m.roughness=.24;
    }else if(/chrome|metal|rim|grille/.test(label)){
     m.color.set(0xb8c5d2);
     m.metalness=.72;
     m.roughness=.28;
    }else if(/seat|interior|dashboard/.test(label)){
     m.color.set(0x211b2b);
     m.roughness=.76;
    }
    m.side=THREE.DoubleSide;
    m.needsUpdate=true;
    return m;
   });
   o.material=Array.isArray(o.material)?finished:finished[0];
  });

  // Find tyre meshes by their actual node names. Keep the original game wheels
  // if the asset has no suitable four-wheel set rather than rotating random parts.
  const tyreNodes=[];
  source.traverse(o=>{if(o.isMesh&&/tyre|tire/i.test(o.name||''))tyreNodes.push(o);});
  van.children.forEach(o=>{o.visible=false;});
  van.add(vehicleRoot);
  importedNganya=vehicleRoot;
  if(tyreNodes.length>=4){
   rollingWheels.length=0;
   tyreNodes.slice(0,4).forEach(o=>rollingWheels.push(o));
   importedFrontWheelPivots=tyreNodes.filter(o=>/front/i.test(o.name||'')).map(o=>o.parent).filter(Boolean);
  }
  van.userData.usesImportedNganya=true;
  const finalSize=bounds.getSize(new THREE.Vector3());
  window.__MA3_NGANYA__={status:'loaded',tyres:tyreNodes.length,frontSteeringPivots:importedFrontWheelPivots.length,dimensions:finalSize.toArray(),removedExportHelpers:helpers.length};
  console.info('REAL KENYAN NGANYA LOADED',{
   url:assetUrl,tyres:tyreNodes.length,
   fittedDimensions:finalSize.toArray(),removedExportHelpers:helpers.length,
   frontSteeringPivots:importedFrontWheelPivots.length,
   frontSteeringPivotsCount:importedFrontWheelPivots.length
  });
  window.dispatchEvent(new CustomEvent('ma3:nganya-loaded',{
   detail:{tyres:tyreNodes.length,dimensions:finalSize.toArray()}
  }));
 }catch(error){
  console.error('REAL NGANYA MODEL FAILED TO LOAD:',assetUrl,error);
  van.userData.usesImportedNganya=false;
  window.__MA3_NGANYA__={status:'failed',message:String(error)};
  window.dispatchEvent(new CustomEvent('ma3:nganya-load-failed',{
   detail:{url:assetUrl,message:String(error)}
  }));
 }
}loadCreatorNganya();

const traffic=[],coins=[];

// MA3 career progression: saved locally on this device, with no real-money economy.
const ROUTES={
 nairobi:{name:'NAIROBI CBD RUN',goal:1200,fog:0x8b9fa6,sky:0x9dbbc8,road:0x30383c},
 rift:{name:'RIFT VALLEY HIGHWAY',goal:1450,fog:0xa9b6ae,sky:0xb7cbd0,road:0x343a3c},
 forest:{name:'ABERDARE FOREST ROAD',goal:1100,fog:0x607d70,sky:0x789b91,road:0x293431}
};
const careerKey='ma3kenya_career_v1';
let career={bank:0,best:0,clears:0};
try{career={...career,...JSON.parse(localStorage.getItem(careerKey)||'{}')}}catch(e){}
let selectedRoute='nairobi',selectedLivery='purple',selectedMode='classic',routeGoal=1200,routeProps=[];
const liveries={purple:0x7a16a8,red:0xb71935,blue:0x087f9b,gold:0xa77912};
function saveCareer(){try{localStorage.setItem(careerKey,JSON.stringify(career))}catch(e){}}
function refreshCareerMenu(){
 const ids={bankedPoints:career.bank,bestScore:career.best,routesCleared:career.clears};
 Object.entries(ids).forEach(([id,v])=>{const el=document.getElementById(id);if(el)el.textContent=Number(v).toLocaleString('en-KE')});
 const sel=document.getElementById('liveryChoice');if(sel){[...sel.options].forEach(o=>{const cost={purple:0,red:2500,blue:6000,gold:12000}[o.value]||0;const unlocked=career.bank>=cost;o.disabled=!unlocked;if(!unlocked)o.textContent=o.textContent.replace(/ · LOCKED.*$/,'')+' · LOCKED '+cost.toLocaleString('en-KE')+' PTS';});if(sel.selectedOptions[0]?.disabled)sel.value='purple';}
}
function applyLivery(){
 const colour=liveries[selectedLivery]||liveries.purple;
 van.traverse(o=>{if(o.isMesh&&o.material?.color){const old=o.material.color.getHex();if(old===0x7a16a8||Object.values(liveries).includes(old))o.material.color.setHex(colour);}});
}
function clearRouteProps(){routeProps.forEach(o=>scene.remove(o));routeProps=[];}
function buildRoute(){
 clearRouteProps();
 const route=ROUTES[selectedRoute]||ROUTES.nairobi;
 scene.background.setHex(route.sky);scene.fog.color.setHex(route.fog);road.material.color.setHex(route.road);
 const addProp=o=>{scene.add(o);routeProps.push(o);return o};
 const signTexture=(title,sub,background='#092b37',accent='#ffd12b')=>{
  const c=document.createElement('canvas');c.width=768;c.height=192;const g=c.getContext('2d');
  g.fillStyle=background;g.fillRect(0,0,768,192);g.strokeStyle=accent;g.lineWidth=12;g.strokeRect(8,8,752,176);
  g.fillStyle=accent;g.font='900 58px sans-serif';g.textAlign='center';g.fillText(title,384,82);
  g.fillStyle='#fff';g.font='bold 30px sans-serif';g.fillText(sub,384,137);
  return new THREE.CanvasTexture(c);
 };
 // Route-specific landscape: Nairobi's dense skyline, Rift escarpments, or Aberdare forest.
 if(selectedRoute==='nairobi'){
  const palettes=[0x465563,0x69727a,0x344b58,0x806f60,0x45505e];
  for(let side of [-1,1])for(let i=0;i<13;i++){
   const h=10+Math.random()*20,w=5+Math.random()*4,d=5+Math.random()*3;
   const b=new THREE.Group(),colour=palettes[i%palettes.length];
   box(b,[w,h,d],colour,[0,h/2,0]);
   box(b,[w+.16,.22,d+.16],0x26313a,[0,h+.11,0]);
   // Repeated glazed office windows and floor bands make a recognizable CBD street canyon.
   for(let y=1.5;y<h-1;y+=2.35){
    box(b,[w+.025,.09,d+.04],0x25333c,[0,y,0]);
    for(let x=-w/2+.72;x<w/2-.35;x+=1.12){
     box(b,[.62,1.05,.055],i%3===0?0x9bcbd0:0x70a5b5,[x,y+.62,d/2+.035]);
     box(b,[.66,.055,.075],0xe2d4ad,[x,y+1.18,d/2+.06]);
    }
   }
   // Shopfronts, awnings and rooftop water tanks.
   box(b,[w*.72,1.25,.09],0x172b35,[0,.72,d/2+.08]);
   box(b,[w*.78,.18,.55],i%2?0xb72e45:0xe1b52c,[0,1.55,d/2+.25]);
   const tank=new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,.9,12),mat(0x263b48));tank.position.set(w*.27,h+.65,0);b.add(tank);
   b.position.set(side*(11+Math.random()*4),0,-i*18-18);addProp(b);
  }
  // Small Nairobi kiosks and roadside advertising, kept outside the carriageway.
  for(let side of [-1,1])for(let i=0;i<5;i++){
   const k=new THREE.Group();
   box(k,[2.8,1.9,2.1],0x8a6844,[0,.95,0]);
   box(k,[3,.16,2.3],i%2?0x087e91:0xb72e45,[0,2,0]);
   box(k,[2.3,.8,.08],0x172b35,[0,1.18,1.08]);
   box(k,[2.95,.12,2.35],0x292d32,[0,2.12,0]);
   const label=new THREE.Mesh(new THREE.PlaneGeometry(2.3,.48),new THREE.MeshBasicMaterial({map:signTexture(i%2?'M-PESA • SHOP':'KIBANDA','KARIBU','#092b37')}));label.position.set(0,1.72,1.14);k.add(label);
   k.position.set(side*(8.4+Math.random()*2),0,-i*43-34);addProp(k);
  }
 }else{
  // Distant layered hills and mountains give the highway a proper Kenyan landscape.
  for(let side of [-1,1])for(let i=0;i<18;i++){
   const hill=new THREE.Mesh(new THREE.ConeGeometry(10+Math.random()*13,14+Math.random()*24,7),mat(selectedRoute==='forest'?[0x315b43,0x45694b,0x587454][i%3]:[0x647b70,0x829184,0x9b9a7c][i%3]));
   hill.position.set(side*(22+Math.random()*34),5+Math.random()*5,-i*17-22);hill.rotation.z=(Math.random()-.5)*.15;addProp(hill);
  }
  for(let side of [-1,1])for(let i=0;i<27;i++){
   const tree=new THREE.Group(),forest=selectedRoute==='forest';
   const height=forest?8+Math.random()*5:5+Math.random()*3;
   const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.18,.32,height*.48,8),mat(forest?0x493c2c:0x5b4930));trunk.position.y=height*.24;tree.add(trunk);
   if(forest){
    for(let layer=0;layer<3;layer++){
     const crown=new THREE.Mesh(new THREE.SphereGeometry(2.1-layer*.22,9,7),mat([0x174c38,0x286346,0x315b43][(i+layer)%3]));
     crown.scale.set(1,1.25,.9);crown.position.set((Math.random()-.5)*.7,height*.48+layer*1.35,0);tree.add(crown);
    }
   }else{
    const crown=new THREE.Mesh(new THREE.SphereGeometry(2.5,9,7),mat(i%2?0x647d48:0x7a8954));crown.scale.set(1.5,.55,1.25);crown.position.y=height*.72;tree.add(crown);
    for(let branch of [-1,1]){const limb=new THREE.Mesh(new THREE.CylinderGeometry(.055,.1,2.4,6),mat(0x5b4930));limb.position.set(branch*.8,height*.55,0);limb.rotation.z=branch*.55;tree.add(limb)}
   }
   tree.position.set(side*(9+Math.random()*13),0,-i*9-12);addProp(tree);
  }
 }
 // Kenyan road furniture: lamp posts, utility poles, guardrails, bus stops and route signs.
 for(let side of [-1,1]){
  for(let i=0;i<9;i++){
   const z=-i*31-18,pole=new THREE.Group();
   const urban=selectedRoute==='nairobi';
   const mast=new THREE.Mesh(new THREE.CylinderGeometry(.07,.12,urban?8:7,8),mat(0x555c60));mast.position.y=urban?4:3.5;pole.add(mast);
   if(urban){
    const arm=box(pole,[2.4,.09,.1],0x555c60,[side===1?-1.05:1.05,7.65,0]);arm.rotation.z=side===1?-.12:.12;
    const lamp=new THREE.Mesh(new THREE.BoxGeometry(.55,.16,.38),mat(0xf6e6ad));lamp.position.set(side===1?-2.1:2.1,7.5,.05);pole.add(lamp);
   }else{
    box(pole,[2.3,.12,.12],0x4a4037,[0,6.7,0]);
    for(let k=-1;k<=1;k++)box(pole,[.07,.38,.07],0x2e3336,[k*.9,6.95,0]);
   }
   pole.position.set(side*(selectedRoute==='nairobi'?7.2:15),0,z);addProp(pole);
  }
  for(let i=0;i<4;i++){
   const z=-i*67-38,stop=new THREE.Group();
   box(stop,[3.5,.16,1.6],0x263c43,[0,2.35,0]);
   for(let x of [-1.55,1.55])for(let zz of [-.62,.62])box(stop,[.12,2.3,.12],0xb2a48b,[x,1.15,zz]);
   box(stop,[3.15,.08,.08],0xffd12b,[0,1.1,.72]);
   const title=selectedRoute==='nairobi'?'MATATU STAGE':selectedRoute==='rift'?'VIEW POINT':'FOREST GATE';
   const board=new THREE.Mesh(new THREE.PlaneGeometry(2.7,.62),new THREE.MeshBasicMaterial({map:signTexture(title,'MA3 KENYA')}));board.position.set(0,1.7,.82);stop.add(board);
   stop.position.set(side*(selectedRoute==='nairobi'?9.1:10.2),0,z);addProp(stop);
  }
  if(selectedRoute!=='nairobi'){
   for(let i=0;i<11;i++){
    const rail=new THREE.Group();
    box(rail,[.12,.16,19],0xb5b9b5,[0,.85,0]);
    for(let k=-9;k<=9;k+=3)box(rail,[.12,1.1,.12],0x727c7a,[0,.42,k]);
    rail.position.set(side*6.7,0,-i*22-8);addProp(rail);
   }
  }
 }
 // Roadside destination board with route-specific location text.
 const sign=new THREE.Group();
 box(sign,[6.4,1.35,.22],0x0b2732,[0,0,0]);
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=220;const ctx=canvas.getContext('2d');
 ctx.fillStyle='#f7c843';ctx.font='900 70px sans-serif';ctx.textAlign='center';ctx.fillText(route.name,512,105);
 ctx.fillStyle='#fff';ctx.font='bold 34px sans-serif';ctx.fillText(selectedRoute==='nairobi'?'CITY CENTRE • KENYA':selectedRoute==='rift'?'NAKURU • NAIVASHA HIGHWAY':'ABERDARE • CENTRAL KENYA',512,165);
 const tex=new THREE.CanvasTexture(canvas),board=new THREE.Mesh(new THREE.PlaneGeometry(6.1,1.1),new THREE.MeshBasicMaterial({map:tex}));
 board.position.z=.125;sign.add(board);sign.position.set(0,5.4,-85);addProp(sign);
}
document.getElementById('routeChoice')?.addEventListener('change',e=>selectedRoute=e.target.value);
document.getElementById('liveryChoice')?.addEventListener('change',e=>{selectedLivery=e.target.value;});
document.getElementById('modeChoice')?.addEventListener('change',e=>selectedMode=e.target.value);
refreshCareerMenu();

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
 g.userData={lane:Math.round(g.position?.x||0),changeIn:2+Math.random()*4,cruise:25+Math.random()*17,nearMiss:false};
 g.position.set([-3,0,3][Math.floor(Math.random()*3)],0,-105);g.userData.lane=g.position.x;scene.add(g);traffic.push(g);
}
function spawnCoin(){let m=new THREE.Mesh(new THREE.TorusGeometry(.48,.13,8,18),mat(0xffd33d,.3));m.position.set([-3,0,3][Math.floor(Math.random()*3)],1.25,-105);scene.add(m);coins.push(m)}
let active=false,over=false,paused=false,speed=0,distance=0,steer=0,gas=false,brake=false,spawn=0,coinSpawn=3;
let nitro=100,score=0,combo=0,comboTimer=0,jumpTime=0,policeAlert=0,police=null,policeSiren=null,shake=0;
Object.defineProperty(window,'__MA3_DRIVE_STATE',{get:()=>({active,speed,steer,x:van.position.x,cameraMode,imported:!!importedNganya})});
// Fixed-step-friendly arcade vehicle dynamics: throttle, braking, grip and lateral momentum.
let lateralVelocity=0,heading=0,engineVelocity=20,policePressure=0,policeEscaped=0,routeTime=0;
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
const $=s=>document.querySelector(s);function updateHud(){
 const mission=document.getElementById('missionHud');
 if(mission){mission.classList.toggle('visible',active);const p=document.getElementById('missionProgress');if(p)p.style.width=Math.min(100,distance/routeGoal*100)+'%';const t=document.getElementById('missionText');if(t)t.textContent=selectedMode==='time'?'TIME LEFT · '+Math.max(0,Math.ceil(90-routeTime))+' SEC':'ROUTE GOAL · '+Math.min(routeGoal,Math.floor(distance))+' / '+routeGoal+' m';const c=document.getElementById('comboText');if(c)c.textContent='COMBO x'+Math.max(1,combo);const b=document.getElementById('bankText');if(b)b.textContent='BANK '+career.bank.toLocaleString('en-KE')+' PTS';}
$('#speed').innerHTML=Math.round(speed*4)+' <small>KM/H</small>';const pts=$('#points');if(pts)pts.textContent=score.toLocaleString('en-KE')+' PTS';$('#distance').textContent=Math.floor(distance)+' m';const sc=$('#score');if(sc)sc.textContent='SCORE '+score.toLocaleString('en-KE');const nb=$('#nitro');if(nb)nb.textContent='NITRO '+Math.round(nitro)+'%';const alert=$('#policeAlert');if(alert)alert.classList.toggle('show',policeAlert>0)}
function start(){
 selectedRoute=document.getElementById('routeChoice')?.value||selectedRoute;
 selectedLivery=document.getElementById('liveryChoice')?.value||selectedLivery;
 selectedMode=document.getElementById('modeChoice')?.value||selectedMode;
 const unlockCost={purple:0,red:2500,blue:6000,gold:12000}[selectedLivery]||0;
 if(career.bank<unlockCost)selectedLivery='purple';
 routeGoal=(ROUTES[selectedRoute]||ROUTES.nairobi).goal;buildRoute();applyLivery();
 active=true;over=false;paused=false;document.getElementById('pauseOverlay')?.classList.add('hidden');const pauseBtn=document.getElementById('pauseBtn');if(pauseBtn)pauseBtn.hidden=false;speed=20;engineVelocity=20;lateralVelocity=0;heading=0;distance=0;score=0;combo=0;nitro=100;policeAlert=0;policePressure=0;policeEscaped=0;jumpTime=0;routeTime=0;spawn=0;coinSpawn=2;van.position.y=0;van.position.x=0;van.rotation.set(0,0,0);if(police)scene.remove(police);police=null;ramps.splice(0).forEach(r=>scene.remove(r));traffic.splice(0).forEach(x=>scene.remove(x));coins.splice(0).forEach(x=>scene.remove(x));$('#start').classList.add('hidden');$('#end').classList.add('hidden');const rh=document.getElementById('routeName');if(rh)rh.textContent=ROUTES[selectedRoute].name+' · '+({classic:'CLASSIC',police:'POLICE SURVIVAL',stunt:'STUNT FRENZY',time:'TIME TRIAL'}[selectedMode]||'CLASSIC');updateHud();}
function crash(completed=false){
 active=false;over=true;paused=false;document.getElementById('pauseOverlay')?.classList.add('hidden');const pauseBtn=document.getElementById('pauseBtn');if(pauseBtn)pauseBtn.hidden=true;
 const reward=Math.max(0,Math.floor(score*(completed?1.25:.25)));
 career.bank+=reward;career.best=Math.max(career.best,score);if(completed)career.clears++;
 saveCareer();refreshCareerMenu();
 window.dispatchEvent(new CustomEvent('ma3:run-ended',{detail:{score,route:(ROUTES[selectedRoute]||ROUTES.nairobi).name,mode:({classic:'Classic',police:'Police Survival',stunt:'Stunt Frenzy',time:'Time Trial'}[selectedMode]||'Classic')}}));
 $('#result').textContent=(completed?'ROUTE CLEARED! +':'RUN OVER · BANKED +')+reward.toLocaleString('en-KE')+' POINTS · DISTANCE '+Math.floor(distance)+' m · SCORE '+score.toLocaleString('en-KE')+' PTS';
 $('#end').classList.remove('hidden');
}
// Real soundtrack player: load a licensed MP3/OGG file; loop it while driving.
let audioCtx=null, musicOn=false, engineOsc=null, engineGain=null, engineFilter=null;
const soundtrack=document.querySelector('#soundtrack');
const musicFile=document.querySelector('#musicFile');
const musicVolume=document.querySelector('#musicVolume');
const volumeLabel=document.querySelector('#volumeLabel');
function setMusicVolume(){const v=Number(musicVolume?.value||65)/100;if(soundtrack)soundtrack.volume=v;if(volumeLabel)volumeLabel.textContent=Math.round(v*100)+'%';}
setMusicVolume();
musicFile?.addEventListener('change',()=>{const file=musicFile.files?.[0];if(!file)return;soundtrack.src=URL.createObjectURL(file);soundtrack.load();const label=document.querySelector('#musicFileLabel');if(label)label.textContent='🎵 '+file.name;startMusic();});
function startMusic(){if(!soundtrack?.src){const label=document.querySelector('#musicFileLabel');if(label)label.textContent='Choose a music file first';return;}soundtrack.loop=true;setMusicVolume();const p=soundtrack.play();if(p)p.then(()=>{musicOn=true;$('#musicBtn').textContent='🔊 MUSIC ON'}).catch(()=>{musicOn=false;$('#musicBtn').textContent='▶ PLAY MUSIC'});}
function stopMusic(){if(soundtrack)soundtrack.pause();musicOn=false;$('#musicBtn').textContent='🔇 MUSIC OFF';}
$('#musicBtn').onclick=()=>musicOn?stopMusic():startMusic();
musicVolume?.addEventListener('input',setMusicVolume);
function startEngine(){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=audioCtx||new AC();audioCtx.resume();if(engineOsc)return;engineOsc=audioCtx.createOscillator();engineFilter=audioCtx.createBiquadFilter();engineGain=audioCtx.createGain();engineOsc.type='sawtooth';engineOsc.frequency.value=48;engineFilter.type='lowpass';engineFilter.frequency.value=150;engineGain.gain.value=.0001;engineOsc.connect(engineFilter);engineFilter.connect(engineGain);engineGain.connect(audioCtx.destination);engineOsc.start();}
function updateEngineSound(){if(!engineOsc||!audioCtx)return;const moving=active&&!over;const hz=42+Math.min(speed||0,180)*.72;engineOsc.frequency.setTargetAtTime(hz,audioCtx.currentTime,.08);engineFilter.frequency.setTargetAtTime(110+Math.min(speed||0,180)*3,audioCtx.currentTime,.1);engineGain.gain.setTargetAtTime(moving?.055:.0001,audioCtx.currentTime,.12);}
$('#hornBtn').onclick=()=>{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audioCtx=audioCtx||new AC();audioCtx.resume();const t=audioCtx.currentTime;[392,494].forEach((hz,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type='square';o.frequency.value=hz;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.16,t+.025);g.gain.setTargetAtTime(.0001,t+.32+i*.015,.035);o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+.55);});};
function setPaused(value){
 if(over||!document.getElementById('pauseBtn'))return;
 paused=!!value;active=!paused;
 document.getElementById('pauseOverlay')?.classList.toggle('hidden',!paused);
 const b=document.getElementById('pauseBtn');b.textContent=paused?'▶ RESUME':'Ⅱ PAUSE';
 if(paused){gas=false;brake=false;nitroHeld=false;steer=0;}
 updateEngineSound();
}
document.getElementById('pauseBtn')?.addEventListener('click',()=>setPaused(!paused));
document.getElementById('resumeBtn')?.addEventListener('click',()=>setPaused(false));
document.getElementById('quitBtn')?.addEventListener('click',()=>{if(paused)crash(false);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)setPaused(true);});
window.__ma3StartGame=()=>{start();startEngine();updateEngineSound();};
if(ma3StartRequested) window.__ma3StartGame();
$('#againBtn').onclick=()=>{start();if(!musicOn)startMusic()};
let nitroHeld=false;hold('#nitroBtn',v=>nitroHeld=v);
// Drag the on-screen steering wheel; it directly controls the same steering input.
const steeringControl=document.querySelector('#steeringControl');
const touchWheel=document.querySelector('#touchWheel');
let wheelPointer=null,wheelStartAngle=0,wheelStartRotation=0,wheelVisualRotation=0;
function wheelAngle(e){const r=steeringControl.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2));}
if(steeringControl&&touchWheel){
 steeringControl.addEventListener('pointerdown',e=>{e.preventDefault();wheelPointer=e.pointerId;wheelStartAngle=wheelAngle(e);wheelStartRotation=wheelVisualRotation;steeringControl.setPointerCapture(e.pointerId);});
 steeringControl.addEventListener('pointermove',e=>{if(wheelPointer!==e.pointerId)return;e.preventDefault();const delta=Math.atan2(Math.sin(wheelAngle(e)-wheelStartAngle),Math.cos(wheelAngle(e)-wheelStartAngle));wheelVisualRotation=THREE.MathUtils.clamp(wheelStartRotation+delta*1.7,-1.25,1.25);steer=THREE.MathUtils.clamp(wheelVisualRotation/1.0,-1,1);touchWheel.style.transform='rotate('+(-wheelVisualRotation*100)+'deg)';steeringControl.setAttribute('aria-valuenow',steer.toFixed(2));});
 const releaseWheel=e=>{if(wheelPointer!==e.pointerId)return;wheelPointer=null;steer=0;wheelVisualRotation=0;touchWheel.style.transform='rotate(0deg)';steeringControl.setAttribute('aria-valuenow','0');};
 steeringControl.addEventListener('pointerup',releaseWheel);steeringControl.addEventListener('pointercancel',releaseWheel);steeringControl.addEventListener('lostpointercapture',()=>{wheelPointer=null;steer=0;wheelVisualRotation=0;touchWheel.style.transform='rotate(0deg)';});
}
document.querySelectorAll('[data-steer]').forEach(b=>{let v=Number(b.dataset.steer);b.addEventListener('pointerdown',e=>{e.preventDefault();steer=v});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>{if(steer===v)steer=0}))});
function hold(id,set){let b=$(id);b.addEventListener('pointerdown',e=>{e.preventDefault();set(true)});['pointerup','pointercancel','pointerleave'].forEach(ev=>b.addEventListener(ev,()=>set(false)))}hold('#gas',v=>gas=v);hold('#brake',v=>brake=v);
addEventListener('keydown',e=>{if((e.key==='c'||e.key==='C')&&!e.repeat)cycleCamera();if(['ArrowLeft','a','A'].includes(e.key))steer=-1;if(['ArrowRight','d','D'].includes(e.key))steer=1;if(['ArrowUp','w','W'].includes(e.key))gas=true;if(['ArrowDown','s','S'].includes(e.key))brake=true});addEventListener('keyup',e=>{if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key))steer=0;if(['ArrowUp','w','W'].includes(e.key))gas=false;if(['ArrowDown','s','S'].includes(e.key))brake=false});
const clock=new THREE.Clock();
let hudTick=0;
function loop(){
 requestAnimationFrame(loop);
 const dt=Math.min(clock.getDelta(),.033);
 if(active){
  routeTime+=dt;
  if(selectedMode==='time'&&routeTime>=90){crash(true);}
  const boosting=nitroHeld&&nitro>0;
  const throttle=gas?1:0;
  const braking=brake?1:0;
  // Progressive drivetrain: acceleration tapers with speed; braking can bring the
  // matatu to a complete stop instead of forcing it to roll at 8 units.
  const roadEdge=Math.abs(van.position.x)>3.65;
  const aerodynamicDrag=.012*engineVelocity*engineVelocity;
  const rollingDrag=engineVelocity>0?2.1:0;
  const targetAccel=throttle*(18.5-engineVelocity*.12)-braking*38-(throttle?0:rollingDrag)-aerodynamicDrag*.12;
  engineVelocity=THREE.MathUtils.clamp(engineVelocity+targetAccel*dt,0,boosting?68:49);
  if(boosting&&throttle){nitro=Math.max(0,nitro-28*dt);engineVelocity=Math.min(68,engineVelocity+13*dt);score+=Math.floor(12*dt);}
  else nitro=Math.min(100,nitro+5.5*dt);
  // Leaving the tarmac costs speed and grip, encouraging controlled cornering.
  if(roadEdge)engineVelocity=Math.max(0,engineVelocity-8.5*dt);
  speed=engineVelocity;
  distance+=speed*dt*.72;
  score+=Math.floor(speed*dt*(selectedMode==='stunt'?.52:.32));
  if(selectedMode!=='time'&&distance>=routeGoal){score+=1000;crash(true);}
  // Speed-sensitive steering with lateral inertia and tyre grip.
  const steerLimit=THREE.MathUtils.clamp(1.02-speed/82,.28,.9);
  const steeringInput=steer*steerLimit;
  const speedFactor=THREE.MathUtils.clamp(speed/18,.12,1);
  lateralVelocity+=steeringInput*(4.4+speed*.105)*speedFactor*dt;
  const grip=THREE.MathUtils.clamp((roadEdge?1.65:4.4)-(speed/105),roadEdge?1.05:2.25,4.4);
  lateralVelocity*=Math.exp(-grip*dt);
  van.position.x=THREE.MathUtils.clamp(van.position.x+lateralVelocity*dt,-4.8,4.8);
  // Body roll and yaw respond to steering and lateral slip rather than snapping.
  heading=THREE.MathUtils.lerp(heading,-steeringInput*.27-lateralVelocity*.025,dt*4.2);
  van.rotation.z=THREE.MathUtils.lerp(van.rotation.z,-steeringInput*.12-lateralVelocity*.012,dt*5);
  van.rotation.y=THREE.MathUtils.lerp(van.rotation.y,heading,dt*4);
  steering.rotation.z=THREE.MathUtils.lerp(steering.rotation.z,-steer*.72,dt*9);
  for(const fw of frontWheelAssemblies)fw.rotation.y=THREE.MathUtils.lerp(fw.rotation.y,steer*.34,dt*8);
   for(const fw of importedFrontWheelPivots)fw.rotation.z=THREE.MathUtils.lerp(fw.rotation.z,steer*.34,dt*8);
  // Suspension settles smoothly after jumps and road impacts.
  const suspensionTarget=jumpTime>0?Math.sin((1.05-jumpTime)/1.05*Math.PI)*2.35:0;
  van.position.y=THREE.MathUtils.lerp(van.position.y,suspensionTarget,dt*(jumpTime>0?10:7));
  for(const wheel of rollingWheels)wheel.rotation.x-=speed*dt*.105;
  if(cameraMode==='chase'){
   camera.position.x=THREE.MathUtils.lerp(camera.position.x,van.position.x*.32+heading*.5,dt*2.4);
   camera.position.y=THREE.MathUtils.lerp(camera.position.y,5.6+Math.max(0,van.position.y)*.22,dt*2);
   camera.position.z=THREE.MathUtils.lerp(camera.position.z,12,dt*2.4);
   camera.lookAt(van.position.x*.18,1.05,-8);
  }else{
   van.updateMatrixWorld();
   const cockpit=cameraMode==='cockpit';
   const localEye=new THREE.Vector3(0,cockpit?1.62:1.22,cockpit?-.18:1.12).applyMatrix4(van.matrixWorld);
   const localLook=new THREE.Vector3(0,cockpit?1.48:1.2,-18).applyMatrix4(van.matrixWorld);
   camera.position.lerp(localEye,Math.min(1,dt*7));
   camera.lookAt(localLook);
  }
  for(const d of dashes){d.position.z+=speed*dt*.8;if(d.position.z>12)d.position.z=-238;}
  for(const prop of routeProps){prop.position.z+=speed*dt*.8;if(prop.position.z>18)prop.position.z=-225-Math.random()*18;}
  for(const tree of treeObjects){tree.position.z+=speed*dt*.8;if(tree.position.z>18){tree.position.z=-225-Math.random()*20;tree.position.x=(Math.random()<.5?-1:1)*(9+Math.random()*13);}}
  spawn-=dt;coinSpawn-=dt;
  if(spawn<=0){spawnTraffic();spawn=1.35+Math.random()*.8;}
  if(coinSpawn<=0){spawnCoin();coinSpawn=2.7+Math.random()*2.1;}
  if(distance>(selectedMode==='police'?0:110)&&!police){police=makePolice();policePressure=.15;}
  const rampInterval=selectedMode==='stunt'?105:180;
  if(Math.floor(distance/rampInterval)>ramps.length&&ramps.length<(selectedMode==='stunt'?14:8))makeRamp(-115);
  // Traffic is an obstacle only when the vehicles physically overlap.
  for(let i=traffic.length-1;i>=0;i--){
   const a=traffic[i];
   a.userData.changeIn-=dt;
   if(a.userData.changeIn<=0){
    a.userData.changeIn=3+Math.random()*5;
    const lanes=[-3,0,3].filter(x=>x!==a.userData.lane);
    if(Math.random()<.32)a.userData.lane=lanes[Math.floor(Math.random()*lanes.length)];
   }
   // Traffic reacts to the player's lane and nearby traffic instead of moving as static targets.
   const playerAhead=van.position.z-a.position.z;
   const desiredLane=a.userData.lane;
   if(playerAhead>0&&playerAhead<17&&Math.abs(a.position.x-van.position.x)<2.3){
    a.userData.lane=THREE.MathUtils.clamp(a.position.x+(a.position.x<=van.position.x?-3:3),-3,3);
    a.userData.changeIn=Math.max(a.userData.changeIn,2.5);
   }
   a.position.x=THREE.MathUtils.lerp(a.position.x,desiredLane,dt*.75);
   a.position.z+=Math.max(8,Math.min(a.userData.cruise,speed+8))*dt*.8;
   const dz=Math.abs(a.position.z-van.position.z),dx=Math.abs(a.position.x-van.position.x);
   if(dz>3.5&&dz<6.5&&dx<2.25&&!a.userData.nearMiss){a.userData.nearMiss=true;score+=selectedMode==='stunt'?150:90;combo++;comboTimer=3;}
   if(a.position.z>14){scene.remove(a);traffic.splice(i,1);score+=100;continue;}
   if(dz<3.5&&dx<1.78){shake=.5;engineVelocity=Math.max(8,engineVelocity*.58);score=Math.max(0,score-250);lateralVelocity*=.25;crash();break;}
  }
  for(let i=ramps.length-1;i>=0;i--){
   const r=ramps[i];r.position.z+=speed*dt*.8;
   if(r.position.z>14){scene.remove(r);ramps.splice(i,1);continue;}
   if(Math.abs(r.position.z-van.position.z)<2.4&&Math.abs(r.position.x-van.position.x)<2&&jumpTime<=0){jumpTime=1.05;score+=selectedMode==='stunt'?1250:750;combo++;comboTimer=3;}
  }
  if(jumpTime>0)jumpTime=Math.max(0,jumpTime-dt);
  if(comboTimer>0)comboTimer-=dt;else combo=0;
  // Police pursuit adapts to player speed and evasive driving; distance can be opened.
  if(police){
   const gap=police.position.z-van.position.z;
   const pursuitSpeed=speed+(gap>18?17:gap<7?-11:5)+(Math.abs(van.position.x-police.position.x)>2?3:0);
   police.position.z-=Math.max(7,pursuitSpeed)*dt*.62;
   // Pursuit unit predicts the driver's lane and cuts across when the player swerves.
   const predictedX=van.position.x+THREE.MathUtils.clamp(lateralVelocity*.65,-1.25,1.25);
   const desiredX=THREE.MathUtils.clamp(predictedX+Math.sin(routeTime*3.2)*.22,-4.2,4.2);
   police.position.x=THREE.MathUtils.lerp(police.position.x,desiredX,dt*1.35);
   const flashOn=Math.floor(performance.now()/150)%2===0;
   police.userData.flash[0].material.color.setHex(flashOn?0xff183d:0x35101a);
   police.userData.flash[1].material.color.setHex(flashOn?0x12334a:0x16dfff);
   policePressure=THREE.MathUtils.clamp(policePressure+dt*(gap<9?.18:-.11),0,1);
   policeAlert=policePressure>.12?1:0;
   if(gap>30){policeEscaped+=dt;if(policeEscaped>5){scene.remove(police);police=null;policeAlert=0;policePressure=0;policeEscaped=0;score+=400;}}
   else policeEscaped=0;
   if(Math.abs(gap)<2.9&&Math.abs(police.position.x-van.position.x)<1.9){crash();policeAlert=1;}
  }
  for(let i=coins.length-1;i>=0;i--){
   const c=coins[i];c.position.z+=speed*dt*.8;c.rotation.y+=dt*3;
   if(c.position.z>14){scene.remove(c);coins.splice(i,1);continue;}
   if(Math.abs(c.position.z-van.position.z)<2&&Math.abs(c.position.x-van.position.x)<1.5){score+=500+250*combo;combo++;comboTimer=3;nitro=Math.min(100,nitro+12);scene.remove(c);coins.splice(i,1);}
  }
  hudTick+=dt;if(hudTick>.12){updateHud();hudTick=0;}
 }
 updateEngineSound();
 renderer.render(scene,camera);
}
loop();
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});

// Interactive Sketchfab Nganya reference showroom.
const showroom=document.querySelector('#nganyaShowroom');
const showNganyaBtn=document.querySelector('#showNganyaBtn');
const closeShowroom=document.querySelector('#closeShowroom');
if(showNganyaBtn&&showroom)showNganyaBtn.addEventListener('click',()=>{showroom.classList.remove('hidden');});
if(closeShowroom&&showroom)closeShowroom.addEventListener('click',()=>{showroom.classList.add('hidden');});
if(showroom)showroom.addEventListener('click',e=>{if(e.target===showroom)showroom.classList.add('hidden');});


// MA3 KENYA NGANYA BODYWORK PACK — additional geometry on the driven vehicle.
// These are actual meshes attached to the vehicle, not a photo or showroom viewer.
(function addNganyaBodywork(){
 const neon=mat(0x00eaff,.24),pink=mat(0xff2d79,.28),dark=mat(0x080b12,.55);
 // Deep wheel-arch surrounds and bright fender lips on both sides.
 for(const side of [-1,1])for(const z of [-1.2,1.2]){
  const arch=new THREE.Mesh(new THREE.TorusGeometry(.49,.055,8,32,Math.PI),chrome);
  arch.rotation.z=Math.PI;arch.position.set(side*1.105,.49,z);van.add(arch);
  box(van,[.08,.09,.72],0x080b12,[side*1.16,.28,z]);
  box(van,[.12,.08,.54],0xffd52a,[side*1.19,.18,z]);
 }
 // Large front destination board with Kenyan route text, illuminated border.
 const boardCanvas=document.createElement('canvas');boardCanvas.width=1024;boardCanvas.height=256;
 const bc=boardCanvas.getContext('2d');bc.fillStyle='#080d18';bc.fillRect(0,0,1024,256);
 bc.strokeStyle='#00eaff';bc.lineWidth=18;bc.strokeRect(12,12,1000,232);
 bc.fillStyle='#ffd52a';bc.font='900 100px sans-serif';bc.textAlign='center';bc.fillText('NAIROBI 254',512,158);
 bc.fillStyle='#ffffff';bc.font='bold 42px sans-serif';bc.fillText('MATATU • NGANYA',512,215);
 const boardTex=new THREE.CanvasTexture(boardCanvas);
 const routeBoard=new THREE.Mesh(new THREE.PlaneGeometry(1.56,.38),new THREE.MeshBasicMaterial({map:boardTex}));
 routeBoard.position.set(0,2.18,1.995);van.add(routeBoard);
 // Windshield centre divider, sun strip, wiper blades and lower glass trim.
 box(van,[.045,.79,.035],0x9ca8b5,[0,1.78,1.78]);
 box(van,[1.7,.13,.035],0x10131b,[0,2.08,1.69]);
 for(const side of [-1,1]){
  const w=box(van,[.68,.025,.045],0x080b12,[side*.39,1.43,1.93]);w.rotation.z=side*.08;
  // Side mirror arms and broad mirror housings.
  tube(van,[side*1.02,1.82,1.54],[side*1.42,2.02,1.64],.045,0xbac5d1);
  box(van,[.12,.25,.34],0x090d13,[side*1.43,2.05,1.66]);
  box(van,[.025,.17,.25],0x263e50,[side*1.50,2.05,1.66]);
  // Raised side body stripe and lower graphic blades.
  for(let k=0;k<3;k++){
   const stripe=box(van,[.035,.055,2.75-k*.24],k===0?0xffd52a:k===1?0x00eaff:0xff2d79,[side*1.205,.91+k*.105,-.05]);
   stripe.rotation.z=side*(k-1)*.025;
  }
  // Door pull, sliding-door rail and chrome steps.
  box(van,[.055,.065,.28],0xe6edf2,[side*1.17,1.36,.73]);
  box(van,[.045,.035,1.08],0xbac5d1,[side*1.18,1.58,.15]);
  box(van,[.16,.07,.82],0x161a22,[side*1.22,.36,.73]);
  // Mudflap behind each rear wheel.
  box(van,[.06,.42,.38],0x090b10,[side*1.12,.24,-1.55]);
 }
 // Bull bar, tow hooks and lower air intake give the front a finished cab face.
 for(const side of [-1,1]){
  tube(van,[side*.94,.47,2.02],[side*.94,.83,2.12],.055,0xbac5d1);
  tube(van,[side*.94,.83,2.12],[side*.72,1.17,2.12],.055,0xbac5d1);
 }
 tube(van,[-.94,.47,2.02],[.94,.47,2.02],.055,0xbac5d1);
 box(van,[.82,.13,.06],0x05080d,[0,.68,2.12]);
 for(let x of [-.3,-.15,0,.15,.3])box(van,[.045,.1,.025],0x8b9ba8,[x,.68,2.16]);
 // Roof light pods, raised roof rails and a rear ladder.
 for(let side of [-1,1]){
  tube(van,[side*.82,2.23,-1.55],[side*.82,2.34,1.35],.035,0xbac5d1);
  for(let z of [-1.35,-.65,.05,.75,1.25])box(van,[.07,.045,.045],0xffd52a,[side*.82,2.35,z]);
 }
 for(let z of [-1.25,-.9,-.55,-.2])tube(van,[-1.09,1.02,z],[-1.09,1.68,z],.025,0xbac5d1);
 // Custom rear spoiler end plates and reflective rear chevrons.
 for(const side of [-1,1]){
  box(van,[.08,.28,.22],0xff2d79,[side*.92,2.22,-1.7]);
  const reflector=box(van,[.035,.12,.52],0xffd52a,[side*1.15,.82,-1.99]);reflector.rotation.z=side*.18;
 }
 // Distinct side fleet number and route badge as glowing, legible 3D signage.
 const badgeCanvas=document.createElement('canvas');badgeCanvas.width=512;badgeCanvas.height=256;
 const bc2=badgeCanvas.getContext('2d');bc2.fillStyle='#090d18';bc2.fillRect(0,0,512,256);
 bc2.strokeStyle='#ffd52a';bc2.lineWidth=14;bc2.strokeRect(8,8,496,240);
 bc2.fillStyle='#00eaff';bc2.font='900 132px sans-serif';bc2.textAlign='center';bc2.fillText('254',256,158);
 bc2.fillStyle='#fff';bc2.font='bold 38px sans-serif';bc2.fillText('NAIROBI',256,214);
 const badgeTex=new THREE.CanvasTexture(badgeCanvas);
 for(const side of [-1,1]){
  const badge=new THREE.Mesh(new THREE.PlaneGeometry(.72,.36),new THREE.MeshBasicMaterial({map:badgeTex}));
  badge.rotation.y=side*Math.PI/2;badge.position.set(side*1.213,1.72,-1.56);van.add(badge);
 }
})();
