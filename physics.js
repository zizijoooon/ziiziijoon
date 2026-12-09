import * as CANNON from './vendor/cannon-es.js';

// 50 screen units represent one metre. Character and level collide in a
// real 3D rigid-body world; lateral motion is constrained to the platform plane.
export function createPhysics({ground,boxes,platforms}){
 const scale=50,world=new CANNON.World({gravity:new CANNON.Vec3(0,-9.81,0)});
 world.broadphase=new CANNON.SAPBroadphase(world);world.solver.iterations=10;
 const surface=new CANNON.Material('surface');const actorMaterial=new CANNON.Material('actor');
 world.addContactMaterial(new CANNON.ContactMaterial(surface,actorMaterial,{friction:0,restitution:0,contactEquationStiffness:1e8,contactEquationRelaxation:4}));
 function block(x,y,w,h,depth){const body=new CANNON.Body({mass:0,material:surface,shape:new CANNON.Box(new CANNON.Vec3(w/scale/2,h/scale/2,depth/scale/2)),position:new CANNON.Vec3((x+w/2)/scale,(450-y-h/2)/scale,0)});world.addBody(body)}
 ground.forEach(g=>block(g.x,450,g.w,120,160));boxes.forEach(b=>block(b.x,b.y,b.w,b.h,65));platforms.forEach(p=>block(p.x,p.y,p.w,p.h,100));
 const actor=new CANNON.Body({mass:60,material:actorMaterial,fixedRotation:true,linearDamping:0,shape:new CANNON.Box(new CANNON.Vec3(22/scale,37/scale,12/scale)),linearFactor:new CANNON.Vec3(1,1,0)});world.addBody(actor);
 let onGround=true,coyote=.11;
 function reset(){actor.position.set((85+22)/scale,74/2/scale+0.005,0);actor.velocity.set(0,0,0);actor.angularVelocity.set(0,0,0);actor.wakeUp();onGround=true;coyote=.11;}
 function step(dt,dir,jump){const target=dir*4.5,accel=onGround?18:11;const dx=target-actor.velocity.x;actor.velocity.x+=Math.max(-accel*dt,Math.min(accel*dt,dx));if(onGround)coyote=.11;else coyote-=dt;
  let jumped=false;if(jump&&coyote>0){actor.velocity.y=5.9;coyote=0;onGround=false;jumped=true}
  world.step(dt);if(actor.position.x<22/scale){actor.position.x=22/scale;actor.velocity.x=Math.max(actor.velocity.x,0)}
  onGround=world.contacts.some(c=>{if(c.bi===actor)return c.ni.y<-.55;if(c.bj===actor)return c.ni.y>.55;return false});
  return {x:actor.position.x*scale-22,y:450-(actor.position.y*scale+37),vx:actor.velocity.x*scale,vy:-actor.velocity.y*scale,grounded:onGround,coyote,jumped};
 }
 reset();return {reset,step};
}
