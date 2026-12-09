import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {KTX2Loader} from './vendor/KTX2Loader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.module.js';
import {clone as cloneSkeleton} from './vendor/SkeletonUtils.js';

// The game remains a side-scrolling platformer, rendered as an actual lit 3D scene.
export function createWorld3D(canvas,layout){
 let renderer;
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{return null;}
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xcde6dc);scene.fog=new THREE.Fog(0xcde6dc,1550,3100);const images=new THREE.TextureLoader();images.load('./assets/forest-backdrop.webp',tex=>{tex.colorSpace=THREE.SRGBColorSpace;scene.background=tex});
 const camera=new THREE.PerspectiveCamera(30,960/540,1,4000);
 const resize=()=>{const w=canvas.clientWidth||960,h=canvas.clientHeight||540;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2,1800/w));renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix()};resize();window.addEventListener('resize',resize);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const hemi=new THREE.HemisphereLight(0xe7fff2,0x8a9f78,2.05);scene.add(hemi);const sun=new THREE.DirectionalLight(0xfff2dc,2.2);sun.position.set(-170,600,500);scene.add(sun);
 const mat=(color,roughness=.82)=>new THREE.MeshStandardMaterial({color,roughness});
 const grass=mat(0x95bd8e),soil=mat(0xb1a092),wood=mat(0xffffff),pale=mat(0x96c79c),gold=mat(0xf1c76e,.4),rose=mat(0xd79a90),dark=mat(0x694c45),cream=mat(0xffe3c9);
 const tex=(path)=>{const t=images.load(path);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t};
 const grassTex=tex('./assets/textures/grass.jpg'),soilTex=tex('./assets/textures/soil.jpg'),woodTex=tex('./assets/textures/wood.jpg');wood.map=woodTex;wood.needsUpdate=true;
 const tiled=(base,t,repeat)=>{const texture=t.clone();texture.repeat.set(repeat,1);texture.needsUpdate=true;const m=base.clone();m.map=texture;m.needsUpdate=true;return m};
 const addBox=(w,h,d,material,x,y,z,parent=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);parent.add(o);return o};
 const sphere=(r,material,x,y,z,parent=scene,segments=24)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,segments,Math.max(12,segments/2)),material);o.position.set(x,y,z);parent.add(o);return o};
 // Grounds, raised platforms and crates use the same dimensions as the physics colliders.
 for(const g of layout.ground){addBox(g.w,83,160,tiled(soil,soilTex,g.w/160),g.x+g.w/2,-43,0);addBox(g.w,10,164,tiled(grass,grassTex,g.w/125),g.x+g.w/2,0,0)}
 for(const p of layout.platforms){const y=450-p.y;addBox(p.w,14,100,soil,p.x+p.w/2,y-8,0);addBox(p.w,7,104,pale,p.x+p.w/2,y+1,0)}
 const crateMeshes=[];for(const b of layout.boxes){const top=450-b.y;const group=new THREE.Group();group.position.set(b.x+b.w/2,top-b.h/2,0);scene.add(group);addBox(b.w,b.h,65,wood,0,0,0,group);for(const z of [-33,33]){const stripe=addBox(b.w-8,4,2,soil,0,0,z,group);stripe.rotation.z=Math.PI/4;const stripe2=addBox(b.w-8,4,2,soil,0,0,z,group);stripe2.rotation.z=-Math.PI/4;}crateMeshes.push(group)}
 // The backdrop is a static image; ground, trees and obstacles remain 3D.
 const treeParents=[];for(let i=0;i<13;i++){const g=new THREE.Group();g.position.set(100+i*320,0,-170-(i%3)*50);scene.add(g);treeParents.push(g)}
 // The goal sign uses a local canvas texture to preserve the Persian text offline.
 addBox(9,178,9,wood,layout.end-10,88,0);const textCanvas=document.createElement('canvas');textCanvas.width=512;textCanvas.height=160;const tc=textCanvas.getContext('2d');tc.fillStyle='#f4ead3';tc.fillRect(0,0,512,160);tc.fillStyle='#688a73';tc.textAlign='center';tc.textBaseline='middle';tc.font='bold 54px Tahoma, sans-serif';tc.fillText('گپ بگانیوز',256,83);const signTexture=new THREE.CanvasTexture(textCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(170,53),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));sign.position.set(layout.end-96,182,12);scene.add(sign);
 // Human companions and passers-by use skinned, animated 3D models.
 const friends=Array.from({length:3},(_,i)=>{const g=new THREE.Group();g.position.set(layout.end+25+i*40,0,0);scene.add(g);return g});
 const starShape=new THREE.Shape();for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?5.2:11;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y)}starShape.closePath();const starGeom=new THREE.ExtrudeGeometry(starShape,{depth:4,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:1});const starMeshes=layout.starPoints.map(([x,y])=>{const o=new THREE.Mesh(starGeom,gold);o.position.set(x,450-y,4);scene.add(o);return o});
 const hazardMeshes=Array.from({length:4},()=>{const group=new THREE.Group();scene.add(group);return group});
 const shadowGeo=new THREE.CircleGeometry(14,24),shadowMat=new THREE.MeshBasicMaterial({color:0x102d1b,transparent:true,opacity:.20,depthWrite:false});function shadow(){const a=new THREE.Mesh(shadowGeo,shadowMat.clone());a.rotation.x=-Math.PI/2;a.position.y=5.5;a.scale.set(1.1,.55,1);return a}const playerShadow=shadow();scene.add(playerShadow);[...hazardMeshes,...friends].forEach(p=>p.add(shadow()));
 const holder=new THREE.Group();scene.add(holder);let model=null,mixer=null,actions={},active='',loadError=false,npcReady=false,treeReady=false;
 const npcs=[];const ktx=new KTX2Loader().setTranscoderPath('./vendor/basis/').detectSupport(renderer);const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder);
 function normalize(g,height){const bounds=new THREE.Box3().setFromObject(g),size=new THREE.Vector3(),center=new THREE.Vector3();bounds.getSize(size);bounds.getCenter(center);const scale=height/size.y;g.scale.setScalar(scale);g.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale)}
 const load=url=>new Promise((resolve,reject)=>loader.load(url,resolve,undefined,reject));
 load('./assets/3d/aspen.glb').then(g=>{const obj=g.scene;const bounds=new THREE.Box3().setFromObject(obj),size=new THREE.Vector3();bounds.getSize(size);const scale=170/size.y;obj.scale.setScalar(scale);obj.position.y=-bounds.min.y*scale;treeParents.forEach((parent,i)=>{const tree=obj.clone();tree.scale.multiplyScalar(.8+(i%3)*.2);parent.add(tree)});treeReady=true}).catch(()=>{loadError=true});
 load('./assets/3d/zeynab.glb').then(g=>{model=g.scene;const head=model.getObjectByName('Head');if(head){const hair=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.MeshStandardMaterial({color:0x4b342e,roughness:.7}));hair.scale.set(4.8,14,3.8);hair.position.set(0,-1,-7);head.add(hair)}normalize(model,74);holder.add(model);mixer=new THREE.AnimationMixer(model);for(const clip of g.animations)actions[clip.name.toLowerCase()]=mixer.clipAction(clip);if(actions.walk){actions.walk.play();actions.walk.paused=true;actions.walk.time=.15;active='idle'}}).catch(()=>{loadError=true});
 Promise.all([load('./assets/3d/hiker.glb'),load('./assets/3d/friend.glb')]).then(models=>{
   [...hazardMeshes,...friends].forEach((parent,i)=>{const asset=models[i%2],person=cloneSkeleton(asset.scene);normalize(person,i<4?68:73);parent.add(person);const mix=new THREE.AnimationMixer(person),clips={};for(const clip of asset.animations)clips[clip.name.toLowerCase()]=mix.clipAction(clip);let current=i<4?'walk':'idle';if(clips[current])clips[current].play();npcs.push({parent,mix,clips,current})});npcReady=true;
 }).catch(()=>{loadError=true});
 let previous=performance.now();function render(s){const now=performance.now(),dt=Math.min(.05,(now-previous)/1000);previous=now;
  const viewWidth=2*Math.tan(THREE.MathUtils.degToRad(15))*650*camera.aspect;const cam=Math.min(layout.end-viewWidth+90,Math.max(0,s.player.x-Math.min(250,viewWidth*.38)));const center=cam+viewWidth/2;
  if(s.state==='start'){const x=s.player.x+s.player.w/2;camera.position.set(x+115,92,255);camera.lookAt(x+60,38,0)}else{camera.position.set(center,220,640);camera.lookAt(center,104,0)}camera.updateProjectionMatrix();sun.position.x=center-170;sun.target.position.set(center,0,0);sun.target.updateMatrixWorld();
  holder.position.set(s.player.x+s.player.w/2,450-(s.player.y+s.player.h),0);playerShadow.position.x=s.player.x+s.player.w/2;playerShadow.material.opacity=Math.max(.04,.2-holder.position.y/600);holder.rotation.y=s.state==='start'?0:(s.player.facing>=0?Math.PI/2:-Math.PI/2);if(s.state==='stumble')holder.rotation.z=-s.player.facing*.24;else if(!s.player.grounded&&s.state==='play')holder.rotation.z=-s.player.facing*.12;else holder.rotation.z=0;
  if(mixer){let next=(s.state==='celebrate'||s.state==='win')?'celebrate':!s.player.grounded?'jump':Math.abs(s.player.vx)>100?'run':'idle';if(active!==next){const moving=next==='run';const action=moving?(actions.run||actions.walk):actions.walk;if(actions.run)actions.run.stop();if(actions.walk)actions.walk.stop();if(action){action.reset().play();action.paused=!moving;if(!moving)action.time=.15}active=next}mixer.update(dt);if(s.state==='celebrate'||s.state==='win')holder.position.y+=Math.abs(Math.sin(s.time*6))*5}
  crateMeshes.forEach((o,i)=>{const b=s.boxes[i];o.position.set(b.x+b.w/2,450-b.y-b.h/2,0)});
  starMeshes.forEach((o,i)=>{o.visible=!s.stars[i].taken;o.rotation.y=s.time*1.8;o.position.y=450-s.stars[i].y+Math.sin(s.time*3+i)*3});
  hazardMeshes.forEach((o,i)=>{o.position.set(s.hazards[i].x+19,0,0);const target=s.hazards[i].speed>=0?Math.PI/2:-Math.PI/2;const delta=Math.atan2(Math.sin(target-o.rotation.y),Math.cos(target-o.rotation.y));o.rotation.y+=delta*Math.min(1,dt*7)});
  npcs.forEach((n,i)=>{const target=i<4?(Math.abs(s.hazards[i].speed||0)>5?'walk':'idle'):(s.state==='win'||s.state==='celebrate')?'wave':'idle';if(target!==n.current&&n.clips[target]){n.clips[n.current]?.fadeOut(.2);n.clips[target].reset().fadeIn(.2).play();n.current=target}if(i<4&&n.clips.walk)n.clips.walk.setEffectiveTimeScale(Math.max(.35,Math.min(1,Math.abs(s.hazards[i].speed||0)/42)));if(Math.abs(n.parent.position.x-s.player.x)<800)n.mix.update(dt)});renderer.render(scene,camera)}
 return {render,ready:()=>!!model&&npcReady&&treeReady,loadError:()=>loadError,dispose:()=>renderer.dispose()};
}
