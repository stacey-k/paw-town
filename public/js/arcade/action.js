"use strict";
/* Arcade action games: a tiny canvas engine and five real-time games (Meteor maths, Sky gates, Catch it, Pet dash, Bop it).
   Ported from public/js/arcade.js. Each game gets G (state, input, drawing helpers) and returns {update(dt), draw(ctx)}. */
(function (root) {
  const { R, pick, shuffle, numOpts, COLS } = root.PTBank, A = root.PTArcade, KEYS = A.KEYS, INK = "#1d1a39";
  const sfx = { ok: () => PT.sfx("ok"), no: () => PT.sfx("no"), tap: () => PT.sfx("tap") };
  const MAKE = {};
  let pid = "a", H0 = null;                     // bank and host of the game being played
  const lvl = id => (H0 ? H0.level(id) : 1);

  function arcFact(){
    const mk=(text,ans)=>({text,ans,wrongs:numOpts(ans,4,0,999).filter(v=>v!==ans)});
    if(pid==="a"){const L=lvl("a-add"),max=L===1?5:10;if(L===3&&R(0,1)){const a=R(2,max),b=R(1,a-1);return mk(`${a} − ${b}`,a-b)}const a=R(1,max-1),b=R(1,max-a);return mk(`${a} + ${b}`,a+b)}
    const t=R(0,2),L=lvl("b-times");
    if(t===0){const k=pick(L===1?[2,10]:L===2?[2,5,10]:[2,3,5,10]),n=R(1,10);return mk(`${n} × ${k}`,n*k)}
    if(t===1){const a=R(3,12),b=R(2,20-a);return mk(`${a} + ${b}`,a+b)}
    const a=R(8,20),b=R(2,a-2);return mk(`${a} − ${b}`,a-b);
  }
  function arcRule(){
    const numRule=(label,lo,hi,test)=>({label,make(){const want=Math.random()<.45;let v,g=0;do{v=R(lo,hi)}while(test(v)!==want&&g++<200);return {text:String(v),ok:test(v)}}});
    if(pid==="a"){const t=R(0,2);
      if(t===0){const n=R(1,9);return numRule(`Catch the number ${n}`,Math.max(1,n-3),Math.min(9,n+3),v=>v===n)}
      if(t===1){const n=R(3,6);return numRule(`Numbers bigger than ${n}`,1,10,v=>v>n)}
      const L=pick("smtapn".split("")),pool="smtapnbdgkorc".split("");return {label:`Catch the letter ${L}`,make(){const c=Math.random()<.45?L:pick(pool.filter(x=>x!==L));return {text:c,ok:c===L}}}}
    return pick([numRule("Even numbers",1,60,v=>v%2===0),numRule("Odd numbers",1,60,v=>v%2===1),numRule("Numbers in the 5 times table",1,60,v=>v%5===0),numRule("Numbers in the 3 times table",1,36,v=>v%3===0),
      numRule("Numbers in the 10 times table",1,120,v=>v%10===0),numRule("Numbers bigger than 50",1,99,v=>v>50)]);
  }

  /** The engine: canvas, score, three hearts, taps and keys; the game over screen hands the score to the host. */
  function arcadeGame(H, help, setup){
    return {arcade:true,click(){},render(){
      pid=H.bank;H0=H;
      H.show(`<div class="aq" id="aq"></div><div class="row spread" style="width:100%"><span class="pill">Score <b id="asc">0</b></span><span class="pill" id="alv">❤️❤️❤️</span></div>
        <canvas class="arc" id="ac" width="360" height="520"></canvas><p>${help} ${PT.speakBtn(help)}</p>`);
      PT.sayIfOn(help);
      const $=id=>document.getElementById(id),cv=$("ac"),ctx=cv.getContext("2d"),img=H.petImage();
      const G={W:360,H:520,score:0,lives:3,t:0,over:false,px:180,py:260,down:false,taps:[],flash:0,ctx,
        setQ(t){const e=$("aq");if(e)e.textContent=t;PT.sayIfOn(t)},
        add(n){G.score+=n;$("asc").textContent=G.score;sfx.ok()},
        hurt(){if(G.over)return;G.lives--;$("alv").textContent="❤️".repeat(Math.max(0,G.lives))||"💔";sfx.no();G.flash=.3;if(G.lives<=0)G.end()},
        end(){if(G.over)return;G.over=true;H.later(()=>H.end(G.score),900)},
        emoji(e,x,y,s){ctx.font=s+"px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle="#000";ctx.fillText(e,x,y)},
        text(t,x,y,s,col){ctx.font=`800 ${s}px "Baloo 2","Trebuchet MS",sans-serif`;ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillStyle=col||INK;ctx.fillText(t,x,y)},
        ball(x,y,r,fill){ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke()},
        box(x,y,w,h,fill,rad){ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,rad||8);else ctx.rect(x,y,w,h);ctx.fillStyle=fill;ctx.fill();ctx.lineWidth=3;ctx.strokeStyle=INK;ctx.stroke()},
        pet(x,y,s){if(img&&img.complete&&img.naturalWidth)ctx.drawImage(img,x-s/2,y-s*.6,s,s*1.2);else G.emoji(H.face(),x,y,s*.8)}};
      const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*G.W/r.width,(e.clientY-r.top)*G.H/r.height]};
      cv.addEventListener("pointerdown",e=>{e.preventDefault();const p=pos(e);G.px=p[0];G.py=p[1];G.down=true;G.taps.push(p)});
      cv.addEventListener("pointermove",e=>{const p=pos(e);G.px=p[0];G.py=p[1]});
      for(const ev of ["pointerup","pointercancel","pointerleave"])cv.addEventListener(ev,()=>{G.down=false});
      const g=setup(G);let last=performance.now();
      const frame=now=>{if(!H.alive())return;const dt=Math.min(.05,(now-last)/1000);last=now;
        if(KEYS[" "]&&!G.spaceHeld)G.taps.push([G.px,G.py]);G.spaceHeld=!!KEYS[" "];
        if(!G.over){G.t+=dt;g.update(dt)}
        ctx.clearRect(0,0,G.W,G.H);g.draw(ctx);
        if(G.flash>0){G.flash-=dt;ctx.fillStyle="rgba(229,56,59,.28)";ctx.fillRect(0,0,G.W,G.H)}
        if(G.over){ctx.fillStyle="rgba(29,26,57,.55)";ctx.fillRect(0,0,G.W,G.H);G.text("Well played!",G.W/2,G.H/2,40,"#fff")}
        G.taps.length=0;requestAnimationFrame(frame)};
      requestAnimationFrame(frame);
    }};
  }
