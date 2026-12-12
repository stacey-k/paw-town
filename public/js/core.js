"use strict";
/* Paw Town core: shop catalogue, pet drawing, sound, learning rounds, results and puzzle games. */
/* ---------- pet and shop ---------- */
const INK="#1d1a39",grad=(stops,extra)=>id=>`<linearGradient id="${id}" x1="0" y1="0" x2="${extra?1:0}" y2="1">${stops.map((c,i)=>`<stop offset="${Math.round(100*i/(stops.length-1))}%" stop-color="${c}"/>`).join("")}</linearGradient>`;
const SHOP={
 paint:{label:"Paint brushes",items:{coral:{name:"Coral",price:0,fill:"#ff8a7a"},sky:{name:"Sky",price:0,fill:"#7ab8ff"},mint:{name:"Mint",price:0,fill:"#7fe0b0"},sunshine:{name:"Sunshine",price:20,fill:"#ffd84d"},
   grape:{name:"Grape",price:20,fill:"#b48cff"},bubblegum:{name:"Bubblegum",price:20,fill:"#ff9ecb"},snow:{name:"Snow",price:40,fill:"#f7f7fb"},midnight:{name:"Midnight",price:40,fill:"#4a4480"},
   spotty:{name:"Spotty",price:60,defs:id=>`<pattern id="${id}" width="26" height="26" patternUnits="userSpaceOnUse"><rect width="26" height="26" fill="#ffd84d"/><circle cx="8" cy="8" r="5" fill="#ff6b5e"/><circle cx="20" cy="20" r="4" fill="#ff6b5e"/></pattern>`},
   stripy:{name:"Stripy",price:60,defs:id=>`<pattern id="${id}" width="20" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="20" height="20" fill="#7fe0b0"/><rect width="9" height="20" fill="#2a9d8f"/></pattern>`},
   ocean:{name:"Ocean",price:80,defs:grad(["#7ff0ff","#22d3ee","#3f5bff"])},sunset:{name:"Sunset",price:80,defs:grad(["#ffd23f","#ff8a5c","#ff5d8f"])},
   gold:{name:"Gold",price:100,defs:grad(["#fff6b0","#f2c94c","#c98a00"],1)},rainbow:{name:"Rainbow",price:120,defs:grad(["#ff5d5d","#ffb347","#ffe66d","#6fe08a","#5cb8ff","#b184ff"])},
   galaxy:{name:"Galaxy",price:150,defs:id=>`<pattern id="${id}" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#2b2360"/><circle cx="8" cy="10" r="2" fill="#fff"/><circle cx="28" cy="6" r="1.4" fill="#ffd84d"/><circle cx="20" cy="26" r="2.4" fill="#ff8fc7"/><circle cx="34" cy="32" r="1.5" fill="#fff"/><circle cx="6" cy="34" r="1.2" fill="#7ff0ff"/></pattern>`}}},
 hat:{label:"Hats",items:{flower:{name:"Flower",price:20},bow:{name:"Bow",price:25},party:{name:"Party hat",price:30},cap:{name:"Cap",price:40},tophat:{name:"Top hat",price:60},wizard:{name:"Wizard hat",price:80},crown:{name:"Crown",price:100}}},
 eyes:{label:"Glasses",items:{specs:{name:"Round glasses",price:35},sunnies:{name:"Sunnies",price:50},monocle:{name:"Monocle",price:45}}},
 extra:{label:"Extras",items:{bowtie:{name:"Bow tie",price:25},scarf:{name:"Scarf",price:30},medal:{name:"Medal",price:50},cape:{name:"Hero cape",price:70},wings:{name:"Wings",price:90}}},
 room:{label:"Rooms",items:{meadow:{name:"Meadow",price:0,css:"linear-gradient(#bfe9ff 62%,#8fdc7a 62%)"},beach:{name:"Beach",price:60,css:"linear-gradient(#9fe3ff 45%,#3fb6e8 45% 62%,#f6dfa0 62%)"},snow:{name:"Snow day",price:60,css:"linear-gradient(#cfe9ff 62%,#ffffff 62%)"},
   candy:{name:"Candy land",price:60,css:"repeating-linear-gradient(135deg,#ffd1e8 0 22px,#fff 22px 44px)"},space:{name:"Outer space",price:80,css:"radial-gradient(#fff 1.5px,transparent 2px) 0 0/34px 34px,radial-gradient(#ffd84d 1px,transparent 2px) 17px 17px/34px 34px,#1d1a39"},
   volcano:{name:"Volcano",price:80,css:"linear-gradient(#ffb347 30%,#ff6b5e 62%,#5a3a2e 62%)"}}},
 food:{label:"Snacks",items:{apple:{name:"Apple",price:5,ico:"🍎"},kiwifruit:{name:"Kiwifruit",price:5,ico:"🥝"},sandwich:{name:"Sandwich",price:8,ico:"🥪"},fish:{name:"Fish and chips",price:10,ico:"🍟"},cake:{name:"Birthday cake",price:12,ico:"🎂"}}}};
