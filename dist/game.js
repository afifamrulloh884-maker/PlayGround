import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const isMobile = matchMedia('(pointer:coarse)').matches || innerWidth < 760;
if (isMobile) document.body.classList.add('is-mobile');
const root = document.querySelector('#game-root');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9a8b86);
scene.fog = new THREE.FogExp2(0x9a8b86, 0.0031);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 650);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isMobile ? 1.5 : 1.8));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
root.appendChild(renderer.domElement);

const hemi = new THREE.HemisphereLight(0xc3ddf2, 0x39312d, 2.0); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffc28b, 3.2); sun.position.set(-95, 125, 68); sun.castShadow = true;
sun.shadow.mapSize.set(isMobile ? 1024 : 2048, isMobile ? 1024 : 2048);
sun.shadow.camera.left = -110; sun.shadow.camera.right = 110; sun.shadow.camera.top = 110; sun.shadow.camera.bottom = -110;
sun.shadow.bias = -0.00025; scene.add(sun);
const fill = new THREE.DirectionalLight(0x94bbd2, 0.75); fill.position.set(80, 45, -70); scene.add(fill);
const mats = {
 road: new THREE.MeshStandardMaterial({ color: 0x343b40, roughness: .88 }), sidewalk: new THREE.MeshStandardMaterial({ color: 0x817d76, roughness: .92 }),
 concrete: new THREE.MeshStandardMaterial({ color: 0xa39b8d, roughness: .86 }), line: new THREE.MeshStandardMaterial({ color: 0xe7d6a5, roughness: .85 }),
 trunk: new THREE.MeshStandardMaterial({ color: 0x584537, roughness: 1 }), leaf: new THREE.MeshStandardMaterial({ color: 0x416956, roughness: .9 }),
 glass: new THREE.MeshStandardMaterial({ color: 0x7197a5, metalness: .48, roughness: .27 }),
};
const ground = new THREE.Mesh(new THREE.PlaneGeometry(700, 700), new THREE.MeshStandardMaterial({ color: 0x59645f, roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.position.y = -0.22; ground.receiveShadow = true; scene.add(ground);
const city = new THREE.Group(); scene.add(city);
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const winGeo = new THREE.PlaneGeometry(1.05, 1.35);
const windowMat = new THREE.MeshStandardMaterial({ color: 0x6a8a95, emissive: 0xf3b977, emissiveIntensity: .65, roughness: .43, metalness: .2 });
const windowDark = new THREE.MeshStandardMaterial({ color: 0x18303a, emissive: 0x193342, emissiveIntensity: .2, roughness: .35, metalness: .3 });
const windows = [], obstacles = [];
let seed = 19371;
function rand(){ seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function matColor(colors){ return new THREE.MeshStandardMaterial({ color: colors[Math.floor(rand()*colors.length)], roughness: .75, metalness: .12 }); }
function cube(parent, geo, mat, x,y,z,sx,sy,sz, shadow=false){ const m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.scale.set(sx,sy,sz); m.castShadow=shadow; m.receiveShadow=true; parent.add(m); return m; }
// A broad road grid, curb walks, lane paint, and distinct blocks make the city readable at street level.
const roadMat = mats.road;
for(let i=-4;i<=4;i++){
 const p=i*72;
 cube(city,boxGeo,roadMat,p,.015,0,15,.08,640);
 cube(city,boxGeo,roadMat,0,.016,p,640,.08,15);
 for(const side of [-1,1]){
  cube(city,boxGeo,mats.sidewalk,p+side*9.2,.12,0,3.2,.32,640);
  cube(city,boxGeo,mats.sidewalk,0,.12,p+side*9.2,640,.32,3.2);
 }
 // dashed center lines are thin, spaced for a strong sense of scale
 for(let n=-8;n<=8;n++){
  cube(city,boxGeo,mats.line,p,.07,n*34, .12,.025,9);
  cube(city,boxGeo,mats.line,n*34,.07,p,9,.025,.12);
 }
}
const facades=[0xbbb4a7,0x897f77,0xaaa79c,0x6c797c,0xb5a18e,0x64777a,0xc0b8a9,0x808a87];
for(let gx=-4;gx<4;gx++) for(let gz=-4;gz<4;gz++){
 const cx=gx*72+36, cz=gz*72+36;
 // A small park plaza appears in the central blocks; other parcels hold irregular city buildings.
 if(gx===0&&gz===0){
  cube(city,boxGeo,new THREE.MeshStandardMaterial({color:0x87907a}),cx,.05,cz,48,.1,48);
  for(let t=0;t<13;t++) addTree(cx+(rand()-.5)*38,cz+(rand()-.5)*38, .82+rand()*.45);
  for(let t=0;t<4;t++){ let bench=cube(city,boxGeo,new THREE.MeshStandardMaterial({color:0x665442}),cx-13+t*8,.55,cz+8,4,.5,.75); }
  continue;
 }
 const count=2+Math.floor(rand()*3);
 for(let b=0;b<count;b++){
  const w=10+rand()*12, d=10+rand()*12;
  const x=cx+(rand()-.5)*24, z=cz+(rand()-.5)*24;
  const h=14+Math.pow(rand(),.72)*69;
  const baseMat=matColor(facades);
  const building=new THREE.Group(); city.add(building);
  cube(building,boxGeo,baseMat,x,h/2,z,w,h,d,true);
  // rooftop parapet, HVAC boxes and a few roof tanks
  cube(building,boxGeo,baseMat,x,h+.35,z,w+.45,.7,d+.45);
  for(let r=0;r<1+Math.floor(rand()*3);r++) cube(building,boxGeo,matColor([0x59666a,0x657173,0x927c69]),x+(rand()-.5)*w*.55,h+1.15,z+(rand()-.5)*d*.55,1.8+rand()*2,1.6+rand()*2,1.8+rand()*2);
  obstacles.push({x,z,rx:w*.55,rz:d*.55});
  const cols=Math.max(2,Math.floor(w/2.5)), rows=Math.floor((h-4)/3.3);
  for(let side=0;side<4;side++) for(let row=0;row<rows;row++) for(let col=0;col<cols;col++){
   if(rand()>.74) continue;
   const wx=x+(col-(cols-1)/2)*(w/(cols+1)); const wy=3+row*3.1;
   const wz=z+(side<2?(side===0?-1:1)*(d/2+.015): (col-(cols-1)/2)*(w/(cols+1)));
   const lit=rand()>.42;
   if(side<2) windows.push({x:wx,y:wy,z:wz,rot:side===0?Math.PI:0,lit});
   else windows.push({x:x+(side===2?-1:1)*(w/2+.015),y:wy,z:z+(col-(cols-1)/2)*(d/(cols+1)),rot:side===2?-Math.PI/2:Math.PI/2,lit});
  }
  // shop awnings on lower floors
  if(h>20 && rand()>.45){ const aw=cube(city,boxGeo,matColor([0xc16e55,0xd4a75d,0x456f79,0xeee1c5]),x,.9,z+d/2+1.2,w*.65,.45,2); }
 }
 // corners are planted with palms, street trees and lamp posts
 for(const [ox,oz] of [[-25,-25],[25,-25],[-25,25],[25,25]]) if(rand()>.22) addTree(cx+ox,cz+oz,.8+rand()*.45);
}
function addTree(x,z,s=1){
 const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);city.add(g);
 cube(g,new THREE.CylinderGeometry(.28,.42,4,7),mats.trunk,0,2,0,.9,1,.9,true);
 for(let i=0;i<3;i++){const crown=new THREE.Mesh(new THREE.SphereGeometry(2.35-i*.2,9,7),matColor([0x426b5b,0x4d755e,0x597c62]));crown.position.set((rand()-.5)*1.1,4.1+i*.7,(rand()-.5)*1.1);crown.castShadow=true;g.add(crown);}
}
// Instancing keeps the skyline rich while staying friendly to phone GPUs.
const litWindows=windows.filter(w=>w.lit), darkWindows=windows.filter(w=>!w.lit), dummy=new THREE.Object3D();
function installWindows(list,material){const mesh=new THREE.InstancedMesh(winGeo,material,list.length);mesh.frustumCulled=false;list.forEach((w,i)=>{dummy.position.set(w.x,w.y,w.z);dummy.rotation.set(0,w.rot,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;city.add(mesh);}
installWindows(litWindows,windowMat);installWindows(darkWindows,windowDark);
// Street lamps repeat along the avenues with a warm glow that takes over as dusk deepens.
const lampMat=new THREE.MeshStandardMaterial({color:0x303a3d,metalness:.65,roughness:.4});
const bulbMat=new THREE.MeshStandardMaterial({color:0xffd99b,emissive:0xffb961,emissiveIntensity:2.1});
for(let axis=-4;axis<=4;axis++) for(let n=-4;n<=4;n++) for(const side of [-1,1]){
 const p=axis*72, q=n*72;
 if(Math.abs(p)>280||Math.abs(q)>280) continue;
 const x=axis%2===0?p+side*11:p, z=axis%2===0?q:p+side*11;
 if(rand()>.26){cube(city,new THREE.CylinderGeometry(.09,.13,5.5,6),lampMat,x,2.75,z,1,1,1);cube(city,boxGeo,lampMat,x+.65,5.35,z,.12,.12,1.35);cube(city,new THREE.SphereGeometry(.2,8,7),bulbMat,x+.65,5.18,z,.9,.7,.9);}
}
// Street dressing: bus stops, benches, planters and a few parked cars.
const carColors=[0x304c5d,0xc0ad8e,0x8e453b,0x283336,0xd1d0c4,0x4c6571,0x9a7046];
const cars=[];
function makeCar(x,z,rot,color){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=rot;city.add(g);const body=new THREE.MeshStandardMaterial({color,metalness:.45,roughness:.32});
 cube(g,boxGeo,body,0,.72,0,4.2,1.1,2.05,true);cube(g,boxGeo,new THREE.MeshStandardMaterial({color:0x243941,metalness:.42,roughness:.2}),-.1,1.47,0,2.35,.8,1.72,true);
 for(const wx of [-1.35,1.35]) for(const wz of [-1.08,1.08]){const wheel=cube(g,new THREE.CylinderGeometry(.42,.42,.24,12),new THREE.MeshStandardMaterial({color:0x171b1c,roughness:.85}),wx,.42,wz);wheel.rotation.z=Math.PI/2;}
 const tail=new THREE.MeshStandardMaterial({color:0xf46d58,emissive:0x7d1d13,emissiveIntensity:.55});for(const side of [-1,1])cube(g,boxGeo,tail,-2.12,.8,side*.62,.05,.22,.35);
 cars.push({group:g,x,z});}
for(let i=0;i<16;i++){const axis=Math.floor(rand()*2), road=(Math.floor(rand()*7)-3)*72, lane=(rand()>.5?1:-1)*4.5, along=(Math.floor(rand()*7)-3)*72+(rand()-.5)*48; if(axis===0)makeCar(road+lane,along,0,carColors[Math.floor(rand()*carColors.length)]);else makeCar(along,road+lane,Math.PI/2,carColors[Math.floor(rand()*carColors.length)]);}
const crowd=[];
const skinTones=[0xe8b898,0xc58b67,0x966347,0xf0c9aa,0x704c3e,0xd7a27b];
const outfits=[0x547b81,0xd0a466,0x4f565f,0x9b6c5e,0x5b7460,0x384b64,0xd8d1bd,0x8c8990,0xbc7658];
function makePerson(x,z,isPlayer=false){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const outfit=matColor(outfits), skin=new THREE.MeshStandardMaterial({color:skinTones[Math.floor(rand()*skinTones.length)],roughness:.82});
 const shirt=cube(g,boxGeo,outfit,0,1.08,0,.62,.78,.34,true);shirt.castShadow=true;
 const head=new THREE.Mesh(new THREE.SphereGeometry(.22,12,10),skin);head.position.set(0,1.78,0);head.castShadow=true;g.add(head);
 const hair=cube(g,boxGeo,matColor([0x282625,0x4b3329,0x5b4938,0x272d30]),0,1.97,-.01,.44,.17,.4,true);
 const legs=[];for(const side of [-1,1]){
  const leg=new THREE.Group();leg.position.set(side*.17,.73,0);g.add(leg);cube(leg,boxGeo,new THREE.MeshStandardMaterial({color:0x343b40,roughness:.92}),0,-.32,0,.2,.68,.23,true);legs.push(leg);
  const arm=new THREE.Group();arm.position.set(side*.4,1.37,0);g.add(arm);cube(arm,boxGeo,outfit,0,-.29,0,.19,.62,.2,true);cube(arm,new THREE.SphereGeometry(.105,8,7),skin,0,-.62,0);if(side===1)g.userData.arm=arm;
 }
 g.userData.legs=legs;g.userData.isPlayer=isPlayer;return g;
}
const player=makePerson(2,7,true);player.position.y=0;
// Pedestrians wander between the crosswalks, with individual colors, pace and idle pauses.
for(let i=0;i<34;i++){
 let x=(Math.floor(rand()*7)-3)*72+(rand()>.5?11:-11), z=(Math.floor(rand()*7)-3)*72+(rand()-.5)*48;
 const person=makePerson(x,z);person.rotation.y=rand()*Math.PI*2;
 crowd.push({group:person,speed:.55+rand()*.45,angle:person.rotation.y,phase:rand()*8,turn:2+rand()*5,idle:rand()*3});
}
// Three signal drops are placed on open corners along a short, intuitive walking circuit.
const drops=[];
const dropPositions=[[17,-12],[88,90],[-118,55]];
const crystalMat=new THREE.MeshStandardMaterial({color:0xf4c66d,emissive:0xf4a947,emissiveIntensity:2.1,metalness:.36,roughness:.2});
for(const [x,z] of dropPositions){const group=new THREE.Group();group.position.set(x,0,z);scene.add(group);
 const core=new THREE.Mesh(new THREE.OctahedronGeometry(.72,0),crystalMat);core.position.y=1.5;core.castShadow=true;group.add(core);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(1.05,.035,8,28),new THREE.MeshBasicMaterial({color:0xffdd9b,transparent:true,opacity:.85}));ring.rotation.x=Math.PI/2;ring.position.y=.12;group.add(ring);
 const beam=new THREE.Mesh(new THREE.CylinderGeometry(.02,.38,5.4,12,1,true),new THREE.MeshBasicMaterial({color:0xffca72,transparent:true,opacity:.17,side:THREE.DoubleSide,depthWrite:false}));beam.position.y=3;group.add(beam);
 drops.push({group,x,z,found:false,phase:rand()*Math.PI*2});}

const keys=new Set();let started=false, yaw=0, pitch=.2, camDistance=8.6, last=performance.now(), elapsed=0, jumpV=0, waveTime=0, mobileSprint=false;
let moveX=0,moveZ=0, pointerDown=false, lastPointer={x:0,y:0};
const $=id=>document.getElementById(id);
const prompt=$('interact-prompt'), hint=$('mission-hint');
window.addEventListener('keydown',e=>{keys.add(e.key.toLowerCase());if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(e.key.toLowerCase()))e.preventDefault();if(e.key.toLowerCase()==='e')interact();if(e.key===' '&&started&&player.position.y<.03)jumpV=6.2;});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
renderer.domElement.addEventListener('pointerdown',e=>{pointerDown=true;lastPointer={x:e.clientX,y:e.clientY};renderer.domElement.setPointerCapture?.(e.pointerId);});
renderer.domElement.addEventListener('pointerup',()=>pointerDown=false);
renderer.domElement.addEventListener('pointermove',e=>{if(!pointerDown)return;const dx=e.clientX-lastPointer.x,dy=e.clientY-lastPointer.y;lastPointer={x:e.clientX,y:e.clientY};yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch+dy*.002,.08,.56);});
renderer.domElement.addEventListener('wheel',e=>{camDistance=THREE.MathUtils.clamp(camDistance+e.deltaY*.008,5,14);},{passive:true});
$('play-button').addEventListener('click',()=>{started=true;$('intro').classList.add('hidden');document.body.classList.add('playing');showToast('WELCOME TO THE COAST');});
$('keep-exploring').addEventListener('click',()=>{$('completion').classList.remove('show');});
$('sound-toggle').addEventListener('click',()=>{$('sound-icon').textContent=$('sound-icon').textContent==='♫'?'♪':'♫';showToast($('sound-icon').textContent==='♫'?'CITY SOUND ON':'CITY SOUND OFF');});
function showToast(text){const el=$('toast');el.textContent=text;el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),2100);}
function nearestPerson(){let best=null,dist=3.5;for(const n of crowd){const d=Math.hypot(n.group.position.x-player.position.x,n.group.position.z-player.position.z);if(d<dist){best=n;dist=d;}}return best;}
function interact(){if(!started)return;const n=nearestPerson();if(n){waveTime=2.2;showToast(['“Beautiful evening, huh?”','“The boardwalk is glowing tonight.”','“Take your time out there.”','“Hey! Enjoy the neighborhood.”'][Math.floor(rand()*4)]);n.idle=2.7;}else showToast('TAKE IN THE VIEW');}
$('mobile-wave').addEventListener('pointerdown',e=>{e.preventDefault();interact();});
$('mobile-sprint').addEventListener('pointerdown',e=>{e.preventDefault();mobileSprint=true;});
$('mobile-sprint').addEventListener('pointerup',()=>mobileSprint=false);$('mobile-sprint').addEventListener('pointercancel',()=>mobileSprint=false);
const joy=$('joystick'),knob=$('joy-knob');let joyPointer=null;
joy.addEventListener('pointerdown',e=>{joyPointer=e.pointerId;joy.setPointerCapture(e.pointerId);updateJoy(e);});
joy.addEventListener('pointermove',e=>{if(joyPointer===e.pointerId)updateJoy(e);});
function updateJoy(e){const r=joy.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.min(34,Math.hypot(dx,dy)),a=Math.atan2(dy,dx);knob.style.transform=`translate(${Math.cos(a)*len}px,${Math.sin(a)*len}px)`;moveX=Math.cos(a)*len/34;moveZ=-Math.sin(a)*len/34;}
function resetJoy(){joyPointer=null;moveX=moveZ=0;knob.style.transform='translate(0,0)';}
joy.addEventListener('pointerup',resetJoy);joy.addEventListener('pointercancel',resetJoy);
function blocked(x,z){if(Math.abs(x)>300||Math.abs(z)>300)return true;for(const o of obstacles)if(Math.abs(x-o.x)<o.rx+.65&&Math.abs(z-o.z)<o.rz+.65)return true;return false;}
// Soft sunset sky, a peach horizon and a tiny sun disc set the lighting mood without expensive post effects.
const skyGeo=new THREE.SphereGeometry(480,32,18);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{sunDir:{value:new THREE.Vector3(-.6,.57,.55).normalize()}},vertexShader:`varying vec3 vDir; void main(){vec4 w=modelMatrix*vec4(position,1.0);vDir=normalize(w.xyz-cameraPosition);gl_Position=projectionMatrix*viewMatrix*w;}`,fragmentShader:`varying vec3 vDir;uniform vec3 sunDir;void main(){float h=clamp(normalize(vDir).y*.5+.5,0.0,1.0);vec3 low=vec3(.88,.52,.39);vec3 mid=vec3(.47,.48,.54);vec3 high=vec3(.12,.25,.36);vec3 c=mix(low,mid,smoothstep(.04,.44,h));c=mix(c,high,smoothstep(.38,.93,h));float d=dot(normalize(vDir),normalize(sunDir));float glow=exp(-max(0.0,1.0-d)*14.0);float disc=smoothstep(.99945,.9998,d);c+=vec3(1.0,.62,.34)*glow*.42+vec3(1.0,.82,.59)*disc*2.0;gl_FragColor=vec4(c,1.0);}`});
const sky=new THREE.Mesh(skyGeo,skyMat);sky.renderOrder=-10;scene.add(sky);
const sunBall=new THREE.Mesh(new THREE.SphereGeometry(3.2,16,12),new THREE.MeshBasicMaterial({color:0xffd5a1}));sunBall.position.set(-220,208,210);scene.add(sunBall);
const mini=$('minimap'),ctx=mini.getContext('2d');
function drawMap(){const w=mini.width,h=mini.height,s=w/590;ctx.clearRect(0,0,w,h);ctx.fillStyle='#182a30';ctx.fillRect(0,0,w,h);
 ctx.fillStyle='#68726d';for(let i=-4;i<=4;i++){const p=(i*72+295)*s;ctx.fillRect(p-7*s,0,14*s,h);ctx.fillRect(0,p-7*s,w,14*s);}
 ctx.fillStyle='#aa9e8d';for(let gx=-4;gx<4;gx++)for(let gz=-4;gz<4;gz++){if(gx===0&&gz===0)continue;const x=(gx*72+36+295)*s,z=(gz*72+36+295)*s;ctx.fillRect(x-19*s,z-19*s,38*s,38*s);}
 ctx.fillStyle='#3a6759';ctx.fillRect((36+295)*s-22*s,(36+295)*s-22*s,44*s,44*s);
 for(const c of crowd){const x=(c.group.position.x-player.position.x)*s+w/2,z=(c.group.position.z-player.position.z)*s+h/2;if(x>=0&&x<w&&z>=0&&z<h){ctx.fillStyle='#a9c2b5';ctx.fillRect(x-1,z-1,2,2);}}
 for(const d of drops)if(!d.found){const x=(d.x-player.position.x)*s+w/2,z=(d.z-player.position.z)*s+h/2;if(x>=0&&x<w&&z>=0&&z<h){ctx.fillStyle='#f0bd68';ctx.beginPath();ctx.arc(x,z,3.2,0,Math.PI*2);ctx.fill();}}
 ctx.save();ctx.translate(w/2,h/2);ctx.rotate(-yaw);ctx.fillStyle='#f7e6bd';ctx.beginPath();ctx.moveTo(0,-6);ctx.lineTo(4,5);ctx.lineTo(0,3);ctx.lineTo(-4,5);ctx.closePath();ctx.fill();ctx.restore();
}
function animate(now){requestAnimationFrame(animate);const dt=Math.min(.04,(now-last)/1000);last=now;if(started)elapsed+=dt;
 if(started){
  const keyX=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0),keyZ=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);
  let sx=keyX+moveX,sz=keyZ+moveZ;const mag=Math.hypot(sx,sz);if(mag>1){sx/=mag;sz/=mag;}
  const sprint=keys.has('shift')||mobileSprint,speed=sprint?8.2:4.15;
  const fx=Math.sin(yaw),fz=Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  const vx=(rx*sx+fx*sz)*speed, vz=(rz*sx+fz*sz)*speed;
  if(Math.hypot(vx,vz)>.1){const nx=player.position.x+vx*dt,nz=player.position.z+vz*dt;if(!blocked(nx,player.position.z))player.position.x=nx;if(!blocked(player.position.x,nz))player.position.z=nz;player.rotation.y=Math.atan2(vx,vz);}
  if(keys.has(' ')&&player.position.y<.03&&jumpV===0)jumpV=6.2;
  if(jumpV!==0||player.position.y>.001){jumpV-=14*dt;player.position.y=Math.max(0,player.position.y+jumpV*dt);if(player.position.y===0)jumpV=0;}
  const walking=Math.hypot(vx,vz)>.1;player.userData.legs.forEach((leg,i)=>leg.rotation.x=walking?Math.sin(elapsed*speed*.8+i*Math.PI)*.52:Math.sin(elapsed*1.4+i)*.025);
  if(waveTime>0){waveTime-=dt;player.userData.arm.rotation.z=-Math.sin(elapsed*12)*.85-.9;}else player.userData.arm.rotation.z=0;
  for(const n of crowd){const p=n.group.position;n.phase+=dt*(2.5+n.speed);if(n.idle>0)n.idle-=dt;else{n.turn-=dt;if(n.turn<=0){n.turn=2+rand()*5;n.angle+=(rand()-.5)*2.1;}const tx=p.x+Math.sin(n.angle)*n.speed*dt,tz=p.z+Math.cos(n.angle)*n.speed*dt;if(blocked(tx,tz)||Math.abs(tx-player.position.x)>280||Math.abs(tz-player.position.z)>280){n.angle+=Math.PI*(.55+rand()*.45);}else{p.x=tx;p.z=tz;}}
   n.group.rotation.y=n.angle;const active=n.idle<=0;n.group.userData.legs.forEach((leg,i)=>leg.rotation.x=active?Math.sin(n.phase+i*Math.PI)*.33:0);
  }
  let got=0;for(const d of drops){if(!d.found){d.group.rotation.y+=dt*.7;d.group.position.y=Math.sin(elapsed*2+d.phase)*.12;d.group.children[0].rotation.y+=dt*1.2;if(Math.hypot(player.position.x-d.x,player.position.z-d.z)<2.4){d.found=true;d.group.visible=false;showToast('SIGNAL DROP RECOVERED');}}
   if(d.found)got++;}
  $('collect-count').textContent=got;$('progress-fill').style.width=`${got/3*100}%`;
  hint.textContent=got===0?'Follow the gold glow to your first drop':got===1?'One found. Look for the next glow on your map.':got===2?'Two found. One more signal is waiting.':'All signals recovered. Keep exploring.';
  if(got===3&&!animate.completed){animate.completed=true;setTimeout(()=>$('completion').classList.add('show'),900);}
  const near=nearestPerson();prompt.classList.toggle('visible',!!near);if(near)$('interact-text').textContent='SAY HI';
 }
 const target=new THREE.Vector3(player.position.x,1.35+player.position.y,player.position.z);
 const horizontal=camDistance*Math.cos(pitch);const desired=new THREE.Vector3(target.x-Math.sin(yaw)*horizontal,target.y+camDistance*Math.sin(pitch)+.6,target.z-Math.cos(yaw)*horizontal);
 camera.position.lerp(desired,1-Math.exp(-7*dt));camera.lookAt(target);
 sky.position.copy(camera.position);
 for(const d of drops)if(!d.found){d.group.children[1].material.opacity=.7+.2*Math.sin(elapsed*2+d.phase);}
 const minutes=Math.floor((18*60+42+elapsed*1.2)%1440);$('clock').textContent=`${String(Math.floor(minutes/60)).padStart(2,'0')}:${String(minutes%60).padStart(2,'0')}`;
 drawMap();renderer.render(scene,camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.5:1.8));renderer.setSize(innerWidth,innerHeight);});
