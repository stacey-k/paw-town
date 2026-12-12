"use strict";
/* Paw Town: the map, pet care, market, bank, lucky wheel, saves and awards.
   Loaded after questions.js (question banks) and core.js (rounds, puzzle games, pet drawing). */

/* ---------- catalogue additions ---------- */
const ST=`stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;
Object.assign(SHOP.paint.items,{
  zebra:{name:"Zebra",price:140,defs:id=>`<pattern id="${id}" width="18" height="18" patternUnits="userSpaceOnUse" patternTransform="rotate(-25)"><rect width="18" height="18" fill="#fff"/><rect width="8" height="18" fill="#2b2b3a"/></pattern>`},
  ice:{name:"Ice",price:160,rare:true,defs:grad(["#ffffff","#bfefff","#6fc8ff"])},
  lava:{name:"Lava",price:180,rare:true,defs:grad(["#ffe66d","#ff8a3c","#d7263d","#5a0b0b"])}});
Object.assign(SHOP.paint.items.rainbow,{price:200,rare:true});Object.assign(SHOP.paint.items.gold,{price:250,rare:true});Object.assign(SHOP.paint.items.galaxy,{price:300,rare:true});
Object.assign(SHOP.hat.items,{pirate:{name:"Pirate hat",price:90},halo:{name:"Halo",price:150,rare:true}});
Object.assign(SHOP.hat.items.crown,{price:220,rare:true});SHOP.hat.items.wizard.price=120;
Object.assign(SHOP.extra.items,{jetpack:{name:"Jetpack",price:200,rare:true}});Object.assign(SHOP.extra.items.wings,{price:180,rare:true});
Object.assign(SHOP.room.items.space,{price:120,rare:true});
SHOP.furn={label:"Furniture",items:{plant:{name:"Pot plant",price:30,ico:"🪴"},picture:{name:"Picture",price:35,ico:"🖼️"},books:{name:"Books",price:45,ico:"📚"},guitar:{name:"Guitar",price:50,ico:"🎸"},
  couch:{name:"Couch",price:60,ico:"🛋️"},bed:{name:"Bed",price:70,ico:"🛏️"},tank:{name:"Fish tank",price:150,ico:"🐠",rare:true},trophy:{name:"Gold trophy",price:200,ico:"🏆",rare:true}}};
SHOP.toy={label:"Toys",items:{ball:{name:"Ball",price:30,ico:"⚽"},teddy:{name:"Teddy",price:35,ico:"🧸"},kite:{name:"Kite",price:40,ico:"🪁"},yoyo:{name:"Yo-yo",price:25,ico:"🪀"},robot:{name:"Robot",price:60,ico:"🤖"}}};
Object.assign(SHOP.food.items.apple,{feed:25});Object.assign(SHOP.food.items.kiwifruit,{feed:25});Object.assign(SHOP.food.items.sandwich,{feed:40});Object.assign(SHOP.food.items.fish,{feed:50});Object.assign(SHOP.food.items.cake,{feed:60});
const WEAR=["paint","hat","eyes","extra","room"],SHOP_TABS=["rare","paint","hat","eyes","extra","room","furn","toy","food"],HOME_TABS=["care","paint","hat","eyes","extra","room","furn"];
const RARE=[];for(const c in SHOP)for(const id in SHOP[c].items)if(SHOP[c].items[id].rare)RARE.push(c+":"+id);
const ARC_CAP=60;
const ARCADE=[{id:"x-meteor",ico:"☄️",name:"Meteor maths",bl:"Tap the meteor with the right answer",target:[5,8]},{id:"x-gates",ico:"🪂",name:"Sky gates",bl:"Fly through the right answer",target:[4,7]},
  {id:"x-catch",ico:"🧺",name:"Catch it",bl:"Catch only the right ones",target:[6,10]},{id:"x-hop",ico:"💨",name:"Pet dash",bl:"Jump the rocks, grab the stars",target:[8,14]},{id:"x-whack",ico:"🔨",name:"Bop it",bl:"Bop the right ones before they hide",target:[6,10]}];
BADGES.push({id:"saver",ico:"🏦",name:"Super saver",ok:p=>(p.bank||0)>=100},{id:"ace",ico:"🕹️",name:"Arcade ace",ok:p=>(p.count.arcade||0)>=10},{id:"lvl5",ico:"🐾",name:"Pet level 5",ok:p=>petLevel(p)>=5});

function petSVG(pet,size,mood){
  const art=petArtSVG(pet,size,mood);if(art)return art;
  let s=petBaseSVG(pet,size,mood);
  const hat={pirate:`<path d="M30 38Q60 -10 90 38Z" fill="${INK}" ${ST}/><circle cx="60" cy="22" r="6" fill="#fff"/><path d="M52 30L68 30" stroke="#fff" stroke-width="3"/>`,
    halo:`<ellipse cx="60" cy="4" rx="24" ry="7" fill="none" stroke="#f2c94c" stroke-width="6"/>`}[pet.hat];
  const back={jetpack:`<polygon points="6,100 14,126 22,100" fill="#ff9f1c" ${ST}/><polygon points="98,100 106,126 114,100" fill="#ff9f1c" ${ST}/><rect x="4" y="58" width="20" height="44" rx="8" fill="#9aa5b1" ${ST}/><rect x="96" y="58" width="20" height="44" rx="8" fill="#9aa5b1" ${ST}/>`}[pet.extra];
  if(back)s=s.replace("</defs>","</defs>"+back);
  if(hat)s=s.replace("</svg>",hat+"</svg>");
  return s;
}
const petLevel=p=>1+Math.floor(((p.pet&&p.pet.xp)||0)/50);

/* ---------- saves: this browser, plus the home server when there is one ---------- */
let SERVER=false,pushing=false,dirty=new Set,lastPlace="school",shopTab2="rare",homeTab="care",shopMsg="";
function norm(p,k){
  const def=blank(k==="a"?"Terry":"Jackson",k==="a"?"🦊":"🦖",k==="a");
  if(p.name==="Explorer"||p.name==="Inventor")p.name=def.name;
  const o={...def,bank:0,bankDay:"",spin:"",inv:{},played:{},arc:{day:"",coins:0},...p};
  o.pet={...def.pet,hunger:60,joy:60,xp:0,furn:[],...(p.pet||{})};
  for(const f of ["levels","best","done","count","stats","own","inv","played"])if(!o[f]||typeof o[f]!=="object")o[f]={};
  if(p.coins==null)o.coins=(p.stars||0)*4;
  return o;
}
function load(){
  try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.profiles&&d.profiles.a&&d.profiles.b)S={sound:true,lock:false,...d}}catch(e){}
  for(const k of ["a","b"])S.profiles[k]=norm(S.profiles[k],k);
}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}push(pid||"settings")}
function push(part){
  if(!SERVER)return;dirty.add(part);if(pushing)return;pushing=true;
  const next=()=>{const p=dirty.values().next().value;if(p==null){pushing=false;return}dirty.delete(p);
    const body=p==="settings"?{sound:S.sound,lock:S.lock}:S.profiles[p];
    fetch("api/save/"+p,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).catch(()=>{}).then(next)};
  next();
}
async function pull(){
  if(!/^http/.test(location.protocol))return;
  try{const r=await fetch("api/save",{cache:"no-store"});if(!r.ok||!(r.headers.get("content-type")||"").includes("json"))return;const d=await r.json();SERVER=true;
    for(const k of ["a","b"]){if(d[k]&&k!==pid){S.profiles[k]=norm(d[k],k)}else if(!d[k])push(k)}
    if(d.settings){S.sound=d.settings.sound!==false;S.lock=!!d.settings.lock}
    try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}
  }catch(e){}
}

/* ---------- day rollover, awards ---------- */
function ensureDay(){
  const t=today();if(P.day===t)return;
  if(P.day){P.pet.hunger=Math.max(0,P.pet.hunger-30);P.pet.joy=Math.max(10,P.pet.joy-15)}
  P.day=t;P.done={};P.bonus=false;P.arc={day:t,coins:0};P.played={};save();
}
function petMood(){return P.pet.hunger<30?"hungry":"happy"}
function award(st,coins,act,perfect){
  ensureDay();const banners=[],b4s=stickerCount(),b4b=earned(),b4l=petLevel(P);P.stars+=st;
  if(!act){const room=Math.max(0,ARC_CAP-P.arc.coins),c=Math.min(coins,room);if(c<coins)banners.push("You have won all of today's arcade coins. School still pays!");coins=c;P.arc.coins+=c;P.count.games=(P.count.games||0)+1;P.pet.joy=Math.min(100,P.pet.joy+3)}
  const t=today();if(P.last!==t){P.streak=P.last===yesterday()?(P.streak||0)+1:1;P.last=t;if(P.streak>1){const b=5*Math.min(P.streak,5);coins+=b;banners.push(`🔥 ${P.streak} days in a row! +${b} coins`)}}
  if(act){P.rounds++;P.count[act.sub]=(P.count[act.sub]||0)+1;if(perfect)P.count.perfect=(P.count.perfect||0)+1;P.done[act.id]=true;P.pet.xp+=10;P.pet.joy=Math.min(100,P.pet.joy+4);
    if(!P.bonus&&missionsDone()){P.bonus=true;P.stars+=3;coins+=20;P.count.bonus=(P.count.bonus||0)+1;banners.push("All missions done! +3 stars and +20 coins")}
    const si=P.rounds/4;if(Number.isInteger(si)&&si<STOPS.length){const s=STOPS[si];banners.push(`${s[1]} You reached ${s[0]}! ${s[2]}`)}}
  P.coins+=coins;
  if(petLevel(P)>b4l)banners.push(`${esc(P.pet.name)} grew to level ${petLevel(P)}!`);
  if(stickerCount()>b4s)banners.push(`New sticker! <span style="font-size:1.8rem">${STICKERS[stickerCount()-1]}</span>`);
  for(const b of BADGES)if(b.ok(P)&&!b4b.has(b.id))banners.push(`New badge: ${b.ico} ${b.name}`);
  save();return {banners,coins};
}
function arcadeEnd(id,score){
  const a=ARCADE.find(x=>x.id===id),target=a.target[pid==="a"?0:1],best=P.best[id],isBest=best!=null&&score>best,win=score>=target;
  if(best==null||score>best)P.best[id]=score;P.count.arcade=(P.count.arcade||0)+1;
  const r=award(win?1:0,Math.min(30,score*2)+(isBest?5:0),null);
  viewResult({stars:win?1:0,max:1,coins:r.coins,title:isBest?"New high score!":win?"You did it!":"Good game!",line:`You scored ${score}.${win?"":` Score ${target} to win a star.`}`,again:`data-game="${id}"`,banners:r.banners});
}
function startGame(id){if(S.lock&&!missionsDone())return;lastPlace="arcade";game=MAKE[id.slice(2)](id);game.render()}
function show(html){tick++;if(round||game)html=html.replace("← Home","← Back").replace('data-go="home">Home','data-go="home">Back');$("app").innerHTML=html;window.scrollTo(0,0)}

/* ---------- the world map ---------- */
const MAP=`<svg viewBox="0 0 300 400" preserveAspectRatio="none" aria-hidden="true"><rect width="300" height="400" fill="#5cc8f5"/>
  <path d="M0 60Q40 50 80 62T160 58T240 64T300 56M0 350Q50 340 100 352T200 346T300 354" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>
  <path d="M38 62C90 10 220 8 262 70C300 126 286 190 270 250C256 320 236 380 150 386C70 390 34 330 26 262C18 190 4 110 38 62Z" fill="#f6dfa0" stroke="${INK}" stroke-width="4"/>
  <path d="M50 74C96 30 208 28 248 80C280 128 270 188 256 244C244 306 224 362 150 368C82 372 52 318 44 258C36 192 22 118 50 74Z" fill="#8fdc7a"/>
  <path d="M82 96C140 120 190 80 222 104C250 130 200 168 150 176C96 186 60 216 84 250C110 286 200 250 222 286C236 316 180 336 150 330" fill="none" stroke="#f6dfa0" stroke-width="12" stroke-linecap="round" stroke-dasharray="2 20"/>
  ${[[60,150],[240,170],[70,300],[236,330],[150,60],[196,214],[110,214]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="13" fill="#2fa866" stroke="${INK}" stroke-width="3"/><circle cx="${x+10}" cy="${y+8}" r="9" fill="#2fa866" stroke="${INK}" stroke-width="3"/>`).join("")}
  <path d="M128 30l22-22l22 22z" fill="#fff" stroke="${INK}" stroke-width="3"/></svg>`;
function header(back){
  return `<div class="top">${back?`<button class="btn small" data-go="home">← Map</button>`:`<div class="me"><div class="face">${P.face}</div><h2>${esc(P.name)}</h2></div>`}
    <div class="row"><span class="pill" aria-label="${P.stars} stars">⭐ ${P.stars}</span><span class="pill" aria-label="${P.coins} coins">🪙 <span id="coins">${P.coins}</span></span>${!back&&P.streak>1?`<span class="pill">🔥 ${P.streak}</span>`:""}</div></div>`;
}
function viewHome(){
  round=null;game=null;ensureDay();if(!P.pet.name)return viewPet(true);
  const ms=missions(),done=ms.filter(m=>P.done[m.id]).length,t=today();
  const place=(id,x,y,label,ico,col,note)=>`<button class="place" data-go="${id}" style="left:${x}%;top:${y}%;--pc:${col}"><span class="bld">${artIcon("buildings/"+id+".png",ico)}</span><b>${label}</b>${note?`<small>${note}</small>`:""}</button>`;
  show(`${header()}
  <div class="world">${hasArt("map.png")?`<img class="mapart" src="${artURL("map.png")}" alt="">`:MAP}
    ${place("school",27,17,"School","🏫","var(--maths)",done<3?`${done}/3 missions`:"All done ✓")}
    ${place("arcade",73,17,"Arcade","🕹️","var(--games)",S.lock&&done<3?"Locked":"")}
    ${place("shop",21,41,"Market","🏪","var(--spell)","")}
    ${place("bank",79,41,"Bank","🏦","var(--puzzle)",P.bank>=10&&P.bankDay!==t?"Interest ready":"")}
    ${place("pet",50,63,esc(P.pet.name)+"'s home","🏠","var(--reo)",petMood()==="hungry"?"Hungry!":"")}
    ${place("wheel",77,86,"Lucky wheel","🎡","var(--sun)",P.spin!==t?"Free spin":"")}
    ${place("hall",23,86,"Trophy hall","🏆","var(--science)","")}
    <div class="walker">${petSVG(P.pet,64,petMood())}</div></div>
  <div class="row"><button class="btn small" data-read>Read to me: ${P.read?"on":"off"}</button><button class="btn small" data-go="players">Switch player</button></div>`);
}
function viewSchool(){
  round=null;game=null;ensureDay();lastPlace="school";const ms=missions(),left=ms.filter(m=>!P.done[m.id]).length;
  const actCard=a=>`<button class="act sub-${a.sub}" data-act="${a.id}"><span class="ico">${a.ico}</span><span class="nm">${a.name}</span><span class="bl">${a.bl}</span>
    ${a.levels===false?"":`<span class="pips" aria-label="Level ${lvl(a.id)} of 3">${[1,2,3].map(i=>`<i class="${i<=lvl(a.id)?"on":""}"></i>`).join("")}</span>`}</button>`;
  show(`${header(1)}<h1>School</h1>
  <section class="card"><h3>Today's missions</h3><p style="margin:4px 0 12px">${left?`Finish all three for 3 bonus stars and 20 coins. ${left} to go.`:"All done today. You earned the bonus!"}</p>
    <div class="missions">${ms.map(m=>`<button class="mission sub-${m.sub} ${P.done[m.id]?"done":""}" data-act="${m.id}"><span class="ico">${m.ico}</span><span class="nm">${m.name}</span><span class="tick">${P.done[m.id]?"✓":""}</span></button>`).join("")}</div></section>
  ${SUBJECTS.map(([s,label])=>`<section class="sub-${s}"><span class="shelf-title">${label}</span><div class="acts">${ACTS[pid].filter(a=>a.sub===s).map(actCard).join("")}</div></section>`).join("")}`);
}
function viewArcade(){
  round=null;game=null;ensureDay();lastPlace="arcade";const locked=S.lock&&!missionsDone(),left=Math.max(0,ARC_CAP-P.arc.coins);
  const card=g=>`<button class="act sub-games" data-game="${g.id}" ${locked?"disabled":""}><span class="ico">${g.ico}</span><span class="nm">${g.name}</span><span class="bl">${g.bl}</span>${P.best[g.id]!=null?`<span class="bl"><b>Best: ${P.best[g.id]}</b></span>`:""}</button>`;
  show(`${header(1)}<h1>Arcade</h1>
  <p class="talk">${locked?"<b>Finish today's missions at school to open the arcade.</b>":left?`You can still win <b>${left}</b> arcade coins today.`:"You have won all of today's arcade coins. Play for high scores, or earn more at school."}</p>
  <section class="sub-games"><span class="shelf-title">Action games</span><div class="acts">${ARCADE.map(card).join("")}</div></section>
  <section class="sub-games"><span class="shelf-title">Puzzle room</span><div class="acts">${GAMES[pid].map(card).join("")}</div></section>`);
}

/* ---------- pet home ---------- */
function stage(size,mood){
  const pet=P.pet,furn=(pet.furn||[]).slice(-5).map((f,i)=>SHOP.furn.items[f]?`<span class="furn" style="left:${5+i*19}%">${itemIcon("furn",f)}</span>`:"").join("");
  return `<div class="stage" style="background:${roomBG(pet.room)}">${furn}<button class="petbtn" data-pat aria-label="Pat your pet">${petSVG(pet,size,mood||petMood())}</button></div>`;
}
const meter=(label,v,col)=>`<div class="meter"><span>${label}</span><div class="bar"><i style="width:${Math.max(4,Math.min(100,v))}%;background:${col}"></i></div></div>`;
function preview(cat,id){const it=SHOP[cat].items[id];return WEAR.includes(cat)&&cat!=="room"?petSVG({...P.pet,[cat]:id},72):cat==="room"?`<span class="roomsw" style="background:${roomBG(id)}"></span>`:`<span class="itemico">${itemIcon(cat,id)}</span>`}
function viewPet(first){
  round=null;game=null;if(first||!P.pet.name)return viewPetCreate();ensureDay();
  const pet=P.pet,t=today();let body;
  if(homeTab==="care"){
    const foods=Object.keys(P.inv).filter(id=>P.inv[id]>0&&SHOP.food.items[id]),toys=Object.keys(SHOP.toy.items).filter(id=>owns("toy",id));
    body=`<h3>Pantry</h3>${foods.length?`<div class="items">${foods.map(id=>`<button class="item" data-use="food:${id}">${preview("food",id)}<b>${SHOP.food.items[id].name}</b><span class="price">Feed · ${P.inv[id]} left</span></button>`).join("")}</div>`:`<p>The pantry is empty. Buy snacks at the market.</p>`}
      <h3 style="margin-top:14px">Toy box</h3>${toys.length?`<div class="items">${toys.map(id=>`<button class="item" data-use="toy:${id}" ${P.played[id]===t?"disabled":""}>${preview("toy",id)}<b>${SHOP.toy.items[id].name}</b><span class="price">${P.played[id]===t?"Played today":"Play"}</span></button>`).join("")}</div>`:`<p>No toys yet. The market sells them.</p>`}`;
  }else{
    const ids=Object.keys(SHOP[homeTab].items).filter(id=>owns(homeTab,id));
    body=ids.length?`<div class="items">${ids.map(id=>{const on=homeTab==="furn"?pet.furn.includes(id):pet[homeTab]===id;return `<button class="item ${on?"on":""}" data-use="${homeTab}:${id}">${preview(homeTab,id)}<b>${SHOP[homeTab].items[id].name}</b><span class="price">${on?(homeTab==="furn"?"In the room":"Wearing"):homeTab==="furn"?"Put in room":"Use"}</span></button>`}).join("")}</div>`:`<p>Nothing here yet. Have a look at the market.</p>`;
  }
  show(`${header(1)}
  <section class="card center"><h2>${esc(pet.name)} <span class="tag">Level ${petLevel(P)}</span></h2>${stage(170)}<p class="fb" id="fb" aria-live="polite">${petMood()==="hungry"?"I'm hungry!":"Tap me for a pat."}</p>
    ${meter("Tummy",pet.hunger,"var(--maths)")}${meter("Happy",pet.joy,"var(--sun)")}${meter("Growing",(pet.xp%50)*2,"var(--good)")}
    <div class="row" style="justify-content:center">${Object.entries(SPECIES).map(([k,n])=>`<button class="btn small ${pet.sp===k?"go":""}" data-species="${k}">${n}</button>`).join("")}<button class="btn small" data-rename>Rename</button></div></section>
  <section class="card"><div class="tabs">${HOME_TABS.map(k=>`<button class="btn small ${k===homeTab?"go":""}" data-htab="${k}">${k==="care"?"Feed and play":SHOP[k].label}</button>`).join("")}</div>${body}
    <div class="row" style="margin-top:14px"><button class="btn go" data-go="shop">Go to the market</button></div></section>`);
}
function useItem(key){
  const [cat,id]=key.split(":"),pet=P.pet,it=SHOP[cat].items[id];let anim="";
  if(cat==="food"){if(!(P.inv[id]>0))return;P.inv[id]--;pet.hunger=Math.min(100,pet.hunger+it.feed);pet.joy=Math.min(100,pet.joy+5);P.count.fed=(P.count.fed||0)+1;anim=`Yum! ${it.ico} Thank you!`}
  else if(cat==="toy"){if(P.played[id]===today())return;P.played[id]=today();pet.joy=Math.min(100,pet.joy+25);anim=`Wheee! I love my ${it.name.toLowerCase()}!`}
  else if(cat==="furn"){const i=pet.furn.indexOf(id);if(i>=0)pet.furn.splice(i,1);else pet.furn.push(id)}
  else pet[cat]=(pet[cat]===id&&["hat","eyes","extra"].includes(cat))?"":id;
  save();sfx[anim?"coin":"tap"]();viewPet();
  if(anim){const st=document.querySelector(".stage .petbtn");st.innerHTML=petSVG(pet,170,"yum");st.classList.add("wig");$("fb").textContent=anim;later(()=>{st.innerHTML=petSVG(pet,170,petMood())},1300)}
}

/* ---------- market ---------- */
function rareToday(){let h=7;for(const ch of today())h=(h*31+ch.charCodeAt(0))>>>0;const pool=[...RARE],out=[];for(let i=0;i<3&&pool.length;i++){h=(h*1664525+1013904223)>>>0;out.push(pool.splice((h>>>8)%pool.length,1)[0])}return out}
function viewShop(){
  round=null;game=null;
  const keys=shopTab2==="rare"?rareToday():Object.keys(SHOP[shopTab2].items).filter(id=>!SHOP[shopTab2].items[id].rare).map(id=>shopTab2+":"+id);
  const card=key=>{const [cat,id]=key.split(":"),it=SHOP[cat].items[id],have=cat!=="food"&&owns(cat,id),short=it.price-P.coins;
    return `<button class="item ${have?"on":""}" data-item="${key}" ${have?"disabled":""}>${preview(cat,id)}<b>${it.name}</b><span class="price">${have?"Yours ✓":`🪙 ${it.price}`}</span>${!have&&short>0?`<small>${short} more coins</small>`:cat==="food"&&P.inv[id]?`<small>${P.inv[id]} in pantry</small>`:""}</button>`};
  show(`${header(1)}<h1>Market</h1>
  <p class="talk" id="fb" aria-live="polite">${shopMsg||(shopTab2==="rare"?"The rare shelf changes every day. Come back tomorrow to see what is new!":"Welcome! Tap something to buy it.")}</p>
  <section class="card"><div class="tabs">${SHOP_TABS.map(k=>`<button class="btn small ${k===shopTab2?"go":""}" data-stab="${k}">${k==="rare"?"✨ Rare shelf":SHOP[k].label}</button>`).join("")}</div>
    <div class="items">${keys.map(card).join("")}</div>
    <div class="row" style="margin-top:14px"><button class="btn" data-go="pet">Go to ${esc(P.pet.name)}'s home</button></div></section>`);
  shopMsg="";
}
function buyItem(key,el){
  const [cat,id]=key.split(":"),it=SHOP[cat].items[id];
  if(P.coins<it.price){sfx.no();shake(el);$("fb").textContent=`You need ${it.price-P.coins} more coins for that. School and the arcade pay coins.`;return}
  P.coins-=it.price;
  if(cat==="food"){P.inv[id]=(P.inv[id]||0)+1;shopMsg=`${it.ico} ${it.name} is in your pantry.`}
  else{P.own[cat+":"+id]=true;if(cat==="furn")P.pet.furn.push(id);else if(cat!=="toy")P.pet[cat]=id;shopMsg=`You bought the ${it.name}! ${cat==="toy"?"It is in the toy box at home.":""}`;party()}
  save();sfx.coin();viewShop();
}

/* ---------- bank ---------- */
const interest=()=>P.bank>=10?Math.min(25,Math.max(1,Math.floor(P.bank*.05))):0;
function viewBank(msg){
  round=null;game=null;const t=today(),ready=P.bank>=10&&P.bankDay!==t;
  const b=(act,n,label,can)=>`<button class="btn" data-bank="${act}:${n}" ${can?"":"disabled"}>${label}</button>`;
  show(`${header(1)}<h1>Bank</h1>
  <p class="talk" id="fb" aria-live="polite">${msg||"Coins in the bank grow. Save 100 and the bank pays you 5 more each day you visit."}</p>
  <section class="card center"><h3>In the bank</h3><p class="bignum">🏦 ${P.bank}</p><h3>In your pocket</h3><p class="bignum">🪙 ${P.coins}</p>
    ${ready?`<button class="btn big go" data-bank="int:0">Collect interest: +${interest()}</button>`:`<p>${P.bank<10?"Put in 10 coins or more to start earning interest.":`Come back tomorrow for ${interest()} more coins.`}</p>`}</section>
  <section class="card"><h3>Put coins in</h3><div class="row" style="margin:8px 0 14px">${b("in",10,"10",P.coins>=10)}${b("in",50,"50",P.coins>=50)}${b("in",P.coins,"All of it",P.coins>0)}</div>
    <h3>Take coins out</h3><div class="row" style="margin-top:8px">${b("out",10,"10",P.bank>=10)}${b("out",50,"50",P.bank>=50)}${b("out",P.bank,"All of it",P.bank>0)}</div></section>`);
}
function bank(key){
  const [act,n0]=key.split(":"),n=+n0,t=today();let msg="";
  if(act==="in"&&n>0&&P.coins>=n){P.coins-=n;P.bank+=n;msg=`You saved ${n} coins.`}
  else if(act==="out"&&n>0&&P.bank>=n){P.bank-=n;P.coins+=n;msg=`You took out ${n} coins.`}
  else if(act==="int"&&P.bankDay!==t&&P.bank>=10){const i=interest();P.bank+=i;P.bankDay=t;msg=`The bank paid you ${i} coins of interest!`;party()}
  else return;
  const b4=earned();save();sfx.coin();for(const b of BADGES)if(b.ok(P)&&!b4.has(b.id))msg+=` New badge: ${b.ico} ${b.name}`;viewBank(msg);
}

/* ---------- lucky wheel ---------- */
const PRIZES=[5,10,15,"apple",20,10,30,"cake"];
function viewWheel(){
  round=null;game=null;const can=P.spin!==today(),seg=360/PRIZES.length,cols=["#ff6b5e","#ffd23f","#4f9bff","#2fcf85","#b184ff","#ff9ecb","#22d3ee","#ff9f1c"];
  show(`${header(1)}<h1>Lucky wheel</h1><section class="card center">
    <div class="wheelbox"><div class="pointer">▼</div><div class="wheel" id="wheel" style="background:conic-gradient(${cols.map((c,i)=>`${c} ${i*seg}deg ${(i+1)*seg}deg`).join(",")})">
      ${PRIZES.map((p,i)=>`<span style="transform:rotate(${i*seg+seg/2}deg) translateY(-98px)">${typeof p==="number"?p:itemIcon("food",p)}</span>`).join("")}</div></div>
    <p class="fb" id="fb" aria-live="polite">${can?"One free spin every day!":"You have had today's spin. Come back tomorrow!"}</p>
    <button class="btn big go" data-spin ${can?"":"disabled"}>Spin!</button></section>`);
}
function spin(btn){
  if(P.spin===today())return;P.spin=today();const i=R(0,PRIZES.length-1),p=PRIZES[i],seg=360/PRIZES.length;btn.disabled=true;
  if(typeof p==="number")P.coins+=p;else P.inv[p]=(P.inv[p]||0)+1;save();
  $("wheel").style.transform=`rotate(${360*5-(i*seg+seg/2)}deg)`;sfx.tap();
  later(()=>{sfx.win();party();$("fb").textContent=typeof p==="number"?`You won ${p} coins!`:`You won a ${SHOP.food.items[p].name.toLowerCase()} ${SHOP.food.items[p].ico} for your pantry!`;const c=$("coins");if(c)c.textContent=P.coins},3300);
}

/* ---------- trophy hall ---------- */
function viewHall(){
  round=null;game=null;const sc=stickerCount(),toNext=8-(P.stars%8),got=earned(),si=Math.min(STOPS.length-1,Math.floor(P.rounds/4)),step=P.rounds%4;
  show(`${header(1)}<h1>Trophy hall</h1>
  <section class="card"><h3>Quest map</h3><p style="margin:4px 0 10px">${si<STOPS.length-1?`${4-step} more school ${4-step===1?"round":"rounds"} to reach ${STOPS[si+1][0]}.`:"You crossed all of Aotearoa!"}</p>
    <ol class="stops">${STOPS.map((s,i)=>`<li class="${i<si?"past":i===si?"here":""}"><span>${s[1]}</span><div><b>${s[0][0].toUpperCase()+s[0].slice(1)}</b>${i<=si?`<br>${s[2]}`:""}</div>${i===si?`<span class="you">${P.face}</span>`:""}</li>`).join("")}</ol></section>
  <section class="card"><h3>Sticker book</h3><p style="margin:4px 0 12px">${sc<STICKERS.length?`${toNext} more ${toNext===1?"star":"stars"} for your next sticker.`:"You collected every sticker!"}</p>
    <div class="stickers">${STICKERS.map((s,i)=>i<sc?`<span class="got" style="--r:${(i%3-1)*4}deg">${s}</span>`:"<span>?</span>").join("")}</div></section>
  <section class="card"><h3>Badges</h3><p style="margin:4px 0 12px">${got.size} of ${BADGES.length} earned.</p>
    <div class="badges">${BADGES.map(b=>`<div class="badge ${got.has(b.id)?"got":""}"><b>${b.ico}</b>${b.name}</div>`).join("")}</div></section>`);
}

/* ---------- events and start ---------- */
const KEYS={};
function onClickWorld(e){
  const t=e.target.closest("button");if(!t)return;const d=t.dataset;
  if(d.go){
    if(d.go==="home"&&(round||game)){round=null;game=null;return lastPlace==="arcade"?viewArcade():viewSchool()}
    const V={school:viewSchool,arcade:viewArcade,shop:viewShop,bank:viewBank,hall:viewHall,wheel:viewWheel}[d.go];
    if(V){sfx.tap();return V()}
    if(d.go==="pet"){homeTab="care";sfx.tap();return viewPet()}
    if(d.go==="players"){editing=null;resetArmed=false;viewPlayers();pull().then(()=>{if(!pid&&!editing)viewPlayers()});return}
  }
  if("reset" in d){if(!resetArmed){resetArmed=true;return viewPlayers()}
    for(const k of ["a","b"]){const p=S.profiles[k];S.profiles[k]=norm({name:p.name,face:p.face,read:p.read},k)}resetArmed=false;save();push("a");push("b");return viewPlayers()}
  if("sound" in d||"lock" in d){onClick(e);return push("settings")}
  if(d.act)lastPlace="school";
  if(d.htab){homeTab=d.htab;return viewPet()}
  if(d.use)return useItem(d.use);
  if(d.stab){shopTab2=d.stab;sfx.tap();return viewShop()}
  if(d.item)return buyItem(d.item,t);
  if(d.bank)return bank(d.bank);
  if("spin" in d)return spin(t);
  if("read" in d){P.read=!P.read;save();return viewHome()}
  if("pat" in d&&P){P.pet.joy=Math.min(100,P.pet.joy+1)}
  return onClick(e);
}
function start(snap){
  load();document.addEventListener("click",onClickWorld);
  document.addEventListener("keydown",e=>{KEYS[e.key]=true;if(game&&game.key&&game.key(e.key))e.preventDefault();else if(game&&game.arcade&&[" ","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))e.preventDefault()});
  document.addEventListener("keyup",e=>{KEYS[e.key]=false});
  if(hasSS)document.body.classList.add("can-speak");
  try{const u=window.claude&&window.claude.use;if(u)window.claude.use("tts").then(t=>{if(t){tts=t;document.body.classList.add("can-speak")}}).catch(()=>{})}catch(e){}
  if(snap&&snap.pid&&S.profiles[snap.pid]){pid=snap.pid;P=S.profiles[pid];viewHome()}else viewPlayers();
  pull().then(()=>{if(!pid&&!editing)viewPlayers()});
  try{window.claude&&window.claude.hot&&window.claude.hot.snapshot&&window.claude.hot.snapshot(()=>({pid}))}catch(e){}
}
