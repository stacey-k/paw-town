"use strict";
/* World workstream: the town map (hub tile "Paw Town"). Big tappable places for the shops,
   the post office and My shop. Uses public/art/maps/summer.png, or the event's mapSkin during an
   event; if a picture is missing the CSS town underneath shows through. */
(function (root) {
  const PT = root.PT, W = root.PTWorld;

  function mapBackground() {
    const ev = W.activeEvent();
    const layers = [];
    if (ev && ev.mapSkin) layers.push(`url("art/${ev.mapSkin}")`);
    layers.push(`url("art/${W.MAP_ART}")`);
    return { style: `background-image:${layers.join(",")}`, ev };
  }

  function placeButton(p) {
    const npc = p.npc ? PT.npc(p.npc) : null;
    const who = npc ? npc.name : "";
    const badge = p.id === "post-office" ? W.questsToClaim() : p.id === "my-shop" ? ((PT.me().shop || {}).till > 0 ? "🪙" : 0) : 0;
    const words = who ? `${p.label}. ${who} is here.` : `${p.label}.`;
    const go = p.screen ? `data-go="${p.screen}"` : `data-go="npc-shop" data-args='${JSON.stringify({ id: p.npc })}'`;
    return `<button class="w-place" ${go} style="left:${p.x}%;top:${p.y}%;--c:${p.colour}" aria-label="${PT.esc(words)}">
      <span class="w-place-ico" aria-hidden="true">${p.icon}</span><b>${PT.esc(p.label)}</b>${who ? `<small>${PT.esc(who)}</small>` : ""}
      ${badge ? `<span class="w-badge" aria-hidden="true">${badge}</span>` : ""}</button>`;
  }

  const DECOR = [["🌳", 6, 44], ["🌲", 92, 46], ["🌼", 36, 30], ["🌷", 64, 66], ["🌳", 48, 93], ["⛲", 50, 70], ["🌼", 8, 96], ["🌲", 93, 97]];

  function townScreen() {
    const bg = mapBackground();
    const ev = bg.ev;
    const hello = ev && ev.greeting ? ev.greeting : "Welcome to Paw Town! Where shall we go?";
    return `${W.top("hub", "← Home")}
      <header class="hero w-hero"><h1>Paw Town</h1>${W.bubble(hello, "townsay")}</header>
      <div class="w-map ${ev ? "w-festive" : ""}" style='${bg.style}'>
        <div class="w-road w-road-h" aria-hidden="true"></div><div class="w-road w-road-v" aria-hidden="true"></div>
        ${DECOR.map(([e, x, y]) => `<span class="w-decor" style="left:${x}%;top:${y}%" aria-hidden="true">${ev ? e.replace("🌲", "🎄") : e}</span>`).join("")}
        ${W.PLACES.map(placeButton).join("")}
      </div>`;
  }

  PT.tile({ id: "town", label: "Paw Town", icon: "🏘️", screen: "town", order: 20 });
  PT.tile({ id: "my-shop", label: "My shop", icon: "🧺", screen: "my-shop", order: 30 });
  PT.screen("town", townScreen, el => {
    PT.sayIfOn(el.querySelector("#townsay").textContent);
  });
})(typeof window !== "undefined" ? window : globalThis);
