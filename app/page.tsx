"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Download, Loader2, Gift, Gamepad2 } from "lucide-react"
import { GiftCardDisplay } from "@/components/gift-card-display"

type Platform = "roblox" | "steam"
type RaffleType = "normal" | "mercado-libre"

interface GenerateResponse {
  success: boolean
  templateUrl: string
  code: string
  raffleNumber: number | null
  platform: string
  product: string
  raffleType?: RaffleType
}

const products: Record<Platform, string[]> = {
  roblox: ["5 USD", "10 USD", "800 Robux", "1000 Robux", "2000 Robux"],
  steam: ["5 USD", "10 USD", "20 USD"],
}

export default function GiftCardGenerator() {
  const [platform, setPlatform] = useState<Platform>("roblox")
  const [product, setProduct] = useState<string>(products.roblox[0])
  const [code, setCode] = useState("")
  const [name, setName] = useState("")
  const [phone, setPhone] = useState("")
  const [participates, setParticipates] = useState(false)
  const [raffleType, setRaffleType] = useState<RaffleType>("normal")
  const [generatedData, setGeneratedData] = useState<GenerateResponse | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handlePlatformChange = (value: Platform) => {
    setPlatform(value)
    setProduct(products[value][0])
  }



  const handleSubmit = async () => {
    setError(null)
    
    if (!code.trim()) {
      setError("Por favor ingresa el código")
      return
    }

    if (participates && (!name.trim() || !phone.trim())) {
      setError("Completa nombre y teléfono para participar en el sorteo")
      return
    }

    setIsLoading(true)

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform,
          product,
          code: code.trim(),
          name: name.trim(),
          phone: phone.trim(),
          participates,
          raffleType,
        }),
      })

      const data: GenerateResponse = await res.json()

      if (!res.ok) {
        throw new Error(data.error || "Error al generar la imagen")
      }

      setGeneratedData(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDownload = async () => {
    if (!generatedData) return

    setIsLoading(true)
    setError(null)

    try {
      const SIZE = 1080
      const { platform, code, raffleNumber, templateUrl } = generatedData

      // Ensure Geist Mono font is loaded before drawing on canvas
      await document.fonts.load('bold 48px "Geist Mono"')
      await document.fonts.load('bold 28px "Geist"')

      // Load the template image
      const img = new Image()
      img.crossOrigin = "anonymous"
      
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve()
        img.onerror = () => reject(new Error("Failed to load template image"))
        img.src = templateUrl
      })

      // Create canvas
      const canvas = document.createElement("canvas")
      canvas.width = SIZE
      canvas.height = SIZE
      const ctx = canvas.getContext("2d")!

      // Draw template image
      ctx.drawImage(img, 0, 0, SIZE, SIZE)

      // Draw code overlay using Geist Mono (same as preview)
      if (code) {
        let x: number, y: number, w: number, h: number, fontSize: number

        if (platform === "roblox") {
          x = SIZE * 0.16
          y = SIZE * 0.54
          w = SIZE * 0.68
          h = SIZE * 0.14
          fontSize = 46
        } else {
          // Steam: position code inside the white input field
          x = SIZE * 0.18
          y = SIZE * 0.51
          w = SIZE * 0.64
          h = SIZE * 0.08
          fontSize = 38
        }

        ctx.font = `bold ${fontSize}px "Geist Mono", monospace`
        ctx.fillStyle = "#000000"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(code, x + w / 2, y + h / 2, w)
      }

      // Draw raffle number box
      if (raffleNumber) {
        const text = `Sorteo: ${raffleNumber}`
        const fontSize = 28
        const padX = 12
        const padY = 6
        
        ctx.font = `bold ${fontSize}px "Geist", sans-serif`
        const textWidth = ctx.measureText(text).width
        
        const boxW = textWidth + padX * 2
        const boxH = fontSize + padY * 2
        const boxX = SIZE * 0.025
        const boxY = SIZE - boxH - SIZE * 0.03

        // White background with rounded corners
        ctx.fillStyle = "#ffffff"
        ctx.shadowColor = "rgba(0, 0, 0, 0.2)"
        ctx.shadowBlur = 8
        ctx.shadowOffsetX = 0
        ctx.shadowOffsetY = 2
        ctx.beginPath()
        ctx.roundRect(boxX, boxY, boxW, boxH, 6)
        ctx.fill()
        
        // Reset shadow
        ctx.shadowColor = "transparent"
        ctx.shadowBlur = 0

        // Draw text
        ctx.fillStyle = "#000000"
        ctx.textAlign = "left"
        ctx.textBaseline = "top"
        ctx.fillText(text, boxX + padX, boxY + padY)
      }

      // Download
      canvas.toBlob((blob) => {
        if (!blob) {
          setError("Error al generar la imagen.")
          return
        }
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `giftcard-${platform}-${Date.now()}.png`
        document.body.appendChild(a)
        a.click()
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
      }, "image/png")
    } catch (err) {
      console.error("[v0] Download error:", err)
      setError("Error al descargar la imagen. Intenta de nuevo.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold text-white md:text-4xl">
            <Gift className="mr-2 inline-block h-8 w-8 text-emerald-400" />
            Gift Card Generator
          </h1>
          <p className="text-slate-400">Genera imágenes de gift cards con códigos personalizados</p>
        </div>

        <div className="grid gap-8 lg:grid-cols-2">
          {/* Form */}
          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-white">
                <Gamepad2 className="h-5 w-5 text-blue-400" />
                Configuración
              </CardTitle>
              <CardDescription className="text-slate-400">
                Selecciona la plataforma y completa los datos
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Platform Select */}
              <div className="space-y-2">
                <Label htmlFor="platform" className="text-slate-200">Plataforma</Label>
                <Select value={platform} onValueChange={(v) => handlePlatformChange(v as Platform)}>
                  <SelectTrigger id="platform" className="border-slate-600 bg-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-slate-600 bg-slate-700">
                    <SelectItem value="roblox" className="text-white hover:bg-slate-600">
                      🎮 Roblox
                    </SelectItem>
                    <SelectItem value="steam" className="text-white hover:bg-slate-600">
                      🎯 Steam
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Product Select */}
              <div className="space-y-2">
                <Label htmlFor="product" className="text-slate-200">Producto</Label>
                <Select value={product} onValueChange={setProduct}>
                  <SelectTrigger id="product" className="border-slate-600 bg-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-slate-600 bg-slate-700">
                    {products[platform].map((p) => (
                      <SelectItem key={p} value={p} className="text-white hover:bg-slate-600">
                        {p}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Raffle Type Select */}
              <div className="space-y-2">
                <Label htmlFor="raffle-type" className="text-slate-200">Tipo de Sorteo</Label>
                <Select value={raffleType} onValueChange={(v) => setRaffleType(v as RaffleType)}>
                  <SelectTrigger id="raffle-type" className="border-slate-600 bg-slate-700 text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-slate-600 bg-slate-700">
                    <SelectItem value="normal" className="text-white hover:bg-slate-600">
                      📝 Sorteo Normal
                    </SelectItem>
                    <SelectItem value="mercado-libre" className="text-white hover:bg-slate-600">
                      🛒 Mercado Libre
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Code Input */}
              <div className="space-y-2">
                <Label htmlFor="code" className="text-slate-200">Código de la Gift Card</Label>
                <Input
                  id="code"
                  placeholder="XXXX-XXXX-XXXX-XXXX"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="border-slate-600 bg-slate-700 text-white placeholder:text-slate-500"
                />
              </div>

              {/* Raffle Checkbox */}
              <div className="flex items-center space-x-2 rounded-lg border border-slate-600 bg-slate-700/50 p-4">
                <Checkbox
                  id="participates"
                  checked={participates}
                  onCheckedChange={(checked) => setParticipates(checked === true)}
                  className="border-slate-500 data-[state=checked]:bg-emerald-500"
                />
                <Label htmlFor="participates" className="cursor-pointer text-slate-200">
                  Participa en el sorteo 🎉
                </Label>
              </div>

              {/* Raffle Fields */}
              {participates && (
                <div className="space-y-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4">
                  <p className="text-sm text-emerald-400">Completa tus datos para el sorteo:</p>
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-slate-200">Nombre y Apellido</Label>
                    <Input
                      id="name"
                      placeholder="Juan Pérez"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="border-slate-600 bg-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone" className="text-slate-200">Últimos 4 dígitos del celular</Label>
                    <Input
                      id="phone"
                      placeholder="1234"
                      maxLength={4}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
                      className="border-slate-600 bg-slate-700 text-white placeholder:text-slate-500"
                    />
                  </div>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
                  {error}
                </div>
              )}

              {/* Submit Button */}
              <Button
                onClick={handleSubmit}
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-blue-500 to-emerald-500 text-white hover:from-blue-600 hover:to-emerald-600"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Generando...
                  </>
                ) : (
                  <>
                    <Gift className="mr-2 h-4 w-4" />
                    Generar Gift Card
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          {/* Preview */}
          <Card className="border-slate-700 bg-slate-800/50 backdrop-blur">
            <CardHeader>
              <CardTitle className="text-white">Vista Previa</CardTitle>
              <CardDescription className="text-slate-400">
                Tu gift card generada aparecerá aquí
              </CardDescription>
            </CardHeader>
            <CardContent>
              {generatedData ? (
                <div className="space-y-4">
                  <div data-gift-card-image>
                    <GiftCardDisplay
                      templateUrl={generatedData.templateUrl}
                      code={generatedData.code}
                      raffleNumber={generatedData.raffleNumber}
                      platform={generatedData.platform}
                      product={generatedData.product}
                    />
                  </div>
                  <Button
                    onClick={handleDownload}
                    className="w-full bg-emerald-500 text-white hover:bg-emerald-600"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Descargar Imagen
                  </Button>
                </div>
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-lg border-2 border-dashed border-slate-600 bg-slate-700/30">
                  <div className="text-center text-slate-500">
                    <Gift className="mx-auto mb-2 h-12 w-12" />
                    <p>La imagen generada aparecerá aquí</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Instructions */}
        <Card className="mt-8 border-slate-700 bg-slate-800/50 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-white">📋 Instrucciones para Google Sheets</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-slate-300">
            <p>Para habilitar el guardado de datos del sorteo en Google Sheets:</p>
            <ol className="list-inside list-decimal space-y-2 text-sm">
              <li>Crea una hoja de Google Sheets con dos pestañas: <code className="rounded bg-slate-700 px-1">Roblox</code> y <code className="rounded bg-slate-700 px-1">Steam</code></li>
              <li>Ve a <strong>Extensiones → Apps Script</strong></li>
              <li>Pega el código del Apps Script proporcionado</li>
              <li>Despliega como <strong>Web App</strong> con acceso &quot;Anyone&quot;</li>
              <li>Copia la URL y agrégala en <code className="rounded bg-slate-700 px-1">/app/api/generate/route.ts</code></li>
            </ol>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
