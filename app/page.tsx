"use client"

import { useEffect, useState } from "react"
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
import { Download, Loader2, Gift, Gamepad2, Share2, Link2 } from "lucide-react"
import { GiftCardDisplay } from "@/components/gift-card-display"
import { Login } from "@/components/login"
import { CardData, canvasToFile, drawCard, scratchLink } from "@/lib/giftcard"

type Platform = "roblox" | "steam"
type RaffleType = "normal" | "mercado-libre"

interface GenerateResponse {
  success: boolean
  repeated?: boolean
  error?: string
  code: string
  raffleNumber: number | null
  platform: string
  product: string
  raffleType?: RaffleType
}

const products: Record<Platform, string[]> = {
  roblox: ["5 USD", "10 USD", "500 Robux", "800 Robux", "1000 Robux", "2000 Robux"],
  steam: ["5 USD", "10 USD", "20 USD"],
}

export default function GiftCardGenerator() {
  const [password, setPassword] = useState<string | null>(null)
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
    // Se borra la tarjeta anterior para no enviarla por error si esta falla
    setGeneratedData(null)

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-app-password": encodeURIComponent(password ?? "") },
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

      if (res.status === 401) setPassword(null)
      if (!res.ok) {
        throw new Error(data.error || "Error al generar la imagen")
      }

      setGeneratedData(data)
      if (data.repeated) setError("Ojo: ese código ya estaba cargado. Se muestra la misma venta, sin duplicarla.")
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido")
    } finally {
      setIsLoading(false)
    }
  }

  const cardData = (d: GenerateResponse): CardData => ({
    key: `${d.platform}-${d.product}`,
    code: d.code,
    raffleNumber: d.raffleNumber,
  })

  // La imagen tapada se prepara antes: el celular solo deja compartir justo al tocar el botón.
  const [shareFile, setShareFile] = useState<File | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    setShareFile(null)
    setNotice(null)
    if (!generatedData) return
    let cancelled = false
    const canvas = document.createElement("canvas")
    drawCard(canvas, cardData(generatedData), true)
      .then(() => canvasToFile(canvas, "tu-gift-card.png"))
      .then((file) => !cancelled && setShareFile(file))
      .catch(() => !cancelled && setError("No se pudo preparar la imagen para compartir."))
    return () => {
      cancelled = true
    }
  }, [generatedData])

  const saveFile = (file: File) => {
    const url = URL.createObjectURL(file)
    const a = document.createElement("a")
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const shareText = (d: GenerateResponse) => `🎁 ¡Tu gift card! Raspá para ver el código: ${scratchLink(cardData(d))}`

  const handleShare = async () => {
    if (!generatedData || !shareFile) return
    const text = shareText(generatedData)
    // Copia de respaldo: algunos celulares descartan el texto al compartir una imagen
    navigator.clipboard?.writeText(text).catch(() => {})
    if (navigator.canShare?.({ files: [shareFile] })) {
      try {
        await navigator.share({ files: [shareFile], text })
        setNotice("Si el enlace no apareció en el chat, pegalo: ya está copiado.")
      } catch {
        // El usuario cerró el menú de compartir
      }
    } else {
      saveFile(shareFile)
      window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener")
      setNotice("Se descargó la imagen: adjuntala en el chat de WhatsApp.")
    }
  }

  const handleCopyLink = async () => {
    if (!generatedData) return
    await navigator.clipboard.writeText(scratchLink(cardData(generatedData)))
    setNotice("Enlace copiado.")
  }

  const handleDownload = async () => {
    if (!generatedData) return
    setError(null)
    try {
      const canvas = document.createElement("canvas")
      await drawCard(canvas, cardData(generatedData))
      saveFile(await canvasToFile(canvas, `giftcard-${generatedData.platform}-${Date.now()}.png`))
    } catch (err) {
      console.error("Download error:", err)
      setError("Error al descargar la imagen. Intenta de nuevo.")
    }
  }

  if (password === null) return <Login onEnter={setPassword} />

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
                      code={generatedData.code}
                      raffleNumber={generatedData.raffleNumber}
                      platform={generatedData.platform}
                      product={generatedData.product}
                    />
                  </div>
                  <Button
                    onClick={handleShare}
                    disabled={!shareFile}
                    className="w-full bg-green-600 text-white hover:bg-green-700"
                  >
                    <Share2 className="mr-2 h-4 w-4" />
                    Enviar por WhatsApp (para raspar)
                  </Button>
                  <Button onClick={handleCopyLink} className="w-full bg-slate-600 text-white hover:bg-slate-500">
                    <Link2 className="mr-2 h-4 w-4" />
                    Copiar enlace para raspar
                  </Button>
                  {notice && <p className="text-center text-sm text-emerald-400">{notice}</p>}
                  <Button
                    onClick={handleDownload}
                    className="w-full bg-emerald-500 text-white hover:bg-emerald-600"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Descargar imagen con el código visible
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

      </div>
    </div>
  )
}
