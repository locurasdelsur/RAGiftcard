import { NextResponse } from "next/server"
import { checkPassword } from "@/lib/auth"
import { PRODUCTS } from "@/lib/products"

const fail = (error: string, status: number) => NextResponse.json({ error }, { status })

export async function POST(req: Request) {
  const denied = await checkPassword(req)
  if (denied) return fail(denied.error, denied.status)

  const url = process.env.GOOGLE_SHEETS_WEBHOOK_URL
  const token = process.env.SHEETS_TOKEN
  if (!url || !token) return fail("Faltan GOOGLE_SHEETS_WEBHOOK_URL o SHEETS_TOKEN en Netlify", 500)

  const body = await req.json().catch(() => null)
  if (!body) return fail("Pedido inválido", 400)

  const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 100) : "")
  const platform = text(body.platform)
  const product = text(body.product)
  const code = text(body.code)
  const name = text(body.name)
  const phone = text(body.phone)
  const participates = body.participates === true
  const raffleType = body.raffleType === "mercado-libre" ? "mercado-libre" : "normal"

  if (!PRODUCTS.includes(`${platform}-${product}`) || !code) return fail("Faltan datos o el producto no existe", 400)
  if (participates && (!name || !phone)) return fail("Completa nombre y teléfono para el sorteo", 400)

  try {
    // El número de sorteo lo asigna la hoja, así no se repite aunque la web se reinicie
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        token,
        platform,
        product,
        code,
        name,
        phone,
        participates,
        raffleType,
        timestamp: new Date().toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" }),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(9000),
    })
    const saved = await res.json()
    if (!saved.success) return fail(saved.error || "La hoja no pudo guardar la venta", 502)

    return NextResponse.json({
      success: true,
      code,
      raffleNumber: saved.raffleNumber || null,
      platform,
      product,
      repeated: saved.repeated === true,
    })
  } catch (error) {
    console.error("Error al guardar en Google Sheets:", error)
    return fail("No se pudo confirmar el guardado en la hoja. Vuelve a intentar: no se va a duplicar.", 502)
  }
}
