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

// missions(), missionsDone(): moved to public/js/learn/logic.js (missionsFor, missionsDone)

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

/* rounds, results and puzzle games: moved to public/js/learn/rounds.js, public/js/learn/ui.js and public/js/arcade/puzzles.js */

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