const SPECIES={round:"Fuzzle",drop:"Bloop",dino:"Spike"};
let uidN=0;
function petBaseSVG(pet,size,mood){
  const id="pf"+(++uidN),pt=SHOP.paint.items[pet.paint]||SHOP.paint.items.coral,F=pt.defs?`url(#${id})`:pt.fill,st=`stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
  const feet=`<ellipse cx="42" cy="118" rx="13" ry="7" fill="${F}" ${st}/><ellipse cx="78" cy="118" rx="13" ry="7" fill="${F}" ${st}/>`;
  const body={round:`<polygon points="26,44 32,10 54,30" fill="${F}" ${st}/><polygon points="94,44 88,10 66,30" fill="${F}" ${st}/>${feet}<ellipse cx="60" cy="74" rx="42" ry="43" fill="${F}" ${st}/>`,
    drop:`<path d="M48 38 L40 12M72 38 L80 12" ${st} fill="none"/><circle cx="40" cy="11" r="6" fill="${F}" ${st}/><circle cx="80" cy="11" r="6" fill="${F}" ${st}/>${feet}<path d="M60 28C98 28 106 72 101 93C96 120 24 120 19 93C14 72 22 28 60 28Z" fill="${F}" ${st}/>`,
    dino:`<polygon points="98,90 119,99 98,108" fill="${F}" ${st}/><polygon points="38,40 45,16 54,34 60,12 66,34 75,16 82,40" fill="${F}" ${st}/>${feet}<ellipse cx="60" cy="76" rx="41" ry="43" fill="${F}" ${st}/>`}[pet.sp]||"";
  const back={cape:`<polygon points="26,58 4,122 116,122 94,58" fill="#e5383b" ${st}/>`,wings:`<ellipse cx="14" cy="70" rx="14" ry="26" fill="#fff" ${st}/><ellipse cx="106" cy="70" rx="14" ry="26" fill="#fff" ${st}/>`}[pet.extra]||"";
  const front={bowtie:`<polygon points="60,104 44,95 44,113" fill="#e5383b" ${st}/><polygon points="60,104 76,95 76,113" fill="#e5383b" ${st}/><circle cx="60" cy="104" r="4" fill="#ffd84d" ${st}/>`,
    scarf:`<path d="M24 96Q60 110 96 96L96 106Q60 120 24 106Z" fill="#3f8cff" ${st}/><rect x="76" y="104" width="12" height="20" rx="3" fill="#3f8cff" ${st}/>`,
    medal:`<path d="M48 92L60 104L72 92" fill="none" stroke="#e5383b" stroke-width="5"/><circle cx="60" cy="106" r="9" fill="#f2c94c" ${st}/>`}[pet.extra]||"";
  const hat={flower:`<g transform="translate(84 34)">${[0,72,144,216,288].map(a=>`<circle cx="${(8*Math.cos(a*Math.PI/180)).toFixed(1)}" cy="${(8*Math.sin(a*Math.PI/180)).toFixed(1)}" r="6" fill="#ff8fc7" stroke="${INK}" stroke-width="2.5"/>`).join("")}<circle r="5" fill="#ffd84d" stroke="${INK}" stroke-width="2.5"/></g>`,
    bow:`<polygon points="60,30 40,18 40,42" fill="#ff8fc7" ${st}/><polygon points="60,30 80,18 80,42" fill="#ff8fc7" ${st}/><circle cx="60" cy="30" r="5" fill="#ff8fc7" ${st}/>`,
    party:`<polygon points="42,36 60,2 78,36" fill="#ff6b5e" ${st}/><path d="M50 22L70 22M46 30L74 30" stroke="#ffd84d" stroke-width="4"/><circle cx="60" cy="2" r="6" fill="#ffd84d" ${st}/>`,
    cap:`<path d="M38 36Q38 12 60 12Q82 12 82 36Z" fill="#3f8cff" ${st}/><path d="M80 30h20q6 3 0 7h-20z" fill="#3f8cff" ${st}/>`,
    tophat:`<rect x="43" y="2" width="34" height="30" fill="${INK}" ${st}/><rect x="43" y="22" width="34" height="7" fill="#e5383b"/><rect x="33" y="30" width="54" height="8" rx="3" fill="${INK}" ${st}/>`,
    wizard:`<polygon points="38,36 64,-8 84,36" fill="#9b5de5" ${st}/><ellipse cx="60" cy="36" rx="34" ry="7" fill="#9b5de5" ${st}/><circle cx="62" cy="18" r="4" fill="#ffd84d"/>`,
    crown:`<polygon points="38,38 38,12 50,24 60,6 70,24 82,12 82,38" fill="#f2c94c" ${st}/><circle cx="60" cy="28" r="4" fill="#e5383b"/>`}[pet.hat]||"";
  const eyes={specs:`<circle cx="46" cy="64" r="13" fill="none" stroke="${INK}" stroke-width="3.5"/><circle cx="74" cy="64" r="13" fill="none" stroke="${INK}" stroke-width="3.5"/><path d="M59 64h2" stroke="${INK}" stroke-width="3.5"/>`,
    sunnies:`<rect x="32" y="55" width="26" height="17" rx="7" fill="${INK}"/><rect x="62" y="55" width="26" height="17" rx="7" fill="${INK}"/><path d="M58 60h4" stroke="${INK}" stroke-width="4"/>`,
    monocle:`<circle cx="74" cy="64" r="13" fill="none" stroke="#c98a00" stroke-width="4"/><path d="M84 73L90 100" stroke="#c98a00" stroke-width="2.5"/>`}[pet.eyes]||"";
  const mouth=mood==="hungry"?`<path d="M52 88Q60 82 68 88" fill="none" ${st}/>`:mood==="yum"?`<ellipse cx="60" cy="86" rx="9" ry="8" fill="#7a1f3d" ${st}/>`:`<path d="M49 82Q60 94 71 82" fill="none" ${st}/>`;
  return `<svg class="pet" viewBox="-2 -14 124 142" width="${size}" role="img" aria-label="pet"><defs>${pt.defs?pt.defs(id):""}</defs>${back}${body}<ellipse cx="60" cy="92" rx="22" ry="19" fill="rgba(255,255,255,.35)"/>
    <circle cx="46" cy="64" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="74" cy="64" r="9" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="47" cy="65" r="4.5" fill="${INK}"/><circle cx="75" cy="65" r="4.5" fill="${INK}"/><circle cx="49" cy="63" r="1.6" fill="#fff"/><circle cx="77" cy="63" r="1.6" fill="#fff"/>
    <circle cx="34" cy="80" r="5" fill="#ff8fc7" opacity=".7"/><circle cx="86" cy="80" r="5" fill="#ff8fc7" opacity=".7"/>${mouth}${front}${eyes}${hat}</svg>`;
}

/* ---------- saved state ---------- */
const KEY="kiwi-quest-v1";
const blank=(name,face,read)=>({name,face,stars:0,coins:0,levels:{},best:{},day:"",done:{},bonus:false,rounds:0,streak:0,last:"",count:{},stats:{},own:{},fed:"",read,
  pet:{name:"",sp:"round",paint:"coral",hat:"",eyes:"",extra:"",room:"meadow"}});
let S={sound:true,lock:false,profiles:{a:blank("Terry","🦊",true),b:blank("Jackson","🦖",false)}};


const dkey=d=>d.getFullYear()+"-"+(d.getMonth()+1)+"-"+d.getDate();
const today=()=>dkey(new Date),yesterday=()=>{const d=new Date;d.setDate(d.getDate()-1);return dkey(d)};
let pid=null,P=null,round=null,game=null,tick=0,editing=null,resetArmed=false;
const lvl=id=>P.levels[id]||1;
const stickerCount=()=>Math.min(STICKERS.length,Math.floor(P.stars/8));
const earned=()=>new Set(BADGES.filter(b=>b.ok(P)).map(b=>b.id));
const owns=(cat,id)=>SHOP[cat].items[id].price===0||!!P.own[cat+":"+id];

function missions(){
  let h=0;for(const ch of P.day+pid)h=(h*31+ch.charCodeAt(0))>>>0;
  const rnd=n=>{h=(h*1664525+1013904223)>>>0;return (h>>>8)%n};
  const of=s=>ACTS[pid].filter(a=>s.includes(a.sub));const m=of(["maths"]),s=of(["spell"]),o=of(["puzzle","science","reo"]);
  return [m[rnd(m.length)],s[rnd(s.length)],o[rnd(o.length)]];
}
const missionsDone=()=>missions().every(m=>P.done[m.id]);

/* ---------- sound and speech ---------- */
let ac=null,tts=null;const hasSS=typeof window!=="undefined"&&"speechSynthesis" in window;
function tone(f,d,when,type){if(!S.sound)return;try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+(when||0);
  o.type=type||"sine";o.frequency.value=f;g.gain.setValueAtTime(.14,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d)}catch(e){}}
const sfx={ok(){tone(660,.1);tone(880,.16,.1)},no(){tone(196,.16,0,"triangle")},win(){[523,659,784,1047].forEach((f,i)=>tone(f,.2,i*.12))},tap(){tone(520,.05)},coin(){tone(988,.08);tone(1319,.2,.08)}};
function say(t){if(!t)return;if(tts){tts.speak(t,{rate:.9}).catch(()=>{});return}
  if(hasSS){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.rate=.85;u.lang="en-NZ";speechSynthesis.speak(u)}catch(e){}}}
function party(){if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;const c=document.createElement("div");c.className="confetti";
  for(let i=0;i<28;i++){const p=document.createElement("i");p.style.left=R(0,100)+"%";p.style.background=pick(COLS);p.style.animationDelay=R(0,500)+"ms";p.style.borderRadius=R(0,1)?"50%":"3px";c.appendChild(p)}
  document.body.appendChild(c);setTimeout(()=>c.remove(),2300)}
const later=(fn,ms)=>{const t=tick;setTimeout(()=>{if(t===tick)fn()},ms)};
const $=id=>document.getElementById(id);

/* ---------- views ---------- */
const SPK=`<button class="speak" data-say aria-label="Read it to me"><svg viewBox="0 0 24 24" fill="none" stroke="#1d1a39" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="#1d1a39"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/></svg></button>`;

const pct=a=>a&&a[1]?Math.round(100*a[0]/a[1])+"%":"–";

function viewPlayers(){
  pid=null;P=null;round=null;game=null;
  const card=(id,age,yr,col)=>{const p=S.profiles[id];
    if(editing===id)return `<div class="card player" style="--pc:${col}"><div class="edit">
      <label for="name-${id}"><b>Name</b></label><input id="name-${id}" maxlength="12" value="${esc(p.name)}" autocomplete="off">
      <b>Pick an animal</b><div class="faces">${FACES.map(f=>`<button data-face="${f}" aria-pressed="${f===p.face}" aria-label="animal ${f}">${f}</button>`).join("")}</div>
      <button class="btn go" data-savename="${id}">Save</button></div></div>`;
    return `<div class="card player" style="--pc:${col}"><div class="row"><div class="face">${p.face}</div>${petSVG(p.pet,84)}</div>
      <div><h2>${esc(p.name)}</h2><span class="tag">Age ${age} · ${yr}</span></div>
      <p><b>⭐ ${p.stars}</b> stars · <b>🪙 ${p.coins}</b> coins${p.streak>1?` · <b>🔥 ${p.streak}</b> days`:""}</p>
      <div class="row"><button class="btn big go" data-play="${id}">Play</button><button class="btn small" data-edit="${id}">Change name</button></div></div>`};
  const rows=["a","b"].map(k=>{const p=S.profiles[k];return `<tr><th>${esc(p.name)}</th><td>${p.rounds}</td><td>${p.streak}</td>${SUBJECTS.map(([s])=>`<td>${pct(p.stats[s])}</td>`).join("")}</tr>`}).join("");
  show(`<header class="hero"><h1>Paw Town</h1><p>Do your missions, win stars and coins, and look after your pet. Who is playing?</p></header>
  <div class="players">${card("a",5,"Year 1","var(--spell)")}${card("b",7,"Years 2 to 3","var(--maths)")}</div>
  <details class="card"><summary>For grown-ups</summary>
    <div class="scroll"><table class="stats"><tr><th></th><th>Rounds</th><th>Day streak</th>${SUBJECTS.map(([,l])=>`<th>${l.split(" ")[0]}</th>`).join("")}</tr>${rows}</table></div>
    <p style="font-size:.9rem;margin-top:4px">Percentages show answers right first time.</p>
    <ul><li><b>Age 5 (Year 1):</b> counting to 20, adding and taking away within 10, making 10, doubles, letter sounds, rhyme, reading and spelling short words, sight words, patterns and shapes.</li>
    <li><b>Age 7 (Years 2 to 3):</b> addition and subtraction to 100, the 2, 5, 10 and 3 times tables, place value to 1,000, time, NZ money, halves and quarters, vowel teams, tricky words, word endings and homophones.</li>
    <li>Most activities have three levels. Four or five right first time moves a child up; a hard round moves them back down.</li>
    <li>Correct answers earn coins to spend in the pet shop. Stars unlock stickers. Every four rounds moves them one stop down the quest map.</li>
    <li>Progress is saved in this browser on this device only.</li></ul>
    <div class="row"><button class="btn small" data-sound>Sounds: ${S.sound?"on":"off"}</button><button class="btn small" data-lock>Games need missions first: ${S.lock?"on":"off"}</button><button class="btn small" data-reset>${resetArmed?"Tap again to wipe everything":"Reset all progress"}</button></div>
  </details>`);
}





function viewPetCreate(){
  round=null;game=null;const pet=P.pet;
  show(`<div class="card center"><h1>Meet your pet!</h1><p>Pick a pet and give it a name. Win coins to buy paint brushes, hats and snacks.</p>${stage(150,"happy")}
    <div class="row" style="justify-content:center">${Object.entries(SPECIES).map(([k,n])=>`<button class="btn ${pet.sp===k?"go":""}" data-species="${k}">${n}</button>`).join("")}</div>
    <div class="row" style="justify-content:center">${["coral","sky","mint"].map(c=>`<button class="btn small" data-paint0="${c}" style="background:${SHOP.paint.items[c].fill}">${SHOP.paint.items[c].name}</button>`).join("")}</div>
    <label for="petname"><b>Name your pet</b></label><input id="petname" maxlength="12" class="nameinput" value="${esc(pet.name)}" placeholder="Type a name" autocomplete="off">
    <button class="btn big go" data-petdone>Let's go!</button><p class="fb" id="fb"></p></div>`)
}

