import { PRODUCTS } from "./products"
// Dibujo de la tarjeta: lo usan la vista previa, la descarga, WhatsApp y la página de raspado.


export interface CardData {
  key: string
  code: string
  raffleNumber: number | null
}

// Frente y dorso propios para cada plataforma. Las coordenadas son píxeles de esas imágenes (864 x 1152).
export const RBX_CROP = { x: 53, y: 40, w: 758, h: 1074 }
export const RBX_SCRATCH = { x: 118, y: 410, w: 628, h: 117 }

async function loadImage(src: string) {
  const img = new Image()
  img.src = src
  await img.decode()
  return img
}

/** La zona plateada del dorso, para usarla como capa a raspar. */
export async function drawArtFoil(canvas: HTMLCanvasElement, key: string) {
  const img = await loadImage(`/templates/${key.split("-")[0]}-dorso.jpg`)
  const s = RBX_SCRATCH
  canvas.width = s.w
  canvas.height = s.h
  canvas.getContext("2d")!.drawImage(img, s.x, s.y, s.w, s.h, 0, 0, s.w, s.h)
}

async function drawArt(canvas: HTMLCanvasElement, data: CardData, side: "front" | "back") {
  const platform = data.key.split("-")[0]
  const steam = platform === "steam"
  const img = await loadImage(`/templates/${platform}-${side === "front" ? "frente" : "dorso"}.jpg`)
  canvas.width = RBX_CROP.w
  canvas.height = RBX_CROP.h
  const ctx = canvas.getContext("2d")!
  if (steam && side === "front") {
    // Este frente no tiene margen blanco: se escala sin deformar y se recorta apenas a los lados
    const k = RBX_CROP.h / img.naturalHeight
    ctx.setTransform(k, 0, 0, k, (RBX_CROP.w - img.naturalWidth * k) / 2, 0)
  } else {
    ctx.translate(-RBX_CROP.x, -RBX_CROP.y)
  }
  ctx.drawImage(img, 0, 0)
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"

  const box = (x: number, y: number, w: number, h: number, fill: string, r = 8) => {
    ctx.fillStyle = fill
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, r)
    ctx.fill()
  }
  const text = (s: string, x: number, y: number, size: number, color: string, max: number) => {
    ctx.fillStyle = color
    ctx.font = `bold ${size}px "Geist", sans-serif`
    ctx.fillText(s, x, y, max)
  }

  if (side === "front" && steam) {
    const amount = data.key.slice(data.key.indexOf("-") + 1).replace(" USD", "")
    // Medallón con el monto
    ctx.beginPath()
    ctx.arc(433, 449, 156, 0, Math.PI * 2)
    ctx.fillStyle = "#0f2a4d"
    ctx.fill()
    ctx.lineWidth = 9
    ctx.strokeStyle = "#e8f3ff"
    ctx.stroke()
    text(amount, 433, 425, 150, "#ffffff", 260)
    text("USD", 433, 532, 52, "#6cc6ff", 200)
    // Nombre del producto en letra común, continuando el fondo fila por fila
    const fade = ctx.createLinearGradient(0, 605, 0, 830)
    fade.addColorStop(0, "rgba(16, 34, 60, 0)")
    fade.addColorStop(0.18, "#10223c")
    fade.addColorStop(1, "#10223c")
    ctx.save()
    ctx.shadowColor = "#10223c"
    ctx.shadowBlur = 24
    ctx.fillStyle = fade
    ctx.fillRect(180, 605, 540, 220)
    ctx.restore()
    text("Saldo para", 432, 690, 46, "#cfe4fa", 500)
    text("Steam", 432, 765, 88, "#ffffff", 500)
    box(150, 1086, 564, 32, "#0e2344", 4)
    text("Revendedor independiente · roblox_argentina_ok", 432, 1103, 21, "#ffffff", 550)
    return
  }

  if (side === "front") {
    const product = data.key.slice(data.key.indexOf("-") + 1).toUpperCase()
    box(222, 585, 420, 58, "#ffffff", 29)
    text(product, 432, 616, 40, "#12427a", 390)
    box(338, 1048, 242, 29, "#eaf3fd")
    text("REVENDEDOR INDEPENDIENTE", 459, 1063, 16, "#173f73", 228)
    return
  }

  // Zona del código, debajo de la capa plateada
  const s = RBX_SCRATCH
  box(s.x, s.y, s.w, s.h, "#ffffff", 14)
  ctx.fillStyle = "#000000"
  ctx.font = 'bold 40px "Geist Mono", monospace'
  ctx.fillText(data.code, s.x + s.w / 2, s.y + s.h / 2, s.w - 30)

  box(112, 530, 640, 26, "#e3f0fc", 4)
  text("Revendedor independiente · roblox_argentina_ok", 432, 544, 17, "#12314f", 600)

  box(226, 868, 412, 98, "#f4f9ff")
  if (steam) {
    // Dirección correcta para canjear saldo de Steam
    box(172, 631, 249, 45, "#f1f7fd", 4)
    text("Entrá en store.steampowered.com", 296, 643, 15, "#0b0f14", 244)
    text("/account/redeemwalletcode", 296, 663, 15, "#0b0f14", 244)
  }

  if (data.raffleNumber) {
    text(`SORTEO N°: ${data.raffleNumber}`, 432, 898, 34, "#0b0f14", 390)
    text("¡Participás del sorteo con este número!", 432, 940, 19, "#12314f", 390)
    box(89, 1055, 186, 30, "#ffffff")
    text(`N° DE SORTEO: ${data.raffleNumber}`, 182, 1071, 15, "#0b0f14", 176)
  } else {
    text("¡Gracias por tu compra!", 432, 917, 32, "#12314f", 390)
    ctx.drawImage(img, 70, 1048, 14, 44, 84, 1048, 196, 44)
  }
}

/** Tapada dibuja el frente; si no, el dorso con el código. */
export async function drawCard(canvas: HTMLCanvasElement, data: CardData, covered = false) {
  if (!PRODUCTS.includes(data.key)) throw new Error("Producto desconocido")

  await Promise.all([
    document.fonts.load('bold 48px "Geist Mono"'),
    document.fonts.load('bold 28px "Geist"'),
  ])
  await drawArt(canvas, data, covered ? "front" : "back")
}

export function canvasToFile(canvas: HTMLCanvasElement, name: string): Promise<File> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(new File([b], name, { type: "image/png" })) : reject(new Error("No se pudo crear la imagen"))),
      "image/png",
    ),
  )
}

// Los datos viajan después del # del enlace, que el navegador no envía al servidor.
// Es solo una codificación: quien tenga el enlace puede ver el código.
export function scratchLink(data: CardData): string {
  const bytes = new TextEncoder().encode(JSON.stringify([data.key, data.code, data.raffleNumber]))
  const b64 = btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
  return `${window.location.origin}/raspa#${b64}`
}

export function readScratchHash(hash: string): CardData | null {
  try {
    const bin = atob(hash.replace(/^#/, "").replace(/-/g, "+").replace(/_/g, "/"))
    const [key, code, raffleNumber] = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0))))
    if (!PRODUCTS.includes(key) || typeof code !== "string") return null
    return { key, code, raffleNumber: typeof raffleNumber === "number" ? raffleNumber : null }
  } catch {
    return null
  }
}
