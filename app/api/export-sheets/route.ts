import { NextRequest, NextResponse } from "next/server"

// In-memory storage for raffle entries (in production, use a database)
interface RaffleEntry {
  type: "normal" | "mercado-libre"
  code: string
  raffleNumber: number | null
  name?: string
  phone?: string
  platform: string
  product: string
  createdAt: string
}

const entries: RaffleEntry[] = []

export async function POST(req: NextRequest) {
  try {
    const { type, code, raffleNumber, name, phone, platform, product, participates } = await req.json()

    if (!type || !code || !platform || !product) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    // Store entry
    const entry: RaffleEntry = {
      type: type as "normal" | "mercado-libre",
      code,
      raffleNumber,
      name,
      phone,
      platform,
      product,
      createdAt: new Date().toISOString(),
    }

    entries.push(entry)

    // Determine target sheet based on platform, raffle type, and participation
    let sheetName = ""
    
    if (participates) {
      // Participantes en sorteo
      if (type === "normal") {
        sheetName = platform === "roblox" ? "Roblox" : "Steam"
      } else {
        sheetName = platform === "roblox" ? "RobloxML" : "SteamML"
      }
    } else {
      // No participan en sorteo
      sheetName = platform === "roblox" ? "RobloxNoParticipa" : "SteamNoParticipa"
    }

    // Export to Google Sheets
    const SHEETS_URL =
      process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
      "https://script.google.com/macros/s/AKfycbzOvopDrwJUU35bRu5_pT5gexaSIKmciZ6Bsuwjp5T6B6uRBrqoArdZIj8O_SMTiBJE/exec"

    try {
      const sheetsRes = await fetch(SHEETS_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sheetName,
          raffleType: type,
          code,
          raffleNumber: raffleNumber || null,
          name: name || "",
          phone: phone || "",
          platform,
          product,
          timestamp: new Date().toLocaleString("es-AR"),
        }),
      })
      console.log("[v0] Google Sheets response status:", sheetsRes.status)
    } catch (error) {
      console.error("[v0] Failed to save to Google Sheets:", error)
      // Don't fail the request if sheets export fails
    }

    return NextResponse.json({
      success: true,
      message: "Entry saved successfully",
      sheet: sheetName,
    })
  } catch (error) {
    console.error("[v0] Export sheets error:", error)
    return NextResponse.json(
      { error: "Failed to save entry" },
      { status: 500 }
    )
  }
}

// GET endpoint to retrieve entries (for debugging/admin purposes)
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const raffleType = searchParams.get("type") as "normal" | "mercado-libre" | null

    if (raffleType) {
      const filtered = entries.filter((e) => e.type === raffleType)
      return NextResponse.json({
        success: true,
        type: raffleType,
        count: filtered.length,
        entries: filtered,
      })
    }

    return NextResponse.json({
      success: true,
      normal: entries.filter((e) => e.type === "normal").length,
      "mercado-libre": entries.filter((e) => e.type === "mercado-libre").length,
      totalEntries: entries.length,
    })
  } catch (error) {
    console.error("[v0] Export sheets GET error:", error)
    return NextResponse.json(
      { error: "Failed to retrieve entries" },
      { status: 500 }
    )
  }
}