function shake(el){el.classList.remove("no");void el.offsetWidth;el.classList.add("no")}

/* ---------- rounds ---------- */
function startRound(id){const act=ACTS[pid].find(a=>a.id===id);if(!act)return;round={act,i:0,first:0,n:5,combo:0,seen:new Set,used:new Set};nextQ()}
const keyOf=q=>q.type==="build"?q.word:q.q+"|"+(q.vis||"")+"|"+q.opts.find(o=>o.ok).h;
function nextQ(){
  if(round.i>=round.n)return finishRound();
  let q,g=0;do{q=round.act.gen(lvl(round.act.id),round)}while(round.seen.has(keyOf(q))&&g++<40);
  round.seen.add(keyOf(q));round.q=q;round.miss=false;round.pos=0;round.covered=!!(q.keep||q.scramble);renderQ();
  if(P.read)say(q.type==="build"&&!round.covered?"Look at the word":(q.say||q.q));
}
function topBar(){return `<div class="top"><button class="btn small" data-go="home">← Home</button><div class="dots" aria-label="Question ${round.i+1} of ${round.n}">${Array.from({length:round.n},(_,i)=>`<i class="${i<round.i?"done":i===round.i?"now":""}"></i>`).join("")}</div></div>`}
function optsHTML(q){const long=q.opts.some(o=>!o.h.startsWith("<")&&!/<small>/.test(o.h)&&o.h.length>5);
  return `<div class="opts n${q.opts.length} ${long?"long":""}">${q.opts.map((o,i)=>`<button class="opt" data-opt="${i}">${o.h}</button>`).join("")}</div>`}
