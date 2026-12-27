import { CardData, RBX_CROP, RBX_SCRATCH, drawArtFoil, drawCard } from "@/lib/giftcard"

const pct = (n: number) => `${(n * 100).toFixed(3)}%`
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

// Arma un único archivo .html con la tarjeta y la raspadita adentro: funciona sin internet ni enlace.
export async function scratchFile(data: CardData): Promise<File> {
  const front = document.createElement("canvas")
  const back = document.createElement("canvas")
  const foil = document.createElement("canvas")
  await drawCard(front, data, true)
  await drawCard(back, data)
  await drawArtFoil(foil, data.key)

  const slot = [
    `left:${pct((RBX_SCRATCH.x - RBX_CROP.x) / RBX_CROP.w)}`,
    `top:${pct((RBX_SCRATCH.y - RBX_CROP.y) / RBX_CROP.h)}`,
    `width:${pct(RBX_SCRATCH.w / RBX_CROP.w)}`,
    `height:${pct(RBX_SCRATCH.h / RBX_CROP.h)}`,
  ].join(";")

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tu gift card</title>
<style>
body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:16px;box-sizing:border-box;background:#0b0c10;color:#fff;font-family:system-ui,sans-serif;text-align:center}
h1{font-size:1.3rem;margin:0}
.card{position:relative;width:100%;max-width:420px}
.card img{display:block;width:100%;border-radius:14px}
.slot{position:absolute;${slot}}
.slot canvas,.slot label{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:6px}
.slot canvas{touch-action:none;cursor:crosshair;transition:opacity .6s}
.slot label{display:flex;align-items:center;justify-content:center;background:#b8bcc6;color:#222;font-weight:700;cursor:pointer}
#tap:checked+.slot label{display:none}
#tap{position:absolute;opacity:0}
button{border:0;border-radius:10px;padding:12px 22px;font-weight:700;background:#10b981;color:#fff;font-size:1rem}
.link{background:none;color:#9ca3af;font-weight:400;font-size:.85rem;text-decoration:underline}
.js #tap,.js .slot label{display:none}
.js .hide{display:none}
[hidden]{display:none!important}
</style></head><body>
<h1>Raspá para ver tu código</h1>
<div class="card" id="front"><img alt="Frente de la tarjeta" src="${front.toDataURL("image/jpeg", 0.85)}"></div>
<div class="card" id="back"><img alt="Dorso de la tarjeta" src="${back.toDataURL("image/jpeg", 0.9)}">
<input type="checkbox" id="tap"><div class="slot"><label for="tap">TOCÁ PARA VER EL CÓDIGO</label></div></div>
<button class="link" id="flip" hidden>Ver el dorso</button>
<button id="copy" hidden>Copiar código</button>
<button class="link" id="skip" hidden>No puedo raspar, mostrar el código</button>
<script>
(function(){
var code=${JSON.stringify(data.code).replace(/</g, "\\u003c")};
var $=function(id){return document.getElementById(id)};
var c=document.createElement("canvas"),x=c.getContext("2d"),img=new Image();
img.onload=function(){
  c.width=img.width;c.height=img.height;x.drawImage(img,0,0);
  document.documentElement.className="js";
  document.querySelector(".slot").appendChild(c);
  var front=$("front"),back=$("back"),flip=$("flip"),showingBack=false,last=null,done=false;
  function show(b){showingBack=b;front.hidden=b;back.hidden=!b;flip.textContent=b?"Ver el frente":"Ver el dorso"}
  function reveal(){done=true;c.style.opacity=0;c.style.pointerEvents="none";$("copy").hidden=false;$("skip").hidden=true;document.querySelector("h1").textContent="¡Acá está tu código!"}
  show(false);flip.hidden=false;$("skip").hidden=false;
  front.onclick=function(){show(true)};
  flip.onclick=function(){show(!showingBack)};
  $("skip").onclick=function(){show(true);reveal()};
  function point(e){var r=c.getBoundingClientRect();return{x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height}}
  function scratch(e){if(!last)return;var p=point(e);x.globalCompositeOperation="destination-out";x.lineWidth=c.height*.55;x.lineCap="round";x.beginPath();x.moveTo(last.x,last.y);x.lineTo(p.x+.1,p.y);x.stroke();last=p}
  function finish(){if(!last)return;last=null;var d=x.getImageData(0,0,c.width,c.height).data,n=0,t=0;for(var i=3;i<d.length;i+=64){t++;if(d[i]===0)n++}if(!done&&n/t>.55)reveal()}
  c.onpointerdown=function(e){c.setPointerCapture(e.pointerId);last=point(e);scratch(e)};
  c.onpointermove=scratch;c.onpointerup=finish;c.onpointercancel=finish;
  $("copy").onclick=function(){
    var fallback=function(){window.prompt("Copiá tu código:",code)};
    if(navigator.clipboard)navigator.clipboard.writeText(code).then(function(){$("copy").textContent="Copiado ✓"},fallback);else fallback();
  };
};
img.src="${foil.toDataURL("image/png")}";
})();
</script>
<noscript><p>Tocá el recuadro gris para ver el código.</p></noscript>
</body></html>`

  return new File([html], "raspadita.html", { type: "text/html" })
}
