import { createHash, timingSafeEqual } from "crypto"

const hash = (s: string) => createHash("sha256").update(s).digest()

/** Devuelve un mensaje de error, o null si la clave es correcta. */
export async function checkPassword(req: Request): Promise<{ error: string; status: number } | null> {
  const expected = process.env.APP_PASSWORD
  if (!expected) return { error: "Falta configurar APP_PASSWORD en Netlify", status: 500 }
  const given = decodeURIComponent(req.headers.get("x-app-password") ?? "")
  if (timingSafeEqual(hash(given), hash(expected))) return null
  // Frena un poco los intentos de adivinar la clave
  await new Promise((r) => setTimeout(r, 1000))
  return { error: "Clave incorrecta", status: 401 }
}
