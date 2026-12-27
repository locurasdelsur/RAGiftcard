"use client"

import { useEffect, useRef } from "react"
import { drawCard } from "@/lib/giftcard"

interface GiftCardDisplayProps {
  code: string
  raffleNumber?: number | null
  platform: string
  product: string
}

export function GiftCardDisplay({ code, raffleNumber, platform, product }: GiftCardDisplayProps) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!ref.current) return
    drawCard(ref.current, { key: `${platform}-${product}`, code, raffleNumber: raffleNumber ?? null }).catch(console.error)
  }, [code, raffleNumber, platform, product])

  return <canvas ref={ref} className="mx-auto block h-auto w-full" aria-label="Vista previa de la gift card" />
}
