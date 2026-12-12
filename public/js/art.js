"use strict";
/* Paw Town picture art. Images in public/art replace the drawn art wherever they exist,
   and anything without an image keeps its drawn version, so art can arrive a piece at a time.
   art/manifest.js lists the images; tools/render_kiwi_world.py writes it.

   Pets are stacked layers, all 560 x 640 px with the pet standing in the same spot:
     pets/<species>/extra-<id>-back.png   (optional, behind the body, e.g. cape, wings)
     pets/<species>/body-<paint>.png      (one per paint brush)
     pets/<species>/face-<mood>.png       (happy, hungry, yum; happy is the fallback)
     pets/<species>/extra-<id>.png, eyes-<id>.png, hat-<id>.png
   Other images: buildings/<place>.png, items/<shop tab>-<id>.png, rooms/<id>.png, map.png */
const KW=(typeof window!=="undefined"&&window.KW_ART)||{files:[],species:{}};
const ART_FILES=new Set(KW.files||[]);
const ART_W=560,ART_H=640;
const hasArt=p=>ART_FILES.has(p);
const artURL=p=>"art/"+p+(KW.version?"?v="+KW.version:"");
// species that exist only as pictures (for example ones modelled in Blender) join the species list
for(const [k,v] of Object.entries(KW.species||{}))
  if(!SPECIES[k]&&[...ART_FILES].some(f=>f.startsWith(`pets/${k}/body-`)))SPECIES[k]=(v&&v.name)||k;
const drawnSpecies=sp=>["round","drop","dino"].includes(sp);

function petLayers(pet,mood){
  const sp=pet.sp,dir=`pets/${sp}/`;let body=dir+`body-${pet.paint}.png`;
  if(!hasArt(body)){
    if(drawnSpecies(sp))return null;                       // drawn version still covers this paint
    body=[...ART_FILES].find(f=>f.startsWith(dir+"body-"));if(!body)return null;
  }
  const face=hasArt(dir+`face-${mood}.png`)?dir+`face-${mood}.png`:dir+"face-happy.png";
  const out=[];
  if(pet.extra&&hasArt(dir+`extra-${pet.extra}-back.png`))out.push(dir+`extra-${pet.extra}-back.png`);
  out.push(body);if(hasArt(face))out.push(face);
  for(const slot of ["extra","eyes","hat"]){
    const id=pet[slot];if(!id)continue;const f=dir+`${slot}-${id}.png`;
    if(hasArt(f))out.push(f);
    else if(!(slot==="extra"&&hasArt(dir+`extra-${id}-back.png`))&&drawnSpecies(sp))return null; // keep the outfit complete
  }
  return out;
}
function petArtSVG(pet,size,mood){
  const L=petLayers(pet,mood||"happy");if(!L)return null;
  return `<svg class="pet art" viewBox="0 0 ${ART_W} ${ART_H}" width="${size}" height="${Math.round(size*ART_H/ART_W)}" role="img" aria-label="pet">${L.map(f=>`<image href="${artURL(f)}" width="${ART_W}" height="${ART_H}"/>`).join("")}</svg>`;
}
const imgCache={};
function petImages(pet,mood){
  const L=petLayers(pet,mood||"happy");if(!L)return null;
  return L.map(f=>{if(!imgCache[f]){const i=new Image();i.src=artURL(f);imgCache[f]=i}return imgCache[f]});
}
// an image tag when a picture exists, otherwise the emoji or text it replaces
function artIcon(path,fallback,cls){return hasArt(path)?`<img class="${cls||"arti"}" src="${artURL(path)}" alt="">`:fallback}
const itemIcon=(cat,id)=>artIcon(`items/${cat}-${id}.png`,SHOP[cat].items[id].ico||"");
const roomBG=id=>hasArt(`rooms/${id}.png`)?`url("${artURL(`rooms/${id}.png`)}") center/cover`:(SHOP.room.items[id]||SHOP.room.items.meadow).css;
