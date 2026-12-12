"use strict";
/* Pets and inventory: the adopt screen. Pick an animal (real art, painted coral), give it a name
   (type one or tap a suggestion, so Terry can adopt without typing), then adopt. */
(function (root) {
  const PT = root.PT, L = root.PetLogic, S = L.SETTINGS;
  let picked = null;

  const word = sp => sp.label || sp.id;     // the plain animal word only

  PT.screen("adopt", () => {
    const s = PT.me();
    if (!s) return PT.screens.players.render();
    const back = s.pets.length ? PT.backBtn("pets") : PT.backBtn();
    if (!L.canAdopt(s)) {
      return `<div class="top">${back}<div>${PT.coinsBar()}</div></div>
        <section class="card pp-panel"><div class="pp-head"><h2>Your pet home is full</h2>${PT.speakBtn("Your pet home is full. You can look after the pets you have.")}</div>
        <p class="pp-big">🏡 🐾</p><button class="btn big go" data-go="pets">🐾 My pets</button></section>`;
    }
    const first = !s.pets.length;
    const title = first ? "Choose your pet!" : "Adopt another pet!";
    const cards = PT.content.species.map(sp => `
      <button class="pp-species${picked === sp.id ? " on" : ""}" data-species="${PT.esc(sp.id)}" aria-pressed="${picked === sp.id}">
        <img alt="" data-pic="${PT.esc(sp.id)}"><span class="pp-emoji" aria-hidden="true">${S.speciesEmoji[sp.id] || "🐾"}</span>
        <b>${PT.esc(word(sp))}</b></button>`).join("");
    const names = S.names.map(n => `<button class="btn small pp-name" data-name="${PT.esc(n)}">${PT.esc(n)}</button>`).join("");
    return `<div class="top">${back}<div>${PT.coinsBar()}</div></div>
      <header class="hero pp-head"><h1>${title}</h1>${PT.speakBtn(`${title} Tap an animal.`)}</header>
      <div class="pp-species-grid">${cards}</div>
      <section class="card pp-panel pp-name-box" ${picked ? "" : "hidden"}>
        <div class="pp-head"><h2>What's its name?</h2>${PT.speakBtn("What's its name? Type a name, or tap one.")}</div>
        <input id="pp-name" maxlength="${S.nameMax}" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="Type a name" aria-label="Pet name">
        <div class="row pp-names">${names}</div>
        <button class="btn big go" id="pp-adopt">🐾 Adopt!</button>
      </section>`;
  }, el => {
    const s = PT.me();
    if (!s) return;
    PT.sayIfOn(L.canAdopt(s) ? (s.pets.length ? "Adopt another pet! Tap an animal." : "Choose your pet! Tap an animal.") : "Your pet home is full.");
    el.querySelectorAll("img[data-pic]").forEach(async img => {
      const url = await root.PetDraw.petPicture(img.dataset.pic, S.startPaint);
      if (url) { img.src = url; img.parentElement.classList.add("has-pic"); }
    });
    el.querySelectorAll("[data-species]").forEach(b => b.addEventListener("click", () => {
      picked = b.dataset.species;
      el.querySelectorAll("[data-species]").forEach(x => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); });
      const box = el.querySelector(".pp-name-box");
      box.hidden = false;
      PT.sfx("tap");
      PT.say(`${word(PT.species(picked))}! What's its name?`);
      box.scrollIntoView && box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
    const input = el.querySelector("#pp-name");
    el.querySelectorAll("[data-name]").forEach(b => b.addEventListener("click", () => {
      input.value = b.dataset.name; PT.sfx("tap"); PT.say(b.dataset.name);
    }));
    const go = el.querySelector("#pp-adopt");
    if (go) go.addEventListener("click", () => adopt(input.value));
    if (input) input.addEventListener("keydown", e => { if (e.key === "Enter") adopt(input.value); });
  });

  function adopt(name) {
    const nm = L.cleanName(name);
    if (!picked) { PT.sfx("no"); PT.say("Tap an animal first."); return; }
    if (!nm) { PT.sfx("no"); PT.say("Type a name, or tap one of the names."); return; }
    let pet = null;
    PT.update(s => { pet = L.adoptInto(s, picked, nm, PT.now()); });
    if (!pet) { PT.sfx("no"); PT.say("Your pet home is full."); return; }
    picked = null;
    PT.sfx("win");
    PT.go("pets", { line: `Welcome home, ${pet.name}!` });
  }

  root.PetAdopt = { adopt, pick: id => { picked = id; } };
})(typeof window !== "undefined" ? window : globalThis);
