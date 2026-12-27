import { NextResponse } from "next/server"
import { checkPassword } from "@/lib/auth"

export async function POST(req: Request) {
  const denied = await checkPassword(req)
  if (denied) return NextResponse.json({ error: denied.error }, { status: denied.status })
  return NextResponse.json({ ok: true })
}
