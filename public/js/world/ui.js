"use strict";
/* World workstream: small screen helpers shared by the map, NPC shops, post office and My shop.
   Exposes window.PTWorld (filled in by the other world files). */
(function (root) {
  const L = root.PTWorldLogic;
  const PTWorld = root.PTWorld = root.PTWorld || {};

  /** Places on the town map. x and y are the centre of each place in % of the map. */
  PTWorld.PLACES = [
    { id: "general-store", npc: "general-store", label: "Food and toys", icon: "🛒", x: 22, y: 17, colour: "var(--maths)" },
    { id: "outfit-shop", npc: "outfit-shop", label: "Dress-up shop", icon: "🎩", x: 78, y: 17, colour: "var(--games)" },
    { id: "post-office", npc: "quest-giver", label: "Post office", icon: "📮", x: 50, y: 48, colour: "var(--sun)", screen: "post-office" },
    { id: "home-shop", npc: "home-shop", label: "Home shop", icon: "🛋️", x: 22, y: 80, colour: "var(--science)" },
    { id: "my-shop", label: "My shop", icon: "🧺", x: 78, y: 80, colour: "var(--puzzle)", screen: "my-shop" }
  ];
  /** Placeholder pictures until the AI portraits exist (objects, never drawn characters). */
  PTWorld.NPC_ICON = { "general-store": "🍎", "outfit-shop": "👒", "home-shop": "🛋️", "quest-giver": "✉️" };
  PTWorld.TAB_ICON = { food: "🍎", toy: "🧸", furn: "🛏️", room: "🏠", paint: "🎨", hat: "🎩", eyes: "🕶️", extra: "🧣", rare: "✨" };
  PTWorld.TAB_NAME = { food: "Food", toy: "Toys", furn: "Furniture", room: "Rooms", paint: "Paint", hat: "Hats", eyes: "Glasses", extra: "Extras", rare: "Rare" };
  PTWorld.MAP_ART = "maps/summer.png";

  const esc = s => root.PT.esc(s);
  const pick = list => (list && list.length ? list[Math.floor(Math.random() * list.length)] : "");

  /** A random line an NPC says in a situation ("hello", "buy", "short", ...). */
  PTWorld.line = function (npcId, situation) {
    const n = root.PT.npc(npcId);
    return n && n.lines ? pick(n.lines[situation] || n.lines.hello) : "";
  };

  /** The event running today: the event workstream's answer if it has one, else from the dates. */
  PTWorld.activeEvent = function () {
    const PT = root.PT;
    const ev = root.PTEvents && typeof root.PTEvents.active === "function" ? root.PTEvents.active() : undefined;
    if (ev && typeof ev === "object") return ev;
    if (typeof ev === "string") return PT.content.events.find(e => e.id === ev) || null;
    if (ev === null || ev === false) return null;
    return L.activeEvent(PT.content.events, PT.today());
  };

  /** An NPC's portrait. The emoji sits underneath; the picture covers it once the art exists. */
  PTWorld.portrait = function (npcId, size = "") {
    const n = root.PT.npc(npcId);
    const art = n && n.art && n.art.portrait;
    return `<span class="w-portrait ${size}" aria-hidden="true"><span class="emo">${PTWorld.NPC_ICON[npcId] || "🙂"}</span>` +
      (art ? `<img src="art/${esc(art)}" alt="" onerror="this.remove()">` : "") + `</span>`;
  };

  /** An item's picture: its art if any, a colour blob for paints, else its emoji. */
  PTWorld.itemIcon = function (item) {
    if (!item) return `<span class="w-ico">🎁</span>`;
    const cat = item.key.split(":")[0];
    const emo = item.emoji || PTWorld.TAB_ICON[cat] || "🎁";
    if (item.use === "paint" && item.colour) return `<span class="w-ico"><i class="w-paint" style="background:${esc(item.colour)}"></i></span>`;
    return `<span class="w-ico"><span class="emo">${emo}</span>` +
      (item.art ? `<img src="art/${esc(item.art)}" alt="" onerror="this.remove()">` : "") + `</span>`;
  };

  /** A speech bubble with a read-aloud button. */
  PTWorld.bubble = (text, id = "") =>
    `<div class="w-say"><p ${id ? `id="${id}" aria-live="polite"` : ""}>${esc(text)}</p>${root.PT.speakBtn(text)}</div>`;

  /** Change a bubble's words and speak them. */
  PTWorld.setBubble = function (el, id, text) {
    const p = el.querySelector("#" + id);
    if (!p) return;
    p.textContent = text;
    const btn = p.parentElement.querySelector("[data-say]");
    if (btn) btn.dataset.say = text;
    root.PT.say(text);
  };

  /** A short message that pops up at the bottom, read aloud. */
  PTWorld.toast = function (text, icon = "🎉") {
    root.PT.sayIfOn(text);
    const doc = root.document;
    if (!doc || !doc.body) return;
    const old = doc.querySelector(".w-toast");
    if (old) old.remove();
    const t = doc.createElement("button");
    t.className = "w-toast";
    t.innerHTML = `<span class="emo">${icon}</span><span>${esc(text)}</span>`;
    t.addEventListener("click", () => { root.PT.say(text); t.remove(); });
    doc.body.appendChild(t);
    setTimeout(() => t.remove(), 6000);
  };

  /** The usual top bar: back button and coins. */
  PTWorld.top = (to = "town", label = "← Town") =>
    `<div class="top">${root.PT.backBtn(to, label)}<div>${root.PT.coinsBar()}</div></div>`;
})(typeof window !== "undefined" ? window : globalThis);
