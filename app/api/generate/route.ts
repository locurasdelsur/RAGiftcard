import { NextRequest, NextResponse } from "next/server"

// In-memory counters used as a fast cache after we sync with Google Sheets.
// Format: "{raffleType}-{platform}-{product}" => last assigned number
const counters: Record<string, number> = {}
// Track which keys have already been synced from Sheets on this server instance
const syncedFromSheets = new Set<string>()

const SHEETS_URL =
  process.env.GOOGLE_SHEETS_WEBHOOK_URL ||
  "https://script.google.com/macros/s/AKfycbzOvopDrwJUU35bRu5_pT5gexaSIKmciZ6Bsuwjp5T6B6uRBrqoArdZIj8O_SMTiBJE/exec"

// Base numbers for each product and raffle type (used only as a floor, never as source of truth)
const baseNumbers: Record<string, Record<string, number>> = {
  normal: {
    "roblox-5 USD": 50001,
    "roblox-10 USD": 100001,
    "roblox-800 Robux": 80001,
    "roblox-1000 Robux": 100001,
    "roblox-2000 Robux": 200001,
    "steam-5 USD": 51,
    "steam-10 USD": 101,
    "steam-20 USD": 201,
  },
  "mercado-libre": {
    "roblox-5 USD": 60001,
    "roblox-10 USD": 110001,
    "roblox-800 Robux": 90001,
    "roblox-1000 Robux": 110001,
    "roblox-2000 Robux": 210001,
    "steam-5 USD": 1051,
    "steam-10 USD": 1101,
    "steam-20 USD": 1201,
  },
}

// Template mapping
const templateMap: Record<string, string> = {
  "roblox-5 USD": "roblox-5.png",
  "roblox-10 USD": "roblox-10.png",
  "roblox-800 Robux": "roblox-800.png",
  "roblox-1000 Robux": "roblox-1000.png",
  "roblox-2000 Robux": "roblox-2000.png",
  "steam-5 USD": "steam-5.png",
  "steam-10 USD": "steam-10.png",
  "steam-20 USD": "steam-20.png",
}

function sheetNameFor(raffleType: string, platform: string): string {
  if (raffleType === "normal") return platform === "roblox" ? "Roblox" : "Steam"
  return platform === "roblox" ? "RobloxML" : "SteamML"
}

/**
 * Fetch the maximum raffleNumber already recorded in Google Sheets for a
 * given sheet. Returns null if the call fails or no numbers exist yet.
 */
async function fetchMaxFromSheets(sheetName: string): Promise<number | null> {
  try {
    const url = `${SHEETS_URL}?action=getMax&sheet=${encodeURIComponent(sheetName)}`
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) return null
    const json = await res.json()
    const max = Number(json?.max)
    return isNaN(max) ? null : max
  } catch {
    return null
  }
}

/**
 * Returns the next raffle number for the given key, consulting Google Sheets
 * on the first call per server instance to avoid repeating already-used numbers.
 */
async function getNextNumber(raffleType: string, platform: string, product: string): Promise<number> {
  const key = `${raffleType}-${platform}-${product}`
  const baseNum = (baseNumbers[raffleType as keyof typeof baseNumbers]?.[`${platform}-${product}`] ?? 1) - 1

  // On first use of this key since server start, sync from Sheets
  if (!syncedFromSheets.has(key)) {
    syncedFromSheets.add(key)
    const sheet = sheetNameFor(raffleType, platform)
    const maxFromSheets = await fetchMaxFromSheets(sheet)
    console.log("[v0] Sheets max for", sheet, ":", maxFromSheets)
    // Use whichever is larger: the Sheets max or the configured base
    counters[key] = Math.max(maxFromSheets ?? 0, baseNum)
  }

  if (counters[key] === undefined) {
    counters[key] = baseNum
  }

  counters[key]++
  return counters[key]
}

export async function POST(req: NextRequest) {
  try {
    const { platform, product, code, name, phone, participates, raffleType = "normal" } = await req.json()

    if (!platform || !product || !code) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    if (!["normal", "mercado-libre"].includes(raffleType)) {
      return NextResponse.json({ error: "Invalid raffle type" }, { status: 400 })
    }

    const key = `${platform}-${product}`
    const templateFile = templateMap[key]

    if (!templateFile) {
      return NextResponse.json({ error: "Invalid platform or product" }, { status: 400 })
    }

    let raffleNumber: number | null = null

    // Handle raffle participation
    if (participates) {
      if (!name || !phone) {
        return NextResponse.json({ error: "Name and phone required for raffle" }, { status: 400 })
      }

      raffleNumber = await getNextNumber(raffleType, platform, product)

      // Send to export sheets endpoint and Google Sheets
      try {
        await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/export-sheets`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: raffleType,
            code,
            raffleNumber,
            name,
            phone,
            platform,
            product,
            participates: true,
          }),
        })
      } catch (error) {
        console.error("[v0] Failed to save raffle entry:", error)
        // Don't fail the request if export fails
      }
    } else {
      // User doesn't participate in raffle, still save to sheets
      try {
        await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/export-sheets`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            type: raffleType,
            code,
            raffleNumber: null,
            name,
            phone,
            platform,
            product,
            participates: false,
          }),
        })
      } catch (error) {
        console.error("[v0] Failed to save non-participant entry:", error)
      }
    }

    // Get template URL
    const templateUrl = `${process.env.NEXT_PUBLIC_BASE_URL || ""}/templates/${templateFile}`

    // Return data for client-side rendering with CSS positioning
    return NextResponse.json({
      success: true,
      templateUrl,
      code,
      raffleNumber,
      platform,
      product,
      raffleType,
    })
  } catch (error) {
    console.error("Generation error:", error)
    return NextResponse.json({ error: "Failed to generate image" }, { status: 500 })
  }
}
