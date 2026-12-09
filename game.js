import {createWorld3D} from './world3d.js';
'use strict';
(() => {
  const canvas=document.getElementById('game'); let ctx;
  const W=960,H=540,G=450,END=3970;
  const screens={start:document.getElementById('startScreen'),win:document.getElementById('winScreen'),fail:document.getElementById('failScreen')};
  const bg=new Image();bg.src='./assets/landscape.webp';
  const input={left:false,right:false,jump:false}; let jumpQueued=false, sound=true, audio=null;
  let state='start',player,cam=0,time=0,celebrate=0,score=0,stars=[],hazards=[],last=0,accum=0;
  const ground=[{x:0,w:1180},{x:1255,w:1135},{x:2475,w:1650}];
  const boxes=[{x:500,y:406,w:48,h:44},{x:895,y:401,w:50,h:49},{x:1550,y:406,w:48,h:44},{x:2050,y:401,w:50,h:49},{x:2860,y:406,w:48,h:44},{x:3305,y:401,w:50,h:49}];
  const platforms=[{x:1090,y:350,w:105,h:16},{x:1250,y:340,w:100,h:16},{x:2270,y:350,w:115,h:16},{x:2470,y:344,w:110,h:16},{x:3060,y:340,w:130,h:16}];
  const starPoints=[[305,404],[510,364],[705,404],[920,360],[1140,312],[1300,301],[1460,404],[1575,365],[1770,404],[2075,360],[2320,312],[2520,305],[2720,404],[2885,365],[3120,300],[3330,360],[3550,404],[3740,404]];
  const world=createWorld3D(canvas,{ground,boxes,platforms,starPoints,end:END});
  if(!world)ctx=canvas.getContext('2d');
  else document.body.classList.add('three-dimensional');
  const reset=()=>{player={x:85,y:G-74,w:44,h:74,vx:0,vy:0,grounded:true,coyote:0,facing:1,walk:0};cam=0;time=0;celebrate=0;score=0;stars=starPoints.map(([x,y])=>({x,y,taken:false}));hazards=[{base:720,range:35,x:720,y:G-39,w:38,h:39},{base:1830,range:55,x:1830,y:G-39,w:38,h:39},{base:2700,range:35,x:2700,y:G-39,w:38,h:39},{base:3600,range:55,x:3600,y:G-39,w:38,h:39}];input.left=input.right=input.jump=false;jumpQueued=false;updateHud()};
  function updateHud(){const pct=state==='win'||state==='celebrate'?100:Math.max(0,Math.min(100,Math.round((player.x-85)/(END-85)*100)));document.getElementById('progressText').textContent=new Intl.NumberFormat('fa-IR').format(pct)+'٪';document.getElementById('progressBar').style.width=pct+'%';document.getElementById('scoreText').textContent=new Intl.NumberFormat('fa-IR').format(score)}
  const show=name=>{for(const [k,el] of Object.entries(screens))el.hidden=k!==name};
  function start(){reset();state='play';show(null);updateHud();enableAudio();last=0;}
  function home(){state='start';reset();show('start');updateHud()}
  function enableAudio(){if(!sound)return;try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume()}catch{}}
  function tone(freq,dur,at=0,type='sine',vol=.055){if(!audio||!sound)return;const t=audio.currentTime+at,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+dur+.01)}
  function win(){state='celebrate';celebrate=0;player.vx=0;player.vy=0;[523,659,784,1047].forEach((n,i)=>tone(n,.25,i*.13,'sine',.065));}
  function fail(){state='fail';tone(220,.22,0,'triangle');show('fail');updateHud()}
  const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
  function step(dt){time+=dt;if(state==='celebrate'){celebrate+=dt;player.walk+=dt*7;if(celebrate>1.5){state='win';document.getElementById('finalScore').textContent=new Intl.NumberFormat('fa-IR').format(score);show('win');updateHud()}return}if(state!=='play')return;
    hazards.forEach((h,i)=>h.x=h.base+Math.sin(time*1.1+i)*h.range);
    const dir=(input.right?1:0)-(input.left?1:0); const max=dir?225:0; player.vx += (dir*max-player.vx)*Math.min(1,dt*(dir?12:16)); if(dir){player.facing=dir;player.walk+=dt*(Math.abs(player.vx)>175?11:7)}
    if(player.grounded)player.coyote=.11;else player.coyote-=dt;
    if(jumpQueued&&player.coyote>0){player.vy=-470;player.grounded=false;player.coyote=0;tone(420,.11,0,'sine',.035)}jumpQueued=false;
    const ox=player.x, oldBottom=player.y+player.h;player.x=Math.max(0,Math.min(END+60,player.x+player.vx*dt));
    for(const b of boxes){if(overlap(player,b)){if(ox+player.w<=b.x+2)player.x=b.x-player.w;else if(ox>=b.x+b.w-2)player.x=b.x+b.w}}
    player.vy=Math.min(750,player.vy+1150*dt);player.y+=player.vy*dt;player.grounded=false;
    const solids=[...ground.map(g=>({x:g.x,y:G,w:g.w,h:90})),...boxes,...platforms];
    if(player.vy>=0){for(const b of solids){if(player.x+player.w>b.x+3&&player.x<b.x+b.w-3&&oldBottom<=b.y+5&&player.y+player.h>=b.y){player.y=b.y-player.h;player.vy=0;player.grounded=true;break}}}
    for(const s of stars)if(!s.taken&&Math.hypot(player.x+player.w/2-s.x,player.y+player.h/2-s.y)<42){s.taken=true;score+=10;tone(760,.12,0,'sine',.04)}
    if(hazards.some(h=>overlap({x:player.x+8,y:player.y+12,w:player.w-16,h:player.h-16},{x:h.x+4,y:h.y+4,w:h.w-8,h:h.h-4}))){fail();return}
    if(player.y>H+80){fail();return}if(player.x+player.w>=END){win();return}
    cam=Math.max(0,Math.min(END-740,player.x-250));updateHud();
  }
  function roundRect(c,x,y,w,h,r,fill,stroke){c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}}
  function star(c,x,y,r,color='#ffcf62'){c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?r*.48:r;c.lineTo(x+Math.cos(a)*rr,y+Math.sin(a)*rr)}c.closePath();c.fillStyle=color;c.fill();c.strokeStyle='#e2a950';c.lineWidth=1.5;c.stroke()}
  // A single reusable character drawing keeps portrait, player and victory art identical.
  function character(c,x,y,scale,phase,mode,facing=1){c.save();c.translate(x,y);c.scale(scale*facing,scale);c.translate(-22,0);const walk=mode==='run'?Math.sin(phase)*8:mode==='jump'?-5:0;const bounce=mode==='idle'?Math.sin(phase*2)*1.2:0;c.translate(0,bounce);
    c.fillStyle='#614d55';roundRect(c,8+walk*.4,61,11,13,5,'#634e57');roundRect(c,25-walk*.4,61,11,13,5,'#634e57');
    roundRect(c,7,34,30,33,13,'#e98d80');c.fillStyle='#f3ad9d';c.beginPath();c.ellipse(22,48,11,13,0,0,Math.PI*2);c.fill();
    c.strokeStyle='#d57c72';c.lineWidth=6;c.lineCap='round';c.beginPath();if(mode==='win'){c.moveTo(9,39);c.lineTo(1,28);c.moveTo(35,39);c.lineTo(43,28)}else{c.moveTo(9,40);c.lineTo(4,51+walk*.4);c.moveTo(35,40);c.lineTo(40,51-walk*.4)}c.stroke();
    c.fillStyle='#734e52';c.beginPath();c.ellipse(22,22,20,22,0,0,Math.PI*2);c.fill();c.fillStyle='#f4be9f';c.beginPath();c.ellipse(22,24,15,16,0,0,Math.PI*2);c.fill();
    c.fillStyle='#734e52';c.beginPath();c.ellipse(16,10,13,7,-.3,0,Math.PI*2);c.fill();c.beginPath();c.ellipse(33,12,7,9,-.5,0,Math.PI*2);c.fill();
    c.fillStyle='#4f4245';c.beginPath();c.arc(16,24,1.5,0,Math.PI*2);c.arc(28,24,1.5,0,Math.PI*2);c.fill();c.strokeStyle='#b76d68';c.lineWidth=1.4;c.beginPath();c.arc(22,27,4,.2,Math.PI-.2);c.stroke();c.fillStyle='#e99c90';c.beginPath();c.arc(11,29,2.5,0,Math.PI*2);c.arc(33,29,2.5,0,Math.PI*2);c.fill();
    c.fillStyle='#9ecf9d';c.beginPath();c.ellipse(8,8,6,3,-.6,0,Math.PI*2);c.ellipse(11,5,6,3,.5,0,Math.PI*2);c.fill();c.restore()}
  function drawBackground(){ctx.fillStyle='#d9eee8';ctx.fillRect(0,0,W,H);if(bg.complete&&bg.naturalWidth){let shift=(cam*.025)%100;ctx.drawImage(bg,-50-shift,-18,W+200,H+40)}ctx.fillStyle='rgba(232,250,235,.14)';ctx.fillRect(0,0,W,H);ctx.save();ctx.globalAlpha=.5;ctx.fillStyle='#fff';for(let i=0;i<5;i++){const x=((i*250-time*5)%1300+1300)%1300-100,y=55+(i%3)*24;ctx.beginPath();ctx.ellipse(x,y,42,10,0,0,Math.PI*2);ctx.fill()}ctx.restore()}
  function render(){if(world){world.render({state,player,cam,time,stars,hazards});return}drawBackground();ctx.save();ctx.translate(-cam,0);
    for(const g of ground){roundRect(ctx,g.x,G,g.w,110,0,'#d7a06c');ctx.fillStyle='#b77c55';ctx.fillRect(g.x,G+20,g.w,5);roundRect(ctx,g.x,G-5,g.w,18,8,'#7cbd81');ctx.fillStyle='#a7d497';for(let i=g.x+20;i<g.x+g.w;i+=65){ctx.beginPath();ctx.ellipse(i,G+3,13,3,0,0,7);ctx.fill()}}
    for(const p of platforms){roundRect(ctx,p.x,p.y,p.w,p.h,6,'#c9986d');roundRect(ctx,p.x,p.y-4,p.w,9,5,'#8dc58e')}
    for(const b of boxes){roundRect(ctx,b.x,b.y,b.w,b.h,7,'#d99c6e','#b97d58');ctx.strokeStyle='#bd805a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(b.x+9,b.y+9);ctx.lineTo(b.x+b.w-9,b.y+b.h-9);ctx.moveTo(b.x+b.w-9,b.y+9);ctx.lineTo(b.x+9,b.y+b.h-9);ctx.stroke()}
    for(const s of stars)if(!s.taken){ctx.save();ctx.translate(s.x,s.y+Math.sin(time*3+s.x)*3);star(ctx,0,0,12);ctx.restore()}
    for(const h of hazards){roundRect(ctx,h.x,h.y,h.w,h.h,15,'#d9918b');ctx.fillStyle='#fff5e7';ctx.beginPath();ctx.arc(h.x+12,h.y+15,4,0,7);ctx.arc(h.x+26,h.y+15,4,0,7);ctx.fill();ctx.fillStyle='#564c50';ctx.beginPath();ctx.arc(h.x+13,h.y+15,2,0,7);ctx.arc(h.x+27,h.y+15,2,0,7);ctx.fill();ctx.strokeStyle='#a55f62';ctx.lineWidth=2;ctx.beginPath();ctx.arc(h.x+19,h.y+23,5,.2,Math.PI-.2);ctx.stroke()}
    // Finish area: welcoming friends, sign and bunting.
    roundRect(ctx,END-15,263,8,187,3,'#a7795e');roundRect(ctx,END-170,254,168,46,12,'#f6e7c7','#caa982');ctx.fillStyle='#728f75';ctx.font='bold 17px Tahoma, sans-serif';ctx.textAlign='center';ctx.fillText('گپ بگانیوز',END-86,284);ctx.textAlign='start';
    for(let i=0;i<3;i++){const x=END+12+i*43,y=G-54+(state==='celebrate'||state==='win'?Math.sin(time*9+i)*5:0);ctx.fillStyle=['#e8a99b','#96c9b3','#c7abd0'][i];roundRect(ctx,x,y+25,31,29,12,ctx.fillStyle);ctx.fillStyle='#f4c5a7';ctx.beginPath();ctx.arc(x+15,y+17,15,0,7);ctx.fill();ctx.fillStyle='#6c5050';ctx.beginPath();ctx.arc(x+10,y+17,1.8,0,7);ctx.arc(x+20,y+17,1.8,0,7);ctx.fill();ctx.strokeStyle='#b97570';ctx.lineWidth=1.3;ctx.beginPath();ctx.arc(x+15,y+19,4,0,Math.PI);ctx.stroke()}
    const mode=state==='celebrate'||state==='win'?'win':!player.grounded?'jump':Math.abs(player.vx)>15?'run':'idle';character(ctx,player.x+player.w/2,player.y,1,mode==='idle'?time:player.walk,mode,player.facing);if(state==='celebrate'||state==='win'){for(let i=0;i<12;i++){let x=END-130+(i*57)%330,y=280+Math.sin(time*4+i)*30;star(ctx,x,y,4+i%3,['#f5ca71','#f3a99a','#a9d4ac'][i%3])}}
    ctx.restore();
  }
  function frame(t){if(!last)last=t;const delta=Math.min(.05,(t-last)/1000);last=t;accum+=delta;while(accum>=1/60){step(1/60);accum-=1/60}render();requestAnimationFrame(frame)}
  const keyMap={ArrowLeft:'left',ArrowRight:'right',Space:'jump',ArrowUp:'jump'};
  window.addEventListener('keydown',e=>{const k=keyMap[e.code];if(!k||state!=='play')return;e.preventDefault();if(k==='jump'&&!input.jump)jumpQueued=true;input[k]=true});
  window.addEventListener('keyup',e=>{const k=keyMap[e.code];if(!k)return;if(state==='play')e.preventDefault();input[k]=false});
  window.addEventListener('blur',()=>{input.left=input.right=input.jump=false});
  document.querySelectorAll('[data-key]').forEach(b=>{let active=false;const k=b.dataset.key;const down=e=>{if(state!=='play')return;e.preventDefault();enableAudio();active=true;b.setPointerCapture(e.pointerId);b.classList.add('active');if(k==='jump'&&!input.jump)jumpQueued=true;input[k]=true};const up=()=>{if(!active)return;active=false;b.classList.remove('active');input[k]=false};b.addEventListener('pointerdown',down);b.addEventListener('pointerup',up);b.addEventListener('pointercancel',up);b.addEventListener('lostpointercapture',up)});
  ['startBtn','playAgain','retryBtn'].forEach(id=>document.getElementById(id).addEventListener('click',start));['homeBtn','failHome'].forEach(id=>document.getElementById(id).addEventListener('click',home));
  document.getElementById('soundButton').addEventListener('click',e=>{sound=!sound;e.currentTarget.setAttribute('aria-label',sound?'قطع صدا':'فعال کردن صدا');e.currentTarget.title=sound?'قطع صدا':'فعال کردن صدا';e.currentTarget.style.opacity=sound?'1':'.45';if(sound)enableAudio()});
  const portrait=document.getElementById('portrait').getContext('2d');character(portrait,130,26,2.9,0,'idle');
  // Read-only state snapshot permits real keyboard and touch end-to-end tests without manipulating the game.
  Object.defineProperty(window,'gameSnapshot',{value:()=>Object.freeze({state,x:player.x,y:player.y,vy:player.vy,grounded:player.grounded,score,progress:state==='win'||state==='celebrate'?100:Math.round((player.x-85)/(END-85)*100),renderer:world?'3d':'2d-fallback',modelReady:world?world.ready():false,hazards:hazards.map(h=>({x:h.x}))})});
  reset();show('start');requestAnimationFrame(frame);
  if('serviceWorker' in navigator&&(location.protocol==='https:'||['localhost','127.0.0.1'].includes(location.hostname)))navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
