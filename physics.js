import * as CANNON from './vendor/cannon-es.js';

// 50 pixels per metre. The scene uses true rigid-body contact and gravity,
// constrained to a side-scrolling plane to keep the original controls.
export function createPhysics({ground,boxes,platforms}){
 const scale=50,world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.81,0)});
 world.broadphase=new CANNON.SAPBroadphase(world);world.solver.iterations=14;world.allowSleep=false;
 const surface=new CANNON.Material('surface'),actorMaterial=new CANNON.Material('actor'),crateMaterial=new CANNON.Material('crate'),personMaterial=new CANNON.Material('person');
 const contact=(a,b,friction,restitution=0)=>world.addContactMaterial(new CANNON.ContactMaterial(a,b,{friction,restitution,contactEquationStiffness:1e8,contactEquationRelaxation:4}));
 contact(surface,actorMaterial,0);contact(surface,crateMaterial,0);contact(crateMaterial,actorMaterial,0);contact(personMaterial,actorMaterial,.1,.04);
 function makeBlock(b,mass,material,depth){const body=new CANNON.Body({mass,material,fixedRotation:true,linearDamping:mass?.35:0,shape:new CANNON.Box(new CANNON.Vec3(b.w/scale/2,b.h/scale/2,depth/scale/2)),position:new CANNON.Vec3((b.x+b.w/2)/scale,(450-b.y-b.h/2)/scale,0),linearFactor:new CANNON.Vec3(1,1,0)});world.addBody(body);return body}
 ground.forEach(g=>makeBlock({x:g.x,y:450,w:g.w,h:120},0,surface,160));platforms.forEach(p=>makeBlock(p,0,surface,100));
 const crates=boxes.map(b=>makeBlock(b,28,crateMaterial,65));
 const actor=new CANNON.Body({mass:60,material:actorMaterial,fixedRotation:true,linearDamping:0,shape:new CANNON.Box(new CANNON.Vec3(22/scale,37/scale,12/scale)),linearFactor:new CANNON.Vec3(1,1,0)});world.addBody(actor);
 const people=Array.from({length:4},()=>{const body=new CANNON.Body({type:CANNON.Body.KINEMATIC,mass:0,material:personMaterial,fixedRotation:true,shape:new CANNON.Box(new CANNON.Vec3(16/scale,30/scale,12/scale))});world.addBody(body);return body});
 let onGround=true,coyote=.11;
 function reset(){actor.position.set((85+22)/scale,74/2/scale+.005,0);actor.velocity.set(0,0,0);actor.angularVelocity.set(0,0,0);actor.wakeUp();crates.forEach((b,i)=>{const p=boxes[i];b.position.set((p.x+p.w/2)/scale,(450-p.y-p.h/2)/scale,0);b.velocity.set(0,0,0);b.angularVelocity.set(0,0,0);b.wakeUp()});people.forEach(b=>{b.position.set(-100,30/scale,0);b.velocity.set(0,0,0)});onGround=true;coyote=.11}
 function step(dt,dir,jump,hazards){const target=dir*4.5,accel=onGround?18:11,dx=target-actor.velocity.x;actor.velocity.x+=Math.max(-accel*dt,Math.min(accel*dt,dx));if(onGround)coyote=.11;else coyote-=dt;
  let jumped=false;if(jump&&coyote>0){actor.velocity.y=5.9;coyote=0;onGround=false;jumped=true}
  people.forEach((body,i)=>{const h=hazards[i],velocity=h.speed/scale;body.position.set((h.x+19)/scale-velocity*dt,30/scale,0);body.velocity.set(velocity,0,0);body.aabbNeedsUpdate=true});
  world.step(dt);if(actor.position.x<22/scale){actor.position.x=22/scale;actor.velocity.x=Math.max(actor.velocity.x,0)}
  let hitPerson=false;onGround=false;for(const c of world.contacts){if(c.bi!==actor&&c.bj!==actor)continue;const other=c.bi===actor?c.bj:c.bi;if(people.includes(other))hitPerson=true;if(c.bi===actor&&c.ni.y<-.55)onGround=true;if(c.bj===actor&&c.ni.y>.55)onGround=true}
  const blockPositions=crates.map((b,i)=>({x:b.position.x*scale-boxes[i].w/2,y:450-(b.position.y*scale+boxes[i].h/2),w:boxes[i].w,h:boxes[i].h}));
  return {x:actor.position.x*scale-22,y:450-(actor.position.y*scale+37),vx:actor.velocity.x*scale,vy:-actor.velocity.y*scale,grounded:onGround,coyote,jumped,hitPerson,blocks:blockPositions};
 }
 reset();return {reset,step};
}