const sky=(G,top,bot)=>{const c=G.ctx,g=c.createLinearGradient(0,0,0,G.H);g.addColorStop(0,top);g.addColorStop(1,bot);c.fillStyle=g;c.fillRect(0,0,G.W,G.H)};

MAKE.meteor=H=>arcadeGame(H,"Tap the meteor with the right answer before it lands.",G=>{
  const slow=pid==="a",n=slow?3:4,booms=[],stars=Array.from({length:30},()=>[R(0,360),R(0,440),Math.random()*1.6+.4]);let wave,speed=slow?26:38;
  const next=()=>{const f=arcFact(),vals=shuffle([f.ans,...f.wrongs.slice(0,n-1)]);G.setQ(f.text+" = ?");speed+=slow?1.5:3;
    wave={y:-20,items:vals.map((v,i)=>({v,x:(i+.5)*G.W/n,ok:v===f.ans,dead:false,off:R(0,50)}))}};
  next();
  return {update(dt){wave.y+=speed*dt;
    for(const [x,y] of G.taps){const m=wave.items.find(m=>!m.dead&&Math.hypot(x-m.x,y-(wave.y-m.off))<42);if(!m)continue;
      if(m.ok){booms.push({x:m.x,y:wave.y-m.off,t:.45});G.add(1);next()}else{m.dead=true;G.hurt()}break}
    const right=wave.items.find(m=>m.ok);if(wave.y-right.off>G.H-70){G.hurt();if(!G.over)next()}
    for(const b of booms)b.t-=dt;while(booms.length&&booms[0].t<=0)booms.shift()},
   draw(c){sky(G,"#1d1a39","#4a3f8f");c.fillStyle="#fff";for(const s of stars){c.beginPath();c.arc(s[0],s[1],s[2],0,7);c.fill()}
    c.fillStyle="#2fcf85";c.fillRect(0,G.H-44,G.W,44);c.strokeStyle=INK;c.lineWidth=3;c.strokeRect(-4,G.H-44,G.W+8,60);
    G.emoji("🏠",60,G.H-56,34);G.emoji("🏫",180,G.H-60,40);G.emoji("🌳",290,G.H-58,36);G.pet(120,G.H-52,40);
    for(const m of wave.items){if(m.dead)continue;const y=wave.y-m.off;c.fillStyle="rgba(255,159,28,.55)";c.beginPath();c.moveTo(m.x-22,y-10);c.lineTo(m.x,y-70);c.lineTo(m.x+22,y-10);c.fill();
      G.ball(m.x,y,32,"#b0764a");G.text(m.v,m.x,y+2,28,"#fff")}
    for(const b of booms)G.emoji("💥",b.x,b.y,40+60*(.45-b.t))}};
});

