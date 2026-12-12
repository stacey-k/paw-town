"use strict";
/* Pets and inventory: drawing a pet on a canvas. The base picture is recoloured through its mask
   for the pet's paint (cached), mood pictures are used when they exist, and outfits sit at the
   species anchors: item art when it exists, otherwise the item's emoji. Missing art never breaks. */
(function (root) {
  const L = root.PetLogic;
  const images = {};      // url -> Promise<HTMLImageElement|null>
  const painted = {};     // "species|paint|mood" -> Promise<canvas|null>

  const artUrl = p => (p ? `art/${p}` : "");

  /** Load a picture once; resolves to null when it doesn't exist (yet). */
  function loadImage(url) {
    if (!url) return Promise.resolve(null);
    if (!images[url]) images[url] = new Promise(res => {
      const img = new Image();
      img.onload = () => res(img.naturalWidth ? img : null);
      img.onerror = () => res(null);
      img.src = url;
    });
    return images[url];
  }

  function paintColour(paint) {
    const item = root.PT.item(`paint:${paint}`) || root.PT.item(`paint:${L.SETTINGS.startPaint}`);
    return L.hexToRgb(item && item.colour);
  }

  /** The species picture for a mood, recoloured for a paint. Resolves to a canvas, or null with no art. */
  function paintedBody(speciesId, paint, mood) {
    const sp = root.PT.species(speciesId);
    if (!sp) return Promise.resolve(null);
    const key = `${speciesId}|${paint}|${L.moodArt(mood)}`;
    if (!painted[key]) painted[key] = (async () => {
      const moodPath = sp.art.moods && sp.art.moods[L.moodArt(mood)];
      const body = (await loadImage(artUrl(moodPath))) || (await loadImage(artUrl(sp.art.base)));
      if (!body) return null;
      const c = root.document.createElement("canvas");
      c.width = body.naturalWidth; c.height = body.naturalHeight;
      const ctx = c.getContext("2d");
      ctx.drawImage(body, 0, 0);
      const mask = await loadImage(artUrl(sp.art.mask));
      const rgb = paintColour(paint);
      if (mask && rgb) {
        try {
          const m = root.document.createElement("canvas");
          m.width = c.width; m.height = c.height;
          const mctx = m.getContext("2d");
          mctx.drawImage(mask, 0, 0, c.width, c.height);
          const px = ctx.getImageData(0, 0, c.width, c.height);
          L.recolour(px.data, mctx.getImageData(0, 0, c.width, c.height).data, rgb);
          ctx.putImageData(px, 0, 0);
        } catch (e) { /* canvas blocked: show the unpainted picture */ }
      }
      return c;
    })();
    return painted[key];
  }

  const ANCHOR_OF = { hat: "head", eyes: "eyes", extra: "neck" };

  /** Draw one outfit piece at its anchor: item art if it exists, otherwise its emoji. */
  async function drawOutfit(ctx, sp, slot, value, W, H) {
    const key = L.outfitKey(slot, value);
    const item = key && root.PT.item(key);
    const a = sp.anchors && sp.anchors[ANCHOR_OF[slot]];
    if (!item || !a) return;
    const w = a.w * W, cx = a.x * W, cy = a.y * H;
    const img = await loadImage(artUrl(item.art));
    if (img) { const h = w * img.naturalHeight / img.naturalWidth; ctx.drawImage(img, cx - w / 2, cy - h / 2, w, h); return; }
    if (!item.emoji) return;
    ctx.font = `${Math.round(w * 0.8)}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(item.emoji, cx, slot === "hat" ? cy - w * 0.1 : slot === "extra" ? cy + w * 0.25 : cy);
  }

  /** Draw a pet into a canvas element (sized to its picture). Falls back to the species emoji. */
  async function drawPet(canvas, pet, mood) {
    if (!canvas || !pet) return;
    const sp = root.PT.species(pet.species);
    const body = sp && await paintedBody(pet.species, pet.paint, mood);
    const ctx = canvas.getContext("2d");
    if (!body) {
      canvas.width = 400; canvas.height = 480;
      ctx.clearRect(0, 0, 400, 480);
      ctx.font = `260px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(L.SETTINGS.speciesEmoji[pet.species] || "🐾", 200, 250);
      return;
    }
    // draw everything off screen first so the canvas never flashes half-dressed
    const off = root.document.createElement("canvas");
    off.width = body.width; off.height = body.height;
    const octx = off.getContext("2d");
    octx.drawImage(body, 0, 0);
    for (const slot of ["extra", "eyes", "hat"]) if (pet.outfit && pet.outfit[slot]) await drawOutfit(octx, sp, slot, pet.outfit[slot], off.width, off.height);
    canvas.width = off.width; canvas.height = off.height;
    ctx.drawImage(off, 0, 0);
  }

  /** A picture of a species in a paint as a data URL (for <img> cards); "" with no art. */
  async function petPicture(speciesId, paint) {
    const c = await paintedBody(speciesId, paint || L.SETTINGS.startPaint, "happy");
    try { return c ? c.toDataURL("image/png") : ""; } catch (e) { return ""; }
  }

  /** An item's icon as HTML: art when present (swapped in by fixItemArt), emoji otherwise, a swatch for paints. */
  function itemIcon(item, key) {
    const k = item ? item.key : key;
    if (L.catOf(k) === "paint") return `<span class="pp-swatch" style="background:${(item && item.colour) || "#ccc"}"></span>`;
    const emoji = root.PT.esc((item && item.emoji) || "🎁");
    return item && item.art ? `<span class="pp-ico" data-art="${root.PT.esc(artUrl(item.art))}">${emoji}</span>` : `<span class="pp-ico">${emoji}</span>`;
  }
  /** Swap emoji for item pictures that have loaded. */
  function fixItemArt(el) {
    el.querySelectorAll("[data-art]").forEach(async span => {
      const img = await loadImage(span.dataset.art);
      if (img) span.innerHTML = `<img src="${span.dataset.art}" alt="">`;
    });
  }

  root.PetDraw = { loadImage, paintedBody, drawPet, petPicture, itemIcon, fixItemArt };
})(typeof window !== "undefined" ? window : globalThis);
