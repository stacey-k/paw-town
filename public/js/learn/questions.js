"use strict";
/* Paw Town curriculum: question banks and generators by age bank ("a" = Year 0 to 1, "b" = Years 2 to 4) and level 1 to 3.
   Moved here from public/js/questions.js. Pure data and functions: no DOM, no saves. Global: PTBank. */
(function (root) {

/* ---------- helpers ---------- */
const R=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[R(0,a.length-1)];
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=R(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
const sample=(a,n)=>shuffle(a).slice(0,n);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function numOpts(ans,n,lo,hi,d){
  d=d||[-3,-2,-1,1,2,3];const s=new Set([ans]);let g=0;
  while(s.size<n&&g++<300){const v=ans+pick(d);if(v>=lo&&v<=hi)s.add(v)}
  let k=lo;while(s.size<n)s.add(k++);
  return shuffle([...s]);
}
const nq=(q,ans,o={})=>({q,eq:o.eq,say:o.say,vis:o.vis,hint:o.hint,
  opts:numOpts(ans,o.n||4,o.lo??0,o.hi??999,o.d).map(v=>({h:String(v),ok:v===ans}))});
const cq=(q,right,wrongs,o={})=>({q,eq:o.eq,say:o.say,vis:o.vis,hint:o.hint,
  opts:shuffle([{h:right,ok:true},...wrongs.map(h=>({h,ok:false}))])});
const seq=(items,gapAt)=>`<div class="seq">${items.map((v,i)=>i===gapAt?'<span class="gap">?</span>':`<span>${v}</span>`).join("")}</div>`;

/* ---------- shapes ---------- */
function ngon(n,r=44,rot=-90){return Array.from({length:n},(_,i)=>{const a=(rot+i*360/n)*Math.PI/180;return (50+r*Math.cos(a)).toFixed(1)+","+(50+r*Math.sin(a)).toFixed(1)}).join(" ")}
function star(){return Array.from({length:10},(_,i)=>{const r=i%2?19:45,a=(-90+i*36)*Math.PI/180;return (50+r*Math.cos(a)).toFixed(1)+","+(50+r*Math.sin(a)).toFixed(1)}).join(" ")}
const SHAPES={circle:{sides:0,corners:0},triangle:{sides:3,corners:3},square:{sides:4,corners:4},rectangle:{sides:4,corners:4},pentagon:{sides:5,corners:5},hexagon:{sides:6,corners:6},star:{}};
function shape(kind,col){
  const a=`fill="${col}" stroke="#1d1a39" stroke-width="5" stroke-linejoin="round"`;
  const inner={circle:`<circle cx="50" cy="50" r="42" ${a}/>`,square:`<rect x="12" y="12" width="76" height="76" ${a}/>`,
    rectangle:`<rect x="5" y="26" width="90" height="48" ${a}/>`,triangle:`<polygon points="50,9 93,88 7,88" ${a}/>`,
    pentagon:`<polygon points="${ngon(5)}" ${a}/>`,hexagon:`<polygon points="${ngon(6,44,0)}" ${a}/>`,star:`<polygon points="${star()}" ${a}/>`}[kind];
  return `<svg viewBox="0 0 100 100" role="img" aria-label="${kind}">${inner}</svg>`;
}
const COLS=["#ff6b5e","#4f9bff","#2fcf85","#b184ff","#ffd23f","#22d3ee"];

/* ---------- word and fact banks ---------- */
const OBJ=[["🍎","apples"],["⭐","stars"],["🐟","fish"],["🚗","cars"],["🦋","butterflies"],["🍪","biscuits"],["🐞","ladybirds"],["🎈","balloons"]];
// first sounds: [picture, word, letters that must not be offered as wrong answers]
const FIRST=[["🍎","apple",""],["⚽","ball","sf"],["🐱","cat","kp"],["🐶","dog","p"],["🥚","egg",""],["🐟","fish",""],["🐐","goat",""],["🎩","hat","c"],
  ["🦁","lion",""],["🌙","moon",""],["👃","nose","s"],["🐙","octopus",""],["🐷","pig",""],["🤖","robot",""],["☀️","sun",""],["🐯","tiger","c"],
  ["☂️","umbrella","br"],["🚐","van","cbt"],["🕸️","web","sn"],["🦓","zebra","h"]];
const CVC=[["🐱","cat"],["🐶","dog"],["☀️","sun"],["🎩","hat"],["🚌","bus"],["🐷","pig"],["🛏️","bed"],["🦊","fox"],["🐔","hen"],["🐛","bug"],
  ["🗺️","map"],["🖊️","pen"],["🚐","van"],["🦇","bat"],["🕸️","web"],["🥜","nut"],["📦","box"],["🦵","leg"]];
const FOUR=[["🐸","frog"],["🐟","fish"],["🦆","duck"],["🚢","ship"],["⭐","star"],["🌙","moon"],["🌳","tree"],["🐦","bird"],["🥁","drum"],["🦀","crab"],
  ["🥛","milk"],["✋","hand"],["🧦","sock"],["🔔","bell"],["🎂","cake"],["📖","book"],["⚽","ball"],["⛵","boat"],["🐻","bear"],["🦁","lion"]];
const SIGHT_A=["the","and","is","my","we","he","she","go","to","me","was","you","like","said","for","are","they","here","come","look"];
const WORDS_B1=[["🚂","train"],["🐌","snail"],["☁️","cloud"],["🥄","spoon"],["🪑","chair"],["🐑","sheep"],["💡","light"],["🌃","night"],["🐍","snake"],
  ["🐳","whale"],["🐭","mouse"],["🏠","house"],["🐴","horse"],["🐯","tiger"],["🍎","apple"],["🌧️","rain"],["👑","queen"],["🍞","bread"]];
const WORDS_B2=[["🌸","flower"],["🐰","rabbit"],["🐵","monkey"],["✏️","pencil"],["🚀","rocket"],["🐉","dragon"],["🪐","planet"],["🏰","castle"],["🌉","bridge"],
  ["🧀","cheese"],["🍊","orange"],["🕷️","spider"],["🐢","turtle"],["🔨","hammer"],["🧺","basket"],["🌈","rainbow"],["🦒","giraffe"],["🐧","penguin"]];
const SIGHT_B=["because","friend","people","would","could","there","where","when","what","were","they","went","some","again","every","little","school","about","other","after","know","their","many","once"];
const SPOT=[["friend","frend","freind"],["said","sed","siad"],["because","becuase","becos"],["people","peeple","poeple"],["school","skool","shcool"],["would","woud","wuold"],
  ["could","cood","coud"],["where","wher","whare"],["when","wen","whin"],["what","wot","waht"],["they","thay","thei"],["were","wer","wure"],["again","agen","agian"],
  ["little","littel","litle"],["every","evry","evrey"],["come","cum","coem"],["have","hav","haev"],["water","worter","watter"],["other","uther","othr"],["night","nite","nihgt"],
  ["once","wunce","onse"],["many","meny","manny"],["laugh","larf","laff"],["animal","animle","anamal"],["brother","bruther","brothar"],["first","ferst","furst"],
  ["girl","gerl","gurl"],["bird","berd","burd"],["play","plae","pley"],["does","duz","dose"]];
const ENDS=[["hop + ing","hopping","hoping","hopeing"],["run + ing","running","runing","runeing"],["make + ing","making","makeing","makking"],["ride + ing","riding","rideing","ridding"],
  ["swim + ing","swimming","swiming","swimeing"],["smile + ing","smiling","smileing","smilling"],["jump + ed","jumped","jumpped","jumpd"],["stop + ed","stopped","stoped","stopt"],
  ["like + ed","liked","likeed","likked"],["play + ed","played","plaid","playd"],["cry + ed","cried","cryed","cryd"],["big + er","bigger","biger","biggar"],
  ["happy + er","happier","happyer","happer"],["fast + est","fastest","fasttest","fastist"],["quick + ly","quickly","quickley","quikly"],["slow + ly","slowly","slowley","slowlly"],
  ["one baby, two …","babies","babys","babyes"],["one box, two …","boxes","boxs","boxies"],["one fox, two …","foxes","foxs","foxies"],["one party, two …","parties","partys","partyes"],
  ["one dish, two …","dishes","dishs","dishies"],["one bus, two …","buses","buss","busies"]];
const GROUPS={animals:["🐶","🐱","🐮","🐷","🐸","🐵","🦁","🐰"],fruit:["🍎","🍌","🍇","🍓","🍊","🍐","🍉","🍒"],vehicles:["🚗","🚌","🚲","🚂","✈️","🚀","⛵","🚁"],clothes:["👕","👖","🧦","👗","🧢","👟"],
  land:["🐶","🐱","🐮","🐷","🐴","🐑","🦁","🐘"],sea:["🐟","🐙","🦀","🐳","🦈","🐬"],fliers:["🦅","🦋","🐝","🦉","🦜"],veg:["🥕","🥦","🥔","🧅","🥬","🧄"]};
const SYMS=["🔴","🟡","🔵","🟢","🟣","🟠","⭐","🔺","⬛"];
// science: [question, right, wrong...]; a third field starting with an emoji shows as a picture choice
const SCI_A=[["Which one is alive?",["🌳","tree"],["⚽","ball"],["🚗","car"]],["Which animal can fly?",["🐦","bird"],["🐶","dog"],["🐟","fish"]],
  ["Which animal lives in the sea?",["🐳","whale"],["🐮","cow"],["🐔","hen"]],["What do plants need to grow?",["☀️","sun and water"],["🍕","pizza"],["🧦","socks"]],
  ["Which one is hot?",["☀️","the Sun"],["❄️","snow"],["🧊","ice"]],["What can we see in the sky at night?",["🌙","the Moon"],["🌈","a rainbow"],["🚌","a bus"]],
  ["A baby cat is called a …",["🐱","kitten"],["🐶","puppy"],["🐥","chick"]],["A baby dog is called a …",["🐶","puppy"],["🐱","kitten"],["🐑","lamb"]],
  ["What do we use to see?",["👀","eyes"],["👂","ears"],["👃","nose"]],["What do we use to hear?",["👂","ears"],["👀","eyes"],["👅","tongue"]],
  ["What do we use to smell?",["👃","nose"],["👂","ears"],["✋","hands"]],["What falls from rain clouds?",["🌧️","rain"],["🍃","leaves"],["⭐","stars"]],
  ["Which animal is the biggest?",["🐘","elephant"],["🐭","mouse"],["🐱","cat"]],["Which animal lays eggs?",["🐔","hen"],["🐶","dog"],["🐮","cow"]],
  ["When ice melts it turns into …",["💧","water"],["🥛","milk"],["🔥","fire"]],["How many legs does a spider have?",["8","eight"],["6","six"],["4","four"]],
  ["A kiwi is a kind of …",["🐦","bird"],["🐟","fish"],["🐱","cat"]],["Which one grows from a seed?",["🌻","sunflower"],["🚲","bike"],["🧢","cap"]],
  ["Which season is the coldest?",["⛄","winter"],["🏖️","summer"],["🌸","spring"]],["Bees make …",["🍯","honey"],["🥛","milk"],["🧀","cheese"]]];
const SCI_B=[["Which planet do we live on?","Earth","Mars","Venus","Jupiter"],["What is the closest star to Earth?","The Sun","The Moon","Mars","The North Star"],
  ["Which is the biggest planet in our solar system?","Jupiter","Saturn","Earth","Mars"],["When water freezes it turns into …","ice","steam","salt","sand"],
  ["When water boils it turns into …","steam","ice","snow","oil"],["How many legs does an insect have?","6","4","8","10"],
  ["Plants make their food using …","sunlight","moonlight","wind","sand"],["Which part of a plant takes in water from the soil?","roots","petals","seeds","fruit"],
  ["What pulls things down towards the ground?","gravity","magnets","wind","electricity"],["Which of these is a mammal?","dolphin","shark","penguin","frog"],
  ["A caterpillar grows up to be a …","butterfly","bee","spider","worm"],["Which of these is NOT a bird?","bat","kiwi","penguin","tūī"],
  ["A kiwi is a bird that cannot …","fly","walk","hear","smell"],["Which of these will a magnet pick up?","a steel paperclip","a wooden spoon","a plastic cup","a glass jar"],
  ["Animals that only eat plants are called …","herbivores","carnivores","omnivores","predators"],["How long does Earth take to go once around the Sun?","one year","one day","one week","one month"],
  ["Why do we have day and night?","Earth spins around","The Sun switches off","Clouds cover the Sun","The Moon blocks the Sun"],["Which one is a liquid?","milk","ice","steam","rock"],
  ["Which bone protects your brain?","skull","ribs","kneecap","spine"],["Which part of your body pumps blood?","heart","lungs","stomach","brain"],
  ["Which gas do we need to breathe in to stay alive?","oxygen","carbon dioxide","helium","smoke"],["The Moon shines because it …","reflects light from the Sun","makes its own light","is on fire","is full of stars"],
  ["A tuatara is a kind of …","reptile","bird","fish","insect"],["What do bees collect from flowers?","nectar","honey","leaves","seeds"],
  ["Which of these is a force?","a push","a colour","a sound","a smell"],["What do we call water falling from clouds as ice?","hail","fog","dew","steam"]];

/* ---------- question makers ---------- */
function buildQ(word,pic,keep,extra){return {type:"build",word,pic,keep,extra,q:"Spell the word",say:"Spell the word: "+word}}
function patternQ(age,L){
  if(age==="b"&&L===3){
    const t=R(0,3);let v=[];
    if(t===0){let x=R(1,5);for(let i=0;i<6;i++){v.push(x);x+=i+1}}
    else if(t===1){let x=pick([1,2,3,5]);for(let i=0;i<6;i++){v.push(x);x*=2}}
    else if(t===2){const s=pick([3,4,5,10]);let x=s*R(8,10);for(let i=0;i<6;i++){v.push(x);x-=s}}
    else{const s=pick([3,4,6,7]);let x=R(1,9);for(let i=0;i<6;i++){v.push(x);x+=s}}
    const ans=v[5];return nq("What comes next?",ans,{vis:seq(v.slice(0,5).concat("?"),5),lo:0,d:[-4,-2,-1,1,2,4,5,10]});
  }
  const T={a:[["AB"],["AAB","ABB"],["ABC","AABB"]],b:[["ABC","AABB","ABB"],["ABCB","AABC","ABAC","ABCC"]]}[age][L-1];
  const tpl=pick(T);const kinds=[...new Set(tpl)];const n=age==="a"?3:4;
  const syms=sample(SYMS,Math.max(n,kinds.length));const map={};kinds.forEach((k,i)=>map[k]=syms[i]);
  const len=tpl.length*2+R(1,tpl.length);const items=[];for(let i=0;i<len;i++)items.push(map[tpl[i%tpl.length]]);
  const ans=map[tpl[len%tpl.length]];
  return {q:"What comes next?",vis:seq(items.concat("?"),len),opts:shuffle(syms.slice(0,Math.max(n,kinds.length)).map(s=>({h:s,ok:s===ans})))};
}
function oddQ(age,L){
  if(age==="b"&&L>=2){
    if(L===2){const even=R(0,1);const pool=n=>{const s=new Set;while(s.size<n){const v=R(2,60);if((v%2===0)===!!even)s.add(v)}return [...s]};
      let odd;do{odd=R(2,60)}while((odd%2===0)===!!even);
      return {q:"Which number is the odd one out?",hint:"Think about odd and even numbers.",opts:shuffle([...pool(3).map(v=>({h:String(v),ok:false})),{h:String(odd),ok:true}])}}
    const k=pick([5,10,3]);const s=new Set;while(s.size<3)s.add(k*R(2,12));let odd;do{odd=R(k+1,k*12)}while(odd%k===0||(k===5&&odd%5===0));
    return {q:"Which number is the odd one out?",hint:`Think about counting in ${k}s.`,opts:shuffle([...[...s].map(v=>({h:String(v),ok:false})),{h:String(odd),ok:true}])};
  }
  let main,other;
  if(age==="a"&&L<3){[main,other]=sample(["animals","fruit","vehicles","clothes"],2)}
  else{[main,other]=pick([["land","sea"],["sea","land"],["land","fliers"],["fliers","land"],["fruit","veg"],["veg","fruit"]])}
  const n=age==="a"&&L===1?2:3;
  return {q:"Which one does not belong?",opts:shuffle([...sample(GROUPS[main],n).map(h=>({h,ok:false})),{h:pick(GROUPS[other]),ok:true}])};
}
function scienceQ(age,used){
  const bank=age==="a"?SCI_A:SCI_B;let i,g=0;do{i=R(0,bank.length-1)}while(used.has(i)&&g++<50);used.add(i);
  const [q,...o]=bank[i];
  if(age==="a")return {q,opts:shuffle(o.map((x,j)=>({h:`${x[0]}<small>${x[1]}</small>`,ok:j===0})))};
  return cq(q,o[0],o.slice(1));
}

/* ---------- activities ---------- */
const ACTS_V1={
a:[
 {id:"a-count",sub:"maths",ico:"🍎",name:"Count it",bl:"Count up to 20",gen(L){const n=L===1?R(1,5):L===2?R(4,10):R(9,20);const [e,nm]=pick(OBJ);
   return nq(`How many ${nm}?`,n,{n:3,lo:1,vis:`<div class="count">${`<span>${e}</span>`.repeat(n)}</div>`})}},
 {id:"a-add",sub:"maths",ico:"➕",name:"Add it up",bl:"Adding and taking away to 10",gen(L){const [e]=pick(OBJ);const max=L===1?5:10;
   if(L===3&&R(0,1)){const a=R(2,max),b=R(1,a-1);
     return nq(`${a} − ${b} = ?`,a-b,{eq:1,n:3,say:`${a} take away ${b}`,vis:`<div class="sum"><div class="grp">${e.repeat(a-b)}<span class="x">${e.repeat(b)}</span></div></div>`})}
   const a=R(1,max-1),b=R(1,max-a);
   return nq(`${a} + ${b} = ?`,a+b,{eq:1,n:3,lo:1,say:`${a} plus ${b}`,vis:`<div class="sum"><div class="grp">${e.repeat(a)}</div><b>+</b><div class="grp">${e.repeat(b)}</div></div>`})}},
 {id:"a-more",sub:"maths",ico:"🔢",name:"Number sense",bl:"Bigger, smaller, before, after",gen(L){
   if(L===1){const v=sample([1,2,3,4,5,6,7,8,9,10],3),m=Math.max(...v);return {q:"Tap the biggest number",opts:v.map(x=>({h:String(x),ok:x===m}))}}
   if(L===2){const n=R(2,18);return R(0,1)?nq(`What comes after ${n}?`,n+1,{n:3,lo:1}):nq(`What comes before ${n}?`,n-1,{n:3,lo:1})}
   const t=R(0,2);if(t===0){const all=Array.from({length:20},(_,i)=>i+1),v=sample(all,3),m=Math.min(...v);return {q:"Tap the smallest number",opts:v.map(x=>({h:String(x),ok:x===m}))}}
   const n=R(5,19);return t===1?nq(`What is 1 more than ${n}?`,n+1,{n:3,lo:1}):nq(`What is 1 less than ${n}?`,n-1,{n:3,lo:1})}},
 {id:"a-sound",sub:"spell",ico:"🔤",name:"Letter sounds",bl:"First sounds and missing letters",gen(L){
   const abc="abcdefghijklmnoprstuvwz".split("");
   if(L===1){const [p,w,no]=pick(FIRST);const wrong=sample(abc.filter(c=>c!==w[0]&&!no.includes(c)),2);return cq("What sound does it start with?",w[0],wrong,{vis:`<div class="pic">${p}</div>`,say:"What sound does "+w+" start with?"})}
   const [p,w]=pick(CVC);
   if(L===2){const wrong=sample(abc.filter(c=>c!==w[2]&&!"aeiou".includes(c)),2);return cq("Which letter is missing?",w[2],wrong,{vis:`<div class="pic">${p}</div><div class="model">${w.slice(0,2)}_</div>`,say:"Which letter is missing from "+w+"?"})}
   const wrong=sample("aeiou".split("").filter(c=>c!==w[1]),2);return cq("Which letter is missing?",w[1],wrong,{vis:`<div class="pic">${p}</div><div class="model">${w[0]}_${w[2]}</div>`,say:"Which letter is missing from "+w+"?"})}},
 {id:"a-build",sub:"spell",ico:"🧱",name:"Build a word",bl:"Look, cover, spell",gen(L){const [p,w]=pick(L===3?FOUR:CVC);return buildQ(w,p,L===1,2)}},
 {id:"a-sight",sub:"spell",ico:"👀",name:"Tricky words",bl:"Words to know by sight",gen(L){const w=pick(L===1?SIGHT_A.slice(0,10):SIGHT_A);return buildQ(w,"",L===1,L===3?3:2)}},
 {id:"a-pattern",sub:"puzzle",ico:"🔴",name:"What comes next?",bl:"Finish the pattern",gen:L=>patternQ("a",L)},
 {id:"a-odd",sub:"puzzle",ico:"🕵️",name:"Odd one out",bl:"Find the one that does not belong",gen:L=>oddQ("a",L)},
 {id:"a-shape",sub:"puzzle",ico:"🔺",name:"Shapes",bl:"Names, sides and corners",gen(L){
   if(L===1){const ks=sample(["circle","square","triangle","star","rectangle"],3),c=sample(COLS,3);return {q:`Tap the ${ks[0]}`,opts:shuffle(ks.map((k,i)=>({h:shape(k,c[i]),ok:i===0})))}}
   const k=pick(L===2?["triangle","square","rectangle","pentagon","hexagon"]:["circle","triangle","square","rectangle","pentagon","hexagon"]);
   const what=L===2?"sides":"corners";return nq(`How many ${what}?`,SHAPES[k][what],{n:3,lo:L===2?3:0,hi:6,vis:`<div style="width:130px">${shape(k,pick(COLS))}</div>`})}},
 {id:"a-sci",sub:"science",ico:"🔬",name:"Science quiz",bl:"Animals, plants, weather and me",levels:false,gen(L,r){return scienceQ("a",r.used)}}
],
b:[
 {id:"b-pm",sub:"maths",ico:"➕",name:"Plus and minus",bl:"To 20, then to 100",gen(L){let a,b,add=R(0,1);
   if(L===1){if(add){a=R(3,12);b=R(2,20-a)}else{a=R(8,20);b=R(2,a-2)}}
   else if(L===2){const t=R(0,1);if(add){a=R(12,88);b=t?R(2,9):10*R(1,Math.floor((100-a)/10))}else{a=R(21,99);b=t?R(2,9):10*R(1,Math.floor(a/10)-1)}}
   else{if(add){a=R(12,60);b=R(11,99-a)}else{a=R(40,99);b=R(11,a-11)}}
   const ans=add?a+b:a-b;return nq(`${a} ${add?"+":"−"} ${b} = ?`,ans,{eq:1,lo:0,d:[-10,-2,-1,1,2,10],say:`${a} ${add?"plus":"take away"} ${b}`})}},
 {id:"b-times",sub:"maths",ico:"✖️",name:"Times tables",bl:"2s, 5s, 10s and 3s",gen(L){const t=pick(L===1?[2,10]:L===2?[2,5,10]:[3,3,2,5,10]),n=R(1,10);
   if(L===3&&R(0,1))return nq(`${t*n} ÷ ${t} = ?`,n,{eq:1,lo:0,d:[-2,-1,1,2,3],say:`${t*n} divided by ${t}`});
   return nq(`${n} × ${t} = ?`,n*t,{eq:1,lo:0,d:[-t,t,2*t,-1,1,-2],say:`${n} times ${t}`})}},
 {id:"b-skip",sub:"maths",ico:"🦘",name:"Skip counting",bl:"Find the missing number",gen(L){let step,start,idx;
   if(L===1){step=pick([2,5,10]);start=step*R(0,6);idx=4}
   else if(L===2){step=pick([2,3,4,5,10]);start=step*R(0,8);idx=R(1,4)}
   else{step=R(3,10);start=R(1,20);idx=R(1,4)}
   let v=Array.from({length:5},(_,i)=>start+i*step);if(L>1&&R(0,1))v.reverse();
   return nq("Which number is missing?",v[idx],{vis:seq(v,idx),lo:0,d:[-step,step,-1,1,-2,2]})}},
 {id:"b-half",sub:"maths",ico:"🍕",name:"Halves and doubles",bl:"Double it, halve it, quarter it",gen(L){const t=R(0,L===3?2:1);
   if(t===0){const n=L===1?R(1,10):L===2?pick([11,12,13,14,15,20,25,30,40,50]):R(13,50);return nq(`Double ${n}`,2*n,{lo:0,d:[-10,-2,-1,1,2,10]})}
   if(t===1){const n=L===1?2*R(1,10):L===2?pick([22,24,26,28,30,40,50,60,80,100]):2*R(11,50);return nq(`Half of ${n}`,n/2,{lo:0,d:[-10,-2,-1,1,2,10]})}
   const n=4*R(1,10);return nq(`A quarter of ${n}`,n/4,{lo:0,d:[-2,-1,1,2,3]})}},
 {id:"b-build",sub:"spell",ico:"🧱",name:"Look, cover, spell",bl:"Longer words from memory",gen(L){
   if(L===3)return buildQ(pick(SIGHT_B),"",false,3);const [p,w]=pick(L===1?WORDS_B1:WORDS_B2);return buildQ(w,p,false,3)}},
 {id:"b-spot",sub:"spell",ico:"🔍",name:"Spot the spelling",bl:"Pick the word spelled right",levels:false,gen(){const [w,...x]=pick(SPOT);return cq("Which one is spelled correctly?",w,x,{say:"Which one is spelled correctly? "+w})}},
 {id:"b-ends",sub:"spell",ico:"🧩",name:"Word endings",bl:"Adding ing, ed, er, ly and s",levels:false,gen(){const [p,w,...x]=pick(ENDS);return cq(p,w,x,{hint:"Which spelling is right?",say:"Which spelling is right? "+w})}},
 {id:"b-pattern",sub:"puzzle",ico:"🔴",name:"Pattern power",bl:"Shape and number patterns",gen:L=>patternQ("b",L)},
 {id:"b-odd",sub:"puzzle",ico:"🕵️",name:"Odd one out",bl:"Spot the one that does not fit",gen:L=>oddQ("b",L)},
 {id:"b-mystery",sub:"puzzle",ico:"❓",name:"Mystery number",bl:"Work out the secret fruit number",gen(L){const [A,B]=sample(["🍎","🍌","🍓","🍊","🍇"],2);
   if(L===1){const n=R(2,10);return nq(`What is ${A} worth?`,n,{vis:`<div class="eqs"><div>${A} + ${A} = ${2*n}</div></div>`,lo:1})}
   if(L===2){const n=R(2,12),k=R(2,9);return nq(`What is ${A} worth?`,n,{vis:`<div class="eqs"><div>${R(0,1)?`${A} + ${k} = ${n+k}`:`${n+k} − ${A} = ${k}`}</div></div>`,lo:1})}
   const a=R(2,9),b=R(2,9);return nq(`What is ${B} worth?`,b,{vis:`<div class="eqs"><div>${A} + ${A} = ${2*a}</div><div>${A} + ${B} = ${a+b}</div></div>`,lo:1})}},
 {id:"b-sci",sub:"science",ico:"🔬",name:"Science quiz",bl:"Space, animals, forces and the body",levels:false,gen(L,r){return scienceQ("b",r.used)}}
]};
/* ---------- more banks ---------- */
const RHYME=[[["🐱","cat"],["🎩","hat"],["🦇","bat"]],[["🐶","dog"],["🐸","frog"]],[["🐔","hen"],["🖊️","pen"]],[["🦊","fox"],["📦","box"],["🧦","socks"]],[["⭐","star"],["🚗","car"]],
  [["🐝","bee"],["🌳","tree"],["🔑","key"]],[["🌙","moon"],["🥄","spoon"]],[["🎂","cake"],["🐍","snake"]],[["⛵","boat"],["🐐","goat"],["🧥","coat"]],[["🐻","bear"],["🪑","chair"],["🍐","pear"]],
  [["🐭","mouse"],["🏠","house"]],[["👑","king"],["💍","ring"]],[["🐛","bug"],["🤗","hug"]]];
const SHADOWS=["🐘","🦒","🐇","🐢","🦆","🐍","🐟","🦋","🐈","🐕","🦀","🐙","🐎","🦘","🦔","🐓","🦉","🐬"];
const CLOZE=[["I have ___ cats.","two","too","to"],["We went ___ the park.","to","too","two"],["It is ___ hot today.","too","to","two"],["___ dog is very fluffy.","Their","There","They're"],
  ["Look over ___!","there","their","they're"],["___ going to the beach.","They're","Their","There"],["The birds ___ singing.","were","was","is"],["She ___ happy yesterday.","was","were","are"],
  ["I ___ my lunch already.","ate","eated","eat"],["He ___ to school yesterday.","ran","runned","run"],["We ___ a big fish.","saw","seed","sawed"],["The mice ___ hiding.","are","is","am"],
  ["I can ___ the sea from here.","see","sea","si"],["Can you ___ me?","hear","here","heer"],["Come over ___.","here","hear","heer"],["I ___ the answer!","know","no","now"],
  ["The wind ___ my hat away.","blew","blue","blowed"],["She ___ a letter to Nana.","wrote","writed","rote"],["Which ___ is yours?","one","won","wun"],["My team ___ the game.","won","one","wun"],
  ["An apple is ___ than a grape.","bigger","more big","biggest"],["Where ___ you going?","are","is","am"]];
const SORT={
 alive:{q:"Is it alive?",labels:["Alive","Not alive"],items:[["🌳","tree",0],["🐶","dog",0],["🌻","flower",0],["🐟","fish",0],["🐝","bee",0],["🍄","mushroom",0],["🐛","caterpillar",0],
   ["🚗","car",1],["🧸","teddy",1],["📱","phone",1],["⚽","ball",1],["🪑","chair",1],["☁️","cloud",1],["🤖","robot",1],["🚲","bike",1]]},
 float:{q:"Will it float or sink in water?",labels:["Float","Sink"],items:[["🍎","apple",0],["🍃","leaf",0],["🪶","feather",0],["🏐","beach ball",0],["🧊","ice cube",0],["🪵","log",0],["🎈","balloon",0],["⛵","boat",0],["🦆","rubber duck",0],
   ["🪙","coin",1],["🪨","rock",1],["🔑","key",1],["⚓","anchor",1],["🔩","bolt",1],["🧱","brick",1],["🔨","hammer",1]]},
 magnet:{q:"Will a magnet stick to it?",labels:["Yes","No"],items:[["📎","steel paperclip",0],["🔩","steel bolt",0],["✂️","scissor blades",0],["🔨","hammer head",0],["🥫","steel can",0],
   ["🪵","wood",1],["🧦","sock",1],["🥤","plastic cup",1],["📄","paper",1],["🍎","apple",1],["✏️","pencil",1],["🧽","sponge",1],["🪟","glass window",1]]},
 state:{q:"Solid, liquid or gas?",labels:["Solid","Liquid","Gas"],items:[["🧊","ice",0],["🪨","rock",0],["🧱","brick",0],["🪵","wood",0],["🥄","spoon",0],["🥛","milk",1],["💧","water",1],["🧃","juice",1],["🍯","honey",1],["🌧️","rain",1],
   ["♨️","steam",2],["🎈","the air in a balloon",2],["💨","the air we breathe",2]]},
 group:{q:"What kind of animal is it?",labels:["Mammal","Bird","Reptile","Fish"],items:[["🐬","dolphin",0],["🦇","bat",0],["🐘","elephant",0],["🐋","whale",0],["🐕","dog",0],["🐧","penguin",1],["🦉","owl",1],["🦆","duck",1],["🦜","parrot",1],
   ["🐍","snake",2],["🐢","turtle",2],["🐊","crocodile",2],["🦎","lizard",2],["🦈","shark",3],["🐠","tropical fish",3],["🐡","pufferfish",3]]}};
const NUM_M=["tahi","rua","toru","whā","rima","ono","whitu","waru","iwa","tekau"];
const reoNum=n=>n<=10?NUM_M[n-1]:n<20?"tekau mā "+NUM_M[n-11]:"rua tekau";
const COL_M=[["whero","#e5383b"],["kākāriki","#2fbf71"],["kōwhai","#ffd23f"],["kikorangi","#3f8cff"],["karaka","#ff9f1c"],["māwhero","#ff8fc7"],["waiporoporo","#9b5de5"],["pango","#1d1a39"],["mā","#ffffff"],["parauri","#8a5a2b"]];
const THING_M=[["kurī","🐕"],["ngeru","🐈"],["manu","🐦"],["ika","🐟"],["hōiho","🐎"],["kau","🐄"],["hipi","🐑"],["poaka","🐖"],["rā","☀️"],["marama","🌙"],["whetū","⭐"],["rākau","🌳"],["whare","🏠"],["pukapuka","📖"],["āporo","🍎"],["wai","💧"]];
const FACTS=["An octopus has three hearts.","Honey can last for thousands of years without going off.","A day on Venus is longer than a year on Venus.","Sharks have no bones. Their skeletons are made of bendy cartilage.",
  "Butterflies taste with their feet.","About a million Earths could fit inside the Sun.","A kiwi has nostrils at the very tip of its beak.","Tuatara have been around since the time of the dinosaurs.",
  "Lightning is hotter than the surface of the Sun.","Your heart beats about 100,000 times every day.","Snails have thousands of tiny teeth.","A giant wētā can weigh more than a mouse.",
  "Sound cannot travel through space.","Bananas are berries, but strawberries are not.","Sea otters hold hands when they sleep so they do not drift apart.","A group of flamingos is called a flamboyance."];
const JOKES=[["Why was 6 afraid of 7?","Because 7 ate 9!"],["What do you call a sleeping dinosaur?","A dino-snore!"],["What do you call a fish with no eyes?","A fsh!"],["What did zero say to eight?","Nice belt!"],
  ["Why did the banana go to the doctor?","It wasn't peeling well!"],["What do you call a bear with no teeth?","A gummy bear!"],["Why do bees have sticky hair?","They use honeycombs!"],
  ["What kind of tree fits in your hand?","A palm tree!"],["Why did the kiwi cross the road?","To prove it wasn't chicken!"],["How do you make an octopus laugh?","With ten-tickles!"],
  ["What goes up but never comes down?","Your age!"],["Why did the student eat his homework?","The teacher said it was a piece of cake!"],["What is a cat's favourite colour?","Purr-ple!"],["Why are fish so clever?","They live in schools!"]];
const STOPS=[["Cape Reinga","🌊","Two seas meet here at the top of the North Island."],["the Bay of Islands","🐬","There are more than 140 islands here, and dolphins too."],["Auckland","🏙️","The Sky Tower is 328 metres tall."],
  ["Waitomo","✨","Glowworms light up the caves like stars."],["Rotorua","♨️","Hot mud bubbles and geysers shoot steam into the air."],["Lake Taupō","🏞️","It is the biggest lake in New Zealand and it sits inside an old volcano."],
  ["Mount Ruapehu","🌋","It is an active volcano that people ski on."],["Wellington","🏛️","It is the capital city and the home of Te Papa."],["Kaikōura","🐋","Sperm whales can be seen here all year round."],
  ["Aoraki / Mount Cook","🏔️","It is the tallest mountain in New Zealand: 3,724 metres."],["Milford Sound","🌧️","It is one of the wettest places in New Zealand, with giant waterfalls."],["Rakiura / Stewart Island","🥝","There are far more kiwi than people here."]];

/* ---------- more question makers ---------- */
function optsFrom(ans,cands,n,d,fmt){const s=new Set([ans]);for(const c of cands)if(s.size<n&&c>=0&&Number.isFinite(c))s.add(c);let g=0;while(s.size<n&&g++<300){const v=ans+pick(d);if(v>=0)s.add(v)}
  let k=ans+1;while(s.size<n)s.add(k++);return shuffle([...s]).map(v=>({h:fmt?fmt(v):String(v),ok:v===ans}))}
const tenframe=n=>`<div class="tenframe">${Array.from({length:10},(_,i)=>`<i class="${i<n?"on":""}"></i>`).join("")}</div>`;
function clockSVG(h,m){const ma=m*6,ha=(h%12)*30+m/2;const hand=(a,len,w)=>{const r=(a-90)*Math.PI/180;return `<line x1="100" y1="100" x2="${(100+len*Math.cos(r)).toFixed(1)}" y2="${(100+len*Math.sin(r)).toFixed(1)}" stroke="#1d1a39" stroke-width="${w}" stroke-linecap="round"/>`};
  let nums="";for(let i=1;i<=12;i++){const r=(i*30-90)*Math.PI/180;nums+=`<text x="${(100+72*Math.cos(r)).toFixed(1)}" y="${(100+72*Math.sin(r)+7).toFixed(1)}" text-anchor="middle" font-size="20" font-weight="800" font-family="Baloo 2,sans-serif" fill="#1d1a39">${i}</text>`}
  return `<svg viewBox="0 0 200 200" width="200" role="img" aria-label="clock"><circle cx="100" cy="100" r="94" fill="#fff" stroke="#1d1a39" stroke-width="6"/>${nums}${hand(ha,46,9)}${hand(ma,66,5)}<circle cx="100" cy="100" r="7" fill="#ff6b5e" stroke="#1d1a39" stroke-width="3"/></svg>`}
const timeText=(h,m,dig)=>dig?`${h}:${String(m).padStart(2,"0")}`:m===0?`${h} o'clock`:m===30?`half past ${h}`:m===15?`quarter past ${h}`:m===45?`quarter to ${h%12+1}`:`${h}:${String(m).padStart(2,"0")}`;
const wrapH=h=>((h-1+12)%12)+1;
function clockQ(L){const ms=L===1?[0,30]:L===2?[0,15,30,45]:[5,10,20,25,35,40,50,55];const h=R(1,12),m=pick(ms),dig=L===3;const right=timeText(h,m,dig);const s=new Set([right]);
  const c=[[wrapH(h+1),m],[wrapH(h-1),m],[h,pick(ms)],[wrapH(Math.round(m/5)||12),(h*5)%60],[wrapH(h+2),pick(ms)],[h,pick(ms)],[wrapH(h+3),m]];
  for(const [a,b] of c)if(s.size<4)s.add(timeText(a,b,dig));let g=0;while(s.size<4&&g++<50)s.add(timeText(R(1,12),pick(ms),dig));
  return {q:"What time is it?",vis:clockSVG(h,m),opts:shuffle([...s]).map(t=>({h:t,ok:t===right}))}}
const COIN={10:[40,"#d39a6a"],20:[46,"#d9dde3"],50:[54,"#d9dde3"],100:[48,"#f2c94c"],200:[56,"#f2c94c"]};
const money=c=>c<100?c+"c":"$"+(c/100).toFixed(2);
const coinsHTML=list=>`<div class="coins">${list.map(v=>`<span class="coin" style="width:${COIN[v][0]}px;height:${COIN[v][0]}px;background:${COIN[v][1]}">${v<100?v+"c":"$"+v/100}</span>`).join("")}</div>`;
function moneyQ(L){const d=[-100,-50,-20,-10,10,20,50,100];
  if(L===3){const pay=pick([200,500]),cost=10*R(5,pay/10-1),ans=pay-cost;return {q:`You pay ${money(pay)} for a toy that costs ${money(cost)}. How much change?`,opts:optsFrom(ans,[],4,d,money).filter(o=>o.h!=="0c")}}
  const n=R(2,4),list=[];for(let i=0;i<n;i++)list.push(pick(L===1?[10,20,50]:[10,20,50,100,200]));if(L===2&&!list.some(v=>v>=100))list[0]=pick([100,200]);
  list.sort((a,b)=>b-a);const ans=list.reduce((a,b)=>a+b,0);return {q:"How much money?",vis:coinsHTML(list),opts:optsFrom(ans,[],4,d,money).filter(o=>o.h!=="0c")}}
function placeQ(L){
  if(L===1){const t=R(1,9),o=R(0,9),ans=10*t+o;return {q:`${t} tens and ${o} ones`,hint:"What number is it?",opts:optsFrom(ans,[10*o+t,t+o],4,[-10,10,-1,1])}}
  if(L===2){const h=R(1,9),t=R(1,9),o=R(1,9),ans=100*h+10*t+o;return {q:`${100*h} + ${10*t} + ${o} = ?`,eq:1,opts:optsFrom(ans,[100*h+10*o+t,100*t+10*h+o],4,[-100,100,-10,10])}}
  const n=R(105,889),[txt,dv]=pick([["10 more than",10],["10 less than",-10],["100 more than",100],["100 less than",-100]]);return {q:`${txt} ${n}`,opts:optsFrom(n+dv,[n-dv,n+dv/10],4,[-20,20,-1,1,-100,100])}}
function signQ(L){const ops=L===1?["+","−"]:L===2?["+","−","×"]:["+","−","×","÷"];const f={"+":(a,b)=>a+b,"−":(a,b)=>a-b,"×":(a,b)=>a*b,"÷":(a,b)=>a/b};
  for(;;){const op=pick(ops);let a,b;if(op==="÷"){b=R(2,10);a=b*R(2,10)}else if(op==="×"){a=R(2,10);b=R(2,10)}else{a=R(5,20);b=R(2,a-1)}
    const c=f[op](a,b);if(ops.filter(o=>f[o](a,b)===c).length===1)return {q:`${a} ? ${b} = ${c}`,eq:1,hint:"Which sign is missing?",say:"Which sign is missing?",opts:ops.map(o=>({h:o,ok:o===op}))}}}
function codeQ(L){const pool=L===1?CVC.map(x=>x[1]):[...FOUR,...WORDS_B1].map(x=>x[1]);const w=pick(pool),others=sample(pool.filter(x=>x!==w&&x.length===w.length),3);
  const letters=[...new Set(w)],decoys=sample("abcdefghijklmnoprstuw".split("").filter(c=>!w.includes(c)),3),all=shuffle([...letters,...decoys]);let key,code;
  if(L===3){const n=c=>c.charCodeAt(0)-96;key=all.sort().map(c=>`<span>${c} = ${n(c)}</span>`).join("");code=[...w].map(n).join(" · ")}
  else{const sy=sample(["★","▲","●","■","◆","♥","☀","☂","♣","✿","☾","✚"],all.length),m={};all.forEach((c,i)=>m[c]=sy[i]);key=all.map(c=>`<span>${m[c]} = ${c}</span>`).join("");code=[...w].map(c=>m[c]).join("")}
  return {q:"Crack the code",vis:`<div class="center"><div class="code">${code}</div><div class="key">${key}</div></div>`,say:"Use the key to crack the code. Which word is it?",opts:shuffle([w,...others].map(x=>({h:x,ok:x===w})))}}
function sortQ(kinds){const k=pick(kinds),S0=SORT[k],[e,label,idx]=pick(S0.items);return {q:S0.q,say:S0.q+" "+label,vis:`<div class="center"><div class="pic">${e}</div><div class="lab">${label}</div></div>`,opts:S0.labels.map((h,i)=>({h,ok:i===idx}))}}
function reoNumQ(lo,hi,n){const v=R(lo,hi);if(R(0,1))return {q:`What number is “${reoNum(v)}”?`,say:"What number is this?",opts:numOpts(v,n,lo,hi).map(x=>({h:String(x),ok:x===v}))};
  return {q:`How do you say ${v} in te reo Māori?`,opts:numOpts(v,n,lo,hi).map(x=>({h:reoNum(x),ok:x===v}))}}
function reoColQ(n){const c=sample(COL_M,n);return {q:`Which colour is “${c[0][0]}”?`,say:"Which colour is this?",opts:shuffle(c.map((x,i)=>({h:`<span class="sw" style="background:${x[1]}"></span>`,ok:i===0})))}}
function reoThingQ(rev){const c=sample(THING_M,4);return rev?{q:"What is this in te reo Māori?",vis:`<div class="pic">${c[0][1]}</div>`,opts:shuffle(c.map((x,i)=>({h:x[0],ok:i===0})))}
  :{q:`Which one is “${c[0][0]}”?`,say:"Which picture matches the word?",opts:shuffle(c.map((x,i)=>({h:x[1],ok:i===0})))}}

/* ---------- activities ---------- */
const A=ACTS_V1.a,B=ACTS_V1.b,by=(l,id)=>l.find(x=>x.id===id);
const ACTS={
a:[by(A,"a-count"),by(A,"a-add"),by(A,"a-more"),
 {id:"a-ten",sub:"maths",ico:"🔟",name:"Make 10",bl:"How many more to make 10?",gen(L){const n=L===1?R(5,9):R(1,9);
   return L===3?nq(`${n} + ? = 10`,10-n,{eq:1,n:3,lo:1,hi:9,say:`${n} plus what makes 10?`}):nq("How many more to make 10?",10-n,{n:3,lo:1,hi:9,vis:tenframe(n)})}},
 {id:"a-double",sub:"maths",ico:"👯",name:"Doubles",bl:"Double it and halve it",gen(L){const [e]=pick(OBJ);
   if(L===3){const n=2*R(1,10);return nq(`Half of ${n}`,n/2,{n:3,lo:1})}const n=L===1?R(1,5):R(3,10);
   return nq(`Double ${n}`,2*n,{n:3,lo:2,d:[-2,-1,1,2],vis:`<div class="sum"><div class="grp">${e.repeat(n)}</div><div class="grp">${e.repeat(n)}</div></div>`})}},
 by(A,"a-sound"),by(A,"a-build"),by(A,"a-sight"),
 {id:"a-read",sub:"spell",ico:"📖",name:"Read it",bl:"Read the word, find the picture",gen(L){const pool=L===1?CVC:L===2?FOUR:[...CVC,...FOUR];const c=sample(pool,3);
   return {q:"Which picture matches the word?",say:"Read the word. Which picture matches?",vis:`<div class="model">${c[0][1]}</div>`,opts:shuffle(c.map((x,i)=>({h:x[0],ok:i===0})))}}},
 {id:"a-rhyme",sub:"spell",ico:"🎵",name:"Rhyme time",bl:"Find the word that rhymes",levels:false,gen(){const f=sample(RHYME,3),[t,a]=sample(f[0],2);
   return {q:`What rhymes with ${t[1]}?`,vis:`<div class="pic">${t[0]}</div>`,opts:shuffle([a,pick(f[1]),pick(f[2])].map((x,i)=>({h:`${x[0]}<small>${x[1]}</small>`,ok:i===0})))}}},
 by(A,"a-pattern"),by(A,"a-odd"),by(A,"a-shape"),
 {id:"a-shadow",sub:"puzzle",ico:"👤",name:"Whose shadow?",bl:"Match the animal to its shadow",levels:false,gen(){const c=sample(SHADOWS,3);return {q:"Whose shadow is this?",vis:`<div class="pic shadow">${c[0]}</div>`,opts:shuffle(c.map((h,i)=>({h,ok:i===0})))}}},
 by(A,"a-sci"),
 {id:"a-sort",sub:"science",ico:"🧪",name:"Sort it",bl:"Alive or not? Float or sink?",gen:L=>sortQ(L===1?["alive"]:L===2?["float"]:["alive","float"])},
 {id:"a-reo",sub:"reo",ico:"🌿",name:"Tatau",bl:"Count and name colours in te reo",gen:L=>L===3?reoColQ(3):reoNumQ(1,L===1?5:10,3)}
],
b:[by(B,"b-pm"),by(B,"b-times"),by(B,"b-skip"),by(B,"b-half"),
 {id:"b-clock",sub:"maths",ico:"🕒",name:"Tell the time",bl:"O'clock, half past, quarter to",gen:clockQ},
 {id:"b-money",sub:"maths",ico:"🪙",name:"Money",bl:"Count NZ coins and work out change",gen:moneyQ},
 {id:"b-place",sub:"maths",ico:"🏗️",name:"Place value",bl:"Hundreds, tens and ones",gen:placeQ},
 by(B,"b-build"),by(B,"b-spot"),by(B,"b-ends"),
 {id:"b-cloze",sub:"spell",ico:"✍️",name:"Fill the gap",bl:"Pick the word that fits",levels:false,gen(){const [s0,w,...x]=pick(CLOZE);return {q:"Which word fits the gap?",say:s0.replace("___","blank"),vis:`<div class="sentence">${s0}</div>`,opts:shuffle([w,...x].map((h,i)=>({h,ok:i===0})))}}},
 {id:"b-scramble",sub:"spell",ico:"🌀",name:"Word scramble",bl:"Unscramble the letters",gen(L){const [p,w]=pick(L===1?FOUR:L===2?WORDS_B1:WORDS_B2);return {...buildQ(w,p,false,0),scramble:true,say:"Unscramble the letters to spell "+w}}},
 by(B,"b-pattern"),by(B,"b-odd"),by(B,"b-mystery"),
 {id:"b-sign",sub:"puzzle",ico:"➗",name:"Missing sign",bl:"Plus, minus, times or divide?",gen:signQ},
 {id:"b-code",sub:"puzzle",ico:"🕵️‍♂️",name:"Secret code",bl:"Use the key to crack the word",gen:codeQ},
 by(B,"b-sci"),
 {id:"b-sort",sub:"science",ico:"🧪",name:"Sort it",bl:"Float, magnets, solids and animals",gen:L=>sortQ(L===1?["float","magnet"]:L===2?["state","magnet"]:["group","state"])},
 {id:"b-reonum",sub:"reo",ico:"🌿",name:"Ngā tau",bl:"Numbers in te reo Māori",gen(L){if(L===1)return reoNumQ(1,10,4);if(L===2)return reoNumQ(11,20,4);
   const a=R(1,8),b=R(1,10-a),ans=a+b;return {q:`${reoNum(a)} + ${reoNum(b)} = ?`,say:"Add the numbers",opts:numOpts(ans,4,2,10).map(x=>({h:reoNum(x),ok:x===ans}))}}},
 {id:"b-reoword",sub:"reo",ico:"🎨",name:"Ngā kupu",bl:"Colours, animals and things",gen:L=>L===1?reoColQ(4):reoThingQ(L===3)}
]};
const GAMES={
 a:[{id:"a-mem",ico:"🃏",name:"Memory match",bl:"Find the pairs"},{id:"a-pop",ico:"🫧",name:"Bubble pop",bl:"Pop 1 to 10 in order"},{id:"a-feed",ico:"👾",name:"Feed Munch",bl:"Count out the apples"},
    {id:"a-simon",ico:"🎹",name:"Copy cat",bl:"Remember the colours"},{id:"a-maze",ico:"🌀",name:"Maze",bl:"Find the way to the star"},{id:"a-rocket",ico:"🚀",name:"Rocket race",bl:"Quick sums, 60 seconds"},{id:"a-draw",ico:"🎨",name:"Art pad",bl:"Draw and stamp stickers"}],
 b:[{id:"b-mem",ico:"🃏",name:"Maths match",bl:"Match times tables to answers"},{id:"b-pop",ico:"🫧",name:"Bubble pop",bl:"Pop the skip count in order"},{id:"b-sud",ico:"🧠",name:"Mini sudoku",bl:"Fill the 4 by 4 grid"},
    {id:"b-simon",ico:"🎹",name:"Copy cat",bl:"Remember the colours"},{id:"b-maze",ico:"🌀",name:"Maze",bl:"Find the way to the star"},{id:"b-rocket",ico:"🚀",name:"Rocket race",bl:"Quick sums, 60 seconds"},{id:"b-draw",ico:"🎨",name:"Art pad",bl:"Draw and stamp stickers"}]};
const SUBJECTS=[["maths","Maths"],["spell","Reading and spelling"],["puzzle","Puzzles"],["science","Science"],["reo","Te reo Māori"]];
const STICKERS=["🦄","🐙","🦖","🚀","🦜","🐳","🌋","🦊","🪁","🐝","🦕","🌈","🐢","🤖","🦉","🍉","🐧","⚡","🦁","🏆"];
const FACES=["🦊","🐼","🦁","🐸","🐵","🦄","🐙","🐯","🐧","🦖"];
const PRAISE=["Yes!","Ka pai!","Nice one!","You got it!","Brilliant!","Tino pai!","Tau kē!"];
const BADGES=[{id:"first",ico:"👣",name:"First steps",ok:p=>p.rounds>=1},{id:"perfect",ico:"🎯",name:"Perfect round",ok:p=>(p.count.perfect||0)>=1},{id:"sharp",ico:"🏹",name:"10 perfect rounds",ok:p=>(p.count.perfect||0)>=10},
  {id:"mission",ico:"🚩",name:"Mission master",ok:p=>(p.count.bonus||0)>=1},{id:"roll",ico:"🔥",name:"3 days in a row",ok:p=>p.streak>=3},{id:"week",ico:"📅",name:"7 days in a row",ok:p=>p.streak>=7},
  {id:"s50",ico:"🌟",name:"50 stars",ok:p=>p.stars>=50},{id:"s150",ico:"💫",name:"150 stars",ok:p=>p.stars>=150},{id:"num",ico:"🥷",name:"Number ninja",ok:p=>(p.count.maths||0)>=10},
  {id:"word",ico:"🧙",name:"Word wizard",ok:p=>(p.count.spell||0)>=10},{id:"puz",ico:"🧩",name:"Puzzle pro",ok:p=>(p.count.puzzle||0)>=10},{id:"sci",ico:"🔬",name:"Super scientist",ok:p=>(p.count.science||0)>=5},
  {id:"reo",ico:"🌿",name:"Kōrero champion",ok:p=>(p.count.reo||0)>=5},{id:"game",ico:"🎮",name:"Game hero",ok:p=>(p.count.games||0)>=5},{id:"top",ico:"🏔️",name:"Reached level 3",ok:p=>Object.values(p.levels).some(v=>v>=3)},
  {id:"style",ico:"👒",name:"Fashion star",ok:p=>Object.keys(p.own).length>=5},{id:"pal",ico:"💖",name:"Pet pal",ok:p=>(p.count.fed||0)>=5},{id:"nz",ico:"🗺️",name:"Crossed Aotearoa",ok:p=>p.rounds>=4*(STOPS.length-1)}];

function sudokuGrid(){
  let g=[[1,2,3,4],[3,4,1,2],[2,1,4,3],[4,3,2,1]];const p=shuffle([1,2,3,4]);g=g.map(r=>r.map(v=>p[v-1]));
  if(R(0,1))[g[0],g[1]]=[g[1],g[0]];if(R(0,1))[g[2],g[3]]=[g[3],g[2]];if(R(0,1))g=[g[2],g[3],g[0],g[1]];
  const sw=(a,b)=>g.forEach(r=>{[r[a],r[b]]=[r[b],r[a]]});if(R(0,1))sw(0,1);if(R(0,1))sw(2,3);if(R(0,1)){sw(0,2);sw(1,3)}
  return g;
}
function sudokuBad(c){const bad=new Set;
  for(let i=0;i<16;i++)for(let j=i+1;j<16;j++){if(!c[i]||c[i]!==c[j])continue;const ri=i>>2,ci=i&3,rj=j>>2,cj=j&3;
    if(ri===rj||ci===cj||((ri>>1)===(rj>>1)&&(ci>>1)===(cj>>1))){bad.add(i);bad.add(j)}}
  return bad}
function makeMaze(w,h){const c=Array(w*h).fill(0),seen=new Set([0]),st=[0],D=[[0,-1,1,4],[1,0,2,8],[0,1,4,1],[-1,0,8,2]];
  while(st.length){const cur=st[st.length-1],x=cur%w,y=(cur/w)|0;const o=D.map(([dx,dy,b,ob])=>({n:(y+dy)*w+x+dx,ok:x+dx>=0&&y+dy>=0&&x+dx<w&&y+dy<h,b,ob})).filter(o=>o.ok&&!seen.has(o.n));
    if(!o.length){st.pop();continue}const k=pick(o);c[cur]|=k.b;c[k.n]|=k.ob;seen.add(k.n);st.push(k.n)}return c}


const api = { R,pick,shuffle,sample,esc,numOpts,nq,cq,seq,shape,SHAPES,COLS,OBJ,FIRST,CVC,FOUR,SIGHT_A,WORDS_B1,WORDS_B2,SIGHT_B,SPOT,ENDS,GROUPS,SYMS,SCI_A,SCI_B,RHYME,SHADOWS,CLOZE,SORT,NUM_M,reoNum,COL_M,THING_M,FACTS,JOKES,STOPS,ACTS,GAMES,SUBJECTS,STICKERS,FACES,PRAISE,BADGES,sudokuGrid,sudokuBad,makeMaze };
if (typeof module !== "undefined" && module.exports) module.exports = api;
else root.PTBank = api;
})(typeof window !== "undefined" ? window : globalThis);