MAKE.gates=H=>arcadeGame(H,"Slide your finger up and down (or use the arrow keys) to fly through the gap with the right answer.",G=>{
  const slow=pid==="a",n=slow?2:3,X=70;let y=G.H/2,gate,speed=slow?70:95,clouds=[[60,80],[220,160],[140,330],[300,420]];
  const next=()=>{const f=arcFact(),vals=shuffle([f.ans,...f.wrongs.slice(0,n-1)]);G.setQ(f.text+" = ?");speed+=slow?3:5;gate={x:G.W+60,vals,ok:vals.indexOf(f.ans),done:false}};
  next();G.py=y;
  return {update(dt){
    if(KEYS.ArrowUp)G.py=Math.max(20,G.py-260*dt);if(KEYS.ArrowDown)G.py=Math.min(G.H-20,G.py+260*dt);
    y+=(G.py-y)*Math.min(1,dt*9);gate.x-=speed*dt;for(const c of clouds){c[0]-=20*dt;if(c[0]<-50)c[0]=G.W+50}
    if(!gate.done&&gate.x<X+8){gate.done=true;const h=G.H/n,i=Math.floor(y/h),inGap=Math.abs(y-(i+.5)*h)<h/2-22;
      if(inGap&&i===gate.ok)G.add(1);else G.hurt()}
    if(gate.x<-60&&!G.over)next()},
   draw(c){sky(G,"#8fd8ff","#e8f8ff");for(const cl of clouds)G.emoji("☁️",cl[0],cl[1],46);
    const h=G.H/n;for(let i=0;i<n;i++){const top=i*h;G.box(gate.x-22,top-10,44,32,"#2fa866");G.box(gate.x-22,top+h-22,44,32,"#2fa866");
      if(!gate.done||gate.x>X-40){G.ball(gate.x+52,top+h/2,28,"#fff");G.text(gate.vals[i],gate.x+52,top+h/2+2,26)}}
    G.pet(X,y,54)}};
});

MAKE.catch=H=>arcadeGame(H,"Slide the basket (or use the arrow keys). Catch only the right ones!",G=>{
  const slow=pid==="a",items=[];let rule=arcRule(),bx=G.W/2,timer=0,caught=0,gap=slow?1.5:1.1,speed=slow?70:100;G.setQ(rule.label);G.px=bx;
  return {update(dt){
    if(KEYS.ArrowLeft)G.px=Math.max(30,G.px-320*dt);if(KEYS.ArrowRight)G.px=Math.min(G.W-30,G.px+320*dt);
    bx+=(G.px-bx)*Math.min(1,dt*12);timer-=dt;
    if(timer<=0){timer=gap;const it=rule.make();items.push({...it,x:R(34,G.W-34),y:-30,col:pick(COLS)})}
    for(const it of items){it.y+=speed*dt;
      if(!it.gone&&it.y>G.H-86&&it.y<G.H-40&&Math.abs(it.x-bx)<46){it.gone=true;
        if(it.ok){G.add(1);caught++;speed+=slow?2:4;gap=Math.max(.6,gap-.02);if(caught%6===0){rule=arcRule();G.setQ(rule.label);items.forEach(o=>o.gone=true)}}else G.hurt()}}
    while(items.length&&(items[0].y>G.H+40||items[0].gone))items.shift()},
   draw(c){sky(G,"#ffe9a8","#ffd1dc");c.fillStyle="#8fdc7a";c.fillRect(0,G.H-30,G.W,30);
    for(const it of items){if(it.gone)continue;G.ball(it.x,it.y,27,it.col);G.text(it.text,it.x,it.y+2,it.text.length>2?20:26)}
    G.pet(bx,G.H-52,46);G.box(bx-44,G.H-82,88,26,"#c98a4b",10);c.strokeStyle=INK;c.lineWidth=2;for(let i=-30;i<=30;i+=15){c.beginPath();c.moveTo(bx+i,G.H-82);c.lineTo(bx+i,G.H-56);c.stroke()}}};
});