function renderQ(){
  const q=round.q,sub=round.act.sub;
  if(q.type==="build"){
    if(!round.covered){show(`${topBar()}<div class="card qcard sub-${sub}"><div class="qrow"><h2 class="q">Look at the word</h2>${SPK}</div>
      <div class="center">${q.pic?`<div class="pic">${q.pic}</div>`:""}<div class="model">${q.word}</div><button class="btn big go" data-cover>Cover it. I'm ready!</button></div></div>`);return}
    if(round.tilesFor!==q){let t;do{t=shuffle([...q.word,...sample("abcdefghijklmnopqrstuvwxyz".split("").filter(c=>!q.word.includes(c)),q.extra)])}while(q.scramble&&t.join("")===q.word);round.tiles=t;round.tilesFor=q}
    show(`${topBar()}<div class="card qcard sub-${sub}" id="qc"><div class="qrow"><h2 class="q">${q.scramble?"Unscramble the word":q.keep?"Copy the word":"Now spell it"}</h2>${SPK}</div>
      <div class="center">${q.pic?`<div class="pic">${q.pic}</div>`:""}${q.scramble?"":q.keep?`<div class="model">${q.word}</div>`:`<div class="model hidden" id="model">${"•".repeat(q.word.length)}</div>`}
      <div class="slots">${[...q.word].map((c,i)=>`<span id="slot${i}"></span>`).join("")}</div>
      <div class="tiles">${round.tiles.map(c=>`<button class="tile" data-tile="${c}">${c}</button>`).join("")}</div>
      ${q.keep||q.scramble?"":`<button class="btn small" data-peek>Peek</button>`}<p class="fb" id="fb" aria-live="polite"></p></div></div>`);return;
  }
  show(`${topBar()}<div class="card qcard sub-${sub}" id="qc"><div class="qrow"><h2 class="q ${q.eq?"eq":""}">${q.q}</h2>${SPK}</div>
    ${q.hint?`<p class="hint">${q.hint}</p>`:""}<div class="vis">${q.vis||""}</div>${optsHTML(q)}<p class="fb" id="fb" aria-live="polite"></p></div>`);
}
function correct(){
  const st=P.stats[round.act.sub]=P.stats[round.act.sub]||[0,0];st[1]++;
  if(!round.miss){round.first++;round.combo++;st[0]++}else round.combo=0;sfx.ok();
  $("qc").classList.add("locked");$("fb").innerHTML=round.combo>=3?`<span class="combo">🔥 ${round.combo} in a row!</span>`:pick(PRAISE);
  round.i++;later(nextQ,1000);
}
function finishRound(){
  const f=round.first,st=f===5?3:f>=3?2:1,act=round.act,id=act.id,L=lvl(id);let up=false;
  if(act.levels!==false){if(f>=4&&L<3){P.levels[id]=L+1;up=true}else if(f<=1&&L>1)P.levels[id]=L-1}
  const coins=f*3+(f===5?5:0)+2,r=award(st,coins,act,f===5);
  if(up)r.banners.unshift("Level up! Trickier questions next time.");
  viewResult({stars:st,coins:r.coins,title:st===3?"Amazing!":st===2?"Great work!":"Good try!",line:`${f} out of 5 right first time.`,again:`data-act="${id}"`,banners:r.banners});
}

