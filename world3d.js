import * as THREE from './vendor/three.module.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';

// The game remains a side-scrolling platformer, rendered as an actual lit 3D scene.
export function createWorld3D(canvas,layout){
 let renderer;
 try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});}catch{return null;}
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.4));renderer.setSize(960,540,false);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xcde6dc);scene.fog=new THREE.Fog(0xcde6dc,1150,2900);
 const camera=new THREE.PerspectiveCamera(30,960/540,1,4000);
 const hemi=new THREE.HemisphereLight(0xe7fff2,0x8a9f78,2.05);scene.add(hemi);const sun=new THREE.DirectionalLight(0xfff2dc,2.2);sun.position.set(-170,600,500);scene.add(sun);
 const mat=(color,roughness=.82)=>new THREE.MeshStandardMaterial({color,roughness});
 const grass=mat(0x7dbb87),soil=mat(0xc89a77),wood=mat(0xb7815d),pale=mat(0x96c79c),gold=mat(0xf1c76e,.4),rose=mat(0xd79a90),dark=mat(0x694c45),cream=mat(0xffe3c9);
 const addBox=(w,h,d,material,x,y,z,parent=scene)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);o.position.set(x,y,z);parent.add(o);return o};
 const sphere=(r,material,x,y,z,parent=scene,segments=12)=>{const o=new THREE.Mesh(new THREE.SphereGeometry(r,segments,8),material);o.position.set(x,y,z);parent.add(o);return o};
 // Grounds, raised platforms and crates use the same dimensions as the physics colliders.
 for(const g of layout.ground){addBox(g.w,83,160,soil,g.x+g.w/2,-43,0);addBox(g.w,10,164,grass,g.x+g.w/2,0,0)}
 for(const p of layout.platforms){const y=450-p.y;addBox(p.w,14,100,soil,p.x+p.w/2,y-8,0);addBox(p.w,7,104,pale,p.x+p.w/2,y+1,0)}
 for(const b of layout.boxes){const top=450-b.y;const group=new THREE.Group();group.position.set(b.x+b.w/2,top-b.h/2,0);scene.add(group);addBox(b.w,b.h,65,wood,0,0,0,group);for(const z of [-33,33]){const stripe=addBox(b.w-8,4,2,soil,0,0,z,group);stripe.rotation.z=Math.PI/4;const stripe2=addBox(b.w-8,4,2,soil,0,0,z,group);stripe2.rotation.z=-Math.PI/4;}}
 // Depth layers are real meshes, not a flat background image.
 const hillmat=[mat(0xb8d5bd),mat(0xa5caa7),mat(0xc2ddc9)];
 for(let i=0;i<21;i++){const x=i*225-180;const hill=sphere(150,hillmat[i%3],x,-20,-700,scene,12);hill.scale.set(1.7,1.25,.45);}
 const trunk=mat(0x9d8064),foliage=[mat(0x9bc6a3),mat(0x7fb494),mat(0xb3d4a9)];
 for(let i=0;i<30;i++){const x=130+i*137,z=-170-(i%4)*65;addBox(11,70,11,trunk,x,28,z);const tree=sphere(31,foliage[i%3],x,75,z);tree.scale.set(1,1.25,1);}
 const flower=mat(0xf7d0be);for(let i=0;i<45;i++){let x=55+i*91;if(layout.ground.some(g=>x>g.x&&x<g.x+g.w)){let z=55+i%3*10;sphere(3,flower,x,9,z,scene,8);}}
 // The goal sign uses a local canvas texture to preserve the Persian text offline.
 addBox(9,178,9,wood,layout.end-10,88,0);const textCanvas=document.createElement('canvas');textCanvas.width=512;textCanvas.height=160;const tc=textCanvas.getContext('2d');tc.fillStyle='#f4ead3';tc.fillRect(0,0,512,160);tc.fillStyle='#688a73';tc.textAlign='center';tc.textBaseline='middle';tc.font='bold 54px Tahoma, sans-serif';tc.fillText('گپ بگانیوز',256,83);const signTexture=new THREE.CanvasTexture(textCanvas);signTexture.colorSpace=THREE.SRGBColorSpace;const sign=new THREE.Mesh(new THREE.PlaneGeometry(170,53),new THREE.MeshBasicMaterial({map:signTexture,side:THREE.DoubleSide}));sign.position.set(layout.end-96,182,12);scene.add(sign);
 // Three dimensional companions wave at the finish.
 const friends=[];for(let i=0;i<3;i++){let group=new THREE.Group();group.position.set(layout.end+20+i*43,0,0);scene.add(group);const clothes=mat([0xd09a91,0x88b9a3,0xbca4c8][i]);const head=sphere(12,cream,0,58,0,group);sphere(13,dark,0,64,-4,group);head.position.z=6;addBox(22,30,13,clothes,0,29,0,group);addBox(7,18,8,dark,-7,6,0,group);addBox(7,18,8,dark,7,6,0,group);const arm=addBox(7,22,8,clothes,17,38,0,group);friends.push(arm)}
 const starShape=new THREE.Shape();for(let i=0;i<10;i++){let a=Math.PI/2+i*Math.PI/5,r=i%2?5.2:11;const x=Math.cos(a)*r,y=Math.sin(a)*r;if(i===0)starShape.moveTo(x,y);else starShape.lineTo(x,y)}starShape.closePath();const starGeom=new THREE.ExtrudeGeometry(starShape,{depth:4,bevelEnabled:true,bevelThickness:1,bevelSize:1,bevelSegments:1});const starMeshes=layout.starPoints.map(([x,y])=>{const o=new THREE.Mesh(starGeom,gold);o.position.set(x,450-y,4);scene.add(o);return o});
 const hazardMeshes=[];for(let i=0;i<4;i++){const group=new THREE.Group();let body=sphere(19,rose,0,19,0,group);body.scale.set(1,1,.8);sphere(3,dark,-6,22,14,group,8);sphere(3,dark,6,22,14,group,8);scene.add(group);hazardMeshes.push(group)}
 const holder=new THREE.Group();scene.add(holder);let model=null,mixer=null,actions={},active='',loadError=false;
 const placeholder=new THREE.Group();sphere(11,cream,0,63,0,placeholder);addBox(23,37,14,rose,0,35,0,placeholder);addBox(8,20,9,dark,-7,8,0,placeholder);addBox(8,20,9,dark,7,8,0,placeholder);holder.add(placeholder);
 new GLTFLoader().load('./assets/3d/zeynab.glb',g=>{model=g.scene;const bounds=new THREE.Box3().setFromObject(model),size=new THREE.Vector3();bounds.getSize(size);const center=new THREE.Vector3();bounds.getCenter(center);const scale=74/size.y;model.scale.setScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);holder.remove(placeholder);holder.add(model);const scarf=new THREE.Mesh(new THREE.TorusGeometry(4.6,1.6,8,24),mat(0xce7882));scarf.rotation.x=Math.PI/2;scarf.position.set(0,61,0);holder.add(scarf);mixer=new THREE.AnimationMixer(model);for(const clip of g.animations)actions[clip.name.toLowerCase()]=mixer.clipAction(clip);if(actions.walk)actions.walk.setEffectiveTimeScale(1.55);if(actions.idle){actions.idle.play();active='idle'}},undefined,()=>{loadError=true});
 let previous=performance.now();function render(s){const now=performance.now(),dt=Math.min(.05,(now-previous)/1000);previous=now;
  const cam=s.state==='start'?-80:Math.min(layout.end-580,Math.max(0,s.player.x-250));const center=cam+300;camera.position.set(center,220,640);camera.lookAt(center,104,0);camera.updateProjectionMatrix();sun.position.x=center-170;sun.target.position.set(center,0,0);sun.target.updateMatrixWorld();
  holder.position.set(s.player.x+s.player.w/2,450-(s.player.y+s.player.h),0);holder.rotation.y=s.state==='start'?0:(s.player.facing>=0?Math.PI/2:-Math.PI/2);if(!s.player.grounded&&s.state==='play')holder.rotation.z=-s.player.facing*.12;else holder.rotation.z=0;
  if(mixer){let next=s.state==='celebrate'||s.state==='win'?'wave':!s.player.grounded?'idle':Math.abs(s.player.vx)>40?'walk':'idle';if(!actions[next])next='idle';if(active!==next&&actions[next]){const a=actions[next];a.reset().fadeIn(.16).play();if(actions[active])actions[active].fadeOut(.16);active=next}mixer.update(dt)}
  starMeshes.forEach((o,i)=>{o.visible=!s.stars[i].taken;o.rotation.y=s.time*1.8;o.position.y=450-s.stars[i].y+Math.sin(s.time*3+i)*3});hazardMeshes.forEach((o,i)=>{o.position.set(s.hazards[i].x+19,0,0);o.rotation.y=Math.sin(s.time*2+i)*.12});friends.forEach((a,i)=>a.rotation.z=(s.state==='win'||s.state==='celebrate')?Math.sin(s.time*8+i)*.7:0);renderer.render(scene,camera)}
 return {render,ready:()=>!!model,loadError:()=>loadError,dispose:()=>renderer.dispose()};
}