MAKE.hop=H=>arcadeGame(H,"Tap (or press space) to jump. You can jump twice. Dodge the rocks and grab the stars!",G=>{
  const slow=pid==="a",GY=G.H-90,X=80,obs=[],stars=[];let y=GY,vy=0,jumps=0,speed=slow?120:160,nextObs=1.5,nextStar=1,safe=0,scroll=0;G.setQ("Jump the rocks, grab the stars");
  return {update(dt){
    if(G.taps.length&&jumps<2){vy=-430;jumps++;sfx.tap()}
    vy+=1100*dt;y+=vy*dt;if(y>=GY){y=GY;vy=0;jumps=0}
    speed+=dt*(slow?2:4);scroll+=speed*dt;safe-=dt;nextObs-=dt;nextStar-=dt;
    if(nextObs<=0){nextObs=(slow?2.4:1.7)+Math.random()*1.3;obs.push({x:G.W+30,w:30,h:R(26,slow?36:48),e:pick(["🪨","🌵","🪵"])})}
    if(nextStar<=0){nextStar=1+Math.random()*1.4;stars.push({x:G.W+20,y:GY-R(20,150)})}
    for(const o of obs){o.x-=speed*dt;if(!o.passed&&o.x<X-30){o.passed=true}
      if(safe<=0&&Math.abs(o.x-X)<o.w/2+16&&y>GY-o.h+8){safe=1.2;G.hurt()}}
    for(const s of stars){s.x-=speed*dt;if(!s.got&&Math.hypot(s.x-X,s.y-(y-26))<34){s.got=true;G.add(1)}}
    while(obs.length&&obs[0].x<-40)obs.shift();while(stars.length&&(stars[0].x<-30||stars[0].got))stars.shift()},
   draw(c){sky(G,"#7fd3ff","#e3f6ff");G.emoji("☀️",300,70,50);
    for(let i=0;i<4;i++){const hx=((i*160-scroll*.3)%640+640)%640-120;c.fillStyle="#6fcf7f";c.beginPath();c.arc(hx,GY+60,110,0,7);c.fill()}
    c.fillStyle="#c98a4b";c.fillRect(0,GY+20,G.W,G.H);c.fillStyle="#2fa866";c.fillRect(0,GY+20,G.W,14);
    c.fillStyle="rgba(29,26,57,.25)";for(let i=0;i<8;i++){const sx=((i*60-scroll)%480+480)%480-40;c.fillRect(sx,GY+50,26,6)}
    for(const o of obs)G.emoji(o.e,o.x,GY+22-o.h/2,o.h+8);
    for(const s of stars)if(!s.got)G.emoji("⭐",s.x,s.y,30);
    if(safe<=0||Math.floor(G.t*12)%2)G.pet(X,y-8,56)}};
});

MAKE.whack=H=>arcadeGame(H,"Bop the right ones before they hide. Leave the wrong ones alone!",G=>{
  const slow=pid==="a",holes=Array.from({length:9},(_,i)=>({x:60+(i%3)*120,y:170+Math.floor(i/3)*120,it:null,t:0,hit:0}));let rule=arcRule(),timer=.5,left=45,hits=0;G.setQ(rule.label);
  return {update(dt){left-=dt;if(left<=0){left=0;return G.end()}timer-=dt;
    if(timer<=0){timer=slow?1:.7;const free=holes.filter(h=>!h.it);if(free.length){const h=pick(free);h.it=rule.make();h.t=slow?2.6:1.8;h.hit=0}}
    for(const h of holes){if(h.hit>0){h.hit-=dt;if(h.hit<=0)h.it=null;continue}if(h.it){h.t-=dt;if(h.t<=0)h.it=null}}
    for(const [x,y] of G.taps){const h=holes.find(h=>h.it&&h.hit<=0&&Math.hypot(x-h.x,y-(h.y-20))<50);if(!h)continue;
      if(h.it.ok){h.hit=.3;G.add(1);hits++;if(hits%6===0){rule=arcRule();G.setQ(rule.label);holes.forEach(o=>{if(o!==h)o.it=null})}}else{h.it=null;G.hurt()}}},
   draw(c){sky(G,"#b6ec9a","#6fcf7f");G.text("⏱ "+Math.ceil(left),G.W/2,50,34);
    for(const h of holes){c.fillStyle="#5a3a2e";c.beginPath();c.ellipse(h.x,h.y+14,46,18,0,0,7);c.fill();c.lineWidth=3;c.strokeStyle=INK;c.stroke();
      if(h.it){const up=h.hit>0?6:Math.min(1,(h.t>.3?1:h.t/.3))*0;G.ball(h.x,h.y-20+up,34,h.hit>0?"#2fcf85":"#ffd23f");G.text(h.it.text,h.x,h.y-18,h.it.text.length>2?22:28);if(h.hit>0)G.emoji("⭐",h.x+30,h.y-50,24)}}}};
});

  const INFO = [["meteor", "☄️", "Meteor maths", "Tap the meteor with the right answer", [5, 8]], ["gates", "🪂", "Sky gates", "Fly through the right answer", [4, 7]],
    ["catch", "🧺", "Catch it", "Catch only the right ones", [6, 10]], ["hop", "💨", "Pet dash", "Jump the rocks, grab the stars", [8, 14]],
    ["whack", "🔨", "Bop it", "Bop the right ones before they hide", [6, 10]]];
  for (const [k, ico, name, bl, tg] of INFO) A.add({ id: "x-" + k, ico, name, bl, shelf: "action", target: tg }, MAKE[k]);
})(window);
