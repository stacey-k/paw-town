"use strict";
/* Arcade puzzle room: Memory match, Bubble pop, Feed Munch, Mini sudoku, Copy cat, Maze, Rocket race and Art pad.
   Ported from core.js (games). makers(H) gives every game the host H from arcade.js in place of the old globals. */
(function (root) {
  const { R, pick, shuffle, sample, STICKERS, sudokuGrid, sudokuBad, makeMaze } = root.PTBank, A = root.PTArcade, INK = "#1d1a39";
  let audio = null;
  function tone(f, d) {
    if (!PT.family || !PT.family.sound) return;
    try {
      audio = audio || new (root.AudioContext || root.webkitAudioContext)();
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
      o.frequency.value = f; g.gain.setValueAtTime(0.14, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
      o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + d);
    } catch (e) { /* no audio */ }
  }

  function makers(H) {
    const pid = H.bank, P = { get face() { return H.face(); } }, ACTS = { [pid]: H.acts() };
    const sfx = { ok: () => PT.sfx("ok"), no: () => PT.sfx("no"), tap: () => PT.sfx("tap") };
    const $ = id => document.getElementById(id), later = H.later, lvl = id => H.level(id);
    const show = h => H.show(h), gameShell = (title, body) => body;
    const gameWin = (id, line, score, lower) => H.win(line, score, lower), gameLose = (id, line) => H.lose(line);
    const shake = el => { el.classList.remove("no"); void el.offsetWidth; el.classList.add("no"); };
    const stickerCount = () => Math.min(STICKERS.length, Math.floor(PT.me().stars / 8));
    const optsHTML = q => `<div class="opts n${q.opts.length}">${q.opts.map((o, i) => `<button class="opt" data-opt="${i}">${o.h}</button>`).join("")}</div>`;
    return {
 mem(id){
  let cards;
  if(pid==="a")cards=sample(["🐶","🐱","🦁","🐸","🐙","🦋","🚀","🌈","🍓","⭐"],6).flatMap(e=>[{k:e,f:e},{k:e,f:e}]);
  else{const all=[];for(const t of [2,3,5,10])for(let n=2;n<=10;n++)all.push([n,t]);const seen=new Set,facts=[];
    for(const [n,t] of shuffle(all)){if(!seen.has(n*t)&&facts.length<8){seen.add(n*t);facts.push([n,t])}}
    cards=facts.flatMap(([n,t])=>[{k:n*t,f:`${n} × ${t}`},{k:n*t,f:String(n*t)}])}
  cards=shuffle(cards);let open=[],got=0,moves=0,busy=false;
  return {render(){show(gameShell(pid==="a"?"Memory match":"Maths match",`<p>Turn over two cards. Find the ones that go together.</p><div class="board" style="width:100%">${cards.map((c,i)=>`<button class="mem" data-g="${i}" aria-label="card"></button>`).join("")}</div>`))},
   click(el){const i=+el.dataset.g;if(busy||open.includes(i)||el.classList.contains("got"))return;sfx.tap();el.textContent=cards[i].f;el.classList.add("up");open.push(i);
    if(open.length<2)return;moves++;const [a,b]=open,ea=document.querySelector(`[data-g="${a}"]`),eb=el;
    if(cards[a].k===cards[b].k){ea.classList.add("got");eb.classList.add("got");open=[];got++;sfx.ok();if(got===cards.length/2)later(()=>gameWin(id,`You found every pair in ${moves} turns.`,moves,true),700)}
    else{busy=true;later(()=>{ea.textContent="";eb.textContent="";ea.classList.remove("up");eb.classList.remove("up");open=[];busy=false},900)}}};
 },
 pop(id){
  const step=pid==="a"?1:pick([2,5,10,3]),count=pid==="a"?10:12;const nums=Array.from({length:count},(_,i)=>(i+1)*step);let at=0;const t0=Date.now();
  return {render(){show(gameShell("Bubble pop",`<p id="find" style="font-family:var(--display);font-weight:800;font-size:1.5rem">${pid==="a"?"Find 1":`Count in ${step}s. Start at ${step}.`}</p>
    <div class="board" style="width:100%">${shuffle(nums).map(n=>`<button class="bubble" data-g="${n}">${n}</button>`).join("")}</div>`))},
   click(el){if(+el.dataset.g!==nums[at]){sfx.no();return shake(el)}
    sfx.ok();el.classList.add("gone");at++;
    if(at===nums.length){const s=Math.round((Date.now()-t0)/1000);return later(()=>gameWin(id,`All popped in ${s} seconds.`,s,true),400)}
    if(pid==="a")$("find").textContent="Find "+nums[at]}};
 },
 feed(id){
  let n=0,want=0,roundNo=0,locked=false;const next=()=>{let w;do{w=R(3,10)}while(w===want);want=w;n=0;locked=false};next();
  const draw=()=>{show(gameShell("Feed Munch",`<div class="monster">👾</div><h2 class="q">Munch wants ${want} apples</h2>
    <div class="tummy" id="tum" aria-label="apples fed">${"🍎".repeat(n)}</div>
    <div class="row" style="justify-content:center"><button class="btn big" data-g="add">🍎 Feed</button><button class="btn" data-g="undo">Take one back</button></div>
    <button class="btn big go" data-g="done">Done!</button><p class="fb" id="fb" aria-live="polite">Round ${roundNo+1} of 5</p>`))};
  return {render:draw,click(el){if(locked)return;const a=el.dataset.g,fb=$("fb"),tum=$("tum");
    if(a==="add"&&n<12){n++;sfx.tap();tum.textContent="🍎".repeat(n)}
    else if(a==="undo"&&n>0){n--;tum.textContent="🍎".repeat(n)}
    else if(a==="done"){if(n===want){locked=true;sfx.ok();fb.textContent="Yum! Thank you!";roundNo++;later(()=>{if(roundNo===5)return gameWin(id,"Munch is full and happy.",null);next();draw()},1000)}
      else{sfx.no();fb.textContent=`Munch wanted ${want}. Count them again.`}}}};
 },
 sud(id){
  const sol=sudokuGrid().flat();const hide=new Set(sample([...Array(16).keys()],7));const c=sol.map((v,i)=>hide.has(i)?0:v);let sel=[...hide].sort((a,b)=>a-b)[0];
  const draw=()=>{const bad=sudokuBad(c);show(gameShell("Mini sudoku",`<p>Every row, column and box needs 1, 2, 3 and 4.</p>
    <div class="sud">${c.map((v,i)=>`<button class="cell ${hide.has(i)?"":"given"} ${i===sel?"sel":""} ${bad.has(i)&&hide.has(i)?"bad":""}" ${hide.has(i)?`data-g="c${i}"`:"disabled"} aria-label="row ${(i>>2)+1} column ${(i&3)+1}">${v||""}</button>`).join("")}</div>
    <div class="pad">${[1,2,3,4].map(v=>`<button class="btn" data-g="n${v}">${v}</button>`).join("")}<button class="btn" data-g="n0">Clear</button></div>`));
    return bad};
  return {render:draw,click(el){const g=el.dataset.g;if(g[0]==="c"){sel=+g.slice(1);sfx.tap();draw();return}
    c[sel]=+g.slice(1);sfx.tap();const bad=draw();
    if(!c.includes(0)&&!bad.size)later(()=>gameWin(id,"Every row, column and box is right.",null),500)}};
 },
 simon(id){
  const cols=["var(--maths)","var(--spell)","var(--puzzle)","var(--games)"],fr=[330,415,494,587],target=pid==="a"?3:5;let seq=[],pos=0,showing=true;
  const flash=(i,ms)=>{const el=document.querySelector(`[data-g="p${i}"]`);if(!el)return;el.classList.add("lit");tone(fr[i],.25);setTimeout(()=>el.classList.remove("lit"),ms)};
  const play=()=>{showing=true;seq.push(R(0,3));pos=0;$("fb").textContent="Watch carefully…";seq.forEach((p,i)=>later(()=>flash(p,380),700+i*620));later(()=>{showing=false;$("fb").textContent="Your turn!"},700+seq.length*620)};
  return {render(){show(gameShell("Copy cat",`<p>Watch the colours light up, then tap them in the same order. Remember ${target} to win.</p><div class="pads">${cols.map((c,i)=>`<button class="padb" data-g="p${i}" style="--pc:${c}" aria-label="colour ${i+1}"></button>`).join("")}</div><p class="fb" id="fb" aria-live="polite"></p>`));play()},
   click(el){if(showing)return;const i=+el.dataset.g[1];flash(i,200);
    if(i!==seq[pos]){sfx.no();showing=true;const score=seq.length-1;return later(()=>score>=target?gameWin(id,`You remembered ${score} in a row.`,score,false):gameLose(id,`You remembered ${score}. Get ${target} to win a star.`),700)}
    pos++;if(pos===seq.length){showing=true;$("fb").textContent=`${seq.length} done!`;later(play,600)}}};
 },
 maze(id){
  const w=pid==="a"?5:8,h=w,c=makeMaze(w,h);let at=0,moves=0;const goal=w*h-1,DIR={u:[-w,1],r:[1,2],d:[w,4],l:[-1,8]};
  const grid=()=>c.map((b,i)=>`<div style="border-color:${[1,2,4,8].map(k=>b&k?"transparent":INK).join(" ")}">${i===at?P.face:i===goal?"⭐":""}</div>`).join("");
  const go=k=>{const d=DIR[k];if(!d||!(c[at]&d[1]))return sfx.no();at+=d[0];moves++;sfx.tap();$("mz").innerHTML=grid();if(at===goal)later(()=>gameWin(id,`You escaped the maze in ${moves} moves.`,null),300)};
  return {render(){show(gameShell("Maze",`<p>Help ${P.face} reach the star.</p><div class="maze" id="mz" style="grid-template-columns:repeat(${w},1fr)">${grid()}</div>
    <div class="arrows"><button class="btn u" data-g="u" aria-label="up">▲</button><button class="btn l" data-g="l" aria-label="left">◀</button><button class="btn d" data-g="d" aria-label="down">▼</button><button class="btn r" data-g="r" aria-label="right">▶</button></div>`))},
   click(el){go(el.dataset.g)},key(k){const m={ArrowUp:"u",ArrowRight:"r",ArrowDown:"d",ArrowLeft:"l"}[k];if(m){go(m);return true}}};
 },
 rocket(id){
  const acts=ACTS[pid].filter(a=>a.sub==="maths"),target=pid==="a"?4:8;let score=0,left=60,q=null,t0=0;
  const ask=()=>{q=pick(acts).gen(lvl(acts[0].id),{});$("rq").innerHTML=`<h2 class="q ${q.eq?"eq":""}">${q.q}</h2>${q.hint?`<p class="hint">${q.hint}</p>`:""}<div class="vis">${q.vis||""}</div>${optsHTML(q).replace(/data-opt=/g,"data-g=")}`};
  return {render(){show(gameShell("Rocket race",`<div class="row spread" style="width:100%"><span class="pill">⏱ <span id="rt">60</span></span><span class="pill">🚀 <span id="rs">0</span></span></div>
    <div class="track"><span id="rk" style="left:2%">🚀</span></div><p>Answer as many as you can. Reach ${target} to land on the Moon 🌙</p><div id="rq" style="width:100%;display:flex;flex-direction:column;gap:14px"></div>`));ask();
    t0=tick;const iv=setInterval(()=>{if(tick!==t0)return clearInterval(iv);left--;const e=$("rt");if(e)e.textContent=left;
      if(left<=0){clearInterval(iv);score>=target?gameWin(id,`You answered ${score} in 60 seconds and reached the Moon.`,score,false):gameLose(id,`You answered ${score}. Get ${target} to reach the Moon.`)}},1000)},
   click(el){const o=q.opts[+el.dataset.g];if(!o)return;if(!o.ok){sfx.no();el.classList.add("no");return}
    sfx.ok();score++;$("rs").textContent=score;$("rk").style.left=Math.min(96,2+score*94/target)+"%";ask()}};
 },
 draw(id){
  const cols=[INK,"#ff6b5e","#ff9f1c","#ffd23f","#2fcf85","#4f9bff","#b184ff","#ff8fc7","#8a5a2b","#ffffff"],stamps=["⭐","❤️","🌸",...STICKERS.slice(0,stickerCount())];let col=cols[1],size=8,stamp="",cv,ctx,down=false,last=null;
  const tools=()=>`<div class="tools">${cols.map(c=>`<button data-g="c${c}" style="--pc:${c}" aria-pressed="${!stamp&&c===col}" aria-label="colour"></button>`).join("")}</div>
    <div class="tools">${[4,8,16].map(s=>`<button data-g="s${s}" aria-pressed="${!stamp&&s===size}" aria-label="brush size ${s}"><span style="display:inline-block;width:${s+4}px;height:${s+4}px;border-radius:50%;background:${INK}"></span></button>`).join("")}
    ${stamps.map(s=>`<button data-g="t${s}" aria-pressed="${stamp===s}" aria-label="stamp ${s}">${s}</button>`).join("")}</div>`;
  const pos=e=>{const r=cv.getBoundingClientRect();return [(e.clientX-r.left)*cv.width/r.width,(e.clientY-r.top)*cv.height/r.height]};
  return {render(){show(gameShell("Art pad",`<canvas class="draw" id="cv" width="700" height="460"></canvas><div id="tl" class="center">${tools()}</div><button class="btn" data-g="x">Start again</button><p>Win more stickers to get more stamps.</p>`));
    cv=$("cv");ctx=cv.getContext("2d");ctx.lineCap="round";ctx.lineJoin="round";
    cv.addEventListener("pointerdown",e=>{e.preventDefault();const p=pos(e);if(stamp){ctx.font="64px serif";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(stamp,p[0],p[1]);return}
      down=true;last=p;ctx.fillStyle=col;ctx.beginPath();ctx.arc(p[0],p[1],size,0,7);ctx.fill()});
    cv.addEventListener("pointermove",e=>{if(!down)return;const p=pos(e);ctx.strokeStyle=col;ctx.lineWidth=size*2;ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();last=p});
    for(const ev of ["pointerup","pointerleave","pointercancel"])cv.addEventListener(ev,()=>{down=false})},
   click(el){const g=el.dataset.g;if(g==="x")ctx.clearRect(0,0,cv.width,cv.height);else if(g[0]==="c"){col=g.slice(1);stamp=""}else if(g[0]==="s"){size=+g.slice(1);stamp=""}else if(g[0]==="t")stamp=g.slice(1);$("tl").innerHTML=tools()}};
 }
    };
  }

  const SAY = { mem: "Turn over two cards. Find the ones that go together.", pop: "Pop the bubbles in order.", feed: "Feed Munch the right number of apples.",
    sud: "Every row, column and box needs 1, 2, 3 and 4.", simon: "Watch the colours light up, then tap them in the same order.",
    maze: "Help your pet reach the star.", rocket: "Answer as many as you can.", draw: "Draw a picture!" };
  const INFO = {
    a: [["mem", "🃏", "Memory match", "Find the pairs"], ["pop", "🫧", "Bubble pop", "Pop 1 to 10 in order"], ["feed", "👾", "Feed Munch", "Count out the apples"],
      ["simon", "🎹", "Copy cat", "Remember the colours"], ["maze", "🌀", "Maze", "Find the way to the star"], ["rocket", "🚀", "Rocket race", "Quick sums, 60 seconds"], ["draw", "🎨", "Art pad", "Draw and stamp stickers"]],
    b: [["mem", "🃏", "Maths match", "Match times tables to answers"], ["pop", "🫧", "Bubble pop", "Pop the skip count in order"], ["sud", "🧠", "Mini sudoku", "Fill the 4 by 4 grid"],
      ["simon", "🎹", "Copy cat", "Remember the colours"], ["maze", "🌀", "Maze", "Find the way to the star"], ["rocket", "🚀", "Rocket race", "Quick sums, 60 seconds"], ["draw", "🎨", "Art pad", "Draw and stamp stickers"]]
  };
  for (const bank of ["a", "b"]) for (const [k, ico, name, bl] of INFO[bank]) {
    const id = bank + "-" + k;
    A.add({ id, ico, name, bl, shelf: "puzzle", banks: [bank], say: SAY[k] }, H => makers(H)[k](id));
  }
})(window);