function viewResult(o){
  if(o.stars){sfx.win();party()}const j=pick(JOKES);
  show(`<div class="card result">${o.stars?`<div class="bigstars" aria-label="${o.stars} stars">${[1,2,3].slice(0,o.max||3).map(i=>`<span class="${i<=o.stars?"":"off"}">⭐</span>`).join("")}</div>`:""}
    <div class="row" style="justify-content:center">${petSVG(P.pet,110,o.stars?"yum":"happy")}</div>
    <h1>${o.title}</h1><p style="font-size:1.25rem">${o.line}</p>${o.coins?`<span class="pill">+${o.coins} 🪙</span>`:""}
    ${(o.banners||[]).map(b=>`<div class="banner">${b}</div>`).join("")}
    <div class="row" style="justify-content:center"><button class="btn big" ${o.again}>Play again</button><button class="btn big go" data-go="home">Home</button></div>
    <div class="fact"><b>Did you know?</b> ${pick(FACTS)}</div>
    <div class="fact"><b>Joke time:</b> ${j[0]} <button class="btn small" data-joke="${esc(j[1])}">Tell me!</button></div></div>`);
}

/* ---------- games ---------- */
function gameShell(title,body){return `<div class="top"><button class="btn small" data-go="home">← Home</button><h3>${title}</h3></div><div class="card qcard sub-games"><div class="center" id="gbody">${body}</div></div>`}
function gameWin(id,line,score,lowerIsBetter){
  const best=P.best[id];let isBest=false;if(score!=null&&(best==null||(lowerIsBetter?score<best:score>best))){P.best[id]=score;isBest=best!=null}
  const r=award(1,6+(isBest?4:0),null);viewResult({stars:1,max:1,coins:r.coins,title:isBest?"New record!":"You did it!",line,again:`data-game="${id}"`,banners:r.banners});
}
function gameLose(id,line){viewResult({stars:0,title:"So close!",line,again:`data-game="${id}"`})}
const MAKE={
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


/* ---------- events ---------- */
function onClick(e){
  const t=e.target.closest("button");if(!t)return;const d=t.dataset;
  if("play" in d){pid=d.play;P=S.profiles[pid];sfx.tap();return viewHome()}
  if("edit" in d){editing=d.edit;return viewPlayers()}
  if("face" in d){S.profiles[editing].face=d.face;const inp=$("name-"+editing);if(inp&&inp.value.trim())S.profiles[editing].name=inp.value.trim();save();return viewPlayers()}
  if("savename" in d){const v=$("name-"+d.savename).value.trim();if(v)S.profiles[d.savename].name=v;editing=null;save();return viewPlayers()}
  if("sound" in d){S.sound=!S.sound;save();sfx.tap();return viewPlayers()}
  if("lock" in d){S.lock=!S.lock;save();return viewPlayers()}
  if(d.go==="players"){editing=null;resetArmed=false;return viewPlayers()}
  if(d.go==="home")return viewHome();
  if(d.go==="pet")return viewPet();
  if("pat" in d){sfx.ok();shake(t);t.classList.add("wig");const fb=$("fb")||document.querySelector(".talk");if(fb)fb.textContent=pick(["Hee hee, that tickles!","I like you!","Purrrr…","Again, again!"]);return}
  if(d.species){const n=$("petname");if(n)P.pet.name=n.value.trim();P.pet.sp=d.species;save();const nm=P.pet.name;if(!nm){viewPet(true)}else viewPet();return}
  if(d.paint0){const n=$("petname");P.pet.paint=d.paint0;const keep=n?n.value:"";viewPet(true);$("petname").value=keep;return}
  if("petdone" in d){const v=$("petname").value.trim();if(!v){$("fb").textContent="Type a name for your pet first.";return}P.pet.name=v;save();sfx.win();return viewHome()}
  if("rename" in d){P.pet.name="";return viewPet(true)}
  if("joke" in d){t.outerHTML=`<b>${d.joke}</b>`;sfx.ok();return}
  if(d.act){sfx.tap();return startRound(d.act)}
  if(d.game){sfx.tap();return startGame(d.game)}
  if("say" in d)return say(round&&round.q?(round.q.type==="build"&&!round.covered?"Look at the word":(round.q.say||round.q.q)):"");
  if("cover" in d){round.covered=true;sfx.tap();renderQ();if(P.read)say(round.q.say);return}
  if("peek" in d){round.miss=true;const m=$("model");m.textContent=round.q.word;m.classList.remove("hidden");
    return later(()=>{m.textContent="•".repeat(round.q.word.length);m.classList.add("hidden")},1500)}
  if("tile" in d){const q=round.q;if(d.tile===q.word[round.pos]){$("slot"+round.pos).textContent=d.tile;t.classList.add("used");round.pos++;sfx.tap();if(round.pos===q.word.length)correct()}
    else{round.miss=true;sfx.no();shake(t)}return}
  if("opt" in d){const o=round.q.opts[+d.opt];if(o.ok){t.classList.add("yes");return correct()}
    round.miss=true;sfx.no();t.classList.add("no");$("fb").textContent="Not that one. Try again!";return}
  if(d.g&&game)return game.click(t);
}


